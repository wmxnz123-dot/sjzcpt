(() => {
    const store = assetStore;
    const byId = id => document.getElementById(id);
    const filterForm = byId('category-filter');
    const dialog = byId('category-dialog');
    const form = byId('category-form');
    const fields = byId('category-fields');
    const status = byId('category-status');
    const error = byId('category-error');
    const deleteMessage = byId('category-delete-message');
    const confirmButton = byId('confirm-category');
    let request;
    let filters = {};

    for (const category of Object.keys(store.assetCategories)) {
        filterForm.elements.category.add(new Option(category, category));
        form.elements.category.add(new Option(category, category));
    }

    function showStatus(message, failed = false) {
        status.textContent = message;
        status.hidden = !message;
        status.classList.toggle('text-red-700', failed);
        status.classList.toggle('text-[#606266]', !failed);
    }

    function linkButton(label, handler, destructive = false) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.className = destructive ? 'text-red-600 hover:underline' : 'text-[#194AD1] hover:underline';
        button.onclick = handler;
        return button;
    }

    function render() {
        const body = byId('category-rows');
        body.replaceChildren();
        try {
            const keyword = filters.keyword?.trim().toLowerCase() || '';
            const rows = Object.keys(store.assetCategories).flatMap(category => store.classificationOptions(category)).filter(row =>
                (!filters.category || row.category === filters.category) &&
                (!filters.source || filters.source === (row.id ? 'extension' : 'national')) &&
                (!keyword || [row.category, row.name, row.code].some(value => value.toLowerCase().includes(keyword))));
            byId('category-count').textContent = rows.length;
            rows.forEach((item, index) => {
                const row = body.insertRow();
                row.className = 'border-b border-gray-100 hover:bg-gray-50';
                for (const [column, value] of [index + 1, item.category, item.name, item.code, item.id ? '企业扩展' : '国标'].entries()) {
                    const cell = row.insertCell();
                    cell.className = 'px-5 py-3 ' + (column === 3 ? 'font-mono text-[13px]' : '');
                    cell.textContent = value;
                }
                const actions = row.insertCell();
                actions.className = 'space-x-3 px-5 py-3';
                if (!item.id) actions.textContent = '预置';
                else if (store.classificationInUse(item.code)) actions.textContent = '已用于登记';
                else actions.append(linkButton('编辑', () => openForm('edit', item)), linkButton('删除', () => openForm('delete', item), true));
            });
            if (!rows.length) {
                const cell = body.insertRow().insertCell();
                cell.colSpan = 6;
                cell.className = 'py-12 text-center text-[#909399]';
                cell.textContent = '暂无匹配分类';
            }
        } catch (failure) {
            byId('category-count').textContent = '—';
            showStatus(failure.message, true);
        }
    }

    function openForm(action, item) {
        request = { action, item };
        form.reset();
        const deleting = action === 'delete';
        fields.hidden = deleting;
        fields.classList.toggle('grid', !deleting);
        for (const control of fields.querySelectorAll('input, select')) control.disabled = deleting;
        deleteMessage.hidden = !deleting;
        deleteMessage.textContent = deleting ? `确认删除「${item.name}」（${item.code}）？` : '';
        error.hidden = true;
        byId('category-dialog-title').textContent = { add: '新增企业分类', edit: '编辑企业分类', delete: '删除企业分类' }[action];
        confirmButton.textContent = deleting ? '确认删除' : '保存';
        if (!deleting) {
            form.elements.category.value = item?.category || filters.category || Object.keys(store.assetCategories)[0];
            form.elements.name.value = item?.name || '';
            form.elements.code.value = item?.code || '';
        }
        dialog.showModal();
    }

    byId('add-category').onclick = () => openForm('add');
    byId('cancel-category').onclick = () => dialog.close();
    form.onsubmit = event => {
        event.preventDefault();
        const deleting = request.action === 'delete';
        try {
            if (deleting) store.deleteClassification(request.item.id);
            else store.saveClassification(request.item?.id, Object.fromEntries(new FormData(form)));
            dialog.close();
            showStatus(deleting ? '分类已删除' : '分类已保存');
            render();
        } catch (failure) {
            error.textContent = failure.message;
            error.hidden = false;
        }
    };
    filterForm.onsubmit = event => {
        event.preventDefault();
        filters = Object.fromEntries(new FormData(filterForm));
        render();
    };
    filterForm.onreset = () => { filters = {}; render(); };
    window.addEventListener('storage', event => {
        if (!event.key || ['data-asset-classification-extensions', 'data-asset-records'].includes(event.key)) render();
    });
    render();
})();
