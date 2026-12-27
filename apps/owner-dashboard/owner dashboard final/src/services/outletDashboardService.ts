import {
  ChartFilterKey,
  DateRangeKey,
  INITIAL_CLOSING_TRACKER_ROWS,
  INITIAL_INVENTORY_ITEMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ONLINE_ORDERS,
  INITIAL_PENDING_PURCHASES_AFTER_SALE,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_STORE_CHANNELS,
  LIVE_ORDERS,
  NotificationItem,
  OutletInfo,
  PurchaseOrderRecord,
  RUNNING_TABLES,
  SalesTrendPoint,
  getCustomRangeDays,
  getLiveOrderMetrics,
  getSalesSnapshot,
  getSalesTrendData,
} from '../data/dashboardData';
import {
  INITIAL_AUDIT_TRAIL,
  INITIAL_CANCELLED_AND_REFUNDS_ORDERS,
  INITIAL_DUE_PAYMENTS,
  INITIAL_INVENTORY_MOVEMENTS,
  INITIAL_KOT_TICKETS,
  INITIAL_NEW_KOT_TICKETS,
  INITIAL_OUTLET_CONFIGS,
  INITIAL_OUTLET_CUSTOMERS,
  INITIAL_OUTLET_EXPENSES,
  INITIAL_OUTLET_GRNS,
  INITIAL_OUTLET_MENU_ITEMS,
  INITIAL_OUTLET_ORDERS,
  INITIAL_OUTLET_REFUNDS,
  INITIAL_OUTLET_STAFF,
  INITIAL_STAFF_ATTENDANCE,
  INITIAL_TABLE_RESERVATIONS,
  INITIAL_USER_LOGS,
  OUTLET_FLOOR_TABLES,
  OutletNavRoute,
  SpecificOutletId,
} from '../data/outletOperationsData';
import {
  DateRangeWindow,
  evaluateOutletOperationalStatus,
  getDateRangeWindow,
  isRecordInWindow,
  parseRecordDateKey,
} from '../utils/dateRange';

import type { DateFilterValue } from '../components/DateFilterDropdown';

export type RevenueMetricFilter = 'revenue' | 'orders' | 'aov';
export type RevenueTrendPeriod = 'daily' | 'weekly' | 'monthly';

export type DashboardSectionKey =
  | 'kpis'
  | 'liveOrders'
  | 'tableOccupancy'
  | 'inventoryAlerts'
  | 'revenueAnalytics'
  | 'channelBreakdown'
  | 'topSelling'
  | 'staffOverview'
  | 'alerts'
  | 'activities';

export interface OutletKpiSummary {
  totalRevenue: number;
  grossRevenue: number;
  revenueChangePct: number;
  totalOrders: number;
  eligibleOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  averageOrderValue: number;
  aovChangePct: number;
  totalExpenses: number;
  approvedExpenses: number;
  pendingExpensesCount: number;
  expenseVouchersCount: number;
  estimatedCogs: number;
  cogsRatioPct: number;
  estimatedNetProfit: number;
  profitStatus: 'Estimated' | 'Finalized';
  profitStatusReason: string;
  uniqueCustomers: number;
  repeatCustomers: number;
}

export interface LiveOrderStatusOverview {
  newOrders: number;
  preparing: number;
  ready: number;
  completed: number;
  cancelled: number;
  delayed: number;
  delayedSlaMinutes: number;
  realtimeMode: 'local-sync' | 'supabase-realtime';
}

export interface TableOccupancySummary {
  totalTables: number;
  availableTables: number;
  occupiedTables: number;
  reservedTables: number;
  supportsReserved: boolean;
  supportsCleaning: boolean;
  cleaningTables: number | null;
  avgOccupancyMinutes: number | null;
}

export type InventoryAlertSeverity =
  | 'Critical Stock'
  | 'Low Stock'
  | 'Reorder Required';

export type InventoryStockState = 'out-of-stock' | 'low-stock';

export interface InventoryAlertItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  availableQty: number;
  minStockLevel: number;
  unit: string;
  severity: InventoryAlertSeverity;
  stockState: InventoryStockState;
  pendingReorderQty?: number;
}

export interface InventoryOperationalSummary {
  lowStockCount: number;
  outOfStockCount: number;
  nearExpiryCount: number | null;
  nearExpirySupported: boolean;
}

export interface RevenueAnalyticsPoint {
  label: string;
  revenue: number;
  orders: number;
  aov: number;
}

export interface RevenueAnalyticsData {
  period: RevenueTrendPeriod;
  points: RevenueAnalyticsPoint[];
  previousPeriodChangePct: number;
  peakHourLabel: string;
  peakHourRevenue: number;
  peakHourOrders: number;
}

export interface SalesChannelBreakdownItem {
  key: 'dine-in' | 'takeaway' | 'delivery' | 'swiggy' | 'zomato';
  label: string;
  orders: number;
  revenue: number;
  percentage: number;
  color: string;
}

export interface TopSellingItemEntry {
  id: string;
  name: string;
  category: string;
  imageUrl?: string;
  hasImage: boolean;
  quantitySold: number;
  totalRevenue: number;
  contributionPct: number;
}

export interface StaffOverviewSummary {
  totalEmployees: number;
  onDutyCount: number;
  absentCount: number;
  absentTotalCount: number;
  pendingAttendanceCount: number;
  lateCount: number;
  onBreakCount: number | null;
  activeStaffNames: string[];
}

export type OperationalAlertSeverity = 'Critical' | 'High' | 'Warning';

export interface OperationalAlertItem {
  id: string;
  kind:
    | 'delayed-order'
    | 'new-order-pending'
    | 'critical-inventory'
    | 'low-stock'
    | 'pending-purchase'
    | 'cash-reconciliation'
    | 'unclosed-shift'
    | 'pending-expense';
  title: string;
  description: string;
  severity: OperationalAlertSeverity;
  timestamp: string | null;
  actionLabel: string;
  targetRoute: OutletNavRoute;
}

export type ActivityCategory =
  | 'Order'
  | 'Inventory'
  | 'Purchase'
  | 'Expense'
  | 'Staff'
  | 'Cash Closing'
  | 'Audit';

export interface RecentActivityItem {
  id: string;
  description: string;
  actorName: string;
  timestamp: string;
  sortKey: string;
  category: ActivityCategory;
}

export interface SupabaseDependencyGap {
  availableInWorkspace: boolean;
  missingDependencies: string[];
  expectedTables: string[];
}

export interface OutletDashboardSnapshot {
  outlet: OutletInfo;
  operationalStatus: {
    isOpen: boolean;
    label: 'Open' | 'Closed';
    hoursText: string;
    onlineChannelsActive: number;
    onlineChannelsTotal: number;
  };
  dateWindow: DateRangeWindow;
  lastUpdatedAt: string;
  kpis: OutletKpiSummary;
  liveOrders: LiveOrderStatusOverview;
  tableOccupancy: TableOccupancySummary;
  inventoryAlerts: InventoryAlertItem[];
  inventorySummary: InventoryOperationalSummary;
  revenueAnalytics: RevenueAnalyticsData;
  channelBreakdown: SalesChannelBreakdownItem[];
  topSellingItems: TopSellingItemEntry[];
  staffOverview: StaffOverviewSummary;
  operationalAlerts: OperationalAlertItem[];
  managerOperationalAlerts: OperationalAlertItem[];
  recentActivities: RecentActivityItem[];
  outletNotifications: NotificationItem[];
  managerNotifications: NotificationItem[];
  dataSource: SupabaseDependencyGap;
}

export interface FetchOutletDashboardParams {
  outlet: OutletInfo;
  dateRange: DateRangeKey;
  customStartDate: string;
  customEndDate: string;
  trendPeriod: RevenueTrendPeriod;
  sectionFilters?: Partial<Record<DashboardSectionKey, DateFilterValue>>;
  purchaseOrdersOverride?: PurchaseOrderRecord[];
  notificationsOverride?: NotificationItem[];
  now?: Date;
}

export const SUPABASE_DEPENDENCY_STATUS: SupabaseDependencyGap = {
  availableInWorkspace: false,
  missingDependencies: [
    '@supabase/supabase-js package is not installed in package.json',
    'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables are not configured',
    'Supabase Auth session & RLS policies are not present (using client-side RBAC role simulation)',
    'Supabase Realtime subscriptions are inactive (using local dataset synchronization)',
  ],
  expectedTables: [
    'outlets',
    'orders',
    'order_items',
    'payments',
    'tables',
    'table_reservations',
    'inventory_items',
    'menu_items',
    'expenses',
    'employees',
    'attendance_records',
    'purchase_orders',
    'activity_logs',
  ],
};

const DELAYED_ORDER_SLA_MINUTES = 15;
const ESTIMATED_COGS_RATIO = 0.34; // Matches existing P&L benchmark in OutletExtendedModules.tsx

const CHANNEL_COLORS: Record<SalesChannelBreakdownItem['key'], string> = {
  'dine-in': '#681D1C',
  takeaway: '#A43833',
  delivery: '#D94B38',
  swiggy: '#FC8019',
  zomato: '#E23744',
};

function mapTrendPeriodToChartFilter(
  period: RevenueTrendPeriod,
  dateRange: DateRangeKey
): ChartFilterKey {
  if (dateRange === 'custom' && period === 'daily') {
    return 'custom';
  }
  if (period === 'daily') return 'today';
  if (period === 'weekly') return '7days';
  return '30days';
}

function buildRevenueAnalytics(
  outletId: SpecificOutletId,
  period: RevenueTrendPeriod,
  dateRange: DateRangeKey,
  customStartDate: string,
  customEndDate: string,
  prevPeriodChangePct: number
): RevenueAnalyticsData {
  const chartFilter = mapTrendPeriodToChartFilter(period, dateRange);
  const rawPoints: SalesTrendPoint[] = getSalesTrendData(
    outletId,
    chartFilter,
    customStartDate,
    customEndDate
  );

  const points: RevenueAnalyticsPoint[] = rawPoints.map((pt) => ({
    label: pt.label,
    revenue: pt.sales,
    orders: pt.orders,
    aov: pt.orders > 0 ? Math.round(pt.sales / pt.orders) : 0,
  }));

  // Peak hours always derived from hourly intra-day distribution for the outlet
  const hourlyPoints = getSalesTrendData(outletId, 'today');
  const peak = hourlyPoints.reduce(
    (best, cur) => (cur.sales > best.sales ? cur : best),
    hourlyPoints[0] ?? { label: '9 PM', sales: 0, orders: 0 }
  );

  return {
    period,
    points,
    previousPeriodChangePct: prevPeriodChangePct,
    peakHourLabel: peak.label,
    peakHourRevenue: peak.sales,
    peakHourOrders: peak.orders,
  };
}

function buildChannelBreakdown(
  outletId: SpecificOutletId,
  dateRange: DateRangeKey,
  customDays: number
): SalesChannelBreakdownItem[] {
  const sales = getSalesSnapshot(outletId, dateRange, customDays);
  const live = getLiveOrderMetrics(outletId, dateRange, customDays);

  // Use mutually exclusive channel buckets so Direct Delivery, Swiggy, and Zomato never double count:
  // onlineSell = swiggy + zomato + directOnline
  // offlineSell = dineIn + pickUp
  // total netSell = dineIn + pickUp + directOnline + swiggy + zomato
  const onlineTotal = Math.max(1, sales.onlineSell);
  const swiggyOrders = Math.round(
    (sales.onlineBreakdown.swiggy / onlineTotal) * live.delivery
  );
  const zomatoOrders = Math.round(
    (sales.onlineBreakdown.zomato / onlineTotal) * live.delivery
  );
  const directDeliveryOrders = Math.max(
    0,
    live.delivery - swiggyOrders - zomatoOrders
  );

  const rawChannels: Omit<SalesChannelBreakdownItem, 'percentage'>[] = [
    {
      key: 'dine-in',
      label: 'Dine-in',
      orders: live.dineIn,
      revenue: sales.offlineBreakdown.dineIn,
      color: CHANNEL_COLORS['dine-in'],
    },
    {
      key: 'takeaway',
      label: 'Takeaway',
      orders: live.pickUp,
      revenue: sales.offlineBreakdown.pickUp,
      color: CHANNEL_COLORS.takeaway,
    },
    {
      key: 'delivery',
      label: 'Delivery',
      orders: directDeliveryOrders,
      revenue: sales.onlineBreakdown.directOnline,
      color: CHANNEL_COLORS.delivery,
    },
    {
      key: 'swiggy',
      label: 'Swiggy',
      orders: swiggyOrders,
      revenue: sales.onlineBreakdown.swiggy,
      color: CHANNEL_COLORS.swiggy,
    },
    {
      key: 'zomato',
      label: 'Zomato',
      orders: zomatoOrders,
      revenue: sales.onlineBreakdown.zomato,
      color: CHANNEL_COLORS.zomato,
    },
  ];

  const totalChannelRevenue = Math.max(
    1,
    rawChannels.reduce((sum, ch) => sum + ch.revenue, 0)
  );

  return rawChannels.map((ch) => ({
    ...ch,
    percentage: Number(((ch.revenue / totalChannelRevenue) * 100).toFixed(1)),
  }));
}

function parseItemSummaryEntries(summary: string): { name: string; qty: number }[] {
  return summary
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const prefixQty = part.match(/^(\d+)\s*x\s+(.+)$/i);
      if (prefixQty) {
        return { qty: Number(prefixQty[1]), name: prefixQty[2].trim() };
      }
      const suffixQty = part.match(/^(.+?)\s+x(\d+)$/i);
      if (suffixQty) {
        return { qty: Number(suffixQty[2]), name: suffixQty[1].trim() };
      }
      const leadingNum = part.match(/^(\d+)\s+(.+)$/);
      if (leadingNum) {
        return { qty: Number(leadingNum[1]), name: leadingNum[2].trim() };
      }
      return { qty: 1, name: part };
    });
}

function normalizeDishName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildTopSellingItems(
  outletId: SpecificOutletId,
  dateWindow: DateRangeWindow
): TopSellingItemEntry[] {
  const outletMenu = INITIAL_OUTLET_MENU_ITEMS.filter((m) => m.outletId === outletId);

  const findMenuMatch = (rawName: string) => {
    const norm = normalizeDishName(rawName);
    return (
      outletMenu.find((m) => normalizeDishName(m.name) === norm) ??
      outletMenu.find(
        (m) =>
          normalizeDishName(m.name).includes(norm) ||
          norm.includes(normalizeDishName(m.name))
      )
    );
  };

  const aggregated = new Map<
    string,
    {
      name: string;
      category: string;
      imageUrl?: string;
      hasImage: boolean;
      quantitySold: number;
      totalRevenue: number;
    }
  >();

  const seenOrderRefs = new Set<string>();

  const addDish = (rawName: string, qty: number, fallbackPrice = 220) => {
    const match = findMenuMatch(rawName);
    const canonicalName = match?.name ?? rawName.trim();
    const key = normalizeDishName(canonicalName);
    if (!key) return;
    const unitPrice = match?.price ?? fallbackPrice;
    const prev = aggregated.get(key);
    const nextQty = (prev?.quantitySold ?? 0) + qty;
    const nextRev = (prev?.totalRevenue ?? 0) + qty * unitPrice;

    aggregated.set(key, {
      name: canonicalName,
      category: match?.category ?? 'Kitchen Special',
      imageUrl: match?.imageUrl,
      hasImage: match?.hasImage ?? false,
      quantitySold: nextQty,
      totalRevenue: nextRev,
    });
  };

  // 1. Completed / Preparing outlet orders in the selected date window
  for (const ord of INITIAL_OUTLET_ORDERS) {
    if (ord.outletId !== outletId || ord.status === 'Cancelled') continue;
    if (!isRecordInWindow(ord.createdAt, dateWindow)) continue;
    seenOrderRefs.add(ord.billNo);
    seenOrderRefs.add(ord.tableOrRef);

    const parsed = parseItemSummaryEntries(ord.itemsSummary);
    const totalQty = Math.max(
      1,
      parsed.reduce((s, i) => s + i.qty, 0)
    );
    const avgItemPrice = Math.round(ord.subtotal / totalQty);
    for (const entry of parsed) {
      addDish(entry.name, entry.qty, avgItemPrice);
    }
  }

  // 2. Online aggregator orders in the selected date window (excluding cancelled)
  for (const onl of INITIAL_ONLINE_ORDERS) {
    if (onl.outletId !== outletId || onl.status === 'Cancelled') continue;
    if (!isRecordInWindow(onl.createdAt, dateWindow)) continue;
    seenOrderRefs.add(onl.orderNo);

    const parsed = parseItemSummaryEntries(onl.itemsSummary);
    const totalQty = Math.max(
      1,
      parsed.reduce((s, i) => s + i.qty, 0)
    );
    const avgItemPrice = Math.round(onl.total / totalQty);
    for (const entry of parsed) {
      addDish(entry.name, entry.qty, avgItemPrice);
    }
  }

  // 3. Today's active KOT tickets & running orders (when window includes Today)
  if (dateWindow.includesToday) {
    const allKots = [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS].filter(
      (k) => k.outletId === outletId && k.status !== 'Cancelled'
    );
    for (const kot of allKots) {
      if (seenOrderRefs.has(kot.orderNo)) continue;
      seenOrderRefs.add(kot.orderNo);
      for (const item of kot.items) {
        addDish(item.name, item.qty);
      }
    }

    for (const live of LIVE_ORDERS) {
      if (live.outletId !== outletId) continue;
      if (seenOrderRefs.has(live.kotNumber)) continue;
      const parsed = parseItemSummaryEntries(live.itemsSummary);
      const totalQty = Math.max(
        1,
        parsed.reduce((s, i) => s + i.qty, 0)
      );
      const avgItemPrice = Math.round(live.amount / totalQty);
      for (const entry of parsed) {
        addDish(entry.name, entry.qty, avgItemPrice);
      }
    }
  }

  const entries = Array.from(aggregated.entries())
    .map(([key, item]) => ({
      id: `${outletId}-top-${key}`,
      ...item,
    }))
    .sort((a, b) => b.totalRevenue - a.totalRevenue || b.quantitySold - a.quantitySold)
    .slice(0, 5);

  const totalTopRevenue = Math.max(
    1,
    entries.reduce((sum, item) => sum + item.totalRevenue, 0)
  );

  return entries.map((item) => ({
    ...item,
    contributionPct: Number(((item.totalRevenue / totalTopRevenue) * 100).toFixed(1)),
  }));
}

function buildTableOccupancy(outletId: SpecificOutletId): TableOccupancySummary {
  const floorTables = OUTLET_FLOOR_TABLES.filter((t) => t.outletId === outletId);
  const runningTables = RUNNING_TABLES.filter((rt) => rt.outletId === outletId);
  const confirmedReservations = INITIAL_TABLE_RESERVATIONS.filter(
    (r) => r.outletId === outletId && r.status === 'Confirmed'
  );

  const matchedRunningIds = new Set<string>();
  let occupiedFromFloor = 0;

  for (const tbl of floorTables) {
    const match = runningTables.find((rt) =>
      rt.tableName.toLowerCase().includes(tbl.tableName.toLowerCase())
    );
    if (match) {
      occupiedFromFloor += 1;
      matchedRunningIds.add(match.id);
    }
  }

  // Include active running tables whose hall codes are not listed in OUTLET_FLOOR_TABLES
  const extraRunningCount = runningTables.filter(
    (rt) => !matchedRunningIds.has(rt.id)
  ).length;

  const occupiedTables = occupiedFromFloor + extraRunningCount;
  const totalTables = floorTables.length + extraRunningCount;
  const maxReservable = Math.max(0, totalTables - occupiedTables);
  const reservedTables = Math.min(confirmedReservations.length, maxReservable);
  const availableTables = Math.max(0, totalTables - occupiedTables - reservedTables);

  const avgOccupancyMinutes =
    runningTables.length > 0
      ? Math.round(
          runningTables.reduce((sum, rt) => sum + rt.minutesLapsed, 0) /
            runningTables.length
        )
      : null;

  return {
    totalTables,
    availableTables,
    occupiedTables,
    reservedTables,
    supportsReserved: true,
    supportsCleaning: false,
    cleaningTables: null,
    avgOccupancyMinutes,
  };
}

function buildInventoryAlerts(outletId: SpecificOutletId): InventoryAlertItem[] {
  const outletItems = INITIAL_INVENTORY_ITEMS.filter(
    (item) => item.outletId === outletId
  );
  const pendingReorders = INITIAL_PENDING_PURCHASES_AFTER_SALE.filter(
    (p) => p.outletId === outletId && !p.poRaised
  );

  const alerts: InventoryAlertItem[] = [];

  for (const item of outletItems) {
    const reorderMatch = pendingReorders.find((p) =>
      item.name.toLowerCase().includes(p.itemName.toLowerCase())
    );

    const needsAttention = item.closingStock <= item.parLevel || Boolean(reorderMatch);
    if (!needsAttention) continue;

    let severity: InventoryAlertSeverity;
    if (item.closingStock <= 0 || item.closingStock <= item.parLevel * 0.5) {
      severity = 'Critical Stock';
    } else if (item.closingStock < item.parLevel) {
      severity = 'Low Stock';
    } else {
      severity = 'Reorder Required';
    }

    alerts.push({
      id: item.id,
      sku: item.sku,
      name: item.name,
      category: item.category,
      availableQty: item.closingStock,
      minStockLevel: item.parLevel,
      unit: item.unit,
      severity,
      stockState: item.closingStock <= 0 ? 'out-of-stock' : 'low-stock',
      pendingReorderQty: reorderMatch?.requiredQty,
    });
  }

  // Also surface pending-purchase-after-sale shortages not present in INITIAL_INVENTORY_ITEMS
  for (const p of pendingReorders) {
    const alreadyCovered = alerts.some((a) =>
      a.name.toLowerCase().includes(p.itemName.toLowerCase())
    );
    if (alreadyCovered) continue;

    alerts.push({
      id: p.id,
      sku: p.id.toUpperCase(),
      name: p.itemName,
      category: p.category,
      availableQty: p.remainingStock,
      minStockLevel: p.remainingStock + p.requiredQty,
      unit: p.unit,
      severity: p.urgency === 'Critical' ? 'Critical Stock' : 'Reorder Required',
      stockState: p.remainingStock <= 0 ? 'out-of-stock' : 'low-stock',
      pendingReorderQty: p.requiredQty,
    });
  }

  const rank: Record<InventoryAlertSeverity, number> = {
    'Critical Stock': 0,
    'Low Stock': 1,
    'Reorder Required': 2,
  };

  return alerts.sort((a, b) => rank[a.severity] - rank[b.severity]);
}

function buildLiveOrderStatusOverview(
  outletId: SpecificOutletId,
  dateWindow: DateRangeWindow,
  eligibleOrders: number,
  cancelledOrders: number
): LiveOrderStatusOverview {
  const kots = [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS].filter(
    (k) => k.outletId === outletId
  );

  const newOrders = kots.filter((k) => k.status === 'New').length;
  const preparingKots = kots.filter((k) => k.status === 'Preparing');
  const readyKots = kots.filter((k) => k.status === 'Ready');

  const seenRefs = new Set(kots.map((k) => k.orderNo));

  const livePreparing = LIVE_ORDERS.filter(
    (l) =>
      l.outletId === outletId &&
      l.stage === 'In Preparation' &&
      !seenRefs.has(l.kotNumber)
  );
  const liveWaiting = LIVE_ORDERS.filter(
    (l) =>
      l.outletId === outletId &&
      l.stage === 'Waiting For Pickup' &&
      !seenRefs.has(l.kotNumber)
  );

  const preparing = preparingKots.length + livePreparing.length;
  const ready = readyKots.length + liveWaiting.length;

  const delayedKots = kots.filter(
    (k) =>
      (k.status === 'New' || k.status === 'Preparing' || k.status === 'Ready') &&
      k.elapsedMinutes >= DELAYED_ORDER_SLA_MINUTES
  ).length;
  const delayedLive = LIVE_ORDERS.filter(
    (l) =>
      l.outletId === outletId &&
      l.elapsedMinutes >= DELAYED_ORDER_SLA_MINUTES &&
      !seenRefs.has(l.kotNumber)
  ).length;

  const delayed = dateWindow.includesToday ? delayedKots + delayedLive : 0;
  const activeCount = dateWindow.includesToday ? newOrders + preparing + ready : 0;
  const completed = Math.max(0, eligibleOrders - activeCount);

  return {
    newOrders: dateWindow.includesToday ? newOrders : 0,
    preparing: dateWindow.includesToday ? preparing : 0,
    ready: dateWindow.includesToday ? ready : 0,
    completed,
    cancelled: cancelledOrders,
    delayed,
    delayedSlaMinutes: DELAYED_ORDER_SLA_MINUTES,
    realtimeMode: 'local-sync',
  };
}

function buildStaffOverview(outletId: SpecificOutletId): StaffOverviewSummary {
  const staff = INITIAL_OUTLET_STAFF.filter((s) => s.outletId === outletId);
  const attendance = INITIAL_STAFF_ATTENDANCE.filter((a) => a.outletId === outletId);

  const onDutyCount = attendance.filter(
    (a) =>
      a.checkOut === 'Active' && (a.status === 'Present' || a.status === 'Late')
  ).length;
  const absentCount = attendance.filter((a) => a.status === 'On Leave').length;
  const lateCount = attendance.filter((a) => a.status === 'Late').length;

  const checkedInNames = new Set(attendance.map((a) => a.staffName.toLowerCase()));
  const activeUnchecked = staff.filter(
    (s) => s.active && !checkedInNames.has(s.name.toLowerCase())
  ).length;

  return {
    totalEmployees: staff.length,
    onDutyCount,
    absentCount,
    absentTotalCount: Math.max(absentCount, Math.max(0, staff.length - onDutyCount)),
    pendingAttendanceCount: activeUnchecked,
    lateCount,
    onBreakCount: null,
    activeStaffNames: attendance
      .filter((a) => a.checkOut === 'Active')
      .map((a) => a.staffName),
  };
}

function buildManagerOperationalAlerts(
  outletId: SpecificOutletId,
  inventoryAlerts: InventoryAlertItem[],
  liveOrders: LiveOrderStatusOverview,
  purchaseOrdersSource: PurchaseOrderRecord[]
): OperationalAlertItem[] {
  const alerts: OperationalAlertItem[] = [];

  // 1. Delayed orders
  if (liveOrders.delayed > 0) {
    const delayedKot = [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS].find(
      (k) =>
        k.outletId === outletId &&
        k.status !== 'Served' &&
        k.status !== 'Cancelled' &&
        k.elapsedMinutes >= DELAYED_ORDER_SLA_MINUTES
    );
    const delayedLive = LIVE_ORDERS.find(
      (l) =>
        l.outletId === outletId && l.elapsedMinutes >= DELAYED_ORDER_SLA_MINUTES
    );
    alerts.push({
      id: `mgr-alert-delayed-${outletId}`,
      kind: 'delayed-order',
      title: `${liveOrders.delayed} Delayed Order${liveOrders.delayed > 1 ? 's' : ''}`,
      description: delayedKot
        ? `${delayedKot.kotNo} (${delayedKot.tableOrChannel}) exceeded ${DELAYED_ORDER_SLA_MINUTES} min prep SLA (${delayedKot.elapsedMinutes} mins elapsed).`
        : delayedLive
        ? `${delayedLive.kotNumber} (${delayedLive.customerOrTable}) elapsed ${delayedLive.elapsedMinutes} mins.`
        : `Orders exceeding ${DELAYED_ORDER_SLA_MINUTES} min prep SLA require immediate dispatch.`,
      severity: 'Critical',
      timestamp: delayedKot?.createdAt ?? 'Live',
      actionLabel: 'Inspect Orders',
      targetRoute: 'outlet-pos-live-orders',
    });
  }

  // 2. New orders awaiting kitchen acceptance
  if (liveOrders.newOrders > 0) {
    const awaitingKots = [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS]
      .filter((k) => k.outletId === outletId && k.status === 'New')
      .slice(0, 2);
    const kotSummary = awaitingKots
      .map((k) => `${k.kotNo} (${k.tableOrChannel})`)
      .join(', ');
    alerts.push({
      id: `mgr-alert-new-orders-${outletId}`,
      kind: 'new-order-pending',
      title: `${liveOrders.newOrders} New Order${
        liveOrders.newOrders > 1 ? 's' : ''
      } Awaiting Acceptance`,
      description: kotSummary
        ? `${kotSummary} waiting for kitchen confirmation.`
        : 'New KOT tickets waiting to be accepted on KDS.',
      severity: 'High',
      timestamp: awaitingKots[0]?.createdAt ?? 'Live',
      actionLabel: 'Open KDS',
      targetRoute: 'outlet-kds-system',
    });
  }

  // 3. Out-of-stock ingredients
  const outOfStock = inventoryAlerts.filter(
    (i) => i.stockState === 'out-of-stock'
  );
  if (outOfStock.length > 0) {
    const topNames = outOfStock
      .slice(0, 2)
      .map((i) => `${i.name} (0 ${i.unit})`)
      .join(', ');
    alerts.push({
      id: `mgr-alert-oos-${outletId}`,
      kind: 'critical-inventory',
      title: `${outOfStock.length} Out-of-Stock Ingredient${
        outOfStock.length > 1 ? 's' : ''
      }`,
      description: `${topNames}${
        outOfStock.length > 2 ? ` +${outOfStock.length - 2} more` : ''
      } depleted below safety buffer.`,
      severity: 'Critical',
      timestamp: 'Current Stock',
      actionLabel: 'View Stock',
      targetRoute: 'outlet-inv-low-stock',
    });
  }

  // 4. Low-stock ingredients
  const lowStock = inventoryAlerts.filter((i) => i.stockState === 'low-stock');
  if (lowStock.length > 0) {
    const topLow = lowStock
      .slice(0, 2)
      .map((i) => `${i.name} (${i.availableQty}/${i.minStockLevel} ${i.unit})`)
      .join(', ');
    alerts.push({
      id: `mgr-alert-low-${outletId}`,
      kind: 'low-stock',
      title: `${lowStock.length} Low-Stock Ingredient${
        lowStock.length > 1 ? 's' : ''
      }`,
      description: `${topLow}${
        lowStock.length > 2 ? ` +${lowStock.length - 2} more` : ''
      } below par threshold.`,
      severity: 'Warning',
      timestamp: 'Current Stock',
      actionLabel: 'Restock Queue',
      targetRoute: 'outlet-inv-low-stock',
    });
  }

  // 5. Pending purchase or stock requests (strictly non-monetary: no amounts/rupees)
  const pendingPOs = purchaseOrdersSource.filter(
    (po) => po.outletId === outletId && po.status === 'Pending Approval'
  );
  for (const po of pendingPOs) {
    alerts.push({
      id: `mgr-alert-po-${po.id}`,
      kind: 'pending-purchase',
      title: `Pending Purchase Request: ${po.poNumber}`,
      description: `${po.vendorName} • ${po.itemsSummary} (${po.itemCount} item${
        po.itemCount === 1 ? '' : 's'
      }, due ${po.expectedDelivery})`,
      severity: 'High',
      timestamp: po.requestedDate,
      actionLabel: 'View Request',
      targetRoute: 'outlet-pur-orders',
    });
  }

  const sevOrder: Record<OperationalAlertSeverity, number> = {
    Critical: 0,
    High: 1,
    Warning: 2,
  };
  return alerts.sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity]);
}

function buildOperationalAlerts(
  outletId: SpecificOutletId,
  inventoryAlerts: InventoryAlertItem[],
  liveOrders: LiveOrderStatusOverview
): OperationalAlertItem[] {
  const alerts: OperationalAlertItem[] = [];

  // 1. Delayed orders
  if (liveOrders.delayed > 0) {
    const delayedKot = [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS].find(
      (k) =>
        k.outletId === outletId &&
        k.status !== 'Served' &&
        k.status !== 'Cancelled' &&
        k.elapsedMinutes >= DELAYED_ORDER_SLA_MINUTES
    );
    const delayedLive = LIVE_ORDERS.find(
      (l) =>
        l.outletId === outletId && l.elapsedMinutes >= DELAYED_ORDER_SLA_MINUTES
    );
    alerts.push({
      id: `alert-delayed-${outletId}`,
      kind: 'delayed-order',
      title: `${liveOrders.delayed} Delayed Order${liveOrders.delayed > 1 ? 's' : ''}`,
      description: delayedKot
        ? `${delayedKot.kotNo} (${delayedKot.tableOrChannel}) has exceeded ${DELAYED_ORDER_SLA_MINUTES} min prep SLA (${delayedKot.elapsedMinutes} mins).`
        : delayedLive
        ? `${delayedLive.kotNumber} (${delayedLive.customerOrTable}) elapsed ${delayedLive.elapsedMinutes} mins.`
        : `Orders exceeding ${DELAYED_ORDER_SLA_MINUTES} min SLA require immediate dispatch.`,
      severity: 'Critical',
      timestamp: delayedKot?.createdAt ?? 'Live',
      actionLabel: 'Inspect Orders',
      targetRoute: 'outlet-pos-live-orders',
    });
  }

  // 2. Critical inventory shortages
  const criticalStock = inventoryAlerts.filter(
    (i) => i.severity === 'Critical Stock'
  );
  if (criticalStock.length > 0) {
    const topNames = criticalStock
      .slice(0, 2)
      .map((i) => `${i.name} (${i.availableQty} ${i.unit})`)
      .join(', ');
    alerts.push({
      id: `alert-inv-crit-${outletId}`,
      kind: 'critical-inventory',
      title: `${criticalStock.length} Critical Inventory Shortage${
        criticalStock.length > 1 ? 's' : ''
      }`,
      description: `${topNames}${
        criticalStock.length > 2 ? ` +${criticalStock.length - 2} more` : ''
      } below critical safety stock.`,
      severity: 'Critical',
      timestamp: 'Current Stock',
      actionLabel: 'View Stock',
      targetRoute: 'outlet-inv-low-stock',
    });
  }

  // 3. Pending purchase approvals
  const pendingPOs = INITIAL_PURCHASE_ORDERS.filter(
    (po) => po.outletId === outletId && po.status === 'Pending Approval'
  );
  for (const po of pendingPOs) {
    alerts.push({
      id: `alert-po-${po.id}`,
      kind: 'pending-purchase',
      title: `Purchase Approval Needed: ${po.poNumber}`,
      description: `${po.vendorName} — ${po.itemsSummary} (₹${po.totalAmount.toLocaleString(
        'en-IN'
      )})`,
      severity: 'High',
      timestamp: po.requestedDate,
      actionLabel: 'Review PO',
      targetRoute: 'outlet-pur-orders',
    });
  }

  // 4. Cash reconciliation mismatches / GRN discrepancy / Overdue dues
  const grnMismatch = INITIAL_OUTLET_GRNS.filter(
    (g) => g.outletId === outletId && g.status === 'Discrepancy'
  );
  const overdueDues = INITIAL_DUE_PAYMENTS.filter(
    (d) => d.outletId === outletId && d.status === 'Overdue'
  );
  const pendingRefunds = INITIAL_OUTLET_REFUNDS.filter(
    (r) => r.outletId === outletId && r.status === 'Pending Approval'
  );
  if (grnMismatch.length > 0 || overdueDues.length > 0 || pendingRefunds.length > 0) {
    const parts: string[] = [];
    if (overdueDues.length > 0) {
      parts.push(`${overdueDues.length} overdue receivable bill`);
    }
    if (grnMismatch.length > 0) {
      parts.push(`${grnMismatch.length} GRN mismatch`);
    }
    if (pendingRefunds.length > 0) {
      parts.push(`${pendingRefunds.length} pending refund`);
    }
    alerts.push({
      id: `alert-recon-${outletId}`,
      kind: 'cash-reconciliation',
      title: 'Reconciliation & Settlement Review',
      description: `${parts.join(', ')} pending reconciliation check.`,
      severity: 'High',
      timestamp: overdueDues[0]?.dueDate ?? pendingRefunds[0]?.requestedAt ?? null,
      actionLabel: 'Reconcile',
      targetRoute: 'outlet-pay-online-settlements',
    });
  }

  // 5. Unclosed daily shifts
  const closingRow = INITIAL_CLOSING_TRACKER_ROWS.find(
    (r) => r.outletId === outletId
  );
  if (closingRow) {
    const pendingDays = Object.entries(closingRow.statuses).filter(
      ([, status]) => status === 'Pending'
    );
    if (pendingDays.length > 0) {
      const latestPendingKey = pendingDays[pendingDays.length - 1][0];
      alerts.push({
        id: `alert-shift-${outletId}`,
        kind: 'unclosed-shift',
        title: `${pendingDays.length} Unclosed Daily Register${
          pendingDays.length > 1 ? 's' : ''
        }`,
        description: `Daily closing & cash drawer sign-off pending (latest: ${latestPendingKey}).`,
        severity: 'Warning',
        timestamp: latestPendingKey,
        actionLabel: 'Close Day',
        targetRoute: 'outlet-rep-day-closing',
      });
    }
  }

  // 6. Pending expense approvals
  const pendingExpenses = INITIAL_OUTLET_EXPENSES.filter(
    (e) => e.outletId === outletId && e.status === 'Pending'
  );
  for (const exp of pendingExpenses) {
    alerts.push({
      id: `alert-exp-${exp.id}`,
      kind: 'pending-expense',
      title: `Pending Expense Approval: ${exp.voucherNo}`,
      description: `${exp.description} (${exp.paidTo}) — ₹${exp.amount.toLocaleString(
        'en-IN'
      )}`,
      severity: 'Warning',
      timestamp: exp.date,
      actionLabel: 'Approve',
      targetRoute: 'outlet-exp-approvals',
    });
  }

  const sevOrder: Record<OperationalAlertSeverity, number> = {
    Critical: 0,
    High: 1,
    Warning: 2,
  };
  return alerts.sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity]);
}

function buildRecentActivities(outletId: SpecificOutletId): RecentActivityItem[] {
  const items: RecentActivityItem[] = [];

  for (const ord of INITIAL_OUTLET_ORDERS.filter((o) => o.outletId === outletId)) {
    items.push({
      id: `act-ord-${ord.id}`,
      description: `${
        ord.status === 'Completed' ? 'Order completed' : 'New order created'
      }: Bill #${ord.billNo} (${ord.channel}, ₹${ord.total.toLocaleString('en-IN')})`,
      actorName: ord.customerName,
      timestamp: ord.createdAt,
      sortKey: parseRecordDateKey(ord.createdAt) ?? '2026-12-11',
      category: 'Order',
    });
  }

  for (const mov of INITIAL_INVENTORY_MOVEMENTS.filter(
    (m) => m.outletId === outletId
  )) {
    items.push({
      id: `act-mov-${mov.id}`,
      description: `Inventory updated (${mov.kind}): ${mov.qty} ${mov.unit} ${mov.itemName}`,
      actorName: mov.actor,
      timestamp: mov.date,
      sortKey: parseRecordDateKey(mov.date) ?? '2026-12-11',
      category: 'Inventory',
    });
  }

  for (const po of INITIAL_PURCHASE_ORDERS.filter((p) => p.outletId === outletId)) {
    items.push({
      id: `act-po-${po.id}`,
      description: `Purchase request ${po.poNumber} (${po.status}) — ${po.vendorName}`,
      actorName: po.requestedBy,
      timestamp: po.requestedDate,
      sortKey: po.isoDate,
      category: 'Purchase',
    });
  }

  for (const exp of INITIAL_OUTLET_EXPENSES.filter((e) => e.outletId === outletId)) {
    items.push({
      id: `act-exp-${exp.id}`,
      description: `Expense recorded (${exp.voucherNo}): ${exp.description} — ₹${exp.amount.toLocaleString(
        'en-IN'
      )}`,
      actorName: exp.paidTo,
      timestamp: exp.date,
      sortKey: parseRecordDateKey(exp.date) ?? '2026-12-11',
      category: 'Expense',
    });
  }

  for (const att of INITIAL_STAFF_ATTENDANCE.filter((a) => a.outletId === outletId)) {
    items.push({
      id: `act-att-${att.id}`,
      description: `Staff check-in (${att.shift}) — ${att.status}`,
      actorName: `${att.staffName} (${att.role})`,
      timestamp: `Today, ${att.checkIn}`,
      sortKey: '2026-12-13',
      category: 'Staff',
    });
  }

  for (const log of INITIAL_USER_LOGS.filter((l) => l.outletId === outletId)) {
    items.push({
      id: `act-log-${log.id}`,
      description: `${log.action}: ${log.detail}`,
      actorName: `${log.userName} (${log.role})`,
      timestamp: log.timestamp,
      sortKey: parseRecordDateKey(log.timestamp) ?? '2026-12-11',
      category: log.category === 'Auth' ? 'Cash Closing' : 'Order',
    });
  }

  for (const aud of INITIAL_AUDIT_TRAIL.filter((a) => a.outletId === outletId)) {
    items.push({
      id: `act-aud-${aud.id}`,
      description: `${aud.action} (${aud.beforeValue} → ${aud.afterValue})`,
      actorName: aud.actor,
      timestamp: aud.timestamp,
      sortKey: parseRecordDateKey(aud.timestamp) ?? '2026-12-11',
      category: 'Audit',
    });
  }

  return items.sort((a, b) => b.sortKey.localeCompare(a.sortKey));
}

export async function fetchOutletDashboardSnapshot(
  params: FetchOutletDashboardParams
): Promise<OutletDashboardSnapshot> {
  const {
    outlet,
    dateRange,
    customStartDate,
    customEndDate,
    trendPeriod,
    sectionFilters,
    purchaseOrdersOverride,
    notificationsOverride,
    now = new Date(),
  } = params;
  const outletId = outlet.id as SpecificOutletId;

  const resolveFilter = (key: DashboardSectionKey): DateFilterValue =>
    sectionFilters?.[key] ?? {
      range: dateRange,
      customStartDate,
      customEndDate,
    };

  const resolveWindow = (f: DateFilterValue) => {
    const win = getDateRangeWindow(f.range, f.customStartDate, f.customEndDate, now);
    const days =
      f.range === 'custom'
        ? getCustomRangeDays(win.startDateKey, win.endDateKey)
        : win.daysCount;
    return { filter: f, window: win, days };
  };

  const kpiScope = resolveWindow(resolveFilter('kpis'));
  const liveScope = resolveWindow(resolveFilter('liveOrders'));
  const revenueScope = resolveWindow(resolveFilter('revenueAnalytics'));
  const channelScope = resolveWindow(resolveFilter('channelBreakdown'));
  const topSellingScope = resolveWindow(resolveFilter('topSelling'));
  const activitiesScope = resolveWindow(resolveFilter('activities'));

  const dateWindow = kpiScope.window;

  const config = INITIAL_OUTLET_CONFIGS[outletId];
  const opStatus = evaluateOutletOperationalStatus(config.openingHours, now);

  const outletChannelStates = INITIAL_STORE_CHANNELS.map((ch) =>
    ch.outlets.find((o) => o.outletId === outletId)
  ).filter(Boolean);
  const onlineChannelsActive = outletChannelStates.filter(
    (c) => c?.isOnline
  ).length;

  const sales = getSalesSnapshot(outletId, kpiScope.filter.range, kpiScope.days);
  const kpiLiveMetrics = getLiveOrderMetrics(
    outletId,
    kpiScope.filter.range,
    kpiScope.days
  );
  const liveSectionMetrics = getLiveOrderMetrics(
    outletId,
    liveScope.filter.range,
    liveScope.days
  );

  // Cancelled orders deduplicated across outlet & online records
  const cancelledBillSet = new Set<string>();
  for (const c of INITIAL_CANCELLED_AND_REFUNDS_ORDERS) {
    if (c.outletId === outletId) cancelledBillSet.add(c.billNo);
  }
  for (const onl of INITIAL_ONLINE_ORDERS) {
    if (onl.outletId === outletId && onl.status === 'Cancelled') {
      cancelledBillSet.add(onl.orderNo);
    }
  }
  const cancelledOrders = cancelledBillSet.size;
  const eligibleOrders = kpiLiveMetrics.totalOrders;
  const totalOrders = eligibleOrders + cancelledOrders;

  const kpiLiveOverview = buildLiveOrderStatusOverview(
    outletId,
    kpiScope.window,
    eligibleOrders,
    cancelledOrders
  );
  const liveOrders = buildLiveOrderStatusOverview(
    outletId,
    liveScope.window,
    liveSectionMetrics.totalOrders,
    cancelledOrders
  );

  const averageOrderValue =
    eligibleOrders > 0 ? Math.round(sales.netSell / eligibleOrders) : 0;

  // Expenses scoped strictly by outlet_id and KPI date window
  const scopedExpenses = INITIAL_OUTLET_EXPENSES.filter(
    (e) => e.outletId === outletId && isRecordInWindow(e.date, kpiScope.window)
  );
  const totalExpenses = scopedExpenses.reduce((sum, e) => sum + e.amount, 0);
  const approvedExpenses = scopedExpenses
    .filter((e) => e.status === 'Approved')
    .reduce((sum, e) => sum + e.amount, 0);
  const pendingExpensesCount = scopedExpenses.filter(
    (e) => e.status === 'Pending'
  ).length;

  const estimatedCogs = Math.round(sales.netSell * ESTIMATED_COGS_RATIO);
  const estimatedNetProfit = sales.netSell - estimatedCogs - totalExpenses;

  // Deduplicated customers for this outlet
  const uniquePhoneSet = new Set<string>();
  for (const c of INITIAL_OUTLET_CUSTOMERS) {
    if (c.outletId === outletId) uniquePhoneSet.add(c.phone.replace(/\s+/g, ''));
  }
  for (const o of INITIAL_OUTLET_ORDERS) {
    if (o.outletId === outletId) uniquePhoneSet.add(o.customerPhone.replace(/\s+/g, ''));
  }
  for (const onl of INITIAL_ONLINE_ORDERS) {
    if (onl.outletId === outletId) {
      uniquePhoneSet.add(onl.customerPhone.replace(/\s+/g, ''));
    }
  }
  const repeatCustomers = INITIAL_OUTLET_CUSTOMERS.filter(
    (c) => c.outletId === outletId && c.visits > 1
  ).length;

  const tableOccupancy = buildTableOccupancy(outletId);
  const inventoryAlerts = buildInventoryAlerts(outletId);
  const inventorySummary: InventoryOperationalSummary = {
    lowStockCount: inventoryAlerts.filter((i) => i.stockState === 'low-stock')
      .length,
    outOfStockCount: inventoryAlerts.filter(
      (i) => i.stockState === 'out-of-stock'
    ).length,
    nearExpiryCount: null,
    nearExpirySupported: false,
  };

  const revenueSalesSnapshot = getSalesSnapshot(
    outletId,
    revenueScope.filter.range,
    revenueScope.days
  );
  const revenueAnalytics = buildRevenueAnalytics(
    outletId,
    trendPeriod,
    revenueScope.filter.range,
    revenueScope.window.startDateKey,
    revenueScope.window.endDateKey,
    revenueSalesSnapshot.netChange
  );
  const channelBreakdown = buildChannelBreakdown(
    outletId,
    channelScope.filter.range,
    channelScope.days
  );
  const topSellingItems = buildTopSellingItems(outletId, topSellingScope.window);
  const staffOverview = buildStaffOverview(outletId);
  const operationalAlerts = buildOperationalAlerts(
    outletId,
    inventoryAlerts,
    liveOrders
  );
  const managerOperationalAlerts = buildManagerOperationalAlerts(
    outletId,
    inventoryAlerts,
    liveOrders,
    purchaseOrdersOverride ?? INITIAL_PURCHASE_ORDERS
  );
  const allActivities = buildRecentActivities(outletId);
  const recentActivities = allActivities.filter((act) =>
    isRecordInWindow(act.sortKey, activitiesScope.window)
  );

  const notificationsSource = notificationsOverride ?? INITIAL_NOTIFICATIONS;
  const outletNotifications = notificationsSource.filter(
    (n) => n.outletId === outletId || n.outletId === 'all'
  );
  const managerNotifications = outletNotifications
    .filter((n) => n.category !== 'payment')
    .map((n) => ({
      ...n,
      description: n.description
        .replace(/\s*worth\s*₹[\d,]+(?:\.\d+)?/gi, '')
        .replace(/\s*\(?₹[\d,]+(?:\.\d+)?\)?/gi, '')
        .trim(),
    }));

  const lastUpdatedAt = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(now);

  return {
    outlet,
    operationalStatus: {
      ...opStatus,
      onlineChannelsActive,
      onlineChannelsTotal: outletChannelStates.length,
    },
    dateWindow,
    lastUpdatedAt,
    kpis: {
      totalRevenue: sales.netSell,
      grossRevenue: sales.grossSell,
      revenueChangePct: sales.netChange,
      totalOrders,
      eligibleOrders,
      completedOrders: kpiLiveOverview.completed,
      cancelledOrders,
      averageOrderValue,
      aovChangePct: Number((sales.netChange * 0.25).toFixed(1)),
      totalExpenses,
      approvedExpenses,
      pendingExpensesCount,
      expenseVouchersCount: scopedExpenses.length,
      estimatedCogs,
      cogsRatioPct: Math.round(ESTIMATED_COGS_RATIO * 100),
      estimatedNetProfit,
      profitStatus: 'Estimated',
      profitStatusReason:
        pendingExpensesCount > 0
          ? `COGS estimated at 34% • ${pendingExpensesCount} expense pending approval`
          : 'COGS estimated at 34% (recipe-level COGS pending Supabase ledger)',
      uniqueCustomers: uniquePhoneSet.size,
      repeatCustomers,
    },
    liveOrders,
    tableOccupancy,
    inventoryAlerts,
    inventorySummary,
    revenueAnalytics,
    channelBreakdown,
    topSellingItems,
    staffOverview,
    operationalAlerts,
    managerOperationalAlerts,
    recentActivities,
    outletNotifications,
    managerNotifications,
    dataSource: SUPABASE_DEPENDENCY_STATUS,
  };
}
