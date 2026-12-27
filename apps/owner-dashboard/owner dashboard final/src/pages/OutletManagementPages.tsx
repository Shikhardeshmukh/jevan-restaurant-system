import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Plus,
  Save,
  Sliders,
  Store,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { OutletInfo } from '../data/dashboardData';
import {
  AuthRole,
  INITIAL_AUDIT_TRAIL,
  INITIAL_OUTLET_CONFIGS,
  INITIAL_OUTLET_EXPENSES,
  INITIAL_OUTLET_STAFF,
  INITIAL_STAFF_ATTENDANCE,
  INITIAL_USER_LOGS,
  JEVAN_ECOSYSTEM_PRODUCTS,
  OutletConfigSettings,
  OutletExpenseRecord,
  OutletStaffUser,
  SpecificOutletId,
} from '../data/outletOperationsData';
import {
  CustomRoleDefinition,
  DEFAULT_OUTLET_SHIFTS,
  INITIAL_CUSTOM_ROLES,
  OutletShiftDefinition,
  PermissionAccessLevel,
  RolesAndPermissionsView,
  ShiftManagementView,
} from '../components/outlet-staff/StaffShiftsAndRolesViews';
import { formatINR } from '../utils/format';

interface OutletScopedProps {
  outletId: SpecificOutletId;
  outlet: OutletInfo;
  onActionToast: (msg: string) => void;
}

export type SettingsTab = 'profile' | 'hours' | 'tax' | 'payment';

export const OutletConfigurationPage: React.FC<
  OutletScopedProps & { initialTab?: SettingsTab }
> = ({ outletId, outlet, onActionToast, initialTab = 'profile' }) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [configs, setConfigs] = useState<Record<SpecificOutletId, OutletConfigSettings>>(
    INITIAL_OUTLET_CONFIGS
  );
  const current = configs[outletId];

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const updateField = <K extends keyof OutletConfigSettings>(
    field: K,
    value: OutletConfigSettings[K]
  ) => {
    setConfigs((prev) => ({
      ...prev,
      [outletId]: { ...prev[outletId], [field]: value },
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <Sliders className="h-5 w-5 text-[#681D1C]" />
            Outlet Settings — {outlet.name}
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Outlet profile, operating hours, GST tax rules &amp; payment settings
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="jevan-glass-subtle flex flex-wrap rounded-xl p-1 gap-1">
            {(
              [
                ['profile', 'Outlet Profile'],
                ['hours', 'Operating Hours'],
                ['tax', 'Tax Settings'],
                ['payment', 'Payment Settings'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setActiveTab(k)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  activeTab === k
                    ? 'jevan-btn-primary'
                    : 'text-[#5A4B46] hover:text-[#1F1210]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              onActionToast(`Saved ${activeTab} settings for ${outlet.name}.`)
            }
            className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Save className="h-4 w-4" />
            Save Changes
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Outlet Identity Card */}
        <div
          className={`jevan-card p-5 space-y-3 ${
            activeTab === 'profile' || activeTab === 'hours'
              ? 'ring-2 ring-[#681D1C]/20'
              : ''
          }`}
        >
          <h2 className="font-display text-sm font-bold text-[#1F1210]">
            {activeTab === 'hours'
              ? 'Operating Hours & Shift Float'
              : 'Outlet Profile & Statutory Info'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="jevan-glass-subtle rounded-xl p-3">
              <p className="text-[#7F6F69]">Outlet Code</p>
              <p className="mt-0.5 font-bold text-[#1F1210]">#{outlet.outletCode}</p>
            </div>
            <div className="jevan-glass-subtle rounded-xl p-3">
              <p className="text-[#7F6F69]">Outlet Manager</p>
              <p className="mt-0.5 font-bold text-[#1F1210]">{outlet.manager}</p>
            </div>
            <div className="jevan-glass-subtle rounded-xl p-3">
              <p className="text-[#7F6F69]">GSTIN</p>
              <p className="mt-0.5 font-bold text-[#1F1210]">{outlet.gstin}</p>
            </div>
            <div className="jevan-glass-subtle rounded-xl p-3">
              <p className="text-[#7F6F69]">FSSAI License</p>
              <p className="mt-0.5 font-bold text-[#1F1210]">{outlet.fssai}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
            <div>
              <label className="block font-semibold text-[#5A4B46] mb-1">
                Operating Hours
              </label>
              <input
                type="text"
                value={current.openingHours}
                onChange={(e) => updateField('openingHours', e.target.value)}
                className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#5A4B46] mb-1">
                Opening Cash Float (₹)
              </label>
              <input
                type="number"
                value={current.openingCashFloat}
                onChange={(e) => updateField('openingCashFloat', Number(e.target.value))}
                className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
              />
            </div>
          </div>
        </div>

        {/* Billing & POS Controls */}
        <div
          className={`jevan-card p-5 space-y-3 ${
            activeTab === 'tax' || activeTab === 'payment'
              ? 'ring-2 ring-[#681D1C]/20'
              : ''
          }`}
        >
          <h2 className="font-display text-sm font-bold text-[#1F1210]">
            {activeTab === 'tax'
              ? 'Tax & Service Charge Settings'
              : activeTab === 'payment'
              ? 'Payment & Aggregator Settings'
              : 'POS & KOT Automation'}
          </h2>
          <div className="space-y-2.5 text-xs">
            {(
              [
                ['autoAcceptOnline', 'Auto-accept Zomato & Swiggy orders'],
                ['autoPrintKot', 'Auto-print KOT upon order punch'],
                ['roundOffBills', 'Round off final bill amount to nearest ₹1'],
                ['requireCaptainPin', 'Require Captain PIN for void/discount'],
                ['enableServiceCharge', 'Enable Dine-In Service Charge'],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-xl border border-[#681D1C]/10 bg-[#FBF7F1] px-3.5 py-2.5"
              >
                <span className="font-semibold text-[#1F1210]">{label}</span>
                <button
                  type="button"
                  onClick={() => updateField(key, !current[key])}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer ${
                    current[key]
                      ? 'bg-[#15965B] text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {current[key] ? 'ON' : 'OFF'}
                </button>
              </div>
            ))}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Packaging Charge (₹)
                </label>
                <input
                  type="number"
                  value={current.packagingChargeFlat}
                  onChange={(e) =>
                    updateField('packagingChargeFlat', Number(e.target.value))
                  }
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Service Charge (%)
                </label>
                <input
                  type="number"
                  disabled={!current.enableServiceCharge}
                  value={current.serviceChargePct}
                  onChange={(e) =>
                    updateField('serviceChargePct', Number(e.target.value))
                  }
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold disabled:opacity-50"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export type ExpenseTab = 'add' | 'categories' | 'history' | 'approvals';

export const OutletAccountingPage: React.FC<
  OutletScopedProps & { initialTab?: ExpenseTab }
> = ({ outletId, outlet, onActionToast, initialTab = 'history' }) => {
  const [activeTab, setActiveTab] = useState<ExpenseTab>(initialTab);
  const [expenses, setExpenses] = useState<OutletExpenseRecord[]>(
    INITIAL_OUTLET_EXPENSES
  );
  const [modalOpen, setModalOpen] = useState(initialTab === 'add');
  const [desc, setDesc] = useState('');
  const [paidTo, setPaidTo] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] =
    useState<OutletExpenseRecord['category']>('Fresh Produce');

  React.useEffect(() => {
    setActiveTab(initialTab);
    if (initialTab === 'add') {
      setModalOpen(true);
    }
  }, [initialTab]);

  const outletExpenses = useMemo(() => {
    const scoped = expenses.filter((e) => e.outletId === outletId);
    if (activeTab === 'approvals') {
      return scoped.filter((e) => e.status === 'Pending');
    }
    return scoped;
  }, [expenses, outletId, activeTab]);

  const categorySummary = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const e of expenses.filter((x) => x.outletId === outletId)) {
      const prev = map.get(e.category) ?? { count: 0, total: 0 };
      map.set(e.category, { count: prev.count + 1, total: prev.total + e.amount });
    }
    return Array.from(map.entries()).map(([cat, s]) => ({ category: cat, ...s }));
  }, [expenses, outletId]);

  const approveExpense = (id: string) => {
    const rec = expenses.find((e) => e.id === id);
    setExpenses((prev) =>
      prev.map((e) => (e.id === id ? { ...e, status: 'Approved' } : e))
    );
    if (rec) {
      onActionToast(`Approved expense ${rec.voucherNo} (${formatINR(rec.amount)}).`);
    }
  };

  const totalSpent = outletExpenses.reduce((s, e) => s + e.amount, 0);

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim() || !amount) return;
    const item: OutletExpenseRecord = {
      id: `exp-${Date.now()}`,
      outletId,
      date: '12 Dec 2026',
      voucherNo: `VCH-${Math.floor(1100 + Math.random() * 900)}`,
      category,
      description: desc.trim(),
      paidTo: paidTo.trim() || 'Local Vendor',
      mode: 'Cash Drawer',
      amount: Number(amount) || 0,
      status: 'Approved',
    };
    setExpenses((prev) => [item, ...prev]);
    setModalOpen(false);
    setDesc('');
    setPaidTo('');
    setAmount('');
    onActionToast(`Recorded expense ${item.voucherNo} (${formatINR(item.amount)}).`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <Calculator className="h-5 w-5 text-[#681D1C]" />
            Expenses Management — {outlet.name}
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Petty cash vouchers, expense categories, approvals &amp; Tally-ready exports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="jevan-glass-subtle flex flex-wrap rounded-xl p-1 gap-1">
            {(
              [
                ['history', 'Expense History'],
                ['categories', 'Categories'],
                ['approvals', 'Pending Approvals'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setActiveTab(k)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  activeTab === k
                    ? 'jevan-btn-primary'
                    : 'text-[#5A4B46] hover:text-[#1F1210]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              onActionToast(`Exported Tally XML ledger for ${outlet.name}.`)
            }
            className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export Tally XML
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">Recorded Vouchers</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#1F1210]">
            {outletExpenses.length}
          </p>
        </div>
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">Total Outlet Expenses</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#681D1C] tabular-nums">
            {formatINR(totalSpent)}
          </p>
        </div>
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">GST Filing Entity</p>
          <p className="mt-1 font-display text-sm font-bold text-[#1F1210]">
            {outlet.gstin}
          </p>
        </div>
      </div>

      {activeTab === 'categories' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {categorySummary.map((cat) => (
            <div key={cat.category} className="jevan-card p-4 space-y-1.5">
              <p className="text-xs font-semibold text-[#681D1C]">{cat.category}</p>
              <p className="font-display text-xl font-extrabold text-[#1F1210] tabular-nums">
                {formatINR(cat.total)}
              </p>
              <p className="text-[11px] text-[#5A4B46]">
                {cat.count} voucher(s) recorded
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="jevan-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                  <th className="px-4 py-3">Voucher</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Description &amp; Payee</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#681D1C]/10">
                {outletExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#7F6F69]">
                      No pending expense approvals for {outlet.name}.
                    </td>
                  </tr>
                ) : (
                  outletExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-[#FBF7F1]/80">
                      <td className="px-4 py-3 font-bold text-[#681D1C]">{exp.voucherNo}</td>
                      <td className="px-4 py-3 text-[#5A4B46]">{exp.date}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 font-semibold text-[#681D1C]">
                          {exp.category}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1F1210]">{exp.description}</p>
                        <p className="text-[11px] text-[#7F6F69]">Paid to: {exp.paidTo}</p>
                      </td>
                      <td className="px-4 py-3 text-[#5A4B46]">{exp.mode}</td>
                      <td className="px-4 py-3">
                        {exp.status === 'Pending' ? (
                          <button
                            type="button"
                            onClick={() => approveExpense(exp.id)}
                            className="jevan-btn-primary rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            Approve
                          </button>
                        ) : (
                          <span className="rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#15965B]">
                            Approved
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#1F1210] tabular-nums">
                        {formatINR(exp.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleAddExpense}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#1F1210]">
                Record Outlet Expense
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="jevan-btn-glass rounded-lg p-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as OutletExpenseRecord['category'])
                  }
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 text-sm"
                >
                  <option value="Fresh Produce">Fresh Produce</option>
                  <option value="Utilities & Gas">Utilities &amp; Gas</option>
                  <option value="Packaging">Packaging</option>
                  <option value="Staff Welfare">Staff Welfare</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="e.g. Milk & paneer emergency purchase"
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">Paid To</label>
                  <input
                    type="text"
                    value={paidTo}
                    onChange={(e) => setPaidTo(e.target.value)}
                    placeholder="Vendor name"
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Save Voucher
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export type StaffTab = 'employees' | 'attendance' | 'shifts' | 'roles';

export const OutletUserManagementPage: React.FC<
  OutletScopedProps & {
    initialTab?: StaffTab;
    authRole?: AuthRole;
    onChangeAuthRole?: (role: AuthRole) => void;
  }
> = ({
  outletId,
  outlet,
  onActionToast,
  initialTab = 'employees',
  authRole = 'owner',
  onChangeAuthRole,
}) => {
  const [activeTab, setActiveTab] = useState<StaffTab>(initialTab);
  const [staff, setStaff] = useState<OutletStaffUser[]>(INITIAL_OUTLET_STAFF);
  const [shifts, setShifts] = useState<OutletShiftDefinition[]>(
    DEFAULT_OUTLET_SHIFTS
  );
  const [roles, setRoles] = useState<CustomRoleDefinition[]>(
    INITIAL_CUSTOM_ROLES
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<OutletStaffUser['role']>('Cashier');

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const outletStaff = useMemo(
    () => staff.filter((s) => s.outletId === outletId),
    [staff, outletId]
  );

  const outletAttendance = useMemo(
    () => INITIAL_STAFF_ATTENDANCE.filter((a) => a.outletId === outletId),
    [outletId]
  );

  const toggleStaff = (id: string) => {
    setStaff((prev) =>
      prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s))
    );
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const newStaff: OutletStaffUser = {
      id: `usr-${Date.now()}`,
      outletId,
      name: name.trim(),
      role,
      phone: phone.trim() || '+91 98260 00000',
      pinCode: String(Math.floor(1000 + Math.random() * 9000)),
      shift: shifts[2]?.label ?? shifts[0]?.label ?? 'Evening (4 PM - 12 AM)',
      lastActive: 'Just added',
      active: true,
    };
    setStaff((prev) => [newStaff, ...prev]);
    setModalOpen(false);
    setName('');
    setPhone('');
    onActionToast(`Added ${newStaff.name} (${newStaff.role}) to ${outlet.name}.`);
  };

  const handleCreateShift = (
    shiftInput: Omit<OutletShiftDefinition, 'id'>,
    assignedMemberIds: string[]
  ) => {
    const created: OutletShiftDefinition = {
      ...shiftInput,
      id: `shift-${Date.now()}`,
    };
    setShifts((prev) => [...prev, created]);
    if (assignedMemberIds.length > 0) {
      setStaff((prev) =>
        prev.map((member) =>
          assignedMemberIds.includes(member.id)
            ? { ...member, shift: created.label }
            : member
        )
      );
    }
    onActionToast(
      `Created shift "${created.label}"${
        assignedMemberIds.length > 0
          ? ` with ${assignedMemberIds.length} member(s)`
          : ''
      }.`
    );
  };

  const handleAssignMembersToShift = (
    shiftLabel: string,
    memberIds: string[]
  ) => {
    setStaff((prev) =>
      prev.map((member) =>
        memberIds.includes(member.id)
          ? { ...member, shift: shiftLabel }
          : member
      )
    );
    onActionToast(
      `Assigned ${memberIds.length} staff member(s) to shift "${shiftLabel}".`
    );
  };

  const handleCreateRole = (newRole: CustomRoleDefinition) => {
    setRoles((prev) => [...prev, newRole]);
  };

  const handleUpdateRolePermissions = (
    roleId: string,
    permissions: Record<string, PermissionAccessLevel>
  ) => {
    setRoles((prev) =>
      prev.map((r) => (r.id === roleId ? { ...r, permissions } : r))
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <Users className="h-5 w-5 text-[#681D1C]" />
            Staff Management — {outlet.name}
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Employees, daily attendance, shift scheduling &amp; role-based permissions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="jevan-glass-subtle flex flex-wrap rounded-xl p-1 gap-1">
            {(
              [
                ['employees', 'Employees'],
                ['attendance', 'Attendance'],
                ['shifts', 'Shifts'],
                ['roles', 'Roles & Permissions'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setActiveTab(k)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  activeTab === k
                    ? 'jevan-btn-primary'
                    : 'text-[#5A4B46] hover:text-[#1F1210]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          {activeTab === 'employees' && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Staff User
            </button>
          )}
        </div>
      </div>

      {activeTab === 'attendance' ? (
        <div className="jevan-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                  <th className="px-4 py-3">Staff Member</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Shift</th>
                  <th className="px-4 py-3">Check-In</th>
                  <th className="px-4 py-3">Check-Out</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#681D1C]/10">
                {outletAttendance.map((att) => (
                  <tr key={att.id} className="hover:bg-[#FBF7F1]/80">
                    <td className="px-4 py-3 font-semibold text-[#1F1210]">
                      {att.staffName}
                    </td>
                    <td className="px-4 py-3 text-[#5A4B46]">{att.role}</td>
                    <td className="px-4 py-3 text-[#5A4B46]">{att.shift}</td>
                    <td className="px-4 py-3 font-semibold text-[#1F1210]">{att.checkIn}</td>
                    <td className="px-4 py-3 text-[#5A4B46]">{att.checkOut}</td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          att.status === 'Present'
                            ? 'bg-[#E6F6EE] text-[#15965B]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {att.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'shifts' ? (
        <ShiftManagementView
          outletName={outlet.name}
          shifts={shifts}
          staff={outletStaff}
          onCreateShift={handleCreateShift}
          onAssignMembersToShift={handleAssignMembersToShift}
        />
      ) : activeTab === 'roles' ? (
        <RolesAndPermissionsView
          outletName={outlet.name}
          roles={roles}
          onCreateRole={handleCreateRole}
          onUpdateRolePermissions={handleUpdateRolePermissions}
          authRole={authRole}
          onChangeAuthRole={onChangeAuthRole}
          onActionToast={onActionToast}
        />
      ) : (
        <div className="jevan-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">POS PIN</th>
                <th className="px-4 py-3">Shift</th>
                <th className="px-4 py-3">Last Active</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {outletStaff.map((user) => (
                <tr key={user.id} className="hover:bg-[#FBF7F1]/80">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#1F1210]">{user.name}</p>
                    <p className="text-[11px] text-[#7F6F69]">{user.phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 font-semibold text-[#681D1C]">
                      {user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#1F1210]">
                    {user.pinCode}
                  </td>
                  <td className="px-4 py-3 text-[#5A4B46]">{user.shift}</td>
                  <td className="px-4 py-3 text-[#5A4B46]">{user.lastActive}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleStaff(user.id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                        user.active
                          ? 'bg-[#E6F6EE] text-[#15965B]'
                          : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {user.active ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleAddStaff}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#1F1210]">
                Add Staff to {outlet.name}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="jevan-btn-glass rounded-lg p-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as OutletStaffUser['role'])}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 text-sm"
                >
                  <option value="Cashier">Cashier</option>
                  <option value="Captain">Captain</option>
                  <option value="Kitchen Lead">Kitchen Lead</option>
                  <option value="Outlet Manager">Outlet Manager</option>
                  <option value="Delivery Coordinator">Delivery Coordinator</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">Mobile</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98260 ..."
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Create User
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const OutletUserLogsPage: React.FC<OutletScopedProps> = ({
  outletId,
  outlet,
}) => {
  const [categoryFilter, setCategoryFilter] = useState('All');

  const logs = useMemo(() => {
    return INITIAL_USER_LOGS.filter(
      (l) =>
        l.outletId === outletId &&
        (categoryFilter === 'All' || l.category === categoryFilter)
    );
  }, [outletId, categoryFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-[#681D1C]" />
            User Logs — {outlet.name}
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Terminal sign-ins, bill settlements, KOT dispatches &amp; discount actions
          </p>
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs font-semibold text-[#1F1210]"
        >
          <option value="All">All Activity</option>
          <option value="Billing">Billing</option>
          <option value="KOT">KOT</option>
          <option value="Discount">Discount</option>
          <option value="Auth">Shift Login</option>
        </select>
      </div>

      <div className="space-y-2.5">
        {logs.map((log) => (
          <div
            key={log.id}
            className="jevan-card p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-sm font-bold text-[#1F1210]">
                  {log.action}
                </span>
                <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[10.5px] font-semibold text-[#681D1C]">
                  {log.category}
                </span>
              </div>
              <p className="text-xs text-[#5A4B46]">{log.detail}</p>
            </div>
            <div className="text-right text-xs">
              <p className="font-semibold text-[#1F1210]">
                {log.userName} ({log.role})
              </p>
              <p className="text-[11px] text-[#7F6F69]">
                {log.terminal} • {log.timestamp}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ExploreProductsPage: React.FC<OutletScopedProps> = ({
  outletId,
  outlet,
  onActionToast,
}) => {
  const [products, setProducts] = useState(JEVAN_ECOSYSTEM_PRODUCTS);

  const toggleInstall = (prodId: string) => {
    const prod = products.find((p) => p.id === prodId);
    const isInstalled = prod?.installedOutlets.includes(outletId) ?? false;
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== prodId) return p;
        return {
          ...p,
          installedOutlets: isInstalled
            ? p.installedOutlets.filter((id) => id !== outletId)
            : [...p.installedOutlets, outletId],
        };
      })
    );
    if (prod) {
      onActionToast(
        `${isInstalled ? 'Paused' : 'Activated'} ${prod.name} for ${outlet.name}.`
      );
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
          <Store className="h-5 w-5 text-[#681D1C]" />
          Explore Products — {outlet.name}
        </h1>
        <p className="text-xs text-[#5A4B46]">
          Add-on POS modules, kitchen displays &amp; guest apps available for {outlet.name}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((prod) => {
          const active = prod.installedOutlets.includes(outletId);
          return (
            <div
              key={prod.id}
              className="jevan-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#F7EAE0] px-2.5 py-0.5 text-[10.5px] font-bold text-[#681D1C]">
                    {prod.category}
                  </span>
                  {active && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-[10.5px] font-bold text-[#15965B]">
                      <CheckCircle2 className="h-3 w-3" />
                      Active
                    </span>
                  )}
                </div>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  {prod.name}
                </h3>
                <p className="text-xs font-semibold text-[#681D1C]">{prod.tagline}</p>
                <p className="text-xs text-[#5A4B46] leading-relaxed">
                  {prod.description}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-[#681D1C]/10 pt-3">
                <span className="text-xs font-bold text-[#1F1210]">{prod.priceLabel}</span>
                <button
                  type="button"
                  onClick={() => toggleInstall(prod.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    active ? 'jevan-btn-glass' : 'jevan-btn-primary'
                  }`}
                >
                  {active ? 'Deactivate' : 'Enable Module'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AuditTrailPage: React.FC<OutletScopedProps> = ({
  outletId,
  outlet,
}) => {
  const [severityFilter, setSeverityFilter] = useState('All');

  const entries = useMemo(() => {
    return INITIAL_AUDIT_TRAIL.filter(
      (a) =>
        a.outletId === outletId &&
        (severityFilter === 'All' || a.severity === severityFilter)
    );
  }, [outletId, severityFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-[#681D1C]" />
            Audit Trail — {outlet.name}
            <span className="rounded-md bg-[#681D1C] px-2 py-0.5 text-[10px] font-bold text-white">
              New
            </span>
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Immutable before/after change log for pricing, bill voids, tax &amp; user access
          </p>
        </div>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs font-semibold text-[#1F1210]"
        >
          <option value="All">All Severities</option>
          <option value="Info">Info</option>
          <option value="Warning">Warning</option>
          <option value="Critical">Critical</option>
        </select>
      </div>

      <div className="jevan-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Module &amp; Action</th>
                <th className="px-4 py-3">Before</th>
                <th className="px-4 py-3">After</th>
                <th className="px-4 py-3">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#FBF7F1]/80">
                  <td className="px-4 py-3 text-[#5A4B46]">{entry.timestamp}</td>
                  <td className="px-4 py-3 font-semibold text-[#1F1210]">{entry.actor}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#681D1C]">{entry.module}</p>
                    <p className="text-[#5A4B46]">{entry.action}</p>
                  </td>
                  <td className="px-4 py-3 text-[#7F6F69]">{entry.beforeValue}</td>
                  <td className="px-4 py-3 font-semibold text-[#1F1210]">
                    {entry.afterValue}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                        entry.severity === 'Critical'
                          ? 'bg-[#FEE2E2] text-[#DC4545]'
                          : entry.severity === 'Warning'
                          ? 'bg-[#FEF3C7] text-[#B45309]'
                          : 'bg-[#F7EAE0] text-[#681D1C]'
                      }`}
                    >
                      {entry.severity}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
