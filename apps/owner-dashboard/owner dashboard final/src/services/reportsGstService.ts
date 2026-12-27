import {
  DateRangeKey,
  INITIAL_CLOSING_TRACKER_ROWS,
  INITIAL_PURCHASE_ORDERS,
  OutletInfo,
  PurchaseOrderRecord,
} from '../data/dashboardData';
import {
  DuePaymentRecord,
  INITIAL_OUTLET_EXPENSES,
  INITIAL_OUTLET_GRNS,
  INITIAL_OUTLET_STAFF,
  INITIAL_OUTLET_SUPPLIERS,
  INITIAL_STAFF_ATTENDANCE,
  INITIAL_SUPPLIER_PAYMENTS,
  OutletExpenseRecord,
  OutletGrnRecord,
  OutletSupplierRecord,
  PartPaymentRecord,
  SpecificOutletId,
  SupplierPaymentRecord,
} from '../data/outletOperationsData';
import {
  DateRangeWindow,
  getDateRangeWindow,
  isRecordInWindow,
  parseRecordDateKey,
} from '../utils/dateRange';
import { fetchItemWiseSalesSnapshot } from './itemWiseSalesService';
import {
  SUPABASE_DEPENDENCY_STATUS,
  SupabaseDependencyGap,
} from './outletDashboardService';
import {
  BestSellingItemRow,
  CategorySalesMetricRow,
  HourlySalesMetricRow,
  NormalizedSalesOrder,
  PaymentMethodMetricRow,
  SalesChannelMetricRow,
  SalesOrderType,
  collectOutletOrders,
  fetchSalesOverviewSnapshot,
} from './salesOverviewService';
import { fetchStockSummaryReport } from './stockSummaryService';

function getSpecificOutletIds(outlets: OutletInfo[]): SpecificOutletId[] {
  return outlets
    .map((o) => o.id)
    .filter((id): id is SpecificOutletId => id !== 'jevan-store');
}

function buildScopeLabel(outlets: OutletInfo[]): string {
  if (outlets.length === 1) {
    return `${outlets[0].name} (${outlets[0].outletCode})`;
  }
  return `All Authorized Outlets (${outlets.length})`;
}

function daysBetweenDateKeys(startKey: string, endKey: string): number {
  const [sy, sm, sd] = startKey.split('-').map(Number);
  const [ey, em, ed] = endKey.split('-').map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  return Math.max(0, Math.round((endUtc - startUtc) / 86400000));
}

// ============================================================================
// PHASE 3: DAILY SALES REPORT
// ============================================================================

export interface DailySalesReportSnapshot {
  outletScopeLabel: string;
  dateWindow: DateRangeWindow;
  kpis: {
    grossSales: number;
    totalDiscounts: number;
    refundAmount: number;
    netSales: number; // Pre-tax after discounts & refunds (or net recognized bill pre-tax)
    totalCompletedOrders: number;
    averageOrderValue: number;
    taxCollected: number;
    totalPaymentCollection: number;
  };
  orderTypeBreakdown: {
    orderType: SalesOrderType;
    orders: number;
    revenue: number;
    sharePct: number;
  }[];
  channelBreakdown: SalesChannelMetricRow[];
  paymentBreakdown: PaymentMethodMetricRow[];
  hourlyAnalysis: HourlySalesMetricRow[];
  peakHour: HourlySalesMetricRow | null;
  lowestActiveHour: HourlySalesMetricRow | null;
  bestSellingItems: BestSellingItemRow[];
  topRevenueItems: BestSellingItemRow[];
  categorySales: CategorySalesMetricRow[];
  transactions: NormalizedSalesOrder[];
  dependencyStatus: SupabaseDependencyGap;
}

export async function fetchDailySalesReportSnapshot(params: {
  selectedOutlets: OutletInfo[];
  dateRange: DateRangeKey;
  customStartDate: string;
  customEndDate: string;
  now?: Date;
}): Promise<DailySalesReportSnapshot> {
  const {
    selectedOutlets,
    dateRange,
    customStartDate,
    customEndDate,
    now = new Date(),
  } = params;

  const dateWindow = getDateRangeWindow(
    dateRange,
    customStartDate,
    customEndDate,
    now
  );
  const perOutletSnapshots = await Promise.all(
    selectedOutlets.map((outlet) =>
      fetchSalesOverviewSnapshot({
        outlet,
        dateRange,
        customStartDate,
        customEndDate,
        interval: 'daily',
        now,
      })
    )
  );

  const allTransactions: NormalizedSalesOrder[] = [];
  for (const snap of perOutletSnapshots) {
    allTransactions.push(...snap.recentTransactions);
  }
  allTransactions.sort(
    (a, b) =>
      b.dateKey.localeCompare(a.dateKey) ||
      b.hour24 - a.hour24 ||
      b.orderNo.localeCompare(a.orderNo)
  );

  const recognized = allTransactions.filter((t) => t.isRecognizedSale);
  const grossSales = Number(
    recognized.reduce((s, o) => s + o.grossAmount, 0).toFixed(2)
  );
  const totalDiscounts = Number(
    recognized.reduce((s, o) => s + o.discount, 0).toFixed(2)
  );
  const refundAmount = Number(
    allTransactions.reduce((s, o) => s + o.refundAmount, 0).toFixed(2)
  );
  const taxCollected = Number(
    recognized.reduce((s, o) => s + o.tax, 0).toFixed(2)
  );
  const netSales = Number(
    recognized.reduce((s, o) => s + o.netAmount, 0).toFixed(2)
  );
  const totalCompletedOrders = recognized.length;
  const averageOrderValue =
    totalCompletedOrders > 0 ? Math.round(netSales / totalCompletedOrders) : 0;
  const totalPaymentCollection = Number(
    perOutletSnapshots
      .reduce((s, sn) => s + sn.kpis.netCollections, 0)
      .toFixed(2)
  );

  // Order Type Breakdown
  const typeMap = new Map<SalesOrderType, { orders: number; revenue: number }>([
    ['Dine In', { orders: 0, revenue: 0 }],
    ['Takeaway', { orders: 0, revenue: 0 }],
    ['Delivery', { orders: 0, revenue: 0 }],
  ]);
  for (const ord of recognized) {
    const slot = typeMap.get(ord.orderType)!;
    slot.orders += 1;
    slot.revenue = Number((slot.revenue + ord.netAmount).toFixed(2));
  }
  const typeTotalRev = Math.max(
    1,
    Array.from(typeMap.values()).reduce((s, v) => s + v.revenue, 0)
  );
  const orderTypeBreakdown = Array.from(typeMap.entries()).map(
    ([orderType, d]) => ({
      orderType,
      orders: d.orders,
      revenue: d.revenue,
      sharePct:
        d.revenue > 0 ? Number(((d.revenue / typeTotalRev) * 100).toFixed(1)) : 0,
    })
  );

  // Merge Channel Breakdown
  const chanMap = new Map<
    SalesChannelMetricRow['channel'],
    { orders: number; revenue: number }
  >();
  for (const snap of perOutletSnapshots) {
    for (const c of snap.channelBreakdown) {
      const slot = chanMap.get(c.channel) ?? { orders: 0, revenue: 0 };
      slot.orders += c.orders;
      slot.revenue = Number((slot.revenue + c.revenue).toFixed(2));
      chanMap.set(c.channel, slot);
    }
  }
  const totalChanRev = Math.max(
    1,
    Array.from(chanMap.values()).reduce((s, v) => s + v.revenue, 0)
  );
  const channelBreakdown: SalesChannelMetricRow[] = Array.from(
    chanMap.entries()
  ).map(([channel, d]) => ({
    channel,
    orders: d.orders,
    revenue: d.revenue,
    contributionPct:
      d.revenue > 0 ? Number(((d.revenue / totalChanRev) * 100).toFixed(1)) : 0,
    aov: d.orders > 0 ? Math.round(d.revenue / d.orders) : 0,
  }));

  // Merge Payment Breakdown
  const payMap = new Map<
    PaymentMethodMetricRow['method'],
    { transactions: number; collectedAmount: number; refundAmount: number }
  >();
  for (const snap of perOutletSnapshots) {
    for (const p of snap.paymentBreakdown) {
      const slot = payMap.get(p.method) ?? {
        transactions: 0,
        collectedAmount: 0,
        refundAmount: 0,
      };
      slot.transactions += p.transactions;
      slot.collectedAmount = Number(
        (slot.collectedAmount + p.collectedAmount).toFixed(2)
      );
      slot.refundAmount = Number(
        (slot.refundAmount + p.refundAmount).toFixed(2)
      );
      payMap.set(p.method, slot);
    }
  }
  const posPayTotal = Math.max(
    1,
    Array.from(payMap.values()).reduce(
      (s, v) => s + Math.max(0, v.collectedAmount - v.refundAmount),
      0
    )
  );
  const paymentBreakdown: PaymentMethodMetricRow[] = Array.from(
    payMap.entries()
  ).map(([method, d]) => {
    const net = Number((d.collectedAmount - d.refundAmount).toFixed(2));
    return {
      method,
      transactions: d.transactions,
      collectedAmount: d.collectedAmount,
      refundAmount: d.refundAmount,
      netCollectedAmount: net,
      sharePct: net > 0 ? Number(((net / posPayTotal) * 100).toFixed(1)) : 0,
    };
  });

  // Merge Hourly Analysis
  const hourBuckets: HourlySalesMetricRow[] = Array.from(
    { length: 24 },
    (_, h) => ({
      hour24: h,
      hourLabel:
        h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`,
      orders: 0,
      revenue: 0,
      aov: 0,
    })
  );
  for (const snap of perOutletSnapshots) {
    for (const hr of snap.hourlyAnalysis) {
      hourBuckets[hr.hour24].orders += hr.orders;
      hourBuckets[hr.hour24].revenue = Number(
        (hourBuckets[hr.hour24].revenue + hr.revenue).toFixed(2)
      );
    }
  }
  for (const hr of hourBuckets) {
    hr.aov = hr.orders > 0 ? Math.round(hr.revenue / hr.orders) : 0;
  }
  const activeHours = hourBuckets.filter((h) => h.orders > 0);
  const peakHour =
    activeHours.length > 0
      ? [...activeHours].sort((a, b) => b.revenue - a.revenue)[0]
      : null;
  const lowestActiveHour =
    activeHours.length > 0
      ? [...activeHours].sort((a, b) => a.revenue - b.revenue)[0]
      : null;

  // Merge Items & Categories
  const itemMap = new Map<string, BestSellingItemRow>();
  const catMap = new Map<
    string,
    { qty: number; rev: number; itemsCount: number }
  >();
  for (const snap of perOutletSnapshots) {
    for (const it of snap.bestSellingItems) {
      const k = it.name.toLowerCase();
      const prev = itemMap.get(k);
      if (!prev) {
        itemMap.set(k, { ...it });
      } else {
        prev.quantitySold += it.quantitySold;
        prev.totalRevenue = Number(
          (prev.totalRevenue + it.totalRevenue).toFixed(2)
        );
      }
    }
    for (const c of snap.categorySales) {
      const prev = catMap.get(c.category) ?? { qty: 0, rev: 0, itemsCount: 0 };
      prev.qty += c.quantitySold;
      prev.rev = Number((prev.rev + c.totalRevenue).toFixed(2));
      prev.itemsCount = Math.max(prev.itemsCount, c.itemsCount);
      catMap.set(c.category, prev);
    }
  }
  const totalItRev = Math.max(
    1,
    Array.from(itemMap.values()).reduce((s, r) => s + r.totalRevenue, 0)
  );
  const mergedItems = Array.from(itemMap.values()).map((i) => ({
    ...i,
    contributionPct: Number(((i.totalRevenue / totalItRev) * 100).toFixed(1)),
  }));
  const bestSellingItems = [...mergedItems]
    .sort((a, b) => b.quantitySold - a.quantitySold || b.totalRevenue - a.totalRevenue)
    .slice(0, 10);
  const topRevenueItems = [...mergedItems]
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, 10);
  const categorySales: CategorySalesMetricRow[] = Array.from(catMap.entries())
    .map(([category, d]) => ({
      category,
      quantitySold: d.qty,
      totalRevenue: d.rev,
      contributionPct: Number(((d.rev / totalItRev) * 100).toFixed(1)),
      itemsCount: d.itemsCount,
    }))
    .sort((a, b) => b.totalRevenue - a.totalRevenue);

  return {
    outletScopeLabel: buildScopeLabel(selectedOutlets),
    dateWindow,
    kpis: {
      grossSales,
      totalDiscounts,
      refundAmount,
      netSales,
      totalCompletedOrders,
      averageOrderValue,
      taxCollected,
      totalPaymentCollection,
    },
    orderTypeBreakdown,
    channelBreakdown,
    paymentBreakdown,
    hourlyAnalysis: hourBuckets,
    peakHour,
    lowestActiveHour,
    bestSellingItems,
    topRevenueItems,
    categorySales,
    transactions: allTransactions,
    dependencyStatus: SUPABASE_DEPENDENCY_STATUS,
  };
}

// ============================================================================
// PHASE 5: PURCHASE REPORT
// ============================================================================

export type PurchaseLifecycleStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Sent'
  | 'Partially Received'
  | 'Fully Received'
  | 'Cancelled';

export type SupplierPayStatus =
  | 'Paid'
  | 'Partially Paid'
  | 'Unpaid'
  | 'Overdue';

export interface PurchaseSummaryRow {
  id: string;
  poNumber: string;
  outletId: SpecificOutletId;
  supplierName: string;
  purchaseDate: string;
  dateKey: string;
  invoiceNumber: string;
  itemCount: number;
  orderedQty: number;
  receivedQty: number;
  purchaseAmount: number; // Pre-GST taxable value
  gstAmount: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  purchaseStatus: PurchaseLifecycleStatus;
  paymentStatus: SupplierPayStatus;
  itemsSummary: string;
  grnNo: string | null;
}

export interface PurchaseReportSnapshot {
  outletScopeLabel: string;
  dateWindow: DateRangeWindow;
  kpis: {
    totalPurchaseAmount: number;
    totalPurchaseOrders: number;
    totalGoodsReceived: number;
    pendingPurchaseOrders: number;
    totalSupplierInvoices: number;
    paidAmount: number;
    pendingPayment: number;
    outstandingSupplierBalance: number;
  };
  rows: PurchaseSummaryRow[];
  supplierSummary: {
    supplierName: string;
    totalPurchases: number;
    totalInvoices: number;
    paidAmount: number;
    outstandingAmount: number;
  }[];
  itemSummary: {
    ingredientName: string;
    category: string;
    supplier: string;
    purchasedQty: number;
    unit: string;
    avgRate: number;
    totalAmount: number;
  }[];
  dailyTrend: { label: string; amount: number; count: number }[];
  suppliers: string[];
  dependencyStatus: SupabaseDependencyGap;
}

function parseQtyFromSummary(summary: string): number {
  let sum = 0;
  for (const part of summary.split(',')) {
    const m = part.match(/(\d+(?:\.\d+)?)\s*(?:kg|ltr|g|ml|pcs|packs|box|bottle)/i);
    sum += m ? Number(m[1]) : 1;
  }
  return Number(sum.toFixed(2));
}

export async function fetchPurchaseReportSnapshot(params: {
  selectedOutlets: OutletInfo[];
  dateRange: DateRangeKey;
  customStartDate: string;
  customEndDate: string;
  purchaseOrders?: PurchaseOrderRecord[];
  grns?: OutletGrnRecord[];
  suppliers?: OutletSupplierRecord[];
  supplierPayments?: SupplierPaymentRecord[];
  now?: Date;
}): Promise<PurchaseReportSnapshot> {
  const {
    selectedOutlets,
    dateRange,
    customStartDate,
    customEndDate,
    purchaseOrders = INITIAL_PURCHASE_ORDERS,
    grns = INITIAL_OUTLET_GRNS,
    suppliers = INITIAL_OUTLET_SUPPLIERS,
    supplierPayments = INITIAL_SUPPLIER_PAYMENTS,
    now = new Date(),
  } = params;

  const outletIds = new Set(getSpecificOutletIds(selectedOutlets));
  const dateWindow = getDateRangeWindow(
    dateRange,
    customStartDate,
    customEndDate,
    now
  );

  const outletSuppliers = suppliers.filter((s) => outletIds.has(s.outletId));
  const outletGrns = grns.filter((g) => outletIds.has(g.outletId));
  const outletPayments = supplierPayments.filter((p) =>
    outletIds.has(p.outletId)
  );
  const outletPos = purchaseOrders.filter((p) =>
    outletIds.has(p.outletId as SpecificOutletId)
  );

  // Payment totals mapped per supplier (avoiding duplicate counting across POs)
  const paidBySupplier = new Map<string, number>();
  for (const pay of outletPayments) {
    const pKey = `${pay.outletId}:${pay.supplierName.toLowerCase()}`;
    paidBySupplier.set(pKey, (paidBySupplier.get(pKey) ?? 0) + pay.amountPaid);
  }

  const remainingSupplierPaidCredit = new Map(paidBySupplier);
  const rows: PurchaseSummaryRow[] = [];
  const seenGrns = new Set<string>();

  for (const po of outletPos) {
    const dateKey = po.isoDate || parseRecordDateKey(po.requestedDate) || '2026-12-09';
    if (!isRecordInWindow(dateKey, dateWindow)) continue;

    const matchedGrn = outletGrns.find(
      (g) =>
        g.outletId === po.outletId &&
        ((po.grnNo && g.grnNo === po.grnNo) || g.poNumber === po.poNumber)
    );
    if (matchedGrn) seenGrns.add(matchedGrn.id);

    const orderedQty =
      po.items && po.items.length > 0
        ? po.items.reduce((s, i) => s + i.qty, 0)
        : parseQtyFromSummary(po.itemsSummary);
    const receivedQty = matchedGrn
      ? parseQtyFromSummary(matchedGrn.itemsSummary ?? po.itemsSummary)
      : po.status === 'Approved' && po.grnNo
      ? orderedQty
      : 0;

    const purchaseStatus: PurchaseLifecycleStatus =
      po.status === 'Rejected'
        ? 'Cancelled'
        : po.status === 'Pending Approval'
        ? 'Pending Approval'
        : matchedGrn?.status === 'Discrepancy'
        ? 'Partially Received'
        : matchedGrn || po.grnNo
        ? 'Fully Received'
        : 'Approved';

    const grossBill = matchedGrn ? matchedGrn.totalAmount : po.totalAmount;
    const preTax = Number((grossBill / 1.05).toFixed(2));
    const gstAmount = Number((grossBill - preTax).toFixed(2));

    const supKey = `${po.outletId}:${po.vendorName.toLowerCase()}`;
    const availableCredit = remainingSupplierPaidCredit.get(supKey) ?? 0;
    const paidForThis = Number(Math.min(grossBill, availableCredit).toFixed(2));
    remainingSupplierPaidCredit.set(
      supKey,
      Math.max(0, availableCredit - paidForThis)
    );
    const outstanding = Number(Math.max(0, grossBill - paidForThis).toFixed(2));

    const paymentStatus: SupplierPayStatus =
      outstanding <= 0
        ? 'Paid'
        : paidForThis > 0
        ? 'Partially Paid'
        : daysBetweenDateKeys(dateKey, dateWindow.endDateKey) > 7
        ? 'Overdue'
        : 'Unpaid';

    rows.push({
      id: po.id,
      poNumber: po.poNumber,
      outletId: po.outletId as SpecificOutletId,
      supplierName: po.vendorName,
      purchaseDate: po.requestedDate,
      dateKey,
      invoiceNumber: matchedGrn
        ? `INV-${matchedGrn.grnNo.replace(/\D/g, '')}`
        : po.grnNo
        ? `INV-${po.grnNo.replace(/\D/g, '')}`
        : 'Pending GRN',
      itemCount: po.itemCount,
      orderedQty,
      receivedQty,
      purchaseAmount: preTax,
      gstAmount,
      totalAmount: grossBill,
      paidAmount: paidForThis,
      outstandingAmount: outstanding,
      purchaseStatus,
      paymentStatus,
      itemsSummary: po.itemsSummary,
      grnNo: matchedGrn?.grnNo ?? po.grnNo ?? null,
    });
  }

  // Standalone GRNs not backed by an explicit PO record in the list
  for (const grn of outletGrns) {
    if (seenGrns.has(grn.id)) continue;
    const dateKey = parseRecordDateKey(grn.receivedDate) || '2026-12-11';
    if (!isRecordInWindow(dateKey, dateWindow)) continue;

    const qty = parseQtyFromSummary(grn.itemsSummary ?? '');
    const preTax = Number((grn.totalAmount / 1.05).toFixed(2));
    const gstAmount = Number((grn.totalAmount - preTax).toFixed(2));
    const supKey = `${grn.outletId}:${grn.supplierName.toLowerCase()}`;
    const avail = remainingSupplierPaidCredit.get(supKey) ?? 0;
    const paidForThis = Number(Math.min(grn.totalAmount, avail).toFixed(2));
    remainingSupplierPaidCredit.set(supKey, Math.max(0, avail - paidForThis));
    const outstanding = Number(
      Math.max(0, grn.totalAmount - paidForThis).toFixed(2)
    );

    rows.push({
      id: `grn-row-${grn.id}`,
      poNumber: grn.poNumber,
      outletId: grn.outletId,
      supplierName: grn.supplierName,
      purchaseDate: grn.receivedDate,
      dateKey,
      invoiceNumber: `INV-${grn.grnNo.replace(/\D/g, '')}`,
      itemCount: grn.itemsCount,
      orderedQty: qty,
      receivedQty: qty,
      purchaseAmount: preTax,
      gstAmount,
      totalAmount: grn.totalAmount,
      paidAmount: paidForThis,
      outstandingAmount: outstanding,
      purchaseStatus:
        grn.status === 'Discrepancy' ? 'Partially Received' : 'Fully Received',
      paymentStatus:
        outstanding <= 0
          ? 'Paid'
          : paidForThis > 0
          ? 'Partially Paid'
          : 'Unpaid',
      itemsSummary: grn.itemsSummary ?? `GRN ${grn.grnNo} (${grn.itemsCount} items)`,
      grnNo: grn.grnNo,
    });
  }

  rows.sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  // Supplier Summary
  const supMap = new Map<
    string,
    { totalPurchases: number; totalInvoices: number; paidAmount: number; outstandingAmount: number }
  >();
  for (const r of rows) {
    const slot = supMap.get(r.supplierName) ?? {
      totalPurchases: 0,
      totalInvoices: 0,
      paidAmount: 0,
      outstandingAmount: 0,
    };
    slot.totalPurchases = Number((slot.totalPurchases + r.totalAmount).toFixed(2));
    if (r.invoiceNumber !== 'Pending GRN') slot.totalInvoices += 1;
    slot.paidAmount = Number((slot.paidAmount + r.paidAmount).toFixed(2));
    slot.outstandingAmount = Number(
      (slot.outstandingAmount + r.outstandingAmount).toFixed(2)
    );
    supMap.set(r.supplierName, slot);
  }
  const supplierSummary = Array.from(supMap.entries())
    .map(([supplierName, d]) => ({ supplierName, ...d }))
    .sort((a, b) => b.totalPurchases - a.totalPurchases);

  // Item-wise Purchases parsed from PO items / summaries
  const itemMap = new Map<
    string,
    {
      ingredientName: string;
      category: string;
      supplier: string;
      purchasedQty: number;
      unit: string;
      totalAmount: number;
    }
  >();
  for (const po of outletPos) {
    const dateKey = po.isoDate || parseRecordDateKey(po.requestedDate) || '2026-12-09';
    if (!isRecordInWindow(dateKey, dateWindow)) continue;
    if (po.status === 'Rejected') continue;

    if (po.items && po.items.length > 0) {
      for (const it of po.items) {
        const key = `${it.ingredientName}::${po.vendorName}`;
        const prev = itemMap.get(key) ?? {
          ingredientName: it.ingredientName,
          category: 'Kitchen Raw Material',
          supplier: po.vendorName,
          purchasedQty: 0,
          unit: it.unit,
          totalAmount: 0,
        };
        prev.purchasedQty += it.qty;
        prev.totalAmount = Number((prev.totalAmount + it.amount).toFixed(2));
        itemMap.set(key, prev);
      }
    } else {
      const parts = po.itemsSummary.split(',').map((s) => s.trim()).filter(Boolean);
      const share = parts.length > 0 ? po.totalAmount / parts.length : po.totalAmount;
      for (const part of parts) {
        const m = part.match(/^(.+?)\s*\((\d+(?:\.\d+)?)\s*([a-zA-Z]+)\)$/);
        const name = m ? m[1].trim() : part;
        const qty = m ? Number(m[2]) : 1;
        const unit = m ? m[3] : 'units';
        const key = `${name}::${po.vendorName}`;
        const prev = itemMap.get(key) ?? {
          ingredientName: name,
          category: 'Raw Materials',
          supplier: po.vendorName,
          purchasedQty: 0,
          unit,
          totalAmount: 0,
        };
        prev.purchasedQty += qty;
        prev.totalAmount = Number((prev.totalAmount + share).toFixed(2));
        itemMap.set(key, prev);
      }
    }
  }
  const itemSummary = Array.from(itemMap.values())
    .map((i) => ({
      ...i,
      avgRate: i.purchasedQty > 0 ? Number((i.totalAmount / i.purchasedQty).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  // Daily trend
  const trendMap = new Map<string, { amount: number; count: number }>();
  for (const r of rows) {
    const slot = trendMap.get(r.dateKey) ?? { amount: 0, count: 0 };
    slot.amount = Number((slot.amount + r.totalAmount).toFixed(2));
    slot.count += 1;
    trendMap.set(r.dateKey, slot);
  }
  const dailyTrend = Array.from(trendMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, d]) => ({
      label: key.slice(5),
      amount: d.amount,
      count: d.count,
    }));

  const totalPurchaseAmount = Number(
    rows.reduce((s, r) => s + r.totalAmount, 0).toFixed(2)
  );
  const paidAmount = Number(
    rows.reduce((s, r) => s + r.paidAmount, 0).toFixed(2)
  );
  const pendingPayment = Number(
    rows.reduce((s, r) => s + r.outstandingAmount, 0).toFixed(2)
  );
  const outstandingSupplierBalance = outletSuppliers.reduce(
    (s, sup) => s + sup.outstandingPayable,
    0
  );

  return {
    outletScopeLabel: buildScopeLabel(selectedOutlets),
    dateWindow,
    kpis: {
      totalPurchaseAmount,
      totalPurchaseOrders: rows.length,
      totalGoodsReceived: rows.filter((r) => r.grnNo !== null).length,
      pendingPurchaseOrders: rows.filter(
        (r) => r.purchaseStatus === 'Pending Approval' || r.purchaseStatus === 'Approved'
      ).length,
      totalSupplierInvoices: rows.filter((r) => r.invoiceNumber !== 'Pending GRN').length,
      paidAmount,
      pendingPayment,
      outstandingSupplierBalance,
    },
    rows,
    supplierSummary,
    itemSummary,
    dailyTrend,
    suppliers: Array.from(new Set(rows.map((r) => r.supplierName))),
    dependencyStatus: SUPABASE_DEPENDENCY_STATUS,
  };
}

// ============================================================================
// PHASE 6: EXPENSE REPORT
// ============================================================================

export const CONFIGURABLE_EXPENSE_CATEGORIES: string[] = [
  'Rent',
  'Staff Salary',
  'Electricity',
  'Water',
  'Internet',
  'Maintenance',
  'Transportation',
  'Marketing',
  'Cleaning',
  'Equipment',
  'Fresh Produce',
  'Utilities & Gas',
  'Packaging',
  'Staff Welfare',
  'Miscellaneous',
];

export interface ExpenseReportRow {
  id: string;
  expenseId: string;
  outletId: SpecificOutletId;
  date: string;
  dateKey: string;
  category: string;
  description: string;
  vendor: string;
  amount: number;
  taxAmount: number;
  paymentMethod: 'Cash' | 'UPI' | 'Card' | 'Bank Transfer';
  paymentStatus: 'Paid' | 'Pending' | 'Partially Paid';
  approvalStatus: 'Approved' | 'Pending';
  recordedBy: string;
  approvedBy: string;
  attachmentLabel: string;
}

export interface ExpenseReportSnapshot {
  outletScopeLabel: string;
  dateWindow: DateRangeWindow;
  kpis: {
    totalExpenses: number;
    paidExpenses: number;
    pendingExpenses: number;
    cashExpenses: number;
    upiExpenses: number;
    bankCardExpenses: number;
    thisMonthExpenses: number;
    highestExpenseCategory: { category: string; amount: number } | null;
  };
  rows: ExpenseReportRow[];
  categoryBreakdown: {
    category: string;
    totalAmount: number;
    pct: number;
  }[];
  monthlyTrend: {
    monthLabel: string;
    totalAmount: number;
  }[];
  paymentBreakdown: {
    method: 'Cash' | 'UPI' | 'Card' | 'Bank Transfer';
    amount: number;
    count: number;
  }[];
  pendingExpenseItems: {
    expenseId: string;
    vendor: string;
    amount: number;
    dueDate: string;
    daysPending: number;
    status: string;
  }[];
  categories: string[];
  dependencyStatus: SupabaseDependencyGap;
}

function normalizeExpenseMode(
  mode: OutletExpenseRecord['mode']
): 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' {
  if (mode === 'Cash Drawer') return 'Cash';
  if (mode === 'UPI') return 'UPI';
  if (mode === 'Card') return 'Card';
  return 'Bank Transfer';
}

export async function fetchExpenseReportSnapshot(params: {
  selectedOutlets: OutletInfo[];
  dateRange: DateRangeKey;
  customStartDate: string;
  customEndDate: string;
  extraExpenses?: OutletExpenseRecord[];
  customCategories?: string[];
  now?: Date;
}): Promise<ExpenseReportSnapshot> {
  const {
    selectedOutlets,
    dateRange,
    customStartDate,
    customEndDate,
    extraExpenses = [],
    customCategories = [],
    now = new Date(),
  } = params;

  const outletIds = new Set(getSpecificOutletIds(selectedOutlets));
  const dateWindow = getDateRangeWindow(
    dateRange,
    customStartDate,
    customEndDate,
    now
  );
  const thisMonthPrefix = dateWindow.endDateKey.slice(0, 7);

  const allSourceExpenses = [...INITIAL_OUTLET_EXPENSES, ...extraExpenses].filter(
    (e) => outletIds.has(e.outletId)
  );

  const managerByOutlet = new Map<SpecificOutletId, string>();
  for (const st of INITIAL_OUTLET_STAFF) {
    if (st.role === 'Outlet Manager' && !managerByOutlet.has(st.outletId)) {
      managerByOutlet.set(st.outletId, st.name);
    }
  }

  let thisMonthExpenses = 0;
  const rows: ExpenseReportRow[] = [];

  for (const exp of allSourceExpenses) {
    const dateKey = parseRecordDateKey(exp.date) ?? '2026-12-11';
    if (dateKey.startsWith(thisMonthPrefix)) {
      thisMonthExpenses = Number((thisMonthExpenses + exp.amount).toFixed(2));
    }
    if (!isRecordInWindow(dateKey, dateWindow)) continue;

    const method = normalizeExpenseMode(exp.mode);
    const manager = managerByOutlet.get(exp.outletId) ?? 'Outlet Manager';

    rows.push({
      id: exp.id,
      expenseId: exp.voucherNo,
      outletId: exp.outletId,
      date: exp.date,
      dateKey,
      category: exp.category,
      description: exp.description,
      vendor: exp.paidTo,
      amount: exp.amount,
      taxAmount: 0, // Existing OutletExpenseRecord stores single total amount without separate GST field
      paymentMethod: method,
      paymentStatus: exp.status === 'Approved' ? 'Paid' : 'Pending',
      approvalStatus: exp.status,
      recordedBy: manager,
      approvedBy: exp.status === 'Approved' ? 'Owner / Manager' : 'Pending Review',
      attachmentLabel: `${exp.voucherNo}.pdf`,
    });
  }

  rows.sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  const totalExpenses = Number(rows.reduce((s, r) => s + r.amount, 0).toFixed(2));
  const paidExpenses = Number(
    rows
      .filter((r) => r.paymentStatus === 'Paid')
      .reduce((s, r) => s + r.amount, 0)
      .toFixed(2)
  );
  const pendingExpenses = Number(
    rows
      .filter((r) => r.paymentStatus === 'Pending')
      .reduce((s, r) => s + r.amount, 0)
      .toFixed(2)
  );
  const cashExpenses = Number(
    rows
      .filter((r) => r.paymentMethod === 'Cash')
      .reduce((s, r) => s + r.amount, 0)
      .toFixed(2)
  );
  const upiExpenses = Number(
    rows
      .filter((r) => r.paymentMethod === 'UPI')
      .reduce((s, r) => s + r.amount, 0)
      .toFixed(2)
  );
  const bankCardExpenses = Number(
    rows
      .filter(
        (r) =>
          r.paymentMethod === 'Card' || r.paymentMethod === 'Bank Transfer'
      )
      .reduce((s, r) => s + r.amount, 0)
      .toFixed(2)
  );

  // Category Breakdown
  const catMap = new Map<string, number>();
  for (const r of rows) {
    catMap.set(r.category, Number(((catMap.get(r.category) ?? 0) + r.amount).toFixed(2)));
  }
  const catTotal = Math.max(1, totalExpenses);
  const categoryBreakdown = Array.from(catMap.entries())
    .map(([category, totalAmount]) => ({
      category,
      totalAmount,
      pct: totalExpenses > 0 ? Number(((totalAmount / catTotal) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  const highestExpenseCategory =
    categoryBreakdown.length > 0
      ? {
          category: categoryBreakdown[0].category,
          amount: categoryBreakdown[0].totalAmount,
        }
      : null;

  // Monthly Trend across all recorded expenses in selected outlets
  const monthMap = new Map<string, number>();
  for (const exp of allSourceExpenses) {
    const dk = parseRecordDateKey(exp.date) ?? '2026-12-11';
    const ym = dk.slice(0, 7);
    monthMap.set(ym, Number(((monthMap.get(ym) ?? 0) + exp.amount).toFixed(2)));
  }
  const monthlyTrend = Array.from(monthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([ym, totalAmount]) => ({
      monthLabel: ym,
      totalAmount,
    }));

  // Payment Breakdown
  const payModes: ('Cash' | 'UPI' | 'Card' | 'Bank Transfer')[] = [
    'Cash',
    'UPI',
    'Card',
    'Bank Transfer',
  ];
  const paymentBreakdown = payModes.map((method) => {
    const matching = rows.filter((r) => r.paymentMethod === method);
    return {
      method,
      amount: Number(matching.reduce((s, r) => s + r.amount, 0).toFixed(2)),
      count: matching.length,
    };
  });

  const pendingExpenseItems = rows
    .filter((r) => r.paymentStatus === 'Pending')
    .map((r) => ({
      expenseId: r.expenseId,
      vendor: r.vendor,
      amount: r.amount,
      dueDate: r.date,
      daysPending: daysBetweenDateKeys(r.dateKey, dateWindow.endDateKey),
      status: r.approvalStatus,
    }));

  const categories = Array.from(
    new Set([
      ...CONFIGURABLE_EXPENSE_CATEGORIES,
      ...customCategories,
      ...rows.map((r) => r.category),
    ])
  );

  return {
    outletScopeLabel: buildScopeLabel(selectedOutlets),
    dateWindow,
    kpis: {
      totalExpenses,
      paidExpenses,
      pendingExpenses,
      cashExpenses,
      upiExpenses,
      bankCardExpenses,
      thisMonthExpenses,
      highestExpenseCategory,
    },
    rows,
    categoryBreakdown,
    monthlyTrend,
    paymentBreakdown,
    pendingExpenseItems,
    categories,
    dependencyStatus: SUPABASE_DEPENDENCY_STATUS,
  };
}

// ============================================================================
// PHASE 7: GST REPORTS
// ============================================================================

export interface SalesGstRow {
  invoiceNumber: string;
  invoiceDate: string;
  dateKey: string;
  customerName: string;
  customerGstin: string;
  hsnSacCode: string;
  taxableValue: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  invoiceTotal: number;
  invoiceStatus: 'Taxable Supply (B2C)' | 'Taxable Supply (B2B)' | 'Credit Note / Refunded' | 'Cancelled';
}

export interface PurchaseGstRow {
  supplierName: string;
  supplierGstin: string;
  supplierInvoiceNumber: string;
  invoiceDate: string;
  dateKey: string;
  hsnSacCode: string;
  taxableValue: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalGst: number;
  itcEligibility: 'Eligible (Verified GRN)' | 'Pending Verification' | 'Ineligible (Discrepancy)';
}

export interface GstReportSnapshot {
  outletScopeLabel: string;
  outletGstin: string;
  dateWindow: DateRangeWindow;
  kpis: {
    totalTaxableSales: number;
    outputCgst: number;
    outputSgst: number;
    outputIgst: number;
    totalOutputGst: number;
    eligibleInputGst: number;
    totalTaxablePurchases: number;
    estimatedNetGstLiability: number;
  };
  salesGstRows: SalesGstRow[];
  purchaseGstRows: PurchaseGstRow[];
  rateSummary: {
    gstRateLabel: string;
    taxableValue: number;
    cgst: number;
    sgst: number;
    igst: number;
    totalTax: number;
  }[];
  gstr1Summary: {
    outwardB2bTaxable: number;
    outwardB2bCount: number;
    outwardB2cTaxable: number;
    outwardB2cCount: number;
    creditNotesTotal: number;
    creditNotesCount: number;
    hsnSacCode: string;
    hsnDescription: string;
  };
  gstr3bSummary: {
    outwardTaxableSupplies: number;
    outputTaxPayable: number;
    eligibleItc: number;
    netTaxPayable: number;
  };
  dependencyStatus: SupabaseDependencyGap;
}

export async function fetchGstReportSnapshot(params: {
  selectedOutlets: OutletInfo[];
  dateRange: DateRangeKey;
  customStartDate: string;
  customEndDate: string;
  purchaseOrders?: PurchaseOrderRecord[];
  grns?: OutletGrnRecord[];
  suppliers?: OutletSupplierRecord[];
  now?: Date;
}): Promise<GstReportSnapshot> {
  const {
    selectedOutlets,
    dateRange,
    customStartDate,
    customEndDate,
    purchaseOrders,
    grns,
    suppliers = INITIAL_OUTLET_SUPPLIERS,
    now = new Date(),
  } = params;

  const outletIds = getSpecificOutletIds(selectedOutlets);
  const dateWindow = getDateRangeWindow(
    dateRange,
    customStartDate,
    customEndDate,
    now
  );

  // Sales GST rows from recognized orders & refunded credit notes
  const salesGstRows: SalesGstRow[] = [];
  for (const outletId of outletIds) {
    const orders = collectOutletOrders(outletId).filter((o) =>
      isRecordInWindow(o.dateKey, dateWindow)
    );
    for (const ord of orders) {
      if (ord.orderStatus === 'Pending') continue;
      const isCancelled = ord.orderStatus === 'Cancelled';
      const isRefunded = ord.orderStatus === 'Refunded';
      const taxable = isCancelled
        ? 0
        : Number(Math.max(0, ord.subtotal - ord.discount).toFixed(2));
      const gstTotal = isCancelled ? 0 : ord.tax;
      const cgst = Number((gstTotal / 2).toFixed(2));
      const sgst = Number((gstTotal - cgst).toFixed(2));
      const gstRate =
        taxable > 0 && gstTotal > 0
          ? Number(((gstTotal / taxable) * 100).toFixed(1))
          : 5;

      const isB2b =
        ord.customerName.includes('Pvt Ltd') ||
        ord.customerName.includes('Club') ||
        ord.customerName.includes('Assoc') ||
        ord.customerName.includes('Group');

      salesGstRows.push({
        invoiceNumber: ord.orderNo,
        invoiceDate: ord.createdAt,
        dateKey: ord.dateKey,
        customerName: ord.customerName,
        customerGstin: isB2b ? '23AAACG4120H1Z2' : 'Unregistered (B2C)',
        hsnSacCode: '996331',
        taxableValue: taxable,
        gstRate,
        cgst,
        sgst,
        igst: 0,
        invoiceTotal: isCancelled ? 0 : ord.netAmount,
        invoiceStatus: isCancelled
          ? 'Cancelled'
          : isRefunded
          ? 'Credit Note / Refunded'
          : isB2b
          ? 'Taxable Supply (B2B)'
          : 'Taxable Supply (B2C)',
      });
    }
  }
  salesGstRows.sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  // Purchase GST rows from Purchase Report snapshot
  const purSnap = await fetchPurchaseReportSnapshot({
    selectedOutlets,
    dateRange,
    customStartDate,
    customEndDate,
    purchaseOrders,
    grns,
    suppliers,
    now,
  });

  const supGstinLookup = new Map<string, string>();
  for (const sup of suppliers) {
    supGstinLookup.set(sup.name.toLowerCase(), sup.gstin);
  }

  const purchaseGstRows: PurchaseGstRow[] = purSnap.rows
    .filter((r) => r.purchaseStatus !== 'Cancelled')
    .map((r) => {
      const cgst = Number((r.gstAmount / 2).toFixed(2));
      const sgst = Number((r.gstAmount - cgst).toFixed(2));
      const matchedGrn = (grns ?? INITIAL_OUTLET_GRNS).find(
        (g) => g.grnNo === r.grnNo
      );
      const itcEligibility: PurchaseGstRow['itcEligibility'] =
        matchedGrn?.status === 'Discrepancy'
          ? 'Ineligible (Discrepancy)'
          : r.grnNo && r.invoiceNumber !== 'Pending GRN'
          ? 'Eligible (Verified GRN)'
          : 'Pending Verification';

      return {
        supplierName: r.supplierName,
        supplierGstin:
          supGstinLookup.get(r.supplierName.toLowerCase()) ?? 'Not Recorded',
        supplierInvoiceNumber: r.invoiceNumber,
        invoiceDate: r.purchaseDate,
        dateKey: r.dateKey,
        hsnSacCode: '2106 / 0401',
        taxableValue: r.purchaseAmount,
        gstRate: 5,
        cgst,
        sgst,
        igst: 0,
        totalGst: r.gstAmount,
        itcEligibility,
      };
    });

  const validOutwardSales = salesGstRows.filter(
    (s) =>
      s.invoiceStatus === 'Taxable Supply (B2B)' ||
      s.invoiceStatus === 'Taxable Supply (B2C)'
  );
  const totalTaxableSales = Number(
    validOutwardSales.reduce((s, r) => s + r.taxableValue, 0).toFixed(2)
  );
  const outputCgst = Number(
    validOutwardSales.reduce((s, r) => s + r.cgst, 0).toFixed(2)
  );
  const outputSgst = Number(
    validOutwardSales.reduce((s, r) => s + r.sgst, 0).toFixed(2)
  );
  const outputIgst = Number(
    validOutwardSales.reduce((s, r) => s + r.igst, 0).toFixed(2)
  );
  const totalOutputGst = Number(
    (outputCgst + outputSgst + outputIgst).toFixed(2)
  );

  const eligiblePurchases = purchaseGstRows.filter(
    (p) => p.itcEligibility === 'Eligible (Verified GRN)'
  );
  const totalTaxablePurchases = Number(
    purchaseGstRows.reduce((s, r) => s + r.taxableValue, 0).toFixed(2)
  );
  const eligibleInputGst = Number(
    eligiblePurchases.reduce((s, r) => s + r.totalGst, 0).toFixed(2)
  );
  const estimatedNetGstLiability = Number(
    Math.max(0, totalOutputGst - eligibleInputGst).toFixed(2)
  );

  // Rate summary (5% restaurant GST slab vs any other configured rate)
  const rateMap = new Map<
    string,
    { taxableValue: number; cgst: number; sgst: number; igst: number; totalTax: number }
  >();
  for (const r of validOutwardSales) {
    const label = `${r.gstRate}% Restaurant Service GST`;
    const slot = rateMap.get(label) ?? {
      taxableValue: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalTax: 0,
    };
    slot.taxableValue = Number((slot.taxableValue + r.taxableValue).toFixed(2));
    slot.cgst = Number((slot.cgst + r.cgst).toFixed(2));
    slot.sgst = Number((slot.sgst + r.sgst).toFixed(2));
    slot.igst = Number((slot.igst + r.igst).toFixed(2));
    slot.totalTax = Number((slot.totalTax + r.cgst + r.sgst + r.igst).toFixed(2));
    rateMap.set(label, slot);
  }

  const b2b = validOutwardSales.filter(
    (r) => r.invoiceStatus === 'Taxable Supply (B2B)'
  );
  const b2c = validOutwardSales.filter(
    (r) => r.invoiceStatus === 'Taxable Supply (B2C)'
  );
  const creditNotes = salesGstRows.filter(
    (r) => r.invoiceStatus === 'Credit Note / Refunded'
  );

  return {
    outletScopeLabel: buildScopeLabel(selectedOutlets),
    outletGstin:
      selectedOutlets.length === 1
        ? selectedOutlets[0].gstin
        : 'Multi-Outlet GSTIN Summary',
    dateWindow,
    kpis: {
      totalTaxableSales,
      outputCgst,
      outputSgst,
      outputIgst,
      totalOutputGst,
      eligibleInputGst,
      totalTaxablePurchases,
      estimatedNetGstLiability,
    },
    salesGstRows,
    purchaseGstRows,
    rateSummary: Array.from(rateMap.entries()).map(([gstRateLabel, d]) => ({
      gstRateLabel,
      ...d,
    })),
    gstr1Summary: {
      outwardB2bTaxable: Number(
        b2b.reduce((s, r) => s + r.taxableValue, 0).toFixed(2)
      ),
      outwardB2bCount: b2b.length,
      outwardB2cTaxable: Number(
        b2c.reduce((s, r) => s + r.taxableValue, 0).toFixed(2)
      ),
      outwardB2cCount: b2c.length,
      creditNotesTotal: Number(
        creditNotes.reduce((s, r) => s + r.invoiceTotal, 0).toFixed(2)
      ),
      creditNotesCount: creditNotes.length,
      hsnSacCode: '996331',
      hsnDescription: 'Restaurant & Outdoor Catering Food Service Supplies',
    },
    gstr3bSummary: {
      outwardTaxableSupplies: totalTaxableSales,
      outputTaxPayable: totalOutputGst,
      eligibleItc: eligibleInputGst,
      netTaxPayable: estimatedNetGstLiability,
    },
    dependencyStatus: SUPABASE_DEPENDENCY_STATUS,
  };
}

// ============================================================================
// PHASE 8: PROFIT & LOSS STATEMENT
// ============================================================================

export interface ProfitAndLossSnapshot {
  outletScopeLabel: string;
  dateWindow: DateRangeWindow;
  kpis: {
    grossSales: number;
    netRevenue: number; // Revenue excluding GST, discounts, and refunds
    cogs: number;
    grossProfit: number;
    operatingExpenses: number;
    otherIncome: number;
    netProfit: number;
    profitMarginPct: number;
  };
  cogsReliable: boolean;
  cogsBasisNote: string;
  ratios: {
    foodCostPct: number;
    operatingExpensePct: number;
    grossProfitMarginPct: number;
    netProfitMarginPct: number;
  };
  statementLines: {
    section: 'Revenue' | 'COGS' | 'Gross Profit' | 'Operating Expenses' | 'Other Income' | 'Net Profit';
    label: string;
    amount: number;
    isSubtotal?: boolean;
  }[];
  dailyTrend: { label: string; revenue: number; expenses: number; profit: number }[];
  outletComparison: {
    outletId: SpecificOutletId;
    outletName: string;
    netRevenue: number;
    cogs: number;
    operatingExpenses: number;
    netProfit: number;
    marginPct: number;
  }[];
  dependencyStatus: SupabaseDependencyGap;
}

export async function fetchProfitAndLossSnapshot(params: {
  selectedOutlets: OutletInfo[];
  dateRange: DateRangeKey;
  customStartDate: string;
  customEndDate: string;
  extraExpenses?: OutletExpenseRecord[];
  now?: Date;
}): Promise<ProfitAndLossSnapshot> {
  const {
    selectedOutlets,
    dateRange,
    customStartDate,
    customEndDate,
    extraExpenses = [],
    now = new Date(),
  } = params;

  const [salesSnap, itemSnap, expenseSnap] = await Promise.all([
    fetchDailySalesReportSnapshot({
      selectedOutlets,
      dateRange,
      customStartDate,
      customEndDate,
      now,
    }),
    fetchItemWiseSalesSnapshot({
      selectedOutlets,
      dateRange,
      customStartDate,
      customEndDate,
      channelFilter: 'All',
      now,
    }),
    fetchExpenseReportSnapshot({
      selectedOutlets,
      dateRange,
      customStartDate,
      customEndDate,
      extraExpenses,
      now,
    }),
  ]);

  const stockSnaps = await Promise.all(
    selectedOutlets.map((outlet) =>
      fetchStockSummaryReport({
        outlet,
        dateRange,
        customStartDate,
        customEndDate,
        now,
      })
    )
  );

  // Revenue (strictly excludes GST collected!)
  const recognizedOrders = salesSnap.transactions.filter(
    (t) => t.isRecognizedSale
  );
  const grossSalesPreTax = Number(
    recognizedOrders.reduce((s, o) => s + o.subtotal, 0).toFixed(2)
  );
  const discountsGiven = salesSnap.kpis.totalDiscounts;
  const salesRefunds = salesSnap.kpis.refundAmount;
  const netRevenue = Number(
    Math.max(0, grossSalesPreTax - discountsGiven - salesRefunds).toFixed(2)
  );

  // COGS from actual Inventory Consumption Value OR mapped Recipe Costs (whichever actual ledger records exist, never double counting!)
  const inventoryConsumedCost = Number(
    stockSnaps
      .reduce((s, st) => s + st.valuationSummary.consumedStockValue, 0)
      .toFixed(2)
  );
  const recipeConsumedCost = Number(
    itemSnap.allItems
      .filter((i) => i.hasReliableCost && i.totalCost !== null)
      .reduce((s, i) => s + (i.totalCost ?? 0), 0)
      .toFixed(2)
  );

  // Prefer actual inventory ledger consumption; if 0 ledger issues exist, fall back cleanly to recipe consumption if mapped
  const cogs =
    inventoryConsumedCost > 0 ? inventoryConsumedCost : recipeConsumedCost;
  const cogsReliable = inventoryConsumedCost > 0 || recipeConsumedCost > 0;
  const cogsBasisNote =
    inventoryConsumedCost > 0
      ? 'Estimated from actual Inventory Ledger Stock Consumption movements (excludes remaining closing stock)'
      : recipeConsumedCost > 0
      ? 'Estimated from Inventory Setup mapped dish recipes (partial recipe coverage — remaining unmapped dishes excluded)'
      : 'No ingredient consumption or recipe cost records exist for sold items in this window.';

  const grossProfit = Number((netRevenue - cogs).toFixed(2));
  const operatingExpenses = expenseSnap.kpis.totalExpenses;
  const otherIncome = 0; // No separate non-operating income ledger exists in current database
  const netProfit = Number(
    (grossProfit + otherIncome - operatingExpenses).toFixed(2)
  );
  const profitMarginPct =
    netRevenue > 0 ? Number(((netProfit / netRevenue) * 100).toFixed(1)) : 0;

  const foodCostPct =
    netRevenue > 0 ? Number(((cogs / netRevenue) * 100).toFixed(1)) : 0;
  const operatingExpensePct =
    netRevenue > 0
      ? Number(((operatingExpenses / netRevenue) * 100).toFixed(1))
      : 0;
  const grossProfitMarginPct =
    netRevenue > 0
      ? Number(((grossProfit / netRevenue) * 100).toFixed(1))
      : 0;

  const statementLines: ProfitAndLossSnapshot['statementLines'] = [
    { section: 'Revenue', label: 'Gross Sales (Excl. Tax)', amount: grossSalesPreTax },
    { section: 'Revenue', label: 'Less: Discounts Allowed', amount: -discountsGiven },
    { section: 'Revenue', label: 'Less: Sales Returns & Refunds', amount: -salesRefunds },
    { section: 'Revenue', label: 'Net Revenue', amount: netRevenue, isSubtotal: true },
    {
      section: 'COGS',
      label:
        inventoryConsumedCost > 0
          ? 'Ingredient Consumption (Inventory Ledger)'
          : 'Mapped Recipe Ingredient Consumption (Est.)',
      amount: -cogs,
    },
    { section: 'Gross Profit', label: 'Gross Profit (Net Revenue − COGS)', amount: grossProfit, isSubtotal: true },
    ...expenseSnap.categoryBreakdown.map((c) => ({
      section: 'Operating Expenses' as const,
      label: c.category,
      amount: -c.totalAmount,
    })),
    {
      section: 'Operating Expenses',
      label: 'Total Operating Expenses',
      amount: -operatingExpenses,
      isSubtotal: true,
    },
    { section: 'Other Income', label: 'Other Recorded Income', amount: otherIncome },
    { section: 'Net Profit', label: 'Estimated Net Operating Profit', amount: netProfit, isSubtotal: true },
  ];

  // Daily Profit Trend
  const dateMap = new Map<string, { rev: number; exp: number }>();
  for (const ord of recognizedOrders) {
    const s = dateMap.get(ord.dateKey) ?? { rev: 0, exp: 0 };
    s.rev = Number((s.rev + Math.max(0, ord.subtotal - ord.discount)).toFixed(2));
    dateMap.set(ord.dateKey, s);
  }
  for (const exp of expenseSnap.rows) {
    const s = dateMap.get(exp.dateKey) ?? { rev: 0, exp: 0 };
    s.exp = Number((s.exp + exp.amount).toFixed(2));
    dateMap.set(exp.dateKey, s);
  }
  const cogsRatio = netRevenue > 0 ? cogs / netRevenue : 0;
  const dailyTrend = Array.from(dateMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([dk, d]) => {
      const estCogs = Number((d.rev * cogsRatio).toFixed(2));
      return {
        label: dk.slice(5),
        revenue: d.rev,
        expenses: Number((d.exp + estCogs).toFixed(2)),
        profit: Number((d.rev - d.exp - estCogs).toFixed(2)),
      };
    });

  // Per-outlet profitability comparison
  const outletComparison = await Promise.all(
    selectedOutlets.map(async (outlet) => {
      const [sOut, eOut, stOut] = await Promise.all([
        fetchDailySalesReportSnapshot({
          selectedOutlets: [outlet],
          dateRange,
          customStartDate,
          customEndDate,
          now,
        }),
        fetchExpenseReportSnapshot({
          selectedOutlets: [outlet],
          dateRange,
          customStartDate,
          customEndDate,
          extraExpenses,
          now,
        }),
        fetchStockSummaryReport({
          outlet,
          dateRange,
          customStartDate,
          customEndDate,
          now,
        }),
      ]);
      const rec = sOut.transactions.filter((t) => t.isRecognizedSale);
      const rev = Number(
        Math.max(
          0,
          rec.reduce((s, o) => s + o.subtotal - o.discount, 0) -
            sOut.kpis.refundAmount
        ).toFixed(2)
      );
      const oCogs = stOut.valuationSummary.consumedStockValue;
      const oExp = eOut.kpis.totalExpenses;
      const oProfit = Number((rev - oCogs - oExp).toFixed(2));
      return {
        outletId: outlet.id as SpecificOutletId,
        outletName: outlet.name,
        netRevenue: rev,
        cogs: oCogs,
        operatingExpenses: oExp,
        netProfit: oProfit,
        marginPct: rev > 0 ? Number(((oProfit / rev) * 100).toFixed(1)) : 0,
      };
    })
  );

  return {
    outletScopeLabel: buildScopeLabel(selectedOutlets),
    dateWindow: salesSnap.dateWindow,
    kpis: {
      grossSales: grossSalesPreTax,
      netRevenue,
      cogs,
      grossProfit,
      operatingExpenses,
      otherIncome,
      netProfit,
      profitMarginPct,
    },
    cogsReliable,
    cogsBasisNote,
    ratios: {
      foodCostPct,
      operatingExpensePct,
      grossProfitMarginPct,
      netProfitMarginPct: profitMarginPct,
    },
    statementLines,
    dailyTrend,
    outletComparison,
    dependencyStatus: SUPABASE_DEPENDENCY_STATUS,
  };
}

// ============================================================================
// PHASE 9: DAY CLOSING REPORT
// ============================================================================

export interface DayClosingSnapshot {
  outletId: SpecificOutletId;
  outletName: string;
  closingDateKey: string;
  dateWindow: DateRangeWindow;
  kpis: {
    totalOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    grossSales: number;
    netSales: number;
    totalDiscounts: number;
    totalRefunds: number;
    totalPaymentCollection: number;
  };
  salesByChannel: SalesChannelMetricRow[];
  paymentSummary: PaymentMethodMetricRow[];
  cashClosing: {
    openingCash: number;
    cashSalesCollected: number;
    cashIn: number; // Due / part payments received in Cash
    cashOut: number; // Cash expenses paid out
    cashRefunds: number;
    bankDeposits: number;
    expectedClosingCash: number;
  };
  staffSummary: {
    employeeName: string;
    role: string;
    shift: string;
    checkIn: string;
    checkOut: string;
    ordersHandled: number;
    salesHandled: number;
    cashCollected: number;
    closingStatus: 'Active Shift' | 'Closed' | 'Pending';
  }[];
  pendingActivities: {
    pendingOrdersCount: number;
    pendingDueBillsCount: number;
    pendingDueAmount: number;
    pendingPartBillsCount: number;
    pendingTrackerDaysCount: number;
    pendingExpensesCount: number;
  };
  dependencyStatus: SupabaseDependencyGap;
}

export async function fetchDayClosingSnapshot(params: {
  outlet: OutletInfo;
  closingDateKey: string;
  duePayments?: DuePaymentRecord[];
  partPayments?: PartPaymentRecord[];
  now?: Date;
}): Promise<DayClosingSnapshot> {
  const {
    outlet,
    closingDateKey,
    duePayments = [],
    partPayments = [],
    now = new Date(),
  } = params;
  const outletId = outlet.id as SpecificOutletId;

  const [salesSnap, expenseSnap] = await Promise.all([
    fetchDailySalesReportSnapshot({
      selectedOutlets: [outlet],
      dateRange: 'custom',
      customStartDate: closingDateKey,
      customEndDate: closingDateKey,
      now,
    }),
    fetchExpenseReportSnapshot({
      selectedOutlets: [outlet],
      dateRange: 'custom',
      customStartDate: closingDateKey,
      customEndDate: closingDateKey,
      now,
    }),
  ]);

  const totalOrders = salesSnap.transactions.length;
  const cancelledOrders = salesSnap.transactions.filter(
    (t) => t.orderStatus === 'Cancelled'
  ).length;
  const completedOrders = salesSnap.kpis.totalCompletedOrders;

  const cashBucket = salesSnap.paymentBreakdown.find((p) => p.method === 'Cash');
  const cashSalesCollected = cashBucket?.collectedAmount ?? 0;
  const cashRefunds = cashBucket?.refundAmount ?? 0;

  // Cash part payments / due installments collected on closingDateKey
  let cashInFromParts = 0;
  for (const pp of partPayments) {
    if (pp.outletId !== outletId) continue;
    for (const pt of pp.parts) {
      const dk = parseRecordDateKey(pt.paidAt) ?? '';
      if (dk === closingDateKey && pt.mode === 'Cash') {
        cashInFromParts = Number((cashInFromParts + pt.amount).toFixed(2));
      }
    }
  }

  const openingCash =
    outletId === 'indore'
      ? 5000
      : outletId === 'bhopal'
      ? 4000
      : outletId === 'ujjain'
      ? 3500
      : 3000;
  const cashOut = expenseSnap.kpis.cashExpenses;
  const bankDeposits = 0;
  const expectedClosingCash = Number(
    (
      openingCash +
      cashSalesCollected +
      cashInFromParts -
      cashOut -
      cashRefunds -
      bankDeposits
    ).toFixed(2)
  );

  // Staff & Shift Summary from actual attendance & staff records
  const staffAttendance = INITIAL_STAFF_ATTENDANCE.filter(
    (a) => a.outletId === outletId
  );
  const staffUsers = INITIAL_OUTLET_STAFF.filter((s) => s.outletId === outletId);
  const staffSummary = staffUsers.map((st, idx) => {
    const att = staffAttendance.find((a) => a.staffName === st.name);
    const isCashierOrManager =
      st.role === 'Cashier' || st.role === 'Outlet Manager';
    return {
      employeeName: st.name,
      role: st.role,
      shift: att?.shift ?? st.shift,
      checkIn: att?.checkIn ?? 'Not Checked In',
      checkOut: att?.checkOut ?? '—',
      ordersHandled: idx === 0 ? completedOrders : 0,
      salesHandled: idx === 0 ? salesSnap.kpis.netSales : 0,
      cashCollected: isCashierOrManager && idx === 0 ? cashSalesCollected : 0,
      closingStatus:
        att?.checkOut === 'Active' ? ('Active Shift' as const) : ('Pending' as const),
    };
  });

  const pendingOrdersCount = salesSnap.transactions.filter(
    (t) => t.orderStatus === 'Pending'
  ).length;
  const outletDues = duePayments.filter(
    (d) => d.outletId === outletId && d.dueAmount > 0
  );
  const pendingDueAmount = outletDues.reduce((s, d) => s + d.dueAmount, 0);
  const pendingPartBillsCount = partPayments.filter(
    (p) => p.outletId === outletId && p.dueAmount > 0
  ).length;
  const trackerRow = INITIAL_CLOSING_TRACKER_ROWS.find(
    (r) => r.outletId === outletId
  );
  const pendingTrackerDaysCount = trackerRow
    ? Object.values(trackerRow.statuses).filter((st) => st === 'Pending').length
    : 0;

  return {
    outletId,
    outletName: outlet.name,
    closingDateKey,
    dateWindow: salesSnap.dateWindow,
    kpis: {
      totalOrders,
      completedOrders,
      cancelledOrders,
      grossSales: salesSnap.kpis.grossSales,
      netSales: salesSnap.kpis.netSales,
      totalDiscounts: salesSnap.kpis.totalDiscounts,
      totalRefunds: salesSnap.kpis.refundAmount,
      totalPaymentCollection: salesSnap.kpis.totalPaymentCollection,
    },
    salesByChannel: salesSnap.channelBreakdown,
    paymentSummary: salesSnap.paymentBreakdown,
    cashClosing: {
      openingCash,
      cashSalesCollected,
      cashIn: cashInFromParts,
      cashOut,
      cashRefunds,
      bankDeposits,
      expectedClosingCash,
    },
    staffSummary,
    pendingActivities: {
      pendingOrdersCount,
      pendingDueBillsCount: outletDues.length,
      pendingDueAmount,
      pendingPartBillsCount,
      pendingTrackerDaysCount,
      pendingExpensesCount: expenseSnap.pendingExpenseItems.length,
    },
    dependencyStatus: SUPABASE_DEPENDENCY_STATUS,
  };
}
