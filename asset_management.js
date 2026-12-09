(() => {
    const views = {
        'asset-registration': '数据资产登记',
        'asset-ledger': '数据资产台账',
        'asset-maintenance': '数据资产维护'
    };
    const params = new URLSearchParams(location.search);
    const requestedView = params.get('nav');
    const view = Object.hasOwn(views, requestedView) ? requestedView : 'asset-registration';
    const registration = view === 'asset-registration';
    const maintenance = view === 'asset-maintenance';
    const byId = id => document.getElementById(id);
    const dialog = byId('asset-dialog');
    const content = byId('dialog-content');
    const search = byId('asset-search');
    const category = byId('asset-category');
    const topic = byId('asset-topic');
    const catalog = getPublishedCatalog();
    const catalogByCode = new Map(catalog.map(resource => [resource.code, resource]));
    const { load, directoryCodes } = assetStore;
    const fields = {
        name: '资产名称', code: '资产编号', type: '资产类型', category: '资产分类',
        topic: '资产主题', department: '责任部门', owner: '管理人', usage: '使用情况',
        responsibility: '权责说明'
    };
    const requiredFields = Object.keys(fields).filter(key => !['usage', 'topic'].includes(key));
    let statusFilter = '';
    let createSort = '';
    const maintenanceStatusClass = {
        '已登记': 'text-[#16a34a] bg-[#f0fdf4]',
        '变更中': 'text-[#d97706] bg-[#fffbeb]',
        '已注销': 'text-[#909399] bg-[#f4f4f5]'
    };

    function update(id, transform, message) {
        try {
            assetStore.update(id, transform);
        } catch (error) {
            return error.message || '保存失败，请重试';
        }
        dialog.close();
        byId('asset-notice').textContent = message;
        render();
        return '';
    }

    function describeResource(code) {
        const resource = catalogByCode.get(code);
        return resource ? `${resource.name}（${code}）` : code;
    }

    function button(label, handler) {
        const node = document.createElement('button');
        node.type = 'button';
        node.className = 'text-[#194AD1] hover:underline mr-3 whitespace-nowrap';
        node.textContent = label;
        node.onclick = handler;
        return node;
    }

    function open(title) {
        byId('dialog-title').textContent = title;
        content.replaceChildren();
        if (!dialog.open) dialog.showModal();
    }

    function line(label, value) {
        const p = document.createElement('p');
        p.className = 'mb-2 whitespace-pre-wrap break-words';
        p.textContent = `${label}：${value || '—'}`;
        content.append(p);
    }

    function showMaintenanceForm(asset) {
        open('资产变更');
        content.append(byId('asset-form-template').content.cloneNode(true));
        const form = byId('asset-form');
        const get = key => form.elements.namedItem(key);
        for (const key of Object.keys(fields)) get(key).value = asset[key] || '';
        get('code').readOnly = true;
        get('topic').required = false;
        get('reason').required = true;
        byId('asset-change-reason').hidden = false;
        const codes = directoryCodes(asset);
        for (const resource of catalog) {
            get('resources').add(new Option(describeResource(resource.code), resource.code, false,
                codes.includes(resource.code)));
        }
        for (const code of codes.filter(code => !catalogByCode.has(code))) {
            get('resources').add(new Option(describeResource(code), code, false, true));
        }
        get('resources').disabled = Boolean(asset.catalogCode);
        form.onsubmit = event => {
            event.preventDefault();
            const data = Object.fromEntries(Object.keys(fields).map(key => [key, get(key).value.trim()]));
            const resources = Array.from(get('resources').selectedOptions, option => option.value);
            const reason = get('reason').value.trim();
            const message = byId('asset-form-message');
            if (requiredFields.some(key => !data[key]) || !resources.length || !reason) {
                message.textContent = '请填写完整信息，并至少关联一项目录资源';
                return;
            }
            message.textContent = update(asset.id, (current, records) => {
                if (!['已通过', '已停用'].includes(current.status)) {
                    throw new Error('资产状态已变化，请刷新后重试');
                }
                if (!current.catalogCode && resources.some(code => !directoryCodes(current).includes(code) &&
                    records.some(other => other.id !== current.id && ['已通过', '已停用'].includes(other.status) && directoryCodes(other).includes(code)))) {
                    throw new Error('所选目录已有有效资产卡');
                }
                return {
                    ...current, ...data, code: current.code, resources, reassessment: true,
                    history: assetStore.history(current, '资产变更，待重新评估', reason)
                };
            }, '资产变更已保存，待重新评估');
        };
    }

    function transition(asset, label, allowed, newStatus, reasonRequired = false) {
        open(label);
        line('资产', asset.name);
        line('当前状态', asset.status);
        const form = document.createElement('form');
        const reason = document.createElement('textarea');
        reason.placeholder = '请输入原因';
        reason.setAttribute('aria-label', '处理原因');
        reason.required = reasonRequired;
        reason.className = 'block w-full border rounded-md p-2 my-3';
        const message = document.createElement('p');
        message.setAttribute('role', 'alert');
        message.className = 'text-red-600 mb-2';
        const submit = document.createElement('button');
        submit.textContent = `确认${label}`;
        submit.className = 'px-4 py-2 bg-[#194AD1] text-white rounded-md';
        if (reasonRequired) form.append(reason);
        form.append(message, submit);
        content.append(form);
        form.onsubmit = event => {
            event.preventDefault();
            const note = reason.value.trim();
            if (reasonRequired && !note) {
                message.textContent = '请输入原因';
                return;
            }
            message.textContent = update(asset.id, current => {
                if (!allowed.includes(current.status) || (label === '完成变更' && !current.reassessment)) {
                    throw new Error('资产状态已变化，请刷新后重试');
                }
                return { ...current, status: newStatus || current.status,
                    reassessment: label === '完成变更' ? false : current.reassessment,
                    history: assetStore.history(current, label, note) };
            }, `已确认${label}`);
        };
    }

    function fillFilter(select, records, key, label) {
        const value = select.value;
        const values = [...new Set(records.map(asset => asset[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
        select.replaceChildren(new Option(label, ''), ...values.map(item => new Option(item, item)));
        if (values.includes(value)) select.value = value;
    }

    function maintenanceStatus(asset) {
        if (['已注销', '已停用'].includes(asset.status)) return '已注销';
        return asset.reassessment ? '变更中' : '已登记';
    }

    function displayStatus(asset) {
        if (maintenance) return maintenanceStatus(asset);
        return asset.reassessment ? `${asset.status} · 待重新评估` : asset.status;
    }

    function render() {
        let records;
        try {
            records = load().filter(asset => registration || ['已通过', '已停用', '已注销'].includes(asset.status));
        } catch {
            byId('asset-notice').textContent = '无法读取本地资产记录';
            return;
        }
        fillFilter(category, records, 'category', '全部');
        fillFilter(topic, records, 'topic', '全部');
        const keyword = search.value.trim().toLocaleLowerCase();
        let results = records.filter(asset =>
            (!category.value || asset.category === category.value) &&
            (!topic.value || asset.topic === topic.value) &&
            (!statusFilter || displayStatus(asset) === statusFilter) &&
            [asset.name, asset.code, ...directoryCodes(asset).map(describeResource)]
                .some(value => String(value || '').toLocaleLowerCase().includes(keyword)));
        if (createSort) {
            results = [...results].sort((a, b) => {
                const left = String(a.createdAt || '');
                const right = String(b.createdAt || '');
                return createSort === 'asc' ? left.localeCompare(right) : right.localeCompare(left);
            });
        }
        const rows = byId('asset-rows');
        rows.replaceChildren();
        byId('asset-total').textContent = results.length;
        if (!results.length) {
            const cell = rows.insertRow().insertCell();
            cell.colSpan = 9;
            cell.className = 'p-9 text-center text-[#909399]';
            cell.textContent = '暂无匹配的资产';
        }
        results.forEach((asset, index) => {
            const row = rows.insertRow();
            row.className = 'border-b border-gray-100 hover:bg-gray-50';
            const status = displayStatus(asset);
            [index + 1, asset.code || '—', asset.name, asset.type || '—',
                directoryCodes(asset).map(code => catalogByCode.get(code)?.name || code).join('、') || '—',
                asset.department || '—', status,
                asset.createdAt ? String(asset.createdAt).replace('T', ' ').slice(0, 19) : '—'].forEach((value, column) => {
                const cell = row.insertCell();
                cell.className = 'px-3.5 py-4 whitespace-nowrap text-[#606266]';
                if (column === 4) {
                    cell.classList.add('truncate', 'max-w-[240px]');
                    cell.title = value;
                }
                if (column === 6 && maintenance) {
                    const wrap = document.createElement('span');
                    wrap.className = `inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[13px] ${maintenanceStatusClass[value] || 'text-[#606266] bg-gray-100'}`;
                    const dot = document.createElement('span');
                    dot.className = 'w-1.5 h-1.5 rounded-full bg-current';
                    const text = document.createElement('span');
                    text.textContent = value;
                    wrap.append(dot, text);
                    cell.append(wrap);
                } else {
                    cell.textContent = value;
                }
                if (column === 2) cell.classList.add('font-medium', 'text-[#303133]');
            });
            const actions = row.insertCell();
            actions.className = 'px-3.5 py-4 whitespace-nowrap';
            actions.append(button(view === 'asset-ledger' ? '资产详情／画像' : '查看',
                () => location.assign(assetStore.profileUrl(asset.id, view))));
            if (registration && ['草稿', '已退回', '已撤回'].includes(asset.status)) {
                actions.append(button('编辑', () => location.assign(assetStore.formUrl + '&id=' + encodeURIComponent(asset.id))),
                    button('删除', () => {
                        if (!confirm('删除后不可恢复，确定删除该资产登记？')) return;
                        assetStore.remove(asset.id);
                        render();
                    }));
            }
            if (registration && asset.status === '待审核') {
                actions.append(button('撤回', () => transition(asset, '撤回', ['待审核'], '已撤回')));
            }
            if (maintenance) {
                if (status === '已登记') {
                    actions.append(button('变更', () => showMaintenanceForm(asset)),
                        button('注销', () => transition(asset, '注销', ['已通过'], '已注销', true)));
                } else if (status === '变更中') {
                    actions.append(button('完成变更', () =>
                        transition(asset, '完成变更', ['已通过', '已停用'], null, true)));
                }
            }
        });
    }

    byId('asset-title').textContent = views[view];
    byId('breadcrumb-current').textContent = views[view];
    document.title = `数据资产平台 - ${views[view]}`;
    byId('asset-new').classList.toggle('hidden', !registration);
    byId('asset-new').onclick = () => location.assign(assetStore.formUrl);
    byId('dialog-close').onclick = () => dialog.close();
    byId('asset-query').onclick = render;
    byId('asset-reset').onclick = () => {
        search.value = '';
        category.value = '';
        topic.value = '';
        statusFilter = '';
        render();
    };
    search.oninput = category.onchange = topic.onchange = render;
    const statusOptions = {
        'asset-registration': ['草稿', '待审核', '已通过', '已退回', '已撤回', '已注销'],
        'asset-ledger': ['已通过', '已停用', '已注销'],
        'asset-maintenance': ['已登记', '变更中', '已注销']
    }[view];
    const statusMenu = byId('status-filter-menu');
    statusMenu.replaceChildren(...[''].concat(statusOptions).map(value => {
        const option = document.createElement('button');
        option.type = 'button';
        option.dataset.status = value;
        option.className = 'block w-full text-left px-3 py-1.5 text-sm text-[#606266] hover:bg-gray-50';
        option.textContent = value || '全部';
        option.onclick = () => {
            statusFilter = value;
            statusMenu.classList.add('hidden');
            render();
        };
        return option;
    }));
    byId('status-filter-btn').onclick = event => {
        event.stopPropagation();
        statusMenu.classList.toggle('hidden');
    };
    document.addEventListener('click', () => statusMenu.classList.add('hidden'));
    byId('create-sort').onclick = () => {
        createSort = createSort === 'asc' ? 'desc' : 'asc';
        byId('create-sort-icon').className = createSort === 'asc'
            ? 'fa-solid fa-sort-up ml-1 text-[#194AD1] text-xs'
            : 'fa-solid fa-sort-down ml-1 text-[#194AD1] text-xs';
        render();
    };
    render();
    const result = params.get('result');
    if (result === 'draft' || result === 'submitted') {
        byId('asset-notice').textContent = result === 'draft' ? '草稿已保存' : '已提交审核';
    }
    if (view === 'asset-ledger' && params.has('id')) {
        const asset = load().find(item => item.id === params.get('id') && ['已通过', '已停用', '已注销'].includes(item.status));
        if (asset) location.replace(assetStore.profileUrl(asset.id));
    }
})();
