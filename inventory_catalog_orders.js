(() => {
    const panel = document.getElementById('inventory-catalog-orders');
    const dialog = document.getElementById('inventory-order-dialog');
    const store = inventoryStore;
    const auditing = panel.dataset.mode === 'audit';
    const requested = new URLSearchParams(location.search).get('inventoryOrder');
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const control = 'w-full rounded-md border border-slate-300 px-3 py-2';
    const primary = 'rounded-md bg-[#194AD1] px-4 py-2 text-white';
    const secondary = 'rounded-md border border-slate-300 px-4 py-2';
    const input = (name, value) => `<input name="${name}" value="${esc(value)}" class="${control}" required>`;
    const area = (name, value, required = false) => `<textarea name="${name}" class="${control}" rows="3" ${required ? 'required' : ''}>${esc(value)}</textarea>`;
    const field = (label, html) => `<label class="grid gap-1.5"><span class="font-medium">${label}</span>${html}</label>`;

    function render() {
        const entries = store.findOrders().filter(({ order }) => !auditing || ['待审核', '已通过', '已退回'].includes(order.state));
        panel.hidden = !entries.length;
        panel.innerHTML = `<details class="rounded-lg border bg-white p-4" ${requested ? 'open' : ''}>
            <summary class="cursor-pointer font-semibold">盘点来源${auditing ? '待审及已审目录工单' : '目录工单'}（${entries.length}）</summary>
            <div class="mt-3 max-h-48 overflow-auto"><table class="w-full text-left text-sm">
            <thead class="bg-slate-50"><tr>${['工单编号', '资源名称', '盘点批次', '事项', '状态', '操作'].map(label =>
                `<th scope="col" class="px-3 py-2">${label}</th>`).join('')}</tr></thead>
            <tbody class="divide-y">${entries.map(({ batch, order }) => `<tr>
                <td class="px-3 py-2">${esc(order.code)}</td><td class="px-3 py-2">${esc(order.name)}</td>
                <td class="px-3 py-2"><a class="text-[#194AD1] hover:underline" href="${esc(store.detail(batch.id))}">${esc(batch.name)}</a></td>
                <td class="px-3 py-2">${esc(order.type)}</td><td class="px-3 py-2">${esc(order.state)}</td>
                <td class="px-3 py-2"><button class="text-[#194AD1] hover:underline" type="button" data-order="${esc(order.id)}">
                ${auditing && order.state === '待审核' ? '审核' : !auditing && ['草稿', '已退回'].includes(order.state) ? '编辑并提交' : '查看'}</button></td>
            </tr>`).join('')}</tbody></table></div></details>`;
    }

    function open(id) {
        const entry = store.findOrders().find(item => item.order.id === id);
        if (!entry) return;
        const { order, batch } = entry;
        const editable = !auditing && ['草稿', '已退回'].includes(order.state);
        const reviewable = auditing && order.state === '待审核';
        const current = getPublishedCatalog().find(row => row.code === order.fromCatalog);
        const fields = [
            `<dl class="grid grid-cols-2 gap-3 rounded-md bg-slate-50 p-3">
                <div><dt class="text-slate-500">盘点批次</dt><dd><a class="text-[#194AD1]" href="${esc(store.detail(batch.id))}">${esc(batch.name)}</a></dd></div>
                <div><dt class="text-slate-500">办理状态</dt><dd>${esc(order.state)}</dd></div>
                <div><dt class="text-slate-500">原目录</dt><dd>${esc(order.fromCatalog || '新编目')}</dd></div>
                <div><dt class="text-slate-500">结果目录</dt><dd>${esc(order.resultCode || '—')}</dd></div>
            </dl>`,
            field('资源名称', editable && order.type === '发布' ? input('name', order.name) : `<span>${esc(order.name)}</span>`),
            field('来源系统', editable && order.type === '发布' ? input('sourceSystem', order.sourceSystem) : `<span>${esc(order.sourceSystem || '—')}</span>`)
        ];
        if (order.type === '发布') {
            fields.push(field('目录摘要', editable ? area('summary', order.summary, true) : `<span>${esc(order.summary)}</span>`));
            fields.push(field('目录分类', editable ? input('category', order.category) : `<span>${esc(order.category || '—')}</span>`));
            fields.push(field('共享属性', editable ? `<select class="${control}" name="share">
                ${['不予共享', '有条件共享', '无条件共享'].map(value => `<option ${order.share === value ? 'selected' : ''}>${value}</option>`).join('')}</select>` :
                `<span>${esc(order.share || '不予共享')}</span>`));
        }
        if (order.type === '变更') {
            if (editable) {
                if (current && current.update !== order.catalogVersion) fields.push('<p class="text-sm text-amber-700">原目录已更新，请按当前目录原值核对后提交。</p>');
                fields.push('<div data-diff-editor></div>');
            } else fields.push(inventoryDifferences.readOnly(order));
        }
        if (order.type === '下架') fields.push(editable ? `<label class="flex gap-2"><input type="checkbox" name="impactChecked" required ${order.impactChecked ? 'checked' : ''}>
            已核查关联服务及有效授权，并在办理说明中记录影响</label>` : field('服务及授权影响核查', `<span>${order.impactChecked ? '已确认' : '未确认'}</span>`));
        fields.push(field('办理说明', editable ? area('note', order.note, true) : `<span class="whitespace-pre-wrap">${esc(order.note)}</span>`));
        if (order.opinion) fields.push(field('上次审核意见', `<span>${esc(order.opinion)}</span>`));
        if (reviewable) fields.push(field('审核意见（退回时必填）', area('opinion', '')));
        dialog.innerHTML = `<form class="bg-white">
            <div class="sticky top-0 flex justify-between border-b bg-white p-4"><h2 class="text-lg font-semibold">目录${esc(order.type)} · ${esc(order.code)}</h2>
            <button type="button" data-close aria-label="关闭">✕</button></div><div class="grid gap-3 p-5">${fields.join('')}</div>
            <p class="hidden px-5 pb-2 text-red-700" role="alert"></p>
            <div class="sticky bottom-0 flex justify-end gap-2 border-t bg-white p-4">
                <button type="button" data-close class="${secondary}">关闭</button>
                ${!auditing && order.state === '待审核' ? `<a class="${secondary}" href="${esc(store.auditUrl + '&inventoryOrder=' + id)}">查看目录审核</a>` : ''}
                ${editable ? `<button class="${primary}" value="submit">提交目录审核</button>` : ''}
                ${reviewable ? `<button class="${secondary}" value="return">退回</button><button class="${primary}" value="approve">审核通过</button>` : ''}</div>
        </form>`;
        const editor = dialog.querySelector('[data-diff-editor]');
        const collectDifferences = editor ? inventoryDifferences.bind(editor, current || order.snapshot || {}, order) : null;
        dialog.querySelectorAll('[data-close]').forEach(btn => btn.onclick = () => dialog.close());
        dialog.querySelector('form').onsubmit = event => {
            event.preventDefault();
            try {
                const data = Object.fromEntries(new FormData(event.target));
                Object.keys(data).forEach(key => { data[key] = data[key].trim(); });
                if (collectDifferences) Object.assign(data, collectDifferences());
                if (editable) store.submitOrder(id, { ...data, impactChecked: data.impactChecked === 'on' }, getPublishedCatalog());
                if (reviewable) store.reviewOrder(id, event.submitter?.value === 'approve', data.opinion || '', getPublishedCatalog());
                dialog.close();
                render();
                if (editable) open(id);
            } catch (error) {
                const alert = dialog.querySelector('[role=alert]');
                alert.textContent = error.message;
                alert.classList.remove('hidden');
            }
        };
        if (!dialog.open) dialog.showModal();
    }

    panel.addEventListener('click', event => {
        const button = event.target.closest('[data-order]');
        if (button) open(button.dataset.order);
    });
    render();
    if (requested) open(requested);
})();
