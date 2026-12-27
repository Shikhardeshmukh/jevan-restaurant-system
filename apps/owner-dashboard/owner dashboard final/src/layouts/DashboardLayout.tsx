import React from 'react';
import { Sidebar, NavRoute } from '../components/Sidebar';
import { Header } from '../components/Header';
import { NotificationItem, OutletId } from '../data/dashboardData';
import { JevanStoreRoute } from '../data/jevanStoreData';
import { AuthRole, OutletNavRoute } from '../data/outletOperationsData';
import { OutletPermissionMatrix } from '../data/managerPermissions';

interface DashboardLayoutProps {
  children: React.ReactNode;
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  selectedOutlet: OutletId;
  onSelectOutlet: (outletId: OutletId) => void;
  activeOutletRoute: OutletNavRoute;
  onNavigateOutlet: (route: OutletNavRoute) => void;
  onBackToAllOutlets: () => void;
  authRole: AuthRole;
  onChangeAuthRole: (role: AuthRole) => void;
  activeStoreRoute: JevanStoreRoute;
  onNavigateStore: (route: JevanStoreRoute) => void;
  onBackToBilling: () => void;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  mobileMenuOpen: boolean;
  onSetMobileMenuOpen: (open: boolean) => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onMarkOneRead: (id: string) => void;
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

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  activeRoute,
  onNavigate,
  selectedOutlet,
  onSelectOutlet,
  activeOutletRoute,
  onNavigateOutlet,
  onBackToAllOutlets,
  authRole,
  onChangeAuthRole,
  activeStoreRoute,
  onNavigateStore,
  onBackToBilling,
  sidebarCollapsed,
  onToggleSidebar,
  mobileMenuOpen,
  onSetMobileMenuOpen,
  notifications,
  onMarkAllRead,
  onMarkOneRead,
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
  const isStoreMode = selectedOutlet === 'jevan-store';
  const isOutletMode = selectedOutlet !== 'all' && selectedOutlet !== 'jevan-store';
  const sidebarLeftPad = sidebarCollapsed
    ? 'md:pl-[64px]'
    : isOutletMode || isStoreMode
    ? 'md:pl-[248px]'
    : 'md:pl-[220px]';

  return (
    <div className="relative min-h-screen bg-[#FBF7F1] text-[#2B1B18]">
      {/* Subtle warm ambient light orbs behind glass surfaces */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-24 right-[-6%] h-[420px] w-[420px] rounded-full bg-[#D94B38]/[0.08] blur-[110px]" />
        <div className="absolute top-[38%] left-[18%] h-[380px] w-[380px] rounded-full bg-[#681D1C]/[0.06] blur-[120px]" />
        <div className="absolute -bottom-24 right-[15%] h-[360px] w-[360px] rounded-full bg-[#E6C39C]/[0.24] blur-[110px]" />
      </div>

      <Sidebar
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        selectedOutlet={selectedOutlet}
        activeOutletRoute={activeOutletRoute}
        onNavigateOutlet={onNavigateOutlet}
        onBackToAllOutlets={onBackToAllOutlets}
        authRole={authRole}
        isStoreMode={isStoreMode}
        activeStoreRoute={activeStoreRoute}
        onNavigateStore={onNavigateStore}
        onBackToBilling={onBackToBilling}
        collapsed={sidebarCollapsed}
        onToggleCollapse={onToggleSidebar}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => onSetMobileMenuOpen(false)}
        onLogout={onLogout}
        liveOrderCount={liveOrderCount}
        kdsActiveCount={kdsActiveCount}
        lowStockCount={lowStockCount}
        pendingExpenseCount={pendingExpenseCount}
        unreadNotificationCount={unreadNotificationCount}
        pendingVerificationCount={pendingVerificationCount}
        isStoreManager={isStoreManager}
        sessionUserName={sessionUserName}
        sessionInitials={sessionInitials}
        storePermissions={storePermissions}
        outletPermissions={outletPermissions}
      />

      {/* Centered Subtle Brand Emblem Watermark in Background */}
      <div
        className={`pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden pt-16 transition-all duration-200 ${sidebarLeftPad}`}
        aria-hidden="true"
      >
        <img
          src="/assets/jevan-emblem.png"
          alt=""
          className="w-[260px] sm:w-[340px] lg:w-[420px] max-w-[70vw] object-contain opacity-[0.07] mix-blend-multiply grayscale contrast-125 select-none"
        />
      </div>

      <div
        className={`relative z-10 flex min-h-screen flex-col transition-all duration-200 ${sidebarLeftPad}`}
      >
        <Header
          selectedOutlet={selectedOutlet}
          onSelectOutlet={onSelectOutlet}
          onOpenMobileSidebar={() => onSetMobileMenuOpen(true)}
          onNavigate={onNavigate}
          activeRoute={activeRoute}
          activeOutletRoute={activeOutletRoute}
          onNavigateOutlet={onNavigateOutlet}
          authRole={authRole}
          onChangeAuthRole={onChangeAuthRole}
          activeStoreRoute={activeStoreRoute}
          onNavigateStore={onNavigateStore}
          notifications={notifications}
          onMarkAllRead={onMarkAllRead}
          onMarkOneRead={onMarkOneRead}
          isStoreManager={isStoreManager}
          storePermissions={storePermissions}
          outletPermissions={outletPermissions}
        />

        <main className="flex-1 px-3.5 py-3.5 sm:px-5 lg:px-6 lg:py-4">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
};
