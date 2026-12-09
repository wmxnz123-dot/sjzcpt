        const publishedCatalog = [
            { id: 1, code: '3707003500880000353', name: '行政强制执行信息', dept: '市大数据局', share: '无条件共享', status: '已接入', registered: '是', appSystem: 2, update: '2026-04-19 11:03:55',
              category: '公共安全', summary: '记录行政强制执行案件的当事人、执行依据与执行结果等信息。',
              sourceSystem: '政务数据平台', bizCycle: '每日', dataCycle: '每日', formatCategory: '数据库', formatType: 'MySQL',
              items: [
                  { name: '案件编号', desensitize: '否', rule: '', type: '字符串型C', length: '32' },
                  { name: '当事人名称', desensitize: '是', rule: '保留首尾字符', type: '字符串型C', length: '100' },
                  { name: '执行日期', desensitize: '否', rule: '', type: '日期型D', length: '10' }
              ] },
            { id: 2, code: '3707003500880000350', name: '行政处罚当事人信息', dept: '市市场监管局', share: '无条件共享', status: '已接入', registered: '是', appSystem: 1, update: '2026-04-19 11:03:55',
              category: '市场监督', summary: '记录行政处罚案件中当事人的基本身份与处罚决定信息。',
              sourceSystem: '工商登记系统', bizCycle: '每周', dataCycle: '每周', formatCategory: '数据库', formatType: 'PostgreSQL',
              items: [
                  { name: '统一社会信用代码', desensitize: '否', rule: '', type: '字符串型C', length: '18' },
                  { name: '当事人名称', desensitize: '否', rule: '', type: '字符串型C', length: '100' },
                  { name: '处罚金额', desensitize: '否', rule: '', type: '数值型N', length: '12' }
              ] },
            { id: 3, code: '3707003500880000348', name: '行政处罚执行信息', dept: '市审批服务局', share: '无条件共享', status: '已接入', registered: '否', appSystem: 0, update: '2026-04-19 11:03:55',
              category: '市场监督', summary: '记录行政处罚决定的执行进度与执行结果。',
              sourceSystem: '政务数据平台', bizCycle: '每月', dataCycle: '每月', formatCategory: '文件', formatType: 'CSV',
              items: [
                  { name: '处罚决定书编号', desensitize: '否', rule: '', type: '字符串型C', length: '32' },
                  { name: '执行状态', desensitize: '否', rule: '', type: '字符串型C', length: '20' }
              ] },
            { id: 4, code: '3707003500880000352', name: '行政强制措施信息', dept: '市大数据局', share: '无条件共享', status: '已接入', registered: '是', appSystem: 3, update: '2026-04-19 11:03:55',
              category: '公共安全', summary: '记录行政强制措施的采取依据、措施类型与实施时间等信息。',
              sourceSystem: '公安人口系统', bizCycle: '每日', dataCycle: '每日', formatCategory: 'API', formatType: 'REST API',
              items: [
                  { name: '措施编号', desensitize: '否', rule: '', type: '字符串型C', length: '32' },
                  { name: '措施类型', desensitize: '否', rule: '', type: '字符串型C', length: '40' },
                  { name: '实施时间', desensitize: '否', rule: '', type: '日期型D', length: '19' }
              ] },
            { id: 5, code: '3707003500880000339', name: '测试123', dept: '市民政局', share: '不予共享', status: '已接入', registered: '否', appSystem: 0, update: '2025-07-21 15:21:23',
              category: '社会民生', summary: '民政业务测试目录，用于联调验证。',
              sourceSystem: '政务数据平台', bizCycle: '实时', dataCycle: '实时', formatCategory: '数据库', formatType: 'MySQL',
              items: [
                  { name: '测试字段', desensitize: '否', rule: '', type: '字符串型C', length: '50' }
              ] }
        ];

function getPublishedCatalog() {
    if (typeof inventoryStore !== 'undefined') {
        try {
            return inventoryStore.applyApprovedCatalogOrders(publishedCatalog);
        } catch {
            // Keep the sample catalog available if local prototype records cannot be read.
        }
    }
    return [...publishedCatalog];
}
