export type OutletId = 'all' | 'indore' | 'bhopal' | 'ujjain' | 'dewas' | 'jevan-store';

export type DateRangeKey =
  | 'today'
  | 'yesterday'
  | 'thisWeek'
  | 'last7'
  | 'last30'
  | 'thisMonth'
  | 'lastMonth'
  | 'custom';

export type ChartFilterKey = 'today' | '7days' | '30days' | 'custom';

export type VerificationStatus = 'verified' | 'pending' | 'required' | 'rejected';

export interface OutletInfo {
  id: Exclude<OutletId, 'all'>;
  outletCode: string;
  name: string;
  city: string;
  address: string;
  manager: string;
  phone: string;
  gstin: string;
  fssai: string;
  verificationStatus: VerificationStatus;
  verificationNote: string;
  verificationUpdatedAt: string;
  checks: {
    label: string;
    passed: boolean;
    detail: string;
  }[];
}

export interface SalesBreakdownRow {
  label: string;
  amount: number;
  isTotal?: boolean;
}

export interface SalesSnapshot {
  grossSell: number;
  grossChange: number;
  netSell: number;
  netChange: number;
  onlineSell: number;
  onlineChange: number;
  offlineSell: number;
  offlineChange: number;
  tax: number;
  taxChange: number;
  discount: number;
  discountChange: number;
  grossBreakdown: {
    coreAmount: number;
    discount: number;
    deliveryCharge: number;
    containerCharge: number;
    serviceCharge: number;
    tax: number;
    waivedOff: number;
    roundOff: number;
  };
  onlineBreakdown: {
    swiggy: number;
    zomato: number;
    directOnline: number;
  };
  offlineBreakdown: {
    dineIn: number;
    pickUp: number;
  };
}

export interface LiveOrderMetrics {
  dineIn: number;
  pickUp: number;
  delivery: number;
  totalOrders: number;
  running: {
    totalOrders: number;
    totalAmount: number;
    dineIn: number;
    pickUp: number;
    delivery: number;
  };
  pending: {
    totalOrders: number;
    totalAmount: number;
    inPreparation: number;
    waitingForPickup: number;
    outForDelivery: number;
  };
}

export interface LiveOrderItem {
  id: string;
  kotNumber: string;
  outletId: Exclude<OutletId, 'all'>;
  channel: 'Dine In' | 'Pick Up' | 'Delivery';
  stage: 'Running' | 'In Preparation' | 'Waiting For Pickup' | 'Out For Delivery';
  customerOrTable: string;
  itemsSummary: string;
  amount: number;
  elapsedMinutes: number;
  aggregator?: 'Zomato' | 'Swiggy' | 'Direct';
}

export interface RunningTableItem {
  id: string;
  outletId: Exclude<OutletId, 'all'>;
  tableName: string;
  area: string;
  amount: number;
  minutesLapsed: number;
  guests: number;
  kotCount: number;
  captain: string;
  itemsSummary: string;
}

export type OnlineAggregator = 'Zomato' | 'Swiggy' | 'Jungle Works';
export type OnlineOrderStatus = 'Delivered' | 'Preparing' | 'Accepted' | 'Cancelled';

export interface OnlineOrderRecord {
  id: string;
  orderNo: string;
  paymentType: 'Online Paid' | 'COD';
  outletId: Exclude<OutletId, 'all'>;
  aggregator: OnlineAggregator;
  orderType: 'Delivery' | 'Pick Up';
  riderName: string;
  riderPhone: string;
  riderState: string;
  customerName: string;
  customerPhone: string;
  otp: string;
  createdAt: string;
  receivedAt: string;
  acceptedAt: string;
  updatedAt: string;
  recordAgeHours: number;
  total: number;
  status: OnlineOrderStatus;
  itemsSummary: string;
}

export type StoreChannelKey =
  | 'home-website'
  | 'zomato'
  | 'swiggy'
  | 'jungle-works'
  | 'pickup-qr'
  | 'dinein-qr';

export interface StoreChannelConfig {
  key: StoreChannelKey;
  name: string;
  subtitle: string;
  badgeText: string;
  badgeBg: string;
  badgeColor: string;
  outlets: {
    outletId: Exclude<OutletId, 'all'>;
    storeCode: string;
    isOnline: boolean;
    menuSyncedAt: string;
    activeItems: number;
    outOfStockItems: number;
    avgPrepMins: number;
  }[];
}

export type InventoryCategory =
  | 'Dairy & Paneer'
  | 'Grains & Flours'
  | 'Spices & Oils'
  | 'Vegetables & Fresh'
  | 'Beverages & Packaging';

export interface InventoryStockItem {
  id: string;
  sku: string;
  name: string;
  category: InventoryCategory;
  outletId: Exclude<OutletId, 'all'>;
  unit: string;
  purchaseUnitFactor: number;
  openingStock: number;
  purchaseQty: number;
  excessQty: number;
  consumedQty: number;
  wastageQty: number;
  normalLossQty: number;
  transferQty: number;
  shortageQty: number;
  productionQty: number;
  closingStock: number;
  physicalClosing: number;
  parLevel: number;
  unitPrice: number;
}

export interface ClosingTrackerDayStatus {
  dateKey: string;
  dayLabel: string;
  dateLabel: string;
  isToday?: boolean;
}

export interface ClosingTrackerOutletRow {
  outletId: Exclude<OutletId, 'all'>;
  outletCode: string;
  outletDisplayName: string;
  statuses: Record<string, 'Updated' | 'Pending'>;
}

export type PurchaseOrderStatus = 'Pending Approval' | 'Approved' | 'Rejected';

export interface PurchaseOrderLineItem {
  ingredientName: string;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
}

export interface PurchaseOrderRecord {
  id: string;
  poNumber: string;
  outletId: Exclude<OutletId, 'all'>;
  vendorName: string;
  itemsSummary: string;
  itemCount: number;
  totalAmount: number;
  requestedBy: string;
  requestedDate: string;
  isoDate: string;
  expectedDelivery: string;
  status: PurchaseOrderStatus;
  items?: PurchaseOrderLineItem[];
  receivedAt?: string;
  grnNo?: string;
  notes?: string;
}

export interface PendingPurchaseAfterSaleItem {
  id: string;
  outletId: Exclude<OutletId, 'all'>;
  itemName: string;
  category: InventoryCategory;
  unit: string;
  soldDishesCount: number;
  autoDeductedQty: number;
  remainingStock: number;
  requiredQty: number;
  estimatedCost: number;
  isoDate: string;
  urgency: 'Critical' | 'High' | 'Medium';
  poRaised: boolean;
}

export interface SalesTrendPoint {
  label: string;
  sales: number;
  orders: number;
}

export interface DeviceRecord {
  id: string;
  outletId: Exclude<OutletId, 'all'>;
  deviceName: string;
  deviceId: string;
  mobileNumber: string;
  assignedUser: string;
  role: string;
  status: 'Active' | 'Inactive';
  lastActive: string;
  appVersion: string;
}

export type NotificationCategory =
  | 'order'
  | 'verification'
  | 'payment'
  | 'inventory'
  | 'system';

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  description: string;
  time: string;
  read: boolean;
  outletId: OutletId;
}

export const DATE_RANGE_OPTIONS: { key: DateRangeKey; label: string; comparisonLabel: string }[] = [
  { key: 'today', label: 'Today', comparisonLabel: 'vs yesterday' },
  { key: 'yesterday', label: 'Yesterday', comparisonLabel: 'vs day before' },
  { key: 'last7', label: 'Last 7 Days', comparisonLabel: 'vs prior 7 days' },
  { key: 'last30', label: 'Last 30 Days', comparisonLabel: 'vs prior 30 days' },
  { key: 'thisMonth', label: 'This Month', comparisonLabel: 'vs last month' },
  { key: 'lastMonth', label: 'Last Month', comparisonLabel: 'vs prior month' },
  { key: 'custom', label: 'Custom Range', comparisonLabel: 'vs selected period' },
];

export const OUTLET_DATE_RANGE_OPTIONS: {
  key: DateRangeKey;
  label: string;
  comparisonLabel: string;
}[] = [
  { key: 'today', label: 'Today', comparisonLabel: 'vs yesterday' },
  { key: 'yesterday', label: 'Yesterday', comparisonLabel: 'vs day before' },
  { key: 'last7', label: 'Last 7 Days', comparisonLabel: 'vs prior 7 days' },
  { key: 'last30', label: 'Last 30 Days', comparisonLabel: 'vs prior 30 days' },
  { key: 'thisMonth', label: 'This Month', comparisonLabel: 'vs previous month' },
  { key: 'lastMonth', label: 'Last Month', comparisonLabel: 'vs prior month' },
  { key: 'custom', label: 'Custom Range', comparisonLabel: 'vs previous period' },
];

export const OUTLETS: OutletInfo[] = [
  {
    id: 'indore',
    outletCode: '78619',
    name: 'Indore Outlet',
    city: 'Indore, MP',
    address: 'Plot 14, Vijay Nagar Square, Indore 452010',
    manager: 'Aarav Patel',
    phone: '+91 98260 44120',
    gstin: '23AAACJ4821K1Z5',
    fssai: '11423850001942',
    verificationStatus: 'verified',
    verificationNote: 'Your outlet is verified and active.',
    verificationUpdatedAt: 'Verified on 18 Nov 2026',
    checks: [
      { label: 'FSSAI License', passed: true, detail: 'Valid through Mar 2028' },
      { label: 'GSTIN Registration', passed: true, detail: 'Active — Regular Taxpayer' },
      { label: 'Bank Settlement Account', passed: true, detail: 'HDFC •••• 4912 verified' },
      { label: 'POS & Aggregator Sync', passed: true, detail: 'Zomato & Swiggy live' },
    ],
  },
  {
    id: 'bhopal',
    outletCode: '87029',
    name: 'Bhopal Outlet',
    city: 'Bhopal, MP',
    address: '28 Arera Colony, E-4 Sector, Bhopal 462016',
    manager: 'Neha Verma',
    phone: '+91 98261 78210',
    gstin: '23AAACJ4821K2Z3',
    fssai: '11423850002319',
    verificationStatus: 'verified',
    verificationNote: 'Your outlet is verified and active.',
    verificationUpdatedAt: 'Verified on 22 Nov 2026',
    checks: [
      { label: 'FSSAI License', passed: true, detail: 'Valid through Aug 2027' },
      { label: 'GSTIN Registration', passed: true, detail: 'Active — Regular Taxpayer' },
      { label: 'Bank Settlement Account', passed: true, detail: 'ICICI •••• 8820 verified' },
      { label: 'POS & Aggregator Sync', passed: true, detail: 'Zomato & Swiggy live' },
    ],
  },
  {
    id: 'ujjain',
    outletCode: '91044',
    name: 'Ujjain Outlet',
    city: 'Ujjain, MP',
    address: '92 Freeganj Tower Road, Ujjain 456010',
    manager: 'Karan Joshi',
    phone: '+91 98930 61209',
    gstin: '23AAACJ4821K3Z1',
    fssai: '11423850003105',
    verificationStatus: 'pending',
    verificationNote: 'Compliance documents submitted and currently under review.',
    verificationUpdatedAt: 'Submitted 2 days ago',
    checks: [
      { label: 'FSSAI License', passed: true, detail: 'Uploaded — validated' },
      { label: 'GSTIN Registration', passed: true, detail: 'Active — Regular Taxpayer' },
      { label: 'Bank Settlement Account', passed: false, detail: 'Penny-drop verification in progress' },
      { label: 'POS & Aggregator Sync', passed: true, detail: 'POS terminals active' },
    ],
  },
  {
    id: 'dewas',
    outletCode: '94112',
    name: 'Dewas Outlet',
    city: 'Dewas, MP',
    address: '5 AB Road, Civil Lines, Dewas 455001',
    manager: 'Priya Solanki',
    phone: '+91 97550 39811',
    gstin: '23AAACJ4821K4Z9',
    fssai: 'Pending Renewal',
    verificationStatus: 'required',
    verificationNote: 'Renewed FSSAI certificate required to continue online settlements.',
    verificationUpdatedAt: 'Action needed before 10 Dec 2026',
    checks: [
      { label: 'FSSAI License', passed: false, detail: 'Upload renewed certificate' },
      { label: 'GSTIN Registration', passed: true, detail: 'Active — Regular Taxpayer' },
      { label: 'Bank Settlement Account', passed: true, detail: 'SBI •••• 1104 verified' },
      { label: 'POS & Aggregator Sync', passed: false, detail: 'Aggregator payout paused' },
    ],
  },
];

// Base Today figures per outlet (sum across all 4 equals exact benchmark numbers)
const TODAY_OUTLET_SALES: Record<
  Exclude<OutletId, 'all' | 'jevan-store'>,
  Omit<SalesSnapshot, 'grossBreakdown' | 'onlineBreakdown' | 'offlineBreakdown'>
> = {
  indore: {
    grossSell: 94200,
    grossChange: 14.2,
    netSell: 89100,
    netChange: 12.1,
    onlineSell: 38400,
    onlineChange: 16.4,
    offlineSell: 50700,
    offlineChange: 9.8,
    tax: 7000,
    taxChange: 9.1,
    discount: 4780,
    discountChange: 4.8,
  },
  bhopal: {
    grossSell: 71800,
    grossChange: 11.8,
    netSell: 67900,
    netChange: 10.4,
    onlineSell: 28600,
    onlineChange: 13.5,
    offlineSell: 39300,
    offlineChange: 8.6,
    tax: 5330,
    taxChange: 7.9,
    discount: 3640,
    discountChange: 5.4,
  },
  ujjain: {
    grossSell: 46400,
    grossChange: 10.6,
    netSell: 43900,
    netChange: 9.4,
    onlineSell: 18200,
    onlineChange: 11.9,
    offlineSell: 25700,
    offlineChange: 8.1,
    tax: 3440,
    taxChange: 7.4,
    discount: 2350,
    discountChange: 5.2,
  },
  dewas: {
    grossSell: 33400,
    grossChange: 11.4,
    netSell: 31700,
    netChange: 9.8,
    onlineSell: 12800,
    onlineChange: 12.8,
    offlineSell: 18900,
    offlineChange: 8.9,
    tax: 2480,
    taxChange: 8.2,
    discount: 1680,
    discountChange: 4.9,
  },
};

const DATE_RANGE_MULTIPLIERS: Record<
  DateRangeKey,
  { factor: number; deltaShift: number; orderFactor: number }
> = {
  today: { factor: 1, deltaShift: 0, orderFactor: 1 },
  yesterday: { factor: 0.92, deltaShift: -2.1, orderFactor: 0.93 },
  thisWeek: { factor: 5.4, deltaShift: 1.5, orderFactor: 5.3 },
  last7: { factor: 6.65, deltaShift: 1.8, orderFactor: 6.5 },
  last30: { factor: 28.4, deltaShift: 3.1, orderFactor: 27.8 },
  thisMonth: { factor: 14.8, deltaShift: 2.4, orderFactor: 14.4 },
  lastMonth: { factor: 27.6, deltaShift: 2.1, orderFactor: 27.1 },
  custom: { factor: 4.2, deltaShift: 0.9, orderFactor: 4.1 },
};

export function getCustomRangeDays(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 4;
  const diffMs = Math.abs(end.getTime() - start.getTime());
  return Math.max(1, Math.min(90, Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1));
}

function buildDetailedSnapshot(
  core: Omit<SalesSnapshot, 'grossBreakdown' | 'onlineBreakdown' | 'offlineBreakdown'>
): SalesSnapshot {
  // Exact accounting math matching the 3-dot breakdown specifications:
  // Net Sales = Core Amount - Discount
  // Gross Sales = Core Amount - Discount + Delivery + Container + Service + Tax - Waived Off + Round Off
  const discount = Number(core.discount.toFixed(2));
  const netSell = Number(core.netSell.toFixed(2));
  const coreAmount = Number((netSell + discount).toFixed(2));

  const tax = Number(core.tax.toFixed(2));
  const deliveryCharge = Math.round(core.onlineSell * 0.012);
  const containerCharge = Math.round(core.onlineSell * 0.008);
  const serviceCharge = Math.round(core.offlineSell * 0.004);
  const waivedOff = Math.round(core.grossSell * 0.0015);

  const preRoundGross =
    netSell + deliveryCharge + containerCharge + serviceCharge + tax - waivedOff;
  // Adjust roundOff so Gross Sales matches core.grossSell cleanly
  const grossSell = Number(core.grossSell.toFixed(2));
  const roundOff = Number((grossSell - preRoundGross).toFixed(2));

  const swiggy = Math.round(core.onlineSell * 0.56);
  const zomato = Math.round(core.onlineSell * 0.36);
  const directOnline = Math.max(0, Math.round(core.onlineSell - swiggy - zomato));

  const dineIn = Math.round(core.offlineSell * 0.78);
  const pickUp = Math.max(0, Math.round(core.offlineSell - dineIn));

  return {
    ...core,
    grossBreakdown: {
      coreAmount,
      discount,
      deliveryCharge,
      containerCharge,
      serviceCharge,
      tax,
      waivedOff,
      roundOff,
    },
    onlineBreakdown: {
      swiggy,
      zomato,
      directOnline,
    },
    offlineBreakdown: {
      dineIn,
      pickUp,
    },
  };
}

export function getSalesSnapshot(
  outletId: OutletId,
  dateRange: DateRangeKey,
  customDays = 4
): SalesSnapshot {
  const outletIds: Exclude<OutletId, 'all' | 'jevan-store'>[] =
    outletId === 'all' || outletId === 'jevan-store'
      ? ['indore', 'bhopal', 'ujjain', 'dewas']
      : [outletId];

  const base = outletIds.reduce<
    Omit<SalesSnapshot, 'grossBreakdown' | 'onlineBreakdown' | 'offlineBreakdown'>
  >(
    (acc, id) => {
      const s = TODAY_OUTLET_SALES[id];
      return {
        grossSell: acc.grossSell + s.grossSell,
        grossChange: acc.grossChange + s.grossChange,
        netSell: acc.netSell + s.netSell,
        netChange: acc.netChange + s.netChange,
        onlineSell: acc.onlineSell + s.onlineSell,
        onlineChange: acc.onlineChange + s.onlineChange,
        offlineSell: acc.offlineSell + s.offlineSell,
        offlineChange: acc.offlineChange + s.offlineChange,
        tax: acc.tax + s.tax,
        taxChange: acc.taxChange + s.taxChange,
        discount: acc.discount + s.discount,
        discountChange: acc.discountChange + s.discountChange,
      };
    },
    {
      grossSell: 0,
      grossChange: 0,
      netSell: 0,
      netChange: 0,
      onlineSell: 0,
      onlineChange: 0,
      offlineSell: 0,
      offlineChange: 0,
      tax: 0,
      taxChange: 0,
      discount: 0,
      discountChange: 0,
    }
  );

  const count = outletIds.length;
  const { factor: baseFactor, deltaShift } = DATE_RANGE_MULTIPLIERS[dateRange];
  const factor = dateRange === 'custom' ? Math.max(0.85, customDays * 0.94) : baseFactor;

  if (outletId === 'all' && dateRange === 'today') {
    return buildDetailedSnapshot({
      grossSell: 245800,
      grossChange: 12.5,
      netSell: 232600,
      netChange: 10.8,
      onlineSell: 98000,
      onlineChange: 14.2,
      offlineSell: 134600,
      offlineChange: 9.1,
      tax: 18250,
      taxChange: 8.3,
      discount: 12450,
      discountChange: 5.1,
    });
  }

  return buildDetailedSnapshot({
    grossSell: Math.round(base.grossSell * factor),
    grossChange: Number((base.grossChange / count + deltaShift).toFixed(1)),
    netSell: Math.round(base.netSell * factor),
    netChange: Number((base.netChange / count + deltaShift * 0.8).toFixed(1)),
    onlineSell: Math.round(base.onlineSell * factor),
    onlineChange: Number((base.onlineChange / count + deltaShift * 1.1).toFixed(1)),
    offlineSell: Math.round(base.offlineSell * factor),
    offlineChange: Number((base.offlineChange / count + deltaShift * 0.7).toFixed(1)),
    tax: Math.round(base.tax * factor),
    taxChange: Number((base.taxChange / count + deltaShift * 0.5).toFixed(1)),
    discount: Math.round(base.discount * factor),
    discountChange: Number((base.discountChange / count + deltaShift * 0.4).toFixed(1)),
  });
}

export function getKpiSparkline(baseAmount: number, seedOffset = 0): number[] {
  const weights = [0.68, 0.74, 0.71, 0.83, 0.79, 0.91, 1.0];
  return weights.map((w, idx) =>
    Math.round((baseAmount / 7) * (w + ((idx + seedOffset) % 3) * 0.04))
  );
}

const OUTLET_LIVE_ORDER_BREAKDOWN: Record<Exclude<OutletId, 'all' | 'jevan-store'>, LiveOrderMetrics> = {
  indore: {
    dineIn: 18,
    pickUp: 12,
    delivery: 22,
    totalOrders: 52,
    running: {
      totalOrders: 11,
      totalAmount: 19450,
      dineIn: 5,
      pickUp: 2,
      delivery: 4,
    },
    pending: {
      totalOrders: 8,
      totalAmount: 11280,
      inPreparation: 4,
      waitingForPickup: 2,
      outForDelivery: 2,
    },
  },
  bhopal: {
    dineIn: 14,
    pickUp: 9,
    delivery: 16,
    totalOrders: 39,
    running: {
      totalOrders: 8,
      totalAmount: 14200,
      dineIn: 4,
      pickUp: 2,
      delivery: 2,
    },
    pending: {
      totalOrders: 6,
      totalAmount: 8420,
      inPreparation: 3,
      waitingForPickup: 1,
      outForDelivery: 2,
    },
  },
  ujjain: {
    dineIn: 9,
    pickUp: 6,
    delivery: 10,
    totalOrders: 25,
    running: {
      totalOrders: 5,
      totalAmount: 8650,
      dineIn: 2,
      pickUp: 1,
      delivery: 2,
    },
    pending: {
      totalOrders: 4,
      totalAmount: 5190,
      inPreparation: 2,
      waitingForPickup: 1,
      outForDelivery: 1,
    },
  },
  dewas: {
    dineIn: 7,
    pickUp: 5,
    delivery: 8,
    totalOrders: 20,
    running: {
      totalOrders: 4,
      totalAmount: 6320,
      dineIn: 2,
      pickUp: 1,
      delivery: 1,
    },
    pending: {
      totalOrders: 3,
      totalAmount: 3890,
      inPreparation: 1,
      waitingForPickup: 1,
      outForDelivery: 1,
    },
  },
};

export function getLiveOrderMetrics(
  outletId: OutletId,
  dateRange: DateRangeKey,
  customDays = 4
): LiveOrderMetrics {
  const outletIds: Exclude<OutletId, 'all' | 'jevan-store'>[] =
    outletId === 'all' || outletId === 'jevan-store'
      ? ['indore', 'bhopal', 'ujjain', 'dewas']
      : [outletId];

  const base = outletIds.reduce<LiveOrderMetrics>(
    (acc, id) => {
      const m = OUTLET_LIVE_ORDER_BREAKDOWN[id];
      return {
        dineIn: acc.dineIn + m.dineIn,
        pickUp: acc.pickUp + m.pickUp,
        delivery: acc.delivery + m.delivery,
        totalOrders: acc.totalOrders + m.totalOrders,
        running: {
          totalOrders: acc.running.totalOrders + m.running.totalOrders,
          totalAmount: acc.running.totalAmount + m.running.totalAmount,
          dineIn: acc.running.dineIn + m.running.dineIn,
          pickUp: acc.running.pickUp + m.running.pickUp,
          delivery: acc.running.delivery + m.running.delivery,
        },
        pending: {
          totalOrders: acc.pending.totalOrders + m.pending.totalOrders,
          totalAmount: acc.pending.totalAmount + m.pending.totalAmount,
          inPreparation: acc.pending.inPreparation + m.pending.inPreparation,
          waitingForPickup: acc.pending.waitingForPickup + m.pending.waitingForPickup,
          outForDelivery: acc.pending.outForDelivery + m.pending.outForDelivery,
        },
      };
    },
    {
      dineIn: 0,
      pickUp: 0,
      delivery: 0,
      totalOrders: 0,
      running: { totalOrders: 0, totalAmount: 0, dineIn: 0, pickUp: 0, delivery: 0 },
      pending: {
        totalOrders: 0,
        totalAmount: 0,
        inPreparation: 0,
        waitingForPickup: 0,
        outForDelivery: 0,
      },
    }
  );

  // Order totals scale with selected date range, while live running/pending reflect current floor status
  const orderFactor =
    dateRange === 'custom'
      ? Math.max(0.85, customDays * 0.94)
      : DATE_RANGE_MULTIPLIERS[dateRange].orderFactor;

  const dineIn = Math.round(base.dineIn * orderFactor);
  const pickUp = Math.round(base.pickUp * orderFactor);
  const delivery = Math.round(base.delivery * orderFactor);

  return {
    dineIn,
    pickUp,
    delivery,
    totalOrders: dineIn + pickUp + delivery,
    running: base.running,
    pending: base.pending,
  };
}

export const LIVE_ORDERS: LiveOrderItem[] = [
  {
    id: 'ord-101',
    kotNumber: 'KOT-4821',
    outletId: 'indore',
    channel: 'Dine In',
    stage: 'Running',
    customerOrTable: 'Table 07 • Family Hall',
    itemsSummary: 'Paneer Lababdar, 4 Butter Naan, Dal Tadka',
    amount: 1640,
    elapsedMinutes: 14,
  },
  {
    id: 'ord-102',
    kotNumber: 'KOT-4822',
    outletId: 'indore',
    channel: 'Delivery',
    stage: 'Out For Delivery',
    customerOrTable: 'Ananya Verma (Zomato)',
    itemsSummary: '2x Malwa Thali, Gulab Jamun',
    amount: 920,
    elapsedMinutes: 22,
    aggregator: 'Zomato',
  },
  {
    id: 'ord-103',
    kotNumber: 'KOT-4823',
    outletId: 'bhopal',
    channel: 'Pick Up',
    stage: 'Waiting For Pickup',
    customerOrTable: 'Rohan Malhotra (#PU-19)',
    itemsSummary: 'Veg Biryani Combo, Raita, Masala Chaas',
    amount: 680,
    elapsedMinutes: 9,
    aggregator: 'Direct',
  },
  {
    id: 'ord-104',
    kotNumber: 'KOT-4824',
    outletId: 'indore',
    channel: 'Dine In',
    stage: 'In Preparation',
    customerOrTable: 'Table 12 • Courtyard',
    itemsSummary: 'Tandoori Platter, 2x Jeera Rice, Cold Coffee',
    amount: 2150,
    elapsedMinutes: 7,
  },
  {
    id: 'ord-105',
    kotNumber: 'KOT-4825',
    outletId: 'bhopal',
    channel: 'Delivery',
    stage: 'In Preparation',
    customerOrTable: 'Siddharth Rao (Swiggy)',
    itemsSummary: 'Kaju Curry, 3 Tandoori Roti, Jeera Rice',
    amount: 1120,
    elapsedMinutes: 6,
    aggregator: 'Swiggy',
  },
  {
    id: 'ord-106',
    kotNumber: 'KOT-4826',
    outletId: 'ujjain',
    channel: 'Dine In',
    stage: 'Running',
    customerOrTable: 'Table 03 • AC Lounge',
    itemsSummary: 'Special Rajasthani Thali x3',
    amount: 1470,
    elapsedMinutes: 18,
  },
  {
    id: 'ord-107',
    kotNumber: 'KOT-4827',
    outletId: 'dewas',
    channel: 'Pick Up',
    stage: 'Waiting For Pickup',
    customerOrTable: 'Meera Kulkarni (#PU-08)',
    itemsSummary: 'Chole Bhature, Lassi x2',
    amount: 540,
    elapsedMinutes: 11,
    aggregator: 'Direct',
  },
  {
    id: 'ord-108',
    kotNumber: 'KOT-4828',
    outletId: 'ujjain',
    channel: 'Delivery',
    stage: 'Out For Delivery',
    customerOrTable: 'Vikram Singh (Zomato)',
    itemsSummary: 'Masala Dosa x2, Idli Sambar, Filter Coffee',
    amount: 760,
    elapsedMinutes: 19,
    aggregator: 'Zomato',
  },
];

export function getSalesTrendData(
  outletId: OutletId,
  filter: ChartFilterKey,
  customStartDate?: string,
  customEndDate?: string
): SalesTrendPoint[] {
  const outletScale: Record<OutletId, number> = {
    all: 1,
    'jevan-store': 1,
    indore: 0.38,
    bhopal: 0.29,
    ujjain: 0.19,
    dewas: 0.14,
  };
  const scale = outletScale[outletId];

  if (filter === 'today') {
    const base = [
      { label: '9 AM', sales: 18400, orders: 14 },
      { label: '12 PM', sales: 49600, orders: 31 },
      { label: '3 PM', sales: 37200, orders: 22 },
      { label: '6 PM', sales: 56400, orders: 29 },
      { label: '9 PM', sales: 84200, orders: 40 },
    ];
    return base.map((p) => ({
      label: p.label,
      sales: Math.round(p.sales * scale),
      orders: Math.max(2, Math.round(p.orders * scale)),
    }));
  }

  if (filter === '7days') {
    const base = [
      { label: 'Mon', sales: 192000, orders: 108 },
      { label: 'Tue', sales: 210500, orders: 118 },
      { label: 'Wed', sales: 224800, orders: 124 },
      { label: 'Thu', sales: 218400, orders: 121 },
      { label: 'Fri', sales: 268000, orders: 149 },
      { label: 'Sat', sales: 312400, orders: 174 },
      { label: 'Sun', sales: 295600, orders: 165 },
    ];
    return base.map((p) => ({
      label: p.label,
      sales: Math.round(p.sales * scale),
      orders: Math.max(8, Math.round(p.orders * scale)),
    }));
  }

  if (filter === '30days') {
    const base = [
      { label: 'Wk 1', sales: 1520000, orders: 845 },
      { label: 'Wk 2', sales: 1685000, orders: 930 },
      { label: 'Wk 3', sales: 1790000, orders: 992 },
      { label: 'Wk 4', sales: 1984000, orders: 1104 },
    ];
    return base.map((p) => ({
      label: p.label,
      sales: Math.round(p.sales * scale),
      orders: Math.max(40, Math.round(p.orders * scale)),
    }));
  }

  // Custom date range points generated from selected start & end calendar dates
  if (customStartDate && customEndDate) {
    const start = new Date(customStartDate);
    const end = new Date(customEndDate);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start <= end) {
      const totalDays = Math.min(
        14,
        Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1)
      );
      const points: SalesTrendPoint[] = [];
      for (let i = 0; i < totalDays; i++) {
        const d = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
        const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        const wave = 0.88 + ((i * 7) % 5) * 0.08;
        const sales = Math.round(232000 * wave * scale);
        const orders = Math.max(10, Math.round(128 * wave * scale));
        points.push({ label, sales, orders });
      }
      return points;
    }
  }

  const base = [
    { label: 'Day 1', sales: 214000, orders: 119 },
    { label: 'Day 2', sales: 238500, orders: 132 },
    { label: 'Day 3', sales: 226000, orders: 125 },
    { label: 'Day 4', sales: 261000, orders: 145 },
    { label: 'Day 5', sales: 289400, orders: 161 },
  ];
  return base.map((p) => ({
    label: p.label,
    sales: Math.round(p.sales * scale),
    orders: Math.max(10, Math.round(p.orders * scale)),
  }));
}

export const INITIAL_DEVICES: DeviceRecord[] = [
  {
    id: 'dev-1',
    outletId: 'indore',
    deviceName: 'Main Counter Billing POS',
    deviceId: 'JVN-POS-IND-01',
    mobileNumber: '+91 98260 44120',
    assignedUser: 'Aarav Patel',
    role: 'Outlet Manager',
    status: 'Active',
    lastActive: '2 mins ago',
    appVersion: 'v4.8.2',
  },
  {
    id: 'dev-2',
    outletId: 'indore',
    deviceName: 'Kitchen Display KDS-1',
    deviceId: 'JVN-KDS-IND-02',
    mobileNumber: '+91 98260 55891',
    assignedUser: 'Chef Mahesh',
    role: 'Head Chef',
    status: 'Active',
    lastActive: 'Just now',
    appVersion: 'v4.8.2',
  },
  {
    id: 'dev-3',
    outletId: 'indore',
    deviceName: 'Captain Tablet — Courtyard',
    deviceId: 'JVN-CAP-IND-04',
    mobileNumber: '+91 99812 31044',
    assignedUser: 'Suresh Nair',
    role: 'Floor Captain',
    status: 'Active',
    lastActive: '6 mins ago',
    appVersion: 'v4.8.1',
  },
  {
    id: 'dev-4',
    outletId: 'bhopal',
    deviceName: 'Arera Reception Terminal',
    deviceId: 'JVN-POS-BPL-01',
    mobileNumber: '+91 98261 78210',
    assignedUser: 'Neha Verma',
    role: 'Outlet Manager',
    status: 'Active',
    lastActive: '4 mins ago',
    appVersion: 'v4.8.2',
  },
  {
    id: 'dev-5',
    outletId: 'bhopal',
    deviceName: 'Takeaway Express Counter',
    deviceId: 'JVN-POS-BPL-02',
    mobileNumber: '+91 98261 90432',
    assignedUser: 'Deepak Tiwari',
    role: 'Cashier',
    status: 'Inactive',
    lastActive: '3 hours ago',
    appVersion: 'v4.7.9',
  },
  {
    id: 'dev-6',
    outletId: 'ujjain',
    deviceName: 'Freeganj Main POS',
    deviceId: 'JVN-POS-UJN-01',
    mobileNumber: '+91 98930 61209',
    assignedUser: 'Karan Joshi',
    role: 'Outlet Manager',
    status: 'Active',
    lastActive: '11 mins ago',
    appVersion: 'v4.8.2',
  },
  {
    id: 'dev-7',
    outletId: 'dewas',
    deviceName: 'AB Road Billing Counter',
    deviceId: 'JVN-POS-DWS-01',
    mobileNumber: '+91 97550 39811',
    assignedUser: 'Priya Solanki',
    role: 'Outlet Manager',
    status: 'Active',
    lastActive: '15 mins ago',
    appVersion: 'v4.8.0',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    category: 'order',
    title: 'High-Value Dine-In Order #KOT-4824',
    description: 'Table 12 at Indore Outlet placed an order worth ₹2,150.',
    time: '3 mins ago',
    read: false,
    outletId: 'indore',
  },
  {
    id: 'notif-2',
    category: 'verification',
    title: 'Dewas Outlet FSSAI Renewal Required',
    description: 'Upload the renewed FSSAI certificate before 10 Dec to avoid payout holds.',
    time: '28 mins ago',
    read: false,
    outletId: 'dewas',
  },
  {
    id: 'notif-3',
    category: 'payment',
    title: 'UPI & Card Settlement Credited',
    description: '₹84,320 settled to HDFC •••• 4912 for yesterday’s online & POS batch.',
    time: '1 hr ago',
    read: false,
    outletId: 'indore',
  },
  {
    id: 'notif-4',
    category: 'inventory',
    title: 'Low Stock Alert: Fresh Paneer & Cream',
    description: 'Bhopal Outlet kitchen inventory is below par level (3.5 kg remaining).',
    time: '2 hrs ago',
    read: false,
    outletId: 'bhopal',
  },
  {
    id: 'notif-5',
    category: 'verification',
    title: 'Ujjain Bank Penny-Drop In Review',
    description: 'Compliance review is in progress and expected to complete within 24 hours.',
    time: '4 hrs ago',
    read: true,
    outletId: 'ujjain',
  },
  {
    id: 'notif-6',
    category: 'system',
    title: 'Jevan POS v4.8.2 Update Available',
    description: 'Faster KOT thermal printing and GST invoice QR improvements are ready.',
    time: 'Yesterday',
    read: true,
    outletId: 'all',
  },
];

export const RUNNING_TABLES: RunningTableItem[] = [
  {
    id: 'tbl-1',
    outletId: 'indore',
    tableName: 'Table BH2',
    area: 'Family Hall',
    amount: 549.1,
    minutesLapsed: 8,
    guests: 3,
    kotCount: 1,
    captain: 'Suresh Nair',
    itemsSummary: 'Paneer Tikka, 3 Butter Naan, Masala Chaas',
  },
  {
    id: 'tbl-2',
    outletId: 'indore',
    tableName: 'Table BH3',
    area: 'Family Hall',
    amount: 409.1,
    minutesLapsed: 3,
    guests: 2,
    kotCount: 1,
    captain: 'Suresh Nair',
    itemsSummary: 'Veg Kolhapuri, 2 Tandoori Roti, Jeera Rice',
  },
  {
    id: 'tbl-3',
    outletId: 'indore',
    tableName: 'Table BH5',
    area: 'Family Hall',
    amount: 469.1,
    minutesLapsed: 22,
    guests: 4,
    kotCount: 2,
    captain: 'Ramesh Verma',
    itemsSummary: 'Dal Makhani, Kadai Paneer, 4 Garlic Naan',
  },
  {
    id: 'tbl-4',
    outletId: 'indore',
    tableName: 'Table BH7',
    area: 'Courtyard',
    amount: 1849.1,
    minutesLapsed: 14,
    guests: 6,
    kotCount: 3,
    captain: 'Aarav Patel',
    itemsSummary: 'Jevan Special Thali x4, Tandoori Platter, Lassi',
  },
  {
    id: 'tbl-5',
    outletId: 'indore',
    tableName: 'Table BH8',
    area: 'Courtyard',
    amount: 1024.1,
    minutesLapsed: 39,
    guests: 4,
    kotCount: 2,
    captain: 'Ramesh Verma',
    itemsSummary: 'Malai Kofta, Veg Biryani, 2 Gulab Jamun',
  },
  {
    id: 'tbl-6',
    outletId: 'bhopal',
    tableName: 'Table Gt1',
    area: 'Garden Terrace',
    amount: 1420.5,
    minutesLapsed: 17,
    guests: 4,
    kotCount: 2,
    captain: 'Neha Verma',
    itemsSummary: 'Crispy Corn, Paneer Lababdar, 4 Laccha Paratha',
  },
  {
    id: 'tbl-7',
    outletId: 'ujjain',
    tableName: 'Table OT3',
    area: 'AC Lounge',
    amount: 965.2,
    minutesLapsed: 12,
    guests: 3,
    kotCount: 1,
    captain: 'Karan Joshi',
    itemsSummary: 'Shahi Paneer, Dal Tadka, Steamed Rice, 3 Roti',
  },
  {
    id: 'tbl-8',
    outletId: 'dewas',
    tableName: 'Table PA1',
    area: 'Main Dining',
    amount: 748.0,
    minutesLapsed: 26,
    guests: 2,
    kotCount: 2,
    captain: 'Priya Solanki',
    itemsSummary: 'Chole Bhature x2, Masala Dosa, Filter Coffee',
  },
];

export const INITIAL_ONLINE_ORDERS: OnlineOrderRecord[] = [
  {
    id: 'onl-1',
    orderNo: '255798627154123',
    paymentType: 'Online Paid',
    outletId: 'indore',
    aggregator: 'Swiggy',
    orderType: 'Delivery',
    riderName: 'DURGESH PRAJAPATI',
    riderPhone: '6268656918',
    riderState: 'DELIVERED',
    customerName: 'Mamta Mahatkar',
    customerPhone: '+91 98260 11840',
    otp: '7329',
    createdAt: '09-12-2026 20:40:29',
    receivedAt: '09-12-2026 20:40:29',
    acceptedAt: '09-12-2026 20:40:29',
    updatedAt: '09-12-2026 21:01:28',
    recordAgeHours: 1,
    total: 256.2,
    status: 'Delivered',
    itemsSummary: '1x Malwa Special Thali, 1x Boondi Raita',
  },
  {
    id: 'onl-2',
    orderNo: '255798627154189',
    paymentType: 'Online Paid',
    outletId: 'indore',
    aggregator: 'Zomato',
    orderType: 'Delivery',
    riderName: 'RAHUL CHOUHAN',
    riderPhone: '9893412055',
    riderState: 'OUT FOR DELIVERY',
    customerName: 'Ananya Verma',
    customerPhone: '+91 97554 22190',
    otp: '4812',
    createdAt: '09-12-2026 21:14:10',
    receivedAt: '09-12-2026 21:14:12',
    acceptedAt: '09-12-2026 21:14:40',
    updatedAt: '09-12-2026 21:29:05',
    recordAgeHours: 0.5,
    total: 920.0,
    status: 'Preparing',
    itemsSummary: '2x Malwa Thali, 2x Gulab Jamun',
  },
  {
    id: 'onl-3',
    orderNo: '255798627153980',
    paymentType: 'COD',
    outletId: 'bhopal',
    aggregator: 'Swiggy',
    orderType: 'Delivery',
    riderName: 'AMAN TIWARI',
    riderPhone: '9179204411',
    riderState: 'ASSIGNED',
    customerName: 'Siddharth Rao',
    customerPhone: '+91 98261 77320',
    otp: '9054',
    createdAt: '09-12-2026 21:19:45',
    receivedAt: '09-12-2026 21:19:46',
    acceptedAt: '09-12-2026 21:20:02',
    updatedAt: '09-12-2026 21:24:11',
    recordAgeHours: 0.3,
    total: 1120.5,
    status: 'Accepted',
    itemsSummary: 'Kaju Curry, 3 Tandoori Roti, Jeera Rice',
  },
  {
    id: 'onl-4',
    orderNo: '255798627153744',
    paymentType: 'Online Paid',
    outletId: 'ujjain',
    aggregator: 'Zomato',
    orderType: 'Delivery',
    riderName: 'VIKASH SOLANKI',
    riderPhone: '9981203349',
    riderState: 'DELIVERED',
    customerName: 'Vikram Singh',
    customerPhone: '+91 98930 55421',
    otp: '6183',
    createdAt: '09-12-2026 19:22:08',
    receivedAt: '09-12-2026 19:22:09',
    acceptedAt: '09-12-2026 19:22:30',
    updatedAt: '09-12-2026 19:50:44',
    recordAgeHours: 2,
    total: 760.0,
    status: 'Delivered',
    itemsSummary: '2x Masala Dosa, Idli Sambar, Filter Coffee',
  },
  {
    id: 'onl-5',
    orderNo: '255798627153512',
    paymentType: 'Online Paid',
    outletId: 'indore',
    aggregator: 'Jungle Works',
    orderType: 'Pick Up',
    riderName: 'SELF PICKUP',
    riderPhone: '—',
    riderState: 'COMPLETED',
    customerName: 'Kunal Deshmukh',
    customerPhone: '+91 98262 84110',
    otp: '3490',
    createdAt: '09-12-2026 13:10:02',
    receivedAt: '09-12-2026 13:10:03',
    acceptedAt: '09-12-2026 13:10:15',
    updatedAt: '09-12-2026 13:26:19',
    recordAgeHours: 8,
    total: 645.0,
    status: 'Delivered',
    itemsSummary: 'Paneer Butter Masala Combo, Masala Chaas x2',
  },
  {
    id: 'onl-6',
    orderNo: '255798627151104',
    paymentType: 'Online Paid',
    outletId: 'dewas',
    aggregator: 'Zomato',
    orderType: 'Delivery',
    riderName: 'UNASSIGNED',
    riderPhone: '—',
    riderState: 'CANCELLED',
    customerName: 'Meera Kulkarni',
    customerPhone: '+91 97550 19822',
    otp: '1102',
    createdAt: '07-12-2026 20:15:30',
    receivedAt: '07-12-2026 20:15:32',
    acceptedAt: '—',
    updatedAt: '07-12-2026 20:18:10',
    recordAgeHours: 48,
    total: 490.0,
    status: 'Cancelled',
    itemsSummary: 'Veg Biryani Family Pack',
  },
];

export const INITIAL_STORE_CHANNELS: StoreChannelConfig[] = [
  {
    key: 'home-website',
    name: 'Home Website',
    subtitle: 'Tap to view',
    badgeText: 'HW',
    badgeBg: 'bg-[#FFF3E6]',
    badgeColor: 'text-[#C25E10]',
    outlets: [
      { outletId: 'indore', storeCode: '78619-WEB', isOnline: true, menuSyncedAt: '4 mins ago', activeItems: 148, outOfStockItems: 2, avgPrepMins: 14 },
      { outletId: 'bhopal', storeCode: '78620-WEB', isOnline: true, menuSyncedAt: '8 mins ago', activeItems: 142, outOfStockItems: 3, avgPrepMins: 15 },
      { outletId: 'ujjain', storeCode: '78621-WEB', isOnline: true, menuSyncedAt: '12 mins ago', activeItems: 136, outOfStockItems: 1, avgPrepMins: 15 },
      { outletId: 'dewas', storeCode: '78622-WEB', isOnline: false, menuSyncedAt: '1 hr ago', activeItems: 124, outOfStockItems: 5, avgPrepMins: 18 },
    ],
  },
  {
    key: 'zomato',
    name: 'Zomato',
    subtitle: 'Tap to view',
    badgeText: 'zomato',
    badgeBg: 'bg-[#E23744]',
    badgeColor: 'text-white',
    outlets: [
      { outletId: 'indore', storeCode: 'ZOM-78619', isOnline: true, menuSyncedAt: '2 mins ago', activeItems: 144, outOfStockItems: 4, avgPrepMins: 16 },
      { outletId: 'bhopal', storeCode: 'ZOM-78620', isOnline: true, menuSyncedAt: '5 mins ago', activeItems: 139, outOfStockItems: 2, avgPrepMins: 17 },
      { outletId: 'ujjain', storeCode: 'ZOM-78621', isOnline: true, menuSyncedAt: '10 mins ago', activeItems: 131, outOfStockItems: 3, avgPrepMins: 16 },
      { outletId: 'dewas', storeCode: 'ZOM-78622', isOnline: false, menuSyncedAt: '2 hrs ago', activeItems: 120, outOfStockItems: 6, avgPrepMins: 20 },
    ],
  },
  {
    key: 'swiggy',
    name: 'Swiggy',
    subtitle: 'Tap to view',
    badgeText: 'S',
    badgeBg: 'bg-[#FC8019]',
    badgeColor: 'text-white',
    outlets: [
      { outletId: 'indore', storeCode: 'SWG-78619', isOnline: true, menuSyncedAt: '3 mins ago', activeItems: 146, outOfStockItems: 2, avgPrepMins: 15 },
      { outletId: 'bhopal', storeCode: 'SWG-78620', isOnline: true, menuSyncedAt: '6 mins ago', activeItems: 140, outOfStockItems: 4, avgPrepMins: 18 },
      { outletId: 'ujjain', storeCode: 'SWG-78621', isOnline: true, menuSyncedAt: '15 mins ago', activeItems: 132, outOfStockItems: 2, avgPrepMins: 17 },
      { outletId: 'dewas', storeCode: 'SWG-78622', isOnline: true, menuSyncedAt: '22 mins ago', activeItems: 125, outOfStockItems: 3, avgPrepMins: 18 },
    ],
  },
  {
    key: 'jungle-works',
    name: 'Jungle Works',
    subtitle: 'Tap to view',
    badgeText: 'JW',
    badgeBg: 'bg-[#E6F6EE]',
    badgeColor: 'text-[#15965B]',
    outlets: [
      { outletId: 'indore', storeCode: 'JW-78619', isOnline: true, menuSyncedAt: '9 mins ago', activeItems: 140, outOfStockItems: 3, avgPrepMins: 16 },
      { outletId: 'bhopal', storeCode: 'JW-78620', isOnline: true, menuSyncedAt: '14 mins ago', activeItems: 135, outOfStockItems: 2, avgPrepMins: 17 },
      { outletId: 'ujjain', storeCode: 'JW-78621', isOnline: false, menuSyncedAt: '40 mins ago', activeItems: 128, outOfStockItems: 4, avgPrepMins: 19 },
      { outletId: 'dewas', storeCode: 'JW-78622', isOnline: false, menuSyncedAt: '3 hrs ago', activeItems: 118, outOfStockItems: 7, avgPrepMins: 20 },
    ],
  },
  {
    key: 'pickup-qr',
    name: 'Pick Up Menu QR',
    subtitle: 'Tap to view',
    badgeText: 'PU',
    badgeBg: 'bg-[#F7EAE0]',
    badgeColor: 'text-[#681D1C]',
    outlets: [
      { outletId: 'indore', storeCode: 'QR-PU-IND', isOnline: true, menuSyncedAt: 'Just now', activeItems: 152, outOfStockItems: 1, avgPrepMins: 12 },
      { outletId: 'bhopal', storeCode: 'QR-PU-BPL', isOnline: true, menuSyncedAt: '5 mins ago', activeItems: 146, outOfStockItems: 2, avgPrepMins: 13 },
      { outletId: 'ujjain', storeCode: 'QR-PU-UJN', isOnline: true, menuSyncedAt: '11 mins ago', activeItems: 138, outOfStockItems: 1, avgPrepMins: 14 },
      { outletId: 'dewas', storeCode: 'QR-PU-DWS', isOnline: true, menuSyncedAt: '18 mins ago', activeItems: 130, outOfStockItems: 2, avgPrepMins: 14 },
    ],
  },
  {
    key: 'dinein-qr',
    name: 'Dinein QR',
    subtitle: 'Tap to view',
    badgeText: 'DI',
    badgeBg: 'bg-[#F4ECE0]',
    badgeColor: 'text-[#2B1B18]',
    outlets: [
      { outletId: 'indore', storeCode: 'QR-DI-IND', isOnline: true, menuSyncedAt: 'Just now', activeItems: 164, outOfStockItems: 0, avgPrepMins: 15 },
      { outletId: 'bhopal', storeCode: 'QR-DI-BPL', isOnline: true, menuSyncedAt: '4 mins ago', activeItems: 158, outOfStockItems: 1, avgPrepMins: 15 },
      { outletId: 'ujjain', storeCode: 'QR-DI-UJN', isOnline: true, menuSyncedAt: '9 mins ago', activeItems: 148, outOfStockItems: 1, avgPrepMins: 16 },
      { outletId: 'dewas', storeCode: 'QR-DI-DWS', isOnline: true, menuSyncedAt: '16 mins ago', activeItems: 140, outOfStockItems: 2, avgPrepMins: 16 },
    ],
  },
];

export const INITIAL_INVENTORY_ITEMS: InventoryStockItem[] = [
  {
    id: 'inv-1',
    sku: 'RM-BEV-001',
    name: '7up 500ml [box]',
    category: 'Beverages & Packaging',
    outletId: 'indore',
    unit: 'box',
    purchaseUnitFactor: 1,
    openingStock: 0.5,
    purchaseQty: 0,
    excessQty: 0,
    consumedQty: 0,
    wastageQty: 0,
    normalLossQty: 0,
    transferQty: 0,
    shortageQty: 0,
    productionQty: 0,
    closingStock: 0,
    physicalClosing: 0.5,
    parLevel: 2,
    unitPrice: 480,
  },
  {
    id: 'inv-2',
    sku: 'RM-BEV-002',
    name: '7up cane 300ml [bottle]',
    category: 'Beverages & Packaging',
    outletId: 'indore',
    unit: 'bottle',
    purchaseUnitFactor: 1,
    openingStock: 0,
    purchaseQty: 0,
    excessQty: 0,
    consumedQty: 0,
    wastageQty: 0,
    normalLossQty: 0,
    transferQty: 0,
    shortageQty: 0,
    productionQty: 0,
    closingStock: 0,
    physicalClosing: 0,
    parLevel: 12,
    unitPrice: 38,
  },
  {
    id: 'inv-3',
    sku: 'RM-BEV-003',
    name: '7up cane 300ml [box]',
    category: 'Beverages & Packaging',
    outletId: 'bhopal',
    unit: 'box',
    purchaseUnitFactor: 1,
    openingStock: -0.333,
    purchaseQty: 0,
    excessQty: 0,
    consumedQty: 0,
    wastageQty: 0,
    normalLossQty: 0,
    transferQty: 0,
    shortageQty: 0,
    productionQty: 0,
    closingStock: 0,
    physicalClosing: 0,
    parLevel: 2,
    unitPrice: 720,
  },
  {
    id: 'inv-4',
    sku: 'RM-SPC-004',
    name: 'achaar [kg]',
    category: 'Spices & Oils',
    outletId: 'ujjain',
    unit: 'kg',
    purchaseUnitFactor: 1,
    openingStock: 4.5,
    purchaseQty: 2,
    excessQty: 0,
    consumedQty: 1.75,
    wastageQty: 0.1,
    normalLossQty: 0,
    transferQty: 0,
    shortageQty: 0,
    productionQty: 0,
    closingStock: 4.65,
    physicalClosing: 4.65,
    parLevel: 3,
    unitPrice: 185,
  },
  {
    id: 'inv-5',
    sku: 'RM-VEG-005',
    name: 'adrak (ginger) [kg]',
    category: 'Vegetables & Fresh',
    outletId: 'indore',
    unit: 'kg',
    purchaseUnitFactor: 1,
    openingStock: 6.2,
    purchaseQty: 5,
    excessQty: 0.2,
    consumedQty: 4.8,
    wastageQty: 0.25,
    normalLossQty: 0.15,
    transferQty: 0,
    shortageQty: 0,
    productionQty: 0,
    closingStock: 6.2,
    physicalClosing: 6.2,
    parLevel: 5,
    unitPrice: 130,
  },
  {
    id: 'inv-6',
    sku: 'RM-DRY-001',
    name: 'Fresh Malai Paneer [kg]',
    category: 'Dairy & Paneer',
    outletId: 'indore',
    unit: 'kg',
    purchaseUnitFactor: 1,
    openingStock: 24,
    purchaseQty: 10,
    excessQty: 0,
    consumedQty: 26.2,
    wastageQty: 0.3,
    normalLossQty: 0,
    transferQty: 0,
    shortageQty: 0,
    productionQty: 0,
    closingStock: 7.5,
    physicalClosing: 7.2,
    parLevel: 12,
    unitPrice: 360,
  },
  {
    id: 'inv-7',
    sku: 'RM-DRY-002',
    name: 'Amul Butter [500g]',
    category: 'Dairy & Paneer',
    outletId: 'bhopal',
    unit: 'packs',
    purchaseUnitFactor: 2,
    openingStock: 40,
    purchaseQty: 0,
    excessQty: 0,
    consumedQty: 31,
    wastageQty: 0,
    normalLossQty: 0,
    transferQty: 0,
    shortageQty: 0,
    productionQty: 0,
    closingStock: 9,
    physicalClosing: 9,
    parLevel: 15,
    unitPrice: 275,
  },
  {
    id: 'inv-8',
    sku: 'RM-GRN-004',
    name: 'Aged Basmati Rice [kg]',
    category: 'Grains & Flours',
    outletId: 'indore',
    unit: 'kg',
    purchaseUnitFactor: 25,
    openingStock: 85,
    purchaseQty: 50,
    excessQty: 0,
    consumedQty: 41.5,
    wastageQty: 0.5,
    normalLossQty: 0,
    transferQty: 0,
    shortageQty: 0,
    productionQty: 0,
    closingStock: 93,
    physicalClosing: 92.5,
    parLevel: 40,
    unitPrice: 118,
  },
  {
    id: 'inv-9',
    sku: 'RM-GRN-009',
    name: 'MP Sharbati Atta [kg]',
    category: 'Grains & Flours',
    outletId: 'ujjain',
    unit: 'kg',
    purchaseUnitFactor: 50,
    openingStock: 70,
    purchaseQty: 25,
    excessQty: 0,
    consumedQty: 37.5,
    wastageQty: 0.5,
    normalLossQty: 0,
    transferQty: 0,
    shortageQty: 0,
    productionQty: 0,
    closingStock: 57,
    physicalClosing: 56.5,
    parLevel: 35,
    unitPrice: 54,
  },
  {
    id: 'inv-10',
    sku: 'RM-SPC-012',
    name: 'Pure Cow Ghee [ltr]',
    category: 'Spices & Oils',
    outletId: 'dewas',
    unit: 'ltr',
    purchaseUnitFactor: 5,
    openingStock: 22,
    purchaseQty: 10,
    excessQty: 0,
    consumedQty: 11.5,
    wastageQty: 0,
    normalLossQty: 0,
    transferQty: 0,
    shortageQty: 0,
    productionQty: 0,
    closingStock: 20.5,
    physicalClosing: 20.5,
    parLevel: 12,
    unitPrice: 640,
  },
];

export const CLOSING_TRACKER_DAYS: ClosingTrackerDayStatus[] = [
  { dateKey: '2026-12-03', dayLabel: 'Thu', dateLabel: '3 Dec' },
  { dateKey: '2026-12-04', dayLabel: 'Fri', dateLabel: '4 Dec' },
  { dateKey: '2026-12-05', dayLabel: 'Sat', dateLabel: '5 Dec' },
  { dateKey: '2026-12-06', dayLabel: 'Sun', dateLabel: '6 Dec' },
  { dateKey: '2026-12-07', dayLabel: 'Mon', dateLabel: '7 Dec' },
  { dateKey: '2026-12-08', dayLabel: 'Tue', dateLabel: '8 Dec' },
  { dateKey: '2026-12-09', dayLabel: 'Wed', dateLabel: '9 Dec', isToday: true },
];

export const INITIAL_CLOSING_TRACKER_ROWS: ClosingTrackerOutletRow[] = [
  {
    outletId: 'indore',
    outletCode: '#78619',
    outletDisplayName: 'Jevan Family Restaurant (Indore)',
    statuses: {
      '2026-12-03': 'Updated',
      '2026-12-04': 'Updated',
      '2026-12-05': 'Updated',
      '2026-12-06': 'Pending',
      '2026-12-07': 'Updated',
      '2026-12-08': 'Updated',
      '2026-12-09': 'Pending',
    },
  },
  {
    outletId: 'bhopal',
    outletCode: '#87029',
    outletDisplayName: 'Jevan Store (Bhopal)',
    statuses: {
      '2026-12-03': 'Updated',
      '2026-12-04': 'Pending',
      '2026-12-05': 'Updated',
      '2026-12-06': 'Updated',
      '2026-12-07': 'Pending',
      '2026-12-08': 'Pending',
      '2026-12-09': 'Pending',
    },
  },
  {
    outletId: 'ujjain',
    outletCode: '#91044',
    outletDisplayName: 'Jevan Family Restaurant (Ujjain)',
    statuses: {
      '2026-12-03': 'Updated',
      '2026-12-04': 'Updated',
      '2026-12-05': 'Pending',
      '2026-12-06': 'Updated',
      '2026-12-07': 'Updated',
      '2026-12-08': 'Pending',
      '2026-12-09': 'Updated',
    },
  },
  {
    outletId: 'dewas',
    outletCode: '#94112',
    outletDisplayName: 'Jevan Express (Dewas)',
    statuses: {
      '2026-12-03': 'Pending',
      '2026-12-04': 'Pending',
      '2026-12-05': 'Pending',
      '2026-12-06': 'Pending',
      '2026-12-07': 'Updated',
      '2026-12-08': 'Pending',
      '2026-12-09': 'Pending',
    },
  },
];

export const INITIAL_PURCHASE_ORDERS: PurchaseOrderRecord[] = [
  {
    id: 'po-1',
    poNumber: 'PO-2026-1042',
    outletId: 'indore',
    vendorName: 'Malwa Dairy & Paneer Farms',
    itemsSummary: 'Fresh Malai Paneer (20 kg), Pure Cow Ghee (15 ltr)',
    itemCount: 2,
    totalAmount: 16800,
    requestedBy: 'Chef Mahesh',
    requestedDate: '09 Dec 2026',
    isoDate: '2026-12-09',
    expectedDelivery: '10 Dec 2026, 07:30 AM',
    status: 'Pending Approval',
  },
  {
    id: 'po-2',
    poNumber: 'PO-2026-1043',
    outletId: 'bhopal',
    vendorName: 'Narmada Fresh Produce Co.',
    itemsSummary: 'Red Onion (40 kg), Hybrid Tomato (35 kg), Coriander (8 kg)',
    itemCount: 3,
    totalAmount: 5420,
    requestedBy: 'Neha Verma',
    requestedDate: '09 Dec 2026',
    isoDate: '2026-12-09',
    expectedDelivery: '10 Dec 2026, 08:00 AM',
    status: 'Pending Approval',
  },
  {
    id: 'po-3',
    poNumber: 'PO-2026-1044',
    outletId: 'dewas',
    vendorName: 'PackRight Food Packaging',
    itemsSummary: 'Eco Kraft Thali Containers (500 pcs), Foil Pouches (400 pcs)',
    itemCount: 2,
    totalAmount: 9400,
    requestedBy: 'Priya Solanki',
    requestedDate: '09 Dec 2026',
    isoDate: '2026-12-09',
    expectedDelivery: '11 Dec 2026, 11:00 AM',
    status: 'Pending Approval',
  },
  {
    id: 'po-4',
    poNumber: 'PO-2026-1039',
    outletId: 'indore',
    vendorName: 'Indore Agro Grains Ltd.',
    itemsSummary: 'Aged Basmati Rice (100 kg), MP Sharbati Atta (80 kg)',
    itemCount: 2,
    totalAmount: 16120,
    requestedBy: 'Aarav Patel',
    requestedDate: '08 Dec 2026',
    isoDate: '2026-12-08',
    expectedDelivery: 'Delivered',
    status: 'Approved',
    receivedAt: '08 Dec 2026, 11:30 AM',
    grnNo: 'GRN-4020',
    items: [
      {
        ingredientName: 'Aged Basmati Rice [kg]',
        qty: 100,
        unit: 'kg',
        rate: 118,
        amount: 11800,
      },
      {
        ingredientName: 'MP Sharbati Atta [kg]',
        qty: 80,
        unit: 'kg',
        rate: 54,
        amount: 4320,
      },
    ],
  },
  {
    id: 'po-5',
    poNumber: 'PO-2026-1036',
    outletId: 'ujjain',
    vendorName: 'Ujjain Masala & Oils',
    itemsSummary: 'Kashmiri Mirch Powder (10 kg), Groundnut Oil (30 ltr)',
    itemCount: 2,
    totalAmount: 8250,
    requestedBy: 'Karan Joshi',
    requestedDate: '07 Dec 2026',
    isoDate: '2026-12-07',
    expectedDelivery: 'Cancelled',
    status: 'Rejected',
  },
];

export const INITIAL_PENDING_PURCHASES_AFTER_SALE: PendingPurchaseAfterSaleItem[] = [
  {
    id: 'ppas-1',
    outletId: 'indore',
    itemName: 'Fresh Malai Paneer',
    category: 'Dairy & Paneer',
    unit: 'kg',
    soldDishesCount: 84,
    autoDeductedQty: 26.5,
    remainingStock: 7.5,
    requiredQty: 15,
    estimatedCost: 5400,
    isoDate: '2026-11-28',
    urgency: 'Critical',
    poRaised: false,
  },
  {
    id: 'ppas-2',
    outletId: 'bhopal',
    itemName: 'Cooking Cream (1L)',
    category: 'Dairy & Paneer',
    unit: 'ltr',
    soldDishesCount: 62,
    autoDeductedQty: 14.5,
    remainingStock: 3.5,
    requiredQty: 12,
    estimatedCost: 2640,
    isoDate: '2026-11-28',
    urgency: 'Critical',
    poRaised: false,
  },
  {
    id: 'ppas-3',
    outletId: 'bhopal',
    itemName: 'Amul Butter (500g)',
    category: 'Dairy & Paneer',
    unit: 'packs',
    soldDishesCount: 118,
    autoDeductedQty: 31,
    remainingStock: 9,
    requiredQty: 16,
    estimatedCost: 4400,
    isoDate: '2026-11-27',
    urgency: 'High',
    poRaised: false,
  },
  {
    id: 'ppas-4',
    outletId: 'dewas',
    itemName: 'Eco Kraft Thali Containers',
    category: 'Beverages & Packaging',
    unit: 'pcs',
    soldDishesCount: 270,
    autoDeductedQty: 270,
    remainingStock: 80,
    requiredQty: 250,
    estimatedCost: 3500,
    isoDate: '2026-11-27',
    urgency: 'High',
    poRaised: false,
  },
  {
    id: 'ppas-5',
    outletId: 'bhopal',
    itemName: 'Red Onion & Tomato Crate',
    category: 'Vegetables & Fresh',
    unit: 'kg',
    soldDishesCount: 145,
    autoDeductedQty: 49,
    remainingStock: 16,
    requiredQty: 30,
    estimatedCost: 1440,
    isoDate: '2026-11-26',
    urgency: 'Medium',
    poRaised: false,
  },
];
