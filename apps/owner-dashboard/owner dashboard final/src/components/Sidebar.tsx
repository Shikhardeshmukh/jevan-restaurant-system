import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Activity,
  UtensilsCrossed,
  Boxes,
  BarChart3,
  Settings2,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  X,
  Radio,
  Globe,
  SlidersHorizontal,
  Archive,
  MonitorSmartphone,
  ArrowLeft,
  Receipt,
  Trash2,
  Sliders,
  ShieldCheck,
  KeyRound,
  PlusCircle,
  Image as ImageIcon,
  LayoutTemplate,
  ChefHat,
  Scale,
  PackagePlus,
  PackageMinus,
  AlertTriangle,
  ArrowLeftRight,
  FileBarChart2,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  TrendingUp,
} from 'lucide-react';
import { JevanStoreRoute } from '../data/jevanStoreData';
import { OUTLETS, OutletId } from '../data/dashboardData';
import {
  AUTH_ROLE_META,
  AuthRole,
  OutletNavRoute,
} from '../data/outletOperationsData';
import { OutletPermissionMatrix } from '../data/managerPermissions';
import { SidebarItem } from './sidebar/SidebarItem';
import { SidebarGroup } from './sidebar/SidebarGroup';
import { MobileDrawer } from './sidebar/MobileDrawer';
import {
  BadgeKey,
  OutletSubNavItem,
  findParentGroupIdForRoute,
  getPermittedOutletSections,
} from './sidebar/outletSidebarConfig';

export type NavRoute =
  | 'dashboard'
  | 'live-orders'
  | 'online-orders'
  | 'menu-store-actions'
  | 'menu'
  | 'menu-add'
  | 'menu-images'
  | 'menu-template'
  | 'verification'
  | 'inventory-stock-summary'
  | 'inventory-setup'
  | 'inventory-units'
  | 'inventory-stock-in'
  | 'inventory-stock-out'
  | 'inventory-low-stock'
  | 'inventory-adjustment'
  | 'inventory-wastage'
  | 'inventory-transfer'
  | 'reports'
  | 'reports-daily-sales'
  | 'reports-stock-summary'
  | 'reports-purchase'
  | 'reports-expense'
  | 'reports-gst'
  | 'reports-profit-loss'
  | 'reports-day-closing'
  | 'device-mapping'
  | 'permissions'
  | 'pos-permissions'
  | 'profile'
  | 'account-settings';

interface SidebarProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  selectedOutlet: OutletId;
  activeOutletRoute: OutletNavRoute;
  onNavigateOutlet: (route: OutletNavRoute) => void;
  onBackToAllOutlets: () => void;
  authRole: AuthRole;
  isStoreMode: boolean;
  activeStoreRoute: JevanStoreRoute;
  onNavigateStore: (route: JevanStoreRoute) => void;
  onBackToBilling: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
  liveOrderCount: number;
  kdsActiveCount: number;
  lowStockCount: number;
  pendingExpenseCount: number;
  unreadNotificationCount: number;
  pendingVerificationCount?: number;
  isStoreManager?: boolean;
  sessionUserName?: string;
  sessionInitials?: string;
  storePermissions?: OutletPermissionMatrix;
  outletPermissions?: OutletPermissionMatrix;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeRoute,
  onNavigate,
  selectedOutlet,
  activeOutletRoute,
  onNavigateOutlet,
  onBackToAllOutlets,
  authRole,
  isStoreMode,
  activeStoreRoute,
  onNavigateStore,
  onBackToBilling,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
  liveOrderCount,
  kdsActiveCount,
  lowStockCount,
  pendingExpenseCount,
  unreadNotificationCount,
  pendingVerificationCount = 0,
  isStoreManager = false,
  sessionUserName,
  sessionInitials,
  storePermissions,
  outletPermissions,
}) => {
  void activeStoreRoute;
  void onNavigateStore;
  const [dailyOpsOpen, setDailyOpsOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(true);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [managementOpen, setManagementOpen] = useState(true);

  // Only the active/necessary outlet submenu expands at a time
  const [openOutletGroupId, setOpenOutletGroupId] = useState<string | null>(() =>
    findParentGroupIdForRoute(activeOutletRoute)
  );

  const isOutletMode = selectedOutlet !== 'all' && selectedOutlet !== 'jevan-store';
  const currentOutletInfo = OUTLETS.find((o) => o.id === selectedOutlet);

  useEffect(() => {
    const parentId = findParentGroupIdForRoute(activeOutletRoute);
    if (parentId) {
      setOpenOutletGroupId(parentId);
    }
  }, [activeOutletRoute]);

  const permittedOutletSections = useMemo(() => {
    const base = getPermittedOutletSections(authRole);
    if (authRole !== 'outlet-manager' || !outletPermissions) return base;
    return base
      .filter((sec) => (sec.route ? outletPermissions[sec.route] !== 'none' : true))
      .map((sec) =>
        sec.children
          ? {
              ...sec,
              children: sec.children.filter(
                (c) => outletPermissions[c.route] !== 'none'
              ),
            }
          : sec
      )
      .filter((sec) => sec.route || (sec.children && sec.children.length > 0));
  }, [authRole, outletPermissions]);

  const permittedStoreSections = useMemo(() => {
    const base = getPermittedOutletSections('owner');
    if (!storePermissions) return base;
    return base
      .filter((sec) => (sec.route ? storePermissions[sec.route] !== 'none' : true))
      .map((sec) =>
        sec.children
          ? {
              ...sec,
              children: sec.children.filter(
                (c) => storePermissions[c.route] !== 'none'
              ),
            }
          : sec
      )
      .filter((sec) => sec.route || (sec.children && sec.children.length > 0));
  }, [storePermissions]);

  const badgeCounts: Record<BadgeKey, number> = {
    liveOrders: liveOrderCount,
    kdsActive: kdsActiveCount,
    lowStock: lowStockCount,
    pendingExpenses: pendingExpenseCount,
    unreadNotifications: unreadNotificationCount,
  };

  const resolveBadge = (item: { badgeKey?: BadgeKey }): number | undefined =>
    item.badgeKey ? badgeCounts[item.badgeKey] : undefined;

  const isDailyOpsChildActive =
    activeRoute === 'live-orders' ||
    activeRoute === 'online-orders' ||
    activeRoute === 'menu-store-actions';

  const isMenuChildActive =
    activeRoute === 'menu' ||
    activeRoute === 'menu-add' ||
    activeRoute === 'menu-images' ||
    activeRoute === 'menu-template';

  const isInventoryChildActive =
    activeRoute === 'inventory-stock-summary' ||
    activeRoute === 'inventory-setup' ||
    activeRoute === 'inventory-units' ||
    activeRoute === 'inventory-stock-in' ||
    activeRoute === 'inventory-stock-out' ||
    activeRoute === 'inventory-low-stock' ||
    activeRoute === 'inventory-adjustment' ||
    activeRoute === 'inventory-wastage' ||
    activeRoute === 'inventory-transfer';

  const isReportsChildActive =
    activeRoute === 'reports-daily-sales' ||
    activeRoute === 'reports-stock-summary' ||
    activeRoute === 'reports-purchase' ||
    activeRoute === 'reports-expense' ||
    activeRoute === 'reports-gst' ||
    activeRoute === 'reports-profit-loss' ||
    activeRoute === 'reports-day-closing';

  const isManagementChildActive =
    activeRoute === 'device-mapping' ||
    activeRoute === 'permissions' ||
    activeRoute === 'pos-permissions';

  useEffect(() => {
    if (isMenuChildActive) setMenuOpen(true);
  }, [isMenuChildActive]);

  useEffect(() => {
    if (isReportsChildActive) setReportsOpen(true);
  }, [isReportsChildActive]);

  const handleSelect = (route: NavRoute) => {
    onNavigate(route);
    onCloseMobile();
  };

  const handleSelectOutletRoute = (route: OutletNavRoute) => {
    onNavigateOutlet(route);
    onCloseMobile();
  };

  const navItemClass = (isActive: boolean) =>
    `group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 cursor-pointer ${
      isActive
        ? 'bg-[#A43833]/80 backdrop-blur-md text-white shadow-[0_4px_14px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.28)] border border-white/20'
        : 'text-white/85 hover:bg-white/12 hover:backdrop-blur-sm hover:text-white border border-transparent'
    } ${collapsed ? 'justify-center px-2' : ''}`;

  const subItemClass = (isActive: boolean) =>
    `flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-all cursor-pointer ${
      isActive
        ? 'bg-[#A43833]/80 backdrop-blur-md border border-white/20 font-semibold text-white shadow-xs'
        : 'text-white/80 hover:bg-white/12 hover:text-white border border-transparent'
    }`;

  const renderStoreSidebarNav = () => (
    <div className="space-y-1">
      {/* ← Back To Billing (Owner only; Store Manager stays in Jevan Store) */}
      {!isStoreManager && (
        <SidebarItem
          label="Back To Billing"
          icon={ArrowLeft}
          isActive={false}
          collapsed={collapsed}
          onClick={() => {
            onBackToBilling();
            onCloseMobile();
          }}
        />
      )}

      {permittedStoreSections.map((section) => {
        if (section.route) {
          return (
            <SidebarItem
              key={section.id}
              label={section.label}
              icon={section.icon}
              isActive={activeOutletRoute === section.route}
              collapsed={collapsed}
              badgeCount={resolveBadge(section)}
              onClick={() => handleSelectOutletRoute(section.route!)}
            />
          );
        }

        const children: OutletSubNavItem[] = section.children ?? [];
        return (
          <SidebarGroup
            key={section.id}
            id={section.id}
            label={section.label}
            icon={section.icon}
            items={children}
            activeRoute={activeOutletRoute}
            isOpen={openOutletGroupId === section.id}
            collapsed={collapsed}
            badgeCount={resolveBadge(section)}
            resolveBadge={resolveBadge}
            onToggle={(id) =>
              setOpenOutletGroupId((prev) => (prev === id ? null : id))
            }
            onSelectRoute={handleSelectOutletRoute}
          />
        );
      })}
    </div>
  );

  const renderOutletSidebarNav = () => (
    <div className="space-y-1">
      {/* Owners can return to multi-outlet view; Outlet Managers & staff stay scoped */}
      {authRole === 'owner' && (
        <SidebarItem
          label="All Outlets"
          icon={ArrowLeft}
          isActive={false}
          collapsed={collapsed}
          onClick={() => {
            onBackToAllOutlets();
            onCloseMobile();
          }}
        />
      )}

      {permittedOutletSections.map((section) => {
        if (section.route) {
          return (
            <SidebarItem
              key={section.id}
              label={section.label}
              icon={section.icon}
              isActive={activeOutletRoute === section.route}
              collapsed={collapsed}
              badgeCount={resolveBadge(section)}
              onClick={() => handleSelectOutletRoute(section.route!)}
            />
          );
        }

        const children: OutletSubNavItem[] = section.children ?? [];
        return (
          <SidebarGroup
            key={section.id}
            id={section.id}
            label={section.label}
            icon={section.icon}
            items={children}
            activeRoute={activeOutletRoute}
            isOpen={openOutletGroupId === section.id}
            collapsed={collapsed}
            badgeCount={resolveBadge(section)}
            resolveBadge={resolveBadge}
            onToggle={(id) =>
              setOpenOutletGroupId((prev) => (prev === id ? null : id))
            }
            onSelectRoute={handleSelectOutletRoute}
          />
        );
      })}
    </div>
  );

  const renderOwnerSidebarNav = () => (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => handleSelect('dashboard')}
        className={navItemClass(activeRoute === 'dashboard')}
        title="Dashboard"
      >
        <LayoutDashboard className="h-[18px] w-[18px] shrink-0 text-white" />
        {!collapsed && <span className="truncate">Dashboard</span>}
      </button>

      {/* Expandable Daily Operations Group */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => {
            if (collapsed) {
              handleSelect('live-orders');
            } else {
              setDailyOpsOpen((prev) => !prev);
            }
          }}
          className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 cursor-pointer ${
            isDailyOpsChildActive && collapsed
              ? 'bg-[#A43833]/80 backdrop-blur-md border border-white/20 text-white'
              : 'text-white/90 hover:bg-white/12 hover:backdrop-blur-sm hover:text-white border border-transparent'
          } ${collapsed ? 'justify-center px-2' : ''}`}
          title="Daily Operations"
          aria-expanded={dailyOpsOpen}
        >
          <Activity className="h-[18px] w-[18px] shrink-0 text-white" />
          {!collapsed && (
            <>
              <span className="flex-1 truncate text-left">Daily Operations</span>
              {dailyOpsOpen ? (
                <ChevronDown className="h-4 w-4 text-white/70" />
              ) : (
                <ChevronRight className="h-4 w-4 text-white/70" />
              )}
            </>
          )}
        </button>

        {!collapsed && dailyOpsOpen && (
          <div className="mt-1 ml-3.5 space-y-1 border-l border-white/15 pl-2.5">
            <button
              type="button"
              onClick={() => handleSelect('live-orders')}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] transition-all cursor-pointer ${
                activeRoute === 'live-orders'
                  ? 'bg-[#A43833]/80 backdrop-blur-md border border-white/20 font-semibold text-white shadow-xs'
                  : 'text-white/80 hover:bg-white/12 hover:text-white border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Radio className="h-3.5 w-3.5 shrink-0 text-white/90" />
                Live Orders
              </span>
              <span className="rounded-full bg-white/15 backdrop-blur-sm border border-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {liveOrderCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('online-orders')}
              className={subItemClass(activeRoute === 'online-orders')}
            >
              <Globe className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Online Orders</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('menu-store-actions')}
              className={subItemClass(activeRoute === 'menu-store-actions')}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Menu &amp; Store Actions</span>
            </button>
          </div>
        )}
      </div>

      {/* Expandable Menu Group (matches Individual Outlet Menu Management) */}
      <div className="pt-0.5">
        <button
          type="button"
          onClick={() => {
            if (collapsed) {
              handleSelect('menu-add');
            } else {
              setMenuOpen((prev) => !prev);
            }
          }}
          className={`group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 cursor-pointer ${
            isMenuChildActive && collapsed
              ? 'bg-[#A43833]/80 backdrop-blur-md border border-white/20 text-white'
              : 'text-white/90 hover:bg-white/12 hover:backdrop-blur-sm hover:text-white border border-transparent'
          } ${collapsed ? 'justify-center px-2' : ''}`}
          title="Menu"
          aria-expanded={menuOpen}
        >
          <UtensilsCrossed className="h-[18px] w-[18px] shrink-0 text-white" />
          {!collapsed && (
            <>
              <span className="flex-1 truncate text-left">Menu</span>
              {menuOpen ? (
                <ChevronDown className="h-4 w-4 text-white/70" />
              ) : (
                <ChevronRight className="h-4 w-4 text-white/70" />
              )}
            </>
          )}
        </button>

        {!collapsed && menuOpen && (
          <div className="mt-1 ml-3.5 space-y-1 border-l border-white/15 pl-2.5">
            <button
              type="button"
              onClick={() => handleSelect('menu-add')}
              className={subItemClass(
                activeRoute === 'menu-add' || activeRoute === 'menu'
              )}
            >
              <PlusCircle className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Menu Add</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('menu-images')}
              className={subItemClass(activeRoute === 'menu-images')}
            >
              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Image Upload</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('menu-template')}
              className={subItemClass(activeRoute === 'menu-template')}
            >
              <LayoutTemplate className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Menu Template</span>
            </button>
          </div>
        )}
      </div>

      {/* Verification Page (Right below Menu in sidebar) */}
      <button
        type="button"
        onClick={() => handleSelect('verification')}
        className={`group flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 cursor-pointer ${
          activeRoute === 'verification'
            ? 'bg-[#A43833]/80 backdrop-blur-md text-white shadow-[0_4px_14px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.28)] border border-white/20'
            : 'text-white/85 hover:bg-white/12 hover:backdrop-blur-sm hover:text-white border border-transparent'
        } ${collapsed ? 'justify-center px-2' : ''}`}
        title="Verification"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <ShieldCheck className="h-[18px] w-[18px] shrink-0 text-white" />
          {!collapsed && <span className="truncate">Verification</span>}
        </span>
        {!collapsed && pendingVerificationCount > 0 && (
          <span className="rounded-full bg-[#D94B38] border border-white/25 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
            {pendingVerificationCount}
          </span>
        )}
      </button>

      {/* Expandable Inventory Group */}
      <div className="pt-0.5">
        <button
          type="button"
          onClick={() => {
            if (collapsed) {
              handleSelect('inventory-stock-summary');
            } else {
              setInventoryOpen((prev) => !prev);
            }
          }}
          className={`group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 cursor-pointer ${
            isInventoryChildActive && collapsed
              ? 'bg-[#A43833]/80 backdrop-blur-md border border-white/20 text-white'
              : 'text-white/90 hover:bg-white/12 hover:backdrop-blur-sm hover:text-white border border-transparent'
          } ${collapsed ? 'justify-center px-2' : ''}`}
          title="Inventory"
          aria-expanded={inventoryOpen}
        >
          <Boxes className="h-[18px] w-[18px] shrink-0 text-white" />
          {!collapsed && (
            <>
              <span className="flex-1 truncate text-left">Inventory</span>
              {inventoryOpen ? (
                <ChevronDown className="h-4 w-4 text-white/70" />
              ) : (
                <ChevronRight className="h-4 w-4 text-white/70" />
              )}
            </>
          )}
        </button>

        {!collapsed && inventoryOpen && (
          <div className="mt-1 ml-3.5 space-y-1 border-l border-white/15 pl-2.5">
            <button
              type="button"
              onClick={() => handleSelect('inventory-stock-summary')}
              className={subItemClass(activeRoute === 'inventory-stock-summary')}
            >
              <Archive className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Stock Overview</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('inventory-setup')}
              className={subItemClass(activeRoute === 'inventory-setup')}
            >
              <ChefHat className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Inventory Setup</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('inventory-units')}
              className={subItemClass(activeRoute === 'inventory-units')}
            >
              <Scale className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Unit Management</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('inventory-stock-in')}
              className={subItemClass(activeRoute === 'inventory-stock-in')}
            >
              <PackagePlus className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Stock In</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('inventory-stock-out')}
              className={subItemClass(activeRoute === 'inventory-stock-out')}
            >
              <PackageMinus className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Stock Out</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('inventory-low-stock')}
              className={subItemClass(activeRoute === 'inventory-low-stock')}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Low Stock Alerts</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('inventory-adjustment')}
              className={subItemClass(activeRoute === 'inventory-adjustment')}
            >
              <Sliders className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Stock Adjustment</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('inventory-wastage')}
              className={subItemClass(activeRoute === 'inventory-wastage')}
            >
              <Trash2 className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Wastage Tracking</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('inventory-transfer')}
              className={subItemClass(activeRoute === 'inventory-transfer')}
            >
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Stock Transfer</span>
            </button>
          </div>
        )}
      </div>

      {/* Expandable Reports Group (matches Individual Outlet Reports & GST) */}
      <div className="pt-0.5">
        <button
          type="button"
          onClick={() => {
            if (collapsed) {
              handleSelect('reports-daily-sales');
            } else {
              setReportsOpen((prev) => !prev);
            }
          }}
          className={`group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 cursor-pointer ${
            isReportsChildActive && collapsed
              ? 'bg-[#A43833]/80 backdrop-blur-md border border-white/20 text-white'
              : 'text-white/90 hover:bg-white/12 hover:backdrop-blur-sm hover:text-white border border-transparent'
          } ${collapsed ? 'justify-center px-2' : ''}`}
          title="Reports"
          aria-expanded={reportsOpen}
        >
          <BarChart3 className="h-[18px] w-[18px] shrink-0 text-white" />
          {!collapsed && (
            <>
              <span className="flex-1 truncate text-left">Reports</span>
              {reportsOpen ? (
                <ChevronDown className="h-4 w-4 text-white/70" />
              ) : (
                <ChevronRight className="h-4 w-4 text-white/70" />
              )}
            </>
          )}
        </button>

        {!collapsed && reportsOpen && (
          <div className="mt-1 ml-3.5 space-y-1 border-l border-white/15 pl-2.5">
            <button
              type="button"
              onClick={() => handleSelect('reports-daily-sales')}
              className={subItemClass(activeRoute === 'reports-daily-sales')}
            >
              <FileBarChart2 className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Daily Sales Report</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('reports-stock-summary')}
              className={subItemClass(activeRoute === 'reports-stock-summary')}
            >
              <Boxes className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Stock Summary Report</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('reports-purchase')}
              className={subItemClass(activeRoute === 'reports-purchase')}
            >
              <FilePlus2 className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Purchase Report</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('reports-expense')}
              className={subItemClass(activeRoute === 'reports-expense')}
            >
              <Receipt className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Expense Report</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('reports-gst')}
              className={subItemClass(activeRoute === 'reports-gst')}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">GST Reports</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('reports-profit-loss')}
              className={subItemClass(activeRoute === 'reports-profit-loss')}
            >
              <TrendingUp className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Profit &amp; Loss</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('reports-day-closing')}
              className={subItemClass(activeRoute === 'reports-day-closing')}
            >
              <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Day Closing Report</span>
            </button>
          </div>
        )}
      </div>

      {/* Expandable Management Group (Device Mapping) */}
      <div className="pt-0.5">
        <button
          type="button"
          onClick={() => {
            if (collapsed) {
              handleSelect('device-mapping');
            } else {
              setManagementOpen((prev) => !prev);
            }
          }}
          className={`group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 cursor-pointer ${
            isManagementChildActive && collapsed
              ? 'bg-[#A43833]/80 backdrop-blur-md border border-white/20 text-white'
              : 'text-white/90 hover:bg-white/12 hover:backdrop-blur-sm hover:text-white border border-transparent'
          } ${collapsed ? 'justify-center px-2' : ''}`}
          title="Management"
          aria-expanded={managementOpen}
        >
          <Settings2 className="h-[18px] w-[18px] shrink-0 text-white" />
          {!collapsed && (
            <>
              <span className="flex-1 truncate text-left">Management</span>
              {managementOpen ? (
                <ChevronDown className="h-4 w-4 text-white/70" />
              ) : (
                <ChevronRight className="h-4 w-4 text-white/70" />
              )}
            </>
          )}
        </button>

        {!collapsed && managementOpen && (
          <div className="mt-1 ml-3.5 space-y-1 border-l border-white/15 pl-2.5">
            <button
              type="button"
              onClick={() => handleSelect('device-mapping')}
              className={subItemClass(activeRoute === 'device-mapping')}
            >
              <MonitorSmartphone className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Device Mapping</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('permissions')}
              className={subItemClass(activeRoute === 'permissions')}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">Manager Permissions</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('pos-permissions')}
              className={subItemClass(activeRoute === 'pos-permissions')}
            >
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-white/90" />
              <span className="truncate">POS Permissions</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#681D1C]/96 backdrop-blur-md text-white select-none border-r border-white/18">
      {/* Brand Header */}
      {!collapsed ? (
        <div className="jevan-logo-plate relative shrink-0 rounded-b-[20px] px-3 pt-2.5 pb-3 text-[#2B1B18]">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden md:inline-flex absolute right-2 top-2 h-6.5 w-6.5 items-center justify-center rounded-lg bg-white/50 backdrop-blur-sm border border-[#681D1C]/12 text-[#681D1C]/80 hover:bg-white/85 hover:text-[#681D1C] transition-colors cursor-pointer"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="md:hidden absolute right-2 top-2 inline-flex h-6.5 w-6.5 items-center justify-center rounded-lg bg-white/50 backdrop-blur-sm text-[#681D1C]/80 hover:bg-white/85 hover:text-[#681D1C]"
            aria-label="Close navigation menu"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              isStoreMode || isOutletMode
                ? handleSelectOutletRoute('outlet-dashboard')
                : handleSelect('dashboard')
            }
            className="mx-auto flex flex-col items-center justify-center gap-1 focus:outline-none cursor-pointer"
            title="Jevan Restaurant"
          >
            <img
              src={
                isStoreMode
                  ? '/assets/jevan-store-emblem.png'
                  : '/assets/jevan-emblem.png'
              }
              alt="Jevan Restaurant Logo"
              className="h-10 w-auto object-contain drop-shadow-xs"
            />
            <img
              src={
                isStoreMode
                  ? '/assets/jevan-store-wordmark.png'
                  : '/assets/jevan-wordmark.png'
              }
              alt="Jevan Restaurant"
              className="h-7 w-auto object-contain"
            />
          </button>
        </div>
      ) : (
        <div className="hidden md:flex flex-col items-center justify-center gap-2 shrink-0 border-b border-white/12 py-3 px-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-white/90 hover:bg-white/20 hover:text-white transition-colors cursor-pointer shadow-xs"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4.5 w-4.5" />
          </button>
        </div>
      )}

      {/* Navigation Links */}
      <nav
        className="jevan-scroll jevan-sidebar-scroll flex-1 overflow-y-auto px-3 py-3.5"
        aria-label="Main navigation"
      >
        {isStoreMode
          ? renderStoreSidebarNav()
          : isOutletMode
          ? renderOutletSidebarNav()
          : renderOwnerSidebarNav()}
      </nav>

      {/* Bottom Logged-in User Profile + Logout */}
      <div className="shrink-0 border-t border-white/12 p-3">
        <div
          className={`flex items-center rounded-xl bg-white/10 backdrop-blur-md border border-white/15 px-2.5 py-2 shadow-inner ${
            collapsed ? 'flex-col gap-2' : 'justify-between gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              if (isStoreMode) {
                if (isStoreManager) {
                  handleSelectOutletRoute('outlet-dashboard');
                } else {
                  onBackToBilling();
                  handleSelect('profile');
                }
              } else if (isOutletMode) {
                handleSelectOutletRoute('outlet-staff-roles');
              } else {
                handleSelect('profile');
              }
            }}
            className={`flex items-center gap-2.5 text-left min-w-0 cursor-pointer ${
              collapsed ? 'justify-center' : 'flex-1'
            }`}
            title={
              isStoreMode
                ? `${sessionUserName ?? 'Riya Sharma'} — ${
                    isStoreManager ? 'Jevan Store Manager' : 'Owner'
                  }`
                : `${AUTH_ROLE_META[authRole].userName} — ${AUTH_ROLE_META[authRole].label}`
            }
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 backdrop-blur-sm text-xs font-bold text-white">
              {isStoreMode
                ? sessionInitials ?? (isStoreManager ? 'SM' : 'RS')
                : AUTH_ROLE_META[authRole].initials}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-white">
                  {isStoreMode
                    ? sessionUserName ??
                      (isStoreManager ? 'Store Manager' : 'Riya Sharma')
                    : authRole === 'outlet-manager' && currentOutletInfo
                    ? currentOutletInfo.manager
                    : AUTH_ROLE_META[authRole].userName}
                </p>
                <p className="truncate text-[11px] font-medium text-[#F5C58A]">
                  {isStoreMode
                    ? isStoreManager
                      ? 'Store Manager • Jevan Store'
                      : 'Owner • Jevan Store'
                    : isOutletMode
                    ? `${AUTH_ROLE_META[authRole].label} • ${currentOutletInfo?.name ?? ''}`
                    : AUTH_ROLE_META[authRole].label}
                </p>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/8 border border-white/15 text-white/80 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
            title="Logout"
            aria-label="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop & Tablet Fixed Collapsible Sidebar */}
      <aside
        className={`hidden md:block fixed inset-y-0 left-0 z-30 transition-all duration-200 shadow-xl ${
          collapsed
            ? 'w-[64px]'
            : isOutletMode || isStoreMode
            ? 'w-[248px]'
            : 'w-[220px]'
        }`}
      >
        {sidebarBody}
      </aside>

      {/* Mobile Slide-In Drawer with Scroll Lock */}
      <MobileDrawer open={mobileOpen} onClose={onCloseMobile}>
        {sidebarBody}
      </MobileDrawer>
    </>
  );
};
