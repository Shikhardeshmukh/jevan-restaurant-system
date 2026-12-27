export type JevanStoreRoute =
  | 'store-dashboard'
  | 'store-inv-overview'
  | 'store-inv-setup'
  | 'store-inv-units'
  | 'store-inv-stock-in'
  | 'store-inv-stock-out'
  | 'store-inv-low-stock'
  | 'store-inv-adjustment'
  | 'store-inv-wastage'
  | 'store-inv-transfer'
  | 'store-menu-add'
  | 'store-menu-images'
  | 'store-menu-template'
  | 'store-table-floor-plan'
  | 'store-table-status'
  | 'store-table-reservations'
  | 'store-table-qr-codes'
  | 'store-pur-suppliers'
  | 'store-pur-orders'
  | 'store-pur-grn'
  | 'store-pur-history'
  | 'store-pur-payments'
  | 'store-cust-list'
  | 'store-cust-history'
  | 'store-cust-feedback'
  | 'store-staff-employees'
  | 'store-staff-attendance'
  | 'store-staff-shifts'
  | 'store-staff-roles'
  | 'store-purchase-bills'
  | 'store-purchase-order'
  | 'store-debit-notes'
  | 'store-vendors'
  | 'store-payment-made'
  | 'store-available-stock'
  | 'store-closing-stock'
  | 'store-sales-invoices'
  | 'store-transfer-challan'
  | 'store-wastage'
  | 'store-credit-notes'
  | 'store-customers'
  | 'store-payment-received'
  | 'store-production-master'
  | 'store-production-execution'
  | 'store-barcode-generation'
  | 'store-report-current-stock'
  | 'store-report-stock-summary'
  | 'store-report-orderwise-consumption'
  | 'store-report-other'
  | 'store-master-raw-materials'
  | 'store-master-invoice-templates'
  | 'store-master-units'
  | 'store-settings';

export interface StoreVendor {
  id: string;
  name: string;
  company: string;
  vendorType: 'Vendor' | 'Supplier' | 'Commissary';
  contactPerson: string;
  phone: string;
  email: string;
  gstin: string;
  paymentTerms: string;
  mappingStatus: 'Mapped' | 'Unmapped';
  hasLinkBadge?: boolean;
  payables: number;
  unusedCredits: number;
  totalSpend: number;
  status: 'Active' | 'Inactive';
}

export interface StorePurchaseOrderRecord {
  id: string;
  poNo: string;
  vendor: string;
  date: string;
  expectedDate: string;
  itemsCount: number;
  itemsSummary: string;
  amount: number;
  status: 'Pending Approval' | 'Approved' | 'Partially Received' | 'Received';
}

export interface StoreDebitNoteRecord {
  id: string;
  noteNo: string;
  vendor: string;
  refBillNo: string;
  date: string;
  reason: string;
  amount: number;
  status: 'Open' | 'Adjusted' | 'Settled';
}

export interface StorePaymentRecord {
  id: string;
  voucherNo: string;
  vendor: string;
  vendorType: string;
  paymentType: 'Bill Payment' | 'Advance Payment' | 'Cash' | 'UPI / NEFT';
  date: string;
  refInvoice: string;
  amount: number;
}

export interface StoreCustomer {
  id: string;
  name: string;
  company: string;
  customerType: 'Customer' | 'Outlet Kitchen';
  phone: string;
  mappingStatus: 'Mapped' | 'Unmapped';
  hasLinkBadge?: boolean;
  receivables: number;
  unusedCredits: number;
}

export interface StoreSalesDocRecord {
  id: string;
  docNo: string;
  customer: string;
  date: string;
  itemsSummary: string;
  amount: number;
  status: 'Paid' | 'Pending' | 'Dispatched' | 'Adjusted';
}

export interface StoreManageStockItem {
  id: string;
  name: string;
  barcode: string;
  category:
    | 'No category'
    | 'Spices & Condiments'
    | 'Grains & Flours'
    | 'Vegetables & Produce'
    | 'Dairy & Paneer'
    | 'Beverages & Consumables';
  primaryUnit: string;
  subUnit?: string;
  subUnitFactor?: number;
  currentAvailable: number;
  closingStock: number;
  updateCycle: 'Daily' | 'Weekly' | 'Monthly';
  isFavourite?: boolean;
}

export interface StoreWastageRecord {
  id: string;
  date: string;
  ingredient: string;
  quantity: string;
  reason: 'Expired' | 'Spoiled' | 'Damaged' | 'Prep Waste' | 'Overproduction';
  staff: string;
  lossAmount: number;
}

export interface StorePurchaseBill {
  id: string;
  billNo: string;
  vendor: string;
  date: string;
  itemsSummary: string;
  amount: number;
  paymentStatus: 'Paid' | 'Pending' | 'Partial';
}

export interface StoreProductionRecipe {
  id: string;
  outputItem: string;
  batchSize: string;
  ingredientsSummary: string;
  costPerBatch: number;
  lastRun: string;
}

export interface StoreLowStockItem {
  id: string;
  name: string;
  category: string;
  currentQty: string;
  parQty: string;
  daysLeft: number;
  fillPercent: number;
}

export const STORE_LOW_STOCK_ITEMS: StoreLowStockItem[] = [
  {
    id: 'ls-1',
    name: 'Sprite 500ml',
    category: 'Beverages',
    currentQty: '12 bottles',
    parQty: '48 bottles',
    daysLeft: 8,
    fillPercent: 25,
  },
  {
    id: 'ls-2',
    name: 'Fresh Malai Paneer',
    category: 'Dairy Products',
    currentQty: '7.5 kg',
    parQty: '20 kg',
    daysLeft: 2,
    fillPercent: 37,
  },
  {
    id: 'ls-3',
    name: 'Cooking Cream (1L)',
    category: 'Dairy Products',
    currentQty: '3.5 ltr',
    parQty: '12 ltr',
    daysLeft: 3,
    fillPercent: 29,
  },
  {
    id: 'ls-4',
    name: 'Eco Kraft Thali Box',
    category: 'Packaging',
    currentQty: '80 pcs',
    parQty: '250 pcs',
    daysLeft: 4,
    fillPercent: 32,
  },
  {
    id: 'ls-5',
    name: 'Amul Butter (500g)',
    category: 'Dairy Products',
    currentQty: '9 packs',
    parQty: '24 packs',
    daysLeft: 5,
    fillPercent: 38,
  },
];

export const INITIAL_STORE_VENDORS: StoreVendor[] = [
  {
    id: 'ven-0',
    name: 'Ayesha Departmental Store',
    company: 'Ayesha Departmental Store',
    vendorType: 'Vendor',
    contactPerson: 'Ayesha Khan',
    phone: '9826111204',
    email: 'accounts@ayeshastore.in',
    gstin: '23AABCA1029K1Z1',
    paymentTerms: 'Net 15 Days',
    mappingStatus: 'Mapped',
    payables: 0,
    unusedCredits: 0,
    totalSpend: 64200,
    status: 'Active',
  },
  {
    id: 'ven-1',
    name: 'Rathore Enterprises',
    company: 'Frozen',
    vendorType: 'Vendor',
    contactPerson: 'Vikram Rathore',
    phone: '8602288898',
    email: 'orders@rathorefrozen.in',
    gstin: '23AABCR1920K1Z4',
    paymentTerms: 'Net 7 Days',
    mappingStatus: 'Unmapped',
    payables: 0,
    unusedCredits: 0,
    totalSpend: 112400,
    status: 'Active',
  },
  {
    id: 'ven-2',
    name: 'Sahani Super Bazar',
    company: 'Sahani Super Bazar',
    vendorType: 'Vendor',
    contactPerson: 'Harpreet Sahani',
    phone: '07141230230',
    email: 'billing@sahanibazar.in',
    gstin: '23AAACS4410M1Z9',
    paymentTerms: 'Net 15 Days',
    mappingStatus: 'Unmapped',
    payables: 0,
    unusedCredits: 0,
    totalSpend: 164800,
    status: 'Active',
  },
  {
    id: 'ven-3',
    name: 'Prayag Trading Company',
    company: 'Prayag Trading Company',
    vendorType: 'Vendor',
    contactPerson: 'Prayag Tiwari',
    phone: '',
    email: 'sales@prayagtrading.in',
    gstin: '23AABCP8841D1Z2',
    paymentTerms: 'Weekly',
    mappingStatus: 'Unmapped',
    payables: 0,
    unusedCredits: 0,
    totalSpend: 92300,
    status: 'Active',
  },
  {
    id: 'ven-4',
    name: 'Ashirwad Traders',
    company: 'Ashirwad Traders',
    vendorType: 'Vendor',
    contactPerson: 'Dinesh Verma',
    phone: '',
    email: 'accounts@ashirwadtraders.in',
    gstin: '23AADCA7120F1Z1',
    paymentTerms: 'Net 15 Days',
    mappingStatus: 'Unmapped',
    hasLinkBadge: true,
    payables: 0,
    unusedCredits: 0,
    totalSpend: 74500,
    status: 'Active',
  },
  {
    id: 'ven-5',
    name: 'Shivam Enterprises',
    company: 'Shivam Enterprises',
    vendorType: 'Vendor',
    contactPerson: 'Shivam Joshi',
    phone: '8989162279',
    email: 'dispatch@shivamenterprises.in',
    gstin: '23AABCS6621R1Z7',
    paymentTerms: 'COD',
    mappingStatus: 'Unmapped',
    payables: 0,
    unusedCredits: 0,
    totalSpend: 58900,
    status: 'Active',
  },
  {
    id: 'ven-6',
    name: 'Rathore Rice Wale',
    company: 'Rathore Rice Wale',
    vendorType: 'Vendor',
    contactPerson: 'Kailash Rathore',
    phone: '',
    email: 'orders@rathorerice.in',
    gstin: '23AAECR9012B1Z3',
    paymentTerms: 'Net 30 Days',
    mappingStatus: 'Unmapped',
    payables: 0,
    unusedCredits: 0,
    totalSpend: 138000,
    status: 'Active',
  },
  {
    id: 'ven-7',
    name: 'Malwa Dairy & Paneer Farms',
    company: 'Malwa Dairy & Paneer Farms',
    vendorType: 'Supplier',
    contactPerson: 'Rajesh Patidar',
    phone: '9826033210',
    email: 'orders@malwadairy.in',
    gstin: '23AABCM1920K1Z8',
    paymentTerms: 'Net 7 Days',
    mappingStatus: 'Mapped',
    payables: 16800,
    unusedCredits: 450,
    totalSpend: 148200,
    status: 'Active',
  },
];

export const INITIAL_STORE_PURCHASE_ORDERS: StorePurchaseOrderRecord[] = [
  {
    id: 'po-1',
    poNo: 'PO-JVN-2041',
    vendor: 'Malwa Dairy & Paneer Farms',
    date: '11 Dec 2026',
    expectedDate: '12 Dec 2026',
    itemsCount: 4,
    itemsSummary: 'Fresh Malai Paneer (25 kg), Cooking Cream (12 Ltr), Amul Butter',
    amount: 18450,
    status: 'Pending Approval',
  },
  {
    id: 'po-2',
    poNo: 'PO-JVN-2040',
    vendor: 'Rathore Rice Wale',
    date: '10 Dec 2026',
    expectedDate: '12 Dec 2026',
    itemsCount: 3,
    itemsSummary: 'Aged Basmati Rice (120 kg), Sharbati Atta (100 kg)',
    amount: 21300,
    status: 'Approved',
  },
  {
    id: 'po-3',
    poNo: 'PO-JVN-2039',
    vendor: 'Rathore Enterprises',
    date: '09 Dec 2026',
    expectedDate: '10 Dec 2026',
    itemsCount: 5,
    itemsSummary: 'Frozen American Corn (20 kg), Green Peas (15 kg)',
    amount: 7640,
    status: 'Partially Received',
  },
];

export const INITIAL_STORE_DEBIT_NOTES: StoreDebitNoteRecord[] = [
  {
    id: 'dn-1',
    noteNo: 'DN-JVN-109',
    vendor: 'Narmada Fresh Produce Co.',
    refBillNo: 'INV-NFP-3109',
    date: '09 Dec 2026',
    reason: 'Short weight / damaged tomato crate (4 kg)',
    amount: 320,
    status: 'Adjusted',
  },
  {
    id: 'dn-2',
    noteNo: 'DN-JVN-108',
    vendor: 'PackRight Food Packaging',
    refBillNo: 'INV-PKR-2204',
    date: '06 Dec 2026',
    reason: 'Crushed thali box carton returned',
    amount: 1150,
    status: 'Open',
  },
];

export const INITIAL_STORE_PAYMENTS: StorePaymentRecord[] = [];

export const MANAGE_STOCK_CATEGORIES: StoreManageStockItem['category'][] = [
  'No category',
  'Spices & Condiments',
  'Grains & Flours',
  'Vegetables & Produce',
  'Dairy & Paneer',
  'Beverages & Consumables',
];

export const INITIAL_MANAGE_STOCK_ITEMS: StoreManageStockItem[] = [
  {
    id: 'ms-1',
    name: 'Achaar',
    barcode: '89041001',
    category: 'No category',
    primaryUnit: 'Kg',
    subUnit: 'GM',
    subUnitFactor: 1000,
    currentAvailable: 5,
    closingStock: 0,
    updateCycle: 'Daily',
    isFavourite: true,
  },
  {
    id: 'ms-2',
    name: 'Adrak (ginger)',
    barcode: '89041002',
    category: 'Vegetables & Produce',
    primaryUnit: 'Kg',
    subUnit: 'GM',
    subUnitFactor: 1000,
    currentAvailable: 4,
    closingStock: 0,
    updateCycle: 'Daily',
    isFavourite: true,
  },
  {
    id: 'ms-3',
    name: 'Agarbatti',
    barcode: '89041003',
    category: 'No category',
    primaryUnit: 'Pkts',
    currentAvailable: 1,
    closingStock: 0,
    updateCycle: 'Daily',
  },
  {
    id: 'ms-4',
    name: 'Ajinomoto',
    barcode: '89041004',
    category: 'Spices & Condiments',
    primaryUnit: 'Pkts',
    currentAvailable: 10,
    closingStock: 0,
    updateCycle: 'Daily',
  },
  {
    id: 'ms-5',
    name: 'Amchoor Powder',
    barcode: '89041005',
    category: 'Spices & Condiments',
    primaryUnit: 'Kg',
    subUnit: 'GM',
    subUnitFactor: 1000,
    currentAvailable: 2,
    closingStock: 0,
    updateCycle: 'Daily',
  },
  {
    id: 'ms-6',
    name: 'American Corn',
    barcode: '89041006',
    category: 'Vegetables & Produce',
    primaryUnit: 'Kg',
    currentAvailable: 7,
    closingStock: 0,
    updateCycle: 'Daily',
    isFavourite: true,
  },
  {
    id: 'ms-7',
    name: 'Atta',
    barcode: '89041007',
    category: 'Grains & Flours',
    primaryUnit: 'Kg',
    subUnit: 'GM',
    subUnitFactor: 1000,
    currentAvailable: 120,
    closingStock: 0,
    updateCycle: 'Daily',
    isFavourite: true,
  },
  {
    id: 'ms-8',
    name: 'Basmati Rice (Aged)',
    barcode: '89041008',
    category: 'Grains & Flours',
    primaryUnit: 'Kg',
    subUnit: 'GM',
    subUnitFactor: 1000,
    currentAvailable: 85,
    closingStock: 0,
    updateCycle: 'Daily',
  },
  {
    id: 'ms-9',
    name: 'Fresh Malai Paneer',
    barcode: '89041009',
    category: 'Dairy & Paneer',
    primaryUnit: 'Kg',
    subUnit: 'GM',
    subUnitFactor: 1000,
    currentAvailable: 14,
    closingStock: 0,
    updateCycle: 'Daily',
    isFavourite: true,
  },
  {
    id: 'ms-10',
    name: 'Sprite 500ml',
    barcode: '89041010',
    category: 'Beverages & Consumables',
    primaryUnit: 'Bottle',
    currentAvailable: 12,
    closingStock: 0,
    updateCycle: 'Weekly',
  },
];

export const INITIAL_STORE_CUSTOMERS: StoreCustomer[] = [
  {
    id: 'cust-1',
    name: 'Ashirwad Traders',
    company: 'Ashirwad Traders',
    customerType: 'Customer',
    phone: '',
    mappingStatus: 'Unmapped',
    hasLinkBadge: true,
    receivables: 0,
    unusedCredits: 0,
  },
  {
    id: 'cust-2',
    name: 'Amar Traders Betul',
    company: 'Amar Traders',
    customerType: 'Customer',
    phone: '',
    mappingStatus: 'Unmapped',
    hasLinkBadge: true,
    receivables: 0,
    unusedCredits: 0,
  },
];

export const INITIAL_STORE_WASTAGE: StoreWastageRecord[] = [
  {
    id: 'wst-1',
    date: '11 Dec 2026, 10:15 AM',
    ingredient: 'Red Onion & Tomato Crate',
    quantity: '1.20 kg',
    reason: 'Spoiled',
    staff: 'Chef Mahesh',
    lossAmount: 58,
  },
  {
    id: 'wst-2',
    date: '10 Dec 2026, 09:40 PM',
    ingredient: 'Fresh Malai Paneer',
    quantity: '0.30 kg',
    reason: 'Prep Waste',
    staff: 'Aarav Patel',
    lossAmount: 108,
  },
  {
    id: 'wst-3',
    date: '09 Dec 2026, 08:20 PM',
    ingredient: 'Cooking Cream (1L)',
    quantity: '0.50 ltr',
    reason: 'Expired',
    staff: 'Neha Verma',
    lossAmount: 110,
  },
];

export const INITIAL_STORE_BILLS: StorePurchaseBill[] = [
  {
    id: 'bill-1',
    billNo: 'INV-MDF-8821',
    vendor: 'Malwa Dairy & Paneer Farms',
    date: '10 Dec 2026',
    itemsSummary: 'Fresh Malai Paneer (20 kg), Pure Cow Ghee (15 ltr)',
    amount: 16800,
    paymentStatus: 'Pending',
  },
  {
    id: 'bill-2',
    billNo: 'INV-IAG-4410',
    vendor: 'Indore Agro Grains Ltd.',
    date: '08 Dec 2026',
    itemsSummary: 'Aged Basmati Rice (100 kg), MP Sharbati Atta (80 kg)',
    amount: 16120,
    paymentStatus: 'Paid',
  },
  {
    id: 'bill-3',
    billNo: 'INV-NFP-3109',
    vendor: 'Narmada Fresh Produce Co.',
    date: '09 Dec 2026',
    itemsSummary: 'Red Onion (40 kg), Tomato (35 kg), Ginger (5 kg)',
    amount: 5420,
    paymentStatus: 'Partial',
  },
];

export const INITIAL_PRODUCTION_RECIPES: StoreProductionRecipe[] = [
  {
    id: 'prod-1',
    outputItem: 'Makhani Base Gravy',
    batchSize: '10 kg',
    ingredientsSummary: 'Tomato (6 kg), Butter (1 kg), Cream (1.2 ltr), Cashew (0.8 kg)',
    costPerBatch: 1480,
    lastRun: 'Today, 08:30 AM',
  },
  {
    id: 'prod-2',
    outputItem: 'Tandoor Tikka Marinade',
    batchSize: '5 kg',
    ingredientsSummary: 'Hung Curd (3.5 kg), Mustard Oil (0.4 ltr), Kashmiri Mirch (0.3 kg)',
    costPerBatch: 690,
    lastRun: 'Today, 09:15 AM',
  },
  {
    id: 'prod-3',
    outputItem: 'Jevan House Garam Masala',
    batchSize: '2 kg',
    ingredientsSummary: 'Whole Spices Blend (2.1 kg)',
    costPerBatch: 940,
    lastRun: '08 Dec 2026',
  },
];
