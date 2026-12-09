(() => {
    if (new URLSearchParams(location.search).get('mode') !== 'inventory' || window.parent === window) return;

    document.documentElement.classList.add('inventory-catalog-form');
    const localFile = location.protocol === 'file:';
    const targetOrigin = localFile ? '*' : location.origin;
    const send = (kind, payload) => window.parent.postMessage({ source: 'inventory-catalog-form', kind, payload }, targetOrigin);
    const fields = {
        name: 'catalog-name', catalogCode: 'catalog-code', summary: 'catalog-summary',
        category: 'domain', sourceSystem: 'source-system', bizCycle: 'business-cycle',
        dataCycle: 'data-cycle', visibility: 'visibility', formatCategory: 'format-category', formatType: 'format-type',
        securityLevel: 'security-level', securityGeneral: 'security-general',
        remark: 'remark', dept: 'provider', contact: 'contact', contactPhone: 'contact-phone'
    };
    const itemKeys = { name: 'item-name', desensitize: 'item-desensitize', rule: 'item-desensitize-rule', type: 'item-type', length: 'item-length' };
    const byId = id => document.getElementById(id);
    const tbody = byId('info-items-body');
    const submit = byId('btn-submit');
    const alert = byId('inventory-catalog-error');
    let editingRow;
    let formMode;
    let initialRowData = new WeakMap();

    function showError(message) {
        alert.textContent = message;
        alert.hidden = !message;
    }

    function setValue(id, value) {
        const control = byId(id);
        const text = value == null ? '' : String(value);
        if (control.tagName === 'SELECT' && text && ![...control.options].some(option => option.value === text)) {
            control.add(new Option(text, text));
        }
        control.value = control.tagName === 'SELECT' && !text ? control.options[0].value : text;
    }

    function itemData(row) {
        const propertyNames = Object.keys(itemKeys);
        return Object.fromEntries(propertyNames.map((key, index) => {
            const cell = row.cells[index + 2];
            const value = cell.querySelector('input,select')?.value ?? cell.textContent.trim();
            return [key, value === '--' || value === '—' ? '' : value];
        }));
    }

    function putItem(item, target = null) {
        if (tbody.querySelector('td[colspan]')) tbody.replaceChildren();
        const row = target || tbody.insertRow();
        if (!target) for (let i = 0; i < 8; i += 1) row.insertCell();
        row.className = 'border-b border-gray-100';
        for (const cell of row.cells) cell.className = 'py-2 px-3';
        const check = document.createElement('input');
        check.type = 'checkbox';
        check.setAttribute('aria-label', '选择信息项');
        row.cells[0].replaceChildren(check);
        row.cells[1].textContent = row.rowIndex;
        Object.keys(itemKeys).forEach((key, index) => { row.cells[index + 2].textContent = item[key] || '—'; });
        row.cells[7].replaceChildren(...[['编辑', () => window.editInfoItem(row.cells[7])], ['删除', () => window.deleteInfoItem(row.cells[7])]].map(([label, action]) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = label;
            button.className = 'mr-2 text-[#194AD1] hover:underline';
            button.onclick = action;
            return button;
        }));
        return row;
    }

    const openItem = window.openInfoItemModal;
    window.openInfoItemModal = () => { editingRow = null; openItem(); };
    window.editInfoItem = element => {
        openItem();
        editingRow = element.closest('tr');
        const item = itemData(editingRow);
        for (const [key, id] of Object.entries(itemKeys)) setValue(id, item[key]);
    };
    window.saveInfoItem = () => {
        const item = Object.fromEntries(Object.entries(itemKeys).map(([key, id]) => [key, byId(id).value.trim()]));
        if (!item.name) { byId('item-name').focus(); return; }
        putItem(item, editingRow);
        window.closeInfoItemModal();
    };

    function init(payload) {
        const { mode, values = {}, department = '' } = payload;
        formMode = mode;
        for (const [key, id] of Object.entries(fields)) setValue(id, values[key] ?? (key === 'dept' ? department : ''));
        if (window.syncSecurityGeneral) window.syncSecurityGeneral();
        byId('catalog-code').readOnly = mode === 'change';
        byId('provider').readOnly = false;
        byId('inventory-catalog-title').textContent = mode === 'change' ? '变更目录内容' : '添加新目录';
        submit.textContent = mode === 'change' ? '保存差异' : '添加到盘点';
        tbody.replaceChildren();
        initialRowData = new WeakMap();
        for (const item of values.items || []) initialRowData.set(putItem(item), item);
        if (!tbody.children.length) {
            const cell = tbody.insertRow().insertCell();
            cell.colSpan = 8;
            cell.className = 'py-8 text-[#909399]';
            cell.textContent = '暂无信息项';
        }
        showError('');
    }

    submit.onclick = () => {
        const data = Object.fromEntries(Object.entries(fields).map(([key, id]) => {
            const value = byId(id).value.trim();
            return [key, value === '请选择' ? '' : value];
        }));
        if (data.securityLevel !== '一般数据') data.securityGeneral = '';
        const required = formMode === 'new'
            ? ['name', 'catalogCode', 'summary', 'category', 'sourceSystem', 'dept', 'bizCycle', 'dataCycle', 'visibility', 'securityLevel', 'formatCategory', 'formatType', 'contact', 'contactPhone']
            : ['name', 'catalogCode'];
        const missing = required.find(key => !data[key]);
        if (missing) {
            showError('请补齐目录编制表单中的必填项。');
            byId(fields[missing]).focus();
            return;
        }
        if (data.securityLevel === '一般数据' && !data.securityGeneral) {
            showError('数据分级为一般数据时，请选择一般数据分级。');
            byId('security-general').focus();
            return;
        }
        const rows = [...tbody.rows].filter(row => row.cells.length >= 8);
        const read = rows.map(row => ({ ...(initialRowData.get(row) || {}), ...itemData(row) }));
        if (read.some(item => !item.name) || new Set(read.map(item => item.name)).size !== read.length) {
            showError('信息项名称不能为空或重复。');
            return;
        }
        data.items = read;
        submit.disabled = true;
        send('save', data);
    };
    byId('inventory-catalog-cancel').onclick = () => send('cancel');

    window.addEventListener('message', event => {
        const expectedOrigin = event.origin === location.origin || (localFile && event.origin === 'null');
        if (event.source !== window.parent || !expectedOrigin || event.data?.source !== 'inventory-page') return;
        if (event.data.kind === 'init') init(event.data.payload);
        if (event.data.kind === 'error') {
            submit.disabled = false;
            showError(event.data.payload);
        }
    });
    send('ready');
})();
