import React, { useMemo, useState } from 'react';
import {
  Clock,
  Plus,
  Save,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AUTH_ROLE_META,
  AuthRole,
  OutletStaffUser,
} from '../../data/outletOperationsData';

/* -------------------------------------------------------------------------- */
/* 1. SHIFT MANAGEMENT VIEW (Create Shift + Add Member to Shift)              */
/* -------------------------------------------------------------------------- */

export interface OutletShiftDefinition {
  id: string;
  label: string;
  timing: string;
}

export const DEFAULT_OUTLET_SHIFTS: OutletShiftDefinition[] = [
  { id: 'shift-full', label: 'Full Day', timing: '10:00 AM - 11:00 PM' },
  {
    id: 'shift-morning',
    label: 'Morning (9 AM - 5 PM)',
    timing: '09:00 AM - 05:00 PM',
  },
  {
    id: 'shift-evening',
    label: 'Evening (4 PM - 12 AM)',
    timing: '04:00 PM - 12:00 AM',
  },
];

interface ShiftManagementViewProps {
  outletName: string;
  shifts: OutletShiftDefinition[];
  staff: OutletStaffUser[];
  onCreateShift: (
    shift: Omit<OutletShiftDefinition, 'id'>,
    assignedMemberIds: string[]
  ) => void;
  onAssignMembersToShift: (shiftLabel: string, memberIds: string[]) => void;
}

export const ShiftManagementView: React.FC<ShiftManagementViewProps> = ({
  outletName,
  shifts,
  staff,
  onCreateShift,
  onAssignMembersToShift,
}) => {
  const [createShiftOpen, setCreateShiftOpen] = useState(false);
  const [newShiftName, setNewShiftName] = useState('');
  const [newShiftTiming, setNewShiftTiming] = useState('12:00 PM - 08:00 PM');
  const [newShiftMemberIds, setNewShiftMemberIds] = useState<string[]>([]);

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [targetShiftLabel, setTargetShiftLabel] = useState(
    () => shifts[0]?.label ?? 'Full Day'
  );
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  const toggleNewShiftMember = (id: string) => {
    setNewShiftMemberIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAssignMember = (id: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const openAddMemberForShift = (shiftLabel?: string) => {
    const chosen = shiftLabel ?? shifts[0]?.label ?? 'Full Day';
    setTargetShiftLabel(chosen);
    setSelectedMemberIds([]);
    setAddMemberOpen(true);
  };

  const handleSubmitCreateShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShiftName.trim()) return;
    const label = newShiftTiming.trim()
      ? `${newShiftName.trim()} (${newShiftTiming.trim()})`
      : newShiftName.trim();
    onCreateShift(
      {
        label,
        timing: newShiftTiming.trim() || 'Custom Hours',
      },
      newShiftMemberIds
    );
    setNewShiftName('');
    setNewShiftMemberIds([]);
    setCreateShiftOpen(false);
  };

  const handleSubmitAddMembers = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMemberIds.length === 0) return;
    onAssignMembersToShift(targetShiftLabel, selectedMemberIds);
    setSelectedMemberIds([]);
    setAddMemberOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar for Shifts */}
      <div className="jevan-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm sm:text-base font-bold text-[#1F1210] flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#681D1C]" />
            Shift Scheduling — {outletName} ({shifts.length} Shifts)
          </h2>
          <p className="text-[11px] text-[#5A4B46]">
            Create kitchen &amp; dining floor shifts and assign team members to
            their active shifts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openAddMemberForShift()}
            className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#681D1C] cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add Member to Shift
          </button>
          <button
            type="button"
            onClick={() => setCreateShiftOpen(true)}
            className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Shift
          </button>
        </div>
      </div>

      {/* Shift Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {shifts.map((shift) => {
          const members = staff.filter((s) => s.shift === shift.label);
          return (
            <div
              key={shift.id}
              className="jevan-card p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#1F1210]">
                      {shift.label}
                    </h3>
                    <p className="text-[11px] text-[#7F6F69]">{shift.timing}</p>
                  </div>
                  <span className="shrink-0 rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[11px] font-bold text-[#681D1C]">
                    {members.length} staff
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  {members.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[#681D1C]/15 bg-[#FAF6F0]/70 p-3 text-center text-[#7F6F69]">
                      No staff scheduled in this shift.
                    </p>
                  ) : (
                    members.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-lg bg-[#FBF7F1] px-2.5 py-1.5 border border-[#681D1C]/8"
                      >
                        <span className="font-semibold text-[#1F1210]">
                          {m.name}
                        </span>
                        <span className="text-[11px] text-[#5A4B46]">
                          {m.role}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => openAddMemberForShift(shift.label)}
                className="jevan-btn-glass w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold text-[#681D1C] cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Add Member
              </button>
            </div>
          );
        })}
      </div>

      {/* Create Shift Modal */}
      {createShiftOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setCreateShiftOpen(false)}
        >
          <form
            onSubmit={handleSubmitCreateShift}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Create New Shift — {outletName}
              </h2>
              <button
                type="button"
                onClick={() => setCreateShiftOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Shift Name *
                </label>
                <input
                  type="text"
                  required
                  value={newShiftName}
                  onChange={(e) => setNewShiftName(e.target.value)}
                  placeholder="e.g. Split Lunch Rush / Late Kitchen"
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Shift Timing *
                </label>
                <input
                  type="text"
                  required
                  value={newShiftTiming}
                  onChange={(e) => setNewShiftTiming(e.target.value)}
                  placeholder="e.g. 11:00 AM - 07:00 PM"
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1.5">
                  Assign Staff Members to Shift (Optional)
                </label>
                <div className="max-h-40 overflow-y-auto space-y-1.5 rounded-xl border border-[#681D1C]/15 bg-white p-2.5">
                  {staff.length === 0 ? (
                    <p className="text-[#7F6F69] text-center py-2">
                      No employees available.
                    </p>
                  ) : (
                    staff.map((m) => (
                      <label
                        key={m.id}
                        className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 hover:bg-[#FAF6F0] cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={newShiftMemberIds.includes(m.id)}
                            onChange={() => toggleNewShiftMember(m.id)}
                            className="h-3.5 w-3.5 accent-[#681D1C] cursor-pointer"
                          />
                          <span className="font-semibold text-[#1F1210]">
                            {m.name}
                          </span>
                        </span>
                        <span className="text-[11px] text-[#7F6F69]">
                          {m.role}
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateShiftOpen(false)}
                className="jevan-btn-glass rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Create Shift
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Member to Shift Modal */}
      {addMemberOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setAddMemberOpen(false)}
        >
          <form
            onSubmit={handleSubmitAddMembers}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Add Member to Shift
              </h2>
              <button
                type="button"
                onClick={() => setAddMemberOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Select Target Shift
                </label>
                <select
                  value={targetShiftLabel}
                  onChange={(e) => setTargetShiftLabel(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
                >
                  {shifts.map((sh) => (
                    <option key={sh.id} value={sh.label}>
                      {sh.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1.5">
                  Select Staff Members * ({selectedMemberIds.length} selected)
                </label>
                <div className="max-h-52 overflow-y-auto space-y-1.5 rounded-xl border border-[#681D1C]/15 bg-white p-2.5">
                  {staff.map((m) => (
                    <label
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-[#FAF6F0] cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedMemberIds.includes(m.id)}
                          onChange={() => toggleAssignMember(m.id)}
                          className="h-3.5 w-3.5 accent-[#681D1C] cursor-pointer"
                        />
                        <span>
                          <strong className="text-[#1F1210]">{m.name}</strong>
                          <span className="block text-[10.5px] text-[#7F6F69]">
                            Current: {m.shift}
                          </span>
                        </span>
                      </span>
                      <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[10.5px] font-semibold text-[#681D1C]">
                        {m.role}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddMemberOpen(false)}
                className="jevan-btn-glass rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Assign to Shift
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. ROLES & PERMISSIONS VIEW (Create Role + Operation Matrix Checkboxes)    */
/* -------------------------------------------------------------------------- */

export type PermissionAccessLevel = 'none' | 'read' | 'write';

export interface RoleOperationSpec {
  key: string;
  label: string;
  description: string;
}

export interface RolePermissionModule {
  moduleName: string;
  operations: RoleOperationSpec[];
}

export const ROLE_PERMISSION_MODULES: RolePermissionModule[] = [
  {
    moduleName: 'POS & Billing',
    operations: [
      {
        key: 'pos.create_order',
        label: 'POS Billing — Punch Order & KOT',
        description: 'Create Dine-In, Pick Up & Delivery orders and fire KOT',
      },
      {
        key: 'pos.discounts',
        label: 'POS Billing — Apply Discounts / Complimentary',
        description: 'Apply bill-level or item-level promo & manager discounts',
      },
      {
        key: 'pos.settlement',
        label: 'POS Billing — Split Bill & Payment Settlement',
        description: 'Collect Cash/UPI/Card and close table bills',
      },
      {
        key: 'pos.order_history',
        label: 'Order History — View & Reprint Invoices',
        description: 'Access current/past bills and reprint thermal slips',
      },
      {
        key: 'pos.cancellations_refunds',
        label: 'Cancelled Orders & Refunds',
        description: 'Void KOTs, cancel bills, and issue customer refunds',
      },
      {
        key: 'pos.due_payments',
        label: 'Due Payments / Credit Settlement',
        description: 'Manage postpaid accounts and settle pending dues',
      },
    ],
  },
  {
    moduleName: 'Kitchen Display (KDS)',
    operations: [
      {
        key: 'kds.live_system',
        label: 'KDS System — Live Ticket Controls',
        description: 'Start cooking, check off dishes, mark Ready & Buzzer',
      },
      {
        key: 'kds.kot_history',
        label: 'KOT Order History & Slips',
        description: 'Inspect past KOT records and reprint kitchen slips',
      },
    ],
  },
  {
    moduleName: 'Table Management',
    operations: [
      {
        key: 'table.floor_plan',
        label: 'Floor Plan — Floors & Tables Setup',
        description: 'Add/delete floor zones and manage table seating',
      },
      {
        key: 'table.status',
        label: 'Table Status — Live Occupancy & History',
        description: 'Monitor live running tables and closed table bills',
      },
      {
        key: 'table.reservations',
        label: 'Table Reservations & Allotments',
        description: 'Seat reservations and re-allot guest tables',
      },
      {
        key: 'table.qr_codes',
        label: 'QR Code Management',
        description: 'Generate, enable, or pause self-order table QR codes',
      },
    ],
  },
  {
    moduleName: 'Menu Management',
    operations: [
      {
        key: 'menu.add_edit',
        label: 'Menu Add — Categories, Dishes & Pricing',
        description: 'Create categories, add items, pizza sizes & availability',
      },
      {
        key: 'menu.image_upload',
        label: 'Menu Image Upload',
        description: 'Upload or update dish cover photographs',
      },
      {
        key: 'menu.templates',
        label: 'Menu Template Studio',
        description: 'Switch digital menu card themes and customize layout',
      },
    ],
  },
  {
    moduleName: 'Inventory & Purchases',
    operations: [
      {
        key: 'inv.stock_ops',
        label: 'Stock In / Out / Adjustment / Wastage / Transfer',
        description: 'Record inventory movements and stock balances',
      },
      {
        key: 'inv.setup_units',
        label: 'Inventory Setup (Recipes BOM) & Unit Management',
        description: 'Configure dish ingredient recipes and measurement units',
      },
      {
        key: 'pur.orders_suppliers',
        label: 'Suppliers & Purchase Orders',
        description: 'Create vendors, assign ingredients & raise stock POs',
      },
      {
        key: 'pur.grn_payments',
        label: 'Goods Received (GRN) & Supplier Payments',
        description: 'Confirm PO deliveries and record manual supplier payments',
      },
    ],
  },
  {
    moduleName: 'Staff, Expenses & Reports',
    operations: [
      {
        key: 'staff.management',
        label: 'Staff, Shifts & Role Permissions',
        description: 'Manage team users, schedules, and access matrices',
      },
      {
        key: 'exp.cash',
        label: 'Expenses & Cash Drawer Management',
        description: 'Record vouchers, approve expenses, cash closing',
      },
      {
        key: 'rep.analytics',
        label: 'Sales, Stock Summary & GST Reports',
        description: 'View and export financial & inventory reports',
      },
    ],
  },
];

export interface CustomRoleDefinition {
  id: string;
  name: string;
  description: string;
  authRoleKey?: AuthRole;
  permissions: Record<string, PermissionAccessLevel>;
}

function buildDefaultPermissionsForRole(
  preset: 'all-write' | 'manager' | 'cashier' | 'captain' | 'kitchen'
): Record<string, PermissionAccessLevel> {
  const map: Record<string, PermissionAccessLevel> = {};
  for (const mod of ROLE_PERMISSION_MODULES) {
    for (const op of mod.operations) {
      if (preset === 'all-write') {
        map[op.key] = 'write';
      } else if (preset === 'manager') {
        map[op.key] =
          op.key === 'staff.management' ? 'read' : 'write';
      } else if (preset === 'cashier') {
        if (
          op.key.startsWith('pos.') &&
          op.key !== 'pos.cancellations_refunds'
        ) {
          map[op.key] = 'write';
        } else if (
          op.key === 'pos.cancellations_refunds' ||
          op.key.startsWith('table.status') ||
          op.key === 'exp.cash'
        ) {
          map[op.key] = 'read';
        } else {
          map[op.key] = 'none';
        }
      } else if (preset === 'captain') {
        if (op.key === 'pos.create_order' || op.key.startsWith('table.')) {
          map[op.key] = 'write';
        } else if (
          op.key === 'kds.live_system' ||
          op.key.startsWith('menu.')
        ) {
          map[op.key] = 'read';
        } else {
          map[op.key] = 'none';
        }
      } else {
        // kitchen
        if (op.key.startsWith('kds.') || op.key === 'inv.stock_ops') {
          map[op.key] = 'write';
        } else if (op.key === 'inv.setup_units' || op.key === 'menu.add_edit') {
          map[op.key] = 'read';
        } else {
          map[op.key] = 'none';
        }
      }
    }
  }
  return map;
}

export const INITIAL_CUSTOM_ROLES: CustomRoleDefinition[] = [
  {
    id: 'role-owner',
    name: AUTH_ROLE_META.owner.label,
    description: AUTH_ROLE_META.owner.description,
    authRoleKey: 'owner',
    permissions: buildDefaultPermissionsForRole('all-write'),
  },
  {
    id: 'role-outlet-manager',
    name: AUTH_ROLE_META['outlet-manager'].label,
    description: AUTH_ROLE_META['outlet-manager'].description,
    authRoleKey: 'outlet-manager',
    permissions: buildDefaultPermissionsForRole('manager'),
  },
  {
    id: 'role-cashier',
    name: AUTH_ROLE_META.cashier.label,
    description: AUTH_ROLE_META.cashier.description,
    authRoleKey: 'cashier',
    permissions: buildDefaultPermissionsForRole('cashier'),
  },
  {
    id: 'role-captain',
    name: AUTH_ROLE_META.captain.label,
    description: AUTH_ROLE_META.captain.description,
    authRoleKey: 'captain',
    permissions: buildDefaultPermissionsForRole('captain'),
  },
  {
    id: 'role-kitchen-lead',
    name: AUTH_ROLE_META['kitchen-lead'].label,
    description: AUTH_ROLE_META['kitchen-lead'].description,
    authRoleKey: 'kitchen-lead',
    permissions: buildDefaultPermissionsForRole('kitchen'),
  },
];

interface RolesAndPermissionsViewProps {
  outletName: string;
  roles: CustomRoleDefinition[];
  onCreateRole: (role: CustomRoleDefinition) => void;
  onUpdateRolePermissions: (
    roleId: string,
    permissions: Record<string, PermissionAccessLevel>
  ) => void;
  authRole?: AuthRole;
  onChangeAuthRole?: (role: AuthRole) => void;
  onActionToast: (msg: string) => void;
}

export const RolesAndPermissionsView: React.FC<RolesAndPermissionsViewProps> = ({
  outletName,
  roles,
  onCreateRole,
  onUpdateRolePermissions,
  authRole,
  onChangeAuthRole,
  onActionToast,
}) => {
  const [selectedRoleId, setSelectedRoleId] = useState(
    () => roles[0]?.id ?? 'role-owner'
  );
  const [opSearch, setOpSearch] = useState('');
  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [copyFromRoleId, setCopyFromRoleId] = useState(
    () => roles[2]?.id ?? roles[0]?.id ?? 'role-cashier'
  );

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) ?? roles[0],
    [roles, selectedRoleId]
  );

  const permissionSummary = useMemo(() => {
    const counts = { none: 0, read: 0, write: 0 };
    if (!selectedRole) return counts;
    for (const mod of ROLE_PERMISSION_MODULES) {
      for (const op of mod.operations) {
        const lvl = selectedRole.permissions[op.key] ?? 'none';
        counts[lvl] += 1;
      }
    }
    return counts;
  }, [selectedRole]);

  const filteredModules = useMemo(() => {
    const q = opSearch.trim().toLowerCase();
    if (!q) return ROLE_PERMISSION_MODULES;
    return ROLE_PERMISSION_MODULES.map((mod) => ({
      ...mod,
      operations: mod.operations.filter(
        (op) =>
          op.label.toLowerCase().includes(q) ||
          op.description.toLowerCase().includes(q) ||
          mod.moduleName.toLowerCase().includes(q)
      ),
    })).filter((m) => m.operations.length > 0);
  }, [opSearch]);

  const handleSetOperationLevel = (
    opKey: string,
    level: PermissionAccessLevel
  ) => {
    if (!selectedRole) return;
    onUpdateRolePermissions(selectedRole.id, {
      ...selectedRole.permissions,
      [opKey]: level,
    });
  };

  const handleSetModuleAll = (
    mod: RolePermissionModule,
    level: PermissionAccessLevel
  ) => {
    if (!selectedRole) return;
    const next = { ...selectedRole.permissions };
    for (const op of mod.operations) {
      next[op.key] = level;
    }
    onUpdateRolePermissions(selectedRole.id, next);
  };

  const handleCreateRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    const template = roles.find((r) => r.id === copyFromRoleId);
    const created: CustomRoleDefinition = {
      id: `role-${Date.now()}`,
      name: newRoleName.trim(),
      description:
        newRoleDesc.trim() ||
        `Custom role permissions configured for ${outletName}`,
      permissions: template
        ? { ...template.permissions }
        : buildDefaultPermissionsForRole('cashier'),
    };
    onCreateRole(created);
    setSelectedRoleId(created.id);
    setNewRoleName('');
    setNewRoleDesc('');
    setCreateRoleOpen(false);
    onActionToast(`Created role "${created.name}". Configure permissions below.`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* LEFT: Create Role + Select Role */}
      <div className="jevan-card p-4 space-y-3 lg:col-span-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-[#1F1210] flex items-center gap-1.5">
            <Users className="h-4 w-4 text-[#681D1C]" />
            Select Role ({roles.length})
          </h2>
          <button
            type="button"
            onClick={() => setCreateRoleOpen(true)}
            className="jevan-btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Role
          </button>
        </div>

        <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
          {roles.map((r) => {
            const isSelected = selectedRole?.id === r.id;
            const isCurrentSession = r.authRoleKey && authRole === r.authRoleKey;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRoleId(r.id)}
                className={`w-full rounded-xl border p-3 text-left cursor-pointer transition-all ${
                  isSelected
                    ? 'border-[#681D1C] bg-[#F7EAE0]/80 ring-2 ring-[#681D1C]/20'
                    : 'border-[#681D1C]/12 bg-white hover:bg-[#FAF6F0]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#1F1210]">{r.name}</p>
                  {isCurrentSession ? (
                    <span className="rounded-full bg-[#E6F6EE] px-2 py-0.5 text-[10px] font-bold text-[#15965B]">
                      Active
                    </span>
                  ) : !r.authRoleKey ? (
                    <span className="rounded-full bg-[#FAF6F0] border border-[#681D1C]/20 px-2 py-0.5 text-[10px] font-semibold text-[#681D1C]">
                      Custom
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-[11px] text-[#5A4B46] line-clamp-2">
                  {r.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* RIGHT: Granular Operation Permissions Matrix with Checkboxes */}
      <div className="jevan-card overflow-hidden lg:col-span-8">
        {selectedRole && (
          <>
            <div className="border-b border-[#681D1C]/12 bg-[#FAF6F0]/80 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#1F1210] flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#681D1C]" />
                    Permissions — {selectedRole.name}
                  </h2>
                  <p className="text-xs text-[#5A4B46]">
                    Select operation access via checkboxes:{' '}
                    <strong className="text-[#DC4545]">No Access</strong>,{' '}
                    <strong className="text-[#B45309]">Read Only</strong>, or{' '}
                    <strong className="text-[#15965B]">Write</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedRole.authRoleKey &&
                    onChangeAuthRole &&
                    authRole !== selectedRole.authRoleKey && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeAuthRole(selectedRole.authRoleKey!)
                        }
                        className="jevan-btn-glass rounded-xl px-3 py-1.5 text-xs font-semibold text-[#681D1C] cursor-pointer"
                      >
                        Preview Session
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() =>
                      onActionToast(
                        `Saved ${selectedRole.name} operation permissions for ${outletName}.`
                      )
                    }
                    className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Permissions
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                  <span className="rounded-lg bg-[#FEE2E2] px-2.5 py-1 text-[#DC4545]">
                    No Access: {permissionSummary.none}
                  </span>
                  <span className="rounded-lg bg-[#FEF3C7] px-2.5 py-1 text-[#B45309]">
                    Read Only: {permissionSummary.read}
                  </span>
                  <span className="rounded-lg bg-[#E6F6EE] px-2.5 py-1 text-[#15965B]">
                    Write: {permissionSummary.write}
                  </span>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
                  <input
                    type="text"
                    value={opSearch}
                    onChange={(e) => setOpSearch(e.target.value)}
                    placeholder="Filter operation (e.g. POS, KOT)..."
                    className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 bg-[#EFE7DC]">
                  <tr className="border-b border-[#681D1C]/12 text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                    <th className="px-4 py-3">Module &amp; Specific Operation</th>
                    <th className="px-3 py-3 text-center text-[#DC4545]">
                      No Access
                    </th>
                    <th className="px-3 py-3 text-center text-[#B45309]">
                      Read Only
                    </th>
                    <th className="px-3 py-3 text-center text-[#15965B]">
                      Write
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/10">
                  {filteredModules.map((mod) => (
                    <React.Fragment key={mod.moduleName}>
                      {/* Module Group Header Row */}
                      <tr className="bg-[#FAF6F0]/95">
                        <td className="px-4 py-2 font-display text-xs font-bold text-[#681D1C]">
                          {mod.moduleName}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleSetModuleAll(mod, 'none')}
                            className="text-[10px] font-bold text-[#DC4545] hover:underline cursor-pointer"
                          >
                            All None
                          </button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleSetModuleAll(mod, 'read')}
                            className="text-[10px] font-bold text-[#B45309] hover:underline cursor-pointer"
                          >
                            All Read
                          </button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleSetModuleAll(mod, 'write')}
                            className="text-[10px] font-bold text-[#15965B] hover:underline cursor-pointer"
                          >
                            All Write
                          </button>
                        </td>
                      </tr>

                      {/* Specific Operations Rows with 3 Checkboxes */}
                      {mod.operations.map((op) => {
                        const currentLevel =
                          selectedRole.permissions[op.key] ?? 'none';
                        return (
                          <tr
                            key={op.key}
                            className="hover:bg-[#FBF7F1]/75 transition-colors"
                          >
                            <td className="px-4 py-2.5">
                              <p className="font-semibold text-[#1F1210]">
                                {op.label}
                              </p>
                              <p className="text-[10.5px] text-[#7F6F69]">
                                {op.description}
                              </p>
                            </td>

                            <td className="px-3 py-2.5 text-center">
                              <label className="inline-flex items-center justify-center p-1 cursor-pointer">
                                <input
                                  type="checkbox"
                                  aria-label={`${op.label}: No Access`}
                                  checked={currentLevel === 'none'}
                                  onChange={() =>
                                    handleSetOperationLevel(op.key, 'none')
                                  }
                                  className="h-4 w-4 accent-[#DC4545] cursor-pointer"
                                />
                              </label>
                            </td>

                            <td className="px-3 py-2.5 text-center">
                              <label className="inline-flex items-center justify-center p-1 cursor-pointer">
                                <input
                                  type="checkbox"
                                  aria-label={`${op.label}: Read Only`}
                                  checked={currentLevel === 'read'}
                                  onChange={() =>
                                    handleSetOperationLevel(op.key, 'read')
                                  }
                                  className="h-4 w-4 accent-[#D97706] cursor-pointer"
                                />
                              </label>
                            </td>

                            <td className="px-3 py-2.5 text-center">
                              <label className="inline-flex items-center justify-center p-1 cursor-pointer">
                                <input
                                  type="checkbox"
                                  aria-label={`${op.label}: Write Permission`}
                                  checked={currentLevel === 'write'}
                                  onChange={() =>
                                    handleSetOperationLevel(op.key, 'write')
                                  }
                                  className="h-4 w-4 accent-[#15965B] cursor-pointer"
                                />
                              </label>
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Create Role Modal */}
      {createRoleOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setCreateRoleOpen(false)}
        >
          <form
            onSubmit={handleCreateRoleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Create Custom Role — {outletName}
              </h2>
              <button
                type="button"
                onClick={() => setCreateRoleOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Role Name *
                </label>
                <input
                  type="text"
                  required
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="e.g. Floor Supervisor / Shift Cashier"
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Brief scope of role responsibilities"
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Copy Initial Permissions From
                </label>
                <select
                  value={copyFromRoleId}
                  onChange={(e) => setCopyFromRoleId(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateRoleOpen(false)}
                className="jevan-btn-glass rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Create Role
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
