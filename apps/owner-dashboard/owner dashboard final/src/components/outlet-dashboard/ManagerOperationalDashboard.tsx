import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Boxes,
  Calendar,
  CalendarClock,
  CheckCheck,
  ChefHat,
  Clock,
  Flame,
  LayoutGrid,
  MapPin,
  PackageX,
  RefreshCw,
  ShoppingBag,
  Store,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import { NotificationItem } from '../../data/dashboardData';
import { OutletNavRoute } from '../../data/outletOperationsData';
import {
  OperationalAlertSeverity,
  OutletDashboardSnapshot,
} from '../../services/outletDashboardService';
import { DateFilterValue } from '../DateFilterDropdown';
import { OutletLiveOrderRow } from './OutletLiveOrderRow';
import { SectionEmptyState } from './OutletDashboardStates';

interface ManagerOperationalDashboardProps {
  snapshot: OutletDashboardSnapshot;
  isStoreMode: boolean;
  isRefreshing: boolean;
  liveOrderFilter: DateFilterValue;
  onLiveOrderFilterChange: (next: DateFilterValue) => void;
  onRefresh: () => void;
  onNavigateOutlet: (route: OutletNavRoute) => void;
  notifications: NotificationItem[];
  onMarkAllRead?: () => void;
  onMarkOneRead?: (id: string) => void;
}

const ALERT_BADGE: Record<OperationalAlertSeverity, string> = {
  Critical: 'bg-[#FEE2E2] text-[#DC4545]',
  High: 'bg-[#FEF3C7] text-[#B45309]',
  Warning: 'bg-[#F7EAE0] text-[#681D1C]',
};

const EMPTY_FILTER_NOOP = () => undefined;

export const ManagerOperationalDashboard: React.FC<
  ManagerOperationalDashboardProps
> = ({
  snapshot,
  isStoreMode,
  isRefreshing,
  liveOrderFilter,
  onNavigateOutlet,
  onRefresh,
  notifications,
  onMarkAllRead,
  onMarkOneRead,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen]);

  const currentDateLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date()),
    []
  );

  // Use live session notifications scoped strictly to assigned outlet and stripped of monetary info
  const scopedOperationalNotifications = useMemo(() => {
    const allowedIds = new Set(snapshot.managerNotifications.map((n) => n.id));
    if (notifications.length === 0) {
      return snapshot.managerNotifications;
    }
    return notifications
      .filter(
        (n) =>
          (n.outletId === snapshot.outlet.id ||
            n.outletId === 'all' ||
            allowedIds.has(n.id)) &&
          n.category !== 'payment'
      )
      .map((n) => ({
        ...n,
        description: n.description
          .replace(/\s*worth\s*₹[\d,]+(?:\.\d+)?/gi, '')
          .replace(/\s*\(?₹[\d,]+(?:\.\d+)?\)?/gi, '')
          .trim(),
      }));
  }, [notifications, snapshot.managerNotifications, snapshot.outlet.id]);

  const unreadNotifCount = scopedOperationalNotifications.filter(
    (n) => !n.read
  ).length;

  const {
    outlet,
    operationalStatus,
    liveOrders,
    tableOccupancy,
    inventoryAlerts,
    inventorySummary,
    staffOverview,
    managerOperationalAlerts,
  } = snapshot;

  const activeOrdersCount =
    liveOrders.newOrders + liveOrders.preparing + liveOrders.ready;

  const occupancyPct =
    tableOccupancy.totalTables > 0
      ? Math.round(
          (tableOccupancy.occupiedTables / tableOccupancy.totalTables) * 100
        )
      : 0;

  const dashboardTitle = isStoreMode
    ? 'Jevan Store Manager Dashboard'
    : 'Outlet Manager Dashboard';

  return (
    <div className="space-y-4">
      {/* 1. HEADER: Title, Assigned Outlet Name, Date, Operating Status, Notifications */}
      <section
        className="jevan-card relative z-10 p-4 sm:p-5"
        aria-label="Manager Dashboard Header"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#681D1C] text-white shadow-xs">
                <Store className="h-4 w-4" />
              </span>
              <h1 className="font-display text-base sm:text-lg font-bold text-[#1F1210]">
                {dashboardTitle}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  operationalStatus.isOpen
                    ? 'bg-[#E6F6EE] text-[#15965B]'
                    : 'bg-[#FEE2E2] text-[#DC4545]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    operationalStatus.isOpen ? 'bg-[#15965B]' : 'bg-[#DC4545]'
                  }`}
                />
                {operationalStatus.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5A4B46]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F1210]">
                <MapPin className="h-3.5 w-3.5 text-[#681D1C]" />
                {outlet.name}
                <span className="rounded-md bg-[#F7EAE0] px-1.5 py-0.5 text-[10.5px] font-bold text-[#681D1C]">
                  #{outlet.outletCode}
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#7F6F69]" />
                {currentDateLabel}
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#7F6F69]" />
                Hours: {operationalStatus.hoursText}
              </span>

              <span className="text-[11px] text-[#7F6F69]">
                Synced {snapshot.lastUpdatedAt}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Operational Notifications Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="jevan-btn-glass relative inline-flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-semibold text-[#1F1210] cursor-pointer"
                aria-label={`Outlet notifications (${unreadNotifCount} unread)`}
              >
                <Bell className="h-4 w-4 text-[#681D1C]" />
                <span>Notifications</span>
                {unreadNotifCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#D94B38] px-1.5 text-[10px] font-bold text-white">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="jevan-glass-popover absolute left-0 sm:left-auto sm:right-0 top-11 z-50 w-[300px] sm:w-[340px] max-w-[calc(100vw-3rem)] rounded-2xl p-3 shadow-xl">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#681D1C]/10">
                    <p className="text-xs font-bold text-[#1F1210]">
                      {outlet.name} Notifications
                    </p>
                    <div className="flex items-center gap-2">
                      {unreadNotifCount > 0 && onMarkAllRead && (
                        <button
                          type="button"
                          onClick={onMarkAllRead}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#681D1C] hover:underline cursor-pointer"
                        >
                          <CheckCheck className="h-3 w-3" />
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>

                  {scopedOperationalNotifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#7F6F69]">
                      No operational notifications for {outlet.name}.
                    </p>
                  ) : (
                    <div className="mt-2 max-h-[240px] space-y-1.5 overflow-y-auto jevan-scroll pr-1">
                      {scopedOperationalNotifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => onMarkOneRead?.(n.id)}
                          className={`w-full rounded-xl p-2.5 text-left transition-colors cursor-pointer ${
                            n.read
                              ? 'bg-[#FAF6F0]/70 hover:bg-[#F7EAE0]/50'
                              : 'bg-[#F7EAE0]/80 hover:bg-[#F7EAE0]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#1F1210] truncate">
                              {n.title}
                            </span>
                            {!n.read && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#D94B38]" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#5A4B46]">
                            {n.description}
                          </p>
                          <p className="mt-1 text-[10px] text-[#7F6F69]">
                            {n.time}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-2.5 pt-2 border-t border-[#681D1C]/10 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        onNavigateOutlet('outlet-notifications');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#681D1C] hover:underline cursor-pointer"
                    >
                      <span>View all notifications</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="jevan-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer disabled:opacity-70"
              aria-label="Refresh operational dashboard"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              />
              <span>{isRefreshing ? 'Refreshing' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. FOUR OVERVIEW CARDS (Strictly non-financial) */}
      <section
        aria-label="Operational Overview"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3"
      >
        {/* Card 1: Total Orders Today */}
        <button
          type="button"
          onClick={() => onNavigateOutlet('outlet-pos-order-history')}
          className="jevan-card jevan-card-hover group flex flex-col justify-between p-4 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="jevan-btn-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <span className="truncate text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                Total Orders Today
              </span>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#7F6F69] opacity-60 group-hover:opacity-100 group-hover:text-[#681D1C]" />
          </div>
          <div className="mt-3">
            <p className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums text-[#1F1210]">
              {snapshot.kpis.totalOrders.toLocaleString('en-IN')}
            </p>
            <p className="mt-1 text-[11px] text-[#7F6F69]">
              {liveOrders.completed} completed • {liveOrders.cancelled} cancelled
            </p>
          </div>
        </button>

        {/* Card 2: Active Orders */}
        <button
          type="button"
          onClick={() => onNavigateOutlet('outlet-kds-system')}
          className="jevan-card jevan-card-hover group flex flex-col justify-between p-4 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309]">
                <ChefHat className="h-4 w-4" />
              </span>
              <span className="truncate text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                Active Orders
              </span>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#7F6F69] opacity-60 group-hover:opacity-100 group-hover:text-[#681D1C]" />
          </div>
          <div className="mt-3">
            <p className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums text-[#1F1210]">
              {activeOrdersCount.toLocaleString('en-IN')}
            </p>
            <p className="mt-1 text-[11px] text-[#7F6F69]">
              {liveOrders.newOrders} new • {liveOrders.preparing} preparing •{' '}
              {liveOrders.ready} ready
            </p>
          </div>
        </button>

        {/* Card 3: Occupied Tables / Total Tables */}
        <button
          type="button"
          onClick={() => onNavigateOutlet('outlet-table-floor-plan')}
          className="jevan-card jevan-card-hover group flex flex-col justify-between p-4 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7EAE0] text-[#681D1C]">
                <LayoutGrid className="h-4 w-4" />
              </span>
              <span className="truncate text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                Occupied Tables / Total Tables
              </span>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#7F6F69] opacity-60 group-hover:opacity-100 group-hover:text-[#681D1C]" />
          </div>
          <div className="mt-3">
            <p className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums text-[#1F1210]">
              {tableOccupancy.occupiedTables} / {tableOccupancy.totalTables}
            </p>
            <p className="mt-1 text-[11px] text-[#7F6F69]">
              {tableOccupancy.availableTables} available
              {tableOccupancy.supportsReserved
                ? ` • ${tableOccupancy.reservedTables} reserved`
                : ''}
            </p>
          </div>
        </button>

        {/* Card 4: Staff Present / Total Staff */}
        <button
          type="button"
          onClick={() => onNavigateOutlet('outlet-staff-employees')}
          className="jevan-card jevan-card-hover group flex flex-col justify-between p-4 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E6F6EE] text-[#15965B]">
                <Users className="h-4 w-4" />
              </span>
              <span className="truncate text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                Staff Present / Total Staff
              </span>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#7F6F69] opacity-60 group-hover:opacity-100 group-hover:text-[#681D1C]" />
          </div>
          <div className="mt-3">
            <p className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums text-[#1F1210]">
              {staffOverview.onDutyCount} / {staffOverview.totalEmployees}
            </p>
            <p className="mt-1 text-[11px] text-[#7F6F69]">
              {staffOverview.absentTotalCount} absent
              {staffOverview.lateCount > 0
                ? ` • ${staffOverview.lateCount} late check-in`
                : ' • All scheduled shifts checked'}
            </p>
          </div>
        </button>
      </section>

      {/* 3. LIVE ORDER STATUS (New, Preparing, Ready, Completed, Cancelled, Delayed) */}
      <OutletLiveOrderRow
        liveOrders={liveOrders}
        filter={liveOrderFilter}
        onFilterChange={EMPTY_FILTER_NOOP}
        onNavigateOutlet={onNavigateOutlet}
        hideDateFilter
      />

      {/* 4. TABLE STATUS */}
      <section className="jevan-card p-4 sm:p-5" aria-label="Table Status">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
              <LayoutGrid className="h-4 w-4 text-[#681D1C]" />
              Table Status
            </h2>
            <p className="mt-0.5 text-xs text-[#7F6F69]">
              Live dining floor availability and table allocation for{' '}
              {outlet.name}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateOutlet('outlet-table-floor-plan')}
            className="jevan-btn-glass inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#681D1C] cursor-pointer"
          >
            <span>Open Floor Plan</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {tableOccupancy.totalTables === 0 ? (
          <div className="mt-4">
            <SectionEmptyState
              title="No dining tables configured"
              description="Add floor tables in Table Management to monitor live table status."
              actionLabel="Open Table Management"
              onAction={() => onNavigateOutlet('outlet-table-floor-plan')}
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3.5">
            <div className="jevan-glass-subtle rounded-2xl p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#5A4B46]">
                  Floor Utilization ({tableOccupancy.totalTables} Total Tables)
                </span>
                <span className="font-display font-bold tabular-nums text-[#681D1C]">
                  {occupancyPct}% Occupied ({tableOccupancy.occupiedTables}/
                  {tableOccupancy.totalTables})
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFE4D8]">
                <div
                  className="h-full rounded-full bg-[#681D1C] transition-all duration-300"
                  style={{ width: `${occupancyPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => onNavigateOutlet('outlet-table-status')}
                className="jevan-glass-subtle group flex items-center justify-between rounded-2xl p-3.5 text-left transition-all hover:border-[#681D1C]/30 hover:bg-white/90 cursor-pointer"
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                    Available Tables
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#15965B]">
                    {tableOccupancy.availableTables}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#7F6F69] group-hover:text-[#681D1C]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateOutlet('outlet-table-floor-plan')}
                className="jevan-glass-subtle group flex items-center justify-between rounded-2xl p-3.5 text-left transition-all hover:border-[#681D1C]/30 hover:bg-white/90 cursor-pointer"
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                    Occupied Tables
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#D94B38]">
                    {tableOccupancy.occupiedTables}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#7F6F69] group-hover:text-[#681D1C]" />
              </button>

              {tableOccupancy.supportsReserved && (
                <button
                  type="button"
                  onClick={() => onNavigateOutlet('outlet-table-reservations')}
                  className="jevan-glass-subtle group flex items-center justify-between rounded-2xl p-3.5 text-left transition-all hover:border-[#681D1C]/30 hover:bg-white/90 cursor-pointer"
                >
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                      Reserved Tables
                    </p>
                    <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#B45309]">
                      {tableOccupancy.reservedTables}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#7F6F69] group-hover:text-[#681D1C]" />
                </button>
              )}

              {tableOccupancy.supportsCleaning &&
                tableOccupancy.cleaningTables !== null && (
                  <button
                    type="button"
                    onClick={() => onNavigateOutlet('outlet-table-status')}
                    className="jevan-glass-subtle group flex items-center justify-between rounded-2xl p-3.5 text-left transition-all hover:border-[#681D1C]/30 hover:bg-white/90 cursor-pointer"
                  >
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                        Tables Requiring Cleaning
                      </p>
                      <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#681D1C]">
                        {tableOccupancy.cleaningTables}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#7F6F69] group-hover:text-[#681D1C]" />
                  </button>
                )}

              <div className="jevan-glass-subtle flex items-center justify-between rounded-2xl p-3.5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                    Avg Seating Duration
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#1F1210]">
                    {tableOccupancy.avgOccupancyMinutes !== null
                      ? `${tableOccupancy.avgOccupancyMinutes}m`
                      : '—'}
                  </p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7EAE0] text-[#681D1C]">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 5. INVENTORY ALERTS & STAFF OVERVIEW */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* LEFT: Inventory Alerts */}
        <div className="jevan-card flex flex-col justify-between p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
              <div>
                <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
                  <Boxes className="h-4 w-4 text-[#681D1C]" />
                  Inventory Alerts
                  {inventoryAlerts.length > 0 && (
                    <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[10.5px] font-bold text-[#DC4545]">
                      {inventoryAlerts.length}
                    </span>
                  )}
                </h2>
                <p className="mt-0.5 text-xs text-[#7F6F69]">
                  Stock thresholds &amp; replenishment alerts (quantities only)
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigateOutlet('outlet-inv-overview')}
                className="jevan-btn-glass inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#681D1C] cursor-pointer"
              >
                <span>Inventory Management</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 3 Inventory Summary Buckets */}
            <div className="mt-3.5 grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigateOutlet('outlet-inv-low-stock')}
                className="jevan-glass-subtle rounded-xl p-2.5 text-left transition-colors hover:bg-white/90 cursor-pointer"
              >
                <p className="text-[10.5px] font-semibold text-[#7F6F69]">
                  Low-Stock
                </p>
                <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-[#B45309]">
                  {inventorySummary.lowStockCount}
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigateOutlet('outlet-inv-low-stock')}
                className="jevan-glass-subtle rounded-xl p-2.5 text-left transition-colors hover:bg-white/90 cursor-pointer"
              >
                <p className="text-[10.5px] font-semibold text-[#7F6F69]">
                  Out-of-Stock
                </p>
                <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-[#DC4545]">
                  {inventorySummary.outOfStockCount}
                </p>
              </button>

              <div
                className="jevan-glass-subtle rounded-xl p-2.5 text-left"
                title={
                  inventorySummary.nearExpirySupported
                    ? 'Ingredients nearing batch expiry'
                    : 'Current SKU inventory tracks quantities & par levels without batch expiry dates'
                }
              >
                <p className="text-[10.5px] font-semibold text-[#7F6F69]">
                  Near-Expiry
                </p>
                <p className="mt-0.5 font-display text-sm font-bold text-[#5A4B46]">
                  {inventorySummary.nearExpirySupported &&
                  inventorySummary.nearExpiryCount !== null
                    ? inventorySummary.nearExpiryCount
                    : 'Not tracked'}
                </p>
              </div>
            </div>

            {inventoryAlerts.length === 0 ? (
              <div className="mt-4">
                <SectionEmptyState
                  title="All stock levels healthy"
                  description="No low-stock or out-of-stock ingredients detected."
                  actionLabel="Open Stock Overview"
                  onAction={() => onNavigateOutlet('outlet-inv-overview')}
                />
              </div>
            ) : (
              <div className="mt-3.5 space-y-2 max-h-[230px] overflow-y-auto jevan-scroll pr-1">
                {inventoryAlerts.map((item) => {
                  const isOos = item.stockState === 'out-of-stock';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigateOutlet('outlet-inv-low-stock')}
                      className="jevan-glass-subtle flex w-full flex-wrap items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-white/90 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#1F1210]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#5A4B46] tabular-nums">
                          Available:{' '}
                          <strong className="text-[#1F1210]">
                            {item.availableQty} {item.unit}
                          </strong>{' '}
                          • Min Par:{' '}
                          <strong>
                            {item.minStockLevel} {item.unit}
                          </strong>
                        </p>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                          isOos
                            ? 'bg-[#FEE2E2] text-[#DC4545]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {isOos ? (
                          <PackageX className="h-3 w-3" />
                        ) : (
                          <AlertTriangle className="h-3 w-3" />
                        )}
                        {isOos ? 'Out of Stock' : 'Low Stock'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Staff Overview */}
        <div className="jevan-card flex flex-col justify-between p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
              <div>
                <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#681D1C]" />
                  Staff Overview
                </h2>
                <p className="mt-0.5 text-xs text-[#7F6F69]">
                  Shift presence &amp; attendance for {outlet.name}
                  {staffOverview.lateCount > 0 && (
                    <span className="ml-1.5 font-semibold text-[#B45309]">
                      • {staffOverview.lateCount} late check-in
                    </span>
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigateOutlet('outlet-staff-attendance')}
                className="jevan-btn-glass inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#681D1C] cursor-pointer"
              >
                <span>Staff Attendance</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {staffOverview.totalEmployees === 0 ? (
              <div className="mt-4">
                <SectionEmptyState
                  title="No staff records found"
                  description="Add outlet employees to monitor shift attendance."
                  actionLabel="Manage Staff"
                  onAction={() => onNavigateOutlet('outlet-staff-employees')}
                />
              </div>
            ) : (
              <div className="mt-3.5 space-y-3.5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigateOutlet('outlet-staff-attendance')}
                    className="jevan-glass-subtle flex items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition-colors hover:bg-white/90 cursor-pointer"
                  >
                    <div>
                      <p className="text-[11px] font-semibold text-[#5A4B46]">
                        Present Staff
                      </p>
                      <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#15965B]">
                        {staffOverview.onDutyCount}
                      </p>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E6F6EE] text-[#15965B]">
                      <UserCheck className="h-4 w-4" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateOutlet('outlet-staff-attendance')}
                    className="jevan-glass-subtle flex items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition-colors hover:bg-white/90 cursor-pointer"
                  >
                    <div>
                      <p className="text-[11px] font-semibold text-[#5A4B46]">
                        Absent Staff
                      </p>
                      <p
                        className={`mt-1 font-display text-2xl font-extrabold tabular-nums ${
                          staffOverview.absentTotalCount > 0
                            ? 'text-[#DC4545]'
                            : 'text-[#1F1210]'
                        }`}
                      >
                        {staffOverview.absentTotalCount}
                      </p>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#DC4545]">
                      <UserMinus className="h-4 w-4" />
                    </span>
                  </button>

                  {staffOverview.onBreakCount !== null ? (
                    <button
                      type="button"
                      onClick={() => onNavigateOutlet('outlet-staff-shifts')}
                      className="jevan-glass-subtle flex items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition-colors hover:bg-white/90 cursor-pointer"
                    >
                      <div>
                        <p className="text-[11px] font-semibold text-[#5A4B46]">
                          Staff on Break
                        </p>
                        <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#B45309]">
                          {staffOverview.onBreakCount}
                        </p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                        <CalendarClock className="h-4 w-4" />
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigateOutlet('outlet-staff-employees')}
                      className="jevan-glass-subtle flex items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition-colors hover:bg-white/90 cursor-pointer"
                    >
                      <div>
                        <p className="text-[11px] font-semibold text-[#5A4B46]">
                          Total Staff
                        </p>
                        <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#1F1210]">
                          {staffOverview.totalEmployees}
                        </p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F7EAE0] text-[#681D1C]">
                        <Users className="h-4 w-4" />
                      </span>
                    </button>
                  )}
                </div>

                {staffOverview.activeStaffNames.length > 0 && (
                  <div className="jevan-glass-subtle rounded-2xl p-3">
                    <p className="text-[11px] font-semibold text-[#7F6F69] mb-2">
                      On Duty Right Now ({staffOverview.activeStaffNames.length})
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {staffOverview.activeStaffNames.map((name) => (
                        <span
                          key={name}
                          className="rounded-full bg-[#E6F6EE] px-2.5 py-0.5 font-semibold text-[#15965B]"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. PENDING TASKS & ALERTS (Strictly operational — no monetary alerts) */}
      <section
        className="jevan-card p-4 sm:p-5"
        aria-label="Pending Tasks and Operational Alerts"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#681D1C]" />
              Pending Tasks &amp; Alerts
              {managerOperationalAlerts.length > 0 && (
                <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[10.5px] font-bold text-[#DC4545]">
                  {managerOperationalAlerts.length}
                </span>
              )}
            </h2>
            <p className="mt-0.5 text-xs text-[#7F6F69]">
              Delayed orders, new KOTs awaiting acceptance, low-stock items &amp;
              pending stock requests
            </p>
          </div>
        </div>

        {managerOperationalAlerts.length === 0 ? (
          <div className="mt-4">
            <SectionEmptyState
              title="All operational tasks clear"
              description="No delayed orders, unaccepted KOTs, stock shortages, or pending stock requests."
            />
          </div>
        ) : (
          <div className="mt-3.5 grid grid-cols-1 md:grid-cols-2 gap-3">
            {managerOperationalAlerts.map((alert) => (
              <div
                key={alert.id}
                className="jevan-glass-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl p-3.5"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        ALERT_BADGE[alert.severity]
                      }`}
                    >
                      {alert.severity}
                    </span>
                    <p className="text-xs font-bold text-[#1F1210] truncate">
                      {alert.title}
                    </p>
                  </div>
                  <p className="text-[11.5px] text-[#5A4B46]">
                    {alert.description}
                  </p>
                  {alert.timestamp && (
                    <p className="text-[10.5px] text-[#7F6F69]">
                      Logged: {alert.timestamp}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateOutlet(alert.targetRoute)}
                  className="jevan-btn-primary inline-flex shrink-0 items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                >
                  <span>{alert.actionLabel}</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
