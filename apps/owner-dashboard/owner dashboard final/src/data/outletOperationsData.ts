import { OutletId } from './dashboardData';

export type SpecificOutletId = Exclude<OutletId, 'all' | 'jevan-store'>;

export type AuthRole =
  | 'owner'
  | 'outlet-manager'
  | 'cashier'
  | 'captain'
  | 'kitchen-lead';

export const AUTH_ROLE_META: Record<
  AuthRole,
  { label: string; userName: string; initials: string; description: string }
> = {
  owner: {
    label: 'Owner',
    userName: 'Riya Sharma',
    initials: 'RS',
    description: 'Full multi-outlet access & financial controls',
  },
  'outlet-manager': {
    label: 'Outlet Manager',
    userName: 'Assigned Manager',
    initials: 'OM',
    description: 'Full operational access locked to assigned outlet',
  },
  cashier: {
    label: 'Cashier',
    userName: 'Billing Cashier',
    initials: 'CA',
    description: 'POS orders, tables, customers & cash/payment settlements',
  },
  captain: {
    label: 'Captain',
    userName: 'Floor Captain',
    initials: 'CP',
    description: 'Live orders, KDS view, floor tables & menu availability',
  },
  'kitchen-lead': {
    label: 'Kitchen Lead',
    userName: 'Head Chef',
    initials: 'KL',
    description: 'KDS stations, item availability & kitchen stock alerts',
  },
};

export type OutletNavRoute =
  | 'outlet-dashboard'
  // 2. POS & Orders
  | 'outlet-pos-live-orders'
  | 'outlet-pos-order-history'
  | 'outlet-pos-cancelled-orders'
  | 'outlet-pos-refunds'
  // 3. Kitchen Display (KDS)
  | 'outlet-kds-system'
  | 'outlet-kds-history'
  // 4. Table Management
  | 'outlet-table-floor-plan'
  | 'outlet-table-status'
  | 'outlet-table-reservations'
  | 'outlet-table-qr-codes'
  // 5. Menu Management
  | 'outlet-menu-add'
  | 'outlet-menu-images'
  | 'outlet-menu-template'
  // 6. Inventory Management
  | 'outlet-inv-overview'
  | 'outlet-inv-setup'
  | 'outlet-inv-units'
  | 'outlet-inv-stock-in'
  | 'outlet-inv-stock-out'
  | 'outlet-inv-low-stock'
  | 'outlet-inv-adjustment'
  | 'outlet-inv-wastage'
  | 'outlet-inv-transfer'
  // 7. Purchase & Suppliers
  | 'outlet-pur-suppliers'
  | 'outlet-pur-orders'
  | 'outlet-pur-grn'
  | 'outlet-pur-history'
  | 'outlet-pur-payments'
  // 8. Expenses Management
  | 'outlet-exp-add'
  | 'outlet-exp-categories'
  | 'outlet-exp-history'
  | 'outlet-exp-approvals'
  // 9. Staff Management
  | 'outlet-staff-employees'
  | 'outlet-staff-attendance'
  | 'outlet-staff-shifts'
  | 'outlet-staff-roles'
  // 10. Customer Management
  | 'outlet-cust-list'
  | 'outlet-cust-history'
  | 'outlet-cust-feedback'
  // 11. Sales & Analytics
  | 'outlet-sales-overview'
  | 'outlet-sales-item-wise'
  | 'outlet-sales-tax'
  | 'outlet-sales-discount'
  | 'outlet-sales-category-wise'
  | 'outlet-sales-peak-hours'
  | 'outlet-sales-order-source'
  // 12. Cash & Payments
  | 'outlet-pay-cash'
  | 'outlet-pay-upi'
  | 'outlet-pay-card'
  | 'outlet-pay-online-settlements'
  | 'outlet-pay-part-payment'
  // 13. Reports & GST
  | 'outlet-rep-daily-sales'
  | 'outlet-rep-stock-summary'
  | 'outlet-rep-purchase'
  | 'outlet-rep-expense'
  | 'outlet-rep-gst'
  | 'outlet-rep-profit-loss'
  | 'outlet-rep-day-closing'
  // 14. Notifications
  | 'outlet-notifications'
  // 15. Outlet Settings
  | 'outlet-set-profile'
  | 'outlet-set-hours'
  | 'outlet-set-tax'
  | 'outlet-set-payment';

export interface OutletOrderRecord {
  id: string;
  billNo: string;
  outletId: SpecificOutletId;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  channel: 'Dine In' | 'Pick Up' | 'Delivery' | 'Zomato' | 'Swiggy';
  tableOrRef: string;
  itemsCount: number;
  itemsSummary: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentMode: 'UPI' | 'Cash' | 'Card' | 'Online Paid' | 'Credit / Due';
  status: 'Completed' | 'Preparing' | 'Due' | 'Cancelled';
}

export interface KotTicket {
  id: string;
  kotNo: string;
  outletId: SpecificOutletId;
  orderNo: string;
  tableOrChannel: string;
  station: 'Main Kitchen' | 'Tandoor' | 'Beverages & Bar' | 'Desserts';
  captain: string;
  createdAt: string;
  elapsedMinutes: number;
  status: 'New' | 'Preparing' | 'Ready' | 'Served' | 'Cancelled';
  items: { name: string; qty: number; note?: string }[];
}

export interface DuePaymentRecord {
  id: string;
  billNo: string;
  outletId: SpecificOutletId;
  partyName: string;
  phone: string;
  location?: string;
  orderChannel?: string;
  type: 'Corporate Tab' | 'Regular Customer' | 'Aggregator COD' | 'Event Advance';
  billDate: string;
  dueDate: string;
  totalBill: number;
  paidAmount: number;
  dueAmount: number;
  status: 'Pending' | 'Partially Paid' | 'Overdue' | 'Settled';
  itemsSummary?: string;
}

export type SettlementTenderMode = 'Cash' | 'Online/UPI' | 'Card';

export interface PartPaymentInstallment {
  id: string;
  partNo: number;
  amount: number;
  mode: SettlementTenderMode;
  paidAt: string;
  referenceNo: string;
  remarks: string;
}

export interface PartPaymentDishLine {
  name: string;
  qty: number;
  rate: number;
  amount: number;
}

export interface PartPaymentKotRef {
  kotNo: string;
  station: string;
  captain: string;
  createdAt: string;
  status: string;
  itemsSummary: string;
}

export interface PartPaymentRecord {
  id: string;
  billNo: string;
  outletId: SpecificOutletId;
  customerName: string;
  phone: string;
  location: string;
  orderChannel: string;
  billDate: string;
  subtotal: number;
  discount: number;
  tax: number;
  totalBill: number;
  paidAmount: number;
  dueAmount: number;
  status: 'Partially Settled' | 'Split Settled';
  dishes: PartPaymentDishLine[];
  kots: PartPaymentKotRef[];
  parts: PartPaymentInstallment[];
}

export type CategoryPortionBehavior = 'standard' | 'pizza' | 'plate';

export interface OutletMenuCategory {
  id: string;
  outletId: SpecificOutletId;
  name: string;
  portionBehavior: CategoryPortionBehavior;
  description?: string;
}

export interface OutletMenuItem {
  id: string;
  outletId: SpecificOutletId;
  name: string;
  category: string;
  veg: boolean;
  price: number;
  gstPct: number;
  inStock: boolean;
  hasImage: boolean;
  imageUrl?: string;
  imageLabel?: string;
  shortCode?: string;
  kitchenNotes?: string;
  portionMode?: CategoryPortionBehavior;
  pizzaPrices?: { small: number; medium: number; large: number };
  pizzaCrusts?: string[];
  platePrices?: { half: number; full: number };
}

export interface OutletDiscount {
  id: string;
  outletId: SpecificOutletId;
  code: string;
  title: string;
  type: 'Percentage' | 'Flat' | 'Combo';
  valueLabel: string;
  minOrder: number;
  applicableOn: 'All Channels' | 'Dine In' | 'Pick Up' | 'Direct Online';
  redemptions: number;
  active: boolean;
}

export interface ReportNotificationRule {
  id: string;
  outletId: SpecificOutletId;
  reportName: string;
  frequency: 'Daily' | 'Weekly' | 'Real-time Alert';
  scheduleTime: string;
  channels: ('Email' | 'WhatsApp' | 'POS Push')[];
  recipients: string;
  enabled: boolean;
}

export interface DeliveryRider {
  id: string;
  outletId: SpecificOutletId;
  name: string;
  phone: string;
  vehicleNo: string;
  status: 'Available' | 'Out for Delivery' | 'Break';
  activeOrderNo?: string;
  completedToday: number;
  avgMinutes: number;
}

export interface DeliveryZoneTask {
  id: string;
  orderNo: string;
  outletId: SpecificOutletId;
  customerName: string;
  locality: string;
  distanceKm: number;
  riderName: string | null;
  amount: number;
  etaMinutes: number;
  status: 'Unassigned' | 'Dispatched' | 'Delivered';
}

export interface OutletConfigSettings {
  outletId: SpecificOutletId;
  autoAcceptOnline: boolean;
  autoPrintKot: boolean;
  enableServiceCharge: boolean;
  serviceChargePct: number;
  packagingChargeFlat: number;
  roundOffBills: boolean;
  requireCaptainPin: boolean;
  openingCashFloat: number;
  openingHours: string;
}

export interface OutletExpenseRecord {
  id: string;
  outletId: SpecificOutletId;
  date: string;
  voucherNo: string;
  category: string;
  description: string;
  paidTo: string;
  mode: 'Cash Drawer' | 'UPI' | 'Bank Transfer' | 'Card';
  amount: number;
  status: 'Approved' | 'Pending';
}

export interface OutletStaffUser {
  id: string;
  outletId: SpecificOutletId;
  name: string;
  role: 'Outlet Manager' | 'Cashier' | 'Captain' | 'Kitchen Lead' | 'Delivery Coordinator';
  phone: string;
  pinCode: string;
  shift: string;
  lastActive: string;
  active: boolean;
}

export interface OutletUserLog {
  id: string;
  outletId: SpecificOutletId;
  timestamp: string;
  userName: string;
  role: string;
  terminal: string;
  action: string;
  detail: string;
  category: 'Auth' | 'Billing' | 'Discount' | 'KOT';
}

export interface JevanEcosystemProduct {
  id: string;
  name: string;
  tagline: string;
  description: string;
  priceLabel: string;
  category: 'Kitchen & Ops' | 'Growth & QR' | 'Finance & Store';
  installedOutlets: SpecificOutletId[];
}

export interface OutletAuditEntry {
  id: string;
  outletId: SpecificOutletId;
  timestamp: string;
  actor: string;
  module: 'Menu & Pricing' | 'Billing & Void' | 'Tax & Config' | 'User Access';
  action: string;
  beforeValue: string;
  afterValue: string;
  severity: 'Info' | 'Warning' | 'Critical';
}

export const SPECIFIC_OUTLET_LABELS: Record<SpecificOutletId, string> = {
  indore: 'Indore Outlet',
  bhopal: 'Bhopal Outlet',
  ujjain: 'Ujjain Outlet',
  dewas: 'Dewas Outlet',
};

export const INITIAL_OUTLET_ORDERS: OutletOrderRecord[] = [
  {
    id: 'ord-ind-1',
    billNo: 'IND-4821',
    outletId: 'indore',
    createdAt: '12 Dec, 00:32 AM',
    customerName: 'Table T-04 (Walk-in)',
    customerPhone: '+91 98260 11223',
    channel: 'Dine In',
    tableOrRef: 'Hall T-04',
    itemsCount: 5,
    itemsSummary: '2x Malwa Special Thali, 2x Butter Naan, 1x Masala Chaas',
    subtotal: 1280,
    tax: 64,
    discount: 0,
    total: 1344,
    paymentMode: 'UPI',
    status: 'Completed',
  },
  {
    id: 'ord-ind-2',
    billNo: 'IND-4820',
    outletId: 'indore',
    createdAt: '12 Dec, 00:18 AM',
    customerName: 'Raghavendra Tech Pvt Ltd',
    customerPhone: '+91 98260 99012',
    channel: 'Delivery',
    tableOrRef: 'DLV-209',
    itemsCount: 8,
    itemsSummary: '6x Executive Thali, 2x Gulab Jamun (4 pcs)',
    subtotal: 2450,
    tax: 122.5,
    discount: 150,
    total: 2423,
    paymentMode: 'Credit / Due',
    status: 'Due',
  },
  {
    id: 'ord-ind-3',
    billNo: 'IND-4819',
    outletId: 'indore',
    createdAt: '11 Dec, 11:46 PM',
    customerName: 'Ananya Sharma',
    customerPhone: '+91 99812 55410',
    channel: 'Zomato',
    tableOrRef: 'ZMT-88241',
    itemsCount: 3,
    itemsSummary: '1x Paneer Lababdar, 4x Tandoori Roti, 1x Jeera Rice',
    subtotal: 760,
    tax: 38,
    discount: 80,
    total: 718,
    paymentMode: 'Online Paid',
    status: 'Completed',
  },
  {
    id: 'ord-ind-4',
    billNo: 'IND-4818',
    outletId: 'indore',
    createdAt: '11 Dec, 11:20 PM',
    customerName: 'Vikram Joshi',
    customerPhone: '+91 97550 32144',
    channel: 'Pick Up',
    tableOrRef: 'PKP-114',
    itemsCount: 4,
    itemsSummary: '2x Dal Bafla Combo, 2x Kesar Lassi',
    subtotal: 820,
    tax: 41,
    discount: 0,
    total: 861,
    paymentMode: 'Cash',
    status: 'Preparing',
  },
  {
    id: 'ord-bhp-1',
    billNo: 'BHP-3108',
    outletId: 'bhopal',
    createdAt: '12 Dec, 00:25 AM',
    customerName: 'Table A-02 (Arera)',
    customerPhone: '+91 98261 44012',
    channel: 'Dine In',
    tableOrRef: 'AC Hall A-02',
    itemsCount: 6,
    itemsSummary: '3x Bhopali Royal Thali, 3x Fresh Lime Soda',
    subtotal: 1620,
    tax: 81,
    discount: 100,
    total: 1601,
    paymentMode: 'Card',
    status: 'Completed',
  },
  {
    id: 'ord-bhp-2',
    billNo: 'BHP-3107',
    outletId: 'bhopal',
    createdAt: '11 Dec, 11:55 PM',
    customerName: 'Meera Tiwari',
    customerPhone: '+91 94250 11890',
    channel: 'Swiggy',
    tableOrRef: 'SWG-55410',
    itemsCount: 4,
    itemsSummary: '2x Paneer Tikka Masala, 4x Garlic Naan',
    subtotal: 980,
    tax: 49,
    discount: 120,
    total: 909,
    paymentMode: 'Online Paid',
    status: 'Completed',
  },
  {
    id: 'ord-bhp-3',
    billNo: 'BHP-3106',
    outletId: 'bhopal',
    createdAt: '11 Dec, 11:10 PM',
    customerName: 'Bhopal Lakeview Club',
    customerPhone: '+91 98931 20045',
    channel: 'Delivery',
    tableOrRef: 'DLV-119',
    itemsCount: 12,
    itemsSummary: '10x Veg Biryani Box, 2x Raita Bowl',
    subtotal: 3100,
    tax: 155,
    discount: 0,
    total: 3255,
    paymentMode: 'Credit / Due',
    status: 'Due',
  },
  {
    id: 'ord-ujj-1',
    billNo: 'UJJ-2041',
    outletId: 'ujjain',
    createdAt: '12 Dec, 00:12 AM',
    customerName: 'Table G-01',
    customerPhone: '+91 98930 77812',
    channel: 'Dine In',
    tableOrRef: 'Ground G-01',
    itemsCount: 4,
    itemsSummary: '2x Mahakal Prasad Thali, 2x Butter Milk',
    subtotal: 680,
    tax: 34,
    discount: 0,
    total: 714,
    paymentMode: 'UPI',
    status: 'Completed',
  },
  {
    id: 'ord-ujj-2',
    billNo: 'UJJ-2040',
    outletId: 'ujjain',
    createdAt: '11 Dec, 11:30 PM',
    customerName: 'Sandeep Gupta',
    customerPhone: '+91 97520 66211',
    channel: 'Pick Up',
    tableOrRef: 'PKP-088',
    itemsCount: 3,
    itemsSummary: '1x Sev Tamatar, 4x Tawa Roti, 1x Dal Fry',
    subtotal: 490,
    tax: 24.5,
    discount: 40,
    total: 475,
    paymentMode: 'Cash',
    status: 'Completed',
  },
  {
    id: 'ord-dws-1',
    billNo: 'DWS-1409',
    outletId: 'dewas',
    createdAt: '11 Dec, 11:40 PM',
    customerName: 'Table D-03',
    customerPhone: '+91 99260 33198',
    channel: 'Dine In',
    tableOrRef: 'Family D-03',
    itemsCount: 5,
    itemsSummary: '2x Jevan Special Thali, 1x Veg Manchurian, 2x Cold Coffee',
    subtotal: 940,
    tax: 47,
    discount: 0,
    total: 987,
    paymentMode: 'UPI',
    status: 'Preparing',
  },
  {
    id: 'ord-dws-2',
    billNo: 'DWS-1408',
    outletId: 'dewas',
    createdAt: '11 Dec, 10:55 PM',
    customerName: 'Dewas Industrial Assoc.',
    customerPhone: '+91 98270 11290',
    channel: 'Delivery',
    tableOrRef: 'DLV-042',
    itemsCount: 7,
    itemsSummary: '7x Deluxe Lunch Pack',
    subtotal: 1750,
    tax: 87.5,
    discount: 75,
    total: 1763,
    paymentMode: 'Credit / Due',
    status: 'Due',
  },
];

export const INITIAL_KOT_TICKETS: KotTicket[] = [
  {
    id: 'kot-1',
    kotNo: 'KOT-781',
    outletId: 'indore',
    orderNo: 'IND-4822',
    tableOrChannel: 'Table T-02',
    station: 'Main Kitchen',
    captain: 'Rohan M.',
    createdAt: '00:42 AM',
    elapsedMinutes: 8,
    status: 'Preparing',
    items: [
      { name: 'Paneer Lababdar', qty: 2, note: 'Medium spicy' },
      { name: 'Dal Tadka Fry', qty: 1 },
      { name: 'Jeera Rice', qty: 2 },
    ],
  },
  {
    id: 'kot-2',
    kotNo: 'KOT-782',
    outletId: 'indore',
    orderNo: 'IND-4822',
    tableOrChannel: 'Table T-02',
    station: 'Tandoor',
    captain: 'Rohan M.',
    createdAt: '00:43 AM',
    elapsedMinutes: 7,
    status: 'Ready',
    items: [
      { name: 'Butter Naan', qty: 6 },
      { name: 'Missi Roti', qty: 2, note: 'Extra ghee' },
    ],
  },
  {
    id: 'kot-3',
    kotNo: 'KOT-783',
    outletId: 'indore',
    orderNo: 'ZMT-88249',
    tableOrChannel: 'Zomato Delivery',
    station: 'Main Kitchen',
    captain: 'Auto POS',
    createdAt: '00:36 AM',
    elapsedMinutes: 14,
    status: 'Preparing',
    items: [
      { name: 'Jevan Special Malwa Thali', qty: 2, note: 'No onion garlic on 1' },
      { name: 'Gulab Jamun (2 pcs)', qty: 2 },
    ],
  },
  {
    id: 'kot-4',
    kotNo: 'KOT-780',
    outletId: 'indore',
    orderNo: 'PKP-114',
    tableOrChannel: 'Pick Up #114',
    station: 'Beverages & Bar',
    captain: 'Priya S.',
    createdAt: '00:29 AM',
    elapsedMinutes: 21,
    status: 'Served',
    items: [{ name: 'Kesar Badam Lassi', qty: 2, note: 'Less sugar' }],
  },
  {
    id: 'kot-5',
    kotNo: 'KOT-512',
    outletId: 'bhopal',
    orderNo: 'BHP-3109',
    tableOrChannel: 'Table A-05',
    station: 'Main Kitchen',
    captain: 'Kunal V.',
    createdAt: '00:40 AM',
    elapsedMinutes: 10,
    status: 'Preparing',
    items: [
      { name: 'Bhopali Royal Thali', qty: 3 },
      { name: 'Veg Pulao', qty: 1 },
    ],
  },
  {
    id: 'kot-6',
    kotNo: 'KOT-513',
    outletId: 'bhopal',
    orderNo: 'SWG-55418',
    tableOrChannel: 'Swiggy Delivery',
    station: 'Tandoor',
    captain: 'Auto POS',
    createdAt: '00:34 AM',
    elapsedMinutes: 16,
    status: 'Ready',
    items: [
      { name: 'Paneer Tikka Platter', qty: 2 },
      { name: 'Garlic Naan', qty: 4 },
    ],
  },
  {
    id: 'kot-7',
    kotNo: 'KOT-309',
    outletId: 'ujjain',
    orderNo: 'UJJ-2042',
    tableOrChannel: 'Table G-03',
    station: 'Main Kitchen',
    captain: 'Devendra K.',
    createdAt: '00:38 AM',
    elapsedMinutes: 12,
    status: 'Preparing',
    items: [
      { name: 'Mahakal Sattvic Thali', qty: 2, note: 'Pure Jain / No Onion-Garlic' },
      { name: 'Shrikhand Bowl', qty: 2 },
    ],
  },
  {
    id: 'kot-8',
    kotNo: 'KOT-194',
    outletId: 'dewas',
    orderNo: 'DWS-1409',
    tableOrChannel: 'Table D-03',
    station: 'Main Kitchen',
    captain: 'Suresh P.',
    createdAt: '00:35 AM',
    elapsedMinutes: 15,
    status: 'Preparing',
    items: [
      { name: 'Jevan Special Thali', qty: 2 },
      { name: 'Veg Manchurian Dry', qty: 1 },
    ],
  },
];

export const INITIAL_DUE_PAYMENTS: DuePaymentRecord[] = [
  {
    id: 'due-1',
    billNo: 'IND-4820',
    outletId: 'indore',
    partyName: 'Raghavendra Tech Pvt Ltd',
    phone: '+91 98260 99012',
    location: 'Vijay Nagar, Indore',
    orderChannel: 'Delivery (DLV-209)',
    type: 'Corporate Tab',
    billDate: '2026-12-11',
    dueDate: '2026-12-18',
    totalBill: 2423,
    paidAmount: 0,
    dueAmount: 2423,
    status: 'Pending',
    itemsSummary: '6x Executive Thali, 2x Gulab Jamun (4 pcs)',
  },
  {
    id: 'due-2',
    billNo: 'IND-4752',
    outletId: 'indore',
    partyName: 'Malwa Textiles Dinner Event',
    phone: '+91 98262 10455',
    location: 'Palasia, Indore',
    orderChannel: 'Dine In (Banquet B-1)',
    type: 'Event Advance',
    billDate: '2026-12-04',
    dueDate: '2026-12-10',
    totalBill: 18500,
    paidAmount: 10000,
    dueAmount: 8500,
    status: 'Overdue',
    itemsSummary: '35x Jevan Special Malwa Thali, 15x Paneer Tikka Starter, 30x Masala Chaas',
  },
  {
    id: 'due-3',
    billNo: 'IND-4798',
    outletId: 'indore',
    partyName: 'Dr. Amitabh Kulkarni',
    phone: '+91 94250 88211',
    location: 'Saket Nagar, Indore',
    orderChannel: 'Dine In (Table T-06)',
    type: 'Regular Customer',
    billDate: '2026-12-09',
    dueDate: '2026-12-15',
    totalBill: 1640,
    paidAmount: 640,
    dueAmount: 1000,
    status: 'Partially Paid',
    itemsSummary: '2x Paneer Lababdar, 6x Butter Naan, 1x Dal Tadka Fry, 2x Kesar Badam Lassi',
  },
  {
    id: 'due-4',
    billNo: 'BHP-3106',
    outletId: 'bhopal',
    partyName: 'Bhopal Lakeview Club',
    phone: '+91 98931 20045',
    location: 'Shyamla Hills, Bhopal',
    orderChannel: 'Delivery (DLV-119)',
    type: 'Corporate Tab',
    billDate: '2026-12-11',
    dueDate: '2026-12-18',
    totalBill: 3255,
    paidAmount: 0,
    dueAmount: 3255,
    status: 'Pending',
    itemsSummary: '10x Veg Biryani Box, 2x Raita Bowl',
  },
  {
    id: 'due-5',
    billNo: 'BHP-3064',
    outletId: 'bhopal',
    partyName: 'Arera Rotary Meet',
    phone: '+91 98261 77420',
    location: 'Arera Colony, Bhopal',
    orderChannel: 'Dine In (Hall A-10)',
    type: 'Event Advance',
    billDate: '2026-12-02',
    dueDate: '2026-12-09',
    totalBill: 12400,
    paidAmount: 5000,
    dueAmount: 7400,
    status: 'Overdue',
    itemsSummary: '24x Bhopali Royal Thali, 12x Paneer Tikka, 24x Cold Coffee',
  },
  {
    id: 'due-6',
    billNo: 'UJJ-2019',
    outletId: 'ujjain',
    partyName: 'Shipra Travels Group',
    phone: '+91 97521 34098',
    location: 'Freeganj, Ujjain',
    orderChannel: 'Dine In (Group Hall G-2)',
    type: 'Corporate Tab',
    billDate: '2026-12-08',
    dueDate: '2026-12-14',
    totalBill: 4800,
    paidAmount: 2000,
    dueAmount: 2800,
    status: 'Partially Paid',
    itemsSummary: '12x Mahakal Prasad Thali, 6x Butter Milk',
  },
  {
    id: 'due-7',
    billNo: 'DWS-1408',
    outletId: 'dewas',
    partyName: 'Dewas Industrial Assoc.',
    phone: '+91 98270 11290',
    location: 'AB Road, Dewas',
    orderChannel: 'Delivery (DLV-042)',
    type: 'Corporate Tab',
    billDate: '2026-12-11',
    dueDate: '2026-12-17',
    totalBill: 1763,
    paidAmount: 0,
    dueAmount: 1763,
    status: 'Pending',
    itemsSummary: '7x Deluxe Lunch Pack',
  },
];

export const INITIAL_PART_PAYMENTS: PartPaymentRecord[] = [
  {
    id: 'pp-ind-1',
    billNo: 'IND-4752',
    outletId: 'indore',
    customerName: 'Malwa Textiles Dinner Event',
    phone: '+91 98262 10455',
    location: 'Palasia, Indore',
    orderChannel: 'Dine In (Banquet B-1)',
    billDate: '04 Dec 2026, 08:40 PM',
    subtotal: 18000,
    discount: 381,
    tax: 881,
    totalBill: 18500,
    paidAmount: 10000,
    dueAmount: 8500,
    status: 'Partially Settled',
    dishes: [
      { name: 'Jevan Special Malwa Thali', qty: 35, rate: 320, amount: 11200 },
      { name: 'Tandoori Paneer Tikka', qty: 15, rate: 260, amount: 3900 },
      { name: 'Kesar Badam Lassi', qty: 30, rate: 96.67, amount: 2900 },
    ],
    kots: [
      {
        kotNo: 'KOT-712',
        station: 'Main Kitchen',
        captain: 'Rohan M.',
        createdAt: '08:15 PM',
        status: 'Served',
        itemsSummary: '35x Jevan Special Malwa Thali',
      },
      {
        kotNo: 'KOT-713',
        station: 'Tandoor',
        captain: 'Rohan M.',
        createdAt: '08:20 PM',
        status: 'Served',
        itemsSummary: '15x Tandoori Paneer Tikka, 30x Kesar Badam Lassi',
      },
    ],
    parts: [
      {
        id: 'pp-ind-1-p1',
        partNo: 1,
        amount: 6000,
        mode: 'Online/UPI',
        paidAt: '04 Dec 2026, 07:55 PM',
        referenceNo: 'UTR633910284511',
        remarks: 'Booking advance via PhonePe QR',
      },
      {
        id: 'pp-ind-1-p2',
        partNo: 2,
        amount: 4000,
        mode: 'Cash',
        paidAt: '04 Dec 2026, 10:15 PM',
        referenceNo: 'CASH-IND-0412',
        remarks: 'Partial counter cash paid after dinner',
      },
    ],
  },
  {
    id: 'pp-ind-2',
    billNo: 'IND-4798',
    outletId: 'indore',
    customerName: 'Dr. Amitabh Kulkarni',
    phone: '+91 94250 88211',
    location: 'Saket Nagar, Indore',
    orderChannel: 'Dine In (Table T-06)',
    billDate: '09 Dec 2026, 09:10 PM',
    subtotal: 1562,
    discount: 0,
    tax: 78,
    totalBill: 1640,
    paidAmount: 640,
    dueAmount: 1000,
    status: 'Partially Settled',
    dishes: [
      { name: 'Paneer Lababdar', qty: 2, rate: 300, amount: 600 },
      { name: 'Butter Naan', qty: 6, rate: 60, amount: 360 },
      { name: 'Dal Tadka Fry', qty: 2, rate: 180, amount: 360 },
      { name: 'Kesar Badam Lassi', qty: 2, rate: 121, amount: 242 },
    ],
    kots: [
      {
        kotNo: 'KOT-754',
        station: 'Main Kitchen',
        captain: 'Priya S.',
        createdAt: '08:35 PM',
        status: 'Served',
        itemsSummary: '2x Paneer Lababdar, 2x Dal Tadka Fry',
      },
      {
        kotNo: 'KOT-755',
        station: 'Tandoor',
        captain: 'Priya S.',
        createdAt: '08:42 PM',
        status: 'Served',
        itemsSummary: '6x Butter Naan, 2x Kesar Badam Lassi',
      },
    ],
    parts: [
      {
        id: 'pp-ind-2-p1',
        partNo: 1,
        amount: 640,
        mode: 'Card',
        paidAt: '09 Dec 2026, 09:20 PM',
        referenceNo: 'RRN634409182210',
        remarks: 'HDFC Visa Card split swipe',
      },
    ],
  },
  {
    id: 'pp-ind-3',
    billNo: 'IND-4817',
    outletId: 'indore',
    customerName: 'Table T-09 (Kiran Patel)',
    phone: '+91 98260 44128',
    location: 'Vijay Nagar, Indore',
    orderChannel: 'Dine In (Table T-09)',
    billDate: '11 Dec 2026, 09:45 PM',
    subtotal: 1800,
    discount: 90,
    tax: 90,
    totalBill: 1800,
    paidAmount: 1800,
    dueAmount: 0,
    status: 'Split Settled',
    dishes: [
      { name: 'Jevan Special Malwa Thali', qty: 3, rate: 320, amount: 960 },
      { name: 'Paneer Lababdar', qty: 2, rate: 300, amount: 600 },
      { name: 'Butter Naan', qty: 4, rate: 60, amount: 240 },
    ],
    kots: [
      {
        kotNo: 'KOT-774',
        station: 'Main Kitchen',
        captain: 'Rohan M.',
        createdAt: '09:10 PM',
        status: 'Served',
        itemsSummary: '3x Jevan Special Malwa Thali, 2x Paneer Lababdar, 4x Butter Naan',
      },
    ],
    parts: [
      {
        id: 'pp-ind-3-p1',
        partNo: 1,
        amount: 1000,
        mode: 'Online/UPI',
        paidAt: '11 Dec 2026, 09:50 PM',
        referenceNo: 'UTR634601190221',
        remarks: 'Split payment Part 1 — GPay QR',
      },
      {
        id: 'pp-ind-3-p2',
        partNo: 2,
        amount: 500,
        mode: 'Card',
        paidAt: '11 Dec 2026, 09:51 PM',
        referenceNo: 'RRN634601190298',
        remarks: 'Split payment Part 2 — ICICI Mastercard POS',
      },
      {
        id: 'pp-ind-3-p3',
        partNo: 3,
        amount: 300,
        mode: 'Cash',
        paidAt: '11 Dec 2026, 09:52 PM',
        referenceNo: 'CASH-IND-4817',
        remarks: 'Split payment Part 3 — Counter cash balance',
      },
    ],
  },
  {
    id: 'pp-bhp-1',
    billNo: 'BHP-3064',
    outletId: 'bhopal',
    customerName: 'Arera Rotary Meet',
    phone: '+91 98261 77420',
    location: 'Arera Colony, Bhopal',
    orderChannel: 'Dine In (Hall A-10)',
    billDate: '02 Dec 2026, 08:30 PM',
    subtotal: 12000,
    discount: 190,
    tax: 590,
    totalBill: 12400,
    paidAmount: 5000,
    dueAmount: 7400,
    status: 'Partially Settled',
    dishes: [
      { name: 'Bhopali Royal Thali', qty: 24, rate: 330, amount: 7920 },
      { name: 'Tandoori Paneer Tikka', qty: 12, rate: 270, amount: 3240 },
      { name: 'Fresh Lime Soda', qty: 12, rate: 70, amount: 840 },
    ],
    kots: [
      {
        kotNo: 'KOT-498',
        station: 'Main Kitchen',
        captain: 'Manoj K.',
        createdAt: '08:05 PM',
        status: 'Served',
        itemsSummary: '24x Bhopali Royal Thali, 12x Tandoori Paneer Tikka',
      },
    ],
    parts: [
      {
        id: 'pp-bhp-1-p1',
        partNo: 1,
        amount: 5000,
        mode: 'Online/UPI',
        paidAt: '02 Dec 2026, 06:15 PM',
        referenceNo: 'UTR633702914802',
        remarks: 'Event booking UPI advance',
      },
    ],
  },
  {
    id: 'pp-ujj-1',
    billNo: 'UJJ-2019',
    outletId: 'ujjain',
    customerName: 'Shipra Travels Group',
    phone: '+91 97521 34098',
    location: 'Freeganj, Ujjain',
    orderChannel: 'Dine In (Group Hall G-2)',
    billDate: '08 Dec 2026, 01:45 PM',
    subtotal: 4571,
    discount: 0,
    tax: 229,
    totalBill: 4800,
    paidAmount: 2000,
    dueAmount: 2800,
    status: 'Partially Settled',
    dishes: [
      { name: 'Mahakal Prasad Thali', qty: 12, rate: 310, amount: 3720 },
      { name: 'Kesar Badam Lassi', qty: 8, rate: 106.38, amount: 851 },
    ],
    kots: [
      {
        kotNo: 'KOT-288',
        station: 'Main Kitchen',
        captain: 'Suresh P.',
        createdAt: '01:15 PM',
        status: 'Served',
        itemsSummary: '12x Mahakal Prasad Thali, 8x Kesar Badam Lassi',
      },
    ],
    parts: [
      {
        id: 'pp-ujj-1-p1',
        partNo: 1,
        amount: 1200,
        mode: 'Cash',
        paidAt: '08 Dec 2026, 01:50 PM',
        referenceNo: 'CASH-UJJ-2019',
        remarks: 'Tour coordinator cash advance',
      },
      {
        id: 'pp-ujj-1-p2',
        partNo: 2,
        amount: 800,
        mode: 'Online/UPI',
        paidAt: '08 Dec 2026, 02:05 PM',
        referenceNo: 'UTR634309112450',
        remarks: 'GPay QR part payment',
      },
    ],
  },
  {
    id: 'pp-dws-1',
    billNo: 'DWS-1405',
    outletId: 'dewas',
    customerName: 'Table D-01 (Vikash Jain)',
    phone: '+91 99260 88714',
    location: 'AB Road, Dewas',
    orderChannel: 'Dine In (Table D-01)',
    billDate: '10 Dec 2026, 08:50 PM',
    subtotal: 1200,
    discount: 0,
    tax: 60,
    totalBill: 1260,
    paidAmount: 1260,
    dueAmount: 0,
    status: 'Split Settled',
    dishes: [
      { name: 'Jevan Special Malwa Thali', qty: 3, rate: 310, amount: 930 },
      { name: 'Butter Naan', qty: 5, rate: 54, amount: 270 },
    ],
    kots: [
      {
        kotNo: 'KOT-189',
        station: 'Main Kitchen',
        captain: 'Deepak R.',
        createdAt: '08:15 PM',
        status: 'Served',
        itemsSummary: '3x Jevan Special Malwa Thali, 5x Butter Naan',
      },
    ],
    parts: [
      {
        id: 'pp-dws-1-p1',
        partNo: 1,
        amount: 760,
        mode: 'Card',
        paidAt: '10 Dec 2026, 08:52 PM',
        referenceNo: 'RRN634502284190',
        remarks: 'SBI RuPay Card POS',
      },
      {
        id: 'pp-dws-1-p2',
        partNo: 2,
        amount: 500,
        mode: 'Cash',
        paidAt: '10 Dec 2026, 08:53 PM',
        referenceNo: 'CASH-DWS-1405',
        remarks: 'Counter cash remainder',
      },
    ],
  },
];

const BASE_MENU_CATEGORIES: Omit<OutletMenuCategory, 'id' | 'outletId'>[] = [
  {
    name: 'Freshly made Pizzas',
    portionBehavior: 'pizza',
    description: 'Hand tossed artisan crusts baked fresh in stone oven',
  },
  {
    name: 'Fine Pizza',
    portionBehavior: 'pizza',
    description: 'Gourmet thin-crust and cheese burst pizzas',
  },
  {
    name: 'Main Course',
    portionBehavior: 'plate',
    description: 'Signature curries and rich Indian gravies',
  },
  {
    name: 'Biryani & Rice',
    portionBehavior: 'plate',
    description: 'Dum biryanis and fragrant basmati pulao',
  },
  {
    name: 'Starters',
    portionBehavior: 'plate',
    description: 'Tandoori kebabs and crispy starters',
  },
  {
    name: 'Special Thalis',
    portionBehavior: 'standard',
    description: 'Traditional Malwa & Royal thali platters',
  },
  {
    name: 'Tandoor & Breads',
    portionBehavior: 'standard',
    description: 'Clay oven naan, roti and parathas',
  },
  {
    name: 'Beverages',
    portionBehavior: 'standard',
    description: 'Lassi, mocktails and chilled drinks',
  },
  {
    name: 'Indian Desserts',
    portionBehavior: 'standard',
    description: 'Warm gulab jamun, rabdi and traditional sweets',
  },
];

export const INITIAL_OUTLET_MENU_CATEGORIES: OutletMenuCategory[] = (
  ['indore', 'bhopal', 'ujjain', 'dewas'] as SpecificOutletId[]
).flatMap((outletId) =>
  BASE_MENU_CATEGORIES.map((cat, idx) => ({
    ...cat,
    id: `${outletId}-cat-${idx + 1}`,
    outletId,
  }))
);

const BASE_MENU_CATALOG: Omit<OutletMenuItem, 'id' | 'outletId'>[] = [
  {
    name: 'Capsicum & Onion Pizza',
    category: 'Freshly made Pizzas',
    veg: true,
    price: 259,
    gstPct: 5,
    inStock: true,
    hasImage: true,
    imageLabel: 'Capsicum Pizza',
    shortCode: 'COP01',
    kitchenNotes: 'Freshly made dough, extra mozzarella option',
    portionMode: 'pizza',
    pizzaPrices: { small: 199, medium: 259, large: 449 },
    pizzaCrusts: ['Cheese Burst', 'Thin & Crispy Crust', 'Pan Base Hand Tossed'],
  },
  {
    name: 'Jevan Special Malwa Thali',
    category: 'Special Thalis',
    veg: true,
    price: 320,
    gstPct: 5,
    inStock: true,
    hasImage: true,
    imageLabel: 'Malwa Thali',
    shortCode: 'MT01',
    portionMode: 'standard',
  },
  {
    name: 'Dal Bafla Royal Platter',
    category: 'Special Thalis',
    veg: true,
    price: 280,
    gstPct: 5,
    inStock: true,
    hasImage: true,
    imageLabel: 'Dal Bafla',
    shortCode: 'DB02',
    portionMode: 'standard',
  },
  {
    name: 'Paneer Lababdar',
    category: 'Main Course',
    veg: true,
    price: 300,
    gstPct: 5,
    inStock: true,
    hasImage: true,
    imageLabel: 'Paneer Lababdar',
    shortCode: 'PL03',
    kitchenNotes: 'Medium spicy rich tomato cashew gravy',
    portionMode: 'plate',
    platePrices: { half: 180, full: 300 },
  },
  {
    name: 'Dal Tadka Fry',
    category: 'Main Course',
    veg: true,
    price: 180,
    gstPct: 5,
    inStock: true,
    hasImage: false,
    shortCode: 'DT04',
    portionMode: 'plate',
    platePrices: { half: 110, full: 180 },
  },
  {
    name: 'Butter Naan',
    category: 'Tandoor & Breads',
    veg: true,
    price: 60,
    gstPct: 5,
    inStock: true,
    hasImage: false,
    shortCode: 'BN05',
    portionMode: 'standard',
  },
  {
    name: 'Tandoori Paneer Tikka',
    category: 'Starters',
    veg: true,
    price: 260,
    gstPct: 5,
    inStock: true,
    hasImage: true,
    imageLabel: 'Paneer Tikka',
    shortCode: 'TPT06',
    kitchenNotes: 'Served with mint chutney and pickled onions',
    portionMode: 'plate',
    platePrices: { half: 160, full: 260 },
  },
  {
    name: 'Crispy Corn Salt & Pepper',
    category: 'Starters',
    veg: true,
    price: 210,
    gstPct: 5,
    inStock: false,
    hasImage: false,
    shortCode: 'CC07',
    portionMode: 'plate',
    platePrices: { half: 130, full: 210 },
  },
  {
    name: 'Kesar Badam Lassi',
    category: 'Beverages',
    veg: true,
    price: 110,
    gstPct: 5,
    inStock: true,
    hasImage: false,
    shortCode: 'KBL08',
    portionMode: 'standard',
  },
];

export const INITIAL_OUTLET_MENU_ITEMS: OutletMenuItem[] = (
  ['indore', 'bhopal', 'ujjain', 'dewas'] as SpecificOutletId[]
).flatMap((outletId, oIdx) =>
  BASE_MENU_CATALOG.map((item, iIdx) => ({
    ...item,
    id: `${outletId}-menu-${iIdx + 1}`,
    outletId,
    price: item.price + (oIdx === 0 ? 0 : oIdx === 1 ? 10 : -10),
    inStock: oIdx === 2 && iIdx === 6 ? true : item.inStock,
  }))
);

export const INITIAL_OUTLET_DISCOUNTS: OutletDiscount[] = [
  {
    id: 'disc-1',
    outletId: 'indore',
    code: 'JEVAN15',
    title: 'Weekend Family Feast 15% Off',
    type: 'Percentage',
    valueLabel: '15% Off (Max ₹250)',
    minOrder: 699,
    applicableOn: 'All Channels',
    redemptions: 48,
    active: true,
  },
  {
    id: 'disc-2',
    outletId: 'indore',
    code: 'THALI100',
    title: 'Flat ₹100 Off on 2+ Thalis',
    type: 'Flat',
    valueLabel: '₹100 Off',
    minOrder: 599,
    applicableOn: 'Dine In',
    redemptions: 31,
    active: true,
  },
  {
    id: 'disc-3',
    outletId: 'bhopal',
    code: 'BHOPAL20',
    title: 'Arera Launch Offer',
    type: 'Percentage',
    valueLabel: '20% Off (Max ₹300)',
    minOrder: 799,
    applicableOn: 'Direct Online',
    redemptions: 27,
    active: true,
  },
  {
    id: 'disc-4',
    outletId: 'ujjain',
    code: 'PICKUP50',
    title: 'Self Pick-Up Saver',
    type: 'Flat',
    valueLabel: '₹50 Off',
    minOrder: 349,
    applicableOn: 'Pick Up',
    redemptions: 19,
    active: true,
  },
  {
    id: 'disc-5',
    outletId: 'dewas',
    code: 'CORP10',
    title: 'Industrial Park Lunch 10%',
    type: 'Percentage',
    valueLabel: '10% Off',
    minOrder: 499,
    applicableOn: 'All Channels',
    redemptions: 14,
    active: false,
  },
];

export const INITIAL_REPORT_NOTIFICATIONS: ReportNotificationRule[] = (
  ['indore', 'bhopal', 'ujjain', 'dewas'] as SpecificOutletId[]
).flatMap((outletId) => [
  {
    id: `${outletId}-rn-1`,
    outletId,
    reportName: 'Day End Summary (Z-Report)',
    frequency: 'Daily',
    scheduleTime: '11:30 PM',
    channels: ['Email', 'WhatsApp'],
    recipients: 'riya@jevanpos.in, outlet-mgr@jevanpos.in',
    enabled: true,
  },
  {
    id: `${outletId}-rn-2`,
    outletId,
    reportName: 'High Discount & Bill Void Alert',
    frequency: 'Real-time Alert',
    scheduleTime: 'Instant (> ₹250)',
    channels: ['WhatsApp', 'POS Push'],
    recipients: 'riya@jevanpos.in',
    enabled: true,
  },
  {
    id: `${outletId}-rn-3`,
    outletId,
    reportName: 'Weekly Tax & GST Summary',
    frequency: 'Weekly',
    scheduleTime: 'Mon, 09:00 AM',
    channels: ['Email'],
    recipients: 'accounts@jevanpos.in',
    enabled: outletId !== 'dewas',
  },
]);

export const INITIAL_DELIVERY_RIDERS: DeliveryRider[] = [
  {
    id: 'rid-1',
    outletId: 'indore',
    name: 'Mahesh Solanki',
    phone: '+91 98260 51001',
    vehicleNo: 'MP-09-QC-4412',
    status: 'Out for Delivery',
    activeOrderNo: 'DLV-209',
    completedToday: 14,
    avgMinutes: 24,
  },
  {
    id: 'rid-2',
    outletId: 'indore',
    name: 'Deepak Verma',
    phone: '+91 98260 51002',
    vehicleNo: 'MP-09-AB-9920',
    status: 'Available',
    completedToday: 11,
    avgMinutes: 22,
  },
  {
    id: 'rid-3',
    outletId: 'bhopal',
    name: 'Farhan Khan',
    phone: '+91 98261 62011',
    vehicleNo: 'MP-04-ZK-1182',
    status: 'Out for Delivery',
    activeOrderNo: 'DLV-119',
    completedToday: 12,
    avgMinutes: 26,
  },
  {
    id: 'rid-4',
    outletId: 'ujjain',
    name: 'Ravi Chouhan',
    phone: '+91 98930 88102',
    vehicleNo: 'MP-13-MT-7301',
    status: 'Available',
    completedToday: 8,
    avgMinutes: 19,
  },
  {
    id: 'rid-5',
    outletId: 'dewas',
    name: 'Lokesh Patidar',
    phone: '+91 99260 11804',
    vehicleNo: 'MP-41-CB-3019',
    status: 'Out for Delivery',
    activeOrderNo: 'DLV-042',
    completedToday: 6,
    avgMinutes: 21,
  },
];

export const INITIAL_DELIVERY_TASKS: DeliveryZoneTask[] = [
  {
    id: 'dt-1',
    orderNo: 'DLV-212',
    outletId: 'indore',
    customerName: 'Shruti Jain',
    locality: 'Scheme No. 78, Vijay Nagar',
    distanceKm: 2.4,
    riderName: null,
    amount: 790,
    etaMinutes: 22,
    status: 'Unassigned',
  },
  {
    id: 'dt-2',
    orderNo: 'DLV-209',
    outletId: 'indore',
    customerName: 'Raghavendra Tech Pvt Ltd',
    locality: 'AB Road, Orbit Mall',
    distanceKm: 3.1,
    riderName: 'Mahesh Solanki',
    amount: 2423,
    etaMinutes: 14,
    status: 'Dispatched',
  },
  {
    id: 'dt-3',
    orderNo: 'DLV-121',
    outletId: 'bhopal',
    customerName: 'Nikhil Saxena',
    locality: 'MP Nagar Zone II',
    distanceKm: 2.9,
    riderName: null,
    amount: 640,
    etaMinutes: 25,
    status: 'Unassigned',
  },
  {
    id: 'dt-4',
    orderNo: 'DLV-119',
    outletId: 'bhopal',
    customerName: 'Bhopal Lakeview Club',
    locality: 'Shamla Hills',
    distanceKm: 4.5,
    riderName: 'Farhan Khan',
    amount: 3255,
    etaMinutes: 18,
    status: 'Dispatched',
  },
  {
    id: 'dt-5',
    orderNo: 'DLV-061',
    outletId: 'ujjain',
    customerName: 'Aarti Dave',
    locality: 'Freeganj Sector B',
    distanceKm: 1.6,
    riderName: null,
    amount: 510,
    etaMinutes: 16,
    status: 'Unassigned',
  },
  {
    id: 'dt-6',
    orderNo: 'DLV-042',
    outletId: 'dewas',
    customerName: 'Dewas Industrial Assoc.',
    locality: 'AB Road Industrial Area',
    distanceKm: 3.8,
    riderName: 'Lokesh Patidar',
    amount: 1763,
    etaMinutes: 15,
    status: 'Dispatched',
  },
];

export const INITIAL_OUTLET_CONFIGS: Record<SpecificOutletId, OutletConfigSettings> = {
  indore: {
    outletId: 'indore',
    autoAcceptOnline: true,
    autoPrintKot: true,
    enableServiceCharge: false,
    serviceChargePct: 0,
    packagingChargeFlat: 20,
    roundOffBills: true,
    requireCaptainPin: true,
    openingCashFloat: 5000,
    openingHours: '11:00 AM – 11:30 PM',
  },
  bhopal: {
    outletId: 'bhopal',
    autoAcceptOnline: true,
    autoPrintKot: true,
    enableServiceCharge: true,
    serviceChargePct: 5,
    packagingChargeFlat: 25,
    roundOffBills: true,
    requireCaptainPin: true,
    openingCashFloat: 4000,
    openingHours: '11:00 AM – 11:00 PM',
  },
  ujjain: {
    outletId: 'ujjain',
    autoAcceptOnline: false,
    autoPrintKot: true,
    enableServiceCharge: false,
    serviceChargePct: 0,
    packagingChargeFlat: 15,
    roundOffBills: true,
    requireCaptainPin: false,
    openingCashFloat: 3500,
    openingHours: '10:30 AM – 10:45 PM',
  },
  dewas: {
    outletId: 'dewas',
    autoAcceptOnline: true,
    autoPrintKot: true,
    enableServiceCharge: false,
    serviceChargePct: 0,
    packagingChargeFlat: 15,
    roundOffBills: true,
    requireCaptainPin: false,
    openingCashFloat: 3000,
    openingHours: '11:00 AM – 10:30 PM',
  },
};

export const INITIAL_OUTLET_EXPENSES: OutletExpenseRecord[] = [
  {
    id: 'exp-1',
    outletId: 'indore',
    date: '11 Dec 2026',
    voucherNo: 'VCH-1042',
    category: 'Fresh Produce',
    description: 'Fresh coriander, green chillies & lemon morning purchase',
    paidTo: 'Choithram Mandi',
    mode: 'Cash Drawer',
    amount: 1450,
    status: 'Approved',
  },
  {
    id: 'exp-2',
    outletId: 'indore',
    date: '11 Dec 2026',
    voucherNo: 'VCH-1043',
    category: 'Utilities & Gas',
    description: 'Commercial LPG Cylinder Refill (2 units)',
    paidTo: 'Indane Commercial Agency',
    mode: 'UPI',
    amount: 3920,
    status: 'Approved',
  },
  {
    id: 'exp-3',
    outletId: 'bhopal',
    date: '11 Dec 2026',
    voucherNo: 'VCH-812',
    category: 'Packaging',
    description: 'Tamper-proof Zomato/Swiggy foil boxes (500 pcs)',
    paidTo: 'Bhopal PackMart',
    mode: 'Bank Transfer',
    amount: 2650,
    status: 'Approved',
  },
  {
    id: 'exp-4',
    outletId: 'ujjain',
    date: '11 Dec 2026',
    voucherNo: 'VCH-419',
    category: 'Staff Welfare',
    description: 'Evening staff tea & snacks',
    paidTo: 'Petty Cash',
    mode: 'Cash Drawer',
    amount: 420,
    status: 'Approved',
  },
  {
    id: 'exp-5',
    outletId: 'dewas',
    date: '11 Dec 2026',
    voucherNo: 'VCH-205',
    category: 'Maintenance',
    description: 'RO Water purifier filter replacement',
    paidTo: 'AquaCare Service',
    mode: 'UPI',
    amount: 1100,
    status: 'Pending',
  },
];

export const INITIAL_OUTLET_STAFF: OutletStaffUser[] = [
  {
    id: 'usr-1',
    outletId: 'indore',
    name: 'Aarav Patel',
    role: 'Outlet Manager',
    phone: '+91 98260 44120',
    pinCode: '4812',
    shift: 'Full Day',
    lastActive: 'Active now',
    active: true,
  },
  {
    id: 'usr-2',
    outletId: 'indore',
    name: 'Priya Saxena',
    role: 'Cashier',
    phone: '+91 98260 44129',
    pinCode: '2041',
    shift: 'Evening (4 PM - 12 AM)',
    lastActive: '12 mins ago',
    active: true,
  },
  {
    id: 'usr-3',
    outletId: 'indore',
    name: 'Rohan Malhotra',
    role: 'Captain',
    phone: '+91 98260 44134',
    pinCode: '7719',
    shift: 'Evening (4 PM - 12 AM)',
    lastActive: 'Active now',
    active: true,
  },
  {
    id: 'usr-4',
    outletId: 'bhopal',
    name: 'Neha Verma',
    role: 'Outlet Manager',
    phone: '+91 98261 78210',
    pinCode: '3104',
    shift: 'Full Day',
    lastActive: 'Active now',
    active: true,
  },
  {
    id: 'usr-5',
    outletId: 'bhopal',
    name: 'Kunal Vishwakarma',
    role: 'Captain',
    phone: '+91 98261 78255',
    pinCode: '6520',
    shift: 'Evening (4 PM - 12 AM)',
    lastActive: '18 mins ago',
    active: true,
  },
  {
    id: 'usr-6',
    outletId: 'ujjain',
    name: 'Karan Joshi',
    role: 'Outlet Manager',
    phone: '+91 98930 61209',
    pinCode: '9101',
    shift: 'Full Day',
    lastActive: 'Active now',
    active: true,
  },
  {
    id: 'usr-7',
    outletId: 'dewas',
    name: 'Suresh Patidar',
    role: 'Outlet Manager',
    phone: '+91 99260 77812',
    pinCode: '5510',
    shift: 'Full Day',
    lastActive: 'Active now',
    active: true,
  },
];

export const INITIAL_USER_LOGS: OutletUserLog[] = [
  {
    id: 'log-1',
    outletId: 'indore',
    timestamp: '12 Dec, 00:38 AM',
    userName: 'Priya Saxena',
    role: 'Cashier',
    terminal: 'Counter 1 POS',
    action: 'Settled Bill #IND-4821',
    detail: 'UPI payment of ₹1,344 verified via QR',
    category: 'Billing',
  },
  {
    id: 'log-2',
    outletId: 'indore',
    timestamp: '12 Dec, 00:20 AM',
    userName: 'Aarav Patel',
    role: 'Outlet Manager',
    terminal: 'Manager Desk',
    action: 'Applied Corporate Discount',
    detail: '₹150 discount on Bill #IND-4820',
    category: 'Discount',
  },
  {
    id: 'log-3',
    outletId: 'indore',
    timestamp: '11 Dec, 11:05 PM',
    userName: 'Rohan Malhotra',
    role: 'Captain',
    terminal: 'Captain Tab 01',
    action: 'Fired KOT-781',
    detail: 'Sent 5 items to Main Kitchen for Table T-02',
    category: 'KOT',
  },
  {
    id: 'log-4',
    outletId: 'bhopal',
    timestamp: '12 Dec, 00:26 AM',
    userName: 'Neha Verma',
    role: 'Outlet Manager',
    terminal: 'Arera Main POS',
    action: 'Settled Bill #BHP-3108',
    detail: 'Card payment ₹1,601 approved',
    category: 'Billing',
  },
  {
    id: 'log-5',
    outletId: 'ujjain',
    timestamp: '12 Dec, 00:14 AM',
    userName: 'Karan Joshi',
    role: 'Outlet Manager',
    terminal: 'Ujjain POS 01',
    action: 'Shift Login',
    detail: 'Opened evening shift cash drawer (₹3,500)',
    category: 'Auth',
  },
  {
    id: 'log-6',
    outletId: 'dewas',
    timestamp: '11 Dec, 11:41 PM',
    userName: 'Suresh Patidar',
    role: 'Outlet Manager',
    terminal: 'Dewas Billing PC',
    action: 'Fired KOT-194',
    detail: 'Sent Table D-03 order to Main Kitchen',
    category: 'KOT',
  },
];

export const JEVAN_ECOSYSTEM_PRODUCTS: JevanEcosystemProduct[] = [
  {
    id: 'prod-kds',
    name: 'Jevan KDS Pro (Kitchen Display)',
    tagline: 'Paperless station routing & prep timer alerts',
    description:
      'Route Dine-in, Zomato, and Swiggy KOTs directly to Tandoor, Main Kitchen, and Beverage screens with SLA color alerts.',
    priceLabel: '₹799 / month per outlet',
    category: 'Kitchen & Ops',
    installedOutlets: ['indore', 'bhopal'],
  },
  {
    id: 'prod-captain',
    name: 'Captain Waiter App',
    tagline: 'Tableside KOT punching & split billing',
    description:
      'Empower floor captains to take orders on Android tablets, modify spice notes, and request bills right from the table.',
    priceLabel: '₹499 / month per outlet',
    category: 'Kitchen & Ops',
    installedOutlets: ['indore', 'bhopal', 'ujjain'],
  },
  {
    id: 'prod-qr',
    name: 'QR Table Self-Ordering & Pay',
    tagline: 'Zero-commission dine-in & takeaway ordering',
    description:
      'Guests scan table QR codes to browse photo menus, add items to running tables, and settle via UPI instantly.',
    priceLabel: '₹599 / month per outlet',
    category: 'Growth & QR',
    installedOutlets: ['indore'],
  },
  {
    id: 'prod-whatsapp',
    name: 'WhatsApp E-Bill & Feedback Bot',
    tagline: 'Instant digital receipts & Google review booster',
    description:
      'Send branded GST bills on WhatsApp automatically after settlement and capture private feedback before public reviews.',
    priceLabel: '₹399 / month per outlet',
    category: 'Growth & QR',
    installedOutlets: ['indore', 'bhopal', 'ujjain', 'dewas'],
  },
  {
    id: 'prod-tally',
    name: 'Auto Tally & GST Reconciliation',
    tagline: 'One-click GSTR-1 & daily sales voucher sync',
    description:
      'Export outlet sales, aggregator commissions, and purchase bills directly into Tally Prime XML or Zoho Books.',
    priceLabel: '₹699 / month per outlet',
    category: 'Finance & Store',
    installedOutlets: ['indore', 'bhopal'],
  },
];

export const INITIAL_AUDIT_TRAIL: OutletAuditEntry[] = [
  {
    id: 'aud-1',
    outletId: 'indore',
    timestamp: '12 Dec, 00:15 AM',
    actor: 'Aarav Patel (Manager)',
    module: 'Menu & Pricing',
    action: 'Updated item availability',
    beforeValue: 'Crispy Corn: In Stock',
    afterValue: 'Crispy Corn: Out of Stock',
    severity: 'Info',
  },
  {
    id: 'aud-2',
    outletId: 'indore',
    timestamp: '11 Dec, 10:42 PM',
    actor: 'Priya Saxena (Cashier)',
    module: 'Billing & Void',
    action: 'Bill item voided after KOT print',
    beforeValue: 'Bill #IND-4812: ₹1,120',
    afterValue: 'Bill #IND-4812: ₹940 (-1x Paneer Tikka)',
    severity: 'Warning',
  },
  {
    id: 'aud-3',
    outletId: 'indore',
    timestamp: '11 Dec, 06:10 PM',
    actor: 'Riya Sharma (Owner)',
    module: 'Tax & Config',
    action: 'Enabled auto-accept for Zomato & Swiggy',
    beforeValue: 'Auto-Accept: OFF',
    afterValue: 'Auto-Accept: ON',
    severity: 'Critical',
  },
  {
    id: 'aud-4',
    outletId: 'bhopal',
    timestamp: '11 Dec, 09:30 PM',
    actor: 'Neha Verma (Manager)',
    module: 'User Access',
    action: 'Assigned Cashier PIN',
    beforeValue: 'PIN: Unset',
    afterValue: 'PIN: **** (Active)',
    severity: 'Info',
  },
  {
    id: 'aud-5',
    outletId: 'ujjain',
    timestamp: '11 Dec, 08:15 PM',
    actor: 'Karan Joshi (Manager)',
    module: 'Menu & Pricing',
    action: 'Updated Thali combo price',
    beforeValue: '₹290',
    afterValue: '₹310',
    severity: 'Warning',
  },
  {
    id: 'aud-6',
    outletId: 'dewas',
    timestamp: '11 Dec, 07:05 PM',
    actor: 'Suresh Patidar (Manager)',
    module: 'Tax & Config',
    action: 'Changed packaging charge',
    beforeValue: '₹10 flat',
    afterValue: '₹15 flat',
    severity: 'Info',
  },
];

export interface OutletRefundRecord {
  id: string;
  refundNo: string;
  billNo: string;
  outletId: SpecificOutletId;
  customerName: string;
  reason: string;
  amount: number;
  mode: 'UPI Reversal' | 'Cash Drawer' | 'Card Reversal' | 'Aggregator Credit';
  requestedAt: string;
  status: 'Processed' | 'Pending Approval';
}

export interface TableReservationRecord {
  id: string;
  outletId: SpecificOutletId;
  guestName: string;
  phone: string;
  email?: string;
  bookingSource?: string;
  advanceDeposit?: number;
  partySize: number;
  slotTime: string;
  tableAssigned: string;
  occasion?: string;
  notes?: string;
  status: 'Confirmed' | 'Seated' | 'Cancelled';
}

export interface FloorTableSpec {
  id: string;
  outletId: SpecificOutletId;
  tableName: string;
  zone: string;
  capacity: number;
  serverName?: string;
  qrActive: boolean;
}

export interface MenuVariantGroup {
  id: string;
  outletId: SpecificOutletId;
  groupName: string;
  type: 'Variant' | 'Add-on';
  applicableItems: string;
  options: { label: string; extraPrice: number }[];
  active: boolean;
}

export interface OutletInventoryMovement {
  id: string;
  outletId: SpecificOutletId;
  date: string;
  itemName: string;
  unit: string;
  qty: number;
  kind:
    | 'Stock In'
    | 'Stock Out'
    | 'Adjustment'
    | 'Wastage'
    | 'Transfer'
    | 'Transfer In'
    | 'Transfer Out';
  reference: string;
  actor: string;
  note: string;
}

export interface InventoryUnitRecord {
  id: string;
  outletId: SpecificOutletId;
  name: string;
  symbol: string;
  unitType: 'Weight' | 'Volume' | 'Count' | 'Pack';
  baseUnitSymbol: string;
  conversionFactorToBase: number;
  isBaseUnit: boolean;
  active: boolean;
  createdAt: string;
}

export interface DishRecipeIngredientLine {
  id: string;
  ingredientId: string;
  ingredientName: string;
  baseUnit: string;
  qtyRequired: number;
  recipeUnitSymbol: string;
  qtyInBaseUnit: number;
  unitCostPerBase: number;
}

export interface DishRecipeBom {
  id: string;
  outletId: SpecificOutletId;
  dishName: string;
  menuCategory: string;
  portionLabel: string;
  sellingPrice: number;
  notes?: string;
  ingredients: DishRecipeIngredientLine[];
  updatedAt: string;
}

export interface SupplierIngredientSpec {
  id: string;
  name: string;
  unit: string;
  rate: number;
  category?: string;
}

export interface OutletSupplierRecord {
  id: string;
  outletId: SpecificOutletId;
  name: string;
  category: string;
  phone: string;
  gstin: string;
  address?: string;
  suppliedIngredients: SupplierIngredientSpec[];
  outstandingPayable: number;
  lastDelivery: string;
}

export interface OutletGrnRecord {
  id: string;
  grnNo: string;
  poNumber: string;
  outletId: SpecificOutletId;
  supplierName: string;
  itemsSummary?: string;
  receivedDate: string;
  itemsCount: number;
  totalAmount: number;
  status: 'Verified' | 'Discrepancy';
}

export interface SupplierPaymentRecord {
  id: string;
  outletId: SpecificOutletId;
  supplierId: string;
  supplierName: string;
  amountPaid: number;
  paymentMode: 'UPI' | 'Bank Transfer' | 'Cash' | 'Cheque';
  paymentDate: string;
  referenceNo: string;
  notes?: string;
}

export interface OutletCustomerRecord {
  id: string;
  outletId: SpecificOutletId;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  preferredChannel?: string;
  dietaryNotes?: string;
  joinedDate?: string;
  visits: number;
  totalSpent: number;
  lastVisit: string;
  favoriteDish: string;
  loyaltyTier: 'Gold' | 'Silver' | 'Regular';
  feedbackRating?: number;
  feedbackComment?: string;
}

export interface StaffAttendanceEntry {
  id: string;
  outletId: SpecificOutletId;
  staffName: string;
  role: string;
  shift: string;
  checkIn: string;
  checkOut: string;
  status: 'Present' | 'Late' | 'On Leave';
}

export const INITIAL_CANCELLED_AND_REFUNDS_ORDERS: OutletOrderRecord[] = [
  {
    id: 'ord-ind-can-1',
    billNo: 'IND-4811',
    outletId: 'indore',
    createdAt: '11 Dec, 09:15 PM',
    customerName: 'Karan Mehta',
    customerPhone: '+91 98260 31109',
    channel: 'Dine In',
    tableOrRef: 'Hall T-07',
    itemsCount: 2,
    itemsSummary: '1x Paneer Butter Masala, 2x Butter Naan',
    subtotal: 420,
    tax: 21,
    discount: 0,
    total: 441,
    paymentMode: 'UPI',
    status: 'Cancelled',
  },
  {
    id: 'ord-bhp-can-1',
    billNo: 'BHP-3099',
    outletId: 'bhopal',
    createdAt: '11 Dec, 08:40 PM',
    customerName: 'Zomato #55102',
    customerPhone: '+91 98261 22310',
    channel: 'Zomato',
    tableOrRef: 'ZMT-55102',
    itemsCount: 3,
    itemsSummary: '2x Veg Pulao, 1x Raita',
    subtotal: 520,
    tax: 26,
    discount: 0,
    total: 546,
    paymentMode: 'Online Paid',
    status: 'Cancelled',
  },
  {
    id: 'ord-ujj-can-1',
    billNo: 'UJJ-2034',
    outletId: 'ujjain',
    createdAt: '11 Dec, 07:50 PM',
    customerName: 'Prakash Verma',
    customerPhone: '+91 98930 11904',
    channel: 'Pick Up',
    tableOrRef: 'PKP-081',
    itemsCount: 2,
    itemsSummary: '2x Mahakal Sattvic Thali',
    subtotal: 580,
    tax: 29,
    discount: 0,
    total: 609,
    paymentMode: 'Cash',
    status: 'Cancelled',
  },
  {
    id: 'ord-dws-can-1',
    billNo: 'DWS-1402',
    outletId: 'dewas',
    createdAt: '11 Dec, 08:10 PM',
    customerName: 'Nitin Patidar',
    customerPhone: '+91 99260 44219',
    channel: 'Delivery',
    tableOrRef: 'DLV-039',
    itemsCount: 2,
    itemsSummary: '1x Dal Fry, 4x Tawa Roti',
    subtotal: 260,
    tax: 13,
    discount: 0,
    total: 273,
    paymentMode: 'UPI',
    status: 'Cancelled',
  },
];

export const INITIAL_OUTLET_REFUNDS: OutletRefundRecord[] = [
  {
    id: 'ref-1',
    refundNo: 'RFD-104',
    billNo: 'IND-4811',
    outletId: 'indore',
    customerName: 'Karan Mehta',
    reason: 'Duplicate UPI debit at Table T-07',
    amount: 441,
    mode: 'UPI Reversal',
    requestedAt: '11 Dec, 09:22 PM',
    status: 'Processed',
  },
  {
    id: 'ref-2',
    refundNo: 'RFD-105',
    billNo: 'IND-4804',
    outletId: 'indore',
    customerName: 'Swiggy #99214',
    reason: 'Missing beverage item in delivery bag',
    amount: 110,
    mode: 'Aggregator Credit',
    requestedAt: '11 Dec, 07:45 PM',
    status: 'Pending Approval',
  },
  {
    id: 'ref-3',
    refundNo: 'RFD-201',
    billNo: 'BHP-3099',
    outletId: 'bhopal',
    customerName: 'Zomato #55102',
    reason: 'Customer cancelled before kitchen pickup',
    amount: 546,
    mode: 'Aggregator Credit',
    requestedAt: '11 Dec, 08:45 PM',
    status: 'Processed',
  },
  {
    id: 'ref-4',
    refundNo: 'RFD-301',
    billNo: 'UJJ-2034',
    outletId: 'ujjain',
    customerName: 'Prakash Verma',
    reason: 'Order delayed beyond 35 mins',
    amount: 609,
    mode: 'Cash Drawer',
    requestedAt: '11 Dec, 08:15 PM',
    status: 'Pending Approval',
  },
  {
    id: 'ref-5',
    refundNo: 'RFD-401',
    billNo: 'DWS-1402',
    outletId: 'dewas',
    customerName: 'Nitin Patidar',
    reason: 'Spillage reported by rider',
    amount: 273,
    mode: 'UPI Reversal',
    requestedAt: '11 Dec, 08:30 PM',
    status: 'Processed',
  },
];

export const INITIAL_NEW_KOT_TICKETS: KotTicket[] = [
  {
    id: 'kot-new-1',
    kotNo: 'KOT-784',
    outletId: 'indore',
    orderNo: 'IND-4823',
    tableOrChannel: 'Table T-05',
    station: 'Main Kitchen',
    captain: 'Rohan M.',
    createdAt: '00:46 AM',
    elapsedMinutes: 2,
    status: 'New',
    items: [
      { name: 'Jevan Special Malwa Thali', qty: 3 },
      { name: 'Masala Chaas', qty: 3, note: 'Chilled' },
    ],
  },
  {
    id: 'kot-new-2',
    kotNo: 'KOT-514',
    outletId: 'bhopal',
    orderNo: 'BHP-3110',
    tableOrChannel: 'Table A-03',
    station: 'Tandoor',
    captain: 'Kunal V.',
    createdAt: '00:45 AM',
    elapsedMinutes: 3,
    status: 'New',
    items: [
      { name: 'Tandoori Paneer Tikka', qty: 1 },
      { name: 'Butter Naan', qty: 4 },
    ],
  },
  {
    id: 'kot-new-3',
    kotNo: 'KOT-310',
    outletId: 'ujjain',
    orderNo: 'UJJ-2043',
    tableOrChannel: 'Pick Up #089',
    station: 'Main Kitchen',
    captain: 'Karan J.',
    createdAt: '00:44 AM',
    elapsedMinutes: 4,
    status: 'New',
    items: [{ name: 'Dal Bafla Royal Platter', qty: 2 }],
  },
  {
    id: 'kot-new-4',
    kotNo: 'KOT-195',
    outletId: 'dewas',
    orderNo: 'DWS-1410',
    tableOrChannel: 'Table D-01',
    station: 'Main Kitchen',
    captain: 'Suresh P.',
    createdAt: '00:43 AM',
    elapsedMinutes: 5,
    status: 'New',
    items: [{ name: 'Jevan Special Thali', qty: 2 }],
  },
];

export const OUTLET_FLOOR_TABLES: FloorTableSpec[] = [
  { id: 'ft-1', outletId: 'indore', tableName: 'T-01', zone: 'Main Hall', capacity: 4, serverName: 'Rohan M.', qrActive: true },
  { id: 'ft-2', outletId: 'indore', tableName: 'T-02', zone: 'Main Hall', capacity: 4, serverName: 'Rohan M.', qrActive: true },
  { id: 'ft-3', outletId: 'indore', tableName: 'T-04', zone: 'AC Lounge', capacity: 6, serverName: 'Suresh N.', qrActive: true },
  { id: 'ft-4', outletId: 'indore', tableName: 'T-05', zone: 'Family Booth', capacity: 8, qrActive: true },
  { id: 'ft-5', outletId: 'indore', tableName: 'T-06', zone: 'Garden Patio', capacity: 4, qrActive: false },
  { id: 'ft-6', outletId: 'bhopal', tableName: 'A-01', zone: 'AC Lounge', capacity: 4, serverName: 'Kunal V.', qrActive: true },
  { id: 'ft-7', outletId: 'bhopal', tableName: 'A-02', zone: 'AC Lounge', capacity: 6, serverName: 'Neha V.', qrActive: true },
  { id: 'ft-8', outletId: 'bhopal', tableName: 'A-05', zone: 'Family Booth', capacity: 8, qrActive: true },
  { id: 'ft-9', outletId: 'ujjain', tableName: 'G-01', zone: 'Main Hall', capacity: 4, serverName: 'Devendra K.', qrActive: true },
  { id: 'ft-10', outletId: 'ujjain', tableName: 'G-03', zone: 'Family Booth', capacity: 6, qrActive: false },
  { id: 'ft-11', outletId: 'dewas', tableName: 'D-01', zone: 'Main Hall', capacity: 4, serverName: 'Suresh P.', qrActive: true },
  { id: 'ft-12', outletId: 'dewas', tableName: 'D-03', zone: 'Family Booth', capacity: 6, qrActive: true },
];

export const INITIAL_TABLE_RESERVATIONS: TableReservationRecord[] = [
  {
    id: 'res-1',
    outletId: 'indore',
    guestName: 'Siddharth & Family',
    phone: '+91 98260 88231',
    email: 'siddharth.jain@gmail.com',
    bookingSource: 'Phone Booking',
    advanceDeposit: 1000,
    partySize: 6,
    slotTime: 'Today, 08:30 PM',
    tableAssigned: 'T-05 (Family Booth)',
    occasion: 'Anniversary Dinner',
    notes: 'Window side booth requested, complimentary dessert setup.',
    status: 'Confirmed',
  },
  {
    id: 'res-2',
    outletId: 'indore',
    guestName: 'Prestige Group Lunch',
    phone: '+91 98262 11900',
    email: 'events@prestigegroup.in',
    bookingSource: 'Corporate Desk',
    advanceDeposit: 2500,
    partySize: 8,
    slotTime: 'Tomorrow, 01:15 PM',
    tableAssigned: 'T-04 (AC Lounge)',
    occasion: 'Corporate Team Lunch',
    notes: 'Pre-arranged Malwa Special Thali menu for 8 guests.',
    status: 'Confirmed',
  },
  {
    id: 'res-3',
    outletId: 'bhopal',
    guestName: 'Dr. Kavita Dubey',
    phone: '+91 98261 90412',
    email: 'kavita.dubey@careclinic.org',
    bookingSource: 'Online Portal',
    advanceDeposit: 1000,
    partySize: 4,
    slotTime: 'Today, 08:00 PM',
    tableAssigned: 'A-01 (AC Lounge)',
    occasion: 'Family Dinner',
    notes: 'Quiet corner seating preferred.',
    status: 'Seated',
  },
  {
    id: 'res-4',
    outletId: 'ujjain',
    guestName: 'Rameshwar Ji Group',
    phone: '+91 98930 55421',
    bookingSource: 'Phone Booking',
    advanceDeposit: 500,
    partySize: 6,
    slotTime: 'Today, 07:45 PM',
    tableAssigned: 'G-03 (Family Booth)',
    occasion: 'Family Gathering',
    notes: 'Pure Jain / No Onion-Garlic preparation.',
    status: 'Confirmed',
  },
  {
    id: 'res-5',
    outletId: 'dewas',
    guestName: 'Vikram Singh Thakur',
    phone: '+91 99260 66712',
    bookingSource: 'Walk-In Desk',
    advanceDeposit: 500,
    partySize: 4,
    slotTime: 'Today, 09:00 PM',
    tableAssigned: 'D-01 (Main Hall)',
    occasion: 'Birthday Celebration',
    notes: 'High chair needed for 1 toddler.',
    status: 'Confirmed',
  },
];

export const INITIAL_MENU_VARIANTS: MenuVariantGroup[] = (
  ['indore', 'bhopal', 'ujjain', 'dewas'] as SpecificOutletId[]
).flatMap((outletId) => [
  {
    id: `${outletId}-var-1`,
    outletId,
    groupName: 'Thali Bread Choice',
    type: 'Variant',
    applicableItems: 'Jevan Special Malwa Thali, Dal Bafla Platter',
    options: [
      { label: 'Phulka Roti (Default)', extraPrice: 0 },
      { label: 'Butter Tandoori Roti', extraPrice: 30 },
      { label: 'Garlic Naan Upgrade', extraPrice: 60 },
    ],
    active: true,
  },
  {
    id: `${outletId}-var-2`,
    outletId,
    groupName: 'Extra Add-ons & Sides',
    type: 'Add-on',
    applicableItems: 'All Main Course & Thalis',
    options: [
      { label: 'Extra Desi Ghee Bowl', extraPrice: 40 },
      { label: 'Roasted Papad (2 pcs)', extraPrice: 30 },
      { label: 'Boondi Raita Cup', extraPrice: 55 },
    ],
    active: true,
  },
]);

export const INITIAL_INVENTORY_MOVEMENTS: OutletInventoryMovement[] = (
  ['indore', 'bhopal', 'ujjain', 'dewas'] as SpecificOutletId[]
).flatMap((outletId) => [
  {
    id: `${outletId}-mov-1`,
    outletId,
    date: '11 Dec, 08:30 AM',
    itemName: 'Malai Paneer Fresh',
    unit: 'KG',
    qty: 12,
    kind: 'Stock In',
    reference: 'GRN-4021',
    actor: 'Store Receiver',
    note: 'Morning dairy crate received from Sanchi Dairy',
  },
  {
    id: `${outletId}-mov-2`,
    outletId,
    date: '11 Dec, 04:15 PM',
    itemName: 'Refined Sunflower Oil',
    unit: 'LTR',
    qty: 6,
    kind: 'Stock Out',
    reference: 'KOT-BATCH-12',
    actor: 'Main Kitchen',
    note: 'Issued to evening dinner prep station',
  },
  {
    id: `${outletId}-mov-3`,
    outletId,
    date: '11 Dec, 09:40 PM',
    itemName: 'Fresh Coriander & Mint',
    unit: 'KG',
    qty: 0.8,
    kind: 'Wastage',
    reference: 'WST-092',
    actor: 'Kitchen Lead',
    note: 'Wilted greens discarded during closing audit',
  },
  {
    id: `${outletId}-mov-4`,
    outletId,
    date: '11 Dec, 10:15 PM',
    itemName: 'Basmati Biryani Rice',
    unit: 'KG',
    qty: -1.5,
    kind: 'Adjustment',
    reference: 'ADJ-310',
    actor: 'Outlet Manager',
    note: 'Physical scale reconciliation variance',
  },
  {
    id: `${outletId}-mov-5`,
    outletId,
    date: '11 Dec, 05:00 PM',
    itemName: 'Tamper-Proof Foil Boxes',
    unit: 'PACK',
    qty: 5,
    kind: 'Transfer',
    reference: 'TRF-118',
    actor: 'Central Store',
    note: 'Inter-outlet packaging transfer from Central Hub',
  },
]);

export const INITIAL_OUTLET_SUPPLIERS: OutletSupplierRecord[] = (
  ['indore', 'bhopal', 'ujjain', 'dewas'] as SpecificOutletId[]
).flatMap((outletId, idx) => [
  {
    id: `${outletId}-sup-1`,
    outletId,
    name: idx === 0 ? 'Malwa Fresh Dairy & Paneer' : idx === 1 ? 'Arera Agro Foods' : 'Central MP Dairy Supply',
    category: 'Dairy & Paneer',
    phone: `+91 98260 7710${idx}`,
    gstin: `23AABCM12${idx}1K1Z4`,
    address: idx === 0 ? 'AB Road, Vijay Nagar, Indore' : 'MP Nagar Industrial Area',
    suppliedIngredients: [
      {
        id: `${outletId}-sup-1-ing-1`,
        name: 'Fresh Malai Paneer [kg]',
        unit: 'kg',
        rate: 360,
        category: 'Dairy & Paneer',
      },
      {
        id: `${outletId}-sup-1-ing-2`,
        name: 'Amul Butter [500g]',
        unit: 'packs',
        rate: 275,
        category: 'Dairy & Paneer',
      },
      {
        id: `${outletId}-sup-1-ing-3`,
        name: 'Pure Cow Ghee [ltr]',
        unit: 'ltr',
        rate: 640,
        category: 'Spices & Oils',
      },
    ],
    outstandingPayable: 12400 + idx * 1800,
    lastDelivery: '11 Dec 2026',
  },
  {
    id: `${outletId}-sup-2`,
    outletId,
    name: idx === 0 ? 'Choithram Mandi Agro Traders' : 'MP Fresh Greens & Spices',
    category: 'Vegetables & Spices',
    phone: `+91 98931 5520${idx}`,
    gstin: `23AADCF45${idx}9M1Z2`,
    address: idx === 0 ? 'Choithram Mandi, Indore' : 'Central Wholesale Market',
    suppliedIngredients: [
      {
        id: `${outletId}-sup-2-ing-1`,
        name: 'adrak (ginger) [kg]',
        unit: 'kg',
        rate: 130,
        category: 'Vegetables & Fresh',
      },
      {
        id: `${outletId}-sup-2-ing-2`,
        name: 'Fresh Coriander & Mint',
        unit: 'kg',
        rate: 80,
        category: 'Vegetables & Fresh',
      },
      {
        id: `${outletId}-sup-2-ing-3`,
        name: 'Aged Basmati Rice [kg]',
        unit: 'kg',
        rate: 118,
        category: 'Grains & Flours',
      },
      {
        id: `${outletId}-sup-2-ing-4`,
        name: 'achaar [kg]',
        unit: 'kg',
        rate: 185,
        category: 'Spices & Oils',
      },
    ],
    outstandingPayable: 6800 + idx * 950,
    lastDelivery: '11 Dec 2026',
  },
]);

export const INITIAL_OUTLET_GRNS: OutletGrnRecord[] = (
  ['indore', 'bhopal', 'ujjain', 'dewas'] as SpecificOutletId[]
).map((outletId, idx) => ({
  id: `${outletId}-grn-1`,
  grnNo: `GRN-${4020 + idx}`,
  poNumber: `PO-2026-${810 + idx}`,
  outletId,
  supplierName: idx === 0 ? 'Malwa Fresh Dairy & Paneer' : 'Central MP Dairy Supply',
  itemsSummary: 'Fresh Malai Paneer [kg] (15 kg), Pure Cow Ghee [ltr] (10 ltr)',
  receivedDate: '11 Dec 2026',
  itemsCount: 2,
  totalAmount: 14250 + idx * 2100,
  status: idx === 2 ? 'Discrepancy' : 'Verified',
}));

export const INITIAL_SUPPLIER_PAYMENTS: SupplierPaymentRecord[] = (
  ['indore', 'bhopal', 'ujjain', 'dewas'] as SpecificOutletId[]
).map((outletId, idx) => ({
  id: `${outletId}-spay-1`,
  outletId,
  supplierId: `${outletId}-sup-1`,
  supplierName:
    idx === 0
      ? 'Malwa Fresh Dairy & Paneer'
      : idx === 1
      ? 'Arera Agro Foods'
      : 'Central MP Dairy Supply',
  amountPaid: 8500 + idx * 500,
  paymentMode: 'UPI',
  paymentDate: '2026-12-10',
  referenceNo: `UTR-89124${idx}7`,
  notes: 'Partial settlement against weekly dairy supplies',
}));

export const INITIAL_OUTLET_CUSTOMERS: OutletCustomerRecord[] = [
  {
    id: 'cust-1',
    outletId: 'indore',
    name: 'Ananya Sharma',
    phone: '+91 99812 55410',
    email: 'ananya.sharma@gmail.com',
    address: 'Scheme No. 78, Vijay Nagar, Indore',
    preferredChannel: 'Zomato / Dine In',
    dietaryNotes: 'Medium spicy, extra green chutney',
    joinedDate: '14 Mar 2026',
    visits: 14,
    totalSpent: 12450,
    lastVisit: '11 Dec 2026',
    favoriteDish: 'Paneer Lababdar',
    loyaltyTier: 'Gold',
    feedbackRating: 5,
    feedbackComment: 'Super fast delivery and hot food even late night!',
  },
  {
    id: 'cust-2',
    outletId: 'indore',
    name: 'Dr. Amitabh Kulkarni',
    phone: '+91 94250 88211',
    email: 'amitabh.kulkarni@medcare.in',
    address: 'Saket Nagar, Indore',
    preferredChannel: 'Dine In',
    dietaryNotes: 'Less oil, prefers Dal Bafla & Malwa Thali',
    joinedDate: '02 May 2026',
    visits: 9,
    totalSpent: 8920,
    lastVisit: '09 Dec 2026',
    favoriteDish: 'Jevan Special Malwa Thali',
    loyaltyTier: 'Silver',
    feedbackRating: 4,
    feedbackComment: 'Authentic Malwa taste; Dal Bafla was crisp.',
  },
  {
    id: 'cust-3',
    outletId: 'bhopal',
    name: 'Meera Tiwari',
    phone: '+91 94250 11890',
    email: 'meera.tiwari@outlook.com',
    address: 'E-4/112, Arera Colony, Bhopal',
    preferredChannel: 'Swiggy / Takeaway',
    dietaryNotes: 'Pure Veg, mild spice for kids',
    joinedDate: '19 Apr 2026',
    visits: 11,
    totalSpent: 10340,
    lastVisit: '11 Dec 2026',
    favoriteDish: 'Paneer Tikka Masala',
    loyaltyTier: 'Gold',
    feedbackRating: 5,
    feedbackComment: 'Best veg family restaurant in Arera Colony.',
  },
  {
    id: 'cust-4',
    outletId: 'ujjain',
    name: 'Sandeep Gupta',
    phone: '+91 97520 66211',
    email: 'sandeep.gupta@ujjaintraders.in',
    address: 'Freeganj, Ujjain',
    preferredChannel: 'Takeaway (Pick Up)',
    dietaryNotes: 'Pure Jain / No Onion-Garlic',
    joinedDate: '08 Jul 2026',
    visits: 6,
    totalSpent: 4180,
    lastVisit: '11 Dec 2026',
    favoriteDish: 'Mahakal Sattvic Thali',
    loyaltyTier: 'Regular',
    feedbackRating: 5,
    feedbackComment: 'Pure Jain preparation was handled with great care.',
  },
  {
    id: 'cust-5',
    outletId: 'dewas',
    name: 'Vikram Singh Thakur',
    phone: '+91 99260 66712',
    email: 'vikram.thakur@dewasind.com',
    address: 'AB Road, Civil Lines, Dewas',
    preferredChannel: 'Dine In',
    dietaryNotes: 'Family booth seating preferred',
    joinedDate: '22 Jun 2026',
    visits: 8,
    totalSpent: 6750,
    lastVisit: '10 Dec 2026',
    favoriteDish: 'Jevan Special Thali',
    loyaltyTier: 'Silver',
    feedbackRating: 4,
    feedbackComment: 'Great thali portions and clean dining hall.',
  },
];

export const INITIAL_STAFF_ATTENDANCE: StaffAttendanceEntry[] = [
  {
    id: 'att-1',
    outletId: 'indore',
    staffName: 'Aarav Patel',
    role: 'Outlet Manager',
    shift: 'Full Day',
    checkIn: '10:30 AM',
    checkOut: 'Active',
    status: 'Present',
  },
  {
    id: 'att-2',
    outletId: 'indore',
    staffName: 'Priya Saxena',
    role: 'Cashier',
    shift: 'Evening (4 PM - 12 AM)',
    checkIn: '04:05 PM',
    checkOut: 'Active',
    status: 'Present',
  },
  {
    id: 'att-3',
    outletId: 'indore',
    staffName: 'Rohan Malhotra',
    role: 'Captain',
    shift: 'Evening (4 PM - 12 AM)',
    checkIn: '04:22 PM',
    checkOut: 'Active',
    status: 'Late',
  },
  {
    id: 'att-4',
    outletId: 'bhopal',
    staffName: 'Neha Verma',
    role: 'Outlet Manager',
    shift: 'Full Day',
    checkIn: '10:45 AM',
    checkOut: 'Active',
    status: 'Present',
  },
  {
    id: 'att-5',
    outletId: 'bhopal',
    staffName: 'Kunal Vishwakarma',
    role: 'Captain',
    shift: 'Evening (4 PM - 12 AM)',
    checkIn: '03:58 PM',
    checkOut: 'Active',
    status: 'Present',
  },
  {
    id: 'att-6',
    outletId: 'ujjain',
    staffName: 'Karan Joshi',
    role: 'Outlet Manager',
    shift: 'Full Day',
    checkIn: '10:15 AM',
    checkOut: 'Active',
    status: 'Present',
  },
  {
    id: 'att-7',
    outletId: 'dewas',
    staffName: 'Suresh Patidar',
    role: 'Outlet Manager',
    shift: 'Full Day',
    checkIn: '10:50 AM',
    checkOut: 'Active',
    status: 'Present',
  },
];

const BASE_INVENTORY_UNITS: Omit<InventoryUnitRecord, 'id' | 'outletId'>[] = [
  {
    name: 'Kilogram',
    symbol: 'kg',
    unitType: 'Weight',
    baseUnitSymbol: 'kg',
    conversionFactorToBase: 1,
    isBaseUnit: true,
    active: true,
    createdAt: '01 Dec 2026',
  },
  {
    name: 'Gram',
    symbol: 'g',
    unitType: 'Weight',
    baseUnitSymbol: 'kg',
    conversionFactorToBase: 0.001,
    isBaseUnit: false,
    active: true,
    createdAt: '01 Dec 2026',
  },
  {
    name: 'Litre',
    symbol: 'ltr',
    unitType: 'Volume',
    baseUnitSymbol: 'ltr',
    conversionFactorToBase: 1,
    isBaseUnit: true,
    active: true,
    createdAt: '01 Dec 2026',
  },
  {
    name: 'Millilitre',
    symbol: 'ml',
    unitType: 'Volume',
    baseUnitSymbol: 'ltr',
    conversionFactorToBase: 0.001,
    isBaseUnit: false,
    active: true,
    createdAt: '01 Dec 2026',
  },
  {
    name: 'Piece / Unit',
    symbol: 'pcs',
    unitType: 'Count',
    baseUnitSymbol: 'pcs',
    conversionFactorToBase: 1,
    isBaseUnit: true,
    active: true,
    createdAt: '01 Dec 2026',
  },
  {
    name: 'Pack (500g)',
    symbol: 'packs',
    unitType: 'Pack',
    baseUnitSymbol: 'kg',
    conversionFactorToBase: 0.5,
    isBaseUnit: false,
    active: true,
    createdAt: '01 Dec 2026',
  },
  {
    name: 'Beverage Box (12 Bottles)',
    symbol: 'box',
    unitType: 'Pack',
    baseUnitSymbol: 'bottle',
    conversionFactorToBase: 12,
    isBaseUnit: false,
    active: true,
    createdAt: '01 Dec 2026',
  },
  {
    name: 'Bottle',
    symbol: 'bottle',
    unitType: 'Count',
    baseUnitSymbol: 'bottle',
    conversionFactorToBase: 1,
    isBaseUnit: true,
    active: true,
    createdAt: '01 Dec 2026',
  },
];

export const INITIAL_INVENTORY_UNITS: InventoryUnitRecord[] = (
  ['indore', 'bhopal', 'ujjain', 'dewas'] as SpecificOutletId[]
).flatMap((outletId) =>
  BASE_INVENTORY_UNITS.map((unit, idx) => ({
    ...unit,
    id: `${outletId}-unit-${idx + 1}`,
    outletId,
  }))
);

export const INITIAL_DISH_RECIPES: DishRecipeBom[] = (
  ['indore', 'bhopal', 'ujjain', 'dewas'] as SpecificOutletId[]
).flatMap((outletId) => [
  {
    id: `${outletId}-rec-paneer-masala`,
    outletId,
    dishName: 'Paneer Masala',
    menuCategory: 'Main Course',
    portionLabel: '1 Full Plate',
    sellingPrice: 280,
    notes: 'Standard kitchen recipe — auto-deducts ingredients per plate sold on POS',
    updatedAt: '13 Dec 2026',
    ingredients: [
      {
        id: `${outletId}-pm-ing-1`,
        ingredientId: 'inv-6',
        ingredientName: 'Fresh Malai Paneer [kg]',
        baseUnit: 'kg',
        qtyRequired: 200,
        recipeUnitSymbol: 'g',
        qtyInBaseUnit: 0.2,
        unitCostPerBase: 360,
      },
      {
        id: `${outletId}-pm-ing-2`,
        ingredientId: 'inv-5',
        ingredientName: 'adrak (ginger) [kg]',
        baseUnit: 'kg',
        qtyRequired: 25,
        recipeUnitSymbol: 'g',
        qtyInBaseUnit: 0.025,
        unitCostPerBase: 130,
      },
      {
        id: `${outletId}-pm-ing-3`,
        ingredientId: 'inv-10',
        ingredientName: 'Pure Cow Ghee [ltr]',
        baseUnit: 'ltr',
        qtyRequired: 35,
        recipeUnitSymbol: 'ml',
        qtyInBaseUnit: 0.035,
        unitCostPerBase: 640,
      },
    ],
  },
  {
    id: `${outletId}-rec-paneer-lababdar`,
    outletId,
    dishName: 'Paneer Lababdar',
    menuCategory: 'Main Course',
    portionLabel: '1 Full Plate',
    sellingPrice: 300,
    notes: 'Rich tomato cashew gravy with grated paneer topping',
    updatedAt: '12 Dec 2026',
    ingredients: [
      {
        id: `${outletId}-pl-ing-1`,
        ingredientId: 'inv-6',
        ingredientName: 'Fresh Malai Paneer [kg]',
        baseUnit: 'kg',
        qtyRequired: 220,
        recipeUnitSymbol: 'g',
        qtyInBaseUnit: 0.22,
        unitCostPerBase: 360,
      },
      {
        id: `${outletId}-pl-ing-2`,
        ingredientId: 'inv-7',
        ingredientName: 'Amul Butter [500g]',
        baseUnit: 'packs',
        qtyRequired: 40,
        recipeUnitSymbol: 'g',
        qtyInBaseUnit: 0.08,
        unitCostPerBase: 275,
      },
    ],
  },
  {
    id: `${outletId}-rec-biryani`,
    outletId,
    dishName: 'Royal Veg Biryani',
    menuCategory: 'Biryani & Rice',
    portionLabel: '1 Handi Portion',
    sellingPrice: 260,
    notes: 'Served with raita',
    updatedAt: '12 Dec 2026',
    ingredients: [
      {
        id: `${outletId}-rb-ing-1`,
        ingredientId: 'inv-8',
        ingredientName: 'Aged Basmati Rice [kg]',
        baseUnit: 'kg',
        qtyRequired: 180,
        recipeUnitSymbol: 'g',
        qtyInBaseUnit: 0.18,
        unitCostPerBase: 118,
      },
      {
        id: `${outletId}-rb-ing-2`,
        ingredientId: 'inv-10',
        ingredientName: 'Pure Cow Ghee [ltr]',
        baseUnit: 'ltr',
        qtyRequired: 25,
        recipeUnitSymbol: 'ml',
        qtyInBaseUnit: 0.025,
        unitCostPerBase: 640,
      },
    ],
  },
]);

export type TaxApplicabilityScope =
  | 'All'
  | 'Food Only'
  | 'Alcohol (Cocktails & Spirits)'
  | 'Dine In'
  | 'Delivery'
  | 'Takeaway';

export interface TaxRuleRecord {
  id: string;
  outletId: SpecificOutletId;
  name: string;
  description: string;
  taxCode: string;
  rateValue: number;
  rateUnit: '%' | '₹';
  applicability: TaxApplicabilityScope;
  gstinNumber: string;
  active: boolean;
}

export type DiscountApplicabilityScope =
  | 'All'
  | 'Dine In'
  | 'Delivery'
  | 'Takeaway'
  | 'Food Only';

export interface DiscountRuleRecord {
  id: string;
  outletId: SpecificOutletId;
  offerName: string;
  description: string;
  scheduleSlot?: string;
  couponCode: string;
  discountValue: number;
  discountUnit: '% OFF' | '₹ FLAT';
  applicability: DiscountApplicabilityScope;
  minBill: number;
  maxCap: number | null;
  active: boolean;
}

const OUTLET_GSTIN_BY_ID: Record<SpecificOutletId, string> = {
  indore: '23AABCT8192K1Z4',
  bhopal: '23AABCT8192K1Z8',
  ujjain: '23AABCT8192K1Z2',
  dewas: '23AABCT8192K1Z9',
};

export const INITIAL_TAX_RULES: TaxRuleRecord[] = (
  ['indore', 'bhopal', 'ujjain', 'dewas'] as SpecificOutletId[]
).flatMap((outletId) => [
  {
    id: `${outletId}-tax-1`,
    outletId,
    name: 'CGST (Central Goods and Services Tax)',
    description: 'Central GST applicable on restaurant food & beverage supplies',
    taxCode: 'CGST-2.5',
    rateValue: 2.5,
    rateUnit: '%',
    applicability: 'All',
    gstinNumber: OUTLET_GSTIN_BY_ID[outletId],
    active: true,
  },
  {
    id: `${outletId}-tax-2`,
    outletId,
    name: 'SGST (State Goods and Services Tax)',
    description: 'State GST applicable on restaurant food & beverage supplies',
    taxCode: 'SGST-2.5',
    rateValue: 2.5,
    rateUnit: '%',
    applicability: 'All',
    gstinNumber: OUTLET_GSTIN_BY_ID[outletId],
    active: true,
  },
  {
    id: `${outletId}-tax-3`,
    outletId,
    name: 'VAT on Alcoholic Beverages',
    description: 'State excise VAT applied specifically to alcoholic bar beverages',
    taxCode: 'VAT-ALCOHOL-10',
    rateValue: 10,
    rateUnit: '%',
    applicability: 'Alcohol (Cocktails & Spirits)',
    gstinNumber: '',
    active: true,
  },
  {
    id: `${outletId}-tax-4`,
    outletId,
    name: 'Discretionary Service Charge',
    description: 'Voluntary dining room service charge applied specifically to Dine In tables',
    taxCode: 'SRV-CHG-5',
    rateValue: 5,
    rateUnit: '%',
    applicability: 'Dine In',
    gstinNumber: '',
    active: true,
  },
  {
    id: `${outletId}-tax-5`,
    outletId,
    name: 'Packaging & Container Cess',
    description: 'Eco-friendly food grade packaging and foil container charge for Delivery orders',
    taxCode: 'PKG-CESS-15',
    rateValue: 15,
    rateUnit: '₹',
    applicability: 'Delivery',
    gstinNumber: '',
    active: true,
  },
]);

export const INITIAL_DISCOUNT_RULES: DiscountRuleRecord[] = (
  ['indore', 'bhopal', 'ujjain', 'dewas'] as SpecificOutletId[]
).flatMap((outletId) => [
  {
    id: `${outletId}-disc-1`,
    outletId,
    offerName: 'Welcome Flat ₹100 Off',
    description: 'Flat ₹100 deduction on minimum bill value of ₹500 across all channels',
    couponCode: 'WELCOME100',
    discountValue: 100,
    discountUnit: '₹ FLAT',
    applicability: 'All',
    minBill: 500,
    maxCap: null,
    active: true,
  },
  {
    id: `${outletId}-disc-2`,
    outletId,
    offerName: '10% Happy Hours Dining',
    description: 'Special 10% afternoon discount on food and mocktails for Dine In guests',
    scheduleSlot: '04:00 PM - 07:00 PM (Mon-Fri)',
    couponCode: 'HAPPY10',
    discountValue: 10,
    discountUnit: '% OFF',
    applicability: 'Dine In',
    minBill: 300,
    maxCap: 200,
    active: true,
  },
  {
    id: `${outletId}-disc-3`,
    outletId,
    offerName: '15% Gold Privilege Card',
    description: 'Loyalty card discount for registered frequent patrons and members',
    couponCode: 'VIPGOLD15',
    discountValue: 15,
    discountUnit: '% OFF',
    applicability: 'All',
    minBill: 800,
    maxCap: 350,
    active: true,
  },
  {
    id: `${outletId}-disc-4`,
    outletId,
    offerName: '20% Weekend Family Feast',
    description: 'Weekend celebration discount on group dining and family food orders',
    scheduleSlot: 'Saturday & Sunday All Day',
    couponCode: 'FEAST20',
    discountValue: 20,
    discountUnit: '% OFF',
    applicability: 'Food Only',
    minBill: 1500,
    maxCap: 500,
    active: true,
  },
  {
    id: `${outletId}-disc-5`,
    outletId,
    offerName: '100% Complimentary Staff / Management Meal',
    description: 'Official manager authorization code for internal testing and staff rations',
    couponCode: 'STAFF100',
    discountValue: 100,
    discountUnit: '% OFF',
    applicability: 'All',
    minBill: 0,
    maxCap: null,
    active: true,
  },
]);

