import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChefHat,
  Clock,
  CreditCard,
  Download,
  FileCheck2,
  Globe,
  Layers,
  Printer,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  Utensils,
  X,
} from 'lucide-react';
import {
  ChartFilterKey,
  DateRangeKey,
  INITIAL_ONLINE_ORDERS,
  NotificationItem,
  OutletInfo,
  PurchaseOrderRecord,
} from '../data/dashboardData';
import {
  DuePaymentRecord,
  INITIAL_CANCELLED_AND_REFUNDS_ORDERS,
  INITIAL_DUE_PAYMENTS,
  INITIAL_KOT_TICKETS,
  INITIAL_NEW_KOT_TICKETS,
  INITIAL_OUTLET_ORDERS,
  INITIAL_OUTLET_REFUNDS,
  KotTicket,
  OutletNavRoute,
  OutletOrderRecord,
  OutletRefundRecord,
  SpecificOutletId,
} from '../data/outletOperationsData';
import { formatINR, formatIndianDecimal } from '../utils/format';
import { getDateRangeWindow } from '../utils/dateRange';
import { DateFilterDropdown, DateFilterValue } from '../components/DateFilterDropdown';
import {
  DashboardSectionKey,
  OutletDashboardSnapshot,
  RevenueTrendPeriod,
  fetchOutletDashboardSnapshot,
} from '../services/outletDashboardService';
import { OutletKpiRow } from '../components/outlet-dashboard/OutletKpiRow';
import { OutletLiveOrderRow } from '../components/outlet-dashboard/OutletLiveOrderRow';
import { OutletFloorAndInventoryRow } from '../components/outlet-dashboard/OutletFloorAndInventoryRow';
import { OutletSalesAnalyticsRow } from '../components/outlet-dashboard/OutletSalesAnalyticsRow';
import { OutletTopSellingRow } from '../components/outlet-dashboard/OutletTopSellingRow';
import { OutletStaffOverviewRow } from '../components/outlet-dashboard/OutletStaffOverviewRow';
import { OutletAlertsAndActivityRow } from '../components/outlet-dashboard/OutletAlertsAndActivityRow';
import { ManagerOperationalDashboard } from '../components/outlet-dashboard/ManagerOperationalDashboard';
import {
  OutletDashboardErrorState,
  OutletDashboardSkeleton,
} from '../components/outlet-dashboard/OutletDashboardStates';

interface OutletDashboardOverviewProps {
  outlet: OutletInfo;
  outlets: OutletInfo[];
  dateRange: DateRangeKey;
  onDateRangeChange: (range: DateRangeKey) => void;
  customStartDate: string;
  customEndDate: string;
  onCustomStartChange: (date: string) => void;
  onCustomEndChange: (date: string) => void;
  chartFilter: ChartFilterKey;
  onChartFilterChange: (filter: ChartFilterKey) => void;
  onOpenVerificationModal: () => void;
  onNavigateOutlet: (route: OutletNavRoute) => void;
  onExportSuccess: (filename: string) => void;
  notifications?: NotificationItem[];
  onMarkAllRead?: () => void;
  onMarkOneRead?: (id: string) => void;
  onActionToast?: (msg: string) => void;
  isManagerMode?: boolean;
  isStoreMode?: boolean;
  purchaseOrders?: PurchaseOrderRecord[];
}

function getDefaultTrendPeriod(range: DateRangeKey): RevenueTrendPeriod {
  if (range === 'thisWeek' || range === 'last7') return 'weekly';
  if (range === 'thisMonth' || range === 'last30' || range === 'lastMonth') {
    return 'monthly';
  }
  return 'daily';
}

export const OutletDashboardOverview: React.FC<OutletDashboardOverviewProps> = ({
  outlet,
  dateRange,
  onDateRangeChange,
  customStartDate,
  customEndDate,
  onCustomStartChange,
  onCustomEndChange,
  onChartFilterChange,
  onNavigateOutlet,
  notifications = [],
  onMarkAllRead,
  onMarkOneRead,
  onActionToast,
  isManagerMode = false,
  isStoreMode = false,
  purchaseOrders,
}) => {
  const defaultFilter: DateFilterValue = {
    range: dateRange,
    customStartDate,
    customEndDate,
  };

  const [overallFilter, setOverallFilter] = useState<DateFilterValue>(defaultFilter);
  const [sectionFilters, setSectionFilters] = useState<
    Record<DashboardSectionKey, DateFilterValue>
  >(() => ({
    kpis: defaultFilter,
    liveOrders: defaultFilter,
    tableOccupancy: defaultFilter,
    inventoryAlerts: defaultFilter,
    revenueAnalytics: defaultFilter,
    channelBreakdown: defaultFilter,
    topSelling: defaultFilter,
    staffOverview: defaultFilter,
    alerts: defaultFilter,
    activities: defaultFilter,
  }));

  const [trendPeriod, setTrendPeriod] = useState<RevenueTrendPeriod>(() =>
    getDefaultTrendPeriod(dateRange)
  );
  const [snapshot, setSnapshot] = useState<OutletDashboardSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const applyOverallFilter = (next: DateFilterValue) => {
    setOverallFilter(next);
    setSectionFilters({
      kpis: next,
      liveOrders: next,
      tableOccupancy: next,
      inventoryAlerts: next,
      revenueAnalytics: next,
      channelBreakdown: next,
      topSelling: next,
      staffOverview: next,
      alerts: next,
      activities: next,
    });
    setTrendPeriod(getDefaultTrendPeriod(next.range));
    onDateRangeChange(next.range);
    onCustomStartChange(next.customStartDate);
    onCustomEndChange(next.customEndDate);
    if (next.range === 'today' || next.range === 'yesterday') {
      onChartFilterChange('today');
    } else if (next.range === 'last7' || next.range === 'thisWeek') {
      onChartFilterChange('7days');
    } else if (
      next.range === 'last30' ||
      next.range === 'thisMonth' ||
      next.range === 'lastMonth'
    ) {
      onChartFilterChange('30days');
    } else {
      onChartFilterChange('custom');
    }
  };

  const updateSectionFilter = (
    key: DashboardSectionKey,
    next: DateFilterValue
  ) => {
    setSectionFilters((prev) => ({ ...prev, [key]: next }));
    if (key === 'revenueAnalytics') {
      setTrendPeriod(getDefaultTrendPeriod(next.range));
    }
  };

  const loadSnapshot = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else if (!snapshot) {
        setIsLoading(true);
      }
      setError(null);

      try {
        if (mode === 'refresh') {
          await new Promise((resolve) => window.setTimeout(resolve, 250));
        }
        const effectiveRange: DateRangeKey = isManagerMode
          ? 'today'
          : sectionFilters.kpis.range;
        const managerFilters = isManagerMode
          ? {
              ...sectionFilters,
              kpis: { ...sectionFilters.kpis, range: 'today' as DateRangeKey },
              liveOrders: {
                ...sectionFilters.liveOrders,
                range: 'today' as DateRangeKey,
              },
            }
          : sectionFilters;
        const data = await fetchOutletDashboardSnapshot({
          outlet,
          dateRange: effectiveRange,
          customStartDate: sectionFilters.kpis.customStartDate,
          customEndDate: sectionFilters.kpis.customEndDate,
          trendPeriod,
          sectionFilters: managerFilters,
          purchaseOrdersOverride: purchaseOrders,
          notificationsOverride: notifications,
        });
        setSnapshot(data);
        if (mode === 'refresh' && onActionToast) {
          onActionToast(`Refreshed ${outlet.name} dashboard.`);
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unexpected error while loading outlet metrics.';
        setError(message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [
      outlet,
      sectionFilters,
      trendPeriod,
      isManagerMode,
      purchaseOrders,
      notifications,
      onActionToast,
    ]
  );

  useEffect(() => {
    void loadSnapshot('initial');
  }, [loadSnapshot]);

  // Real-time local operational telemetry refresh for active orders & table status
  useEffect(() => {
    if (!isManagerMode) return;
    const intervalId = window.setInterval(() => {
      void loadSnapshot('initial');
    }, 30000);
    const handleStorageSync = () => {
      void loadSnapshot('initial');
    };
    window.addEventListener('storage', handleStorageSync);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, [isManagerMode, loadSnapshot]);

  const kpiWindow = useMemo(
    () =>
      getDateRangeWindow(
        sectionFilters.kpis.range,
        sectionFilters.kpis.customStartDate,
        sectionFilters.kpis.customEndDate
      ),
    [sectionFilters.kpis]
  );

  const revenueWindow = useMemo(
    () =>
      getDateRangeWindow(
        sectionFilters.revenueAnalytics.range,
        sectionFilters.revenueAnalytics.customStartDate,
        sectionFilters.revenueAnalytics.customEndDate
      ),
    [sectionFilters.revenueAnalytics]
  );

  const topSellingWindow = useMemo(
    () =>
      getDateRangeWindow(
        sectionFilters.topSelling.range,
        sectionFilters.topSelling.customStartDate,
        sectionFilters.topSelling.customEndDate
      ),
    [sectionFilters.topSelling]
  );

  if (isLoading && !snapshot) {
    return <OutletDashboardSkeleton />;
  }

  if (error && !snapshot) {
    return (
      <OutletDashboardErrorState
        message={error}
        onRetry={() => void loadSnapshot('initial')}
      />
    );
  }

  if (!snapshot) return null;

  if (isManagerMode) {
    return (
      <>
        {error && (
          <div className="mb-4">
            <OutletDashboardErrorState
              message={error}
              onRetry={() => void loadSnapshot('refresh')}
            />
          </div>
        )}
        <ManagerOperationalDashboard
          snapshot={snapshot}
          isStoreMode={isStoreMode}
          isRefreshing={isRefreshing}
          liveOrderFilter={sectionFilters.liveOrders}
          onLiveOrderFilterChange={(next) =>
            updateSectionFilter('liveOrders', next)
          }
          onRefresh={() => void loadSnapshot('refresh')}
          onNavigateOutlet={onNavigateOutlet}
          notifications={notifications}
          onMarkAllRead={onMarkAllRead}
          onMarkOneRead={onMarkOneRead}
        />
      </>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <OutletDashboardErrorState
          message={error}
          onRetry={() => void loadSnapshot('refresh')}
        />
      )}

      {/* Overall Dashboard Filter + Top Custom Range Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-base sm:text-lg font-bold text-[#1F1210]">
            Overall Dashboard
          </h1>
          <span className="text-xs font-medium text-[#7F6F69]">
            • Updated {snapshot.lastUpdatedAt}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DateFilterDropdown
            value={overallFilter}
            onChange={applyOverallFilter}
            ariaLabel="Filter overall dashboard by date"
          />

          <button
            type="button"
            onClick={() => void loadSnapshot('refresh')}
            disabled={isRefreshing}
            className="jevan-btn-primary inline-flex h-8.5 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer disabled:opacity-70"
            aria-label="Refresh outlet dashboard"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            <span>{isRefreshing ? 'Refreshing' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* ROW 1: Six KPI Cards */}
      <OutletKpiRow
        kpis={snapshot.kpis}
        comparisonLabel={kpiWindow.comparisonLabel}
        filter={sectionFilters.kpis}
        onFilterChange={(next) => updateSectionFilter('kpis', next)}
        onNavigateOutlet={onNavigateOutlet}
      />

      {/* ROW 2: Live Order Overview */}
      <OutletLiveOrderRow
        liveOrders={snapshot.liveOrders}
        filter={sectionFilters.liveOrders}
        onFilterChange={(next) => updateSectionFilter('liveOrders', next)}
        onNavigateOutlet={onNavigateOutlet}
      />

      {/* ROW 3: Table Occupancy (Left) + Inventory Alerts (Right) */}
      <OutletFloorAndInventoryRow
        tableOccupancy={snapshot.tableOccupancy}
        inventoryAlerts={snapshot.inventoryAlerts}
        tableFilter={sectionFilters.tableOccupancy}
        onTableFilterChange={(next) =>
          updateSectionFilter('tableOccupancy', next)
        }
        inventoryFilter={sectionFilters.inventoryAlerts}
        onInventoryFilterChange={(next) =>
          updateSectionFilter('inventoryAlerts', next)
        }
        onNavigateOutlet={onNavigateOutlet}
      />

      {/* ROW 4: Revenue Analytics (Left) + Sales Channel Breakdown (Right) */}
      <OutletSalesAnalyticsRow
        revenueAnalytics={snapshot.revenueAnalytics}
        trendPeriod={trendPeriod}
        onTrendPeriodChange={setTrendPeriod}
        revenueFilter={sectionFilters.revenueAnalytics}
        onRevenueFilterChange={(next) =>
          updateSectionFilter('revenueAnalytics', next)
        }
        channelBreakdown={snapshot.channelBreakdown}
        channelFilter={sectionFilters.channelBreakdown}
        onChannelFilterChange={(next) =>
          updateSectionFilter('channelBreakdown', next)
        }
        comparisonLabel={revenueWindow.comparisonLabel}
        onNavigateOutlet={onNavigateOutlet}
      />

      {/* ROW 5: Top Selling Items */}
      <OutletTopSellingRow
        items={snapshot.topSellingItems}
        dateLabel={topSellingWindow.label}
        filter={sectionFilters.topSelling}
        onFilterChange={(next) => updateSectionFilter('topSelling', next)}
        onNavigateOutlet={onNavigateOutlet}
      />

      {/* ROW 6: Staff Overview */}
      <OutletStaffOverviewRow
        staffOverview={snapshot.staffOverview}
        filter={sectionFilters.staffOverview}
        onFilterChange={(next) => updateSectionFilter('staffOverview', next)}
        onNavigateOutlet={onNavigateOutlet}
      />

      {/* ROW 7: Alerts & Pending Tasks (Left) + Recent Activities (Right) */}
      <OutletAlertsAndActivityRow
        alerts={snapshot.operationalAlerts}
        activities={snapshot.recentActivities}
        alertsFilter={sectionFilters.alerts}
        onAlertsFilterChange={(next) => updateSectionFilter('alerts', next)}
        activitiesFilter={sectionFilters.activities}
        onActivitiesFilterChange={(next) =>
          updateSectionFilter('activities', next)
        }
        onNavigateOutlet={onNavigateOutlet}
      />
    </div>
  );
};

interface OutletScopedPageProps {
  outletId: SpecificOutletId;
  outletName: string;
  onActionToast: (msg: string) => void;
}

interface AllOrdersPageProps extends OutletScopedPageProps {
  initialStatusFilter?: 'All' | 'Completed' | 'Preparing' | 'Due' | 'Cancelled';
  heading?: string;
  onBack?: () => void;
}

type OrderChannelFilter = 'All' | 'Dine In' | 'Delivery' | 'Pick Up' | 'Online Order';
type BillVisualState = 'Saved Bill' | 'Printed Bill' | 'Cancelled Bill' | 'Paid';

function mapOrderBillState(ord: OutletOrderRecord): BillVisualState {
  if (ord.status === 'Cancelled') return 'Cancelled Bill';
  if (ord.status === 'Due') return 'Saved Bill';
  if (ord.status === 'Preparing') return 'Printed Bill';
  return ord.paymentMode === 'Online Paid' ? 'Paid' : 'Printed Bill';
}

function formatOrderTypeCell(ord: OutletOrderRecord): {
  primary: string;
  secondary: string;
} {
  if (ord.channel === 'Dine In') {
    const cleanTable = ord.tableOrRef.replace(/^.*?(T-\d+|A-\d+|G-\d+|D-\d+)/i, '$1');
    const floorMatch = ord.tableOrRef.replace(cleanTable, '').trim();
    return {
      primary: `Dine In (${cleanTable || ord.tableOrRef})`,
      secondary: floorMatch ? `(${floorMatch})` : '(Dining Floor)',
    };
  }
  if (ord.channel === 'Zomato' || ord.channel === 'Swiggy') {
    return {
      primary: `Online Order (${ord.channel})`,
      secondary: `(${ord.tableOrRef})`,
    };
  }
  return {
    primary: `${ord.channel} (${ord.tableOrRef})`,
    secondary: ord.paymentMode === 'Online Paid' ? '(Direct Online)' : '(Counter)',
  };
}

export const AllOrdersPage: React.FC<AllOrdersPageProps> = ({
  outletId,
  outletName,
  onActionToast,
  initialStatusFilter = 'All',
  heading,
  onBack,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [channelFilter, setChannelFilter] = useState<OrderChannelFilter>('All');
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter);
  const [billStateFilter, setBillStateFilter] = useState<'All' | BillVisualState>('All');
  const [showPastOrders, setShowPastOrders] = useState(true);
  const [orders, setOrders] = useState<OutletOrderRecord[]>(() => {
    const base: OutletOrderRecord[] = [
      ...INITIAL_OUTLET_ORDERS,
      ...INITIAL_CANCELLED_AND_REFUNDS_ORDERS,
    ];
    const seen = new Set(base.map((o) => o.tableOrRef));
    const onlineExtras: OutletOrderRecord[] = INITIAL_ONLINE_ORDERS.filter(
      (onl) => !seen.has(onl.orderNo)
    ).map((onl) => ({
      id: `onl-hist-${onl.id}`,
      billNo: onl.orderNo.slice(-6),
      outletId: onl.outletId as SpecificOutletId,
      createdAt: onl.createdAt,
      customerName: onl.customerName,
      customerPhone: onl.customerPhone,
      channel:
        onl.aggregator === 'Zomato'
          ? 'Zomato'
          : onl.aggregator === 'Swiggy'
          ? 'Swiggy'
          : onl.orderType === 'Pick Up'
          ? 'Pick Up'
          : 'Delivery',
      tableOrRef: onl.orderNo,
      itemsCount: onl.itemsSummary.split(',').length,
      itemsSummary: onl.itemsSummary,
      subtotal: Number((onl.total / 1.05).toFixed(2)),
      tax: Number((onl.total - onl.total / 1.05).toFixed(2)),
      discount: 0,
      total: onl.total,
      paymentMode: onl.paymentType === 'COD' ? 'Cash' : 'Online Paid',
      status:
        onl.status === 'Delivered'
          ? 'Completed'
          : onl.status === 'Cancelled'
          ? 'Cancelled'
          : 'Preparing',
    }));
    return [...base, ...onlineExtras];
  });
  const [selectedOrder, setSelectedOrder] = useState<OutletOrderRecord | null>(null);

  React.useEffect(() => {
    setStatusFilter(initialStatusFilter);
    setBillStateFilter('All');
  }, [initialStatusFilter]);

  const outletOrders = useMemo(
    () => orders.filter((o) => o.outletId === outletId),
    [orders, outletId]
  );

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return outletOrders.filter((ord) => {
      if (statusFilter !== 'All' && ord.status !== statusFilter) return false;
      if (billStateFilter !== 'All' && mapOrderBillState(ord) !== billStateFilter) {
        return false;
      }
      if (channelFilter === 'Dine In' && ord.channel !== 'Dine In') return false;
      if (channelFilter === 'Delivery' && ord.channel !== 'Delivery') return false;
      if (channelFilter === 'Pick Up' && ord.channel !== 'Pick Up') return false;
      if (
        channelFilter === 'Online Order' &&
        ord.channel !== 'Zomato' &&
        ord.channel !== 'Swiggy' &&
        ord.paymentMode !== 'Online Paid'
      ) {
        return false;
      }
      if (
        q &&
        !ord.billNo.toLowerCase().includes(q) &&
        !ord.customerName.toLowerCase().includes(q) &&
        !ord.customerPhone.toLowerCase().includes(q) &&
        !ord.itemsSummary.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [outletOrders, searchTerm, channelFilter, statusFilter, billStateFilter]);

  const handleCancelOrder = (ord: OutletOrderRecord) => {
    if (ord.status === 'Cancelled') return;
    setOrders((prev) =>
      prev.map((o) => (o.id === ord.id ? { ...o, status: 'Cancelled' } : o))
    );
    onActionToast(`Marked Order #${ord.billNo} as Cancelled Bill.`);
  };

  const handleExport = () => {
    const rows = [
      [
        'Order No',
        'Order Type',
        'Customer Phone',
        'Customer Name',
        'Payment Type',
        'Net Amount',
        'Tax',
        'Discount',
        'Grand Total',
        'Created',
        'Bill State',
      ],
      ...filteredOrders.map((o) => [
        o.billNo,
        o.channel,
        o.customerPhone || '-',
        o.customerName || '-',
        o.paymentMode,
        o.subtotal.toFixed(2),
        o.tax.toFixed(2),
        o.discount.toFixed(2),
        o.total.toFixed(2),
        o.createdAt,
        mapOrderBillState(o),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${outletId}-orders-${statusFilter.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onActionToast(`Exported ${filteredOrders.length} orders for ${outletName}.`);
  };

  const isCancelledPage = initialStatusFilter === 'Cancelled';

  const channelPills: {
    key: OrderChannelFilter;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: 'All', label: 'All', icon: Layers },
    { key: 'Dine In', label: 'Dine In', icon: Utensils },
    { key: 'Delivery', label: 'Delivery', icon: Truck },
    { key: 'Pick Up', label: 'Pick Up', icon: ShoppingBag },
    { key: 'Online Order', label: 'Online Order', icon: Globe },
  ];

  const rowToneClass = (state: BillVisualState) => {
    if (state === 'Printed Bill') {
      return 'bg-[#86EFAC]/55 hover:bg-[#86EFAC]/75';
    }
    if (state === 'Cancelled Bill') {
      return 'bg-[#FECACA]/65 hover:bg-[#FECACA]/85';
    }
    if (state === 'Paid') {
      return 'bg-[#FEF08A]/55 hover:bg-[#FEF08A]/75';
    }
    return 'bg-white hover:bg-[#FBF7F1]';
  };

  return (
    <div className="space-y-4">
      <div className="jevan-card overflow-hidden">
        {/* Top Tab & Action Bar (No Advance Order, No top Online Order tab) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-6">
            <span className="border-b-2 border-[#681D1C] pb-1.5 font-display text-sm font-bold text-[#1F1210]">
              {isCancelledPage ? 'Cancelled Orders' : 'Current Order'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowPastOrders((p) => !p);
                onActionToast(
                  showPastOrders
                    ? `Synced latest orders for ${outletName}.`
                    : `Loaded past orders for ${outletName}.`
                );
              }}
              className="jevan-btn-glass rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              {showPastOrders ? 'Get Past Orders' : 'Show All Orders'}
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
          </div>
        </div>

        {/* Channel Pills Row: All | Dine In | Delivery | Pick Up | Online Order */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            {channelPills.map((pill) => {
              const Icon = pill.icon;
              const active = channelFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setChannelFilter(pill.key)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                    active ? 'jevan-btn-primary' : 'jevan-btn-glass text-[#5A4B46]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {pill.label}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-semibold text-[#5A4B46]">
            {heading ?? 'Order History'} — {outletName} ({filteredOrders.length})
          </span>
        </div>

        {/* Search + Status Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 px-4 py-3 sm:px-5">
          <div className="relative flex-1 min-w-[220px] max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search order no, customer, phone..."
              className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-semibold">
            {(
              [
                { state: 'Saved Bill', dot: 'border border-[#9A8B84] bg-white' },
                { state: 'Printed Bill', dot: 'bg-[#15965B]' },
                { state: 'Cancelled Bill', dot: 'bg-[#DC4545]' },
                { state: 'Paid', dot: 'bg-[#F59E0B]' },
              ] as const
            ).map((item) => {
              const active = billStateFilter === item.state;
              return (
                <button
                  key={item.state}
                  type="button"
                  onClick={() =>
                    setBillStateFilter((prev) =>
                      prev === item.state ? 'All' : item.state
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#F7EAE0] text-[#681D1C] ring-1 ring-[#681D1C]/25'
                      : 'text-[#5A4B46] hover:text-[#1F1210]'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${item.dot}`} />
                  {item.state}
                </button>
              );
            })}
          </div>
        </div>

        {/* Orders Table matching Screenshot 3 */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[10.5px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-3.5 py-3">Order No.</th>
                <th className="px-3.5 py-3">Order Type</th>
                <th className="px-3.5 py-3">Customer Phone</th>
                <th className="px-3.5 py-3">Customer Name</th>
                <th className="px-3.5 py-3">Payment Type</th>
                <th className="px-3.5 py-3 text-right">Net Amount (₹)</th>
                <th className="px-3.5 py-3 text-right">Tax (₹)</th>
                <th className="px-3.5 py-3 text-right">Discount (₹)</th>
                <th className="px-3.5 py-3 text-right">Grand Total (₹)</th>
                <th className="px-3.5 py-3">Created</th>
                <th className="px-3.5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/12">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-[#7F6F69]">
                    No orders match your current filters for {outletName}.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => {
                  const billState = mapOrderBillState(ord);
                  const typeCell = formatOrderTypeCell(ord);
                  return (
                    <tr
                      key={ord.id}
                      className={`transition-colors ${rowToneClass(billState)}`}
                    >
                      <td className="px-3.5 py-2.5 font-bold text-[#1F1210] tabular-nums">
                        {ord.billNo}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <p className="font-semibold text-[#1F1210]">
                          {typeCell.primary}
                        </p>
                        <p className="text-[10.5px] text-[#5A4B46]">
                          {typeCell.secondary}
                        </p>
                      </td>
                      <td className="px-3.5 py-2.5 text-[#1F1210] tabular-nums">
                        {ord.customerPhone || '—'}
                      </td>
                      <td className="px-3.5 py-2.5 font-medium text-[#1F1210]">
                        {ord.customerName || '—'}
                      </td>
                      <td className="px-3.5 py-2.5 font-medium text-[#1F1210]">
                        {ord.paymentMode}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-semibold tabular-nums text-[#1F1210]">
                        {formatIndianDecimal(ord.subtotal)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums text-[#1F1210]">
                        {formatIndianDecimal(ord.tax)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums text-[#1F1210]">
                        ({formatIndianDecimal(ord.discount)})
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-bold tabular-nums text-[#1F1210]">
                        {formatIndianDecimal(ord.total)}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#1F1210] tabular-nums whitespace-nowrap">
                        {ord.createdAt}
                      </td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap font-semibold">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          className="text-[#1F1210] hover:text-[#681D1C] cursor-pointer"
                        >
                          View
                        </button>
                        <span className="mx-1.5 text-[#5A4B46]">|</span>
                        <button
                          type="button"
                          onClick={() =>
                            onActionToast(
                              `Sent Bill #${ord.billNo} to thermal printer.`
                            )
                          }
                          className="text-[#1F1210] hover:text-[#681D1C] cursor-pointer"
                        >
                          Reprint
                        </button>
                        <span className="mx-1.5 text-[#5A4B46]">|</span>
                        {ord.status === 'Cancelled' ? (
                          <button
                            type="button"
                            onClick={() =>
                              onActionToast(
                                `Refund initiated for cancelled Bill #${ord.billNo}.`
                              )
                            }
                            className="text-[#681D1C] hover:underline cursor-pointer"
                          >
                            Refund
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(ord)}
                            className="text-[#B91C1C] hover:underline cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-[#681D1C]">
                  {outletName} • {selectedOrder.channel}
                </p>
                <h2 className="font-display text-lg font-bold text-[#1F1210]">
                  Bill #{selectedOrder.billNo}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="jevan-btn-glass rounded-lg p-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="jevan-glass-subtle rounded-xl p-3.5 space-y-1.5 text-xs">
              <p>
                <span className="text-[#5A4B46]">Customer:</span>{' '}
                <strong>{selectedOrder.customerName}</strong> (
                {selectedOrder.customerPhone})
              </p>
              <p>
                <span className="text-[#5A4B46]">Items:</span>{' '}
                {selectedOrder.itemsSummary}
              </p>
              <p>
                <span className="text-[#5A4B46]">Payment:</span>{' '}
                {selectedOrder.paymentMode} •{' '}
                <strong>{mapOrderBillState(selectedOrder)}</strong>
              </p>
            </div>
            <div className="space-y-1 text-xs border-t border-[#681D1C]/12 pt-3">
              <div className="flex justify-between text-[#5A4B46]">
                <span>Net Amount</span>
                <span className="tabular-nums">
                  ₹{formatIndianDecimal(selectedOrder.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#5A4B46]">
                <span>Tax (GST)</span>
                <span className="tabular-nums">
                  ₹{formatIndianDecimal(selectedOrder.tax)}
                </span>
              </div>
              <div className="flex justify-between text-[#15965B]">
                <span>Discount</span>
                <span className="tabular-nums">
                  (₹{formatIndianDecimal(selectedOrder.discount)})
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#1F1210] pt-1 border-t border-[#681D1C]/10">
                <span>Grand Total</span>
                <span className="tabular-nums">
                  ₹{formatIndianDecimal(selectedOrder.total)}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onActionToast(
                    `Sent Bill #${selectedOrder.billNo} to thermal printer.`
                  );
                  setSelectedOrder(null);
                }}
                className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Reprint Bill
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface KotBoardPageProps extends OutletScopedPageProps {
  initialStatusFilter?: 'All' | 'New' | 'Preparing' | 'Ready' | 'Served';
  heading?: string;
}

export const KotBoardPage: React.FC<KotBoardPageProps> = ({
  outletId,
  outletName,
  onActionToast,
  initialStatusFilter = 'All',
  heading,
}) => {
  const [tickets, setTickets] = useState<KotTicket[]>(() => [
    ...INITIAL_NEW_KOT_TICKETS,
    ...INITIAL_KOT_TICKETS,
  ]);
  const [stationFilter, setStationFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter);

  React.useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const outletTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (t.outletId !== outletId) return false;
      if (stationFilter !== 'All' && t.station !== stationFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      return true;
    });
  }, [tickets, outletId, stationFilter, statusFilter]);

  const updateKotStatus = (id: string, nextStatus: KotTicket['status']) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: nextStatus } : t))
    );
    const ticket = tickets.find((t) => t.id === id);
    if (ticket) {
      onActionToast(`${ticket.kotNo} marked as ${nextStatus}.`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <ChefHat className="h-5 w-5 text-[#681D1C]" />
            {heading ?? 'Kitchen Display (KDS)'} — {outletName}
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Live kitchen station tickets, prep timers &amp; pass-through status
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={stationFilter}
            onChange={(e) => setStationFilter(e.target.value)}
            className="rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs font-semibold text-[#1F1210]"
          >
            <option value="All">All Stations</option>
            <option value="Main Kitchen">Main Kitchen</option>
            <option value="Tandoor">Tandoor</option>
            <option value="Beverages & Bar">Beverages &amp; Bar</option>
            <option value="Desserts">Desserts</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs font-semibold text-[#1F1210]"
          >
            <option value="All">All Statuses</option>
            <option value="New">New Orders</option>
            <option value="Preparing">Preparing</option>
            <option value="Ready">Ready Orders</option>
            <option value="Served">Completed Orders</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {outletTickets.length === 0 ? (
          <div className="jevan-card col-span-full p-8 text-center text-sm text-[#7F6F69]">
            No KOT tickets match the selected filters for {outletName}.
          </div>
        ) : (
          outletTickets.map((kot) => (
            <div key={kot.id} className="jevan-card p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-extrabold text-[#681D1C]">
                        {kot.kotNo}
                      </span>
                      <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[10.5px] font-semibold text-[#681D1C]">
                        {kot.station}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-[#1F1210]">
                      {kot.tableOrChannel} • Bill #{kot.orderNo}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                      kot.status === 'New'
                        ? 'bg-[#FEE2E2] text-[#DC4545]'
                        : kot.status === 'Preparing'
                        ? 'bg-[#FEF3C7] text-[#B45309]'
                        : kot.status === 'Ready'
                        ? 'bg-[#E6F6EE] text-[#15965B]'
                        : 'bg-[#F3ECE2] text-[#5A4B46]'
                    }`}
                  >
                    {kot.status === 'Served' ? 'Completed' : kot.status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#7F6F69]">
                  <span>Captain: {kot.captain}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#D94B38]">
                    <Clock className="h-3 w-3" />
                    {kot.elapsedMinutes} mins
                  </span>
                </div>

                <ul className="space-y-1.5 border-t border-[#681D1C]/10 pt-2.5 text-xs">
                  {kot.items.map((item, idx) => (
                    <li key={idx} className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[#1F1210]">
                          {item.qty}x {item.name}
                        </span>
                        {item.note && (
                          <p className="text-[11px] italic text-[#B45309]">
                            Note: {item.note}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#681D1C]/10 pt-3">
                <button
                  type="button"
                  onClick={() => onActionToast(`Reprinted ${kot.kotNo} to ${kot.station}.`)}
                  className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Reprint
                </button>

                <div className="flex items-center gap-1.5">
                  {kot.status === 'New' && (
                    <button
                      type="button"
                      onClick={() => updateKotStatus(kot.id, 'Preparing')}
                      className="jevan-btn-primary rounded-lg px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                    >
                      Start Preparing
                    </button>
                  )}
                  {kot.status === 'Preparing' && (
                    <button
                      type="button"
                      onClick={() => updateKotStatus(kot.id, 'Ready')}
                      className="jevan-btn-primary rounded-lg px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                    >
                      Mark Ready
                    </button>
                  )}
                  {kot.status === 'Ready' && (
                    <button
                      type="button"
                      onClick={() => updateKotStatus(kot.id, 'Served')}
                      className="rounded-lg bg-[#15965B] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#117a4a] cursor-pointer"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const DuePaymentSettlementPage: React.FC<OutletScopedPageProps> = ({
  outletId,
  outletName,
  onActionToast,
}) => {
  const [records, setRecords] = useState<DuePaymentRecord[]>(INITIAL_DUE_PAYMENTS);
  const [search, setSearch] = useState('');
  const [settlingRecord, setSettlingRecord] = useState<DuePaymentRecord | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState<'UPI' | 'Cash' | 'Card' | 'Bank Transfer'>('UPI');

  const outletDues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (r.outletId !== outletId) return false;
      if (q && !r.partyName.toLowerCase().includes(q) && !r.billNo.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [records, outletId, search]);

  const totalPending = outletDues.reduce((s, r) => s + r.dueAmount, 0);
  const overdueAmount = outletDues
    .filter((r) => r.status === 'Overdue')
    .reduce((s, r) => s + r.dueAmount, 0);
  const settledCount = outletDues.filter((r) => r.status === 'Settled').length;

  const openSettleModal = (rec: DuePaymentRecord) => {
    setSettlingRecord(rec);
    setPayAmount(String(rec.dueAmount));
    setPayMode('UPI');
  };

  const handleConfirmSettle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlingRecord) return;
    const amt = Math.min(settlingRecord.dueAmount, Math.max(0, Number(payAmount) || 0));
    if (amt <= 0) return;

    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== settlingRecord.id) return r;
        const newPaid = r.paidAmount + amt;
        const newDue = Math.max(0, r.totalBill - newPaid);
        return {
          ...r,
          paidAmount: newPaid,
          dueAmount: newDue,
          status: newDue === 0 ? 'Settled' : 'Partially Paid',
        };
      })
    );
    onActionToast(
      `Recorded ${formatINR(amt)} via ${payMode} for Bill #${settlingRecord.billNo}.`
    );
    setSettlingRecord(null);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
          <FileCheck2 className="h-5 w-5 text-[#681D1C]" />
          Due Payment Settlement — {outletName}
        </h1>
        <p className="text-xs text-[#5A4B46]">
          Track credit bills, corporate tabs &amp; partial advances pending collection
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">Total Outstanding Due</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#681D1C] tabular-nums">
            {formatINR(totalPending)}
          </p>
        </div>
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">Overdue Amount</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#DC4545] tabular-nums">
            {formatINR(overdueAmount)}
          </p>
        </div>
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">Settled Bills</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#15965B] tabular-nums">
            {settledCount}
          </p>
        </div>
      </div>

      {/* Search + Table */}
      <div className="jevan-card p-4 space-y-3">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F6F69]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search party name or bill no..."
            className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-9 pr-3 py-2 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">Bill No</th>
                <th className="px-4 py-3">Party / Customer</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3 text-right">Bill Total</th>
                <th className="px-4 py-3 text-right">Due Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {outletDues.map((rec) => (
                <tr key={rec.id} className="hover:bg-[#FBF7F1]/80">
                  <td className="px-4 py-3 font-bold text-[#681D1C]">{rec.billNo}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#1F1210]">{rec.partyName}</p>
                    <p className="text-[11px] text-[#7F6F69]">{rec.phone}</p>
                  </td>
                  <td className="px-4 py-3 text-[#5A4B46]">{rec.type}</td>
                  <td className="px-4 py-3 text-[#5A4B46]">{rec.dueDate}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatINR(rec.totalBill)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#1F1210] tabular-nums">
                    {formatINR(rec.dueAmount)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        rec.status === 'Settled'
                          ? 'bg-[#E6F6EE] text-[#15965B]'
                          : rec.status === 'Overdue'
                          ? 'bg-[#FEE2E2] text-[#DC4545]'
                          : 'bg-[#FEF3C7] text-[#B45309]'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {rec.dueAmount > 0 ? (
                      <button
                        type="button"
                        onClick={() => openSettleModal(rec)}
                        className="jevan-btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Settle
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-[#15965B]">
                        Cleared
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Settle Payment Modal */}
      {settlingRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setSettlingRecord(null)}
        >
          <form
            onSubmit={handleConfirmSettle}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-[#681D1C]">
                  Bill #{settlingRecord.billNo}
                </p>
                <h2 className="font-display text-lg font-bold text-[#1F1210]">
                  Settle Due Payment
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSettlingRecord(null)}
                className="jevan-btn-glass rounded-lg p-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="jevan-glass-subtle rounded-xl p-3 text-xs space-y-1">
              <p className="font-semibold text-[#1F1210]">{settlingRecord.partyName}</p>
              <p className="text-[#5A4B46]">
                Outstanding Balance:{' '}
                <strong className="text-[#681D1C]">
                  {formatINR(settlingRecord.dueAmount)}
                </strong>
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#5A4B46] mb-1">
                  Amount Received (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  max={settlingRecord.dueAmount}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 text-sm font-semibold text-[#1F1210]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A4B46] mb-1">
                  Payment Mode
                </label>
                <select
                  value={payMode}
                  onChange={(e) =>
                    setPayMode(e.target.value as 'UPI' | 'Cash' | 'Card' | 'Bank Transfer')
                  }
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 text-sm font-semibold text-[#1F1210]"
                >
                  <option value="UPI">UPI / QR</option>
                  <option value="Cash">Cash Drawer</option>
                  <option value="Card">POS Card</option>
                  <option value="Bank Transfer">NEFT / IMPS Bank Transfer</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSettlingRecord(null)}
                className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Confirm Settlement
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};


export const OutletRefundsPage: React.FC<
  OutletScopedPageProps & { onBack?: () => void }
> = ({ outletId, outletName, onActionToast, onBack }) => {
  const [refunds, setRefunds] = useState<OutletRefundRecord[]>(INITIAL_OUTLET_REFUNDS);
  const [searchTerm, setSearchTerm] = useState('');
  const [channelFilter, setChannelFilter] = useState<OrderChannelFilter>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending Approval' | 'Processed'>('All');
  const [selectedRefund, setSelectedRefund] = useState<OutletRefundRecord | null>(null);

  const outletOrdersByBill = useMemo(() => {
    const map = new Map<string, OutletOrderRecord>();
    for (const o of [...INITIAL_OUTLET_ORDERS, ...INITIAL_CANCELLED_AND_REFUNDS_ORDERS]) {
      if (o.outletId === outletId) map.set(o.billNo, o);
    }
    return map;
  }, [outletId]);

  const outletRefunds = useMemo(
    () => refunds.filter((r) => r.outletId === outletId),
    [refunds, outletId]
  );

  const filteredRefunds = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return outletRefunds.filter((ref) => {
      if (statusFilter !== 'All' && ref.status !== statusFilter) return false;
      const linkedOrder = outletOrdersByBill.get(ref.billNo);
      const inferredChannel =
        ref.mode === 'Aggregator Credit'
          ? 'Online Order'
          : linkedOrder?.channel ?? 'Dine In';
      if (channelFilter !== 'All') {
        if (channelFilter === 'Online Order') {
          if (
            inferredChannel !== 'Online Order' &&
            inferredChannel !== 'Zomato' &&
            inferredChannel !== 'Swiggy'
          ) {
            return false;
          }
        } else if (inferredChannel !== channelFilter) {
          return false;
        }
      }
      if (
        q &&
        !ref.refundNo.toLowerCase().includes(q) &&
        !ref.billNo.toLowerCase().includes(q) &&
        !ref.customerName.toLowerCase().includes(q) &&
        !ref.reason.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [outletRefunds, statusFilter, channelFilter, searchTerm, outletOrdersByBill]);

  const approveRefund = (id: string) => {
    const rec = refunds.find((r) => r.id === id);
    setRefunds((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'Processed' } : r))
    );
    if (rec) {
      onActionToast(
        `Processed refund ${rec.refundNo} (${formatINR(rec.amount)}) for ${outletName}.`
      );
    }
  };

  const handleExportCsv = () => {
    const rows = [
      [
        'Refund No',
        'Order No',
        'Customer Name',
        'Refund Mode',
        'Reason',
        'Refund Amount',
        'Requested',
        'Status',
      ],
      ...filteredRefunds.map((r) => [
        r.refundNo,
        r.billNo,
        r.customerName,
        r.mode,
        r.reason,
        r.amount.toFixed(2),
        r.requestedAt,
        r.status,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${outletId}-refunds.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onActionToast(`Exported ${filteredRefunds.length} refund records.`);
  };

  const channelPills: {
    key: OrderChannelFilter;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: 'All', label: 'All', icon: Layers },
    { key: 'Dine In', label: 'Dine In', icon: Utensils },
    { key: 'Delivery', label: 'Delivery', icon: Truck },
    { key: 'Pick Up', label: 'Pick Up', icon: ShoppingBag },
    { key: 'Online Order', label: 'Online Order', icon: Globe },
  ];

  return (
    <div className="space-y-4">
      <div className="jevan-card overflow-hidden">
        {/* Top Bar matching Order History */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 px-4 py-3 sm:px-5">
          <span className="border-b-2 border-[#681D1C] pb-1.5 font-display text-sm font-bold text-[#1F1210]">
            Refunds &amp; Reversals
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
          </div>
        </div>

        {/* Channel Pills Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            {channelPills.map((pill) => {
              const Icon = pill.icon;
              const active = channelFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setChannelFilter(pill.key)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                    active ? 'jevan-btn-primary' : 'jevan-btn-glass text-[#5A4B46]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {pill.label}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-semibold text-[#5A4B46]">
            Refunds — {outletName} ({filteredRefunds.length})
          </span>
        </div>

        {/* Search + Status Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 px-4 py-3 sm:px-5">
          <div className="relative flex-1 min-w-[220px] max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search refund no, bill no, customer..."
              className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-semibold">
            {(
              [
                { key: 'Processed', dot: 'bg-[#15965B]' },
                { key: 'Pending Approval', dot: 'bg-[#F59E0B]' },
              ] as const
            ).map((s) => {
              const active = statusFilter === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() =>
                    setStatusFilter((prev) => (prev === s.key ? 'All' : s.key))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 cursor-pointer ${
                    active
                      ? 'bg-[#F7EAE0] text-[#681D1C] ring-1 ring-[#681D1C]/25'
                      : 'text-[#5A4B46] hover:text-[#1F1210]'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${s.dot}`} />
                  {s.key}
                </button>
              );
            })}
          </div>
        </div>

        {/* Structured Refunds Table matching Order History */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[10.5px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-3.5 py-3">Refund No.</th>
                <th className="px-3.5 py-3">Order No.</th>
                <th className="px-3.5 py-3">Order Type</th>
                <th className="px-3.5 py-3">Customer Phone</th>
                <th className="px-3.5 py-3">Customer Name</th>
                <th className="px-3.5 py-3">Refund Mode</th>
                <th className="px-3.5 py-3">Reason</th>
                <th className="px-3.5 py-3 text-right">Refund Amount (₹)</th>
                <th className="px-3.5 py-3">Requested</th>
                <th className="px-3.5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/12">
              {filteredRefunds.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-[#7F6F69]">
                    No refund records match your filters for {outletName}.
                  </td>
                </tr>
              ) : (
                filteredRefunds.map((ref) => {
                  const linked = outletOrdersByBill.get(ref.billNo);
                  const orderType =
                    ref.mode === 'Aggregator Credit'
                      ? 'Online Order'
                      : linked?.channel ?? 'Dine In';
                  return (
                    <tr
                      key={ref.id}
                      className={`transition-colors ${
                        ref.status === 'Processed'
                          ? 'bg-[#86EFAC]/55 hover:bg-[#86EFAC]/75'
                          : 'bg-[#FEF08A]/55 hover:bg-[#FEF08A]/75'
                      }`}
                    >
                      <td className="px-3.5 py-2.5 font-bold text-[#1F1210]">
                        {ref.refundNo}
                      </td>
                      <td className="px-3.5 py-2.5 font-bold text-[#681D1C]">
                        {ref.billNo}
                      </td>
                      <td className="px-3.5 py-2.5 font-semibold text-[#1F1210]">
                        {orderType}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#1F1210] tabular-nums">
                        {linked?.customerPhone ?? '—'}
                      </td>
                      <td className="px-3.5 py-2.5 font-medium text-[#1F1210]">
                        {ref.customerName}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#1F1210]">{ref.mode}</td>
                      <td className="px-3.5 py-2.5 max-w-[220px] truncate text-[#1F1210]">
                        {ref.reason}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-bold tabular-nums text-[#1F1210]">
                        {formatIndianDecimal(ref.amount)}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#1F1210] whitespace-nowrap">
                        {ref.requestedAt}
                      </td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap font-semibold">
                        <button
                          type="button"
                          onClick={() => setSelectedRefund(ref)}
                          className="text-[#1F1210] hover:text-[#681D1C] cursor-pointer"
                        >
                          View
                        </button>
                        <span className="mx-1.5 text-[#5A4B46]">|</span>
                        {ref.status === 'Pending Approval' ? (
                          <button
                            type="button"
                            onClick={() => approveRefund(ref.id)}
                            className="text-[#681D1C] hover:underline cursor-pointer"
                          >
                            Approve
                          </button>
                        ) : (
                          <span className="text-[#15965B]">Processed</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRefund && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setSelectedRefund(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-[#681D1C]">
                  Bill #{selectedRefund.billNo} • {selectedRefund.mode}
                </p>
                <h2 className="font-display text-lg font-bold text-[#1F1210]">
                  Refund {selectedRefund.refundNo}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRefund(null)}
                className="jevan-btn-glass rounded-lg p-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="jevan-glass-subtle rounded-xl p-3.5 text-xs space-y-1.5">
              <p>
                <span className="text-[#5A4B46]">Customer:</span>{' '}
                <strong>{selectedRefund.customerName}</strong>
              </p>
              <p>
                <span className="text-[#5A4B46]">Reason:</span>{' '}
                {selectedRefund.reason}
              </p>
              <p>
                <span className="text-[#5A4B46]">Requested:</span>{' '}
                {selectedRefund.requestedAt}
              </p>
              <p>
                <span className="text-[#5A4B46]">Amount:</span>{' '}
                <strong className="text-[#681D1C] tabular-nums">
                  ₹{formatIndianDecimal(selectedRefund.amount)}
                </strong>
              </p>
            </div>
            {selectedRefund.status === 'Pending Approval' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    approveRefund(selectedRefund.id);
                    setSelectedRefund(null);
                  }}
                  className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Approve Refund
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
