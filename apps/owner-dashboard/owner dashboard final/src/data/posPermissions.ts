import type React from 'react';
import {
  ArrowDownCircle,
  Banknote,
  Bell,
  BookOpen,
  Boxes,
  Calculator,
  CalendarCheck,
  CalendarClock,
  ChefHat,
  CreditCard,
  FileText,
  HelpCircle,
  Languages,
  LayoutGrid,
  MessageSquare,
  Percent,
  Printer,
  Radio,
  Receipt,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  SlidersVertical,
  Tag,
  ToggleRight,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import {
  ManagerAccessLevel,
  PERMISSION_OUTLET_OPTIONS,
  PermissionOutletScope,
} from './managerPermissions';

export type PosOperationId =
  // Orders & Billing
  | 'pos-orders'
  | 'pos-kots'
  | 'pos-due-payment'
  | 'pos-billing-screen'
  | 'pos-live-view'
  | 'pos-bill-kot-print'
  | 'pos-tables'
  | 'pos-customer-order-status'
  // Payment & Finance
  | 'pos-cash-flow'
  | 'pos-day-end'
  | 'pos-withdrawal'
  | 'pos-tax'
  | 'pos-discount'
  // Menu & Inventory
  | 'pos-menu'
  | 'pos-menu-item-on-off'
  | 'pos-table-reservation'
  | 'pos-customers'
  | 'pos-feedback'
  | 'pos-inventory'
  // System Setting
  | 'pos-billing-user-profile'
  | 'pos-manual-sync'
  | 'pos-alerts'
  | 'pos-shortcuts'
  | 'pos-language'
  | 'pos-settings';

export interface PosOperationItem {
  id: PosOperationId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface PosOperationSection {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: PosOperationItem[];
}

export const POS_OPERATION_SECTIONS: PosOperationSection[] = [
  {
    id: 'orders-billing',
    label: 'Orders & Billing',
    icon: Receipt,
    items: [
      { id: 'pos-orders', label: 'Orders', icon: FileText },
      { id: 'pos-kots', label: 'KOTs', icon: Receipt },
      { id: 'pos-due-payment', label: 'Due Payment', icon: CreditCard },
      { id: 'pos-billing-screen', label: 'Billing Screen', icon: Calculator },
      { id: 'pos-live-view', label: 'Live View', icon: Radio },
      { id: 'pos-bill-kot-print', label: 'Bill / KOT Print', icon: Printer },
      { id: 'pos-tables', label: 'Tables', icon: LayoutGrid },
      {
        id: 'pos-customer-order-status',
        label: 'Customer Order Status',
        icon: SlidersVertical,
      },
    ],
  },
  {
    id: 'payment-finance',
    label: 'Payment & Finance',
    icon: Wallet,
    items: [
      { id: 'pos-cash-flow', label: 'Cash Flow', icon: Banknote },
      { id: 'pos-day-end', label: 'Day End', icon: CalendarCheck },
      { id: 'pos-withdrawal', label: 'Withdrawal', icon: ArrowDownCircle },
      { id: 'pos-tax', label: 'Tax', icon: Percent },
      { id: 'pos-discount', label: 'Discount', icon: Tag },
    ],
  },
  {
    id: 'menu-inventory',
    label: 'Menu & Inventory',
    icon: ChefHat,
    items: [
      { id: 'pos-menu', label: 'Menu', icon: BookOpen },
      {
        id: 'pos-menu-item-on-off',
        label: 'Menu Item On Off',
        icon: ToggleRight,
      },
      {
        id: 'pos-table-reservation',
        label: 'Table Reservation',
        icon: CalendarClock,
      },
      { id: 'pos-customers', label: 'Customers', icon: Users },
      { id: 'pos-feedback', label: 'Feedback', icon: MessageSquare },
      { id: 'pos-inventory', label: 'Inventory', icon: Boxes },
    ],
  },
  {
    id: 'system-setting',
    label: 'System Setting',
    icon: SlidersHorizontal,
    items: [
      {
        id: 'pos-billing-user-profile',
        label: 'Billing User Profile',
        icon: UserCog,
      },
      { id: 'pos-manual-sync', label: 'Manual Sync', icon: RefreshCw },
      { id: 'pos-alerts', label: 'Alerts', icon: Bell },
      { id: 'pos-shortcuts', label: 'Shortcuts', icon: HelpCircle },
      { id: 'pos-language', label: 'Language', icon: Languages },
      { id: 'pos-settings', label: 'Settings', icon: Settings },
    ],
  },
];

export type PosPermissionMatrix = Record<PosOperationId, ManagerAccessLevel>;

export type AllPosPermissionsState = Record<
  PermissionOutletScope,
  PosPermissionMatrix
>;

export const ALL_POS_OPERATION_IDS: PosOperationId[] = (() => {
  const ids: PosOperationId[] = [];
  for (const sec of POS_OPERATION_SECTIONS) {
    for (const item of sec.items) {
      ids.push(item.id);
    }
  }
  return ids;
})();

export function buildDefaultPosPermissions(): PosPermissionMatrix {
  const map = {} as PosPermissionMatrix;
  for (const id of ALL_POS_OPERATION_IDS) {
    // Default: full Write access for POS Billing terminals until restricted
    map[id] = 'write';
  }
  return map;
}

export function buildInitialAllPosPermissions(): AllPosPermissionsState {
  return {
    'jevan-store': buildDefaultPosPermissions(),
    indore: buildDefaultPosPermissions(),
    bhopal: buildDefaultPosPermissions(),
    ujjain: buildDefaultPosPermissions(),
    dewas: buildDefaultPosPermissions(),
  };
}

export const POS_PERMISSIONS_STORAGE_KEY = 'jevan.pos.permissions.v1';

export function loadSavedPosPermissions(): AllPosPermissionsState {
  const fallback = buildInitialAllPosPermissions();
  try {
    const raw = window.localStorage.getItem(POS_PERMISSIONS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AllPosPermissionsState>;
    const merged = { ...fallback };
    for (const scope of PERMISSION_OUTLET_OPTIONS.map((o) => o.id)) {
      if (parsed[scope]) {
        merged[scope] = {
          ...fallback[scope],
          ...parsed[scope],
        };
      }
    }
    return merged;
  } catch {
    return fallback;
  }
}
