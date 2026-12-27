import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, KeyRound, Plus, X } from 'lucide-react';
import { DeviceMapping } from '../components/DeviceMapping';
import { DeviceRecord, OUTLETS, OutletId, OutletInfo } from '../data/dashboardData';

interface DeviceMappingPageProps {
  devices: DeviceRecord[];
  selectedOutlet: OutletId;
  onAddDevice: (device: Omit<DeviceRecord, 'id'>) => void;
  onUpdateDevice: (device: DeviceRecord) => void;
  onRemoveDevice: (id: string) => void;
  onBackToDashboard: () => void;
}

export const DeviceMappingPage: React.FC<DeviceMappingPageProps> = ({
  devices,
  selectedOutlet,
  onAddDevice,
  onUpdateDevice,
  onRemoveDevice,
  onBackToDashboard,
}) => {
  const [draftOutletName, setDraftOutletName] = useState('');
  const [draftOutletCode, setDraftOutletCode] = useState('');
  const [appliedOutletFilter, setAppliedOutletFilter] = useState({
    name: '',
    code: '',
  });

  // Get Code Modal state
  const [codeModalOutlet, setCodeModalOutlet] = useState<OutletInfo | null>(null);
  const [generatedCode, setGeneratedCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Quick Add Modal state
  const [quickAddOutlet, setQuickAddOutlet] = useState<OutletInfo | null>(null);
  const [quickDeviceName, setQuickDeviceName] = useState('');
  const [quickDeviceUser, setQuickDeviceUser] = useState('');
  const [quickDeviceMobile, setQuickDeviceMobile] = useState('');

  const filteredTerminals = useMemo(() => {
    return OUTLETS.filter((o) => {
      if (selectedOutlet !== 'all' && o.id !== selectedOutlet) return false;
      if (appliedOutletFilter.name.trim()) {
        const q = appliedOutletFilter.name.trim().toLowerCase();
        if (
          !o.name.toLowerCase().includes(q) &&
          !`jevan family restaurant ${o.name}`.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (appliedOutletFilter.code.trim()) {
        if (!o.outletCode.includes(appliedOutletFilter.code.trim())) return false;
      }
      return true;
    });
  }, [selectedOutlet, appliedOutletFilter]);

  const handleTerminalSearch = () => {
    setAppliedOutletFilter({
      name: draftOutletName,
      code: draftOutletCode,
    });
  };

  const handleTerminalReset = () => {
    setDraftOutletName('');
    setDraftOutletCode('');
    setAppliedOutletFilter({ name: '', code: '' });
  };

  const handleOpenGetCode = (outlet: OutletInfo) => {
    const randomSeg = Math.random().toString(36).substring(2, 6).toUpperCase();
    setGeneratedCode(`JVN-${outlet.outletCode}-${randomSeg}`);
    setCopiedCode(false);
    setCodeModalOutlet(outlet);
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(generatedCode);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleOpenQuickAdd = (outlet: OutletInfo) => {
    setQuickAddOutlet(outlet);
    setQuickDeviceName(`${outlet.city.split(',')[0]} Billing Terminal`);
    setQuickDeviceUser(outlet.manager);
    setQuickDeviceMobile(outlet.phone);
  };

  const handleSubmitQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAddOutlet || !quickDeviceName.trim()) return;
    onAddDevice({
      outletId: quickAddOutlet.id,
      deviceName: quickDeviceName.trim(),
      deviceId: `JVN-POS-${quickAddOutlet.outletCode}-${Math.floor(10 + Math.random() * 89)}`,
      mobileNumber: quickDeviceMobile.trim() || quickAddOutlet.phone,
      assignedUser: quickDeviceUser.trim() || quickAddOutlet.manager,
      role: 'Billing Counter',
      status: 'Active',
      lastActive: 'Just now',
      appVersion: 'v4.8.2',
    });
    setQuickAddOutlet(null);
  };

  return (
    <div className="space-y-5">
      {/* Page Title matching "Map Device With Outlet" */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="jevan-btn-glass inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#1F1210] hover:text-[#681D1C] cursor-pointer"
            title="Back to Dashboard"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210]">
              Map Device With Outlet
            </h1>
            <p className="text-xs sm:text-[13px] text-[#5A4B46]">
              Easily map your devices to any outlet you own
            </p>
          </div>
        </div>
      </div>

      {/* Top Card: Outlet Name / Outlet Id Search + Billing Terminals Table (Get Code / Quick Add) */}
      <section className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-56">
            <label className="block text-xs font-bold text-[#1F1210] mb-1">
              Outlet Name
            </label>
            <input
              type="text"
              value={draftOutletName}
              onChange={(e) => setDraftOutletName(e.target.value)}
              placeholder="Outlet Name"
              className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs text-[#1F1210] placeholder:text-[#7F6F69] focus:border-[#681D1C] focus:outline-none"
            />
          </div>

          <div className="w-full sm:w-52">
            <label className="block text-xs font-bold text-[#1F1210] mb-1">
              Outlet Id
            </label>
            <input
              type="text"
              value={draftOutletCode}
              onChange={(e) => setDraftOutletCode(e.target.value)}
              placeholder="Outlet Id (e.g. 78619)"
              className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs text-[#1F1210] placeholder:text-[#7F6F69] focus:border-[#681D1C] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleTerminalSearch}
            className="jevan-btn-primary h-9.5 rounded-xl px-5 text-xs font-semibold cursor-pointer"
          >
            Search
          </button>

          <button
            type="button"
            onClick={handleTerminalReset}
            className="jevan-btn-glass h-9.5 rounded-xl px-5 text-xs font-semibold cursor-pointer"
          >
            Reset
          </button>
        </div>

        {/* Billing Terminals Table */}
        <div className="max-w-2xl overflow-hidden rounded-xl border border-[#681D1C]/14">
          <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
            <thead>
              <tr className="bg-[#F7EAE0]/80 border-b border-[#681D1C]/12 font-bold text-[#1F1210]">
                <th className="px-4 py-3">Billing Terminals</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10 bg-white/60">
              {filteredTerminals.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-4 py-6 text-center text-[#5A4B46]">
                    No outlets match your search. Click Reset to show all outlets.
                  </td>
                </tr>
              ) : (
                filteredTerminals.map((outlet) => (
                  <tr key={outlet.id} className="hover:bg-[#F8F3EB]/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#1F1210]">
                        Jevan Family Restaurant — {outlet.name}
                      </div>
                      <div className="text-[11px] font-mono text-[#7F6F69]">
                        Outlet Id: #{outlet.outletCode} • {outlet.city}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenGetCode(outlet)}
                          className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          <KeyRound className="h-3.5 w-3.5 text-[#681D1C]" />
                          <span>Get Code</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenQuickAdd(outlet)}
                          className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[#681D1C] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Quick Add</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Mapped Devices Directory */}
      <DeviceMapping
        devices={devices}
        selectedOutlet={selectedOutlet}
        onAddDevice={onAddDevice}
        onUpdateDevice={onUpdateDevice}
        onRemoveDevice={onRemoveDevice}
      />

      {/* Get Pairing Code Modal */}
      {codeModalOutlet && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setCodeModalOutlet(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#681D1C]/12 pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Terminal Pairing Code
                </h3>
                <p className="text-xs text-[#5A4B46]">
                  {codeModalOutlet.name} (#{codeModalOutlet.outletCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCodeModalOutlet(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="jevan-glass-warm rounded-xl p-4 text-center space-y-2">
              <p className="text-xs font-medium text-[#5A4B46]">
                Enter this one-time code on your Jevan POS terminal:
              </p>
              <p className="font-mono text-2xl font-extrabold tracking-widest text-[#681D1C]">
                {generatedCode}
              </p>
              <p className="text-[11px] text-[#7F6F69]">Valid for 15 minutes</p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#15965B]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#681D1C]" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setCodeModalOutlet(null)}
                className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Device Modal */}
      {quickAddOutlet && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setQuickAddOutlet(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
              <div>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Quick Add Device
                </h3>
                <p className="text-xs text-[#5A4B46]">
                  {quickAddOutlet.name} (#{quickAddOutlet.outletCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickAddOutlet(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitQuickAdd} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1F1210] mb-1">
                  Device Name
                </label>
                <input
                  required
                  type="text"
                  value={quickDeviceName}
                  onChange={(e) => setQuickDeviceName(e.target.value)}
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F1210] mb-1">
                  Assigned Staff
                </label>
                <input
                  required
                  type="text"
                  value={quickDeviceUser}
                  onChange={(e) => setQuickDeviceUser(e.target.value)}
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F1210] mb-1">
                  Mobile Number
                </label>
                <input
                  required
                  type="tel"
                  value={quickDeviceMobile}
                  onChange={(e) => setQuickDeviceMobile(e.target.value)}
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickAddOutlet(null)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Map Device
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
