import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Eye,
  KeyRound,
  Lock,
  PenLine,
  RotateCcw,
  Save,
  Search,
  Store,
} from 'lucide-react';
import {
  ManagerAccessLevel,
  PERMISSION_OUTLET_OPTIONS,
  PermissionOutletScope,
} from '../data/managerPermissions';
import {
  ALL_POS_OPERATION_IDS,
  AllPosPermissionsState,
  POS_OPERATION_SECTIONS,
  PosOperationId,
} from '../data/posPermissions';

interface PosPermissionsPageProps {
  permissionsState: AllPosPermissionsState;
  onUpdateOperationPermission: (
    outlet: PermissionOutletScope,
    operationId: PosOperationId,
    level: ManagerAccessLevel
  ) => void;
  onBulkUpdatePosPermissions: (
    outlet: PermissionOutletScope,
    operationIds: PosOperationId[],
    level: ManagerAccessLevel
  ) => void;
  onResetOutletPosPermissions: (outlet: PermissionOutletScope) => void;
  onSavePermissions: (outletLabel: string) => void;
  onBackToDashboard: () => void;
}

interface OnOffSwitchProps {
  isOn: boolean;
  tone: 'none' | 'read' | 'write';
  label: string;
  onToggle: () => void;
}

const OnOffToggleButton: React.FC<OnOffSwitchProps> = ({
  isOn,
  tone,
  label,
  onToggle,
}) => {
  const activeStyle =
    tone === 'none'
      ? 'bg-[#DC4545] text-white border-[#DC4545] shadow-xs'
      : tone === 'read'
      ? 'bg-[#D97706] text-white border-[#D97706] shadow-xs'
      : 'bg-[#15965B] text-white border-[#15965B] shadow-xs';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      onClick={onToggle}
      className={`inline-flex min-w-[68px] items-center justify-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
        isOn
          ? activeStyle
          : 'border-[#681D1C]/18 bg-white/85 text-[#7F6F69] hover:border-[#681D1C]/35 hover:text-[#1F1210]'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          isOn ? 'bg-white' : 'bg-[#C4B7B1]'
        }`}
      />
      <span>{isOn ? 'ON' : 'OFF'}</span>
    </button>
  );
};

export const PosPermissionsPage: React.FC<PosPermissionsPageProps> = ({
  permissionsState,
  onUpdateOperationPermission,
  onBulkUpdatePosPermissions,
  onResetOutletPosPermissions,
  onSavePermissions,
  onBackToDashboard,
}) => {
  const [selectedScope, setSelectedScope] =
    useState<PermissionOutletScope>('jevan-store');
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const activeOutletMeta =
    PERMISSION_OUTLET_OPTIONS.find((o) => o.id === selectedScope) ??
    PERMISSION_OUTLET_OPTIONS[0];

  const activeMatrix = permissionsState[selectedScope];

  const groupedSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return POS_OPERATION_SECTIONS.filter(
      (sec) => sectionFilter === 'all' || sec.id === sectionFilter
    )
      .map((sec) => {
        const filteredItems = q
          ? sec.items.filter(
              (item) =>
                item.label.toLowerCase().includes(q) ||
                sec.label.toLowerCase().includes(q)
            )
          : sec.items;

        return {
          ...sec,
          items: filteredItems,
        };
      })
      .filter((sec) => sec.items.length > 0);
  }, [sectionFilter, searchQuery]);

  const summaryCounts = useMemo(() => {
    let none = 0;
    let read = 0;
    let write = 0;
    for (const id of ALL_POS_OPERATION_IDS) {
      const lvl = activeMatrix[id] ?? 'write';
      if (lvl === 'none') none += 1;
      else if (lvl === 'read') read += 1;
      else write += 1;
    }
    return { none, read, write, total: ALL_POS_OPERATION_IDS.length };
  }, [activeMatrix]);

  const handleToggleOption = (
    operationId: PosOperationId,
    targetLevel: ManagerAccessLevel
  ) => {
    const current = activeMatrix[operationId] ?? 'write';
    if (current === targetLevel) {
      // Turning OFF Read Only or Write defaults back to No Access ON
      if (targetLevel !== 'none') {
        onUpdateOperationPermission(selectedScope, operationId, 'none');
      }
    } else {
      onUpdateOperationPermission(selectedScope, operationId, targetLevel);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="jevan-btn-glass mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#1F1210] hover:text-[#681D1C] cursor-pointer"
            title="Back to Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#681D1C]" />
              POS Permissions — {activeOutletMeta.label}
            </h1>
            <p className="mt-0.5 text-xs text-[#5A4B46]">
              Configure POS billing access (No Access, Read Only, Write) for
              every Orders &amp; Billing, Payment &amp; Finance, Menu &amp;
              Inventory &amp; System Setting operation
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onResetOutletPosPermissions(selectedScope)}
            className="jevan-btn-glass inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-[#5A4B46] hover:text-[#1F1210] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Default</span>
          </button>

          <button
            type="button"
            onClick={() => onSavePermissions(activeOutletMeta.label)}
            className="jevan-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Permissions</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="jevan-card p-3.5">
          <p className="text-xs font-semibold text-[#5A4B46]">
            Total Operations
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#1F1210]">
            {summaryCounts.total}
          </p>
        </div>
        <div className="jevan-card p-3.5">
          <p className="text-xs font-semibold text-[#DC4545] flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" />
            No Access
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#DC4545]">
            {summaryCounts.none}
          </p>
        </div>
        <div className="jevan-card p-3.5">
          <p className="text-xs font-semibold text-[#D97706] flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5" />
            Read Only
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#D97706]">
            {summaryCounts.read}
          </p>
        </div>
        <div className="jevan-card p-3.5">
          <p className="text-xs font-semibold text-[#15965B] flex items-center gap-1.5">
            <PenLine className="h-3.5 w-3.5" />
            Write Access
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#15965B]">
            {summaryCounts.write}
          </p>
        </div>
      </div>

      {/* Top Filter Bar: Outlet Selection, Group Filter, Search, Quick Set */}
      <section className="jevan-card p-4">
        <div className="flex flex-col lg:flex-row lg:items-end gap-3">
          {/* 1. Outlet Selection Filter */}
          <div className="flex-1 min-w-[200px]">
            <label
              htmlFor="pos-perm-outlet-select"
              className="flex items-center gap-1.5 text-xs font-bold text-[#1F1210] mb-1"
            >
              <Store className="h-3.5 w-3.5 text-[#681D1C]" />
              <span>Select Outlet</span>
            </label>
            <div className="relative">
              <select
                id="pos-perm-outlet-select"
                value={selectedScope}
                onChange={(e) =>
                  setSelectedScope(e.target.value as PermissionOutletScope)
                }
                className="jevan-btn-glass h-9.5 w-full appearance-none rounded-xl px-3 pr-8 text-xs font-bold text-[#681D1C] cursor-pointer"
              >
                {PERMISSION_OUTLET_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label} (#{o.code})
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
            </div>
          </div>

          {/* 2. Operation Group Filter */}
          <div className="flex-1 min-w-[200px]">
            <label
              htmlFor="pos-perm-section-select"
              className="block text-xs font-bold text-[#1F1210] mb-1"
            >
              Filter Operation Group
            </label>
            <div className="relative">
              <select
                id="pos-perm-section-select"
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
                className="jevan-btn-glass h-9.5 w-full appearance-none rounded-xl px-3 pr-8 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                <option value="all">
                  All Groups ({POS_OPERATION_SECTIONS.length})
                </option>
                {POS_OPERATION_SECTIONS.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
            </div>
          </div>

          {/* 3. Search Operation */}
          <div className="flex-1 min-w-[200px]">
            <label
              htmlFor="pos-perm-search-input"
              className="block text-xs font-bold text-[#1F1210] mb-1"
            >
              Search Operation
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
              <input
                id="pos-perm-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search POS operation..."
                className="jevan-glass-subtle h-9.5 w-full rounded-xl pl-8.5 pr-3 text-xs text-[#1F1210] placeholder:text-[#7F6F69] focus:border-[#681D1C] focus:outline-none"
              />
            </div>
          </div>

          {/* Bulk Quick Actions */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onBulkUpdatePosPermissions(
                  selectedScope,
                  ALL_POS_OPERATION_IDS,
                  'write'
                )
              }
              className="jevan-btn-glass h-9.5 rounded-xl px-3 text-xs font-semibold text-[#15965B] cursor-pointer"
            >
              All Write ON
            </button>
            <button
              type="button"
              onClick={() =>
                onBulkUpdatePosPermissions(
                  selectedScope,
                  ALL_POS_OPERATION_IDS,
                  'read'
                )
              }
              className="jevan-btn-glass h-9.5 rounded-xl px-3 text-xs font-semibold text-[#D97706] cursor-pointer"
            >
              All Read ON
            </button>
            <button
              type="button"
              onClick={() =>
                onBulkUpdatePosPermissions(
                  selectedScope,
                  ALL_POS_OPERATION_IDS,
                  'none'
                )
              }
              className="jevan-btn-glass h-9.5 rounded-xl px-3 text-xs font-semibold text-[#DC4545] cursor-pointer"
            >
              All No Access
            </button>
          </div>
        </div>
      </section>

      {/* Permissions Matrix Table */}
      <section className="jevan-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/15 bg-[#F8F3EB] text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3.5">POS Operation</th>
                <th className="px-4 py-3.5 text-center w-[140px]">
                  <span className="inline-flex items-center gap-1 text-[#DC4545]">
                    <Lock className="h-3.5 w-3.5" />
                    No Access
                  </span>
                </th>
                <th className="px-4 py-3.5 text-center w-[140px]">
                  <span className="inline-flex items-center gap-1 text-[#D97706]">
                    <Eye className="h-3.5 w-3.5" />
                    Read Only
                  </span>
                </th>
                <th className="px-4 py-3.5 text-center w-[140px]">
                  <span className="inline-flex items-center gap-1 text-[#15965B]">
                    <PenLine className="h-3.5 w-3.5" />
                    Write
                  </span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#681D1C]/10">
              {groupedSections.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-6 py-10 text-center text-xs text-[#5A4B46]"
                  >
                    No POS operations match &ldquo;{searchQuery}&rdquo;.
                  </td>
                </tr>
              ) : (
                groupedSections.map((sec) => {
                  const SecIcon = sec.icon;
                  const secIds = sec.items.map((i) => i.id);
                  return (
                    <React.Fragment key={sec.id}>
                      {/* Section Group Header Row */}
                      <tr className="bg-[#F7EAE0]/65 border-t border-[#681D1C]/12">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2 font-display text-[13px] font-bold text-[#681D1C]">
                            <SecIcon className="h-4 w-4 shrink-0" />
                            <span>{sec.label}</span>
                            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-[#5A4B46]">
                              {sec.items.length}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              onBulkUpdatePosPermissions(
                                selectedScope,
                                secIds,
                                'none'
                              )
                            }
                            className="text-[10.5px] font-bold text-[#DC4545] hover:underline cursor-pointer"
                          >
                            Set All
                          </button>
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              onBulkUpdatePosPermissions(
                                selectedScope,
                                secIds,
                                'read'
                              )
                            }
                            className="text-[10.5px] font-bold text-[#D97706] hover:underline cursor-pointer"
                          >
                            Set All
                          </button>
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              onBulkUpdatePosPermissions(
                                selectedScope,
                                secIds,
                                'write'
                              )
                            }
                            className="text-[10.5px] font-bold text-[#15965B] hover:underline cursor-pointer"
                          >
                            Set All
                          </button>
                        </td>
                      </tr>

                      {/* Individual Operation Rows */}
                      {sec.items.map((item) => {
                        const ItemIcon = item.icon;
                        const level = activeMatrix[item.id] ?? 'write';
                        return (
                          <tr
                            key={item.id}
                            className="hover:bg-[#FBF7F1]/80 transition-colors"
                          >
                            <td className="px-4 py-3 pl-8">
                              <div className="flex items-center gap-2.5">
                                <ItemIcon className="h-3.5 w-3.5 shrink-0 text-[#681D1C]/80" />
                                <span className="font-semibold text-[#1F1210]">
                                  {item.label}
                                </span>
                                <span
                                  className={`ml-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    level === 'none'
                                      ? 'bg-[#FEE2E2] text-[#DC4545]'
                                      : level === 'read'
                                      ? 'bg-[#FEF3C7] text-[#B45309]'
                                      : 'bg-[#E6F6EE] text-[#15965B]'
                                  }`}
                                >
                                  {level === 'none'
                                    ? 'No Access'
                                    : level === 'read'
                                    ? 'Read Only'
                                    : 'Write'}
                                </span>
                              </div>
                            </td>

                            <td className="px-4 py-3 text-center">
                              <OnOffToggleButton
                                isOn={level === 'none'}
                                tone="none"
                                label={`${item.label} No Access`}
                                onToggle={() =>
                                  handleToggleOption(item.id, 'none')
                                }
                              />
                            </td>

                            <td className="px-4 py-3 text-center">
                              <OnOffToggleButton
                                isOn={level === 'read'}
                                tone="read"
                                label={`${item.label} Read Only`}
                                onToggle={() =>
                                  handleToggleOption(item.id, 'read')
                                }
                              />
                            </td>

                            <td className="px-4 py-3 text-center">
                              <OnOffToggleButton
                                isOn={level === 'write'}
                                tone="write"
                                label={`${item.label} Write`}
                                onToggle={() =>
                                  handleToggleOption(item.id, 'write')
                                }
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#681D1C]/12 bg-[#F8F3EB]/70 px-4 py-3 text-[11.5px] text-[#5A4B46]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#15965B]" />
            Permissions apply to POS Billing sessions for{' '}
            <strong className="text-[#1F1210]">{activeOutletMeta.label}</strong>
            .
          </span>
          <span>
            No Access hides the operation • Read Only disables edits • Write
            grants full control
          </span>
        </div>
      </section>
    </div>
  );
};
