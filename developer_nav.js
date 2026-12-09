(function() {
    const style = document.createElement('style');
    style.textContent = `
        .nav-badge {
            position: relative;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 16px;
            height: 16px;
            border-radius: 50%;
            color: #fff;
            font-size: 10px;
            line-height: 1;
            font-weight: 700;
            margin-left: 6px;
            overflow: visible;
            isolation: isolate;
        }
        .nav-badge-new { background: linear-gradient(135deg, #d9363e, #f56c6c); }
        .nav-badge-up { background: linear-gradient(135deg, #194AD1, #5C86E6); }
        .nav-badge::before {
            content: '';
            position: absolute;
            top: 50%;
            left: 50%;
            width: 100%;
            height: 100%;
            border-radius: 50%;
            transform: translate(-50%, -50%);
            opacity: 0;
            animation: nav-badge-pulse 1.5s ease-out infinite;
            z-index: -1;
        }
        .nav-badge-new::before { background: linear-gradient(135deg, #d9363e, #f56c6c); }
        .nav-badge-up::before { background: linear-gradient(135deg, #194AD1, #5C86E6); }
        @keyframes nav-badge-pulse {
            0% {
                transform: translate(-50%, -50%) scale(1);
                opacity: 0.6;
            }
            100% {
                transform: translate(-50%, -50%) scale(1.5);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
})();

const developerTopNavItems = [
    { id: 'workbench', label: '工作台', href: 'admin_workbench.html' },
    { id: 'resource_mgmt', label: '数据资源管理', href: 'catalog_manage.html?nav=resource-catalog' },
    { id: 'supply_demand', label: '数据资源共享', href: 'service_register.html?nav=resource-service' },
    { id: 'asset_mgmt', label: '数据资产管理', href: 'asset_management.html?nav=asset-registration' },
    { id: 'monitor', label: '监控中心', href: 'monitor_dashboard.html?nav=monitor-dashboard' },
    { id: 'statistics', label: '统计中心', href: 'statistics_dashboard.html?nav=statistics-dashboard' },
    { id: 'config', label: '配置中心', href: 'config_center.html?nav=config-scene', disabled: true }
];

const developerSideNavMap = {
    workbench: [
        { type: 'link', label: '工作台', href: 'admin_workbench.html', navKey: 'workbench-admin', icon: 'fa-chart-line' }
    ],
    resource_mgmt: [
        {
            type: 'group',
            label: '资源配置管理',
            icon: 'fa-sliders',
            children: [
                { type: 'link', label: '数据源接入', href: 'data_source_access.html?nav=resource-datasource', navKey: 'resource-datasource' },
                { type: 'link', label: '应用系统管理', href: 'app_system.html?nav=resource-app-system', navKey: 'resource-app-system' },
                { type: 'link', label: '资源分类', href: 'catalog_category.html?nav=resource-catalog-category', navKey: 'resource-catalog-category' },
                { type: 'link', label: '分级认责', href: 'catalog_grade.html?nav=resource-catalog-grade', navKey: 'resource-catalog-grade' }
            ]
        },
        {
            type: 'group',
            label: '数据资源盘点',
            icon: 'fa-clipboard-list',
            children: [
                { type: 'link', label: '盘点管理', href: 'data_inventory_manage.html?nav=resource-inventory-manage', navKey: 'resource-inventory-manage'  },
                { type: 'link', label: '盘点清单', href: 'inventory_list.html?nav=inventory-list', navKey: 'inventory-list'  },
                { type: 'link', label: '盘点资源处置', href: 'inventory_disposal.html?nav=inventory-disposal', navKey: 'inventory-disposal'  }
            ]
        },
        {
            type: 'group',
            label: '数据资源编目',
            icon: 'fa-list',
            children: [
                { type: 'link', label: '资源目录编制', href: 'catalog_manage.html?nav=resource-catalog', navKey: 'resource-catalog'  },
                { type: 'link', label: '资源目录工单', href: 'catalog_change_order.html?nav=resource-catalog-order', navKey: 'resource-catalog-order'  },
                { type: 'link', label: '资源目录审核', href: 'catalog_audit.html?nav=resource-catalog-audit', navKey: 'resource-catalog-audit'  },
                { type: 'link', label: '资源目录清单', href: 'data_update.html?nav=resource-catalog-update', navKey: 'resource-catalog-update'  }
            ]
        }
    ],
    asset_mgmt: [
        {
            type: 'group',
            label: '数据资产管理',
            icon: 'fa-layer-group',
            children: [
                { type: 'link', label: '数据资产登记', href: 'asset_management.html?nav=asset-registration', navKey: 'asset-registration' },
                { type: 'link', label: '数据资产工单', href: 'asset_order.html?nav=asset-order', navKey: 'asset-order' },
                { type: 'link', label: '数据资产审核', href: 'asset_audit.html?nav=asset-audit', navKey: 'asset-audit' },
                { type: 'link', label: '数据资产维护', href: 'asset_management.html?nav=asset-maintenance', navKey: 'asset-maintenance' },
                { type: 'link', label: '数据资产台账', href: 'asset_management.html?nav=asset-ledger', navKey: 'asset-ledger' },
                { type: 'link', label: '资产分类管理', navKey: 'asset-category', disabled: true }
            ]
        }
    ],
    supply_demand: [
        {
            type: 'group',
            label: '服务管理',
            icon: 'fa-server',
            children: [
                { type: 'link', label: '服务注册', href: 'service_register.html?nav=resource-service', navKey: 'resource-service'  },
                { type: 'link', label: '服务审核', href: 'service_audit.html?nav=resource-service-audit', navKey: 'resource-service-audit'  },
                { type: 'link', label: '服务工单', href: 'service_order.html?nav=service-order', navKey: 'service-order'  },
                { type: 'link', label: '服务交付', href: 'service_delivery.html?nav=resource-service-delivery', navKey: 'resource-service-delivery'  },
                { type: 'link', label: '服务清单', href: 'service_list.html?nav=service-list', navKey: 'service-list'  }
            ]
        },
        {
            type: 'group',
            label: '申请管理',
            icon: 'fa-file-signature',
            children: [
                { type: 'link', label: '我的场景', href: 'scene_center.html?nav=demand-scene', navKey: 'demand-scene'  },
                { type: 'link', label: '服务申请工单', href: 'demand_order.html?nav=demand-order', navKey: 'demand-order' },
                { type: 'link', label: '服务使用评价', href: 'demand_evaluate.html?nav=demand-evaluate', navKey: 'demand-evaluate' }
            ]
        },
        {
            type: 'group',
            label: '授权管理',
            icon: 'fa-scale-balanced',
            children: [
                { type: 'link', label: '服务申请审核', href: 'demand_accept.html?nav=demand-accept', navKey: 'demand-accept'  },
                { type: 'link', label: '已授权的服务', href: 'authorized_service.html?nav=authorized-service', navKey: 'authorized-service'  },
                { type: 'link', label: '服务扩容审核', disabled: true }
            ]
        }
    ],
    approval: [
        {
            type: 'group',
            label: '已发起',
            icon: 'fa-paper-plane',
            children: [
                { type: 'link', label: '数据申请工单', href: 'data_resource_apply.html?nav=initiated-resource', navKey: 'initiated-resource' },
                { type: 'link', label: '配额申请工单', href: 'quota_apply_work_order.html?nav=initiated-quota', navKey: 'initiated-quota' }
            ]
        },
        {
            type: 'group',
            label: '待处理',
            icon: 'fa-clock',
            children: [
                { type: 'link', label: '数据资源审核', href: 'data_resource_audit.html?nav=pending-resource', navKey: 'pending-resource' },
                { type: 'link', label: '配额分配审核', href: 'quota_audit.html?nav=pending-quota', navKey: 'pending-quota' }
            ]
        }
    ],
    statistics: [
        { type: 'link', label: '统计看板', href: 'statistics_dashboard.html?nav=statistics-dashboard', navKey: 'statistics-dashboard', icon: 'fa-chart-pie'  },
        {
            type: 'group',
            label: '统计明细',
            icon: 'fa-table-list',
            children: [
                { type: 'link', label: '部门盘点情况', href: 'statistics_inventory_dept.html?nav=stats-inventory-dept', navKey: 'stats-inventory-dept' },
                { type: 'link', label: '部门目录情况', href: 'statistics_catalog_dept.html?nav=stats-catalog-dept', navKey: 'stats-catalog-dept' },
                { type: 'link', label: '部门服务情况', href: 'statistics_service_dept.html?nav=stats-service-dept', navKey: 'stats-service-dept' },
                { type: 'link', label: '部门申请服务情况', href: 'statistics_usage_apply.html?nav=stats-usage-apply', navKey: 'stats-usage-apply' },
                { type: 'link', label: '部门服务被申请情况', href: 'statistics_usage_applied.html?nav=stats-usage-applied', navKey: 'stats-usage-applied' },
                { type: 'link', label: '部门资产情况', href: 'statistics_asset_dept.html?nav=stats-asset-dept', navKey: 'stats-asset-dept' }
            ]
        }
    ],
    config: [
        {
            type: 'group',
            label: '配置管理',
            icon: 'fa-sliders',
            children: [
                { type: 'link', label: '场景配置', href: 'config_center.html?nav=config-scene', navKey: 'config-scene'  }
            ]
        }
    ],
    monitor: [
        { type: 'link', label: '监控看板', href: 'monitor_dashboard.html?nav=monitor-dashboard', navKey: 'monitor-dashboard', icon: 'fa-chart-pie'  },
        {
            type: 'group',
            label: '服务使用监控',
            icon: 'fa-eye',
            disabled: true,
            children: [
                { type: 'link', label: '供给服务监控', href: 'monitor_service_monitor.html?nav=monitor-service-monitor', navKey: 'monitor-service-monitor', disabled: true },
                { type: 'link', label: '申请服务监控', href: '', navKey: 'monitor-apply-monitor', disabled: true },
                { type: 'link', label: '场景使用监控', href: '', navKey: 'monitor-scene-monitor', disabled: true },
                { type: 'link', label: '服务使用监控', href: '', navKey: 'monitor-service-usage', disabled: true }
            ]
        },
        {
            type: 'group',
            label: '服务使用告警',
            icon: 'fa-bell',
            disabled: true,
            children: [
                { type: 'link', label: '供给服务告警', href: '', navKey: 'monitor-service-alarm', disabled: true },
                { type: 'link', label: '申请服务告警', href: '', navKey: 'monitor-apply-alarm', disabled: true },
                { type: 'link', label: '服务异常告警', href: '', navKey: 'monitor-exception-alarm', disabled: true },
                { type: 'link', label: '授权提醒处置', href: 'monitor_authorization_alert.html?nav=monitor-authorization-alert', navKey: 'monitor-authorization-alert'  }
            ]
        },
        { type: 'link', label: '心跳检测', href: '', navKey: 'monitor-heartbeat', disabled: true, icon: 'fa-heartbeat' }
    ],
    help: [
        { type: 'link', label: '帮助中心', href: 'help_center.html?nav=help', navKey: 'help', icon: 'fa-circle-question' }
    ]
};

const developerPathDefaults = {
    'index.html': { group: 'workbench', navKey: 'workbench-admin' },
    'admin_workbench.html': { group: 'workbench', navKey: 'workbench-admin' },
    'data_resource_apply.html': { group: 'approval', navKey: 'initiated-resource' },
    'quota_apply_work_order.html': { group: 'approval', navKey: 'initiated-quota' },
    'quota_audit.html': { group: 'approval', navKey: 'pending-quota' },
    'scene_center.html': { group: 'supply_demand', navKey: 'demand-scene' },
    'demand_accept.html': { group: 'supply_demand', navKey: 'demand-accept' },
    'demand_order.html': { group: 'supply_demand', navKey: 'demand-order' },
    'demand_evaluate.html': { group: 'supply_demand', navKey: 'demand-evaluate' },
    'authorized_service.html': { group: 'supply_demand', navKey: 'authorized-service' },
    
    'statistics_dashboard.html': { group: 'statistics', navKey: 'statistics-dashboard' },
    'config_center.html': { group: 'config', navKey: 'config-scene' },
    'scene_add.html': { group: 'config', navKey: 'config-scene' },
    'monitor_service_monitor.html': { group: 'monitor', navKey: 'monitor-service-monitor' },
    'monitor_dashboard.html': { group: 'monitor', navKey: 'monitor-dashboard' },
    'monitor_authorization_alert.html': { group: 'monitor', navKey: 'monitor-authorization-alert' },
    'help_center.html': { group: 'help', navKey: 'help' },
    'data_resource_audit.html': { group: 'approval', navKey: 'pending-resource' },
    'data_source_access.html': { group: 'resource_mgmt', navKey: 'resource-datasource' },
    'app_system.html': { group: 'resource_mgmt', navKey: 'resource-app-system' },
    'catalog_category.html': { group: 'resource_mgmt', navKey: 'resource-catalog-category' },
    'catalog_manage.html': { group: 'resource_mgmt', navKey: 'resource-catalog' },
    'catalog_add.html': { group: 'resource_mgmt', navKey: 'resource-catalog' },
    'catalog_audit.html': { group: 'resource_mgmt', navKey: 'resource-catalog-audit' },
    'catalog_change_order.html': { group: 'resource_mgmt', navKey: 'resource-catalog-order' },
    'catalog_tables.html': { group: 'resource_mgmt', navKey: 'resource-catalog-tables' },
    'data_inventory_launch.html': { group: 'resource_mgmt', navKey: 'resource-inventory-manage' },
    'asset_management.html': { group: 'asset_mgmt', navKey: 'asset-registration' },
    'asset_category.html': { group: 'asset_mgmt', navKey: 'asset-category' },
    'asset_register.html': { group: 'asset_mgmt', navKey: 'asset-registration' },
    'asset_audit.html': { group: 'asset_mgmt', navKey: 'asset-audit' },
    'asset_order.html': { group: 'asset_mgmt', navKey: 'asset-order' },
    'asset_profile.html': { group: 'asset_mgmt', navKey: 'asset-ledger' },
    'data_inventory_manage.html': { group: 'resource_mgmt', navKey: 'resource-inventory-manage' },
    'inventory_disposal.html': { group: 'resource_mgmt', navKey: 'inventory-disposal' },
    'service_register.html': { group: 'supply_demand', navKey: 'resource-service' },
    'service_register_add.html': { group: 'supply_demand', navKey: 'resource-service' },
    'service_audit.html': { group: 'supply_demand', navKey: 'resource-service-audit' },
    'service_order.html': { group: 'supply_demand', navKey: 'service-order' },
    'service_delivery.html': { group: 'supply_demand', navKey: 'resource-service-delivery' },
    'service_delivery_add.html': { group: 'supply_demand', navKey: 'resource-service-delivery' },
    'service_list.html': { group: 'supply_demand', navKey: 'service-list' }
};

const developerNavKeyToGroup = {};

Object.keys(developerSideNavMap).forEach((groupId) => {
    developerSideNavMap[groupId].forEach((item) => {
        if (item.type === 'group') {
            item.children.forEach((child) => {
                developerNavKeyToGroup[child.navKey] = groupId;
            });
            return;
        }
        developerNavKeyToGroup[item.navKey] = groupId;
    });
});

function getDeveloperNavState() {
    const url = new URL(window.location.href);
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    const currentNav = url.searchParams.get('nav');
    const fallback = developerPathDefaults[currentPath] || developerPathDefaults['index.html'];
    const activeGroup = currentNav ? (developerNavKeyToGroup[currentNav] || fallback.group) : fallback.group;
    const activeNav = currentNav || fallback.navKey;

    return {
        currentPath,
        activeGroup,
        activeNav
    };
}

function renderDeveloperTopNav(state) {
    const legacyContainer = document.getElementById('developer-top-nav');
    if (legacyContainer) {
        legacyContainer.classList.add('hidden');
    }

    const header = document.querySelector('body > header');
    if (!header || !header.firstElementChild || !header.lastElementChild) {
        return;
    }

    const headerLeft = header.firstElementChild;
    const headerRight = header.lastElementChild;

    header.classList.remove('justify-between');
    header.classList.add('gap-6');
    headerRight.classList.add('shrink-0');

    let container = document.getElementById('developer-header-top-nav');
    if (!container) {
        container = document.createElement('div');
        container.id = 'developer-header-top-nav';
        container.className = 'flex-1 min-w-0 ml-8 flex items-center gap-2 overflow-x-auto whitespace-nowrap';
        // 插在 logo 与右侧用户区之间，避免放进带跳转 onclick 的 logo 容器内
        header.insertBefore(container, headerRight);
    }

    container.innerHTML = developerTopNavItems.map((item) => {
            const isActive = item.id === state.activeGroup;
            // 临时隐藏审批中心、帮助中心（保留代码，后续可恢复）
            const hiddenStyle = (item.id === 'approval' || item.id === 'help') ? ' style="display:none"' : '';
            if (item.disabled) {
                return `
                    <span${hiddenStyle}
                        class="px-4 h-[34px] inline-flex items-center rounded-md border transition-colors whitespace-nowrap text-[14px] opacity-50 cursor-not-allowed border-transparent text-white/80"
                    >
                        ${item.label}
                    </span>
                `;
            }
            if (!item.href) {
                return `
                    <span${hiddenStyle}
                        class="px-4 h-[34px] inline-flex items-center rounded-md border transition-colors whitespace-nowrap text-[14px] cursor-default ${
                                isActive
                                    ? 'bg-white/18 border-white/30 text-white font-medium shadow-sm'
                                    : 'border-transparent text-white/80'
                        }"
                    >
                        ${item.label}
                    </span>
                `;
            }
            return `
                <a${hiddenStyle}
                    href="${item.href}"
                    class="px-4 h-[34px] inline-flex items-center rounded-md border transition-colors whitespace-nowrap text-[14px] ${
                            isActive
                                ? 'bg-white/18 border-white/30 text-white font-medium shadow-sm'
                                : 'border-transparent text-white/80 hover:text-white hover:bg-white/10'
                    }"
                >
                    ${item.label}
                </a>
            `;
        }).join('');
}

window.toggleNavGroup = function(groupId) {
    const content = document.getElementById(`nav-group-content-${groupId}`);
    const arrow = document.getElementById(`nav-group-arrow-${groupId}`);
    if (content.classList.contains('hidden')) {
        content.classList.remove('hidden');
        arrow.classList.remove('fa-angle-right');
        arrow.classList.add('fa-angle-down');
    } else {
        content.classList.add('hidden');
        arrow.classList.remove('fa-angle-down');
        arrow.classList.add('fa-angle-right');
    }
};

function renderDeveloperNavItem(item, state, isChild = false) {
    const isActive = item.navKey === state.activeNav;
    const paddingClass = isChild ? 'pl-11 pr-4 py-2.5' : 'px-4 py-3';
    const textClass = isChild ? 'text-[13px]' : 'text-[14px] font-medium';
    
    const iconHtml = !isChild && item.icon ? `<i class="fa-solid ${item.icon} w-5 text-center mr-2 text-lg"></i>` : '';
    const badgeClass = item.badge === '新' ? 'nav-badge nav-badge-new' : item.badge === '升' ? 'nav-badge nav-badge-up' : '';
    const badgeHtml = item.badge ? `<span class="${badgeClass}">${item.badge}</span>` : '';

    if (item.disabled) {
        return `
            <div
                class="flex items-center ${paddingClass} text-[#c0c4cc] cursor-not-allowed transition-colors rounded-lg mx-2 my-0.5"
                title="暂无页面"
            >
                ${iconHtml}
                <span>${item.label}</span>
                ${badgeHtml}
            </div>
        `;
    }

    return `
        <a
            href="${item.href}"
            class="flex items-center ${paddingClass} transition-colors rounded-lg mx-2 my-0.5 ${
                isActive
                    ? 'bg-blue-50 text-[#194AD1]'
                    : 'text-[#606266] hover:text-[#194AD1] hover:bg-gray-50'
            } ${textClass}"
        >
            ${iconHtml}
            <span>${item.label}</span>
            ${badgeHtml}
        </a>
    `;
}

function renderDeveloperSideNav(state) {
    const container = document.getElementById('developer-side-nav');
    if (!container) {
        return;
    }

    const sections = developerSideNavMap[state.activeGroup] || [];

    container.innerHTML = `
        <div class="flex flex-col py-2">
            ${sections.map((item, index) => {
                if (item.type === 'group') {
                    const groupActive = item.children.some((child) => child.navKey === state.activeNav);
                    const groupExpanded = groupActive && !item.collapsed;
                    const groupId = `group-${index}`;
                    const groupBadgeClass = item.badge === '新' ? 'nav-badge nav-badge-new' : item.badge === '升' ? 'nav-badge nav-badge-up' : '';
                    const groupBadgeHtml = item.badge ? `<span class="${groupBadgeClass}">${item.badge}</span>` : '';

                    // 禁用分组：灰字、不可点击，不渲染子菜单
                    if (item.disabled) {
                        return `
                            <div class="flex flex-col mb-1">
                                <div
                                    class="flex items-center justify-between px-4 py-3 mx-2 rounded-lg text-[#c0c4cc] cursor-not-allowed font-medium text-[14px]"
                                    title="暂无页面"
                                >
                                    <div class="flex items-center">
                                        <i class="fa-solid ${item.icon || 'fa-folder'} w-5 text-center mr-2 text-lg"></i>
                                        <span>${item.label}</span>
                                        ${groupBadgeHtml}
                                    </div>
                                </div>
                            </div>
                        `;
                    }

                    return `
                        <div class="flex flex-col mb-1">
                            <div 
                                class="flex items-center justify-between px-4 py-3 mx-2 rounded-lg cursor-pointer transition-colors ${groupActive ? 'text-[#194AD1]' : 'text-[#303133] hover:bg-gray-50'} font-medium text-[14px]"
                                onclick="toggleNavGroup('${groupId}')"
                            >
                                <div class="flex items-center">
                                    <i class="fa-solid ${item.icon || 'fa-folder'} w-5 text-center mr-2 text-lg"></i>
                                    <span>${item.label}</span>
                                    ${groupBadgeHtml}
                                </div>
                                <i id="nav-group-arrow-${groupId}" class="fa-solid ${groupExpanded ? 'fa-angle-down' : 'fa-angle-right'} text-gray-400 text-xs transition-transform duration-200"></i>
                            </div>
                            <div id="nav-group-content-${groupId}" class="flex flex-col mt-0.5 ${groupExpanded ? '' : 'hidden'}">
                                ${item.children.map((child) => renderDeveloperNavItem(child, state, true)).join('')}
                            </div>
                        </div>
                    `;
                }
                return `<div class="mb-1">${renderDeveloperNavItem(item, state, false)}</div>`;
            }).join('')}
        </div>
    `;
}

document.addEventListener('DOMContentLoaded', () => {
    try {
        const state = getDeveloperNavState();
        renderDeveloperTopNav(state);
        renderDeveloperSideNav(state);
    } catch (e) {
        document.body.innerHTML += '<div style="color:red;z-index:9999;position:fixed;top:0;left:0;background:white;padding:20px;">' + e.toString() + ' ' + e.stack + '</div>';
    }
});
