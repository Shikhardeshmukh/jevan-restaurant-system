import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Settings,
} from 'lucide-react';
import { JevanStoreRoute } from '../data/jevanStoreData';
import {
  OUTLETS,
  OutletInfo,
  PurchaseOrderRecord,
} from '../data/dashboardData';
import {
  AuthRole,
  OutletGrnRecord,
  OutletSupplierRecord,
  SupplierPaymentRecord,
} from '../data/outletOperationsData';
import { PurchasePayablesView } from '../components/PurchasePayablesView';
import { ManageStockView } from '../components/ManageStockView';
import { StoreProductionView } from '../components/StoreProductionView';
import { SalesReceivablesView } from '../components/SalesReceivablesView';
import { StoreReportsView } from '../components/StoreReportsView';
import { StoreMastersView } from '../components/StoreMastersView';
import { InventoryPage } from './InventoryPage';
import { MenuDiscountsPage } from './OutletMenuAndReportsPages';
import { OutletUserManagementPage } from './OutletManagementPages';
import {
  OutletCustomerManagementPage,
  OutletInventoryOpsPage,
  OutletPurchaseSuppliersPage,
  OutletTableManagementPage,
} from './OutletExtendedModules';

interface JevanStoreModulePageProps {
  route: Exclude<JevanStoreRoute, 'store-dashboard'>;
  onBackToStoreDashboard: () => void;
  onActionToast: (msg: string) => void;
  purchaseOrders?: PurchaseOrderRecord[];
  onPurchaseOrdersChange?: React.Dispatch<
    React.SetStateAction<PurchaseOrderRecord[]>
  >;
  suppliers?: OutletSupplierRecord[];
  onSuppliersChange?: React.Dispatch<
    React.SetStateAction<OutletSupplierRecord[]>
  >;
  grns?: OutletGrnRecord[];
  onGrnsChange?: React.Dispatch<React.SetStateAction<OutletGrnRecord[]>>;
  payments?: SupplierPaymentRecord[];
  onPaymentsChange?: React.Dispatch<
    React.SetStateAction<SupplierPaymentRecord[]>
  >;
  authRole?: AuthRole;
  onChangeAuthRole?: (role: AuthRole) => void;
}

export const JevanStoreModulePage: React.FC<JevanStoreModulePageProps> = ({
  route,
  onBackToStoreDashboard,
  onActionToast,
  purchaseOrders,
  onPurchaseOrdersChange,
  suppliers,
  onSuppliersChange,
  grns,
  onGrnsChange,
  payments,
  onPaymentsChange,
  authRole = 'owner',
  onChangeAuthRole,
}) => {
  const storeOutletInfo: OutletInfo = {
    ...OUTLETS[0],
    name: 'Jevan Store',
    outletCode: '87029',
  };

  // Inventory Management (Individual Outlet modules in Jevan Store)
  if (route === 'store-inv-overview') {
    return (
      <InventoryPage
        activeTab="inventory-stock-summary"
        onSelectTab={() => undefined}
        selectedOutlet="indore"
        onActionToast={onActionToast}
        hideOutletSelector
      />
    );
  }

  if (
    route === 'store-inv-setup' ||
    route === 'store-inv-units' ||
    route === 'store-inv-stock-in' ||
    route === 'store-inv-stock-out' ||
    route === 'store-inv-low-stock' ||
    route === 'store-inv-adjustment' ||
    route === 'store-inv-wastage' ||
    route === 'store-inv-transfer'
  ) {
    return (
      <OutletInventoryOpsPage
        outletId="indore"
        outletName="Jevan Store"
        onActionToast={onActionToast}
        initialTab={
          route === 'store-inv-setup'
            ? 'setup'
            : route === 'store-inv-units'
            ? 'units'
            : route === 'store-inv-stock-in'
            ? 'stock-in'
            : route === 'store-inv-stock-out'
            ? 'stock-out'
            : route === 'store-inv-low-stock'
            ? 'low-stock'
            : route === 'store-inv-adjustment'
            ? 'adjustment'
            : route === 'store-inv-wastage'
            ? 'wastage'
            : 'transfer'
        }
      />
    );
  }

  // Menu Management
  if (
    route === 'store-menu-add' ||
    route === 'store-menu-images' ||
    route === 'store-menu-template'
  ) {
    return (
      <MenuDiscountsPage
        outletId="indore"
        outletName="Jevan Store"
        onActionToast={onActionToast}
        initialTab={
          route === 'store-menu-images'
            ? 'images'
            : route === 'store-menu-template'
            ? 'template'
            : 'add'
        }
      />
    );
  }

  // Table Management
  if (
    route === 'store-table-floor-plan' ||
    route === 'store-table-status' ||
    route === 'store-table-reservations' ||
    route === 'store-table-qr-codes'
  ) {
    return (
      <OutletTableManagementPage
        outletId="indore"
        outletName="Jevan Store"
        onActionToast={onActionToast}
        initialTab={
          route === 'store-table-floor-plan'
            ? 'floor-plan'
            : route === 'store-table-status'
            ? 'status'
            : route === 'store-table-reservations'
            ? 'reservations'
            : 'qr-codes'
        }
      />
    );
  }

  // Purchase & Suppliers
  if (
    route === 'store-pur-suppliers' ||
    route === 'store-pur-orders' ||
    route === 'store-pur-grn' ||
    route === 'store-pur-history' ||
    route === 'store-pur-payments'
  ) {
    return (
      <OutletPurchaseSuppliersPage
        outletId="indore"
        outletName="Jevan Store"
        onActionToast={onActionToast}
        initialTab={
          route === 'store-pur-suppliers'
            ? 'suppliers'
            : route === 'store-pur-orders'
            ? 'orders'
            : route === 'store-pur-grn'
            ? 'grn'
            : route === 'store-pur-history'
            ? 'history'
            : 'payments'
        }
        purchaseOrders={purchaseOrders}
        onPurchaseOrdersChange={onPurchaseOrdersChange}
        suppliers={suppliers}
        onSuppliersChange={onSuppliersChange}
        grns={grns}
        onGrnsChange={onGrnsChange}
        payments={payments}
        onPaymentsChange={onPaymentsChange}
      />
    );
  }

  // Customer Management
  if (
    route === 'store-cust-list' ||
    route === 'store-cust-history' ||
    route === 'store-cust-feedback'
  ) {
    return (
      <OutletCustomerManagementPage
        outletId="indore"
        outletName="Jevan Store"
        onActionToast={onActionToast}
        initialTab={
          route === 'store-cust-history'
            ? 'history'
            : route === 'store-cust-feedback'
            ? 'feedback'
            : 'list'
        }
      />
    );
  }

  // Staff Management
  if (
    route === 'store-staff-employees' ||
    route === 'store-staff-attendance' ||
    route === 'store-staff-shifts' ||
    route === 'store-staff-roles'
  ) {
    return (
      <OutletUserManagementPage
        outletId="indore"
        outlet={storeOutletInfo}
        onActionToast={onActionToast}
        initialTab={
          route === 'store-staff-attendance'
            ? 'attendance'
            : route === 'store-staff-shifts'
            ? 'shifts'
            : route === 'store-staff-roles'
            ? 'roles'
            : 'employees'
        }
        authRole={authRole}
        onChangeAuthRole={onChangeAuthRole}
      />
    );
  }

  // Redesigned Purchase & Payables workspace
  if (
    route === 'store-purchase-bills' ||
    route === 'store-purchase-order' ||
    route === 'store-debit-notes' ||
    route === 'store-vendors' ||
    route === 'store-payment-made'
  ) {
    return (
      <PurchasePayablesView
        route={route}
        onActionToast={onActionToast}
      />
    );
  }

  // Redesigned Manage Stock workspace
  if (route === 'store-available-stock' || route === 'store-closing-stock') {
    return (
      <ManageStockView
        mode={route === 'store-available-stock' ? 'available' : 'closing'}
        onActionToast={onActionToast}
      />
    );
  }

  // Redesigned Sales & Receivables workspace
  if (
    route === 'store-sales-invoices' ||
    route === 'store-transfer-challan' ||
    route === 'store-wastage' ||
    route === 'store-credit-notes' ||
    route === 'store-customers' ||
    route === 'store-payment-received'
  ) {
    return <SalesReceivablesView route={route} onActionToast={onActionToast} />;
  }

  // Redesigned Production workspace
  if (
    route === 'store-production-master' ||
    route === 'store-production-execution' ||
    route === 'store-barcode-generation'
  ) {
    return <StoreProductionView route={route} onActionToast={onActionToast} />;
  }

  // Redesigned Reports workspace (Current Stock, Stock Summary, Orderwise Consumption, Other Reports)
  if (
    route === 'store-report-current-stock' ||
    route === 'store-report-stock-summary' ||
    route === 'store-report-orderwise-consumption' ||
    route === 'store-report-other'
  ) {
    return <StoreReportsView route={route} onActionToast={onActionToast} />;
  }

  // Redesigned Masters workspace (Raw Materials, Invoice Templates, Units)
  if (
    route === 'store-master-raw-materials' ||
    route === 'store-master-invoice-templates' ||
    route === 'store-master-units'
  ) {
    return <StoreMastersView route={route} onActionToast={onActionToast} />;
  }

  const titles: Record<
    Extract<JevanStoreRoute, 'store-settings'>,
    { title: string; subtitle: string }
  > = {
    'store-settings': {
      title: 'Settings (RestId - 87029)',
      subtitle: 'Jevan Store central inventory preferences, closing alerts & tax config',
    },
  };

  const meta = titles[route];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToStoreDashboard}
            className="jevan-btn-glass inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#1F1210] cursor-pointer"
            title="Back to Store Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-[#1F1210]">
              {meta.title}
            </h1>
            <p className="text-xs text-[#5A4B46]">{meta.subtitle}</p>
          </div>
        </div>
      </div>

      {/* Store Settings */}
      <div className="jevan-card p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="jevan-glass-subtle rounded-xl p-4">
          <div className="flex items-center gap-2 text-[#681D1C]">
            <Settings className="h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Store ID
            </span>
          </div>
          <p className="mt-1.5 font-display text-lg font-bold text-[#1F1210]">
            Jevan Store (#87029)
          </p>
        </div>
        <div className="jevan-glass-subtle rounded-xl p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#5A4B46]">
            Sync Status
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 font-display text-lg font-bold text-[#15965B]">
            <CheckCircle2 className="h-4 w-4" /> Active &amp; Synced
          </p>
        </div>
        <div className="jevan-glass-subtle rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#5A4B46]">
              Manager View
            </p>
            <p className="mt-1 text-xs text-[#5A4B46]">Return to Closing Tracker</p>
          </div>
          <button
            type="button"
            onClick={onBackToStoreDashboard}
            className="jevan-btn-primary rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};
