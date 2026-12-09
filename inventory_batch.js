(() => {
    const store = inventoryStore;
    const root = document.getElementById('inventory-app');
    const dialog = document.getElementById('inventory-dialog');
    const view = root.dataset.view;
    const query = new URLSearchParams(location.search);
    const batchId = query.get('batch');
    const readonly = query.get('readonly') === '1';
    const filter = {};
    const states = ['盘点中', '待确认', '已完成', '已取消'];
    const council = { submit: '提交确认', confirm: '确认完成', return: '退回盘点', cancel: '取消批次' };
    const input = 'w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600';
    const secondary = 'rounded-md border border-slate-200 px-3 py-2 hover:bg-slate-50';
    const primary = 'rounded-md bg-[#194AD1] px-4 py-2 text-white hover:bg-blue-700';
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const options = (values, current, all = '') => (all ? '<option value="">' + esc(all) + '</option>' : '') +
        values.map(value => '<option' + (value === current ? ' selected' : '') + '>' + esc(value) + '</option>').join('');
    const link = (href, label) => `<a class="text-[#194AD1] hover:underline" href="${esc(href)}">${esc(label)}</a>`;
    const button = (label, action, data = '', style = 'text-[#194AD1] hover:underline') =>
        `<button type="button" class="${style}" data-action="${action}" ${data}>${label}</button>`;
    const idAttr = (batch, row) => `data-batch="${esc(batch.id)}"${row ? ` data-row="${esc(row.id)}"` : ''}`;
    const textField = (name, value = '', type = 'text', required = false) =>
        `<input class="${input}" name="${name}" type="${type}" value="${esc(value)}" ${required ? 'required' : ''}>`;
    const selectField = (name, values, current, all) => `<select name="${name}" class="${input}">${options(values, current, all)}</select>`;
    const textArea = (name, value = '', required = false) =>
        `<textarea class="${input}" name="${name}" rows="3" ${required ? 'required' : ''}>${esc(value)}</textarea>`;
    const field = (label, control, wide = false) => `<label class="grid gap-1.5"><span class="font-medium">${label}</span>${control}</label>`;
    const participantField = () => `<div class="grid gap-1.5">
        <span class="font-medium">盘点人员</span>
        <div class="rounded-md border border-slate-300">
            <div class="flex cursor-pointer items-center justify-between px-3 py-2 text-sm" data-toggle-picker>
                <span id="participant-tags"></span>
                <i class="fa-solid fa-angle-down text-xs text-[#909399]"></i>
            </div>
            <div class="hidden max-h-[240px] space-y-2 overflow-auto border-t border-slate-200 p-3" id="participant-picker"></div>
        </div>
        <input type="hidden" name="participants">
    </div>`;
    const tag = label => `<span class="inline-flex items-center whitespace-nowrap rounded px-2 py-0.5 text-xs ${['正常','已完成','已结案'].includes(label) ? 'bg-[#F0F9EB] text-[#67C23A]' : ['待确认','待处置','退回待改','目录信息有差异'].includes(label) ? 'bg-[#FDF6EC] text-[#E6A23C]' : 'bg-gray-100 text-[#606266]'}">${esc(label)}</span>`;
    const unique = values => [...new Set(values.filter(Boolean))];
    const includes = (value, term) => String(value || '').toLowerCase().includes(term.trim().toLowerCase());
    const catalog = () => getPublishedCatalog().filter(row => row.status !== '已下架');
    const orgStructure = [
        { dept: '生产管理部', people: ['张伟', '李强', '王敏'] },
        { dept: '信息化中心', people: ['赵磊', '刘洋', '陈静'] },
        { dept: '客户服务中心', people: ['孙丽', '周涛', '吴敏'] },
        { dept: '运营部', people: ['郑凯', '冯雪'] },
        { dept: '研发部', people: ['何军', '许晨'] }
    ];

    function table(title, headers, rows, actions = '') {
        const panelSize = view === 'batch' ? 'shrink-0' : 'min-h-[260px] flex-1';
        const tableOverflow = view === 'batch' ? 'overflow-x-auto' : 'flex-1 overflow-auto';
        return `<section class="flex ${panelSize} flex-col rounded-lg bg-white shadow-[0_2px_12px_0_rgba(0,0,0,0.05)]">
            <div class="mx-3 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 py-4">
                <h2 class="text-[16px] font-bold text-[#303133]">${title}</h2>
                <div class="flex flex-wrap items-center gap-3">${actions}
                    ${button('<i class="fa-solid fa-rotate-right"></i><span class="sr-only">刷新</span>', 'refresh', 'title="刷新"', 'flex h-8 w-8 items-center justify-center rounded-md text-[#909399] hover:bg-blue-50 hover:text-[#194AD1]')}
                </div>
            </div>
            <div class="${tableOverflow} px-3"><table class="w-full text-left text-sm">
                <thead><tr class="bg-gray-50">${['序号', ...headers].map(value => `<th scope="col" class="whitespace-nowrap px-5 py-3 font-medium text-[#606266]">${value}</th>`).join('')}</tr></thead>
                <tbody>${rows.length ? rows.map((cells, index) => `<tr class="border-b border-gray-100 hover:bg-gray-50">
                    <td class="px-5 py-4 align-top text-[#303133]">${index + 1}</td>
                    ${cells.map(cell => `<td class="max-w-[260px] break-words px-5 py-4 align-top text-[#606266]">${cell}</td>`).join('')}
                </tr>`).join('') : `<tr><td colspan="${headers.length + 1}" class="py-10 text-center text-[#909399]">暂无数据</td></tr>`}</tbody>
            </table></div>
            <div class="mx-3 border-t border-gray-100 px-5 py-4 text-sm text-[#606266]">共 <span class="font-medium">${rows.length}</span> 条</div>
        </section>`;
    }

    function header(title, subtitle, actions = '', status = '') {
        return `<div class="flex flex-wrap items-start justify-between gap-3 rounded-lg bg-white px-5 py-3">
            <div><div class="flex flex-wrap items-center gap-2"><h1 class="text-xl font-semibold text-slate-900">${title}</h1>${status}</div>
                <p class="mt-1 text-sm text-slate-600">${subtitle}</p>
            </div>
            <div class="flex flex-wrap items-center gap-3">${actions}</div>
        </div>`;
    }

    function filters(fields) {
        const filterInput = 'h-8 w-[136px] rounded-md border border-gray-200 px-2.5 text-sm outline-none focus:border-[#194AD1]';
        return `<form id="inventory-filter" class="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3 rounded-lg bg-white px-5 py-3 shadow-[0_2px_12px_0_rgba(0,0,0,0.05)]">
            ${fields.map(([name, label, values]) => `<label class="flex items-center gap-2 whitespace-nowrap font-medium text-[#606266]">${label}：
                ${values ? `<select class="${filterInput}" name="${name}">${options(values, filter[name], '全部')}</select>` :
                    `<input class="${filterInput}" name="${name}" type="${name === 'due' ? 'date' : 'text'}" value="${esc(filter[name])}" placeholder="请输入">`}
                </label>`).join('')}
            <div class="ml-auto flex items-center gap-3">
                ${button('<i class="fa-solid fa-rotate-right mr-1 text-xs"></i>重置', 'clear', '', secondary)}
                <button class="${primary}"><i class="fa-solid fa-search mr-1 text-xs"></i>查询</button>
            </div>
        </form>`;
    }

    function renderStatusFilter() {
        return `<div id="inventory-status-filter" class="inline-flex items-center gap-1 whitespace-nowrap">
            <span>状态</span>
            ${button('<i class="fa-solid fa-filter text-xs" aria-hidden="true"></i>', 'toggle-state-filter',
                'aria-label="筛选状态" aria-expanded="false" aria-controls="inventory-status-options" title="筛选状态"',
                filter.state ? 'text-[#194AD1]' : 'text-[#909399] hover:text-[#194AD1] transition-colors')}
            <div id="inventory-status-options" hidden class="fixed z-50 w-[110px] rounded-md border border-gray-200 bg-white py-1 text-[13px] font-normal text-[#606266] shadow-lg">
                ${['', ...states].map(state => button(esc(state || '全部'), 'filter-state',
                    `data-state="${esc(state)}" aria-pressed="${state === (filter.state || '')}"`,
                    `block w-full px-3 py-1.5 text-left hover:bg-gray-50 ${state === (filter.state || '') ? 'bg-blue-50 text-[#194AD1]' : ''}`)).join('')}
            </div>
        </div>`;
    }

    function closeStatusFilter() {
        const menu = root.querySelector('#inventory-status-options');
        if (!menu || menu.hidden) return;
        menu.hidden = true;
        root.querySelector('[data-action="toggle-state-filter"]')?.setAttribute('aria-expanded', 'false');
    }

    function renderManage(batches) {
        const filtered = batches.filter(batch =>
            (!filter.keyword || includes(batch.name, filter.keyword)) &&
            (!filter.department || batch.department === filter.department) && (!filter.state || batch.state === filter.state));
        return filters([['keyword', '盘点名称'], ['department', '责任部门', unique(batches.map(row => row.department))]]) +
            table('盘点管理列表', ['盘点名称', '责任部门', '负责人', '核对进度', renderStatusFilter(), '创建时间', '操作'], filtered.map(batch => {
                const progress = store.progress(batch);
                const attrs = idAttr(batch);
                const actions = batch.state === '盘点中'
                    ? link(store.detail(batch.id), '盘点') + button('编辑', 'edit', attrs) +
                        button('取消', 'cancel', attrs, 'text-red-500 hover:text-red-600')
                    : link(store.detail(batch.id), '查看');
                return [`<div class="font-medium">${link(store.detail(batch.id), batch.name)}</div>`,
                    esc(batch.department), esc(batch.owner), `${progress.done}/${progress.total}`, tag(batch.state),
                    `<time class="whitespace-nowrap">${esc(store.date(batch.createdAt || batch.submittedAt))}</time>`,
                    `<div class="flex gap-3 whitespace-nowrap">${actions}</div>`];
            }), button('发起盘点', 'new', '', primary));
    }

    function renderList(batches) {
        const filtered = batches.filter(batch =>
            (!filter.keyword || includes(batch.name, filter.keyword)) &&
            (!filter.department || batch.department === filter.department) && (!filter.state || batch.state === filter.state));
        return filters([['keyword', '盘点名称'], ['department', '责任部门', unique(batches.map(row => row.department))]]) +
            table('盘点清单', ['盘点名称', '责任部门', '负责人', '核对进度', renderStatusFilter(), '创建时间', '操作'], filtered.map(batch => {
                const progress = store.progress(batch);
                const href = store.detail(batch.id).replace('nav=resource-inventory-manage', 'nav=inventory-list') + '&readonly=1';
                return [`<div class="font-medium">${link(href, batch.name)}</div>`,
                    esc(batch.department), esc(batch.owner), `${progress.done}/${progress.total}`, tag(batch.state),
                    `<time class="whitespace-nowrap">${esc(store.date(batch.createdAt || batch.submittedAt))}</time>`,
                    `<div class="flex gap-3 whitespace-nowrap">${link(href, '查看')}</div>`];
            }));
    }

    function recordActions(batch, row) {
        if (readonly) return `<div class="flex flex-wrap gap-2 whitespace-nowrap">${button('查看', 'record', idAttr(batch, row))}</div>`;
        const actions = [button(batch.state === '盘点中' ? '核对' : '查看', 'record', idAttr(batch, row))];
        if (batch.state === '盘点中' && !row.order) actions.push(button('移除', 'remove', idAttr(batch, row), 'text-slate-600 hover:underline'));
        if (row.order) actions.push(link(store.orderUrl + '&inventoryOrder=' + encodeURIComponent(row.order.id), '目录工单'));
        if (batch.state === '已完成' && ['待处置', '待复核'].includes(store.disposition(row))) {
            const actionLabel = { 发现未登记资源: '生成目录草稿', 目录信息有差异: '发起变更', 资源已停用: '发起下架' }[row.conclusion];
            if (actionLabel) actions.push(button(actionLabel, 'order', idAttr(batch, row)));
            actions.push(button('记录处置', 'resolve', idAttr(batch, row)));
        }
        return `<div class="flex flex-wrap gap-2 whitespace-nowrap">${actions.join('')}</div>`;
    }

    function recordTable(entries, actions = '') {
        return table('资源核对明细', ['资源名称 / 目录编号', '责任部门 / 来源系统', '核对结论',
            '差异说明', '处置人', '处置状态', '最近更新', '操作'], entries.map(({ batch, row }) => [
            `<div class="font-medium">${esc(row.name)}</div><div class="text-xs text-slate-500">${esc(row.order?.resultCode || row.resolution?.linkedCode || row.fromCatalog || row.directoryCode || '未编目')}</div>`,
            `<div>${esc(row.department || batch.department)}</div><div class="text-xs text-slate-500">${esc(row.sourceSystem || '—')}</div>`,
            tag(row.conclusion || (row.legacy ? '历史记录' : '待核对')) +
                (row.conclusion === '目录信息有差异' ? `<div class="mt-1 whitespace-nowrap text-xs text-[#909399]">${store.differencesOf(row).length + (row.itemChanges?.length || 0)} 项差异</div>` : ''),
            esc(row.note || '—'), esc(row.assignee || '—'), tag(store.disposition(row)),
            esc(store.date(row.order?.reviewedAt || row.resolution?.at || row.order?.submittedAt || row.checkedAt)), recordActions(batch, row)
        ]), actions);
    }

    function renderBatch(batch) {
        if (!batch) return header('未找到盘点批次', '请从盘点管理选择要查看的批次。');
        const progress = store.progress(batch);
        const attrs = idAttr(batch);
        const actions = readonly ? [] : [
            ...(batch.state === '盘点中' ? [button('编辑', 'edit', attrs, secondary), button('提交确认', 'submit', attrs, primary)] : []),
            ...(batch.state === '待确认' ? [button('退回盘点', 'return', attrs, secondary), button('确认完成', 'confirm', attrs, primary)] : []),
            ...(['盘点中', '待确认'].includes(batch.state) ? [button('取消批次', 'cancel', attrs, secondary)] : [])
        ];
        const info = [['责任部门', batch.department], ['负责人', batch.owner],
            ['盘点人员', batch.participants?.join('、')], ['盘点说明', batch.description]];
        const created = '创建时间 ' + esc(store.date(batch.createdAt || batch.submittedAt));
        const newCount = batch.resources.filter(row => row.conclusion === '发现未登记资源').length;
        const counts = `<div class="flex flex-wrap items-center gap-3 text-sm text-[#606266]">
            <span class="whitespace-nowrap">核对进度 <strong class="text-[#303133]">${progress.done}/${progress.total}</strong></span>
            <span class="whitespace-nowrap">新发现 <strong class="text-[#303133]">${newCount}</strong></span>
        </div>`;
        const recordButtons = batch.state === '盘点中' && !readonly
            ? button('纳入已发布目录', 'catalog', attrs, secondary) + button('添加新目录', 'new-directory', attrs, primary)
            : '';
        return header(esc(batch.name), created, actions.join(''), tag(batch.state)) +
            `<section class="rounded-lg bg-white px-5 py-3">
                <dl class="grid gap-3 md:grid-cols-3">${info.map(([label, value]) => `<div><dt class="text-xs text-slate-500">${label}</dt><dd class="mt-1">${esc(value || '—')}</dd></div>`).join('')}</dl></section>` +
            recordTable(batch.resources.map(row => ({ batch, row })), counts + recordButtons) +
            (batch.history?.length ? `<section class="rounded-lg bg-white px-5 py-3"><h2 class="mb-3 font-semibold">批次办理记录</h2><ul class="space-y-2">${batch.history.map(event =>
                `<li>${esc(store.date(event.at))} · ${esc(council[event.action])} ${event.reason ? ' · ' + esc(event.reason) : ''}</li>`).join('')}</ul></section>` : '');
    }

    function render() {
        try {
            const batches = store.load();
            root.innerHTML = view === 'manage' ? renderManage(batches)
                : view === 'list' ? renderList(batches)
                    : renderBatch(batches.find(batch => batch.id === batchId));
        } catch (error) {
            root.textContent = error.message;
        }
    }

    function modal(title, body, jobs = [], readOnly = false) {
        dialog.innerHTML = `<form class="bg-white">
            <div class="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-4"><h2 class="text-lg font-semibold">${title}</h2><button type="button" data-close aria-label="关闭">✕</button></div>
            <div class="grid gap-4 p-5 grid-cols-1">${body}</div>
            <p class="hidden px-5 pb-2 text-sm text-red-700" role="alert"></p>
            <div class="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t bg-white p-4"><button class="${secondary}" type="button" data-close>${readOnly ? '关闭' : '取消'}</button>
            ${jobs.map(([label, , style]) => `<button type="submit" data-job="${label}" class="${style || primary}">${label}</button>`).join('')}</div></form>`;
        const form = dialog.querySelector('form');
        form.querySelectorAll('[data-close]').forEach(btn => btn.onclick = () => dialog.close());
        form.onsubmit = event => {
            event.preventDefault();
            const action = jobs.find(([label]) => label === event.submitter?.dataset.job)?.[1] || jobs[0]?.[1];
            if (!action) return;
            try {
                action(new FormData(form));
                dialog.close();
                render();
            } catch (error) {
                const alert = form.querySelector('[role=alert]');
                alert.textContent = error.message;
                alert.classList.remove('hidden');
            }
        };
        if (!dialog.open) dialog.showModal();
        return form;
    }

    const values = form => Object.fromEntries([...form].map(([key, value]) => [key, value.trim()]));

    function editBatch(batch) {
        const formFields = [
            field('盘点名称', textField('name', batch?.name, 'text', true)),
            field('责任部门', textField('department', batch?.department || '生产管理部', 'text', true)),
            field('盘点负责人', textField('owner', batch?.owner || 'admin', 'text', true)),
            participantField(),
            field('盘点说明', textArea('description', batch?.description))
        ];
        const start = data => {
            const payload = values(data);
            payload.participants = unique(payload.participants.split(/[、，,]/).map(value => value.trim()));
            return payload;
        };
        const form = modal(batch ? '编辑盘点批次' : '发起盘点', formFields.join(''), [
            ['确认', data => {
                if (batch) store.saveBatch(batch.id, start(data));
                else location.href = store.detail(store.saveBatch(null, start(data)));
            }]
        ]);
        const deptInput = form.querySelector('input[name="department"]');
        const tags = form.querySelector('#participant-tags');
        const picker = form.querySelector('#participant-picker');
        const hidden = form.querySelector('input[name="participants"]');
        const selected = new Set(batch?.participants?.length ? batch.participants : []);
        let currentDept = deptInput.value.trim();
        const syncParticipants = () => {
            const names = [...selected];
            hidden.value = names.join('、');
            tags.textContent = names.length ? names.join('、') : '请选择人员';
            tags.className = names.length ? 'text-[#303133]' : 'text-[#909399]';
        };
        const renderPicker = () => {
            const group = orgStructure.find(item => item.dept === currentDept);
            const people = group ? group.people : [];
            picker.innerHTML = people.length
                ? `<div class="mb-1 text-xs font-medium text-[#909399]">${esc(currentDept)}</div>
                    <div class="grid grid-cols-2 gap-x-4 gap-y-1.5">${people.map(name => `<label class="flex items-center gap-1.5 text-sm"><input type="checkbox" value="${name}" class="rounded border-slate-300" ${selected.has(name) ? 'checked' : ''}>${name}</label>`).join('')}</div>`
                : '<div class="text-sm text-[#909399]">该部门暂无可选人员</div>';
            picker.querySelectorAll('input').forEach(input => input.onchange = () => {
                if (input.checked) selected.add(input.value);
                else selected.delete(input.value);
                syncParticipants();
            });
        };
        deptInput.oninput = () => {
            const dept = deptInput.value.trim();
            if (dept === currentDept) return;
            currentDept = dept;
            selected.clear();
            const group = orgStructure.find(item => item.dept === dept);
            if (group) selected.add(group.people[0]);
            renderPicker();
            syncParticipants();
        };
        form.querySelector('[data-toggle-picker]').onclick = () => picker.classList.toggle('hidden');
        if (!selected.size) {
            const group = orgStructure.find(item => item.dept === currentDept);
            if (group) selected.add(group.people[0]);
        }
        renderPicker();
        syncParticipants();
    }

    function pickCatalog(batch) {
        const existing = new Set(batch.resources.map(row => row.fromCatalog));
        const available = catalog().filter(row => !existing.has(row.code));
        const body = `<div class="space-y-2">
            <label class="block">搜索目录 <input class="${input} mt-1" id="inventory-catalog-filter" placeholder="按名称、编号或来源系统检索"></label>
            <div class="max-h-72 overflow-auto rounded-md border divide-y">${available.length ? available.map(row =>
                `<label class="flex items-start gap-3 p-3" data-catalog-name="${esc([row.name, row.code, row.sourceSystem].join(' '))}"><input type="checkbox" name="codes" value="${esc(row.code)}" class="mt-1">
                    <span>${esc(row.name)}<span class="block text-xs text-slate-500">${esc(row.code)} · ${esc(row.sourceSystem || '未填写来源系统')}</span></span></label>`).join('') :
                '<p class="p-4 text-slate-500">暂无可纳入目录。可返回添加新目录。</p>'}</div></div>`;
        const form = modal('纳入已发布目录', body, available.length ? [['纳入批次', data => store.addCatalogs(batch.id, data.getAll('codes'), catalog())]] : [], !available.length);
        form.querySelector('#inventory-catalog-filter').oninput = event => {
            form.querySelectorAll('[data-catalog-name]').forEach(row => row.classList.toggle('hidden', !includes(row.dataset.catalogName, event.target.value)));
        };
    }

    function openDirectoryForm(batch, row, onChanges) {
        const isChange = Boolean(row?.fromCatalog);
        const original = row?.snapshot || (isChange && catalog().find(entry => entry.code === row.fromCatalog)) || {};
        const current = isChange ? { ...original, catalogCode: row.fromCatalog } : { ...(row?.catalogDraft || {}) };
        if (isChange) {
            for (const change of store.differencesOf(row)) {
                if (change.field !== 'items') current[change.field] = change.actual;
            }
            current.items = store.proposedItems(row, original.items);
        }
        const popup = document.createElement('dialog');
        popup.className = 'h-[min(820px,92vh)] max-h-[92vh] w-[min(1040px,96vw)] max-w-[96vw] rounded-xl p-0 shadow-xl backdrop:bg-slate-900/40';
        const frame = document.createElement('iframe');
        frame.title = isChange ? '变更目录内容' : '添加新目录';
        frame.className = 'block h-full w-full border-0';
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'absolute right-4 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-md bg-white text-lg text-[#606266] hover:bg-gray-100';
        close.setAttribute('aria-label', '关闭目录编制');
        close.textContent = '×';
        close.onclick = () => popup.close();
        frame.src = 'catalog_add.html?mode=inventory';
        popup.append(frame, close);
        document.body.appendChild(popup);
        const localFile = location.protocol === 'file:';
        const send = (kind, payload) => frame.contentWindow.postMessage({ source: 'inventory-page', kind, payload },
            localFile ? '*' : location.origin);
        const onMessage = event => {
            const expectedOrigin = event.origin === location.origin || (localFile && event.origin === 'null');
            if (event.source !== frame.contentWindow || !expectedOrigin || event.data?.source !== 'inventory-catalog-form') return;
            if (event.data.kind === 'ready') {
                send('init', { mode: isChange ? 'change' : 'new', values: current, department: batch.department });
            } else if (event.data.kind === 'cancel') {
                popup.close();
            } else if (event.data.kind === 'save') {
                try {
                    const data = event.data.payload;
                    if (!isChange && catalog().some(entry => entry.code === data.catalogCode)) throw new Error('此目录编码已存在，请核实后再添加');
                    if (isChange) {
                        const change = store.catalogFormChanges(original, data);
                        if (!change.differences.length) throw new Error('尚未修改目录内容，请修改后保存或点击取消');
                        onChanges({ ...change, snapshot: original });
                        popup.close();
                    } else {
                        store.saveRecord(batch.id, row?.id, {
                            name: data.name, directoryCode: data.catalogCode, department: data.dept, sourceSystem: data.sourceSystem,
                            conclusion: '发现未登记资源', note: data.summary, catalogDraft: data, assignee: row?.assignee || batch.owner
                        });
                        popup.close();
                        render();
                    }
                } catch (error) {
                    send('error', error.message);
                }
            }
        };
        window.addEventListener('message', onMessage);
        popup.addEventListener('close', () => {
            window.removeEventListener('message', onMessage);
            popup.remove();
        }, { once: true });
        popup.showModal();
    }

    function recordForm(batch, row) {
        if (readonly || batch.state !== '盘点中') {
            const info = [['资源名称', row.name], ['目录编号', row.fromCatalog], ['来源系统', row.sourceSystem],
                ['责任部门', row.department || batch.department], ['核对人', row.checkedBy], ['核对时间', store.date(row.checkedAt)],
                ['核对结论', row.conclusion || '历史记录'],
                ['差异说明', row.note], ['处置结果', row.resolution?.note || row.order?.opinion]];
            const differences = inventoryDifferences.readOnly(row);
            modal('核对记录', info.map(([label, value]) => field(label, `<span class="whitespace-pre-wrap rounded-md bg-slate-50 p-2">${esc(value || '—')}</span>`)).join('') +
                (differences ? `<div class="">${differences}</div>` : ''), [], true);
            return;
        }
        if (!row?.fromCatalog) {
            openDirectoryForm(batch, row);
            return;
        }
        const allowed = store.conclusions.filter(item => item !== '发现未登记资源');
        let pendingChanges = row.conclusion === '目录信息有差异' ? row : null;
        const fields = [
            field('资源名称', `<span>${esc(row.name)} · ${esc(row.fromCatalog)}</span>`),
            field('责任部门', `<span>${esc(row.department || batch.department)}</span>`),
            field('来源系统', `<span>${esc(row.sourceSystem || '—')}</span>`),
            field('核对结论', selectField('conclusion', allowed, row.conclusion || '正常')),
            `<section id="inventory-directory-change" class="hidden rounded-lg border border-gray-200 p-3">
                <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 class="font-semibold">变更内容</h3>
                    <button id="inventory-edit-directory" type="button" class="${secondary} text-[#194AD1]">变更目录内容</button>
                </div>
                <div id="inventory-change-preview"></div>
            </section>`,
            field('核对说明', textArea('note', row.note), true),
            field('处置人', textField('assignee', row.assignee || batch.owner))
        ];
        const form = modal('核对资源', fields.join(''), [['保存核对结果', data => {
            const result = values(data);
            if (result.conclusion === '目录信息有差异') {
                if (!pendingChanges || !inventoryDifferences.readOnly(pendingChanges)) {
                    throw new Error('请点击「变更目录内容」，填写并保存差异后再保存核对结果');
                }
                Object.assign(result, {
                    differences: store.differencesOf(pendingChanges),
                    itemChanges: pendingChanges.itemChanges || [],
                    itemReplacement: pendingChanges.itemReplacement || null,
                    snapshot: pendingChanges.snapshot,
                    note: result.note || '依据盘点结果核对目录信息'
                });
            } else Object.assign(result, { differences: [], itemChanges: [], itemReplacement: null });
            store.saveRecord(batch.id, row.id, result);
        }]]);
        const conclusion = form.elements.conclusion;
        const section = form.querySelector('#inventory-directory-change');
        const preview = form.querySelector('#inventory-change-preview');
        const update = () => {
            const hasChanges = conclusion.value === '目录信息有差异';
            section.classList.toggle('hidden', !hasChanges);
            form.elements.note.required = conclusion.value !== '正常' && !hasChanges;
            preview.innerHTML = (pendingChanges && inventoryDifferences.readOnly(pendingChanges)) ||
                '<p class="text-sm text-[#909399]">尚未记录变更，点击「变更目录内容」填写实际情况。</p>';
        };
        conclusion.onchange = update;
        form.querySelector('#inventory-edit-directory').onclick = () => {
            openDirectoryForm(batch, pendingChanges ? { ...row, ...pendingChanges } : row, changes => {
                pendingChanges = changes;
                update();
            });
        };
        update();
    }

    root.addEventListener('submit', event => {
        if (event.target.id !== 'inventory-filter') return;
        event.preventDefault();
        Object.assign(filter, values(new FormData(event.target)));
        render();
    });
    root.addEventListener('click', event => {
        const target = event.target.closest('[data-action]');
        if (!target) return;
        const { action, batch: id, row: recordId } = target.dataset;
        if (action === 'toggle-state-filter') {
            const menu = root.querySelector('#inventory-status-options');
            if (!menu.hidden) { closeStatusFilter(); return; }
            const trigger = target.getBoundingClientRect();
            menu.hidden = false;
            menu.style.left = Math.max(8, Math.min(trigger.left, window.innerWidth - menu.offsetWidth - 8)) + 'px';
            menu.style.top = (trigger.bottom + 8 + menu.offsetHeight <= window.innerHeight
                ? trigger.bottom + 8
                : Math.max(8, trigger.top - menu.offsetHeight - 8)) + 'px';
            target.setAttribute('aria-expanded', 'true');
            return;
        }
        if (action === 'filter-state') {
            filter.state = target.dataset.state;
            render();
            root.querySelector('[data-action="toggle-state-filter"]')?.focus();
            return;
        }
        const batch = store.load().find(item => item.id === id);
        const row = batch?.resources.find(item => item.id === recordId);
        if (action === 'refresh') render();
        else if (action === 'clear') {
            Object.keys(filter).forEach(key => delete filter[key]);
            render();
        } else if (action === 'new' || action === 'edit') editBatch(batch);
        else if (action === 'catalog') pickCatalog(batch);
        else if (action === 'new-directory') openDirectoryForm(batch);
        else if (action === 'record') recordForm(batch, row);
        else if (action === 'remove') modal('移除核对记录', '<p class="">移除后该条记录将不计入本次盘点。</p>', [['确认移除', () => store.removeRecord(id, recordId)]]);
        else if (action === 'order') {
            modal('创建目录工单', `<p class="">将从「${esc(row.name)}」的核对结果生成草稿。提交后由目录审核人员处理。</p>`,
                [['创建并查看', () => location.href = store.orderUrl + '&inventoryOrder=' + encodeURIComponent(store.makeOrder(id, recordId))]]);
        } else if (action === 'resolve') {
            const choices = row.conclusion === '发现未登记资源' ? ['关联已有目录', '无需编目']
                : ['复核一致', '已有处理结果'];
            const form = modal('记录处置结果', [
                field('处置方式', selectField('kind', choices)),
                field('关联目录', `<select name="linkedCode" class="${input}"><option value="">请选择</option>${catalog().map(entry =>
                    `<option value="${esc(entry.code)}">${esc(entry.name)} · ${esc(entry.code)}</option>`).join('')}</select>`),
                field('处置说明', textArea('note', '', true), true)
            ].join(''), [['确认结案', data => {
                const result = values(data);
                if (result.kind === '关联已有目录' && !result.linkedCode) throw new Error('请选择关联目录');
                store.closeException(id, recordId, result.kind, result.note, result.kind === '关联已有目录' ? result.linkedCode : '');
            }]]);
            const update = () => { form.elements.linkedCode.closest('label').classList.toggle('hidden', form.elements.kind.value !== '关联已有目录'); };
            form.elements.kind.onchange = update;
            update();
        } else if (council[action]) {
            const needsReason = ['return', 'cancel'].includes(action);
            const copy = { submit: '提交后进入待确认状态。', confirm: '确认后保留本次核对记录，未处理的差异仍可继续办理。' };
            modal(council[action], needsReason ? field('原因', textArea('reason', '', true), true) : `<p class="">${copy[action]}</p>`,
                [[council[action], data => store.changeBatch(id, action, data.get('reason') || '')]]);
        }
    });
    if (view !== 'batch') {
        document.addEventListener('click', event => {
            if (!event.target.closest('#inventory-status-filter')) closeStatusFilter();
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') closeStatusFilter();
        });
        root.addEventListener('scroll', closeStatusFilter, true);
        window.addEventListener('resize', closeStatusFilter);
    }
    if (view === 'batch' && readonly) {
        const back = document.querySelector('main a[href^="data_inventory_manage.html"]');
        if (back) back.href = 'inventory_list.html?nav=inventory-list';
    }
    render();
})();
