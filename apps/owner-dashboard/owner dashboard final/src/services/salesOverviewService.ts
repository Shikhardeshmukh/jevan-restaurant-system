import {
  DateRangeKey,
  INITIAL_ONLINE_ORDERS,
  LIVE_ORDERS,
  OutletInfo,
} from '../data/dashboardData';
import {
  INITIAL_CANCELLED_AND_REFUNDS_ORDERS,
  INITIAL_DUE_PAYMENTS,
  INITIAL_KOT_TICKETS,
  INITIAL_NEW_KOT_TICKETS,
  INITIAL_OUTLET_CUSTOMERS,
  INITIAL_OUTLET_MENU_CATEGORIES,
  INITIAL_OUTLET_MENU_ITEMS,
  INITIAL_OUTLET_ORDERS,
  INITIAL_OUTLET_REFUNDS,
  OutletNavRoute,
  SpecificOutletId,
} from '../data/outletOperationsData';
import {
  DateRangeWindow,
  getDateRangeWindow,
  isRecordInWindow,
  parseRecordDateKey,
} from '../utils/dateRange';
import {
  SUPABASE_DEPENDENCY_STATUS,
  SupabaseDependencyGap,
} from './outletDashboardService';

export type SalesChartMetric = 'revenue' | 'orders' | 'aov';
export type SalesChartInterval = 'daily' | 'weekly' | 'monthly';

export type SalesOrderType = 'Dine In' | 'Takeaway' | 'Delivery';
export type SalesChannelName =
  | 'Dine-in'
  | 'Takeaway'
  | 'Direct Delivery'
  | 'Swiggy'
  | 'Zomato';

export type NormalizedOrderStatus =
  | 'Completed'
  | 'Cancelled'
  | 'Refunded'
  | 'Partially Refunded'
  | 'Pending'
  | 'Due';

export type NormalizedPaymentStatus =
  | 'Paid'
  | 'Partially Paid'
  | 'Pending'
  | 'Refunded'
  | 'Failed';

export interface SalesPaymentRecord {
  id: string;
  orderNo: string;
  method: 'Cash' | 'UPI' | 'Card' | 'Online Payment' | 'Credit / Due';
  collectedAmount: number;
  refundAmount: number;
  status: NormalizedPaymentStatus;
}

export interface NormalizedSalesOrder {
  id: string;
  orderNo: string;
  dateKey: string;
  createdAt: string;
  hour24: number;
  customerName: string;
  customerPhone: string;
  channel: SalesChannelName;
  orderType: SalesOrderType;
  itemsSummary: string;
  subtotal: number;
  tax: number;
  discount: number;
  grossAmount: number;
  netAmount: number;
  refundAmount: number;
  collectedAmount: number;
  outstandingAmount: number;
  paymentMethodLabel: string;
  paymentStatus: NormalizedPaymentStatus;
  orderStatus: NormalizedOrderStatus;
  payments: SalesPaymentRecord[];
  isRecognizedSale: boolean;
}

export interface KpiComparisonMetric {
  pctChange: number | null;
  direction: 'up' | 'down' | 'flat';
  label: string;
}

export interface SalesKpiSummary {
  grossSales: number;
  netSales: number;
  salesComparison: KpiComparisonMetric;
  completedOrders: number;
  ordersComparison: KpiComparisonMetric;
  averageOrderValue: number;
  aovComparison: KpiComparisonMetric;
  netCollections: number;
  totalCollectedGross: number;
  outstandingAmount: number;
  reconciliationLabel: string;
  uniqueCustomers: number;
  newCustomersCount: number | null;
  totalDiscounts: number;
  totalRefunds: number;
}

export interface SalesTrendBucket {
  key: string;
  label: string;
  revenue: number;
  orders: number;
  aov: number;
  prevRevenue: number;
  prevOrders: number;
  prevAov: number;
}

export interface SalesChannelMetricRow {
  channel: SalesChannelName;
  orders: number;
  revenue: number;
  contributionPct: number;
  aov: number;
}

export interface BestSellingItemRow {
  id: string;
  name: string;
  category: string;
  imageUrl?: string;
  hasImage: boolean;
  imageLabel?: string;
  quantitySold: number;
  totalRevenue: number;
  contributionPct: number;
}

export interface CategorySalesMetricRow {
  category: string;
  quantitySold: number;
  totalRevenue: number;
  contributionPct: number;
  itemsCount: number;
}

export interface PaymentMethodMetricRow {
  method: 'Cash' | 'UPI' | 'Card' | 'Online Payment' | 'Other';
  transactions: number;
  collectedAmount: number;
  refundAmount: number;
  netCollectedAmount: number;
  sharePct: number;
}

export interface HourlySalesMetricRow {
  hour24: number;
  hourLabel: string;
  orders: number;
  revenue: number;
  aov: number;
}

export interface OrderStatusSummaryItem {
  status: string;
  count: number;
  targetRoute: OutletNavRoute;
  tone: 'success' | 'danger' | 'warning' | 'neutral';
}

export interface SalesOverviewSnapshot {
  outletId: SpecificOutletId;
  outletName: string;
  outletCode: string;
  dateWindow: DateRangeWindow;
  previousWindow: DateRangeWindow;
  kpis: SalesKpiSummary;
  trendSeries: SalesTrendBucket[];
  highestSalesDay: { label: string; revenue: number } | null;
  lowestSalesDay: { label: string; revenue: number } | null;
  channelBreakdown: SalesChannelMetricRow[];
  bestSellingItems: BestSellingItemRow[];
  menuCategories: string[];
  categorySales: CategorySalesMetricRow[];
  paymentBreakdown: PaymentMethodMetricRow[];
  hourlyAnalysis: HourlySalesMetricRow[];
  peakHour: HourlySalesMetricRow | null;
  lowestActiveHour: HourlySalesMetricRow | null;
  orderStatusSummary: OrderStatusSummaryItem[];
  recentTransactions: NormalizedSalesOrder[];
  dependencyStatus: SupabaseDependencyGap;
  dataLimitations: string[];
}

export interface FetchSalesOverviewParams {
  outlet: OutletInfo;
  dateRange: DateRangeKey;
  customStartDate: string;
  customEndDate: string;
  interval: SalesChartInterval;
  now?: Date;
}

function addDaysKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function getPreviousWindow(window: DateRangeWindow): DateRangeWindow {
  const prevEnd = addDaysKey(window.startDateKey, -1);
  const prevStart = addDaysKey(prevEnd, -(window.daysCount - 1));
  return {
    key: window.key,
    label: `Prior ${window.daysCount}d`,
    comparisonLabel: window.comparisonLabel,
    startDateKey: prevStart,
    endDateKey: prevEnd,
    daysCount: window.daysCount,
    includesToday: false,
    currentDateFormatted: window.currentDateFormatted,
  };
}

function extractHour24(raw: string): number {
  const trimmed = raw.trim();
  const isoTime = trimmed.match(/(\d{2}):(\d{2}):\d{2}/);
  if (isoTime) {
    return Math.min(23, Math.max(0, Number(isoTime[1])));
  }
  const amPm = trimmed.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (amPm) {
    let h = Number(amPm[1]);
    const meridiem = amPm[3].toUpperCase();
    if (meridiem === 'PM' && h !== 12) h += 12;
    if (meridiem === 'AM' && h === 12) h = 0;
    return Math.min(23, Math.max(0, h));
  }
  return 12;
}

function formatHourLabel(hour24: number): string {
  if (hour24 === 0) return '12 AM';
  if (hour24 < 12) return `${hour24} AM`;
  if (hour24 === 12) return '12 PM';
  return `${hour24 - 12} PM`;
}

function mapOutletChannel(raw: string): {
  channel: SalesChannelName;
  orderType: SalesOrderType;
} {
  const lower = raw.toLowerCase();
  if (lower.includes('swiggy')) {
    return { channel: 'Swiggy', orderType: 'Delivery' };
  }
  if (lower.includes('zomato')) {
    return { channel: 'Zomato', orderType: 'Delivery' };
  }
  if (lower.includes('pick') || lower.includes('take')) {
    return { channel: 'Takeaway', orderType: 'Takeaway' };
  }
  if (lower.includes('delivery') || lower.includes('direct')) {
    return { channel: 'Direct Delivery', orderType: 'Delivery' };
  }
  return { channel: 'Dine-in', orderType: 'Dine In' };
}

function mapPaymentMode(
  raw: string
): SalesPaymentRecord['method'] {
  const lower = raw.toLowerCase();
  if (lower.includes('cash') || lower === 'cod') return 'Cash';
  if (lower.includes('upi')) return 'UPI';
  if (lower.includes('card')) return 'Card';
  if (lower.includes('credit') || lower.includes('due')) return 'Credit / Due';
  return 'Online Payment';
}

export function normalizeDishToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseItemSummaryEntries(
  summary: string
): { name: string; qty: number }[] {
  return summary
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const m = part.match(/^(\d+)\s*x?\s+(.+)$/i);
      if (m) return { qty: Number(m[1]) || 1, name: m[2].trim() };
      return { qty: 1, name: part };
    });
}

export function computeComparison(
  current: number,
  previous: number,
  comparisonLabel: string
): KpiComparisonMetric {
  if (previous <= 0) {
    return {
      pctChange: null,
      direction: current > 0 ? 'up' : 'flat',
      label: current > 0 ? 'No prior-period sales' : `No change ${comparisonLabel}`,
    };
  }
  const pct = Number((((current - previous) / previous) * 100).toFixed(1));
  return {
    pctChange: pct,
    direction: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat',
    label: comparisonLabel,
  };
}

export function collectOutletOrders(outletId: SpecificOutletId): NormalizedSalesOrder[] {
  const refundByBill = new Map<string, number>();
  for (const r of INITIAL_OUTLET_REFUNDS) {
    if (r.outletId !== outletId) continue;
    refundByBill.set(
      r.billNo,
      (refundByBill.get(r.billNo) ?? 0) + r.amount
    );
  }

  const dueByBill = new Map<string, { paidAmount: number; dueAmount: number }>();
  for (const d of INITIAL_DUE_PAYMENTS) {
    if (d.outletId !== outletId) continue;
    dueByBill.set(d.billNo, {
      paidAmount: d.paidAmount,
      dueAmount: d.dueAmount,
    });
  }

  const seenRefs = new Set<string>();
  const orders: NormalizedSalesOrder[] = [];

  // 1. Outlet POS & Cancelled orders
  for (const ord of [
    ...INITIAL_OUTLET_ORDERS,
    ...INITIAL_CANCELLED_AND_REFUNDS_ORDERS,
  ]) {
    if (ord.outletId !== outletId) continue;
    if (seenRefs.has(ord.billNo)) continue;
    seenRefs.add(ord.billNo);
    seenRefs.add(ord.tableOrRef);

    const dateKey = parseRecordDateKey(ord.createdAt) ?? '2026-12-11';
    const hour24 = extractHour24(ord.createdAt);
    const { channel, orderType } = mapOutletChannel(ord.channel);
    const grossAmount = Number((ord.subtotal + ord.tax).toFixed(2));
    const netAmount = Number(Math.max(0, grossAmount - ord.discount).toFixed(2));
    const refundAmount = refundByBill.get(ord.billNo) ?? 0;

    let orderStatus: NormalizedOrderStatus;
    if (ord.status === 'Cancelled') {
      orderStatus = refundAmount > 0 ? 'Refunded' : 'Cancelled';
    } else if (ord.status === 'Preparing') {
      orderStatus = 'Pending';
    } else if (ord.status === 'Due') {
      orderStatus = 'Due';
    } else if (refundAmount > 0) {
      orderStatus =
        refundAmount >= netAmount ? 'Refunded' : 'Partially Refunded';
    } else {
      orderStatus = 'Completed';
    }

    const isRecognizedSale =
      orderStatus === 'Completed' ||
      orderStatus === 'Partially Refunded' ||
      orderStatus === 'Due';

    const method = mapPaymentMode(ord.paymentMode);
    const dueMatch = dueByBill.get(ord.billNo);

    let collectedAmount = 0;
    let outstandingAmount = 0;
    let paymentStatus: NormalizedPaymentStatus = 'Pending';

    if (orderStatus === 'Cancelled' || orderStatus === 'Refunded') {
      collectedAmount = 0;
      outstandingAmount = 0;
      paymentStatus = refundAmount > 0 ? 'Refunded' : 'Failed';
    } else if (orderStatus === 'Pending') {
      collectedAmount = 0;
      outstandingAmount = netAmount;
      paymentStatus = 'Pending';
    } else if (orderStatus === 'Due') {
      collectedAmount = dueMatch?.paidAmount ?? 0;
      outstandingAmount = dueMatch?.dueAmount ?? netAmount;
      paymentStatus = collectedAmount > 0 ? 'Partially Paid' : 'Pending';
    } else {
      collectedAmount = Math.max(0, netAmount - refundAmount);
      outstandingAmount = 0;
      paymentStatus = refundAmount > 0 ? 'Refunded' : 'Paid';
    }

    const payments: SalesPaymentRecord[] =
      collectedAmount > 0 || refundAmount > 0
        ? [
            {
              id: `pay-${ord.id}`,
              orderNo: ord.billNo,
              method,
              collectedAmount:
                collectedAmount > 0 ? netAmount : 0,
              refundAmount,
              status: paymentStatus,
            },
          ]
        : [];

    orders.push({
      id: ord.id,
      orderNo: ord.billNo,
      dateKey,
      createdAt: ord.createdAt,
      hour24,
      customerName: ord.customerName,
      customerPhone: ord.customerPhone,
      channel,
      orderType,
      itemsSummary: ord.itemsSummary,
      subtotal: ord.subtotal,
      tax: ord.tax,
      discount: ord.discount,
      grossAmount,
      netAmount,
      refundAmount,
      collectedAmount,
      outstandingAmount,
      paymentMethodLabel: ord.paymentMode,
      paymentStatus,
      orderStatus,
      payments,
      isRecognizedSale,
    });
  }

  // 2. Aggregator / Online Orders (deduplicated against outlet orders to avoid double counting)
  for (const onl of INITIAL_ONLINE_ORDERS) {
    if (onl.outletId !== outletId) continue;
    if (seenRefs.has(onl.orderNo)) continue;
    seenRefs.add(onl.orderNo);

    const dateKey = parseRecordDateKey(onl.createdAt) ?? '2026-12-09';
    const hour24 = extractHour24(onl.createdAt);
    const { channel } = mapOutletChannel(onl.aggregator);
    const orderType: SalesOrderType =
      onl.orderType === 'Pick Up' ? 'Takeaway' : 'Delivery';
    const subtotal = Number((onl.total / 1.05).toFixed(2));
    const tax = Number((onl.total - subtotal).toFixed(2));
    const refundAmount = refundByBill.get(onl.orderNo) ?? 0;

    let orderStatus: NormalizedOrderStatus;
    if (onl.status === 'Cancelled') {
      orderStatus = refundAmount > 0 ? 'Refunded' : 'Cancelled';
    } else if (onl.status === 'Preparing' || onl.status === 'Accepted') {
      orderStatus = 'Pending';
    } else if (refundAmount > 0) {
      orderStatus =
        refundAmount >= onl.total ? 'Refunded' : 'Partially Refunded';
    } else {
      orderStatus = 'Completed';
    }

    const isRecognizedSale =
      orderStatus === 'Completed' || orderStatus === 'Partially Refunded';

    const method = mapPaymentMode(onl.paymentType);
    let collectedAmount = 0;
    let outstandingAmount = 0;
    let paymentStatus: NormalizedPaymentStatus = 'Pending';

    if (orderStatus === 'Cancelled' || orderStatus === 'Refunded') {
      collectedAmount = 0;
      paymentStatus = refundAmount > 0 ? 'Refunded' : 'Failed';
    } else if (orderStatus === 'Pending') {
      collectedAmount = onl.paymentType === 'Online Paid' ? onl.total : 0;
      outstandingAmount = onl.paymentType === 'COD' ? onl.total : 0;
      paymentStatus = onl.paymentType === 'Online Paid' ? 'Paid' : 'Pending';
    } else {
      collectedAmount = Math.max(0, onl.total - refundAmount);
      paymentStatus = refundAmount > 0 ? 'Refunded' : 'Paid';
    }

    const payments: SalesPaymentRecord[] =
      collectedAmount > 0 || refundAmount > 0
        ? [
            {
              id: `pay-${onl.id}`,
              orderNo: onl.orderNo,
              method,
              collectedAmount: onl.paymentType === 'Online Paid' || orderStatus === 'Completed' ? onl.total : 0,
              refundAmount,
              status: paymentStatus,
            },
          ]
        : [];

    orders.push({
      id: onl.id,
      orderNo: onl.orderNo,
      dateKey,
      createdAt: onl.createdAt,
      hour24,
      customerName: onl.customerName,
      customerPhone: onl.customerPhone,
      channel: orderType === 'Takeaway' ? 'Takeaway' : channel,
      orderType,
      itemsSummary: onl.itemsSummary,
      subtotal,
      tax,
      discount: 0,
      grossAmount: onl.total,
      netAmount: onl.total,
      refundAmount,
      collectedAmount,
      outstandingAmount,
      paymentMethodLabel: onl.paymentType,
      paymentStatus,
      orderStatus,
      payments,
      isRecognizedSale,
    });
  }

  // 3. Standalone refunds not tied to listed orders (e.g., older bill IND-4804)
  for (const r of INITIAL_OUTLET_REFUNDS) {
    if (r.outletId !== outletId) continue;
    if (seenRefs.has(r.billNo)) continue;
    seenRefs.add(r.billNo);
    const dateKey = parseRecordDateKey(r.requestedAt) ?? '2026-12-11';
    const hour24 = extractHour24(r.requestedAt);
    const method = mapPaymentMode(r.mode);

    orders.push({
      id: r.id,
      orderNo: r.billNo,
      dateKey,
      createdAt: r.requestedAt,
      hour24,
      customerName: r.customerName,
      customerPhone: '—',
      channel: r.customerName.toLowerCase().includes('swiggy')
        ? 'Swiggy'
        : r.customerName.toLowerCase().includes('zomato')
        ? 'Zomato'
        : 'Dine-in',
      orderType: r.customerName.toLowerCase().includes('swiggy') ||
        r.customerName.toLowerCase().includes('zomato')
        ? 'Delivery'
        : 'Dine In',
      itemsSummary: r.reason,
      subtotal: r.amount,
      tax: 0,
      discount: 0,
      grossAmount: r.amount,
      netAmount: 0,
      refundAmount: r.amount,
      collectedAmount: 0,
      outstandingAmount: 0,
      paymentMethodLabel: r.mode,
      paymentStatus: 'Refunded',
      orderStatus: 'Partially Refunded',
      payments: [
        {
          id: `pay-${r.id}`,
          orderNo: r.billNo,
          method,
          collectedAmount: 0,
          refundAmount: r.amount,
          status: 'Refunded',
        },
      ],
      isRecognizedSale: false,
    });
  }

  // 4. Add active Pending Live / KOT orders on Today if not yet billed
  const todayKey = '2026-12-14';
  const kots = [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS].filter(
    (k) => k.outletId === outletId
  );
  for (const kot of kots) {
    if (seenRefs.has(kot.orderNo) || kot.status === 'Cancelled' || kot.status === 'Served') {
      continue;
    }
    seenRefs.add(kot.orderNo);
    const { channel, orderType } = mapOutletChannel(kot.tableOrChannel);
    const outletMenuForKot = INITIAL_OUTLET_MENU_ITEMS.filter(
      (m) => m.outletId === outletId
    );
    const kotSubtotal = kot.items.reduce((sum, entry) => {
      const matched = outletMenuForKot.find(
        (m) => normalizeDishToken(m.name) === normalizeDishToken(entry.name)
      );
      return sum + (matched ? matched.price * entry.qty : 0);
    }, 0);
    const kotTax = Number((kotSubtotal * 0.05).toFixed(2));
    const kotGross = Number((kotSubtotal + kotTax).toFixed(2));
    orders.push({
      id: kot.id,
      orderNo: kot.orderNo,
      dateKey: todayKey,
      createdAt: `14 Dec, ${kot.createdAt}`,
      hour24: extractHour24(kot.createdAt),
      customerName: kot.tableOrChannel,
      customerPhone: 'Live Kitchen Order',
      channel,
      orderType,
      itemsSummary: kot.items.map((i) => `${i.qty}x ${i.name}`).join(', '),
      subtotal: kotSubtotal,
      tax: kotTax,
      discount: 0,
      grossAmount: kotGross,
      netAmount: kotGross,
      refundAmount: 0,
      collectedAmount: 0,
      outstandingAmount: kotGross,
      paymentMethodLabel: 'Pending Settlement',
      paymentStatus: 'Pending',
      orderStatus: 'Pending',
      payments: [],
      isRecognizedSale: false,
    });
  }

  for (const live of LIVE_ORDERS) {
    if (live.outletId !== outletId) continue;
    if (seenRefs.has(live.kotNumber)) continue;
    seenRefs.add(live.kotNumber);
    orders.push({
      id: live.id,
      orderNo: live.kotNumber,
      dateKey: todayKey,
      createdAt: '14 Dec (Active)',
      hour24: 12,
      customerName: live.customerOrTable,
      customerPhone: 'Live Order',
      channel:
        live.channel === 'Delivery'
          ? 'Direct Delivery'
          : live.channel === 'Pick Up'
          ? 'Takeaway'
          : 'Dine-in',
      orderType:
        live.channel === 'Delivery'
          ? 'Delivery'
          : live.channel === 'Pick Up'
          ? 'Takeaway'
          : 'Dine In',
      itemsSummary: live.itemsSummary,
      subtotal: live.amount,
      tax: 0,
      discount: 0,
      grossAmount: live.amount,
      netAmount: live.amount,
      refundAmount: 0,
      collectedAmount: 0,
      outstandingAmount: live.amount,
      paymentMethodLabel: 'Pending Settlement',
      paymentStatus: 'Pending',
      orderStatus: 'Pending',
      payments: [],
      isRecognizedSale: false,
    });
  }

  return orders.sort(
    (a, b) =>
      b.dateKey.localeCompare(a.dateKey) || b.hour24 - a.hour24
  );
}

function formatShortDateLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  });
}

function buildTrendSeries(
  currentOrders: NormalizedSalesOrder[],
  prevOrders: NormalizedSalesOrder[],
  window: DateRangeWindow,
  interval: SalesChartInterval
): SalesTrendBucket[] {
  const recognizedCurrent = currentOrders.filter((o) => o.isRecognizedSale);
  const recognizedPrev = prevOrders.filter((o) => o.isRecognizedSale);

  if (interval === 'monthly') {
    const rev = Number(
      recognizedCurrent.reduce((s, o) => s + o.netAmount, 0).toFixed(2)
    );
    const prevRev = Number(
      recognizedPrev.reduce((s, o) => s + o.netAmount, 0).toFixed(2)
    );
    const cnt = recognizedCurrent.length;
    const prevCnt = recognizedPrev.length;
    const monthLabel = `${window.startDateKey.slice(0, 7)}`;
    return [
      {
        key: monthLabel,
        label: monthLabel,
        revenue: rev,
        orders: cnt,
        aov: cnt > 0 ? Math.round(rev / cnt) : 0,
        prevRevenue: prevRev,
        prevOrders: prevCnt,
        prevAov: prevCnt > 0 ? Math.round(prevRev / prevCnt) : 0,
      },
    ];
  }

  if (interval === 'weekly') {
    const buckets: SalesTrendBucket[] = [];
    for (let offset = 0; offset < window.daysCount; offset += 7) {
      const wStart = addDaysKey(window.startDateKey, offset);
      const wEnd = addDaysKey(
        window.startDateKey,
        Math.min(window.daysCount - 1, offset + 6)
      );
      const matchCur = recognizedCurrent.filter(
        (o) => o.dateKey >= wStart && o.dateKey <= wEnd
      );
      const rev = Number(
        matchCur.reduce((s, o) => s + o.netAmount, 0).toFixed(2)
      );
      const cnt = matchCur.length;

      const prevTotalRev = Number(
        recognizedPrev.reduce((s, o) => s + o.netAmount, 0).toFixed(2)
      );
      const prevCnt = recognizedPrev.length;
      const numWeeks = Math.max(1, Math.ceil(window.daysCount / 7));

      buckets.push({
        key: wStart,
        label: `${formatShortDateLabel(wStart)}–${formatShortDateLabel(wEnd)}`,
        revenue: rev,
        orders: cnt,
        aov: cnt > 0 ? Math.round(rev / cnt) : 0,
        prevRevenue: Number((prevTotalRev / numWeeks).toFixed(2)),
        prevOrders: Math.round(prevCnt / numWeeks),
        prevAov: prevCnt > 0 ? Math.round(prevTotalRev / prevCnt) : 0,
      });
    }
    return buckets;
  }

  // Daily interval across the window (capped cleanly at 31 days)
  const dayCount = Math.min(31, window.daysCount);
  const prevWindow = getPreviousWindow(window);
  const buckets: SalesTrendBucket[] = [];

  for (let i = 0; i < dayCount; i += 1) {
    const dayKey = addDaysKey(window.startDateKey, i);
    const prevDayKey = addDaysKey(prevWindow.startDateKey, i);
    const dayOrders = recognizedCurrent.filter((o) => o.dateKey === dayKey);
    const prevDayOrders = recognizedPrev.filter((o) => o.dateKey === prevDayKey);

    const rev = Number(
      dayOrders.reduce((s, o) => s + o.netAmount, 0).toFixed(2)
    );
    const cnt = dayOrders.length;
    const prevRev = Number(
      prevDayOrders.reduce((s, o) => s + o.netAmount, 0).toFixed(2)
    );
    const prevCnt = prevDayOrders.length;

    buckets.push({
      key: dayKey,
      label: formatShortDateLabel(dayKey),
      revenue: rev,
      orders: cnt,
      aov: cnt > 0 ? Math.round(rev / cnt) : 0,
      prevRevenue: prevRev,
      prevOrders: prevCnt,
      prevAov: prevCnt > 0 ? Math.round(prevRev / prevCnt) : 0,
    });
  }

  return buckets;
}

export async function fetchSalesOverviewSnapshot(
  params: FetchSalesOverviewParams
): Promise<SalesOverviewSnapshot> {
  const {
    outlet,
    dateRange,
    customStartDate,
    customEndDate,
    interval,
    now = new Date(),
  } = params;

  const outletId = outlet.id as SpecificOutletId;
  const dateWindow = getDateRangeWindow(
    dateRange,
    customStartDate,
    customEndDate,
    now
  );
  const previousWindow = getPreviousWindow(dateWindow);

  const allOutletOrders = collectOutletOrders(outletId);

  const inCurrentOrders = allOutletOrders.filter((o) =>
    isRecordInWindow(o.dateKey, dateWindow)
  );
  const inPrevOrders = allOutletOrders.filter((o) =>
    isRecordInWindow(o.dateKey, previousWindow)
  );

  // Financially recognized sales only (Cancelled and Pending orders are excluded)
  const recognizedCurrent = inCurrentOrders.filter((o) => o.isRecognizedSale);
  const recognizedPrev = inPrevOrders.filter((o) => o.isRecognizedSale);

  const grossSales = Number(
    recognizedCurrent.reduce((s, o) => s + o.grossAmount, 0).toFixed(2)
  );
  const totalDiscounts = Number(
    recognizedCurrent.reduce((s, o) => s + o.discount, 0).toFixed(2)
  );
  const netSales = Number(Math.max(0, grossSales - totalDiscounts).toFixed(2));
  const totalRefunds = Number(
    inCurrentOrders.reduce((s, o) => s + o.refundAmount, 0).toFixed(2)
  );

  const prevNetSales = Number(
    recognizedPrev.reduce((s, o) => s + o.netAmount, 0).toFixed(2)
  );

  const completedOrdersCount = recognizedCurrent.length;
  const prevCompletedCount = recognizedPrev.length;
  const averageOrderValue =
    completedOrdersCount > 0 ? Math.round(netSales / completedOrdersCount) : 0;
  const prevAov =
    prevCompletedCount > 0 ? Math.round(prevNetSales / prevCompletedCount) : 0;

  const totalCollectedGross = Number(
    inCurrentOrders.reduce((s, o) => s + o.collectedAmount, 0).toFixed(2)
  );
  const netCollections = Number(
    (totalCollectedGross - totalRefunds).toFixed(2)
  );
  const outstandingAmount = Number(
    recognizedCurrent.reduce((s, o) => s + o.outstandingAmount, 0).toFixed(2)
  );

  // Customers (unique & known registered vs new)
  const customerSet = new Set<string>();
  const knownPhones = new Set(
    INITIAL_OUTLET_CUSTOMERS.filter((c) => c.outletId === outletId).map((c) =>
      c.phone.replace(/\s+/g, '')
    )
  );
  const newPhones = new Set<string>();

  for (const ord of recognizedCurrent) {
    const cleanPhone = ord.customerPhone.replace(/\s+/g, '');
    const key =
      cleanPhone && cleanPhone !== '—'
        ? cleanPhone
        : ord.customerName.toLowerCase();
    customerSet.add(key);
    if (cleanPhone && cleanPhone !== '—' && !knownPhones.has(cleanPhone)) {
      newPhones.add(cleanPhone);
    }
  }

  const kpis: SalesKpiSummary = {
    grossSales,
    netSales,
    salesComparison: computeComparison(
      netSales,
      prevNetSales,
      dateWindow.comparisonLabel
    ),
    completedOrders: completedOrdersCount,
    ordersComparison: computeComparison(
      completedOrdersCount,
      prevCompletedCount,
      dateWindow.comparisonLabel
    ),
    averageOrderValue,
    aovComparison: computeComparison(
      averageOrderValue,
      prevAov,
      dateWindow.comparisonLabel
    ),
    netCollections,
    totalCollectedGross,
    outstandingAmount,
    reconciliationLabel:
      outstandingAmount > 0 ? 'Pending Credit Dues' : 'Fully Reconciled',
    uniqueCustomers: customerSet.size,
    newCustomersCount: newPhones.size,
    totalDiscounts,
    totalRefunds,
  };

  // Trend Series + Highest/Lowest Sales Day
  const trendSeries = buildTrendSeries(
    inCurrentOrders,
    inPrevOrders,
    dateWindow,
    interval
  );

  const nonZeroDays = trendSeries.filter((d) => d.revenue > 0);
  const highestSalesDay =
    nonZeroDays.length > 0
      ? nonZeroDays.reduce((best, cur) =>
          cur.revenue > best.revenue ? cur : best
        )
      : null;
  const lowestSalesDay =
    nonZeroDays.length > 0
      ? nonZeroDays.reduce((low, cur) =>
          cur.revenue < low.revenue ? cur : low
        )
      : null;

  // Channel Breakdown (no double counting between Direct Delivery & Swiggy/Zomato)
  const channelsOrder: SalesChannelName[] = [
    'Dine-in',
    'Takeaway',
    'Direct Delivery',
    'Swiggy',
    'Zomato',
  ];
  const channelMap = new Map<
    SalesChannelName,
    { orders: number; revenue: number }
  >();
  for (const ch of channelsOrder) {
    channelMap.set(ch, { orders: 0, revenue: 0 });
  }
  for (const ord of recognizedCurrent) {
    const slot = channelMap.get(ord.channel)!;
    slot.orders += 1;
    slot.revenue = Number((slot.revenue + ord.netAmount).toFixed(2));
  }
  const totalChannelRev = Math.max(
    1,
    Array.from(channelMap.values()).reduce((s, c) => s + c.revenue, 0)
  );
  const channelBreakdown: SalesChannelMetricRow[] = channelsOrder.map((ch) => {
    const data = channelMap.get(ch)!;
    return {
      channel: ch,
      orders: data.orders,
      revenue: data.revenue,
      contributionPct:
        data.revenue > 0
          ? Number(((data.revenue / totalChannelRev) * 100).toFixed(1))
          : 0,
      aov: data.orders > 0 ? Math.round(data.revenue / data.orders) : 0,
    };
  });

  // Best Selling Items & Category-wise Sales using Menu Management catalog + categories
  const outletMenu = INITIAL_OUTLET_MENU_ITEMS.filter(
    (m) => m.outletId === outletId
  );
  const menuCatNames = INITIAL_OUTLET_MENU_CATEGORIES.filter(
    (c) => c.outletId === outletId
  ).map((c) => c.name);

  const itemAgg = new Map<string, Omit<BestSellingItemRow, 'id' | 'contributionPct'>>();
  const catAgg = new Map<
    string,
    { quantitySold: number; totalRevenue: number; itemKeys: Set<string> }
  >();

  for (const ord of recognizedCurrent) {
    const entries = parseItemSummaryEntries(ord.itemsSummary);
    const totalEntryQty = Math.max(
      1,
      entries.reduce((s, e) => s + e.qty, 0)
    );
    const discountFactor =
      ord.grossAmount > 0
        ? Math.max(0, (ord.grossAmount - ord.discount) / ord.grossAmount)
        : 1;
    const fallbackPerUnit = ord.netAmount / totalEntryQty;

    for (const entry of entries) {
      const cleanEntry = normalizeDishToken(entry.name);
      const matchedMenu = outletMenu.find((m) => {
        const cleanMenu = normalizeDishToken(m.name);
        return (
          cleanMenu === cleanEntry ||
          cleanMenu.includes(cleanEntry) ||
          cleanEntry.includes(cleanMenu)
        );
      });

      const canonicalName = matchedMenu?.name ?? entry.name;
      const category = matchedMenu?.category ?? 'Specials & Combos';
      const itemRev = Number(
        ((matchedMenu ? matchedMenu.price * entry.qty * discountFactor : fallbackPerUnit * entry.qty)).toFixed(2)
      );

      const itemKey = normalizeDishToken(canonicalName);
      const prevItem = itemAgg.get(itemKey);
      itemAgg.set(itemKey, {
        name: canonicalName,
        category,
        imageUrl: matchedMenu?.imageUrl,
        hasImage: matchedMenu?.hasImage ?? false,
        imageLabel: matchedMenu?.imageLabel,
        quantitySold: (prevItem?.quantitySold ?? 0) + entry.qty,
        totalRevenue: Number(((prevItem?.totalRevenue ?? 0) + itemRev).toFixed(2)),
      });

      const prevCat = catAgg.get(category) ?? {
        quantitySold: 0,
        totalRevenue: 0,
        itemKeys: new Set<string>(),
      };
      prevCat.quantitySold += entry.qty;
      prevCat.totalRevenue = Number((prevCat.totalRevenue + itemRev).toFixed(2));
      prevCat.itemKeys.add(itemKey);
      catAgg.set(category, prevCat);
    }
  }

  const totalItemRevenue = Math.max(
    1,
    Array.from(itemAgg.values()).reduce((s, i) => s + i.totalRevenue, 0)
  );
  const bestSellingItems: BestSellingItemRow[] = Array.from(
    itemAgg.entries()
  ).map(([key, item]) => ({
    id: `${outletId}-bsi-${key}`,
    ...item,
    contributionPct: Number(
      ((item.totalRevenue / totalItemRevenue) * 100).toFixed(1)
    ),
  }));

  const categorySales: CategorySalesMetricRow[] = Array.from(catAgg.entries())
    .map(([category, data]) => ({
      category,
      quantitySold: data.quantitySold,
      totalRevenue: data.totalRevenue,
      contributionPct: Number(
        ((data.totalRevenue / totalItemRevenue) * 100).toFixed(1)
      ),
      itemsCount: data.itemKeys.size,
    }))
    .sort((a, b) => b.totalRevenue - a.totalRevenue);

  const allCategoryNames = Array.from(
    new Set([...menuCatNames, ...categorySales.map((c) => c.category)])
  );

  // Payment Method Breakdown (from normalized Payment Records supporting split payments)
  const paymentBuckets: PaymentMethodMetricRow['method'][] = [
    'Cash',
    'UPI',
    'Card',
    'Online Payment',
    'Other',
  ];
  const payMap = new Map<
    PaymentMethodMetricRow['method'],
    { transactions: number; collectedAmount: number; refundAmount: number }
  >();
  for (const m of paymentBuckets) {
    payMap.set(m, { transactions: 0, collectedAmount: 0, refundAmount: 0 });
  }

  for (const ord of inCurrentOrders) {
    for (const p of ord.payments) {
      const bucket: PaymentMethodMetricRow['method'] =
        p.method === 'Credit / Due' ? 'Other' : p.method;
      const slot = payMap.get(bucket)!;
      slot.transactions += 1;
      slot.collectedAmount = Number(
        (slot.collectedAmount + p.collectedAmount).toFixed(2)
      );
      slot.refundAmount = Number(
        (slot.refundAmount + p.refundAmount).toFixed(2)
      );
    }
  }

  const positiveNetPayTotal = Math.max(
    1,
    Array.from(payMap.values()).reduce(
      (s, p) => s + Math.max(0, p.collectedAmount - p.refundAmount),
      0
    )
  );
  const paymentBreakdown: PaymentMethodMetricRow[] = paymentBuckets.map(
    (method) => {
      const data = payMap.get(method)!;
      const net = Number(
        (data.collectedAmount - data.refundAmount).toFixed(2)
      );
      return {
        method,
        transactions: data.transactions,
        collectedAmount: data.collectedAmount,
        refundAmount: data.refundAmount,
        netCollectedAmount: net,
        sharePct:
          net > 0 ? Number(((net / positiveNetPayTotal) * 100).toFixed(1)) : 0,
      };
    }
  );

  // Hourly Sales Analysis (Asia/Kolkata)
  const hourMap = new Map<number, { orders: number; revenue: number }>();
  for (let h = 0; h < 24; h += 1) {
    hourMap.set(h, { orders: 0, revenue: 0 });
  }
  for (const ord of recognizedCurrent) {
    const slot = hourMap.get(ord.hour24)!;
    slot.orders += 1;
    slot.revenue = Number((slot.revenue + ord.netAmount).toFixed(2));
  }
  const hourlyAnalysis: HourlySalesMetricRow[] = Array.from(
    hourMap.entries()
  ).map(([hour24, data]) => ({
    hour24,
    hourLabel: formatHourLabel(hour24),
    orders: data.orders,
    revenue: data.revenue,
    aov: data.orders > 0 ? Math.round(data.revenue / data.orders) : 0,
  }));

  const activeHours = hourlyAnalysis.filter((h) => h.orders > 0);
  const peakHour =
    activeHours.length > 0
      ? activeHours.reduce((best, h) => (h.revenue > best.revenue ? h : best))
      : null;
  const lowestActiveHour =
    activeHours.length > 0
      ? activeHours.reduce((low, h) => (h.revenue < low.revenue ? h : low))
      : null;

  // Order Status Summary (deduplicated)
  const completedCnt = inCurrentOrders.filter(
    (o) => o.orderStatus === 'Completed'
  ).length;
  const cancelledCnt = inCurrentOrders.filter(
    (o) => o.orderStatus === 'Cancelled'
  ).length;
  const refundedCnt = inCurrentOrders.filter(
    (o) =>
      o.orderStatus === 'Refunded' || o.orderStatus === 'Partially Refunded'
  ).length;
  const pendingCnt = inCurrentOrders.filter(
    (o) => o.orderStatus === 'Pending'
  ).length;
  const dueCnt = inCurrentOrders.filter(
    (o) => o.orderStatus === 'Due'
  ).length;

  const orderStatusSummary: OrderStatusSummaryItem[] = [
    {
      status: 'Completed Orders',
      count: completedCnt,
      targetRoute: 'outlet-pos-order-history',
      tone: 'success',
    },
    {
      status: 'Cancelled Orders',
      count: cancelledCnt,
      targetRoute: 'outlet-pos-cancelled-orders',
      tone: 'danger',
    },
    {
      status: 'Refunded / Partial',
      count: refundedCnt,
      targetRoute: 'outlet-pos-refunds',
      tone: 'warning',
    },
    {
      status: 'Pending / Active',
      count: pendingCnt,
      targetRoute: 'outlet-pos-live-orders',
      tone: 'neutral',
    },
    {
      status: 'Credit / Due Bills',
      count: dueCnt,
      targetRoute: 'outlet-pos-order-history',
      tone: 'warning',
    },
  ];

  const dataLimitations: string[] = [];
  if (!SUPABASE_DEPENDENCY_STATUS.availableInWorkspace) {
    dataLimitations.push(
      'Supabase client & database env vars are not configured; Sales Overview uses existing outlet-scoped repository order, refund, due, and menu datasets.'
    );
  }
  dataLimitations.push(
    'Multi-payment split leg table (order_payments) is not yet populated in local records; payments map 1:1 from order paymentMode & due settlement records without duplication.'
  );

  return {
    outletId,
    outletName: outlet.name,
    outletCode: outlet.outletCode,
    dateWindow,
    previousWindow,
    kpis,
    trendSeries,
    highestSalesDay: highestSalesDay
      ? { label: highestSalesDay.label, revenue: highestSalesDay.revenue }
      : null,
    lowestSalesDay: lowestSalesDay
      ? { label: lowestSalesDay.label, revenue: lowestSalesDay.revenue }
      : null,
    channelBreakdown,
    bestSellingItems,
    menuCategories: allCategoryNames,
    categorySales,
    paymentBreakdown,
    hourlyAnalysis,
    peakHour,
    lowestActiveHour,
    orderStatusSummary,
    recentTransactions: inCurrentOrders,
    dependencyStatus: SUPABASE_DEPENDENCY_STATUS,
    dataLimitations,
  };
}
