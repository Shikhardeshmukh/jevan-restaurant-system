import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  MonitorSmartphone,
  CheckCircle2,
  XCircle,
  X,
} from 'lucide-react';
import { DeviceRecord, OUTLETS, OutletId } from '../data/dashboardData';

interface DeviceMappingProps {
  devices: DeviceRecord[];
  selectedOutlet: OutletId;
  onAddDevice: (device: Omit<DeviceRecord, 'id'>) => void;
  onUpdateDevice: (device: DeviceRecord) => void;
  onRemoveDevice: (id: string) => void;
}

interface DeviceFormState {
  outletId: Exclude<OutletId, 'all'>;
  deviceName: string;
  deviceId: string;
  mobileNumber: string;
  assignedUser: string;
  role: string;
  status: 'Active' | 'Inactive';
}

const EMPTY_FORM: DeviceFormState = {
  outletId: 'indore',
  deviceName: '',
  deviceId: '',
  mobileNumber: '',
  assignedUser: '',
  role: 'Cashier',
  status: 'Active',
};

export const DeviceMapping: React.FC<DeviceMappingProps> = ({
  devices,
  selectedOutlet,
  onAddDevice,
  onUpdateDevice,
  onRemoveDevice,
}) => {
  const [search, setSearch] = useState('');
  const [outletFilter, setOutletFilter] = useState<OutletId>(selectedOutlet);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Active' | 'Inactive'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<DeviceRecord | null>(null);
  const [form, setForm] = useState<DeviceFormState>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<DeviceRecord | null>(null);

  const filteredDevices = useMemo(() => {
    return devices.filter((d) => {
      if (outletFilter !== 'all' && d.outletId !== outletFilter) {
        return false;
      }
      if (statusFilter !== 'ALL' && d.status !== statusFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const outletName =
          OUTLETS.find((o) => o.id === d.outletId)?.name.toLowerCase() ?? '';
        return (
          d.deviceName.toLowerCase().includes(q) ||
          d.deviceId.toLowerCase().includes(q) ||
          d.assignedUser.toLowerCase().includes(q) ||
          d.mobileNumber.toLowerCase().includes(q) ||
          outletName.includes(q)
        );
      }
      return true;
    });
  }, [devices, outletFilter, statusFilter, search]);

  const openAddModal = () => {
    setEditingDevice(null);
    setForm({
      ...EMPTY_FORM,
      outletId: selectedOutlet === 'all' ? 'indore' : selectedOutlet,
      deviceId: `JVN-POS-${Math.floor(100 + Math.random() * 900)}`,
    });
    setModalOpen(true);
  };

  const openEditModal = (device: DeviceRecord) => {
    setEditingDevice(device);
    setForm({
      outletId: device.outletId,
      deviceName: device.deviceName,
      deviceId: device.deviceId,
      mobileNumber: device.mobileNumber,
      assignedUser: device.assignedUser,
      role: device.role,
      status: device.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.deviceName.trim() || !form.deviceId.trim() || !form.assignedUser.trim()) {
      return;
    }

    if (editingDevice) {
      onUpdateDevice({
        ...editingDevice,
        ...form,
        lastActive: 'Updated just now',
      });
    } else {
      onAddDevice({
        ...form,
        lastActive: 'Just now',
        appVersion: 'v4.8.2',
      });
    }
    setModalOpen(false);
  };

  const activeCount = filteredDevices.filter((d) => d.status === 'Active').length;

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="jevan-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A39690]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search device name, ID, staff, mobile..."
                className="jevan-glass-subtle h-10 w-full rounded-xl pl-9 pr-3 text-sm text-[#2B1B18] placeholder:text-[#A39690] focus:border-[#681D1C] focus:bg-white/85 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter devices by outlet"
              value={outletFilter}
              onChange={(e) => setOutletFilter(e.target.value as OutletId)}
              className="jevan-btn-glass h-10 rounded-xl px-3 text-sm font-medium text-[#2B1B18] focus:outline-none cursor-pointer"
            >
              <option value="all">All Outlets</option>
              {OUTLETS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter devices by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'Active' | 'Inactive')
              }
              className="jevan-btn-glass h-10 rounded-xl px-3 text-sm font-medium text-[#2B1B18] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active Only</option>
              <option value="Inactive">Inactive Only</option>
            </select>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <div className="text-xs text-[#756560]">
              <span className="font-semibold text-[#2B1B18]">
                {filteredDevices.length}
              </span>{' '}
              devices ({activeCount} active)
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="jevan-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Device
            </button>
          </div>
        </div>
      </div>

      {/* Devices Table */}
      <div className="jevan-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#EFE6DA] bg-[#FBF7F1] text-[11px] font-bold uppercase tracking-wider text-[#756560]">
                <th className="px-5 py-3.5">Device Name & ID</th>
                <th className="px-4 py-3.5">Outlet</th>
                <th className="px-4 py-3.5">Assigned User</th>
                <th className="px-4 py-3.5">Mobile Number</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Last Active</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4ECE0] text-sm">
              {filteredDevices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-[#756560]">
                    No POS devices match your current search or filters.
                  </td>
                </tr>
              ) : (
                filteredDevices.map((device) => {
                  const outlet = OUTLETS.find((o) => o.id === device.outletId);
                  const isActive = device.status === 'Active';

                  return (
                    <tr
                      key={device.id}
                      className="transition-colors hover:bg-[#FBF7F1]/80"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F7EAE0] text-[#681D1C]">
                            <MonitorSmartphone className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-semibold text-[#2B1B18]">
                              {device.deviceName}
                            </p>
                            <p className="text-xs font-mono text-[#756560]">
                              {device.deviceId} • {device.appVersion}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-medium text-[#2B1B18]">
                        {outlet?.name ?? device.outletId}
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#2B1B18]">
                          {device.assignedUser}
                        </p>
                        <p className="text-xs text-[#756560]">{device.role}</p>
                      </td>

                      <td className="px-4 py-3.5 text-[#2B1B18]">
                        {device.mobileNumber}
                      </td>

                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDevice({
                              ...device,
                              status: isActive ? 'Inactive' : 'Active',
                              lastActive: isActive ? 'Deactivated now' : 'Just now',
                            })
                          }
                          title="Click to toggle status"
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-[#E6F6EE] text-[#15965B] hover:bg-[#d5f0e2]'
                              : 'bg-[#F4ECE0] text-[#756560] hover:bg-[#E8DDD0]'
                          }`}
                        >
                          {isActive ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          {device.status}
                        </button>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-[#756560]">
                        {device.lastActive}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(device)}
                            className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#2B1B18] hover:text-[#681D1C] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit Mapping
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(device)}
                            className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg border-[#FEE2E2] px-2.5 py-1.5 text-xs font-medium text-[#DC4545] hover:bg-[#FEE2E2]/70 cursor-pointer"
                            aria-label={`Remove ${device.deviceName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Device Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B1B18]/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={editingDevice ? 'Edit Device Mapping' : 'Add Device Mapping'}
        >
          <div className="jevan-glass-popover w-full max-w-lg rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/60 bg-[#F7EAE0]/55 px-6 py-4">
              <h3 className="font-display text-base font-bold text-[#2B1B18]">
                {editingDevice ? 'Edit Device Mapping' : 'Add New POS Device'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 text-[#756560] hover:text-[#2B1B18] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#2B1B18] mb-1">
                    Outlet
                  </label>
                  <select
                    value={form.outletId}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        outletId: e.target.value as Exclude<OutletId, 'all'>,
                      })
                    }
                    className="h-10 w-full rounded-xl border border-[#E2D6C8] bg-[#FBF7F1] px-3 text-sm focus:border-[#681D1C] focus:outline-none"
                  >
                    {OUTLETS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2B1B18] mb-1">
                    Device Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as 'Active' | 'Inactive',
                      })
                    }
                    className="h-10 w-full rounded-xl border border-[#E2D6C8] bg-[#FBF7F1] px-3 text-sm focus:border-[#681D1C] focus:outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#2B1B18] mb-1">
                    Device Name
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Main Billing Counter"
                    value={form.deviceName}
                    onChange={(e) => setForm({ ...form, deviceName: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E2D6C8] px-3 text-sm focus:border-[#681D1C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2B1B18] mb-1">
                    Device ID
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="JVN-POS-IND-05"
                    value={form.deviceId}
                    onChange={(e) => setForm({ ...form, deviceId: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E2D6C8] px-3 font-mono text-sm focus:border-[#681D1C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#2B1B18] mb-1">
                    Assigned Employee / User
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Aarav Patel"
                    value={form.assignedUser}
                    onChange={(e) => setForm({ ...form, assignedUser: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E2D6C8] px-3 text-sm focus:border-[#681D1C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2B1B18] mb-1">
                    Assigned Mobile Number
                  </label>
                  <input
                    required
                    type="tel"
                    placeholder="+91 98260 00000"
                    value={form.mobileNumber}
                    onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E2D6C8] px-3 text-sm focus:border-[#681D1C] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2B1B18] mb-1">
                  Role
                </label>
                <input
                  type="text"
                  placeholder="Outlet Manager / Cashier / Captain"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="h-10 w-full rounded-xl border border-[#E2D6C8] px-3 text-sm focus:border-[#681D1C] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-sm font-medium text-[#756560] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="jevan-btn-primary rounded-xl px-5 py-2 text-sm font-semibold cursor-pointer"
                >
                  {editingDevice ? 'Save Changes' : 'Add Device'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Remove Mapping Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B1B18]/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="jevan-glass-popover w-full max-w-md rounded-2xl p-6">
            <h3 className="font-display text-base font-bold text-[#2B1B18]">
              Remove Device Mapping?
            </h3>
            <p className="mt-2 text-sm text-[#756560]">
              Are you sure you want to unlink{' '}
              <span className="font-semibold text-[#2B1B18]">
                {deleteTarget.deviceName}
              </span>{' '}
              ({deleteTarget.deviceId}) from{' '}
              {OUTLETS.find((o) => o.id === deleteTarget.outletId)?.name}?
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="jevan-btn-glass rounded-xl px-4 py-2 text-sm font-medium text-[#756560] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onRemoveDevice(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="rounded-xl bg-[#DC4545]/90 backdrop-blur-md border border-white/25 px-4 py-2 text-sm font-semibold text-white shadow-md hover:bg-[#b93535] cursor-pointer"
              >
                Remove Mapping
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
