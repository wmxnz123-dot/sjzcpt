(() => {
    const byId = id => document.getElementById(id);
    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    const form = byId('registration-form');
    const input = name => form.elements.namedItem(name);
    const error = byId('registration-error');
    const directoryDialog = byId('directory-dialog');
    const directorySearch = byId('directory-search');
    const directoryRows = byId('directory-results');
    const confirmDirectory = byId('directory-confirm');
    const fileInput = byId('asset-files');
    const directoryButton = byId('open-directory');
    const sections = [
        { id: 'title-evidence', control: 'titleRegistered', value: '是' },
        { id: 'financial-fields', control: 'accountingStatus', value: '已入账' },
        { id: 'authorization-fields', control: 'hasAuthorization', value: '是' },
        { id: 'outbound-fields', control: 'hasOutboundAuthorization', value: '是' }
    ];
    let record;
    let selectedDirectory;
    let pendingCode;
    let directoryData = [];
    let directoryPage = 1;
    let assets = [];
    let attachments = [];
    let pendingFiles = [];
    let saving = false;

    function showError(message, field) {
        error.textContent = message;
        error.hidden = !message;
        if (field) {
            field.setAttribute('aria-invalid', 'true');
            field.focus();
        }
    }

    function renderAssetDetails(selected = '') {
        const category = input('category').value;
        const details = assetStore.classificationOptions(category).map(row => row.name);
        const select = input('categoryDetail');
        select.replaceChildren(new Option(category ? '请选择细类' : '请先选择小类', ''));
        for (const detail of details) select.add(new Option(detail, detail));
        select.disabled = !details.length;
        select.value = details.includes(selected) ? selected : '';
        input('categoryCode').value = assetStore.classificationCode(category, select.value);
        select.removeAttribute('aria-invalid');
    }

    function renderSections() {
        for (const { id: sectionId, control, value } of sections) {
            const section = byId(sectionId);
            const active = input(control).value === value;
            section.hidden = !active;
            for (const field of section.querySelectorAll('input, select, textarea')) field.disabled = !active;
        }
    }

    function renderSelectedDirectory() {
        byId('selected-directory').textContent = selectedDirectory ?
            [selectedDirectory.name, selectedDirectory.code, selectedDirectory.dept].filter(Boolean).join(' · ') :
            '请选择一条已发布目录';
        directoryButton.textContent = selectedDirectory ? '重新选择' : '选择目录';
        if (selectedDirectory) directoryButton.removeAttribute('aria-invalid');
    }

    function fillDefaults(directory) {
        const defaults = {
            name: directory.name, description: directory.summary, scope: directory.scope,
            source: [directory.sourceSystem, directory.sourceType].filter(Boolean).join(' · '),
            department: directory.dept, frequency: directory.dataCycle, size: directory.size,
            region: directory.region, type: directory.dataForm
        };
        for (const [key, value] of Object.entries(defaults)) {
            if (!input(key).value.trim()) input(key).value = value || '';
        }
    }

    function renderDirectoryResults() {
        const keyword = directorySearch.value.trim().toLocaleLowerCase();
        const results = directoryData.filter(directory => [directory.name, directory.code, directory.dept]
            .some(value => String(value || '').toLocaleLowerCase().includes(keyword)));
        const pageSize = 5;
        const pages = Math.max(1, Math.ceil(results.length / pageSize));
        if (directoryPage > pages) directoryPage = pages;
        const start = (directoryPage - 1) * pageSize;
        directoryRows.replaceChildren();
        if (!results.length) {
            const cell = directoryRows.insertRow().insertCell();
            cell.colSpan = 4;
            cell.className = 'p-8 text-center text-[#909399]';
            cell.textContent = '暂无匹配的已发布目录';
        }
        for (const directory of results.slice(start, start + pageSize)) {
            const row = directoryRows.insertRow();
            row.className = 'border-b border-gray-100 hover:bg-gray-50';
            if (pendingCode === directory.code) row.classList.add('bg-blue-50');
            for (const value of [directory.code, directory.name, directory.dept || '—']) {
                const cell = row.insertCell();
                cell.className = 'p-3 break-all';
                cell.textContent = value;
            }
            const cell = row.insertCell();
            cell.className = 'p-3 whitespace-nowrap';
            const select = document.createElement('button');
            select.type = 'button';
            select.className = 'text-[#194AD1] hover:underline';
            select.textContent = '选择';
            select.setAttribute('aria-label', '选择' + directory.name);
            select.onclick = () => {
                pendingCode = directory.code;
                confirmDirectory.disabled = false;
                renderDirectoryResults();
            };
            cell.append(select);
        }
        renderDirectoryPager(results.length, pages);
        const selected = directoryData.find(directory => directory.code === pendingCode);
        confirmDirectory.disabled = !selected;
    }

    function renderDirectoryPager(total, pages) {
        const pager = byId('directory-pager');
        pager.replaceChildren();
        const info = document.createElement('span');
        info.textContent = '共 ' + total + ' 条';
        pager.append(info);
        const nav = document.createElement('div');
        nav.className = 'flex items-center gap-1.5';
        const arrow = (icon, page, disabled) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'w-7 h-7 flex items-center justify-center border border-gray-200 rounded text-xs ' +
                (disabled ? 'text-[#c0c4cc] cursor-not-allowed' : 'text-[#606266] hover:border-[#194AD1] hover:text-[#194AD1]');
            button.disabled = disabled;
            button.innerHTML = '<i class="fa-solid ' + icon + '"></i>';
            button.onclick = () => { directoryPage = page; renderDirectoryResults(); };
            return button;
        };
        nav.append(arrow('fa-angle-left', directoryPage - 1, directoryPage <= 1));
        for (let page = 1; page <= pages; page++) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'w-7 h-7 flex items-center justify-center border rounded text-xs ' +
                (page === directoryPage ? 'border-[#194AD1] text-[#194AD1] bg-blue-50/40' : 'border-gray-200 text-[#606266] hover:border-[#194AD1] hover:text-[#194AD1]');
            button.textContent = page;
            button.onclick = () => { directoryPage = page; renderDirectoryResults(); };
            nav.append(button);
        }
        nav.append(arrow('fa-angle-right', directoryPage + 1, directoryPage >= pages));
        pager.append(nav);
    }

    directoryButton.onclick = () => {
        try {
            assets = assetStore.load();
            directoryData = getPublishedCatalog().filter(directory => directory.status !== '已下架');
            pendingCode = selectedDirectory?.code;
            directorySearch.value = '';
            directoryPage = 1;
            renderDirectoryResults();
            directoryDialog.showModal();
            directorySearch.focus();
        } catch (failure) {
            showError(failure.message);
        }
    };

    directorySearch.oninput = () => {
        directoryPage = 1;
        renderDirectoryResults();
    };
    confirmDirectory.onclick = () => {
        const chosen = directoryData.find(directory => directory.code === pendingCode);
        if (!chosen) return;
        if (!selectedDirectory) fillDefaults(chosen);
        selectedDirectory = chosen;
        renderSelectedDirectory();
        showError('');
        directoryDialog.close();
    };
    for (const button of ['directory-close', 'directory-cancel']) byId(button).onclick = () => directoryDialog.close();

    function renderAttachments() {
        const list = byId('asset-attachments');
        list.replaceChildren();
        for (const files of [attachments, pendingFiles]) {
            files.forEach((file, index) => {
                const item = document.createElement('li');
                item.className = 'flex items-center gap-3 break-all';
                const remove = document.createElement('button');
                remove.type = 'button';
                remove.textContent = '移除';
                remove.className = 'text-red-600 hover:underline';
                remove.onclick = () => {
                    files.splice(index, 1);
                    renderAttachments();
                };
                item.append(file.name, remove);
                list.append(item);
            });
        }
    }

    fileInput.onchange = () => {
        pendingFiles.push(...fileInput.files);
        fileInput.value = '';
        renderAttachments();
    };

    function encodeAttachment(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve({ name: file.name, content: reader.result.split(',', 2)[1] });
            reader.onerror = () => reject(new Error('无法读取附件：' + file.name));
            reader.readAsDataURL(file);
        });
    }

    for (const category of Object.keys(assetStore.assetCategories)) {
        input('category').add(new Option(category, category));
    }
    input('category').addEventListener('change', () => renderAssetDetails());
    input('categoryDetail').addEventListener('change', () => {
        input('categoryCode').value = assetStore.classificationCode(input('category').value, input('categoryDetail').value);
    });

    for (const { control } of sections) input(control).addEventListener('change', renderSections);
    form.addEventListener('input', event => event.target.removeAttribute('aria-invalid'));

    form.onsubmit = async event => {
        event.preventDefault();
        if (saving) return;
        const status = event.submitter?.value || '待审核';
        const directory = getPublishedCatalog().find(row => row.code === selectedDirectory?.code);
        if (!directory) {
            showError('请选择一条已发布目录', directoryButton);
            return;
        }
        const rights = [...form.querySelectorAll('input[name="rights"]:checked')].map(field => field.value);
        if (status === '待审核') {
            for (const field of form.querySelectorAll('input, select, textarea')) {
                if (field.disabled) continue;
                if (field.name === 'rights' && !rights.length) {
                    showError('请选择权属类型', field);
                    return;
                }
                if (field.name && field.required && !field.value.trim()) {
                    showError('请填写' + assetStore.registrationFields[field.name], field);
                    return;
                }
                if (field.validity.badInput || field.value && !field.validity.valid) {
                    showError('请检查' + assetStore.registrationFields[field.name] + '的格式', field);
                    return;
                }
            }
            for (const [start, end] of [['authorizationStart', 'authorizationEnd'], ['outboundStart', 'outboundEnd']]) {
                if (!input(end).disabled && input(start).value > input(end).value) {
                    showError('授权终止日期不能早于起始日期', input(end));
                    return;
                }
            }
        }
        const data = { rights };
        for (const name of Object.keys(assetStore.registrationFields)) {
            if (name === 'code' || name === 'rights') continue;
            const field = input(name);
            data[name] = field.disabled ? '' : field.value.trim();
        }
        const buttons = form.querySelectorAll('button[type="submit"]');
        saving = true;
        buttons.forEach(button => { button.disabled = true; });
        showError('');
        try {
            const files = [...attachments, ...await Promise.all(pendingFiles.map(encodeAttachment))];
            assetStore.saveRegistration(id, data, directory, status, files);
            location.assign(assetStore.registrationUrl + (status === '草稿' ? '&result=draft' : '&result=submitted'));
        } catch (failure) {
            showError(failure.message || '保存失败，请重试');
            saving = false;
            buttons.forEach(button => { button.disabled = false; });
        }
    };

    if (id) {
        try {
            record = assetStore.load().find(asset => asset.id === id);
            if (!record || !assetStore.editStates.includes(record.status)) {
                throw new Error('该记录当前无法编辑，请返回登记列表');
            }
            byId('registration-title').textContent = '编辑资产登记';
            document.title = '数据资产平台 - 编辑资产登记';
            for (const key of Object.keys(assetStore.registrationFields)) {
                if (!['rights', 'categoryDetail', 'categoryCode'].includes(key)) input(key).value = record[key] || '';
            }
            for (const box of form.querySelectorAll('input[name="rights"]')) box.checked = record.rights?.includes(box.value) || false;
            const codes = assetStore.directoryCodes(record);
            if (codes.length) selectedDirectory = getPublishedCatalog().find(row => row.code === codes[0]);
            attachments = [...(record.attachments || [])];
        } catch (failure) {
            showError(failure.message);
            for (const control of form.querySelectorAll('input, textarea, select, button')) control.disabled = true;
            return;
        }
    }
    renderAssetDetails(record?.categoryDetail);
    renderSelectedDirectory();
    renderSections();
    renderAttachments();
})();
