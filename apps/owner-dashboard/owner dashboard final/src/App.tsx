import { useEffect, useState, type MouseEvent, type SyntheticEvent } from 'react';
import { CheckCircle2, Eye, Lock, ShieldAlert } from 'lucide-react';
import { DashboardLayout } from './layouts/DashboardLayout';
import { NavRoute } from './components/Sidebar';
import { VerificationModal } from './components/VerificationModal';
import { Dashboard } from './pages/Dashboard';
import { DeviceMappingPage } from './pages/DeviceMappingPage';
import { LiveOrdersPage } from './pages/LiveOrdersPage';
import { InventoryPage } from './pages/InventoryPage';
import { ReportsPage } from './pages/ReportsPage';
import { OnlineOrdersPage } from './pages/OnlineOrdersPage';
import { MenuStoreActionsPage } from './pages/MenuStoreActionsPage';
import { SecondaryModuleView } from './pages/OperationsViews';
import { VerificationPage } from './pages/VerificationPage';
import { ManagerPermissionsPage } from './pages/ManagerPermissionsPage';
import { PosPermissionsPage } from './pages/PosPermissionsPage';
import { LoginPage } from './pages/LoginPage';
import { AuthSession, LoginPortal } from './data/authConfig';
import {
  ApprovalRecord,
  INITIAL_VERIFICATION_APPROVALS,
} from './data/verificationData';
import {
  AllOutletPermissionsState,
  ALL_OUTLET_PERMISSION_ROUTES,
  buildDefaultOutletPermissions,
  loadSavedManagerPermissions,
  MANAGER_PERMISSIONS_STORAGE_KEY,
  ManagerAccessLevel,
  OutletPermissionMatrix,
  PermissionOutletScope,
} from './data/managerPermissions';
import {
  AllPosPermissionsState,
  buildDefaultPosPermissions,
  loadSavedPosPermissions,
  POS_PERMISSIONS_STORAGE_KEY,
  PosOperationId,
} from './data/posPermissions';
import {
  AUTH_ROLE_META,
  AuthRole,
  DuePaymentRecord,
  INITIAL_DUE_PAYMENTS,
  INITIAL_KOT_TICKETS,
  INITIAL_NEW_KOT_TICKETS,
  INITIAL_OUTLET_EXPENSES,
  INITIAL_OUTLET_GRNS,
  INITIAL_OUTLET_ORDERS,
  INITIAL_OUTLET_SUPPLIERS,
  INITIAL_PART_PAYMENTS,
  INITIAL_SUPPLIER_PAYMENTS,
  OutletGrnRecord,
  OutletNavRoute,
  OutletSupplierRecord,
  PartPaymentRecord,
  SpecificOutletId,
  SupplierPaymentRecord,
} from './data/outletOperationsData';
import { canAccessOutletRoute } from './components/sidebar/outletSidebarConfig';
import {
  AllOrdersPage,
  OutletDashboardOverview,
  OutletRefundsPage,
} from './pages/OutletDailyOpsPages';
import {
  DuePaymentPage,
  PartPaymentPage,
  PaymentModeLedgerPage,
  SettleDueSubmitPayload,
} from './components/payments/OutletPaymentsModule';
import { KdsSystemView } from './components/outlet-kds/KdsSystemView';
import { KotOrderHistoryView } from './components/outlet-kds/KotOrderHistoryView';
import { MenuDiscountsPage } from './pages/OutletMenuAndReportsPages';
import { StockSummaryReportPage } from './pages/StockSummaryReportPage';
import { DailySalesReportPage } from './components/reports/DailySalesReportPage';
import {
  ExpenseReportPage,
  PurchaseReportPage,
} from './components/reports/PurchaseAndExpenseReports';
import {
  GstReportsPage,
  ProfitAndLossReportPage,
} from './components/reports/GstAndProfitLossReports';
import { DayClosingReportPage } from './components/reports/DayClosingReportPage';
import {
  DiscountCouponRulesPage,
  TaxationGstSetupPage,
} from './components/sales-analytics/TaxAndDiscountPages';
import {
  OutletAccountingPage,
  OutletConfigurationPage,
  OutletUserManagementPage,
} from './pages/OutletManagementPages';
import {
  OutletAnalyticsAndPaymentsPage,
  OutletCustomerManagementPage,
  OutletInventoryOpsPage,
  OutletNotificationsPage,
  OutletPurchaseSuppliersPage,
  OutletTableManagementPage,
} from './pages/OutletExtendedModules';
import {
  ChartFilterKey,
  DateRangeKey,
  DeviceRecord,
  INITIAL_DEVICES,
  INITIAL_INVENTORY_ITEMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PURCHASE_ORDERS,
  LIVE_ORDERS,
  NotificationItem,
  OUTLETS,
  OutletId,
  OutletInfo,
  PurchaseOrderRecord,
  PurchaseOrderStatus,
  VerificationStatus,
} from './data/dashboardData';

const SIDEBAR_PREF_KEY = 'jevan.sidebar.collapsed';
const ROLE_PREF_KEY = 'jevan.auth.role';
const SESSION_PREF_KEY = 'jevan.auth.session';

function loadSavedSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_PREF_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (
      parsed &&
      (parsed.role === 'owner' || parsed.role === 'store-manager') &&
      (parsed.loggedInPortal === 'outlets' ||
        parsed.loggedInPortal === 'jevan-store')
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function App() {
  const [authSession, setAuthSession] = useState<AuthSession | null>(() =>
    loadSavedSession()
  );
  const [loginPortal, setLoginPortal] = useState<LoginPortal>(() => {
    try {
      if (window.location.hash === '#jevan-store') return 'jevan-store';
    } catch {
      // Ignore hash errors
    }
    return 'outlets';
  });
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [activeOutletRoute, setActiveOutletRoute] =
    useState<OutletNavRoute>('outlet-dashboard');
  const [managerPermissions, setManagerPermissions] =
    useState<AllOutletPermissionsState>(() => loadSavedManagerPermissions());
  const [posPermissions, setPosPermissions] =
    useState<AllPosPermissionsState>(() => loadSavedPosPermissions());
  const [authRole, setAuthRole] = useState<AuthRole>(() => {
    try {
      const saved = window.localStorage.getItem(ROLE_PREF_KEY) as AuthRole | null;
      return saved && saved in AUTH_ROLE_META ? saved : 'owner';
    } catch {
      return 'owner';
    }
  });
  const [assignedOutletId] = useState<SpecificOutletId>('indore');
  const [selectedOutlet, setSelectedOutlet] = useState<OutletId>(() => {
    const savedSession = loadSavedSession();
    if (
      savedSession?.role === 'store-manager' ||
      savedSession?.loggedInPortal === 'jevan-store'
    ) {
      return 'jevan-store';
    }
    try {
      const savedRole = window.localStorage.getItem(ROLE_PREF_KEY) as AuthRole | null;
      return savedRole && savedRole !== 'owner' ? 'indore' : 'all';
    } catch {
      return 'all';
    }
  });
  const [previousOutletBeforeStore, setPreviousOutletBeforeStore] =
    useState<OutletId>('all');
  const [dateRange, setDateRange] = useState<DateRangeKey>('today');
  const [customStartDate, setCustomStartDate] = useState('2026-11-25');
  const [customEndDate, setCustomEndDate] = useState('2026-12-01');
  const [chartFilter, setChartFilter] = useState<ChartFilterKey>('today');

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_PREF_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_PREF_KEY, String(sidebarCollapsed));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ROLE_PREF_KEY, authRole);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [authRole]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        MANAGER_PERMISSIONS_STORAGE_KEY,
        JSON.stringify(managerPermissions)
      );
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [managerPermissions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        POS_PERMISSIONS_STORAGE_KEY,
        JSON.stringify(posPermissions)
      );
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [posPermissions]);

  useEffect(() => {
    const handlePermissionsSync = (e: StorageEvent) => {
      if (e.key === MANAGER_PERMISSIONS_STORAGE_KEY) {
        setManagerPermissions(loadSavedManagerPermissions());
      }
      if (e.key === POS_PERMISSIONS_STORAGE_KEY) {
        setPosPermissions(loadSavedPosPermissions());
      }
    };
    window.addEventListener('storage', handlePermissionsSync);
    return () => window.removeEventListener('storage', handlePermissionsSync);
  }, []);

  const [outlets, setOutlets] = useState<OutletInfo[]>(OUTLETS);
  const [devices, setDevices] = useState<DeviceRecord[]>(INITIAL_DEVICES);
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderRecord[]>(
    INITIAL_PURCHASE_ORDERS
  );
  const [outletSuppliers, setOutletSuppliers] = useState<
    OutletSupplierRecord[]
  >(INITIAL_OUTLET_SUPPLIERS);
  const [outletGrns, setOutletGrns] =
    useState<OutletGrnRecord[]>(INITIAL_OUTLET_GRNS);
  const [supplierPayments, setSupplierPayments] = useState<
    SupplierPaymentRecord[]
  >(INITIAL_SUPPLIER_PAYMENTS);
  const [duePayments, setDuePayments] =
    useState<DuePaymentRecord[]>(INITIAL_DUE_PAYMENTS);
  const [partPayments, setPartPayments] =
    useState<PartPaymentRecord[]>(INITIAL_PART_PAYMENTS);
  const [verificationApprovals, setVerificationApprovals] = useState<
    ApprovalRecord[]
  >(INITIAL_VERIFICATION_APPROVALS);
  const [stockReportOutletId, setStockReportOutletId] = useState<
    SpecificOutletId | 'all'
  >('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleSettlePayment = (payload: SettleDueSubmitPayload) => {
    const nowLabel = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const prefix =
      payload.mode === 'Cash'
        ? 'CASH'
        : payload.mode === 'Online/UPI'
        ? 'UTR'
        : 'RRN';
    const refNo = `${prefix}${Date.now().toString().slice(-8)}`;

    const targetDue = duePayments.find(
      (d) => d.id === payload.recordId || d.billNo === payload.billNo
    );

    setDuePayments((prev) =>
      prev.map((d) => {
        if (d.id !== payload.recordId && d.billNo !== payload.billNo) return d;
        const newPaid = Number((d.paidAmount + payload.amount).toFixed(2));
        const newDue = Number(Math.max(0, d.totalBill - newPaid).toFixed(2));
        return {
          ...d,
          paidAmount: newPaid,
          dueAmount: newDue,
          status: newDue <= 0 ? 'Settled' : 'Partially Paid',
        };
      })
    );

    setPartPayments((prev) => {
      const existing = prev.find(
        (p) => p.id === payload.recordId || p.billNo === payload.billNo
      );
      if (existing) {
        return prev.map((p) => {
          if (p.id !== existing.id) return p;
          const nextPartNo = p.parts.length + 1;
          const newPaid = Number((p.paidAmount + payload.amount).toFixed(2));
          const newDue = Number(Math.max(0, p.totalBill - newPaid).toFixed(2));
          return {
            ...p,
            paidAmount: newPaid,
            dueAmount: newDue,
            status: newDue <= 0 ? 'Split Settled' : 'Partially Settled',
            parts: [
              ...p.parts,
              {
                id: `pt-${Date.now()}`,
                partNo: nextPartNo,
                amount: payload.amount,
                mode: payload.mode,
                paidAt: nowLabel,
                referenceNo: refNo,
                remarks: payload.reference,
              },
            ],
          };
        });
      }

      if (!targetDue) return prev;
      const matchedOrder = INITIAL_OUTLET_ORDERS.find(
        (o) =>
          o.outletId === targetDue.outletId && o.billNo === targetDue.billNo
      );
      const matchedKots = [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS]
        .filter(
          (k) =>
            k.outletId === targetDue.outletId &&
            (k.orderNo === targetDue.billNo ||
              k.tableOrChannel === matchedOrder?.tableOrRef)
        )
        .map((k) => ({
          kotNo: k.kotNo,
          station: k.station,
          captain: k.captain,
          createdAt: k.createdAt,
          status: k.status,
          itemsSummary: k.items.map((i) => `${i.qty}x ${i.name}`).join(', '),
        }));

      const newPaid = Number((targetDue.paidAmount + payload.amount).toFixed(2));
      const newDue = Number(
        Math.max(0, targetDue.totalBill - newPaid).toFixed(2)
      );
      const subtotal =
        matchedOrder?.subtotal ??
        Number((targetDue.totalBill / 1.05).toFixed(2));
      const tax =
        matchedOrder?.tax ??
        Number((targetDue.totalBill - subtotal).toFixed(2));

      const created: PartPaymentRecord = {
        id: `pp-${Date.now()}`,
        billNo: targetDue.billNo,
        outletId: targetDue.outletId,
        customerName: targetDue.partyName,
        phone: targetDue.phone,
        location: targetDue.location ?? targetDue.outletId.toUpperCase(),
        orderChannel: targetDue.orderChannel ?? targetDue.type,
        billDate: targetDue.billDate,
        subtotal,
        discount: matchedOrder?.discount ?? 0,
        tax,
        totalBill: targetDue.totalBill,
        paidAmount: newPaid,
        dueAmount: newDue,
        status: newDue <= 0 ? 'Split Settled' : 'Partially Settled',
        dishes: [
          {
            name:
              targetDue.itemsSummary ??
              matchedOrder?.itemsSummary ??
              `${targetDue.type} Bill`,
            qty: matchedOrder?.itemsCount ?? 1,
            rate: subtotal,
            amount: subtotal,
          },
        ],
        kots:
          matchedKots.length > 0
            ? matchedKots
            : [
                {
                  kotNo: `KOT-${targetDue.billNo.replace(/\D/g, '').slice(-3) || '101'}`,
                  station: 'Main Kitchen',
                  captain: 'POS Sync',
                  createdAt: targetDue.billDate,
                  status: 'Served',
                  itemsSummary:
                    targetDue.itemsSummary ??
                    matchedOrder?.itemsSummary ??
                    'Order items synced',
                },
              ],
        parts: [
          {
            id: `pt-${Date.now()}`,
            partNo: 1,
            amount: payload.amount,
            mode: payload.mode,
            paidAt: nowLabel,
            referenceNo: refNo,
            remarks: payload.reference,
          },
        ],
      };
      return [created, ...prev];
    });

    showToast(
      `Settled ₹${payload.amount.toFixed(2)} via ${payload.mode} for Bill #${payload.billNo}.`
    );
  };

  const handleUpdateOutletStatus = (
    outletId: Exclude<OutletId, 'all'>,
    status: VerificationStatus
  ) => {
    const notes: Record<VerificationStatus, string> = {
      verified: 'Your outlet is verified and active.',
      pending: 'Compliance documents submitted and currently under review.',
      required: 'Verification required — please upload valid FSSAI & GST documents.',
      rejected: 'Verification rejected due to GSTIN mismatch. Please re-upload.',
    };

    setOutlets((prev) =>
      prev.map((o) =>
        o.id === outletId
          ? {
              ...o,
              verificationStatus: status,
              verificationNote: notes[status],
              verificationUpdatedAt: 'Updated just now',
            }
          : o
      )
    );
    showToast(`Updated ${outletId.toUpperCase()} verification status to ${status}.`);
  };

  const handleAddDevice = (device: Omit<DeviceRecord, 'id'>) => {
    const newDevice: DeviceRecord = {
      ...device,
      id: `dev-${Date.now()}`,
    };
    setDevices((prev) => [newDevice, ...prev]);
    showToast(`Added ${device.deviceName} (${device.deviceId}).`);
  };

  const handleUpdateDevice = (updated: DeviceRecord) => {
    setDevices((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    showToast(`Updated mapping for ${updated.deviceName}.`);
  };

  const handleRemoveDevice = (id: string) => {
    const removed = devices.find((d) => d.id === id);
    setDevices((prev) => prev.filter((d) => d.id !== id));
    if (removed) {
      showToast(`Removed device ${removed.deviceName}.`);
    }
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleMarkOneRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const handleApproveOrRejectRecord = (
    id: string,
    decision: 'Approved' | 'Rejected',
    note?: string
  ) => {
    const nowLabel = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const target = verificationApprovals.find((a) => a.id === id);
    setVerificationApprovals((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              status: decision,
              reviewedBy: 'Riya Sharma',
              reviewedAt: nowLabel,
              reviewNote:
                note ||
                (decision === 'Approved'
                  ? 'Approved by Owner via Verification hub.'
                  : 'Rejected by Owner via Verification hub.'),
            }
          : a
      )
    );
    if (target) {
      showToast(`${target.refCode} marked as ${decision}.`);
    }
  };

  const handleUpdatePoStatusFromVerification = (
    poId: string,
    status: PurchaseOrderStatus
  ) => {
    const target = purchaseOrders.find((p) => p.id === poId);
    setPurchaseOrders((prev) =>
      prev.map((p) => (p.id === poId ? { ...p, status } : p))
    );
    if (target) {
      showToast(`${target.poNumber} marked as ${status}.`);
    }
  };

  const findFirstPermittedOutletRoute = (
    matrix?: OutletPermissionMatrix
  ): OutletNavRoute => {
    if (!matrix) return 'outlet-dashboard';
    return (
      ALL_OUTLET_PERMISSION_ROUTES.find((r) => matrix[r] !== 'none') ??
      'outlet-dashboard'
    );
  };

  const handleUpdateRoutePermission = (
    outletId: PermissionOutletScope,
    route: OutletNavRoute,
    level: ManagerAccessLevel
  ) => {
    setManagerPermissions((prev) => ({
      ...prev,
      [outletId]: {
        ...prev[outletId],
        [route]: level,
      },
    }));
  };

  const handleBulkUpdateOutletPermissions = (
    outletId: PermissionOutletScope,
    routes: OutletNavRoute[],
    level: ManagerAccessLevel
  ) => {
    setManagerPermissions((prev) => {
      const nextOutletMatrix = { ...prev[outletId] };
      routes.forEach((route) => {
        nextOutletMatrix[route] = level;
      });
      return {
        ...prev,
        [outletId]: nextOutletMatrix,
      };
    });
  };

  const handleResetOutletPermissions = (outletId: PermissionOutletScope) => {
    setManagerPermissions((prev) => ({
      ...prev,
      [outletId]: buildDefaultOutletPermissions(),
    }));
    showToast('Reset manager permissions to default for selected outlet.');
  };

  const handleSaveManagerPermissions = () => {
    try {
      window.localStorage.setItem(
        MANAGER_PERMISSIONS_STORAGE_KEY,
        JSON.stringify(managerPermissions)
      );
    } catch {
      // Ignore storage errors
    }
    showToast('Manager permissions saved and applied live.');
  };

  const handleUpdatePosPermission = (
    outletId: PermissionOutletScope,
    operationId: PosOperationId,
    level: ManagerAccessLevel
  ) => {
    setPosPermissions((prev) => ({
      ...prev,
      [outletId]: {
        ...prev[outletId],
        [operationId]: level,
      },
    }));
  };

  const handleBulkUpdatePosPermissions = (
    outletId: PermissionOutletScope,
    operationIds: PosOperationId[],
    level: ManagerAccessLevel
  ) => {
    setPosPermissions((prev) => {
      const nextOutletMatrix = { ...prev[outletId] };
      operationIds.forEach((id) => {
        nextOutletMatrix[id] = level;
      });
      return {
        ...prev,
        [outletId]: nextOutletMatrix,
      };
    });
  };

  const handleResetPosPermissions = (outletId: PermissionOutletScope) => {
    setPosPermissions((prev) => ({
      ...prev,
      [outletId]: buildDefaultPosPermissions(),
    }));
    showToast('Reset POS permissions to default for selected outlet.');
  };

  const handleSavePosPermissions = (outletLabel: string) => {
    try {
      window.localStorage.setItem(
        POS_PERMISSIONS_STORAGE_KEY,
        JSON.stringify(posPermissions)
      );
    } catch {
      // Ignore storage errors
    }
    showToast(`POS permissions saved for ${outletLabel}.`);
  };

  const isStoreManagerSession = authSession?.role === 'store-manager';

  const handleLoginSuccess = (session: AuthSession) => {
    setAuthSession(session);
    try {
      window.localStorage.setItem(SESSION_PREF_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage errors
    }
    setAuthRole('owner');
    if (
      session.role === 'store-manager' ||
      session.loggedInPortal === 'jevan-store'
    ) {
      setSelectedOutlet('jevan-store');
      const targetRoute = findFirstPermittedOutletRoute(
        managerPermissions['jevan-store']
      );
      setActiveOutletRoute(targetRoute);
    } else {
      setSelectedOutlet('all');
      setActiveRoute('dashboard');
    }
    showToast(
      `Signed in as ${session.displayName} (${
        session.role === 'store-manager' ? 'Jevan Store Manager' : 'Owner'
      }).`
    );
  };

  const handleLogout = () => {
    const nextPortal: LoginPortal =
      selectedOutlet === 'jevan-store' || isStoreManagerSession
        ? 'jevan-store'
        : 'outlets';
    try {
      const rt = window.localStorage.getItem('jevan_owner_refresh') || '';
      if (rt) {
        fetch(`${(import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '')}/api/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: rt }),
        }).catch(() => {});
      }
      window.localStorage.removeItem('jevan_owner_token');
      window.localStorage.removeItem('jevan_owner_refresh');
      window.localStorage.removeItem(SESSION_PREF_KEY);
    } catch {
      // Ignore storage errors
    }
    setLoginPortal(nextPortal);
    setAuthSession(null);
    showToast('Signed out. Please sign in to continue.');
  };

  const handleSelectOutlet = (outletId: OutletId) => {
    if (isStoreManagerSession && outletId !== 'jevan-store') {
      showToast('Jevan Store Manager can only access Jevan Store.');
      return;
    }

    if (authRole !== 'owner' && outletId !== assignedOutletId) {
      showToast('Your role is scoped to your assigned outlet.');
      return;
    }

    if (outletId === 'jevan-store') {
      if (selectedOutlet !== 'jevan-store') {
        setPreviousOutletBeforeStore(selectedOutlet);
      }
      setSelectedOutlet('jevan-store');
      const targetRoute = findFirstPermittedOutletRoute(
        managerPermissions['jevan-store']
      );
      setActiveOutletRoute(targetRoute);
      return;
    }

    setSelectedOutlet(outletId);
    if (outletId !== 'all') {
      const targetRoute =
        authRole === 'outlet-manager'
          ? findFirstPermittedOutletRoute(
              managerPermissions[outletId as SpecificOutletId]
            )
          : 'outlet-dashboard';
      setActiveOutletRoute(targetRoute);
    }
  };

  const handleNavigateOutlet = (route: OutletNavRoute) => {
    const activeMatrix: OutletPermissionMatrix | undefined =
      selectedOutlet === 'jevan-store'
        ? managerPermissions['jevan-store']
        : authRole === 'outlet-manager' && selectedOutlet !== 'all'
        ? managerPermissions[selectedOutlet as SpecificOutletId]
        : undefined;

    if (activeMatrix && activeMatrix[route] === 'none') {
      showToast(
        'Access denied: Manager permission for this module is turned OFF.'
      );
      return;
    }

    if (!canAccessOutletRoute(authRole, route)) {
      showToast(
        `${AUTH_ROLE_META[authRole].label} role does not have permission for this module.`
      );
      setActiveOutletRoute(findFirstPermittedOutletRoute(activeMatrix));
      return;
    }
    setActiveOutletRoute(route);
  };

  const handleChangeAuthRole = (nextRole: AuthRole) => {
    setAuthRole(nextRole);
    if (nextRole !== 'owner') {
      const nextOutlet =
        selectedOutlet === 'all' || selectedOutlet === 'jevan-store'
          ? assignedOutletId
          : selectedOutlet;
      if (selectedOutlet === 'all' || selectedOutlet === 'jevan-store') {
        setSelectedOutlet(assignedOutletId);
      }
      const nextMatrix =
        nextRole === 'outlet-manager'
          ? managerPermissions[nextOutlet as SpecificOutletId]
          : undefined;
      if (
        !canAccessOutletRoute(nextRole, activeOutletRoute) ||
        (nextMatrix && nextMatrix[activeOutletRoute] === 'none')
      ) {
        setActiveOutletRoute(findFirstPermittedOutletRoute(nextMatrix));
      }
    }
    showToast(`Switched session role to ${AUTH_ROLE_META[nextRole].label}.`);
  };

  const handleBackToAllOutlets = () => {
    if (isStoreManagerSession || authRole !== 'owner') return;
    setSelectedOutlet('all');
    setActiveRoute('dashboard');
  };

  const handleBackToBilling = () => {
    if (isStoreManagerSession) {
      showToast('Jevan Store Manager can only access Jevan Store.');
      return;
    }
    const target =
      previousOutletBeforeStore !== 'jevan-store'
        ? previousOutletBeforeStore
        : 'all';
    setSelectedOutlet(target);
    if (target === 'all') {
      setActiveRoute('dashboard');
    } else {
      setActiveOutletRoute('outlet-dashboard');
    }
  };

  const isStoreMode = selectedOutlet === 'jevan-store';
  const isOutletMode = selectedOutlet !== 'all' && selectedOutlet !== 'jevan-store';
  const activeOutletInfo = isOutletMode
    ? outlets.find((o) => o.id === selectedOutlet) ?? outlets[0]
    : null;
  const effectiveOutletId: SpecificOutletId = isStoreMode
    ? 'indore'
    : ((isOutletMode ? selectedOutlet : 'indore') as SpecificOutletId);
  const effectiveOutletSelected: OutletId = isStoreMode ? 'indore' : selectedOutlet;
  const storeBaseOutlet = outlets[0] ?? OUTLETS[0];
  const effectiveOutletInfo: OutletInfo | null = isStoreMode
    ? {
        ...storeBaseOutlet,
        name: 'Jevan Store',
        outletCode: '87029',
        city: 'Central Store • Indore',
      }
    : activeOutletInfo;

  const activePermissionMatrix: OutletPermissionMatrix | undefined = isStoreMode
    ? managerPermissions['jevan-store']
    : isOutletMode && authRole === 'outlet-manager'
    ? managerPermissions[effectiveOutletId]
    : undefined;
  const activePermissionLevel: ManagerAccessLevel = activePermissionMatrix
    ? activePermissionMatrix[activeOutletRoute] ?? 'none'
    : 'write';
  const isReadOnlyMode =
    (isStoreMode || isOutletMode) && activePermissionLevel === 'read';
  const isNoAccessMode =
    (isStoreMode || isOutletMode) && activePermissionLevel === 'none';

  const handleReadOnlySubmitCapture = (e: SyntheticEvent) => {
    if (!isReadOnlyMode) return;
    e.preventDefault();
    e.stopPropagation();
    showToast('Read Only access: editing is disabled by Owner permissions.');
  };

  const handleReadOnlyClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    if (!isReadOnlyMode) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const inputEl = target.closest(
      'input[type="checkbox"], input[type="radio"], input[type="file"]'
    );
    if (inputEl && inputEl.getAttribute('data-allow-readonly') !== 'true') {
      e.preventDefault();
      e.stopPropagation();
      showToast('Read Only access: editing is disabled by Owner permissions.');
      return;
    }

    const btn = target.closest('button, [role="button"]') as HTMLElement | null;
    if (!btn) return;
    if (
      btn.getAttribute('role') === 'tab' ||
      btn.getAttribute('data-allow-readonly') === 'true'
    ) {
      return;
    }

    const labelText = [
      btn.textContent ?? '',
      btn.getAttribute('aria-label') ?? '',
      btn.getAttribute('title') ?? '',
    ]
      .join(' ')
      .trim()
      .toLowerCase();

    const writePattern =
      /\b(add|create|new|edit|update|save|delete|remove|approve|reject|settle|record|submit|upload|generate|apply|assign|confirm|finalize|reopen|mark|seat|toggle|pay|void|refund|adjust|transfer|wastage|close day|stock in|stock out|check-in|check-out|reset)\b/;

    if (writePattern.test(labelText)) {
      e.preventDefault();
      e.stopPropagation();
      showToast('Read Only access: editing is disabled by Owner permissions.');
    }
  };

  const isManagerDashboardView =
    isStoreMode || isStoreManagerSession || authRole === 'outlet-manager';
  const isSingleOutletScope = isStoreMode || isOutletMode;
  const scopedNotifications = isManagerDashboardView
    ? notifications
        .filter(
          (n) =>
            (n.outletId === effectiveOutletId || n.outletId === 'all') &&
            n.category !== 'payment'
        )
        .map((n) => ({
          ...n,
          description: n.description
            .replace(/\s*worth\s*₹[\d,]+(?:\.\d+)?/gi, '')
            .replace(/\s*\(?₹[\d,]+(?:\.\d+)?\)?/gi, '')
            .trim(),
        }))
    : notifications;
  const scopedLiveOrderCount = isSingleOutletScope
    ? LIVE_ORDERS.filter((o) => o.outletId === effectiveOutletId).length
    : LIVE_ORDERS.length;
  const scopedKdsActiveCount = isSingleOutletScope
    ? [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS].filter(
        (k) =>
          k.outletId === effectiveOutletId &&
          (k.status === 'New' || k.status === 'Preparing')
      ).length
    : 0;
  const scopedLowStockCount = isSingleOutletScope
    ? INITIAL_INVENTORY_ITEMS.filter(
        (i) => i.outletId === effectiveOutletId && i.closingStock <= i.parLevel
      ).length
    : 0;
  const scopedPendingExpenseCount = isSingleOutletScope
    ? INITIAL_OUTLET_EXPENSES.filter(
        (e) => e.outletId === effectiveOutletId && e.status === 'Pending'
      ).length
    : 0;
  const unreadNotificationCount = scopedNotifications.filter(
    (n) => !n.read
  ).length;
  const pendingVerificationCount =
    verificationApprovals.filter((a) => a.status === 'Pending').length +
    purchaseOrders.filter((po) => po.status === 'Pending Approval').length;

  useEffect(() => {
    if (isOutletMode && !canAccessOutletRoute(authRole, activeOutletRoute)) {
      setActiveOutletRoute('outlet-dashboard');
    }
  }, [isOutletMode, authRole, activeOutletRoute]);

  useEffect(() => {
    if (
      (isStoreMode || isOutletMode) &&
      activePermissionMatrix &&
      activePermissionMatrix[activeOutletRoute] === 'none'
    ) {
      const nextAllowed = ALL_OUTLET_PERMISSION_ROUTES.find(
        (r) => activePermissionMatrix[r] !== 'none'
      );
      if (nextAllowed && nextAllowed !== activeOutletRoute) {
        setActiveOutletRoute(nextAllowed);
      }
    }
  }, [isStoreMode, isOutletMode, activePermissionMatrix, activeOutletRoute]);

  const isMenuRoute =
    activeRoute === 'menu' ||
    activeRoute === 'menu-add' ||
    activeRoute === 'menu-images' ||
    activeRoute === 'menu-template';

  const isInventoryRoute = activeRoute === 'inventory-stock-summary';

  const isInventoryOpsRoute =
    activeRoute === 'inventory-setup' ||
    activeRoute === 'inventory-units' ||
    activeRoute === 'inventory-stock-in' ||
    activeRoute === 'inventory-stock-out' ||
    activeRoute === 'inventory-low-stock' ||
    activeRoute === 'inventory-adjustment' ||
    activeRoute === 'inventory-wastage' ||
    activeRoute === 'inventory-transfer';

  useEffect(() => {
    if (isStoreManagerSession && selectedOutlet !== 'jevan-store') {
      setSelectedOutlet('jevan-store');
      setActiveOutletRoute(
        findFirstPermittedOutletRoute(managerPermissions['jevan-store'])
      );
    }
  }, [isStoreManagerSession, selectedOutlet, managerPermissions]);

  const toastBanner = toastMessage ? (
    <div
      role="status"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-[#E6F6EE]/96 backdrop-blur-md border border-[#15965B]/35 px-4 py-3 text-xs sm:text-sm font-semibold text-[#0F4C33] shadow-[0_12px_30px_rgba(21,150,91,0.16)]"
    >
      <CheckCircle2 className="h-4.5 w-4.5 text-[#15965B] shrink-0" />
      <span>{toastMessage}</span>
    </div>
  ) : null;

  if (!authSession) {
    return (
      <>
        <LoginPage
          initialPortal={loginPortal}
          onLoginSuccess={handleLoginSuccess}
        />
        {toastBanner}
      </>
    );
  }

  return (
    <DashboardLayout
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      selectedOutlet={selectedOutlet}
      onSelectOutlet={handleSelectOutlet}
      activeOutletRoute={activeOutletRoute}
      onNavigateOutlet={handleNavigateOutlet}
      onBackToAllOutlets={handleBackToAllOutlets}
      authRole={authRole}
      onChangeAuthRole={handleChangeAuthRole}
      activeStoreRoute="store-dashboard"
      onNavigateStore={() => setActiveOutletRoute('outlet-dashboard')}
      onBackToBilling={handleBackToBilling}
      sidebarCollapsed={sidebarCollapsed}
      onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
      mobileMenuOpen={mobileMenuOpen}
      onSetMobileMenuOpen={setMobileMenuOpen}
      notifications={scopedNotifications}
      onMarkAllRead={handleMarkAllRead}
      onMarkOneRead={handleMarkOneRead}
      onLogout={handleLogout}
      liveOrderCount={scopedLiveOrderCount}
      kdsActiveCount={scopedKdsActiveCount}
      lowStockCount={scopedLowStockCount}
      pendingExpenseCount={scopedPendingExpenseCount}
      unreadNotificationCount={unreadNotificationCount}
      pendingVerificationCount={pendingVerificationCount}
      isStoreManager={isStoreManagerSession}
      storePermissions={managerPermissions['jevan-store']}
      outletPermissions={
        isOutletMode
          ? managerPermissions[effectiveOutletId]
          : undefined
      }
      sessionUserName={authSession.displayName}
      sessionInitials={authSession.initials}
    >
      {(isStoreMode || isOutletMode) && effectiveOutletInfo ? (
        <div
          key={selectedOutlet}
          onSubmitCapture={handleReadOnlySubmitCapture}
          onClickCapture={handleReadOnlyClickCapture}
        >
          {isNoAccessMode ? (
            <section className="jevan-card p-8 sm:p-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#681D1C]/10 text-[#681D1C] border border-[#681D1C]/20">
                <ShieldAlert className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-semibold text-[#2A1817]">
                No Access Permitted
              </h2>
              <p className="mt-2 max-w-md mx-auto text-sm text-[#7D6664]">
                Every module for {effectiveOutletInfo.name} is currently set to{' '}
                <span className="font-semibold text-[#681D1C]">No Access</span>{' '}
                in Manager Permissions. Contact the Owner to enable Read Only or
                Write access.
              </p>
            </section>
          ) : (
            <>
              {isReadOnlyMode && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-amber-950 shadow-sm">
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-800 border border-amber-400/40">
                      <Eye className="h-4 w-4" />
                    </span>
                    <div>
                      <span className="font-semibold">Read Only Access</span>
                      <span className="text-amber-800">
                        {' '}
                        — Manager can view reports and records in{' '}
                        {effectiveOutletInfo.name}, while adding, editing,
                        approving, or deleting is disabled by Owner permissions.
                      </span>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 border border-amber-300/70">
                    <Lock className="h-3.5 w-3.5" /> View Only
                  </span>
                </div>
              )}

              {/* 1. Dashboard */}
              {activeOutletRoute === 'outlet-dashboard' && (
                <OutletDashboardOverview
                  outlet={effectiveOutletInfo}
                  outlets={outlets}
                  dateRange={dateRange}
                  onDateRangeChange={setDateRange}
                  customStartDate={customStartDate}
                  customEndDate={customEndDate}
                  onCustomStartChange={setCustomStartDate}
                  onCustomEndChange={setCustomEndDate}
                  chartFilter={chartFilter}
                  onChartFilterChange={setChartFilter}
                  onOpenVerificationModal={() => setVerificationModalOpen(true)}
                  onNavigateOutlet={handleNavigateOutlet}
                  onExportSuccess={(filename) => showToast(`Exported ${filename}`)}
                  notifications={scopedNotifications}
                  onMarkAllRead={handleMarkAllRead}
                  onMarkOneRead={handleMarkOneRead}
                  onActionToast={showToast}
                  isManagerMode={isManagerDashboardView}
                  isStoreMode={isStoreMode}
                  purchaseOrders={purchaseOrders}
                />
              )}

              {/* 2. POS & Orders */}
              {activeOutletRoute === 'outlet-pos-live-orders' && (
                <LiveOrdersPage
                  selectedOutlet={effectiveOutletSelected}
                  onRefreshToast={() =>
                    showToast(
                      `Refreshed live orders for ${effectiveOutletInfo.name}.`
                    )
                  }
                />
              )}

              {(activeOutletRoute === 'outlet-pos-order-history' ||
                activeOutletRoute === 'outlet-pos-cancelled-orders') && (
                <AllOrdersPage
                  outletId={effectiveOutletId}
                  outletName={effectiveOutletInfo.name}
                  onActionToast={showToast}
                  initialStatusFilter={
                    activeOutletRoute === 'outlet-pos-cancelled-orders'
                      ? 'Cancelled'
                      : 'All'
                  }
                  heading={
                    activeOutletRoute === 'outlet-pos-cancelled-orders'
                      ? 'Cancelled Orders'
                      : 'Order History'
                  }
                  onBack={() => handleNavigateOutlet('outlet-dashboard')}
                />
              )}

              {activeOutletRoute === 'outlet-pos-refunds' && (
                <OutletRefundsPage
                  outletId={effectiveOutletId}
                  outletName={effectiveOutletInfo.name}
                  onActionToast={showToast}
                  onBack={() => handleNavigateOutlet('outlet-dashboard')}
                />
              )}

              {/* 3. Kitchen Display (KDS) */}
              {activeOutletRoute === 'outlet-kds-system' && (
                <KdsSystemView
                  outletId={effectiveOutletId}
                  outletName={effectiveOutletInfo.name}
                  onActionToast={showToast}
                />
              )}
              {activeOutletRoute === 'outlet-kds-history' && (
                <KotOrderHistoryView
                  outletId={effectiveOutletId}
                  outlet={effectiveOutletInfo}
                  onActionToast={showToast}
                />
              )}

              {/* 4. Table Management */}
              {(activeOutletRoute === 'outlet-table-floor-plan' ||
                activeOutletRoute === 'outlet-table-status' ||
                activeOutletRoute === 'outlet-table-reservations' ||
                activeOutletRoute === 'outlet-table-qr-codes') && (
                <OutletTableManagementPage
                  outletId={effectiveOutletId}
                  outletName={effectiveOutletInfo.name}
                  onActionToast={showToast}
                  initialTab={
                    activeOutletRoute === 'outlet-table-floor-plan'
                      ? 'floor-plan'
                      : activeOutletRoute === 'outlet-table-status'
                      ? 'status'
                      : activeOutletRoute === 'outlet-table-reservations'
                      ? 'reservations'
                      : 'qr-codes'
                  }
                />
              )}

              {/* 5. Menu Management */}
              {(activeOutletRoute === 'outlet-menu-add' ||
                activeOutletRoute === 'outlet-menu-images' ||
                activeOutletRoute === 'outlet-menu-template') && (
                <MenuDiscountsPage
                  outletId={effectiveOutletId}
                  outletName={effectiveOutletInfo.name}
                  onActionToast={showToast}
                  initialTab={
                    activeOutletRoute === 'outlet-menu-images'
                      ? 'images'
                      : activeOutletRoute === 'outlet-menu-template'
                      ? 'template'
                      : 'add'
                  }
                />
              )}

              {/* 6. Inventory Management */}
              {activeOutletRoute === 'outlet-inv-overview' && (
                <InventoryPage
                  activeTab="inventory-stock-summary"
                  onSelectTab={() => undefined}
                  selectedOutlet={effectiveOutletSelected}
                  onActionToast={showToast}
                  hideOutletSelector
                />
              )}

              {(activeOutletRoute === 'outlet-inv-setup' ||
                activeOutletRoute === 'outlet-inv-units' ||
                activeOutletRoute === 'outlet-inv-stock-in' ||
                activeOutletRoute === 'outlet-inv-stock-out' ||
                activeOutletRoute === 'outlet-inv-low-stock' ||
                activeOutletRoute === 'outlet-inv-adjustment' ||
                activeOutletRoute === 'outlet-inv-wastage' ||
                activeOutletRoute === 'outlet-inv-transfer') && (
                <OutletInventoryOpsPage
                  outletId={effectiveOutletId}
                  outletName={effectiveOutletInfo.name}
                  onActionToast={showToast}
                  initialTab={
                    activeOutletRoute === 'outlet-inv-setup'
                      ? 'setup'
                      : activeOutletRoute === 'outlet-inv-units'
                      ? 'units'
                      : activeOutletRoute === 'outlet-inv-stock-in'
                      ? 'stock-in'
                      : activeOutletRoute === 'outlet-inv-stock-out'
                      ? 'stock-out'
                      : activeOutletRoute === 'outlet-inv-low-stock'
                      ? 'low-stock'
                      : activeOutletRoute === 'outlet-inv-adjustment'
                      ? 'adjustment'
                      : activeOutletRoute === 'outlet-inv-wastage'
                      ? 'wastage'
                      : 'transfer'
                  }
                />
              )}

              {/* 7. Purchase & Suppliers */}
              {(activeOutletRoute === 'outlet-pur-suppliers' ||
                activeOutletRoute === 'outlet-pur-orders' ||
                activeOutletRoute === 'outlet-pur-grn' ||
                activeOutletRoute === 'outlet-pur-history' ||
                activeOutletRoute === 'outlet-pur-payments') && (
                <OutletPurchaseSuppliersPage
                  outletId={effectiveOutletId}
                  outletName={effectiveOutletInfo.name}
                  onActionToast={showToast}
                  initialTab={
                    activeOutletRoute === 'outlet-pur-suppliers'
                      ? 'suppliers'
                      : activeOutletRoute === 'outlet-pur-orders'
                      ? 'orders'
                      : activeOutletRoute === 'outlet-pur-grn'
                      ? 'grn'
                      : activeOutletRoute === 'outlet-pur-history'
                      ? 'history'
                      : 'payments'
                  }
                  purchaseOrders={purchaseOrders}
                  onPurchaseOrdersChange={setPurchaseOrders}
                  suppliers={outletSuppliers}
                  onSuppliersChange={setOutletSuppliers}
                  grns={outletGrns}
                  onGrnsChange={setOutletGrns}
                  payments={supplierPayments}
                  onPaymentsChange={setSupplierPayments}
                />
              )}

              {/* 8. Expenses Management */}
              {(activeOutletRoute === 'outlet-exp-add' ||
                activeOutletRoute === 'outlet-exp-categories' ||
                activeOutletRoute === 'outlet-exp-history' ||
                activeOutletRoute === 'outlet-exp-approvals') && (
                <OutletAccountingPage
                  outletId={effectiveOutletId}
                  outlet={effectiveOutletInfo}
                  onActionToast={showToast}
                  initialTab={
                    activeOutletRoute === 'outlet-exp-add'
                      ? 'add'
                      : activeOutletRoute === 'outlet-exp-categories'
                      ? 'categories'
                      : activeOutletRoute === 'outlet-exp-approvals'
                      ? 'approvals'
                      : 'history'
                  }
                />
              )}

              {/* 9. Staff Management */}
              {(activeOutletRoute === 'outlet-staff-employees' ||
                activeOutletRoute === 'outlet-staff-attendance' ||
                activeOutletRoute === 'outlet-staff-shifts' ||
                activeOutletRoute === 'outlet-staff-roles') && (
                <OutletUserManagementPage
                  outletId={effectiveOutletId}
                  outlet={effectiveOutletInfo}
                  onActionToast={showToast}
                  initialTab={
                    activeOutletRoute === 'outlet-staff-attendance'
                      ? 'attendance'
                      : activeOutletRoute === 'outlet-staff-shifts'
                      ? 'shifts'
                      : activeOutletRoute === 'outlet-staff-roles'
                      ? 'roles'
                      : 'employees'
                  }
                  authRole={authRole}
                  onChangeAuthRole={handleChangeAuthRole}
                />
              )}

              {/* 10. Customer Management */}
              {(activeOutletRoute === 'outlet-cust-list' ||
                activeOutletRoute === 'outlet-cust-history' ||
                activeOutletRoute === 'outlet-cust-feedback') && (
                <OutletCustomerManagementPage
                  outletId={effectiveOutletId}
                  outletName={effectiveOutletInfo.name}
                  onActionToast={showToast}
                  initialTab={
                    activeOutletRoute === 'outlet-cust-history'
                      ? 'history'
                      : activeOutletRoute === 'outlet-cust-feedback'
                      ? 'feedback'
                      : 'list'
                  }
                />
              )}

              {/* 11. Sales & Analytics */}
              {activeOutletRoute === 'outlet-sales-overview' && (
                <ReportsPage
                  selectedOutlet={effectiveOutletSelected}
                  onActionToast={showToast}
                  mode="sales-overview"
                  onNavigateOutlet={handleNavigateOutlet}
                />
              )}
              {activeOutletRoute === 'outlet-sales-item-wise' && (
                <ReportsPage
                  selectedOutlet={effectiveOutletSelected}
                  onActionToast={showToast}
                  mode="item-wise"
                  authRole={authRole}
                  assignedOutletId={assignedOutletId}
                />
              )}
              {activeOutletRoute === 'outlet-sales-tax' && (
                <TaxationGstSetupPage
                  outletId={effectiveOutletId}
                  outletGstin={effectiveOutletInfo.gstin}
                  onActionToast={showToast}
                  onBack={() => handleNavigateOutlet('outlet-sales-overview')}
                />
              )}
              {activeOutletRoute === 'outlet-sales-discount' && (
                <DiscountCouponRulesPage
                  outletId={effectiveOutletId}
                  onActionToast={showToast}
                  onBack={() => handleNavigateOutlet('outlet-sales-overview')}
                />
              )}
              {activeOutletRoute === 'outlet-sales-category-wise' && (
                <ReportsPage
                  selectedOutlet={effectiveOutletSelected}
                  onActionToast={showToast}
                />
              )}

              {(activeOutletRoute === 'outlet-sales-peak-hours' ||
                activeOutletRoute === 'outlet-sales-order-source') && (
                <OutletAnalyticsAndPaymentsPage
                  outletId={effectiveOutletId}
                  outletName={effectiveOutletInfo.name}
                  onActionToast={showToast}
                  mode={
                    activeOutletRoute === 'outlet-sales-peak-hours'
                      ? 'peak-hours'
                      : 'order-source'
                  }
                />
              )}

              {/* 12. Cash & Payments */}
              {(activeOutletRoute === 'outlet-pay-cash' ||
                activeOutletRoute === 'outlet-pay-upi' ||
                activeOutletRoute === 'outlet-pay-card') && (
                <PaymentModeLedgerPage
                  outletId={effectiveOutletId}
                  outletName={effectiveOutletInfo.name}
                  mode={
                    activeOutletRoute === 'outlet-pay-cash'
                      ? 'cash'
                      : activeOutletRoute === 'outlet-pay-upi'
                      ? 'upi'
                      : 'card'
                  }
                  partPayments={partPayments}
                />
              )}

              {activeOutletRoute === 'outlet-pay-online-settlements' && (
                <DuePaymentPage
                  outletId={effectiveOutletId}
                  outletName={effectiveOutletInfo.name}
                  dueRecords={duePayments}
                  partPayments={partPayments}
                  onSettleDue={handleSettlePayment}
                />
              )}

              {activeOutletRoute === 'outlet-pay-part-payment' && (
                <PartPaymentPage
                  outletId={effectiveOutletId}
                  outletName={effectiveOutletInfo.name}
                  partPayments={partPayments}
                  onAddPartInstallment={handleSettlePayment}
                />
              )}

              {/* 13. Reports & GST (All 7 Interconnected Reports) */}
              {activeOutletRoute === 'outlet-rep-daily-sales' && (
                <DailySalesReportPage
                  selectedOutlet={effectiveOutletSelected}
                  authRole={authRole}
                  assignedOutletId={assignedOutletId}
                  onActionToast={showToast}
                  onNavigateOutlet={handleNavigateOutlet}
                />
              )}

              {activeOutletRoute === 'outlet-rep-stock-summary' && (
                <StockSummaryReportPage
                  outlet={effectiveOutletInfo}
                  authRole={authRole}
                  onSelectOutlet={(id) => setSelectedOutlet(id)}
                  onActionToast={showToast}
                  onNavigateOutlet={handleNavigateOutlet}
                />
              )}

              {activeOutletRoute === 'outlet-rep-purchase' && (
                <PurchaseReportPage
                  selectedOutlet={effectiveOutletSelected}
                  authRole={authRole}
                  assignedOutletId={assignedOutletId}
                  purchaseOrders={purchaseOrders}
                  grns={outletGrns}
                  suppliers={outletSuppliers}
                  supplierPayments={supplierPayments}
                  onActionToast={showToast}
                />
              )}

              {activeOutletRoute === 'outlet-rep-expense' && (
                <ExpenseReportPage
                  selectedOutlet={effectiveOutletSelected}
                  authRole={authRole}
                  assignedOutletId={assignedOutletId}
                  onActionToast={showToast}
                />
              )}

              {activeOutletRoute === 'outlet-rep-gst' && (
                <GstReportsPage
                  selectedOutlet={effectiveOutletSelected}
                  authRole={authRole}
                  assignedOutletId={assignedOutletId}
                  purchaseOrders={purchaseOrders}
                  grns={outletGrns}
                  suppliers={outletSuppliers}
                  onActionToast={showToast}
                />
              )}

              {activeOutletRoute === 'outlet-rep-profit-loss' && (
                <ProfitAndLossReportPage
                  selectedOutlet={effectiveOutletSelected}
                  authRole={authRole}
                  assignedOutletId={assignedOutletId}
                  onActionToast={showToast}
                />
              )}

              {activeOutletRoute === 'outlet-rep-day-closing' && (
                <DayClosingReportPage
                  selectedOutlet={effectiveOutletSelected}
                  authRole={authRole}
                  assignedOutletId={assignedOutletId}
                  duePayments={duePayments}
                  partPayments={partPayments}
                  onActionToast={showToast}
                />
              )}

              {/* 14. Notifications */}
              {activeOutletRoute === 'outlet-notifications' && (
                <OutletNotificationsPage
                  outletName={effectiveOutletInfo.name}
                  notifications={scopedNotifications}
                  onMarkAllRead={handleMarkAllRead}
                  onMarkOneRead={handleMarkOneRead}
                />
              )}

              {/* 15. Outlet Settings */}
              {(activeOutletRoute === 'outlet-set-profile' ||
                activeOutletRoute === 'outlet-set-hours' ||
                activeOutletRoute === 'outlet-set-tax' ||
                activeOutletRoute === 'outlet-set-payment') && (
                <OutletConfigurationPage
                  outletId={effectiveOutletId}
                  outlet={effectiveOutletInfo}
                  onActionToast={showToast}
                  initialTab={
                    activeOutletRoute === 'outlet-set-hours'
                      ? 'hours'
                      : activeOutletRoute === 'outlet-set-tax'
                      ? 'tax'
                      : activeOutletRoute === 'outlet-set-payment'
                      ? 'payment'
                      : 'profile'
                  }
                />
              )}
            </>
          )}
        </div>
      ) : (
        <>
          {activeRoute === 'dashboard' && (
        <Dashboard
          selectedOutlet={selectedOutlet}
          outlets={outlets}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          customStartDate={customStartDate}
          customEndDate={customEndDate}
          onCustomStartChange={setCustomStartDate}
          onCustomEndChange={setCustomEndDate}
          chartFilter={chartFilter}
          onChartFilterChange={setChartFilter}
          onOpenVerificationModal={() => setActiveRoute('verification')}
          onViewAllOrders={() => setActiveRoute('live-orders')}
          onExportSuccess={(filename) => showToast(`Exported ${filename}`)}
        />
      )}

      {activeRoute === 'device-mapping' && (
        <DeviceMappingPage
          devices={devices}
          selectedOutlet={selectedOutlet}
          onAddDevice={handleAddDevice}
          onUpdateDevice={handleUpdateDevice}
          onRemoveDevice={handleRemoveDevice}
          onBackToDashboard={() => setActiveRoute('dashboard')}
        />
      )}

      {activeRoute === 'permissions' && (
        <ManagerPermissionsPage
          permissionsState={managerPermissions}
          onUpdateRoutePermission={handleUpdateRoutePermission}
          onBulkUpdateOutletPermissions={handleBulkUpdateOutletPermissions}
          onResetOutletPermissions={handleResetOutletPermissions}
          onSavePermissions={handleSaveManagerPermissions}
          onBackToDashboard={() => setActiveRoute('dashboard')}
        />
      )}

      {activeRoute === 'pos-permissions' && (
        <PosPermissionsPage
          permissionsState={posPermissions}
          onUpdateOperationPermission={handleUpdatePosPermission}
          onBulkUpdatePosPermissions={handleBulkUpdatePosPermissions}
          onResetOutletPosPermissions={handleResetPosPermissions}
          onSavePermissions={handleSavePosPermissions}
          onBackToDashboard={() => setActiveRoute('dashboard')}
        />
      )}

      {activeRoute === 'live-orders' && (
        <LiveOrdersPage
          selectedOutlet={selectedOutlet}
          onRefreshToast={() => showToast('Refreshed live orders & running tables.')}
        />
      )}

      {activeRoute === 'online-orders' && (
        <OnlineOrdersPage selectedOutlet={selectedOutlet} />
      )}

      {activeRoute === 'menu-store-actions' && (
        <MenuStoreActionsPage
          selectedOutlet={selectedOutlet}
          onBackToDashboard={() => setActiveRoute('dashboard')}
          onActionToast={showToast}
        />
      )}

      {isMenuRoute && (
        <MenuDiscountsPage
          outletId="indore"
          outletName="All Outlets"
          onActionToast={showToast}
          allowOutletFilter
          initialTab={
            activeRoute === 'menu-images'
              ? 'images'
              : activeRoute === 'menu-template'
              ? 'template'
              : 'add'
          }
          onTabChange={(tab) =>
            setActiveRoute(
              tab === 'images'
                ? 'menu-images'
                : tab === 'template'
                ? 'menu-template'
                : 'menu-add'
            )
          }
        />
      )}

      {activeRoute === 'verification' && (
        <VerificationPage
          selectedOutlet={selectedOutlet}
          approvals={verificationApprovals}
          purchaseOrders={purchaseOrders}
          onApproveOrRejectRecord={handleApproveOrRejectRecord}
          onUpdatePoStatus={handleUpdatePoStatusFromVerification}
          onActionToast={showToast}
        />
      )}

      {isInventoryRoute && (
        <InventoryPage
          activeTab="inventory-stock-summary"
          onSelectTab={() => undefined}
          selectedOutlet={selectedOutlet}
          onActionToast={showToast}
          purchaseOrders={purchaseOrders}
          onPurchaseOrdersChange={setPurchaseOrders}
        />
      )}

      {isInventoryOpsRoute && (
        <OutletInventoryOpsPage
          outletId="indore"
          outletName="All Outlets"
          allowOutletFilter
          onActionToast={showToast}
          initialTab={
            activeRoute === 'inventory-setup'
              ? 'setup'
              : activeRoute === 'inventory-units'
              ? 'units'
              : activeRoute === 'inventory-stock-in'
              ? 'stock-in'
              : activeRoute === 'inventory-stock-out'
              ? 'stock-out'
              : activeRoute === 'inventory-low-stock'
              ? 'low-stock'
              : activeRoute === 'inventory-adjustment'
              ? 'adjustment'
              : activeRoute === 'inventory-wastage'
              ? 'wastage'
              : 'transfer'
          }
        />
      )}

      {(activeRoute === 'reports' || activeRoute === 'reports-daily-sales') && (
        <DailySalesReportPage
          selectedOutlet={selectedOutlet}
          authRole={authRole}
          assignedOutletId={assignedOutletId}
          onActionToast={showToast}
        />
      )}

      {activeRoute === 'reports-stock-summary' && (
        <StockSummaryReportPage
          outlet={
            stockReportOutletId === 'all'
              ? {
                  ...outlets[0],
                  id: 'all',
                  name: 'All Outlets',
                  outletCode: 'ALL',
                }
              : outlets.find((o) => o.id === stockReportOutletId) ?? outlets[0]
          }
          authRole={authRole}
          allowAllOutlets
          onSelectOutlet={setStockReportOutletId}
          onActionToast={showToast}
          onNavigateOutlet={handleNavigateOutlet}
        />
      )}

      {activeRoute === 'reports-purchase' && (
        <PurchaseReportPage
          selectedOutlet={selectedOutlet}
          authRole={authRole}
          assignedOutletId={assignedOutletId}
          purchaseOrders={purchaseOrders}
          grns={outletGrns}
          suppliers={outletSuppliers}
          supplierPayments={supplierPayments}
          onActionToast={showToast}
        />
      )}

      {activeRoute === 'reports-expense' && (
        <ExpenseReportPage
          selectedOutlet={selectedOutlet}
          authRole={authRole}
          assignedOutletId={assignedOutletId}
          onActionToast={showToast}
        />
      )}

      {activeRoute === 'reports-gst' && (
        <GstReportsPage
          selectedOutlet={selectedOutlet}
          authRole={authRole}
          assignedOutletId={assignedOutletId}
          purchaseOrders={purchaseOrders}
          grns={outletGrns}
          suppliers={outletSuppliers}
          onActionToast={showToast}
        />
      )}

      {activeRoute === 'reports-profit-loss' && (
        <ProfitAndLossReportPage
          selectedOutlet={selectedOutlet}
          authRole={authRole}
          assignedOutletId={assignedOutletId}
          onActionToast={showToast}
        />
      )}

      {activeRoute === 'reports-day-closing' && (
        <DayClosingReportPage
          selectedOutlet={selectedOutlet}
          authRole={authRole}
          assignedOutletId={assignedOutletId}
          duePayments={duePayments}
          partPayments={partPayments}
          onActionToast={showToast}
        />
      )}

          {(activeRoute === 'profile' || activeRoute === 'account-settings') && (
            <SecondaryModuleView
              route={activeRoute}
              selectedOutlet={selectedOutlet}
              onNavigate={setActiveRoute}
            />
          )}
        </>
      )}

      <VerificationModal
        isOpen={verificationModalOpen}
        onClose={() => setVerificationModalOpen(false)}
        selectedOutlet={selectedOutlet}
        outlets={outlets}
        onUpdateOutletStatus={handleUpdateOutletStatus}
      />

      {toastBanner}
    </DashboardLayout>
  );
}

export default App;
