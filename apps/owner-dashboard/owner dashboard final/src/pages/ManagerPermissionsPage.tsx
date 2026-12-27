import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Eye,
  Lock,
  PenLine,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { OUTLET_SIDEBAR_SECTIONS } from '../components/sidebar/outletSidebarConfig';
import { OutletNavRoute } from '../data/outletOperationsData';
import {
  AllOutletPermissionsState,
  ManagerAccessLevel,
  PERMISSION_OUTLET_OPTIONS,
  PermissionOutletScope,
} from '../data/managerPermissions';

interface ManagerPermissionsPageProps {
  permissionsState: AllOutletPermissionsState;
  onUpdateRoutePermission: (
    outlet: PermissionOutletScope,
    route: OutletNavRoute,
    level: ManagerAccessLevel
  ) => void;
  onBulkUpdateOutletPermissions: (
    outlet: PermissionOutletScope,
    routes: OutletNavRoute[],
    level: ManagerAccessLevel
  ) => void;
  onResetOutletPermissions: (outlet: PermissionOutletScope) => void;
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

export const ManagerPermissionsPage: React.FC<ManagerPermissionsPageProps> = ({
  permissionsState,
  onUpdateRoutePermission,
  onBulkUpdateOutletPermissions,
  onResetOutletPermissions,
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

  // Build flat + grouped list of all Jevan Store / Individual Outlet options
  const groupedSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OUTLET_SIDEBAR_SECTIONS.filter(
      (sec) => sectionFilter === 'all' || sec.id === sectionFilter
    )
      .map((sec) => {
        const items = sec.route
          ? [
              {
                route: sec.route,
                label: sec.label,
                icon: sec.icon,
              },
            ]
          : (sec.children ?? []).map((c) => ({
              route: c.route,
              label: c.label,
              icon: c.icon,
            }));

        const filteredItems = q
          ? items.filter(
              (item) =>
                item.label.toLowerCase().includes(q) ||
                sec.label.toLowerCase().includes(q)
            )
          : items;

        return {
          ...sec,
          items: filteredItems,
        };
      })
      .filter((sec) => sec.items.length > 0);
  }, [sectionFilter, searchQuery]);

  const allRoutesInScope = useMemo(() => {
    const list: OutletNavRoute[] = [];
    for (const sec of OUTLET_SIDEBAR_SECTIONS) {
      if (sec.route) list.push(sec.route);
      if (sec.children) {
        for (const c of sec.children) list.push(c.route);
      }
    }
    return list;
  }, []);

  const summaryCounts = useMemo(() => {
    let none = 0;
    let read = 0;
    let write = 0;
    for (const r of allRoutesInScope) {
      const lvl = activeMatrix[r] ?? 'write';
      if (lvl === 'none') none += 1;
      else if (lvl === 'read') read += 1;
      else write += 1;
    }
    return { none, read, write, total: allRoutesInScope.length };
  }, [allRoutesInScope, activeMatrix]);

  const handleToggleOption = (
    route: OutletNavRoute,
    targetLevel: ManagerAccessLevel
  ) => {
    const current = activeMatrix[route] ?? 'write';
    if (current === targetLevel) {
      // Turning OFF Read Only or Write defaults back to No Access ON
      if (targetLevel !== 'none') {
        onUpdateRoutePermission(selectedScope, route, 'none');
      }
    } else {
      onUpdateRoutePermission(selectedScope, route, targetLevel);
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
              <ShieldCheck className="h-5 w-5 text-[#681D1C]" />
              Manager Permissions — {activeOutletMeta.label}
            </h1>
            <p className="mt-0.5 text-xs text-[#5A4B46]">
              Configure Manager access (No Access, Read Only, Write) for every
              Jevan Store &amp; outlet option
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onResetOutletPermissions(selectedScope)}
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
          <p className="text-xs font-semibold text-[#5A4B46]">Total Options</p>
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

      {/* Top Filter Bar: 1st Outlet Selection Filter, Section Filter, Search, Quick Set */}
      <section className="jevan-card p-4">
        <div className="flex flex-col lg:flex-row lg:items-end gap-3">
          {/* 1. Outlet Selection Filter (First) */}
          <div className="flex-1 min-w-[200px]">
            <label
              htmlFor="perm-outlet-select"
              className="flex items-center gap-1.5 text-xs font-bold text-[#1F1210] mb-1"
            >
              <Store className="h-3.5 w-3.5 text-[#681D1C]" />
              <span>Select Outlet</span>
            </label>
            <div className="relative">
              <select
                id="perm-outlet-select"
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

          {/* 2. Module / Section Filter */}
          <div className="flex-1 min-w-[200px]">
            <label
              htmlFor="perm-section-select"
              className="block text-xs font-bold text-[#1F1210] mb-1"
            >
              Filter Module Group
            </label>
            <div className="relative">
              <select
                id="perm-section-select"
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
                className="jevan-btn-glass h-9.5 w-full appearance-none rounded-xl px-3 pr-8 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                <option value="all">All Modules ({OUTLET_SIDEBAR_SECTIONS.length})</option>
                {OUTLET_SIDEBAR_SECTIONS.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
            </div>
          </div>

          {/* 3. Search Option */}
          <div className="flex-1 min-w-[200px]">
            <label
              htmlFor="perm-search-input"
              className="block text-xs font-bold text-[#1F1210] mb-1"
            >
              Search Option
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
              <input
                id="perm-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search feature or module..."
                className="jevan-glass-subtle h-9.5 w-full rounded-xl pl-8.5 pr-3 text-xs text-[#1F1210] placeholder:text-[#7F6F69] focus:border-[#681D1C] focus:outline-none"
              />
            </div>
          </div>

          {/* Bulk Quick Actions */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onBulkUpdateOutletPermissions(
                  selectedScope,
                  allRoutesInScope,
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
                onBulkUpdateOutletPermissions(
                  selectedScope,
                  allRoutesInScope,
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
                onBulkUpdateOutletPermissions(
                  selectedScope,
                  allRoutesInScope,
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
                <th className="px-4 py-3.5">Jevan Store / Outlet Option</th>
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
                    No options match &ldquo;{searchQuery}&rdquo;.
                  </td>
                </tr>
              ) : (
                groupedSections.map((sec) => {
                  const SecIcon = sec.icon;
                  const secRoutes = sec.items.map((i) => i.route);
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
                              onBulkUpdateOutletPermissions(
                                selectedScope,
                                secRoutes,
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
                              onBulkUpdateOutletPermissions(
                                selectedScope,
                                secRoutes,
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
                              onBulkUpdateOutletPermissions(
                                selectedScope,
                                secRoutes,
                                'write'
                              )
                            }
                            className="text-[10.5px] font-bold text-[#15965B] hover:underline cursor-pointer"
                          >
                            Set All
                          </button>
                        </td>
                      </tr>

                      {/* Individual Option Rows */}
                      {sec.items.map((item) => {
                        const ItemIcon = item.icon;
                        const level = activeMatrix[item.route] ?? 'write';
                        return (
                          <tr
                            key={item.route}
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
                                  handleToggleOption(item.route, 'none')
                                }
                              />
                            </td>

                            <td className="px-4 py-3 text-center">
                              <OnOffToggleButton
                                isOn={level === 'read'}
                                tone="read"
                                label={`${item.label} Read Only`}
                                onToggle={() =>
                                  handleToggleOption(item.route, 'read')
                                }
                              />
                            </td>

                            <td className="px-4 py-3 text-center">
                              <OnOffToggleButton
                                isOn={level === 'write'}
                                tone="write"
                                label={`${item.label} Write`}
                                onToggle={() =>
                                  handleToggleOption(item.route, 'write')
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
            Permissions apply to Manager sessions for{' '}
            <strong className="text-[#1F1210]">{activeOutletMeta.label}</strong>
            .
          </span>
          <span>
            No Access hides the option • Read Only disables edits • Write grants
            full control
          </span>
        </div>
      </section>
    </div>
  );
};
