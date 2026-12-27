import { SpecificOutletId } from './outletOperationsData';

export type ApprovalCategory = 'Stock' | 'Expense' | 'Order' | 'Compliance';

export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected';

export interface ApprovalRecord {
  id: string;
  refCode: string;
  outletId: SpecificOutletId;
  category: ApprovalCategory;
  subType: string;
  title: string;
  description: string;
  requestedBy: string;
  requestedRole: string;
  requestedAt: string;
  isoDate: string;
  amount?: number;
  qtySummary?: string;
  priority: 'Urgent' | 'High' | 'Normal';
  status: ApprovalStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
  linkedPoId?: string;
}

export const APPROVAL_CATEGORY_META: Record<
  ApprovalCategory,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  Stock: {
    label: 'Stock & Purchase',
    shortLabel: 'Stock',
    badgeClass: 'bg-[#F7EAE0] text-[#681D1C] border-[#681D1C]/20',
  },
  Expense: {
    label: 'Expense & Vouchers',
    shortLabel: 'Expense',
    badgeClass: 'bg-[#FEF3C7] text-[#B45309] border-[#D97706]/25',
  },
  Order: {
    label: 'Order & Refunds',
    shortLabel: 'Order',
    badgeClass: 'bg-[#E0E7FF] text-[#3730A3] border-[#3730A3]/20',
  },
  Compliance: {
    label: 'Outlet & Compliance',
    shortLabel: 'Compliance',
    badgeClass: 'bg-[#E6F6EE] text-[#15965B] border-[#15965B]/20',
  },
};

export const INITIAL_VERIFICATION_APPROVALS: ApprovalRecord[] = [
  // CURRENT (PENDING) APPROVALS
  {
    id: 'apr-stk-1',
    refCode: 'STK-TRF-109',
    outletId: 'indore',
    category: 'Stock',
    subType: 'Inter-Outlet Stock Transfer',
    title: 'Transfer 18 kg Fresh Malai Paneer to Dewas Kitchen',
    description:
      'Emergency stock transfer requested by Dewas Kitchen Lead due to banquet booking surge.',
    requestedBy: 'Aarav Patel',
    requestedRole: 'Outlet Manager',
    requestedAt: '17 Dec 2026, 11:20 AM',
    isoDate: '2026-12-17',
    amount: 6480,
    qtySummary: '18 kg Paneer • Indore → Dewas',
    priority: 'Urgent',
    status: 'Pending',
  },
  {
    id: 'apr-exp-1',
    refCode: 'VCH-205',
    outletId: 'dewas',
    category: 'Expense',
    subType: 'Maintenance Expense',
    title: 'RO Water Purifier Filter & Membrane Replacement',
    description:
      'Annual RO cartridge & UV filter service invoice submitted via UPI petty voucher.',
    requestedBy: 'Kunal Deshmukh',
    requestedRole: 'Outlet Manager',
    requestedAt: '17 Dec 2026, 10:05 AM',
    isoDate: '2026-12-17',
    amount: 1100,
    priority: 'Normal',
    status: 'Pending',
  },
  {
    id: 'apr-exp-2',
    refCode: 'VCH-1049',
    outletId: 'bhopal',
    category: 'Expense',
    subType: 'Utilities & Gas',
    title: 'Commercial LPG Cylinders Emergency Refill (4 Units)',
    description:
      'Weekend rush buffer cylinders billed by BharatGas Commercial Distributor.',
    requestedBy: 'Neha Verma',
    requestedRole: 'Outlet Manager',
    requestedAt: '17 Dec 2026, 09:40 AM',
    isoDate: '2026-12-17',
    amount: 7840,
    priority: 'High',
    status: 'Pending',
  },
  {
    id: 'apr-ord-1',
    refCode: 'ORD-REF-4812',
    outletId: 'indore',
    category: 'Order',
    subType: 'Customer Refund Request',
    title: 'Full Refund on Cancelled Zomato Order #ZMT-88412',
    description:
      'Customer reported delayed rider dispatch (48 mins). Manager recommends full ₹940 refund.',
    requestedBy: 'Priya Saxena',
    requestedRole: 'Cashier',
    requestedAt: '17 Dec 2026, 12:15 PM',
    isoDate: '2026-12-17',
    amount: 940,
    qtySummary: '2x Malwa Special Thali, 1x Chaas',
    priority: 'High',
    status: 'Pending',
  },
  {
    id: 'apr-ord-2',
    refCode: 'ORD-DSC-3109',
    outletId: 'bhopal',
    category: 'Order',
    subType: 'High-Value Bill Discount',
    title: '25% Corporate Group Discount on Bill #BHP-3109',
    description:
      'Corporate lunch table of 14 guests requesting manual 25% discount override above cashier limit.',
    requestedBy: 'Rohan Joshi',
    requestedRole: 'Captain',
    requestedAt: '17 Dec 2026, 01:05 PM',
    isoDate: '2026-12-17',
    amount: 1650,
    qtySummary: 'Bill Total ₹6,600 → ₹4,950',
    priority: 'Normal',
    status: 'Pending',
  },
  {
    id: 'apr-stk-2',
    refCode: 'STK-ADJ-084',
    outletId: 'ujjain',
    category: 'Stock',
    subType: 'Wastage & Variance Write-Off',
    title: 'Spoiled Tomato & Coriander Crate Write-Off',
    description:
      'Cold storage temperature fluctuation overnight caused 6.5 kg fresh produce spoilage.',
    requestedBy: 'Mahesh Tiwari',
    requestedRole: 'Kitchen Lead',
    requestedAt: '16 Dec 2026, 09:30 PM',
    isoDate: '2026-12-16',
    amount: 1420,
    qtySummary: '6.5 kg Fresh Produce',
    priority: 'Normal',
    status: 'Pending',
  },
  {
    id: 'apr-cmp-1',
    refCode: 'CMP-DEW-04',
    outletId: 'dewas',
    category: 'Compliance',
    subType: 'GSTIN & FSSAI Verification',
    title: 'Re-submit Dewas Outlet GSTIN Certificate & Bank Proof',
    description:
      'Updated GSTIN amendment document uploaded for owner sign-off and aggregator sync.',
    requestedBy: 'Kunal Deshmukh',
    requestedRole: 'Outlet Manager',
    requestedAt: '16 Dec 2026, 06:15 PM',
    isoDate: '2026-12-16',
    priority: 'Urgent',
    status: 'Pending',
  },

  // PAST (APPROVED / REJECTED) APPROVALS
  {
    id: 'apr-past-1',
    refCode: 'VCH-1042',
    outletId: 'indore',
    category: 'Expense',
    subType: 'Fresh Produce Voucher',
    title: 'Morning Mandi Purchase — Coriander, Chillies & Lemon',
    description: 'Daily morning fresh produce purchase from Choithram Mandi.',
    requestedBy: 'Aarav Patel',
    requestedRole: 'Outlet Manager',
    requestedAt: '15 Dec 2026, 08:15 AM',
    isoDate: '2026-12-15',
    amount: 1450,
    priority: 'Normal',
    status: 'Approved',
    reviewedBy: 'Riya Sharma',
    reviewedAt: '15 Dec 2026, 09:05 AM',
    reviewNote: 'Verified against daily mandi rate slip.',
  },
  {
    id: 'apr-past-2',
    refCode: 'ORD-CNL-2204',
    outletId: 'ujjain',
    category: 'Order',
    subType: 'Order Cancellation & Void KOT',
    title: 'Void KOT #KOT-418 — Duplicate Dine-In Punch (Table T-06)',
    description:
      'Captain accidentally punched Table T-06 order twice; kitchen had not started prep.',
    requestedBy: 'Suresh Verma',
    requestedRole: 'Captain',
    requestedAt: '15 Dec 2026, 08:40 PM',
    isoDate: '2026-12-15',
    amount: 1180,
    qtySummary: '2x Paneer Lababdar, 4x Butter Naan',
    priority: 'Normal',
    status: 'Approved',
    reviewedBy: 'Riya Sharma',
    reviewedAt: '15 Dec 2026, 08:46 PM',
    reviewNote: 'Confirmed zero kitchen wastage via KDS log.',
  },
  {
    id: 'apr-past-3',
    refCode: 'STK-TRF-092',
    outletId: 'bhopal',
    category: 'Stock',
    subType: 'Stock Adjustment',
    title: 'Physical Audit Excess — Aged Basmati Rice (+12 kg)',
    description:
      'Monthly physical stock count showed +12 kg variance over POS recipe deduction.',
    requestedBy: 'Neha Verma',
    requestedRole: 'Outlet Manager',
    requestedAt: '14 Dec 2026, 10:15 PM',
    isoDate: '2026-12-14',
    amount: 1416,
    qtySummary: '+12.000 kg Basmati Rice',
    priority: 'Normal',
    status: 'Approved',
    reviewedBy: 'Riya Sharma',
    reviewedAt: '15 Dec 2026, 10:10 AM',
    reviewNote: 'Reconciled with closing stock tracker.',
  },
  {
    id: 'apr-past-4',
    refCode: 'ORD-REF-1903',
    outletId: 'dewas',
    category: 'Order',
    subType: 'Post-Settlement Refund',
    title: 'Cash Refund Request for Delivered Swiggy Order #SWG-55210',
    description:
      'Requested manual cash payout after order already settled on Swiggy dashboard.',
    requestedBy: 'Ankit Sharma',
    requestedRole: 'Cashier',
    requestedAt: '14 Dec 2026, 04:20 PM',
    isoDate: '2026-12-14',
    amount: 685,
    qtySummary: '1x Dal Bafla Combo, 1x Lassi',
    priority: 'High',
    status: 'Rejected',
    reviewedBy: 'Riya Sharma',
    reviewedAt: '14 Dec 2026, 05:00 PM',
    reviewNote: 'Swiggy aggregator handles refund directly; do not pay duplicate cash.',
  },
  {
    id: 'apr-past-5',
    refCode: 'VCH-812',
    outletId: 'bhopal',
    category: 'Expense',
    subType: 'Packaging Expense',
    title: 'Tamper-Proof Zomato/Swiggy Foil Boxes (500 pcs)',
    description: 'Bulk delivery packaging restock from Bhopal PackMart.',
    requestedBy: 'Neha Verma',
    requestedRole: 'Outlet Manager',
    requestedAt: '13 Dec 2026, 02:10 PM',
    isoDate: '2026-12-13',
    amount: 2650,
    priority: 'Normal',
    status: 'Approved',
    reviewedBy: 'Riya Sharma',
    reviewedAt: '13 Dec 2026, 03:30 PM',
    reviewNote: 'Approved via Bank Transfer.',
  },
  {
    id: 'apr-past-6',
    refCode: 'CMP-IND-01',
    outletId: 'indore',
    category: 'Compliance',
    subType: 'FSSAI & POS Sync Audit',
    title: 'Annual FSSAI & Zomato/Swiggy Menu Sync Verification',
    description: 'Compliance check for Indore Vijay Nagar flagship outlet.',
    requestedBy: 'Aarav Patel',
    requestedRole: 'Outlet Manager',
    requestedAt: '18 Nov 2026, 11:00 AM',
    isoDate: '2026-11-18',
    priority: 'Normal',
    status: 'Approved',
    reviewedBy: 'Riya Sharma',
    reviewedAt: '18 Nov 2026, 04:15 PM',
    reviewNote: 'All 4 compliance checks passed.',
  },
  {
    id: 'apr-past-7',
    refCode: 'EXP-REJ-301',
    outletId: 'ujjain',
    category: 'Expense',
    subType: 'Equipment Purchase',
    title: 'Unscheduled Counter Display Tablet Replacement',
    description: 'Ad-hoc purchase request without vendor quotation.',
    requestedBy: 'Vikram Rathore',
    requestedRole: 'Cashier',
    requestedAt: '12 Dec 2026, 01:45 PM',
    isoDate: '2026-12-12',
    amount: 14500,
    priority: 'Normal',
    status: 'Rejected',
    reviewedBy: 'Riya Sharma',
    reviewedAt: '12 Dec 2026, 04:10 PM',
    reviewNote: 'Attach 2 vendor quotes and route through central IT procurement.',
  },
];
