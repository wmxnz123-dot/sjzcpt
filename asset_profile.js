(() => {
    const byId = id => document.getElementById(id);
    const params = new URLSearchParams(location.search);
    const view = params.get('nav');
    const fromAudit = view === 'asset-audit';
    const reviewingHistory = fromAudit && params.get('tab') === 'reviewed';
    const backUrl = fromAudit ?
        assetStore.auditUrl + (reviewingHistory ? '&tab=reviewed' : '') :
        view === 'asset-registration' ? assetStore.registrationUrl :
            view === 'asset-maintenance' ? 'asset_management.html?nav=asset-maintenance' : 'asset_management.html?nav=asset-ledger';
    byId('profile-back').href = backUrl;

    let asset;
    try {
        asset = assetStore.load().find(item => item.id === params.get('id'));
        if (!asset) throw new Error('找不到该资产记录');
    } catch (error) {
        const notice = byId('profile-error');
        notice.textContent = error.message;
        notice.hidden = false;
        return;
    }

    const catalog = getPublishedCatalog();
    const catalogByCode = new Map(catalog.map(resource => [resource.code, resource]));
    const fields = assetStore.registrationFields;
    const sections = byId('profile-sections');
    const overview = byId('profile-overview');
    const review = assetStore.lastReview(asset);
    const auditProcess = fromAudit && !reviewingHistory && asset.status === '待审核';
    const context = reviewingHistory ? '资产审核记录' : fromAudit ? '资产审核' : '资产详情／画像';

    function addField(list, label, value, wide = false) {
        const field = document.createElement('div');
        field.className = 'profile-field' + (wide ? ' is-wide' : '');
        const term = document.createElement('dt');
        term.textContent = label;
        const details = document.createElement('dd');
        details.textContent = Array.isArray(value) ? value.join('、') || '—' : value || '—';
        field.append(term, details);
        list.append(field);
    }

    function createSection(title) {
        const card = document.createElement('section');
        card.className = 'profile-card';
        const heading = document.createElement('h2');
        heading.className = 'profile-title';
        heading.textContent = title;
        card.append(heading);
        sections.append(card);
        return card;
    }

    function grid(card) {
        const list = document.createElement('dl');
        list.className = 'profile-grid px-6 py-4';
        card.append(list);
        return list;
    }

    function empty(card, message) {
        const notice = document.createElement('p');
        notice.className = 'px-6 py-4 text-sm text-[#909399]';
        notice.textContent = message;
        card.append(notice);
    }

    function addGroup(title, keys, noData) {
        const present = keys.filter(key => Array.isArray(asset[key]) ? asset[key].length : asset[key]);
        if (!present.length && !noData) return;
        const card = createSection(title);
        if (!present.length) {
            empty(card, noData);
            return;
        }
        const list = grid(card);
        const wideFields = ['description', 'scope', 'responsibility', 'purpose', 'confirmationBasis',
            'usage', 'authorizationBasis', 'outboundScope'];
        for (const key of present) addField(list, fields[key], asset[key], wideFields.includes(key));
    }

    function addDirectories() {
        const card = createSection('关联目录');
        const codes = assetStore.directoryCodes(asset);
        if (!codes.length) {
            empty(card, '暂无关联目录');
            return;
        }
        const wrapper = document.createElement('div');
        wrapper.className = 'overflow-x-auto px-6 py-4';
        const table = document.createElement('table');
        table.className = 'w-full text-left text-sm';
        const header = table.createTHead().insertRow();
        header.className = 'bg-gray-50 text-[#606266]';
        for (const label of ['目录名称', '目录代码', '所属部门', '来源系统']) {
            const cell = document.createElement('th');
            cell.scope = 'col';
            cell.className = 'p-3 font-medium whitespace-nowrap';
            cell.textContent = label;
            header.append(cell);
        }
        const body = table.createTBody();
        for (const code of codes) {
            const directory = catalogByCode.get(code);
            const snapshot = asset.catalogSnapshot?.code === code ? asset.catalogSnapshot : null;
            const row = body.insertRow();
            row.className = 'border-b border-gray-100';
            const name = snapshot?.name || directory?.name || '—';
            const nameCell = row.insertCell();
            nameCell.className = 'p-3';
            if (directory) {
                const link = document.createElement('a');
                link.href = 'data_update.html?nav=resource-catalog-update&code=' + encodeURIComponent(code);
                link.className = 'text-[#194AD1] hover:underline';
                link.textContent = name;
                nameCell.append(link);
            } else {
                nameCell.textContent = name;
            }
            for (const text of [code, snapshot?.department || directory?.dept, directory?.sourceSystem]) {
                const cell = row.insertCell();
                cell.className = 'p-3 text-[#606266]';
                cell.textContent = text || '—';
            }
        }
        wrapper.append(table);
        card.append(wrapper);
    }

    function addAttachments() {
        const card = createSection('证明材料');
        if (!asset.attachments?.length) {
            empty(card, '暂无附件');
            return;
        }
        const list = document.createElement('ul');
        list.className = 'px-6 py-4 space-y-2';
        for (const attachment of asset.attachments) {
            const row = document.createElement('li');
            const link = document.createElement('a');
            link.className = 'text-[#194AD1] hover:underline break-all';
            link.textContent = attachment.name;
            link.download = attachment.name;
            link.href = 'data:application/octet-stream;base64,' + attachment.content;
            row.append(link);
            list.append(row);
        }
        card.append(list);
    }

    function addRecords() {
        const card = createSection('登记与变更记录');
        const list = grid(card);
        const submitted = (asset.history || []).findLast(event => event.action === '提交审核');
        addField(list, '申请人', asset.applicant);
        addField(list, '提交时间', submitted?.time);
        addField(list, '登记生效时间', asset.registeredAt);
        if (review) {
            addField(list, '审核结果', review.status);
            addField(list, '审核人', review.reviewer);
            addField(list, '审核时间', review.time);
            if (review.note) addField(list, '审核意见', review.note, true);
        }
        if (asset.reassessment) addField(list, '重新评估', '待重新评估');
        if (!asset.history?.length) return;
        const timeline = document.createElement('ul');
        timeline.className = 'border-t border-gray-100 px-6 py-3 space-y-2 text-sm text-[#606266]';
        for (const event of [...asset.history].reverse()) {
            const row = document.createElement('li');
            row.className = 'whitespace-pre-wrap break-words';
            row.textContent = [event.time, event.action, event.note].filter(Boolean).join(' · ');
            timeline.append(row);
        }
        card.append(timeline);
    }

    byId('profile-context').textContent = context;
    document.title = '数据资产平台 - ' + context;
    byId('profile-name').textContent = asset.name || '未命名资产';
    const status = reviewingHistory ? review?.status || asset.status : asset.status;
    const statusNode = byId('profile-status');
    statusNode.textContent = status;
    statusNode.classList.add(...(status === '已通过' ? ['bg-green-50', 'text-green-700'] :
        ['待审核', '已退回'].includes(status) ? ['bg-amber-50', 'text-amber-700'] : ['bg-gray-100', 'text-gray-600']));
    addField(overview, '资产编号', asset.code);
    addField(overview, '资产分类', [asset.category, asset.categoryDetail].filter(Boolean).join(' / ') || '—');
    if (asset.categoryCode) addField(overview, '资产分类代码', asset.categoryCode);
    addField(overview, '数据形式', asset.type);
    addField(overview, '管理部门', asset.department);
    addField(overview, '管理人', asset.owner);
    if (asset.topic) addField(overview, '资产主题', asset.topic);
    addGroup('数据资源信息', ['description', 'scope', 'source', 'acquiredOn', 'size', 'sizeOn', 'frequency', 'region']);
    addDirectories();
    addGroup('权属与使用', ['rights', 'responsibility', 'titleRegistered', 'titleEvidence', 'purpose',
        'confirmationBasis', 'usingOrganization', 'useOwner', 'usage'], '暂无权属与使用信息');
    addGroup('财务信息', ['accountingStatus', 'accountingSubject', 'originalValue', 'funding', 'postingDate', 'voucher',
        'financeOwner', 'amortizationStatus', 'amortizationMethod', 'amortizationMonths', 'accumulatedAmortization', 'netValue'],
        '暂无财务信息');
    addGroup('授权信息', ['hasAuthorization', 'authorizationParty', 'authorizationStart', 'authorizationEnd',
        'authorizationBasis', 'hasOutboundAuthorization', 'outboundParty', 'outboundRights', 'outboundScope',
        'outboundStart', 'outboundEnd'], '暂无授权信息');
    addAttachments();
    addRecords();

    byId('asset-profile').hidden = false;
    byId('review-section').hidden = !auditProcess;
    if (auditProcess) {
        const form = byId('review-form');
        const opinion = form.elements.opinion;
        const message = byId('review-error');
        form.onsubmit = event => {
            event.preventDefault();
            const status = event.submitter?.value;
            try {
                assetStore.review(asset.id, status, opinion.value, getPublishedCatalog());
                location.assign(assetStore.auditUrl + '&tab=reviewed&result=' + (status === '已通过' ? 'approved' : 'returned'));
            } catch (error) {
                message.textContent = error.message;
                message.hidden = false;
                if (status === '已退回' && !opinion.value.trim()) {
                    opinion.setAttribute('aria-invalid', 'true');
                    opinion.focus();
                }
            }
        };
        opinion.oninput = () => { opinion.removeAttribute('aria-invalid'); };
    }
})();
