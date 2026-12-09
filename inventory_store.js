const inventoryStore = (() => {
    const key = 'inventory-tasks';
    const listUrl = 'data_inventory_manage.html?nav=resource-inventory-manage';
    const detailUrl = 'data_inventory_launch.html?nav=resource-inventory-manage';
    const orderUrl = 'catalog_change_order.html?nav=resource-catalog-order';
    const auditUrl = 'catalog_audit.html?nav=resource-catalog-audit';
    const conclusions = ['正常', '发现未登记资源', '目录信息有差异', '资源已停用'];
    const differenceFields = { name: '目录名称', summary: '目录摘要', sourceSystem: '来源系统', dataCycle: '数据更新频率', bizCycle: '业务更新频率', category: '所属分类', visibility: '目录展示范围', securityLevel: '数据分级', securityGeneral: '一般数据分级', dept: '责任部门', formatCategory: '格式分类', formatType: '格式类型', remark: '备注', contact: '联系人', contactPhone: '联系电话', items: '信息项' };
    const now = () => new Date().toISOString();
    const uid = () => crypto.randomUUID();
    const shortCode = id => id.slice(0, 8).toUpperCase();
    const date = value => value ? new Date(value).toLocaleString('sv-SE') : '—';
    const detail = id => detailUrl + '&batch=' + encodeURIComponent(id);

    function load() {
        const batches = JSON.parse(localStorage.getItem(key) || '[]');
        if (!Array.isArray(batches)) throw new Error('无法读取盘点记录');
        return batches.map((batch, index) => {
            const id = batch.id || 'legacy-' + index;
            return {
                owner: batch.creator || 'admin',
                department: batch.dept || '未指定部门', ...batch,
                id, code: batch.code || 'PD-' + shortCode(id),
                state: batch.state === '草稿' ? '盘点中' : batch.state || (batch.submittedAt ? '已完成' : '盘点中'),
                resources: (batch.resources || []).map((row, offset) => ({
                    ...row, id: row.id || id + '-' + offset,
                    fromCatalog: row.fromCatalog || row.legacyCatalogCode || '',
                    conclusion: row.conclusion || '',
                    legacy: !row.conclusion && Boolean(batch.submittedAt)
                }))
            };
        });
    }

    function mutate(action) {
        const batches = load();
        const result = action(batches);
        localStorage.setItem(key, JSON.stringify(batches));
        return result;
    }

    function batchOf(batches, id) {
        const batch = batches.find(entry => entry.id === id);
        if (!batch) throw new Error('盘点批次已不存在');
        return batch;
    }

    function recordOf(batch, id) {
        const record = batch.resources.find(entry => entry.id === id);
        if (!record) throw new Error('盘点记录已不存在');
        return record;
    }

    function expect(value, allowed, msg = '当前状态不支持此操作，请刷新后重试') {
        if (!allowed.includes(value)) throw new Error(msg);
    }

    function validateBatch(data) {
        for (const [field, label] of Object.entries({
            name: '盘点名称', department: '责任部门', owner: '盘点负责人'
        })) if (!data[field]?.trim()) throw new Error('请填写' + label);
    }

    function snapshotResource(row) {
        return {
            id: uid(), fromCatalog: row.code, name: row.name, code: row.code, sourceSystem: row.sourceSystem || '',
            department: row.dept || '', snapshot: { ...row }, conclusion: '', inScope: true
        };
    }

    function saveBatch(id, data) {
        validateBatch(data);
        return mutate(batches => {
            if (id) {
                const batch = batchOf(batches, id);
                expect(batch.state, ['盘点中']);
                Object.assign(batch, data, { state: '盘点中' });
                return batch.id;
            }
            const newId = uid();
            batches.unshift({
                ...data, id: newId, code: 'PD-' + shortCode(newId), creator: 'admin',
                createdAt: now(), state: '盘点中', resources: []
            });
            return newId;
        });
    }

    function changeBatch(id, action, reason = '') {
        return mutate(batches => {
            const batch = batchOf(batches, id);
            const transitions = {
                submit: ['盘点中', '待确认'],
                confirm: ['待确认', '已完成'], return: ['待确认', '盘点中']
            };
            if (action === 'cancel') {
                expect(batch.state, ['盘点中', '待确认']);
                if (!reason.trim()) throw new Error('请填写取消原因');
                batch.state = '已取消';
            } else {
                const [previous, next] = transitions[action];
                expect(batch.state, [previous]);
                if (action === 'submit' && (!batch.resources.length || batch.resources.some(row => !row.conclusion))) {
                    throw new Error('请至少添加一条记录，并完成本批次全部资源的核对');
                }
                if (action === 'return' && !reason.trim()) throw new Error('请填写退回原因');
                batch.state = next;
            }
            batch.history = [...(batch.history || []), { action, reason, at: now() }];
        });
    }

    function addCatalogs(id, codes, catalog) {
        if (!codes.length) throw new Error('请选择要核对的目录');
        return mutate(batches => {
            const batch = batchOf(batches, id);
            expect(batch.state, ['盘点中']);
            const existing = new Set(batch.resources.map(row => row.fromCatalog));
            for (const code of new Set(codes)) {
                const row = catalog.find(item => item.code === code);
                if (!row || existing.has(code)) throw new Error('目录已失效或已在本批次中');
                batch.resources.push(snapshotResource(row));
            }
        });
    }

    function normalizeItems(items) {
        const normalized = (items || []).map(item => {
            const result = { ...item };
            for (const key of ['name', 'desensitize', 'rule', 'type', 'length']) {
                const value = String(item[key] ?? '').trim();
                if (value && value !== '--' && value !== '—') result[key] = value;
                else delete result[key];
            }
            return result;
        });
        if (normalized.some(item => !item.name) || new Set(normalized.map(item => item.name)).size !== normalized.length) {
            throw new Error('信息项名称不能为空或重复');
        }
        return normalized;
    }

    function itemSignature(items) {
        return JSON.stringify(normalizeItems(items).map(item => Object.keys(item).sort().map(key => [key, item[key]])));
    }

    function describeItems(items) {
        return normalizeItems(items).map(item => [item.name, item.type, item.length && '长度 ' + item.length,
            item.desensitize === '是' && '脱敏', item.rule].filter(Boolean).join(' · ')).join('\n') || '无信息项';
    }

    function catalogFormChanges(snapshot, data) {
        const differences = Object.keys(differenceFields).filter(key => key !== 'items' &&
            String(data[key] ?? '').trim() !== displayField(snapshot[key]).trim())
            .map(field => ({ field, original: displayField(snapshot[field]), actual: data[field] ?? '' }));
        const revised = normalizeItems(data.items);
        const itemsChanged = itemSignature(snapshot.items) !== itemSignature(revised);
        if (itemsChanged) differences.push({ field: 'items', original: describeItems(snapshot.items), actual: describeItems(revised) });
        return { differences, itemChanges: [], itemReplacement: itemsChanged ? revised : null };
    }

    function saveRecord(batchId, recordId, data) {
        return mutate(batches => {
            const batch = batchOf(batches, batchId);
            expect(batch.state, ['盘点中']);
            const row = recordId ? recordOf(batch, recordId) : { id: uid(), inScope: false, fromCatalog: '' };
            if (row.order) throw new Error('该条差异已关联工单，请在工单中处理');
            expect(data.conclusion, row.fromCatalog ? conclusions.filter(value => value !== conclusions[1]) : [conclusions[1]]);
            if (data.conclusion !== '正常' && !data.note?.trim()) throw new Error('请填写差异或发现说明');
            if (data.conclusion === '目录信息有差异') {
                data.differences = validateDifferences(data, row.snapshot || data.snapshot || row);
            }
            if (!row.fromCatalog && (!data.name?.trim() || !data.sourceSystem?.trim() || !data.department?.trim())) {
                throw new Error('请填写新发现资源的名称、来源系统和责任部门');
            }
            if (data.directoryCode && batch.resources.some(item => item.id !== row.id &&
                (item.directoryCode === data.directoryCode || item.fromCatalog === data.directoryCode))) {
                throw new Error('该目录编码已在本批次中');
            }
            Object.assign(row, data, { checkedAt: now(), checkedBy: batch.owner, legacy: false });
            if (!recordId) batch.resources.push(row);
        });
    }

    function removeRecord(batchId, recordId) {
        return mutate(batches => {
            const batch = batchOf(batches, batchId);
            expect(batch.state, ['盘点中']);
            const row = recordOf(batch, recordId);
            if (row.order) throw new Error('已关联工单的明细不能移除');
            batch.resources = batch.resources.filter(item => item.id !== row.id);
        });
    }

    function progress(batch) {
        const scope = batch.resources.filter(row => row.inScope ?? Boolean(row.fromCatalog));
        return { done: scope.filter(row => row.conclusion).length, total: scope.length };
    }

    function disposition(row) {
        if (row.order) return {
            草稿: '待提交', 待审核: '办理中', 已退回: '退回待改', 已通过: '已结案'
        }[row.order.state];
        if (row.resolution) return '已结案';
        if (row.conclusion === '正常' || !row.conclusion) return '—';
        return '待处置';
    }

    function makeOrder(batchId, recordId) {
        return mutate(batches => {
            const batch = batchOf(batches, batchId);
            expect(batch.state, ['已完成'], '请先完成批次确认');
            const row = recordOf(batch, recordId);
            if (row.order || row.resolution) throw new Error('该记录已有处置结果');
            const type = { 发现未登记资源: '发布', 目录信息有差异: '变更', 资源已停用: '下架' }[row.conclusion];
            if (!type) throw new Error('该结果不需要目录工单');
            const id = uid();
            row.order = {
                id, code: 'PDGD-' + shortCode(id), type, state: '草稿', createdAt: now(),
                name: row.name, sourceSystem: row.sourceSystem || '', department: row.department || batch.department,
                differences: differencesOf(row), itemChanges: row.itemChanges || [], itemReplacement: row.itemReplacement, snapshot: row.snapshot,
                category: row.catalogDraft?.category || '',
                note: row.note, fromCatalog: row.fromCatalog, catalogVersion: row.snapshot?.update || '',
                summary: row.catalogDraft?.summary || row.note, catalogDraft: row.catalogDraft
            };
            return id;
        });
    }

    function findOrders(batches = load()) {
        return batches.flatMap(batch => batch.resources.filter(row => row.order).map(row => ({ batch, row, order: row.order })));
    }

    function submitOrder(id, data, catalog) {
        return mutate(batches => {
            const entry = findOrders(batches).find(item => item.order.id === id);
            if (!entry) throw new Error('找不到目录工单');
            const { order } = entry;
            expect(order.state, ['草稿', '已退回']);
            if (!data.note?.trim()) throw new Error('请填写办理说明');
            if (order.type === '发布' && (!data.name?.trim() || !data.summary?.trim() || !data.sourceSystem?.trim() || !data.category?.trim())) {
                throw new Error('请补齐目录名称、来源系统、分类和摘要');
            }
            if (order.type !== '发布') {
                const current = catalog.find(row => row.code === order.fromCatalog && row.status !== '已下架');
                if (!current) throw new Error('原目录已不存在或已下架，请核实处置方式');
                order.catalogVersion = current.update || '';
                if (order.type === '变更') {
                    if (Array.isArray(order.itemReplacement) && itemSignature(current.items) !== itemSignature(order.snapshot?.items)) {
                        throw new Error('原目录的信息项已经更新，请重新核对后再提交');
                    }
                    data.differences = validateDifferences({ ...data, itemReplacement: order.itemReplacement }, current);
                }
                if (order.type === '下架' && !data.impactChecked) throw new Error('请先核查关联服务及有效授权');
            }
            Object.assign(order, data, { state: '待审核', submittedAt: now() });
        });
    }

    function displayField(value) {
        return Array.isArray(value) ? value.map(item => item.name).join('、') : String(value ?? '');
    }

    function differencesOf(record) {
        return record.differences || (record.field ? [{ field: record.field, original: record.original, actual: record.actual }] : []);
    }

    function changedItems(items, changes) {
        const original = items || [];
        const edits = new Map();
        const added = [];
        for (const { action, from, to, type } of changes) {
            if (action === '新增') {
                if (!to?.trim()) throw new Error('请填写新增信息项名称');
                added.push({ name: to.trim(), ...(type?.trim() ? { type: type.trim() } : {}) });
                continue;
            }
            if (!['改名', '移除'].includes(action) || !original.some(item => item.name === from) || edits.has(from)) {
                throw new Error('请选择原目录中存在且未重复调整的信息项');
            }
            if (action === '改名' && (!to?.trim() || to.trim() === from)) throw new Error('请填写不同的新名称');
            edits.set(from, action === '移除' ? null : to.trim());
        }
        const result = original.filter(item => edits.get(item.name) !== null)
            .map(item => edits.has(item.name) ? { ...item, name: edits.get(item.name) } : item).concat(added);
        if (new Set(result.map(item => item.name)).size !== result.length) throw new Error('变更后的信息项名称不能重复');
        return result;
    }

    function proposedItems(record, items) {
        if (Array.isArray(record.itemReplacement)) return record.itemReplacement;
        if (record.itemChanges?.length) return changedItems(items, record.itemChanges);
        const legacy = differencesOf(record).find(row => row.field === 'items');
        if (!legacy) return items || [];
        return legacy.actual.split(/[、，,\n]/).map(name => name.trim()).filter(Boolean)
            .map(name => items?.find(item => item.name === name) || { name });
    }

    function validateDifferences(record, snapshot) {
        const differences = differencesOf(record);
        const changes = record.itemChanges || [];
        if (!differences.length && !changes.length) throw new Error('请至少添加一项目录差异或信息项调整');
        const fields = new Set();
        const result = differences.map(change => {
            const { field } = change;
            if (!Object.hasOwn(differenceFields, field) || fields.has(field)) throw new Error('请选择差异字段，同一字段只能添加一次');
            if (field === 'items' && changes.length) throw new Error('请使用同一种信息项调整方式');
            fields.add(field);
            if (field === 'items' && Array.isArray(record.itemReplacement)) {
                if (itemSignature(record.itemReplacement) === itemSignature(snapshot.items)) throw new Error('信息项没有变化');
                return { field, original: describeItems(snapshot.items), actual: describeItems(record.itemReplacement) };
            }
            const original = displayField(snapshot[field]);
            const actual = change.actual?.trim();
            if (actual === undefined || (!actual && !['remark', 'contact', 'contactPhone'].includes(field)) || actual === original.trim()) {
                throw new Error('请填写不同于原值的实际值：' + differenceFields[field]);
            }
            return { field, original, actual };
        });
        if (changes.length) changedItems(snapshot.items, changes);
        return result;
    }

    function reviewOrder(id, approve, opinion, catalog) {
        return mutate(batches => {
            const entry = findOrders(batches).find(item => item.order.id === id);
            if (!entry) throw new Error('找不到目录工单');
            const { order } = entry;
            expect(order.state, ['待审核']);
            if (!approve && !opinion.trim()) throw new Error('请填写退回原因');
            if (approve && order.type !== '发布') {
                const current = catalog.find(row => row.code === order.fromCatalog && row.status !== '已下架');
                if (!current || (current.update || '') !== order.catalogVersion) {
                    throw new Error('目录已变化，请退回工单重新核对后提交');
                }
            }
            order.state = approve ? '已通过' : '已退回';
            order.opinion = opinion;
            order.reviewedAt = now();
            if (approve) {
                const resultCode = order.fromCatalog || order.catalogDraft?.catalogCode || 'DIR-' + shortCode(order.id);
                if (order.type === '发布' && catalog.some(row => row.code === resultCode)) throw new Error('该目录编码已存在，请核实后再审核');
                order.resultCode = resultCode;
            }
        });
    }

    function closeException(batchId, recordId, kind, note, linkedCode = '') {
        return mutate(batches => {
            const batch = batchOf(batches, batchId);
            expect(batch.state, ['已完成']);
            const row = recordOf(batch, recordId);
            if (row.order || row.resolution || !['待处置', '待复核'].includes(disposition(row))) throw new Error('该记录不能重复处置');
            if (!note.trim()) throw new Error('请填写处置说明');
            row.resolution = { kind, note, linkedCode, at: now() };
        });
    }

    function applyApprovedCatalogOrders(rows) {
        const byCode = new Map(rows.map(row => [row.code, row]));
        const approved = findOrders().filter(entry => entry.order.state === '已通过')
            .sort((left, right) => left.order.reviewedAt.localeCompare(right.order.reviewedAt));
        for (const { batch, order } of approved) {
            const update = order.reviewedAt;
            if (order.type === '发布') {
                byCode.set(order.resultCode, {
                    ...order.catalogDraft, id: order.resultCode, code: order.resultCode, name: order.name, dept: order.department,
                    sourceSystem: order.sourceSystem, summary: order.summary, status: '未接入',
                    registered: '否', category: order.category || '', share: order.share || '不予共享', update, items: order.catalogDraft?.items || [],
                    appSystem: order.sourceSystem, inventoryUrl: detail(batch.id)
                });
            } else {
                const current = byCode.get(order.fromCatalog);
                if (!current) continue;
                const revised = { ...current, update };
                if (order.type === '下架') revised.status = '已下架';
                else {
                    for (const { field, actual } of differencesOf(order)) {
                        if (!Object.hasOwn(differenceFields, field)) continue;
                        revised[field] = field === 'items' && Array.isArray(order.itemReplacement) ? order.itemReplacement
                            : field === 'items' ? actual.split(/[、，,\n]/).map(name => name.trim()).filter(Boolean)
                                .map(name => current.items?.find(item => item.name === name) || { name })
                            : actual;
                    }
                    if (order.itemChanges?.length) revised.items = changedItems(current.items, order.itemChanges);
                }
                byCode.set(current.code, revised);
            }
        }
        return [...byCode.values()];
    }

    return {
        listUrl, detailUrl, orderUrl, auditUrl, conclusions, differenceFields,
        load, date, detail, saveBatch, changeBatch, addCatalogs, saveRecord, removeRecord, progress,
        disposition, makeOrder, findOrders, submitOrder, reviewOrder, closeException, applyApprovedCatalogOrders, displayField, differencesOf, catalogFormChanges, proposedItems
    };
})();
