const inventoryDifferences = (() => {
    const store = inventoryStore;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
    const control = 'min-w-0 w-full rounded-md border border-gray-200 px-2 py-1.5 text-sm focus:border-blue-600';
    const options = (entries, current) => entries.map(([key, label]) =>
        `<option value="${esc(key)}" ${key === current ? 'selected' : ''}>${esc(label)}</option>`).join('');
    const field = (label, value) => `<label class="grid min-w-0 gap-1"><span class="text-xs text-[#606266]">${label}</span>${value}</label>`;
    const input = (key, value = '', readOnly = false) =>
        `<input data-value="${key}" class="${control} ${readOnly ? 'bg-gray-50' : ''}" value="${esc(value)}" ${readOnly ? 'readonly' : ''}>`;
    const button = (key, label) => `<button type="button" data-diff-action="${key}" class="text-sm text-[#194AD1] hover:underline">${label}</button>`;

    function summary(record) {
        const fields = store.differencesOf(record);
        return { fields, items: record.itemChanges || [] };
    }

    function readOnly(record) {
        const { fields, items } = summary(record);
        if (!fields.length && !items.length) return '';
        return `<div class="overflow-x-auto rounded-lg border border-gray-200"><table class="w-full text-left text-sm">
            <thead class="bg-gray-50 text-[#606266]"><tr><th class="px-3 py-2">差异项</th><th class="px-3 py-2">目录原值</th><th class="px-3 py-2">实际值</th></tr></thead>
            <tbody class="divide-y divide-gray-100">
            ${[...fields.map(row => [store.differenceFields[row.field], row.original, row.actual]),
                ...items.map(row => ['信息项 · ' + row.action, row.from, [row.to, row.type].filter(Boolean).join(' · ')])]
                .map(row => `<tr>${row.map(value => `<td class="whitespace-pre-wrap px-3 py-2">${esc(value || '—')}</td>`).join('')}</tr>`).join('')}
            </tbody></table></div>`;
    }

    function bind(root, snapshot = {}, record = {}) {
        const existingItems = (snapshot.items || []).map(item => [item.name, item.name]);
        const fields = Object.entries(store.differenceFields);
        const lockedItems = Array.isArray(record.itemReplacement);
        const hasLegacy = store.differencesOf(record).some(row => row.field === 'items');
        const standardFields = fields.filter(([key]) => key !== 'items' || (hasLegacy && !lockedItems));
        const start = summary(record);
        const itemReplacementRow = lockedItems ? start.fields.find(row => row.field === 'items') : null;
        const differences = start.fields.filter(row => row !== itemReplacementRow).map(row => ({ ...row }));
        const itemChanges = start.items.map(row => ({ ...row }));
        const read = (row, key) => row.querySelector('[data-value="' + key + '"]')?.value.trim() || '';

        function capture() {
            root.querySelectorAll('[data-field-row]').forEach((row, index) => {
                differences[index] = { field: read(row, 'field'), actual: read(row, 'actual') };
            });
            root.querySelectorAll('[data-item-row]').forEach((row, index) => {
                itemChanges[index] = { action: read(row, 'action'), from: read(row, 'from'), to: read(row, 'to'), type: read(row, 'type') };
            });
        }

        function render() {
            root.innerHTML = `<div class="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
                <div class="flex items-center justify-between"><strong>目录字段差异</strong>${button('add-field', '+ 添加差异')}</div>
                ${differences.length ? differences.map(row => `<div data-field-row class="grid items-end gap-2 rounded-md bg-white p-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                    ${field('差异字段', `<select data-value="field" class="${control}">${options(standardFields, row.field)}</select>`)}
                    ${field('目录原值', input('original', store.displayField(snapshot[row.field]), true))}
                    ${field('实际值', input('actual', row.actual))}${button('remove', '删除')}</div>`).join('') : '<p class="text-xs text-[#909399]">仅填写与目录记录不一致的字段。</p>'}
                <div class="flex items-center justify-between border-t border-gray-200 pt-3"><strong>信息项调整</strong>${lockedItems ? '' : button('add-item', '+ 添加调整')}</div>
                ${lockedItems ? readOnly({ differences: [itemReplacementRow] }) : itemChanges.length ? itemChanges.map(row => `<div data-item-row class="grid items-end gap-2 rounded-md bg-white p-2 sm:grid-cols-[.7fr_1fr_1fr_auto]">
                    ${field('操作', `<select data-value="action" class="${control}">${options(['新增', '改名', '移除'].map(value => [value, value]), row.action)}</select>`)}
                    ${row.action === '新增' ? field('类型（选填）', input('type', row.type)) :
                        field('原信息项', `<select data-value="from" class="${control}">${options([['', '请选择'], ...existingItems], row.from)}</select>`)}
                    ${row.action === '移除' ? '<span></span>' : field('信息项名称', input('to', row.to))}
                    ${button('remove', '删除')}</div>`).join('') : '<p class="text-xs text-[#909399]">只记录新增、改名或移除的信息项。</p>'}
            </div>`;
        }

        root.addEventListener('click', event => {
            const action = event.target.closest('[data-diff-action]')?.dataset.diffAction;
            if (!action) return;
            capture();
            if (action === 'add-field') {
                const next = standardFields.find(([key]) => !differences.some(row => row.field === key));
                if (!next) return;
                differences.push({ field: next[0], actual: '' });
            } else if (action === 'add-item') itemChanges.push({ action: '新增' });
            else {
                const isItem = event.target.closest('[data-item-row]');
                const selector = isItem ? '[data-item-row]' : '[data-field-row]';
                const index = [...root.querySelectorAll(selector)].indexOf(event.target.closest(selector));
                if (index >= 0) (isItem ? itemChanges : differences).splice(index, 1);
            }
            render();
        });
        root.addEventListener('change', event => {
            if (!['field', 'action'].includes(event.target.dataset.value)) return;
            const isField = event.target.dataset.value === 'field';
            const selector = isField ? '[data-field-row]' : '[data-item-row]';
            const index = [...root.querySelectorAll(selector)].indexOf(event.target.closest(selector));
            capture();
            if (isField) differences[index].actual = '';
            else Object.assign(itemChanges[index], { from: '', to: '', type: '' });
            render();
        });
        render();
        return () => {
            capture();
            return { differences: itemReplacementRow ? [...differences, itemReplacementRow] : differences, itemChanges };
        };
    }

    return { bind, readOnly, summary };
})();
