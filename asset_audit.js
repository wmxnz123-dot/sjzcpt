(() => {
    const byId = id => document.getElementById(id);
    const params = new URLSearchParams(location.search);
    const form = byId('audit-search');
    const pending = byId('tab-pending');
    const reviewed = byId('tab-reviewed');
    const pane = byId('audit-rows');
    let showReviewed = params.get('tab') === 'reviewed';

    const catalogByCode = new Map(getPublishedCatalog().map(resource => [resource.code, resource]));
    function associatedDirectories(asset) {
        return assetStore.directoryCodes(asset).map(code => {
            const name = asset.catalogSnapshot?.code === code ? asset.catalogSnapshot.name : catalogByCode.get(code)?.name;
            return name ? name + '（' + code + '）' : code;
        });
    }

    function render() {
        pending.setAttribute('aria-pressed', String(!showReviewed));
        reviewed.setAttribute('aria-pressed', String(showReviewed));
        byId('audit-title').textContent = showReviewed ? '已审核列表' : '待审核列表';
        byId('audit-person').textContent = showReviewed ? '审核人' : '申请人';
        byId('audit-time').textContent = showReviewed ? '审核时间' : '提交时间';
        pane.replaceChildren();

        let records;
        try {
            records = assetStore.load();
        } catch (error) {
            empty(error.message);
            return;
        }
        const keyword = form.elements.keyword.value.trim().toLocaleLowerCase();
        const matching = [];
        for (const asset of records) {
            const review = showReviewed ? assetStore.lastReview(asset) : null;
            if (showReviewed ? !review : asset.status !== '待审核') continue;
            const directories = associatedDirectories(asset);
            if (![asset.name, asset.code, ...directories].some(value => String(value || '').toLocaleLowerCase().includes(keyword))) continue;
            matching.push({ asset, review, directories });
        }
        byId('audit-total').textContent = matching.length;
        if (!matching.length) {
            empty(showReviewed ? '暂无匹配的审核记录' : '暂无待审核申请');
            return;
        }
        for (const { asset, review, directories } of matching) {
            const row = pane.insertRow();
            row.className = 'border-b border-gray-100 hover:bg-gray-50';
            const submittedAt = (asset.history || []).findLast(event => event.action === '提交审核')?.time;
            const values = [asset.name, directories.join('、'), asset.department,
                showReviewed ? review.reviewer : asset.applicant, showReviewed ? review.time : submittedAt,
                showReviewed ? review.status : '待审核'];
            values.forEach((value, index) => {
                const cell = row.insertCell();
                cell.className = 'px-5 py-4 text-[#606266]';
                cell.textContent = value || '—';
                if (index === 0) cell.classList.add('font-medium', 'text-[#303133]');
                if (index >= 3) cell.classList.add('whitespace-nowrap');
                if (index === 5) cell.classList.add(review?.status === '已通过' ? 'text-green-700' : 'text-amber-700');
            });
            const action = document.createElement('a');
            action.href = assetStore.profileUrl(asset.id, 'asset-audit') + (showReviewed ? '&tab=reviewed' : '');
            action.className = 'text-[#194AD1] hover:underline whitespace-nowrap';
            action.textContent = showReviewed ? '查看' : '审核';
            const cell = row.insertCell();
            cell.className = 'px-5 py-4';
            cell.append(action);
        }
    }

    function empty(text) {
        const cell = pane.insertRow().insertCell();
        cell.colSpan = 7;
        cell.className = 'p-10 text-center text-[#909399]';
        cell.textContent = text;
    }

    function switchTab(value) {
        showReviewed = value;
        render();
    }

    pending.onclick = () => switchTab(false);
    reviewed.onclick = () => switchTab(true);
    form.onsubmit = event => { event.preventDefault(); render(); };
    form.onreset = () => queueMicrotask(render);
    window.addEventListener('pageshow', render);
    window.addEventListener('storage', event => {
        if (event.key === 'data-asset-records') render();
    });
    const result = params.get('result');
    if (result === 'approved') byId('audit-notice').textContent = '审核通过，资产已进入台账';
    if (result === 'returned') byId('audit-notice').textContent = '已退回，登记经办人可补正后重新提交';
    render();
})();
