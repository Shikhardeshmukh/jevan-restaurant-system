import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  Clock,
  CornerDownLeft,
  FileSpreadsheet,
  Globe,
  KeyRound,
  LayoutGrid,
  MapPin,
  Menu,
  MonitorSmartphone,
  Search,
  Settings,
  ShieldCheck,
  Store,
  UtensilsCrossed,
  X,
  Lock,
} from 'lucide-react';
import { NotificationItem, OUTLETS, OutletId } from '../data/dashboardData';
import { JevanStoreRoute } from '../data/jevanStoreData';
import {
  AuthRole,
  OutletNavRoute,
} from '../data/outletOperationsData';
import { OutletPermissionMatrix } from '../data/managerPermissions';
import { getPermittedOutletSections } from './sidebar/outletSidebarConfig';
import { NotificationDropdown } from './NotificationDropdown';
import { NavRoute } from './Sidebar';

interface HeaderProps {
  selectedOutlet: OutletId;
  onSelectOutlet: (outletId: OutletId) => void;
  onOpenMobileSidebar: () => void;
  onNavigate: (route: NavRoute) => void;
  activeRoute: NavRoute;
  activeOutletRoute: OutletNavRoute;
  onNavigateOutlet: (route: OutletNavRoute) => void;
  authRole: AuthRole;
  onChangeAuthRole: (role: AuthRole) => void;
  activeStoreRoute: JevanStoreRoute;
  onNavigateStore: (route: JevanStoreRoute) => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onMarkOneRead: (id: string) => void;
  isStoreManager?: boolean;
  storePermissions?: OutletPermissionMatrix;
  outletPermissions?: OutletPermissionMatrix;
}

interface SearchDestination {
  id: string;
  label: string;
  category?: string;
  route?: NavRoute;
  outletRoute?: OutletNavRoute;
  storeRoute?: JevanStoreRoute;
  switchToOutlet?: OutletId;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string;
}

const OWNER_SEARCH_ITEMS: SearchDestination[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    route: 'dashboard',
    icon: LayoutGrid,
    keywords: 'home overview sales gross net kpi summary',
  },
  {
    id: 'jevan-store',
    label: 'Jevan Store (Manager Dashboard)',
    category: 'Inventory & Store',
    switchToOutlet: 'jevan-store',
    storeRoute: 'store-dashboard',
    icon: Store,
    keywords: 'jevan store manager dashboard closing tracker stock wastage',
  },
  {
    id: 'live-orders',
    label: 'Live Orders',
    category: 'Daily Operations',
    route: 'live-orders',
    icon: Clock,
    keywords: 'running orders running tables kot dine in pickup delivery',
  },
  {
    id: 'online-orders',
    label: 'Online Orders',
    category: 'Daily Operations',
    route: 'online-orders',
    icon: Globe,
    keywords: 'zomato swiggy jungle works aggregator rider otp activity',
  },
  {
    id: 'menu-store-actions',
    label: 'Menu & Store Actions',
    category: 'Daily Operations',
    route: 'menu-store-actions',
    icon: Store,
    keywords: 'thirdparty user list home website qr dinein pickup store',
  },
  {
    id: 'inventory-stock-summary',
    label: 'Stock Overview',
    category: 'Inventory',
    route: 'inventory-stock-summary',
    icon: Boxes,
    keywords: 'inventory stock summary overview raw material par level',
  },
  {
    id: 'menu',
    label: 'Menu Add & Catalog',
    category: 'Menu',
    route: 'menu-add',
    icon: UtensilsCrossed,
    keywords: 'items categories dishes pricing gst menu add',
  },
  {
    id: 'menu-images',
    label: 'Menu Image Upload',
    category: 'Menu',
    route: 'menu-images',
    icon: UtensilsCrossed,
    keywords: 'menu dish cover photo image upload',
  },
  {
    id: 'menu-template',
    label: 'Menu Template Studio',
    category: 'Menu',
    route: 'menu-template',
    icon: UtensilsCrossed,
    keywords: 'menu template card print qr cart',
  },
  {
    id: 'verification',
    label: 'Verification & Approvals',
    category: 'Approvals',
    route: 'verification',
    icon: Settings,
    keywords: 'verification approval stock expense order refund current past',
  },
  {
    id: 'reports-daily-sales',
    label: 'Daily Sales Report',
    category: 'Reports',
    route: 'reports-daily-sales',
    icon: BarChart3,
    keywords: 'daily sales report revenue bills',
  },
  {
    id: 'reports-gst',
    label: 'GST Reports',
    category: 'Reports',
    route: 'reports-gst',
    icon: FileSpreadsheet,
    keywords: 'gst gstr1 gstr3b tax',
  },
  {
    id: 'reports-profit-loss',
    label: 'Profit & Loss Report',
    category: 'Reports',
    route: 'reports-profit-loss',
    icon: BarChart3,
    keywords: 'profit loss pnl margin cogs',
  },
  {
    id: 'device-mapping',
    label: 'Device Mapping',
    category: 'Management',
    route: 'device-mapping',
    icon: MonitorSmartphone,
    keywords: 'pos terminal kds tablet staff device id map outlet code',
  },
  {
    id: 'permissions',
    label: 'Manager Permissions',
    category: 'Management',
    route: 'permissions',
    icon: ShieldCheck,
    keywords: 'permission manager access read write no access jevan store outlet',
  },
  {
    id: 'pos-permissions',
    label: 'POS Permissions',
    category: 'Management',
    route: 'pos-permissions',
    icon: KeyRound,
    keywords: 'pos billing permission orders kots cash flow menu inventory system setting access',
  },
];

function buildOutletSearchItems(
  role: AuthRole,
  matrix?: OutletPermissionMatrix,
  applyMatrix = false
): SearchDestination[] {
  const sections = getPermittedOutletSections(role);
  const results: SearchDestination[] = [];
  for (const sec of sections) {
    if (sec.route) {
      if (applyMatrix && matrix && matrix[sec.route] === 'none') continue;
      results.push({
        id: sec.id,
        label: sec.label,
        category: 'Outlet Navigation',
        outletRoute: sec.route,
        icon: sec.icon,
        keywords: sec.label.toLowerCase(),
      });
    } else if (sec.children) {
      for (const child of sec.children) {
        if (applyMatrix && matrix && matrix[child.route] === 'none') continue;
        results.push({
          id: child.route,
          label: child.label,
          category: sec.label,
          outletRoute: child.route,
          icon: child.icon,
          keywords: `${sec.label} ${child.label}`.toLowerCase(),
        });
      }
    }
  }
  return results;
}

export const Header: React.FC<HeaderProps> = ({
  selectedOutlet,
  onSelectOutlet,
  onOpenMobileSidebar,
  onNavigate,
  activeRoute,
  activeOutletRoute,
  onNavigateOutlet,
  authRole,
  onNavigateStore,
  notifications,
  onMarkAllRead,
  onMarkOneRead,
  isStoreManager = false,
  storePermissions,
  outletPermissions,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [outletOpen, setOutletOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  const notifRef = useRef<HTMLDivElement>(null);
  const outletMobileRef = useRef<HTMLDivElement>(null);
  const outletDesktopRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const isStoreMode = selectedOutlet === 'jevan-store';
  const isOutletMode = selectedOutlet !== 'all' && selectedOutlet !== 'jevan-store';
  const canSwitchOutlets = authRole === 'owner' && !isStoreManager;

  const outletSearchItems = useMemo(
    () =>
      buildOutletSearchItems(
        authRole,
        outletPermissions,
        authRole === 'outlet-manager'
      ),
    [authRole, outletPermissions]
  );

  const storeSearchItems = useMemo(
    () =>
      buildOutletSearchItems('owner', storePermissions, Boolean(storePermissions)),
    [storePermissions]
  );

  const activeSearchPool = isStoreMode
    ? storeSearchItems
    : isOutletMode
    ? outletSearchItems
    : OWNER_SEARCH_ITEMS;

  const filteredSearchItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeSearchPool.slice(0, 7);
    return activeSearchPool.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.category?.toLowerCase().includes(q) ?? false) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [searchQuery, activeSearchPool]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [searchQuery, searchOpen]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [searchOpen]);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 20);
    } else {
      setSearchQuery('');
    }
  }, [searchOpen]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      const insideMobileOutlet =
        outletMobileRef.current && outletMobileRef.current.contains(target);
      const insideDesktopOutlet =
        outletDesktopRef.current && outletDesktopRef.current.contains(target);
      if (!insideMobileOutlet && !insideDesktopOutlet) {
        setOutletOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSelectSearchItem = (item: SearchDestination) => {
    if (item.switchToOutlet) {
      onSelectOutlet(item.switchToOutlet);
    }
    if (item.storeRoute) {
      onNavigateStore(item.storeRoute);
    } else if (item.outletRoute) {
      onNavigateOutlet(item.outletRoute);
    } else if (item.route) {
      onNavigate(item.route);
    }
    setSearchOpen(false);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filteredSearchItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % filteredSearchItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx(
        (prev) => (prev - 1 + filteredSearchItems.length) % filteredSearchItems.length
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = filteredSearchItems[highlightedIdx];
      if (chosen) handleSelectSearchItem(chosen);
    }
  };

  const activeOutletLabel =
    selectedOutlet === 'all'
      ? 'All Outlets'
      : selectedOutlet === 'jevan-store'
      ? 'Jevan Store'
      : OUTLETS.find((o) => o.id === selectedOutlet)?.name ?? 'Indore Outlet';

  const renderOutletSelector = (
    align: 'left' | 'right',
    refObj: React.RefObject<HTMLDivElement | null>,
    wrapperClassName: string
  ) => (
    <div className={`relative min-w-0 ${wrapperClassName}`} ref={refObj}>
      <button
        type="button"
        onClick={() => {
          if (canSwitchOutlets) setOutletOpen((prev) => !prev);
        }}
        className={`jevan-btn-glass inline-flex h-10 sm:h-10.5 max-w-full items-center gap-1.5 sm:gap-2 rounded-xl px-2.5 sm:px-3.5 text-[12.5px] sm:text-[13px] font-semibold ${
          canSwitchOutlets ? 'cursor-pointer' : 'cursor-default opacity-90'
        }`}
        aria-expanded={canSwitchOutlets ? outletOpen : undefined}
        aria-label={
          canSwitchOutlets
            ? 'Select outlet'
            : `Assigned outlet: ${activeOutletLabel}`
        }
        title={
          canSwitchOutlets
            ? 'Switch outlet'
            : `Locked to assigned outlet (${activeOutletLabel})`
        }
      >
        {isStoreMode ? (
          <Store className="h-4 w-4 shrink-0 text-[#681D1C]" />
        ) : (
          <MapPin className="h-4 w-4 shrink-0 text-[#681D1C]" />
        )}
        <span className="max-w-[115px] sm:max-w-[165px] truncate">
          {activeOutletLabel}
        </span>
        {canSwitchOutlets ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-[#5A4B46]" />
        ) : (
          <Lock className="h-3.5 w-3.5 shrink-0 text-[#7F6F69]" />
        )}
      </button>

      {canSwitchOutlets && outletOpen && (
        <div
          className={`jevan-glass-popover absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl p-1.5 z-50`}
        >
          <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7F6F69]">
            Select Outlet
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectOutlet('all');
              setOutletOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
              selectedOutlet === 'all'
                ? 'bg-[#F7EAE0] font-semibold text-[#681D1C]'
                : 'text-[#1F1210] hover:bg-[#F8F3EB]'
            }`}
          >
            <span>All Outlets (4)</span>
            {selectedOutlet === 'all' && (
              <span className="h-2 w-2 rounded-full bg-[#681D1C]" />
            )}
          </button>
          {OUTLETS.map((outlet) => (
            <button
              key={outlet.id}
              type="button"
              onClick={() => {
                onSelectOutlet(outlet.id);
                setOutletOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                selectedOutlet === outlet.id
                  ? 'bg-[#F7EAE0] font-semibold text-[#681D1C]'
                  : 'text-[#1F1210] hover:bg-[#F8F3EB]'
              }`}
            >
              <span className="truncate">{outlet.name}</span>
              <span
                className={`h-2 w-2 rounded-full ${
                  outlet.verificationStatus === 'verified'
                    ? 'bg-[#15965B]'
                    : 'bg-[#F59E0B]'
                }`}
              />
            </button>
          ))}

          <div className="my-1 border-t border-[#681D1C]/12" />
          <button
            type="button"
            onClick={() => {
              onSelectOutlet('jevan-store');
              onNavigateStore('store-dashboard');
              setOutletOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
              selectedOutlet === 'jevan-store'
                ? 'bg-[#F7EAE0] font-semibold text-[#681D1C]'
                : 'text-[#1F1210] hover:bg-[#F8F3EB]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Store className="h-3.5 w-3.5 text-[#681D1C]" />
              <span>Jevan Store</span>
            </span>
            <span className="rounded-md bg-[#681D1C] px-1.5 py-0.5 text-[10px] font-bold text-white">
              Manager
            </span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between gap-2 sm:gap-3 border-b border-[#681D1C]/12 bg-white/84 backdrop-blur-md px-3 sm:px-6 shadow-[0_3px_14px_rgba(31,18,16,0.05)]">
        {/* Left Side: Mobile Menu Trigger + Mobile Outlet Selector + Desktop Search Bar */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="md:hidden jevan-btn-glass inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#1F1210] cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Mobile/Tablet Outlet Selector (unchanged position on mobile UI) */}
          {renderOutletSelector('left', outletMobileRef, 'lg:hidden')}

          {/* Desktop Global Search Bar Trigger (in the outlet selector position) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden lg:flex jevan-btn-glass h-10.5 flex-1 min-w-0 max-w-[420px] items-center justify-between gap-2.5 rounded-xl px-3.5 text-left cursor-pointer"
            aria-label="Search pages, settings, reports, services"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Search className="h-4 w-4 shrink-0 text-[#7F6F69]" />
              <span className="truncate text-[13px] font-normal text-[#7F6F69]">
                Search pages, settings, reports, services
              </span>
            </span>
            <kbd className="inline-flex shrink-0 items-center rounded-md border border-[#681D1C]/18 bg-[#F8F3EB] px-2 py-0.5 text-[10.5px] font-semibold text-[#5A4B46]">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right Side: Search Icon (Mobile/Tablet) + Outlet Selector (Desktop, left of Notification) + Notification Icon + Device Mapping Icon */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="lg:hidden jevan-btn-glass inline-flex h-10 w-10 sm:h-10.5 sm:w-10.5 items-center justify-center rounded-xl text-[#1F1210] cursor-pointer"
            aria-label="Search pages, settings, reports, services"
            title="Search (Ctrl+K)"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          {/* Desktop Outlet Selector (moved to the left side of Notification icon) */}
          {renderOutletSelector('right', outletDesktopRef, 'hidden lg:block')}

          {/* Notification Icon Only */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className={`relative inline-flex h-10 w-10 sm:h-10.5 sm:w-10.5 items-center justify-center rounded-xl cursor-pointer ${
                notifOpen ? 'jevan-btn-glass-active' : 'jevan-btn-glass'
              }`}
              aria-label={`Notifications (${unreadCount} unread)`}
              title="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#D94B38] px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <NotificationDropdown
              isOpen={notifOpen}
              notifications={notifications}
              onClose={() => setNotifOpen(false)}
              onMarkAllRead={onMarkAllRead}
              onMarkOneRead={onMarkOneRead}
            />
          </div>

          {/* Device Mapping / Outlet Settings Icon Only */}
          <button
            type="button"
            onClick={() => {
              if (isStoreMode || isOutletMode) {
                onNavigateOutlet(
                  activeOutletRoute === 'outlet-set-profile'
                    ? 'outlet-dashboard'
                    : 'outlet-set-profile'
                );
              } else {
                onNavigate(
                  activeRoute === 'device-mapping' ? 'dashboard' : 'device-mapping'
                );
              }
            }}
            className={`inline-flex h-10 w-10 sm:h-10.5 sm:w-10.5 items-center justify-center rounded-xl cursor-pointer ${
              ((isStoreMode || isOutletMode) &&
                activeOutletRoute === 'outlet-set-profile') ||
              (!isOutletMode && !isStoreMode && activeRoute === 'device-mapping')
                ? 'jevan-btn-glass-active'
                : 'jevan-btn-glass'
            }`}
            title={
              isStoreMode || isOutletMode
                ? 'Outlet Profile & Settings'
                : 'Device Mapping'
            }
            aria-label={
              isStoreMode || isOutletMode
                ? 'Outlet Profile & Settings'
                : 'Device Mapping'
            }
          >
            <MonitorSmartphone className="h-[18px] w-[18px]" />
          </button>
        </div>
      </header>

      {/* Command Search Palette Modal (Ctrl+K / Click Search Bar) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#1F1210]/40 px-4 pt-14 sm:pt-20 backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Quick search navigation"
        >
          <div
            className="jevan-glass-popover w-full max-w-2xl overflow-hidden rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 border-b border-[#681D1C]/12 px-4 py-3.5">
              <div className="flex flex-1 items-center gap-2.5 rounded-xl border-2 border-[#681D1C]/55 bg-white px-3.5 py-2 shadow-xs">
                <Search className="h-4 w-4 shrink-0 text-[#681D1C]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search pages, settings, reports, services"
                  className="w-full bg-transparent text-sm text-[#1F1210] placeholder:text-[#7F6F69] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="jevan-btn-glass inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#5A4B46] hover:text-[#1F1210] cursor-pointer"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Jump To List */}
            <div className="jevan-scroll max-h-[380px] overflow-y-auto px-3 py-3">
              <p className="px-3 pb-2 text-xs font-semibold text-[#7F6F69]">
                Jump to
              </p>

              {filteredSearchItems.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-[#7F6F69]">
                  No pages or services match &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredSearchItems.map((item, idx) => {
                    const Icon = item.icon;
                    const isHighlighted = idx === highlightedIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setHighlightedIdx(idx)}
                        onClick={() => handleSelectSearchItem(item)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          isHighlighted
                            ? 'bg-[#F7EAE0]/90 text-[#1F1210]'
                            : 'hover:bg-[#F8F3EB]/80 text-[#1F1210]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                              isHighlighted
                                ? 'border-[#681D1C]/25 bg-white text-[#681D1C]'
                                : 'border-[#681D1C]/12 bg-[#F8F3EB] text-[#5A4B46]'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#1F1210]">
                              {item.label}
                            </p>
                            {item.category && (
                              <p className="truncate text-xs text-[#7F6F69]">
                                {item.category}
                              </p>
                            )}
                          </div>
                        </div>

                        {isHighlighted && (
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#681D1C]/20 bg-white text-[#681D1C] shadow-xs">
                            <CornerDownLeft className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Shortcuts Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#681D1C]/10 bg-[#F8F3EB]/85 px-4 py-2.5 text-xs text-[#5A4B46]">
              <span>Search pages, settings, reports and services</span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#681D1C]/15 bg-white text-[#1F1210]">
                    <ArrowUp className="h-3 w-3" />
                  </kbd>
                  <kbd className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#681D1C]/15 bg-white text-[#1F1210]">
                    <ArrowDown className="h-3 w-3" />
                  </kbd>
                  <span className="ml-0.5">Navigate</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#681D1C]/15 bg-white px-1.5 text-[#1F1210]">
                    <CornerDownLeft className="h-3 w-3" />
                  </kbd>
                  <span>Open</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#681D1C]/15 bg-white px-1.5 text-[11px] font-semibold text-[#1F1210]">
                    esc
                  </kbd>
                  <span>Close</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
