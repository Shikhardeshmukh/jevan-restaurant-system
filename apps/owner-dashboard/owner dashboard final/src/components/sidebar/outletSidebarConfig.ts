import React from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeftRight,
  Award,
  Banknote,
  BarChart3,
  Bell,
  Boxes,
  CalendarCheck,
  CalendarClock,
  ChefHat,
  ClipboardCheck,
  ClipboardList,
  Clock,
  CreditCard,
  FileBarChart2,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FolderTree,
  History,
  Image as ImageIcon,
  IndianRupee,
  LayoutDashboard,
  LayoutGrid,
  LayoutTemplate,
  MessageSquareHeart,
  PackageCheck,
  PackageMinus,
  PackagePlus,
  Percent,
  PieChart,
  PlusCircle,
  QrCode,
  Receipt,
  RotateCcw,
  Scale,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sliders,
  Smartphone,
  Tag,
  Trash2,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  UtensilsCrossed,
  Wallet,
  XCircle,
} from 'lucide-react';
import { AuthRole, OutletNavRoute } from '../../data/outletOperationsData';

export type BadgeKey =
  | 'liveOrders'
  | 'kdsActive'
  | 'lowStock'
  | 'pendingExpenses'
  | 'unreadNotifications';

export interface OutletSubNavItem {
  route: OutletNavRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  allowedRoles: AuthRole[];
  badgeKey?: BadgeKey;
}

export interface OutletNavSection {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  allowedRoles: AuthRole[];
  /** Present for standalone leaf items (1. Dashboard, 14. Notifications) */
  route?: OutletNavRoute;
  badgeKey?: BadgeKey;
  /** Present for expandable parent groups */
  children?: OutletSubNavItem[];
}

const ALL_STAFF_ROLES: AuthRole[] = [
  'owner',
  'outlet-manager',
  'cashier',
  'captain',
  'kitchen-lead',
];
const MANAGEMENT_ROLES: AuthRole[] = ['owner', 'outlet-manager'];
const FRONT_DESK_ROLES: AuthRole[] = ['owner', 'outlet-manager', 'cashier'];
const FLOOR_ROLES: AuthRole[] = ['owner', 'outlet-manager', 'cashier', 'captain'];
const KITCHEN_ROLES: AuthRole[] = ['owner', 'outlet-manager', 'kitchen-lead'];

export const OUTLET_SIDEBAR_SECTIONS: OutletNavSection[] = [
  // 1. Dashboard
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    route: 'outlet-dashboard',
    allowedRoles: ALL_STAFF_ROLES,
  },
  // 2. POS & Orders
  {
    id: 'pos-orders',
    label: 'POS & Orders',
    icon: ShoppingBag,
    allowedRoles: FLOOR_ROLES,
    badgeKey: 'liveOrders',
    children: [
      {
        route: 'outlet-pos-live-orders',
        label: 'Live Orders',
        icon: Clock,
        allowedRoles: FLOOR_ROLES,
        badgeKey: 'liveOrders',
      },
      {
        route: 'outlet-pos-order-history',
        label: 'Order History',
        icon: History,
        allowedRoles: FLOOR_ROLES,
      },
      {
        route: 'outlet-pos-cancelled-orders',
        label: 'Cancelled Orders',
        icon: XCircle,
        allowedRoles: FRONT_DESK_ROLES,
      },
      {
        route: 'outlet-pos-refunds',
        label: 'Refunds',
        icon: RotateCcw,
        allowedRoles: FRONT_DESK_ROLES,
      },
    ],
  },
  // 3. Kitchen Display (KDS)
  {
    id: 'kds',
    label: 'Kitchen Display (KDS)',
    icon: ChefHat,
    allowedRoles: ['owner', 'outlet-manager', 'captain', 'kitchen-lead'],
    badgeKey: 'kdsActive',
    children: [
      {
        route: 'outlet-kds-system',
        label: 'KDS System',
        icon: ChefHat,
        allowedRoles: ['owner', 'outlet-manager', 'captain', 'kitchen-lead'],
        badgeKey: 'kdsActive',
      },
      {
        route: 'outlet-kds-history',
        label: 'KOT Order History',
        icon: History,
        allowedRoles: ['owner', 'outlet-manager', 'captain', 'kitchen-lead'],
      },
    ],
  },
  // 4. Table Management
  {
    id: 'tables',
    label: 'Table Management',
    icon: LayoutGrid,
    allowedRoles: FLOOR_ROLES,
    children: [
      {
        route: 'outlet-table-floor-plan',
        label: 'Floor Plan',
        icon: LayoutGrid,
        allowedRoles: FLOOR_ROLES,
      },
      {
        route: 'outlet-table-status',
        label: 'Table Status',
        icon: ClipboardList,
        allowedRoles: FLOOR_ROLES,
      },
      {
        route: 'outlet-table-reservations',
        label: 'Reservations',
        icon: CalendarClock,
        allowedRoles: FLOOR_ROLES,
      },
      {
        route: 'outlet-table-qr-codes',
        label: 'QR Code Management',
        icon: QrCode,
        allowedRoles: MANAGEMENT_ROLES,
      },
    ],
  },
  // 5. Menu Management
  {
    id: 'menu',
    label: 'Menu Management',
    icon: UtensilsCrossed,
    allowedRoles: ['owner', 'outlet-manager', 'captain', 'kitchen-lead'],
    children: [
      {
        route: 'outlet-menu-add',
        label: 'Menu Add',
        icon: PlusCircle,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-menu-images',
        label: 'Image Upload',
        icon: ImageIcon,
        allowedRoles: ['owner', 'outlet-manager', 'captain'],
      },
      {
        route: 'outlet-menu-template',
        label: 'Menu Template',
        icon: LayoutTemplate,
        allowedRoles: ['owner', 'outlet-manager', 'captain', 'kitchen-lead'],
      },
    ],
  },
  // 6. Inventory Management
  {
    id: 'inventory',
    label: 'Inventory Management',
    icon: Boxes,
    allowedRoles: KITCHEN_ROLES,
    badgeKey: 'lowStock',
    children: [
      {
        route: 'outlet-inv-overview',
        label: 'Stock Overview',
        icon: Archive,
        allowedRoles: KITCHEN_ROLES,
      },
      {
        route: 'outlet-inv-setup',
        label: 'Inventory Setup',
        icon: ChefHat,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-inv-units',
        label: 'Unit Management',
        icon: Scale,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-inv-stock-in',
        label: 'Stock In',
        icon: PackagePlus,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-inv-stock-out',
        label: 'Stock Out',
        icon: PackageMinus,
        allowedRoles: KITCHEN_ROLES,
      },
      {
        route: 'outlet-inv-low-stock',
        label: 'Low Stock Alerts',
        icon: AlertTriangle,
        allowedRoles: KITCHEN_ROLES,
        badgeKey: 'lowStock',
      },
      {
        route: 'outlet-inv-adjustment',
        label: 'Stock Adjustment',
        icon: Sliders,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-inv-wastage',
        label: 'Wastage Tracking',
        icon: Trash2,
        allowedRoles: KITCHEN_ROLES,
      },
      {
        route: 'outlet-inv-transfer',
        label: 'Stock Transfer',
        icon: ArrowLeftRight,
        allowedRoles: MANAGEMENT_ROLES,
      },
    ],
  },
  // 7. Purchase & Suppliers
  {
    id: 'purchases',
    label: 'Purchase & Suppliers',
    icon: ShoppingCart,
    allowedRoles: MANAGEMENT_ROLES,
    children: [
      {
        route: 'outlet-pur-suppliers',
        label: 'Suppliers',
        icon: Truck,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-pur-orders',
        label: 'Purchase Orders',
        icon: FileSpreadsheet,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-pur-grn',
        label: 'Goods Received (GRN)',
        icon: PackageCheck,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-pur-history',
        label: 'Purchase History',
        icon: History,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-pur-payments',
        label: 'Supplier Payments',
        icon: CreditCard,
        allowedRoles: MANAGEMENT_ROLES,
      },
    ],
  },
  // 8. Expenses Management
  {
    id: 'expenses',
    label: 'Expenses Management',
    icon: Receipt,
    allowedRoles: FRONT_DESK_ROLES,
    badgeKey: 'pendingExpenses',
    children: [
      {
        route: 'outlet-exp-add',
        label: 'Add Expense',
        icon: PlusCircle,
        allowedRoles: FRONT_DESK_ROLES,
      },
      {
        route: 'outlet-exp-categories',
        label: 'Expense Categories',
        icon: FolderTree,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-exp-history',
        label: 'Expense History',
        icon: FileText,
        allowedRoles: FRONT_DESK_ROLES,
      },
      {
        route: 'outlet-exp-approvals',
        label: 'Pending Approvals',
        icon: ClipboardCheck,
        allowedRoles: MANAGEMENT_ROLES,
        badgeKey: 'pendingExpenses',
      },
    ],
  },
  // 9. Staff Management
  {
    id: 'staff',
    label: 'Staff Management',
    icon: Users,
    allowedRoles: MANAGEMENT_ROLES,
    children: [
      {
        route: 'outlet-staff-employees',
        label: 'Employees',
        icon: Users,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-staff-attendance',
        label: 'Attendance',
        icon: UserCheck,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-staff-shifts',
        label: 'Shift Management',
        icon: CalendarCheck,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-staff-roles',
        label: 'Roles & Permissions',
        icon: ShieldCheck,
        allowedRoles: ['owner'],
      },
    ],
  },
  // 10. Customer Management
  {
    id: 'customers',
    label: 'Customer Management',
    icon: Award,
    allowedRoles: FRONT_DESK_ROLES,
    children: [
      {
        route: 'outlet-cust-list',
        label: 'Customer List',
        icon: Users,
        allowedRoles: FRONT_DESK_ROLES,
      },
      {
        route: 'outlet-cust-history',
        label: 'Customer History',
        icon: History,
        allowedRoles: FRONT_DESK_ROLES,
      },
      {
        route: 'outlet-cust-feedback',
        label: 'Customer Feedback',
        icon: MessageSquareHeart,
        allowedRoles: MANAGEMENT_ROLES,
      },
    ],
  },
  // 11. Sales & Analytics
  {
    id: 'analytics',
    label: 'Sales & Analytics',
    icon: TrendingUp,
    allowedRoles: MANAGEMENT_ROLES,
    children: [
      {
        route: 'outlet-sales-overview',
        label: 'Sales Overview',
        icon: BarChart3,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-sales-item-wise',
        label: 'Item-wise Sales',
        icon: PieChart,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-sales-tax',
        label: 'Tax',
        icon: Percent,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-sales-discount',
        label: 'Discount',
        icon: Tag,
        allowedRoles: MANAGEMENT_ROLES,
      },
    ],
  },
  // 12. Cash & Payments
  {
    id: 'payments',
    label: 'Cash & Payments',
    icon: Wallet,
    allowedRoles: FRONT_DESK_ROLES,
    children: [
      {
        route: 'outlet-pay-cash',
        label: 'Cash Management',
        icon: Banknote,
        allowedRoles: FRONT_DESK_ROLES,
      },
      {
        route: 'outlet-pay-upi',
        label: 'UPI Payments',
        icon: Smartphone,
        allowedRoles: FRONT_DESK_ROLES,
      },
      {
        route: 'outlet-pay-card',
        label: 'Card Payments',
        icon: CreditCard,
        allowedRoles: FRONT_DESK_ROLES,
      },
      {
        route: 'outlet-pay-online-settlements',
        label: 'Due Payment',
        icon: FileCheck2,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-pay-part-payment',
        label: 'Part Payment',
        icon: IndianRupee,
        allowedRoles: FRONT_DESK_ROLES,
      },
    ],
  },
  // 13. Reports & GST
  {
    id: 'reports',
    label: 'Reports & GST',
    icon: FileBarChart2,
    allowedRoles: FRONT_DESK_ROLES,
    children: [
      {
        route: 'outlet-rep-daily-sales',
        label: 'Daily Sales Report',
        icon: FileBarChart2,
        allowedRoles: FRONT_DESK_ROLES,
      },
      {
        route: 'outlet-rep-stock-summary',
        label: 'Stock Summary Report',
        icon: Boxes,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-rep-purchase',
        label: 'Purchase Report',
        icon: FilePlus2,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-rep-expense',
        label: 'Expense Report',
        icon: Receipt,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-rep-gst',
        label: 'GST Reports',
        icon: FileSpreadsheet,
        allowedRoles: MANAGEMENT_ROLES,
      },
      {
        route: 'outlet-rep-profit-loss',
        label: 'Profit & Loss',
        icon: TrendingUp,
        allowedRoles: ['owner', 'outlet-manager'],
      },
      {
        route: 'outlet-rep-day-closing',
        label: 'Day Closing Report',
        icon: FileCheck2,
        allowedRoles: FRONT_DESK_ROLES,
      },
    ],
  },
  // 14. Notifications
  {
    id: 'notifications',
    label: 'Notifications',
    icon: Bell,
    route: 'outlet-notifications',
    allowedRoles: ALL_STAFF_ROLES,
    badgeKey: 'unreadNotifications',
  },
];

export function getPermittedOutletSections(role: AuthRole): OutletNavSection[] {
  return OUTLET_SIDEBAR_SECTIONS.filter((sec) => sec.allowedRoles.includes(role))
    .map((sec) => {
      if (!sec.children) return sec;
      const permittedChildren = sec.children.filter((c) =>
        c.allowedRoles.includes(role)
      );
      return { ...sec, children: permittedChildren };
    })
    .filter((sec) => sec.route || (sec.children && sec.children.length > 0));
}

export function canAccessOutletRoute(role: AuthRole, route: OutletNavRoute): boolean {
  const sections = getPermittedOutletSections(role);
  return sections.some(
    (sec) =>
      sec.route === route || sec.children?.some((child) => child.route === route)
  );
}

export function findParentGroupIdForRoute(route: OutletNavRoute): string | null {
  for (const sec of OUTLET_SIDEBAR_SECTIONS) {
    if (sec.children?.some((c) => c.route === route)) {
      return sec.id;
    }
  }
  return null;
}
