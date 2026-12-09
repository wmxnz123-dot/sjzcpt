const assetStore = (() => {
    const storageKey = 'data-asset-records';
    const registrationUrl = 'asset_management.html?nav=asset-registration';
    const formUrl = 'asset_register.html?nav=asset-registration';
    const auditUrl = 'asset_audit.html?nav=asset-audit';
    const operator = 'admin';
    const registeredStates = ['已通过', '已停用'];
    const editStates = ['草稿', '已退回', '已撤回'];
    // GB/T 47949—2026, table 1.
    const assetCategories = {
        '结构化数据': {
            '数据库表': 'A0806020101',
            '电子表格': 'A0806020102',
            '标记分隔数据': 'A0806020103',
            '其他结构化数据': 'A0806020199'
        },
        '半结构化数据': {
            '标记语言数据': 'A0806020201',
            '日志文件数据': 'A0806020202',
            '其他半结构化数据': 'A0806020299'
        },
        '非结构化数据': {
            '文本数据': 'A0806020301',
            '图像数据': 'A0806020302',
            '音频数据': 'A0806020303',
            '视频数据': 'A0806020304',
            '复合文档数据': 'A0806020305',
            '空间关系数据': 'A0806020306',
            '人工智能训练多模态数据': 'A0806020307',
            '其他非结构化数据': 'A0806020399'
        }
    };

    const extensionKey = 'data-asset-classification-extensions';

    function classificationExtensions() {
        const records = JSON.parse(localStorage.getItem(extensionKey) || '[]');
        if (!Array.isArray(records)) throw new Error('无法读取企业扩展分类');
        return records;
    }

    function classificationOptions(category) {
        if (!Object.hasOwn(assetCategories, category)) return [];
        return [
            ...Object.entries(assetCategories[category]).map(([name, code]) => ({ category, name, code })),
            ...classificationExtensions().filter(row => row.category === category)
        ];
    }

    function classificationCode(category, detail) {
        return classificationOptions(category).find(row => row.name === detail)?.code || '';
    }

    function classificationInUse(code) {
        return load().some(asset => asset.categoryCode === code);
    }

    function saveClassification(id, data) {
        const category = data.category;
        const name = data.name.trim();
        const code = data.code.trim().toUpperCase();
        if (!Object.hasOwn(assetCategories, category)) throw new Error('请选择资产小类');
        if (!name || name.length > 40) throw new Error('请输入 1 至 40 字的细类名称');
        if (!/^EXT-[A-Z0-9][A-Z0-9-]{0,23}$/.test(code)) throw new Error('企业代码须以 EXT- 开头，后接字母、数字或连字符');
        const records = classificationExtensions();
        const current = id ? records.find(row => row.id === id) : null;
        if (id && !current) throw new Error('该分类已不存在，请刷新后重试');
        if (current && classificationInUse(current.code)) throw new Error('该分类已被登记记录引用，不能修改');
        if (records.some(row => row.id !== id && row.code === code)) throw new Error('分类代码已存在');
        if (Object.hasOwn(assetCategories[category], name) ||
            records.some(row => row.id !== id && row.category === category && row.name === name)) {
            throw new Error('该小类下已有同名细类');
        }
        const next = { id: id || crypto.randomUUID(), category, name, code };
        const updated = current ? records.map(row => row.id === id ? next : row) : [...records, next];
        localStorage.setItem(extensionKey, JSON.stringify(updated));
    }

    function deleteClassification(id) {
        const records = classificationExtensions();
        const current = records.find(row => row.id === id);
        if (!current) throw new Error('该分类已不存在，请刷新后重试');
        if (classificationInUse(current.code)) throw new Error('该分类已被登记记录引用，不能删除');
        localStorage.setItem(extensionKey, JSON.stringify(records.filter(row => row.id !== id)));
    }

    const registrationFields = {
        name: '资产名称', code: '资产编号', category: '资产分类（小类）', categoryDetail: '资产分类（细类）', categoryCode: '资产分类代码',
        type: '数据形式', description: '资产简介', scope: '资产范围', source: '数据来源',
        acquiredOn: '取得日期', size: '数据规模', sizeOn: '统计日期', frequency: '更新频率',
        region: '覆盖地域', rights: '权属类型', responsibility: '权属依据',
        titleRegistered: '是否办理权属登记', titleEvidence: '权属登记凭证或编号',
        purpose: '用途及预期价值', confirmationBasis: '资产确认依据', department: '管理部门',
        owner: '管理人', usingOrganization: '使用单位', useOwner: '使用责任主体', usage: '使用情况',
        accountingStatus: '财务入账状态', accountingSubject: '会计科目', originalValue: '资产原值（元）',
        funding: '经费来源', postingDate: '记账日期', voucher: '记账凭证号', financeOwner: '财务负责人',
        amortizationStatus: '摊销状态', amortizationMethod: '摊销方法', amortizationMonths: '摊销年限（月）',
        accumulatedAmortization: '累计摊销（元）', netValue: '资产净值（元）',
        hasAuthorization: '是否被授权运营', authorizationParty: '授权运营主体',
        authorizationStart: '授权起始日期', authorizationEnd: '授权终止日期', authorizationBasis: '授权依据',
        hasOutboundAuthorization: '是否已对外授权', outboundParty: '被授权方', outboundRights: '授予权利',
        outboundScope: '授权范围', outboundStart: '对外授权起始日期', outboundEnd: '对外授权终止日期'
    };

    const demoAssets = [
        { id: 'demo-1', createdAt: '2026-03-01 09:12:20', code: 'DA-20260301-0001', name: '企业工商登记信息资产卡', type: '数据集',
          category: '公共数据', topic: '市场监督', department: '市市场监管局', owner: '张明',
          usage: '支撑企业信用画像与联合奖惩应用', responsibility: '依据数据资源目录管理办法行使管理权责',
          status: '已通过', resources: ['3707003500880000350'], reviewer: 'admin',
          reviewOpinion: '审核通过', registeredAt: '2026-03-02 09:20:31',
          history: [{ action: '审核通过', note: '', time: '2026/3/2 09:20:31' }] },
        { id: 'demo-2', createdAt: '2026-03-01 15:42:10', code: 'DA-20260301-0002', name: '行政处罚信用信息资产卡', type: '数据接口',
          category: '公共数据', topic: '公共安全', department: '市大数据局', owner: '李楠',
          usage: '用于行政处罚信息公示与信用监管', responsibility: '按共享开放目录要求提供接口服务',
          status: '待审核', resources: ['3707003500880000353'],
          history: [{ action: '提交审核', note: '', time: '2026/3/1 15:42:10' }] },
        { id: 'demo-3', createdAt: '2026-02-26 10:05:33', code: 'DA-20260301-0003', name: '政务服务事项办理信息资产卡', type: '数据集',
          category: '公共数据', topic: '政务服务', department: '市审批服务局', owner: '王敏',
          usage: '支撑一网通办事项办理与办件统计分析', responsibility: '由市审批服务局负责目录维护与质量管控',
          status: '已通过', reassessment: true, resources: ['3707003500880000348'], reviewer: 'admin',
          reviewOpinion: '审核通过', registeredAt: '2026-02-26 11:08:52',
          history: [{ action: '审核通过', note: '', time: '2026/2/26 11:08:52' },
                    { action: '资产变更，待重新评估', note: '更新数据规模与使用情况', time: '2026/3/2 10:24:18' }] },
        { id: 'demo-4', createdAt: '2026-02-28 14:20:11', code: 'DA-20260301-0004', name: '人口基础信息资产卡', type: '数据接口',
          category: '公共数据', topic: '社会民生', department: '市公安局', owner: '赵磊',
          usage: '支撑实名核验与民生服务场景', responsibility: '按人口库管理规范开展授权使用',
          status: '已退回', resources: ['3707003500880000352'], reviewer: 'admin',
          reviewOpinion: '权责说明不完整，请补充后重新提交',
          history: [{ action: '审核退回', note: '权责说明不完整，请补充后重新提交', time: '2026/2/28 16:31:07' }] },
        { id: 'demo-5', createdAt: '2026-03-01 10:12:44', code: 'DA-20260301-0005', name: '生态环境监测数据资产卡', type: '数据报表',
          category: '公共数据', topic: '资源环境', department: '市生态环境局', owner: '周婷',
          usage: '用于空气质量与水质监测分析', responsibility: '依据环境监测数据发布规范行使权责',
          status: '草稿', resources: ['3707003500880000351'],
          history: [{ action: '保存草稿', note: '', time: '2026/3/1 10:12:44' }] },
        { id: 'demo-6', createdAt: '2026-01-18 13:40:08', code: 'DA-20260301-0006', name: '公共交通运行数据资产卡', type: '数据产品',
          category: '公共数据', topic: '公共交通', department: '市交通运输局', owner: '陈晨',
          usage: '面向出行服务企业提供公交到站预测', responsibility: '按授权运营协议约定范围使用',
          status: '已注销', resources: ['3707003500880000339'], reviewer: 'admin',
          reviewOpinion: '审核通过', registeredAt: '2026-01-18 14:05:26',
          history: [{ action: '审核通过', note: '', time: '2026/1/18 14:05:26' },
                    { action: '注销', note: '数据源调整，停止对外提供并注销资产', time: '2026/2/20 09:40:13' }] }
    ];

    function createdAtOf(asset) {
        const raw = asset.registeredAt || (asset.history && asset.history[0] && asset.history[0].time) || '';
        const match = String(raw).match(/(\d{4})\D(\d{1,2})\D(\d{1,2})(?:\D+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
        if (!match) return '';
        const [, year, month, day, hour = '0', minute = '0', second = '0'] = match;
        const pad = value => String(value).padStart(2, '0');
        return `${year}-${pad(month)}-${pad(day)} ${pad(hour)}:${pad(minute)}:${pad(second)}`;
    }

    function load() {
        const raw = localStorage.getItem(storageKey);
        if (raw === null) return JSON.parse(JSON.stringify(demoAssets));
        const records = JSON.parse(raw);
        if (!Array.isArray(records)) throw new Error('无法读取资产登记记录');
        return records.map(asset => asset.createdAt ? asset : { ...asset, createdAt: createdAtOf(asset) });
    }

    function update(id, transform) {
        const records = load();
        const index = records.findIndex(asset => asset.id === id);
        if (id && index === -1) throw new Error('资产已不存在，请刷新后重试');
        const next = transform(records[index], records);
        if (index === -1) records.unshift(next);
        else records[index] = next;
        try {
            localStorage.setItem(storageKey, JSON.stringify(records));
        } catch (error) {
            if (error.name === 'QuotaExceededError') throw new Error('浏览器存储空间不足，请减少附件后重试');
            throw error;
        }
        return next;
    }

    function history(asset, action, note = '') {
        return [...(asset.history || []), { action, note, time: new Date().toLocaleString('zh-CN') }];
    }

    function directoryCodes(asset) {
        return asset.catalogCode ? [asset.catalogCode] : (asset.resources || []);
    }

    function registrationStatus(resource, records) {
        const linked = records.filter(asset => directoryCodes(asset).includes(resource.code));
        if (!linked.length) return resource.registered === '是' ? '是' : '否';
        return linked.some(asset => registeredStates.includes(asset.status)) ? '是' : '否';
    }

    function directoryBlocker(resource, records, currentId, includePending = true) {
        const linked = records.filter(asset => directoryCodes(asset).includes(resource.code));
        if (linked.some(asset => asset.id !== currentId && registeredStates.includes(asset.status)) ||
            !linked.length && resource.registered === '是') return '已登记';
        if (includePending && linked.some(asset => asset.id !== currentId && asset.status === '待审核')) {
            return '已有登记在审核';
        }
        return '';
    }

    function saveRegistration(id, data, resource, status, attachments) {
        return update(id, (current, records) => {
            if (current && !editStates.includes(current.status)) {
                throw new Error('该登记的状态已变化，请返回列表刷新');
            }
            const categoryCode = classificationCode(data.category, data.categoryDetail);
            if ((status === '待审核' || data.categoryDetail) && !categoryCode) {
                throw new Error('请选择对应的资产分类小类和细类');
            }
            const base = current || { id: crypto.randomUUID() };
            const legacyCategory = current && !Object.hasOwn(assetCategories, current.category) ? current.category : '';
            const category = data.category || (status === '草稿' ? legacyCategory : '');
            return {
                ...base, ...data, category, categoryCode, catalogCode: resource.code, resources: [resource.code],
                catalogSnapshot: { name: resource.name, code: resource.code, department: resource.dept },
                topic: resource.category || '', status, attachments, applicant: base.applicant || operator,
                createdAt: base.createdAt || new Date().toISOString(),
                history: history(base, status === '草稿' ? '保存草稿' : '提交审核')
            };
        });
    }

    function remove(id) {
        const records = load();
        const index = records.findIndex(asset => asset.id === id);
        if (index === -1) throw new Error('资产已不存在，请刷新后重试');
        records.splice(index, 1);
        localStorage.setItem(storageKey, JSON.stringify(records));
    }

    function profileUrl(id, view = 'asset-ledger') {
        return 'asset_profile.html?nav=' + encodeURIComponent(view) + '&id=' + encodeURIComponent(id);
    }

    function reviewDetails(asset, records, status, note, catalog, time) {
        if (status === '已退回') return { reviewer: operator, reviewedAt: time, reviewOpinion: note };
        if (status !== '已通过') return {};
        for (const code of directoryCodes(asset)) {
            const resource = catalog.find(row => row.code === code);
            if (!resource) throw new Error('关联目录已不在已发布清单中');
        }
        return {
            code: asset.code || 'DA-' + asset.id.replaceAll('-', '').toUpperCase(),
            registeredAt: time, reviewedAt: time, reviewer: operator, reviewOpinion: note || '审核通过'
        };
    }

    function lastReview(asset) {
        const result = (asset.history || []).findLast(event => ['审核通过', '审核退回'].includes(event.action));
        if (!result) return null;
        return {
            status: result.action === '审核通过' ? '已通过' : '已退回',
            time: result.time || asset.reviewedAt || asset.registeredAt || '',
            note: result.note || asset.reviewOpinion || '',
            reviewer: result.reviewer || asset.reviewer || ''
        };
    }

    function review(id, status, opinion, catalog) {
        const note = opinion.trim();
        if (!['已通过', '已退回'].includes(status)) throw new Error('请选择审核结果');
        if (status === '已退回' && !note) throw new Error('请填写退回原因');
        return update(id, (current, records) => {
            if (current.status !== '待审核') throw new Error('该申请已处理，请返回审核列表查看');
            const details = reviewDetails(current, records, status, note, catalog, new Date().toLocaleString('zh-CN'));
            const action = status === '已通过' ? '审核通过' : '审核退回';
            const entries = [...(current.history || []), { action, note, time: details.reviewedAt, reviewer: operator }];
            return { ...current, ...details, status, history: entries };
        });
    }

    return { registrationUrl, formUrl, auditUrl, profileUrl, editStates, registrationFields, assetCategories, classificationOptions, classificationCode, classificationInUse, saveClassification, deleteClassification, load, update, remove, history,
        directoryCodes, registrationStatus, directoryBlocker, saveRegistration, lastReview, review };
})();
