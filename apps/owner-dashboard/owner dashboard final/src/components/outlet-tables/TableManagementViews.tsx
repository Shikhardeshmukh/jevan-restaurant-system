import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Download,
  Eye,
  Filter,
  Gift,
  History,
  LayoutGrid,
  Mail,
  Phone,
  Plus,
  Printer,
  QrCode,
  Search,
  User,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { RunningTableItem } from '../../data/dashboardData';
import {
  INITIAL_CANCELLED_AND_REFUNDS_ORDERS,
  INITIAL_KOT_TICKETS,
  INITIAL_NEW_KOT_TICKETS,
  INITIAL_OUTLET_ORDERS,
  KotTicket,
  OutletOrderRecord,
  SpecificOutletId,
  TableReservationRecord,
} from '../../data/outletOperationsData';
import { formatINR, formatIndianDecimal } from '../../utils/format';
import { API_BASE, getToken } from '../../services/api';

/* -------------------------------------------------------------------------- */
/* SHARED HELPERS                                                             */
/* -------------------------------------------------------------------------- */

export interface MergedFloorTable {
  id: string;
  tableName: string;
  zone: string;
  capacity: number;
  serverName?: string;
  qrActive: boolean;
  qrGenerated: boolean;
  liveOrder?: RunningTableItem;
  reservation?: TableReservationRecord;
  status: 'Occupied' | 'Reserved' | 'Available';
}

function buildQrMatrix(seedText: string, size = 15): boolean[][] {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );
  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const border = r === 0 || r === 4 || c === 0 || c === 4;
        const center = r === 2 && c === 2;
        grid[r0 + r][c0 + c] = border || center;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 5);
  drawFinder(size - 5, 0);

  let state = hash >>> 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 6 && c < 6) ||
        (r < 6 && c >= size - 6) ||
        (r >= size - 6 && c < 6);
      if (inFinder) continue;
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      grid[r][c] = (state & 1) === 1;
    }
  }
  return grid;
}

const DeterministicQrSvg: React.FC<{ value: string; size?: number }> = ({
  value,
  size = 96,
}) => {
  const [pngUrl, setPngUrl] = useState<string | null>(null);
  const matrix = useMemo(() => buildQrMatrix(value, 15), [value]);
  const n = matrix.length;

  useEffect(() => {
    const match = value.match(/(?:table=|\/)?([A-Za-z0-9-]+)$/);
    const tableId = (match ? match[1] : 'T01').toUpperCase();
    let active = true;
    fetch(`${API_BASE}/api/tables/${encodeURIComponent(tableId)}/qr`, { headers: { Authorization: `Bearer ${getToken()}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.qr?.pngDataUrl) setPngUrl(data.qr.pngDataUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value]);

  if (pngUrl) {
    return (
      <img
        src={pngUrl}
        width={size}
        height={size}
        alt={`Scannable QR Code for ${value}`}
        className="rounded-lg bg-white p-1 border border-[#681D1C]/15 object-contain"
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${n} ${n}`}
      className="rounded-lg bg-white p-1.5 border border-[#681D1C]/15"
      aria-label={`QR Code for ${value}`}
    >
      {matrix.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width={0.92}
              height={0.92}
              rx={0.12}
              fill="#1F1210"
            />
          ) : null
        )
      )}
    </svg>
  );
};

interface FilterDropdownOption {
  value: string;
  label: string;
}

const TableOptionFilterDropdown: React.FC<{
  value: string;
  options: FilterDropdownOption[];
  onChange: (nextValue: string) => void;
  ariaLabel: string;
}> = ({ value, options, onChange, ariaLabel }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const activeLabel =
    options.find((opt) => opt.value === value)?.label ?? value;

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className="jevan-btn-glass inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[#1F1210] cursor-pointer hover:border-[#681D1C]/35 transition-colors"
      >
        <Filter className="h-3.5 w-3.5 text-[#681D1C]" />
        <span>
          Filter: <strong className="text-[#681D1C]">{activeLabel}</strong>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#7F6F69] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="jevan-glass-popover absolute right-0 mt-2 w-52 rounded-2xl p-1.5 shadow-xl z-40 border border-[#681D1C]/15"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[#681D1C] text-white'
                    : 'text-[#1F1210] hover:bg-[#681D1C]/10'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 1. FLOOR PLAN VIEW (Matches Screenshot 1)                                  */
/* -------------------------------------------------------------------------- */

interface FloorPlanViewProps {
  outletId: SpecificOutletId;
  outletName: string;
  floors: string[];
  tables: MergedFloorTable[];
  onAddFloor: (floorName: string) => void;
  onDeleteFloor: (floorName: string) => void;
  onAddTable: (input: {
    tableName: string;
    zone: string;
    capacity: number;
    serverName?: string;
  }) => void;
  onDeleteTable: (id: string) => void;
  onActionToast: (msg: string) => void;
}

export const FloorPlanView: React.FC<FloorPlanViewProps> = ({
  outletId,
  outletName,
  floors,
  tables,
  onAddFloor,
  onDeleteFloor,
  onAddTable,
  onDeleteTable,
  onActionToast,
}) => {
  const [subTab, setSubTab] = useState<'floors-tables' | 'table-kots'>(
    'floors-tables'
  );
  const [search, setSearch] = useState('');
  const [selectedFloor, setSelectedFloor] = useState<string>('All Floors');
  const [addFloorOpen, setAddFloorOpen] = useState(false);
  const [newFloorName, setNewFloorName] = useState('');
  const [addTableModal, setAddTableModal] = useState<{
    open: boolean;
    defaultFloor: string;
  }>({ open: false, defaultFloor: floors[0] ?? 'Main Hall' });
  const [newTableName, setNewTableName] = useState('');
  const [newTableSeats, setNewTableSeats] = useState('4');
  const [newTableServer, setNewTableServer] = useState('');
  const [newTableFloor, setNewTableFloor] = useState(floors[0] ?? 'Main Hall');
  const [billingTable, setBillingTable] = useState<MergedFloorTable | null>(null);

  const outletKots = useMemo(
    () =>
      [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS].filter(
        (k) => k.outletId === outletId
      ),
    [outletId]
  );

  const visibleFloors = useMemo(() => {
    const base =
      selectedFloor === 'All Floors'
        ? floors
        : floors.filter((f) => f === selectedFloor);
    return base;
  }, [floors, selectedFloor]);

  const filterTableMatch = (tbl: MergedFloorTable) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      tbl.tableName.toLowerCase().includes(q) ||
      tbl.zone.toLowerCase().includes(q) ||
      (tbl.serverName ?? '').toLowerCase().includes(q) ||
      (tbl.liveOrder?.captain ?? '').toLowerCase().includes(q) ||
      (tbl.liveOrder?.itemsSummary ?? '').toLowerCase().includes(q)
    );
  };

  const handleCreateFloor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFloorName.trim()) return;
    onAddFloor(newFloorName.trim());
    setNewFloorName('');
    setAddFloorOpen(false);
  };

  const handleCreateTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableName.trim()) return;
    onAddTable({
      tableName: newTableName.trim(),
      zone: newTableFloor,
      capacity: Math.max(1, Number(newTableSeats) || 4),
      serverName: newTableServer.trim() || undefined,
    });
    setNewTableName('');
    setNewTableSeats('4');
    setNewTableServer('');
    setAddTableModal({ open: false, defaultFloor: floors[0] ?? 'Main Hall' });
  };

  const openAddTableForFloor = (floor: string) => {
    setNewTableFloor(floor);
    setAddTableModal({ open: true, defaultFloor: floor });
  };

  return (
    <div className="space-y-4">
      {/* Top Sub-Tab + Action Bar */}
      <div className="jevan-card p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 pb-3">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setSubTab('floors-tables')}
              className={`pb-1.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer border-b-2 ${
                subTab === 'floors-tables'
                  ? 'border-[#681D1C] text-[#1F1210]'
                  : 'border-transparent text-[#7F6F69] hover:text-[#1F1210]'
              }`}
            >
              Floors &amp; Tables
            </button>
            <button
              type="button"
              onClick={() => setSubTab('table-kots')}
              className={`pb-1.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer border-b-2 ${
                subTab === 'table-kots'
                  ? 'border-[#681D1C] text-[#1F1210]'
                  : 'border-transparent text-[#7F6F69] hover:text-[#1F1210]'
              }`}
            >
              Table KOTs &amp; Dishes
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAddFloorOpen(true)}
              className="jevan-btn-glass inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Floor
            </button>
            <button
              type="button"
              onClick={() => openAddTableForFloor(floors[0] ?? 'Main Hall')}
              className="jevan-btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Table
            </button>
          </div>
        </div>

        {/* Search + Floor Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search table, floor, customer, dish..."
              className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
            />
          </div>

          <TableOptionFilterDropdown
            ariaLabel="Filter tables by floor"
            value={selectedFloor}
            onChange={setSelectedFloor}
            options={['All Floors', ...floors].map((fl) => ({
              value: fl,
              label: fl,
            }))}
          />
        </div>
      </div>

      {subTab === 'floors-tables' ? (
        <div className="space-y-4">
          {visibleFloors.length === 0 ? (
            <div className="jevan-card p-8 text-center text-xs text-[#7F6F69]">
              No floors configured for {outletName}. Click &ldquo;+ Add Floor&rdquo; to create one.
            </div>
          ) : (
            visibleFloors.map((floor) => {
              const floorTables = tables
                .filter((t) => t.zone === floor)
                .filter(filterTableMatch);

              return (
                <div key={floor} className="jevan-card overflow-hidden">
                  {/* Warm Floor Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#EFE7DC]/75 px-4 py-3 border-b border-[#681D1C]/10">
                    <div>
                      <h2 className="font-display text-sm font-bold text-[#1F1210]">
                        {floor}
                      </h2>
                      <p className="text-[11px] text-[#5A4B46]">
                        {floorTables.length} Table{floorTables.length === 1 ? '' : 's'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openAddTableForFloor(floor)}
                        className="jevan-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        Add Table
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteFloor(floor)}
                        className="jevan-btn-glass rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-[#5A4B46] hover:text-[#DC4545] cursor-pointer"
                      >
                        Delete Floor
                      </button>
                    </div>
                  </div>

                  {/* Tables Grid */}
                  <div className="p-4">
                    {floorTables.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#7F6F69]">
                        No tables match your search in {floor}.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
                        {floorTables.map((tbl) => {
                          const displayServer =
                            tbl.liveOrder?.captain ?? tbl.serverName;
                          return (
                            <div
                              key={tbl.id}
                              className="rounded-xl border border-[#681D1C]/14 bg-white/95 p-3 shadow-xs flex flex-col justify-between gap-3 hover:border-[#681D1C]/35 transition-colors"
                            >
                              <div>
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="font-display text-sm font-extrabold text-[#1F1210]">
                                    {tbl.tableName}
                                  </span>
                                  <span className="text-[11px] font-medium text-[#5A4B46] tabular-nums">
                                    {tbl.capacity} Seats
                                  </span>
                                </div>
                                <p
                                  className={`mt-1 truncate text-[11px] ${
                                    displayServer
                                      ? 'font-medium text-[#5A4B46]'
                                      : 'text-[#9A8B84]'
                                  }`}
                                >
                                  {displayServer ?? 'No server'}
                                </p>
                              </div>

                              <div className="flex items-center justify-between border-t border-[#681D1C]/10 pt-2 text-[11px]">
                                <button
                                  type="button"
                                  onClick={() => setBillingTable(tbl)}
                                  className="font-bold text-[#1F1210] hover:text-[#681D1C] cursor-pointer"
                                >
                                  Billing
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteTable(tbl.id)}
                                  className="font-medium text-[#9A8B84] hover:text-[#DC4545] cursor-pointer"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Table KOTs & Dishes Tab */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {tables
            .filter((t) => selectedFloor === 'All Floors' || t.zone === selectedFloor)
            .filter((t) => t.liveOrder || outletKots.some((k) => k.tableOrChannel.toLowerCase().includes(t.tableName.toLowerCase())))
            .filter(filterTableMatch)
            .map((tbl) => {
              const matchingKots = outletKots.filter((k) =>
                k.tableOrChannel.toLowerCase().includes(tbl.tableName.toLowerCase())
              );
              return (
                <div key={tbl.id} className="jevan-card p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[10.5px] font-bold text-[#681D1C]">
                        {tbl.zone}
                      </span>
                      <h3 className="mt-1 font-display text-base font-bold text-[#1F1210]">
                        Table {tbl.tableName}
                      </h3>
                    </div>
                    {tbl.liveOrder && (
                      <span className="font-display text-sm font-extrabold text-[#681D1C] tabular-nums">
                        {formatINR(tbl.liveOrder.amount)}
                      </span>
                    )}
                  </div>

                  {tbl.liveOrder && (
                    <div className="jevan-glass-subtle rounded-xl p-2.5 text-xs space-y-1">
                      <p className="font-semibold text-[#1F1210]">
                        Server: {tbl.liveOrder.captain} • {tbl.liveOrder.guests} Guests
                      </p>
                      <p className="text-[11px] text-[#5A4B46]">
                        {tbl.liveOrder.itemsSummary}
                      </p>
                      <p className="text-[10.5px] text-[#7F6F69]">
                        {tbl.liveOrder.kotCount} KOT(s) • {tbl.liveOrder.minutesLapsed} mins elapsed
                      </p>
                    </div>
                  )}

                  {matchingKots.map((kot) => (
                    <div
                      key={kot.id}
                      className="rounded-xl border border-[#681D1C]/12 bg-white p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#681D1C]">{kot.kotNo}</span>
                        <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#B45309]">
                          {kot.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5A4B46]">
                        {kot.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                      </p>
                    </div>
                  ))}

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => setBillingTable(tbl)}
                      className="jevan-btn-primary rounded-xl px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                    >
                      Open Billing
                    </button>
                  </div>
                </div>
              );
            })}

          {tables.filter(
            (t) =>
              (selectedFloor === 'All Floors' || t.zone === selectedFloor) &&
              (t.liveOrder ||
                outletKots.some((k) =>
                  k.tableOrChannel
                    .toLowerCase()
                    .includes(t.tableName.toLowerCase())
                ))
          ).length === 0 && (
            <div className="jevan-card col-span-full p-8 text-center text-xs text-[#7F6F69]">
              No active KOTs or dishes running on the selected floor.
            </div>
          )}
        </div>
      )}

      {/* Add Floor Modal */}
      {addFloorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setAddFloorOpen(false)}
        >
          <form
            onSubmit={handleCreateFloor}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-sm rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Add New Floor — {outletName}
              </h2>
              <button
                type="button"
                onClick={() => setAddFloorOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5A4B46] mb-1">
                Floor / Section Name
              </label>
              <input
                type="text"
                required
                value={newFloorName}
                onChange={(e) => setNewFloorName(e.target.value)}
                placeholder="e.g. Rooftop Lounge"
                className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 text-xs font-semibold text-[#1F1210]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddFloorOpen(false)}
                className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Create Floor
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Table Modal */}
      {addTableModal.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() =>
            setAddTableModal({ open: false, defaultFloor: floors[0] ?? 'Main Hall' })
          }
        >
          <form
            onSubmit={handleCreateTable}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Add Table — {outletName}
              </h2>
              <button
                type="button"
                onClick={() =>
                  setAddTableModal({
                    open: false,
                    defaultFloor: floors[0] ?? 'Main Hall',
                  })
                }
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Floor
                </label>
                <select
                  value={newTableFloor}
                  onChange={(e) => setNewTableFloor(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
                >
                  {floors.map((fl) => (
                    <option key={fl} value={fl}>
                      {fl}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Table Name / Code
                  </label>
                  <input
                    type="text"
                    required
                    value={newTableName}
                    onChange={(e) => setNewTableName(e.target.value)}
                    placeholder="e.g. T-08"
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Seats
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={newTableSeats}
                    onChange={(e) => setNewTableSeats(e.target.value)}
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Assigned Server (Optional)
                </label>
                <input
                  type="text"
                  value={newTableServer}
                  onChange={(e) => setNewTableServer(e.target.value)}
                  placeholder="e.g. Ramesh K."
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  setAddTableModal({
                    open: false,
                    defaultFloor: floors[0] ?? 'Main Hall',
                  })
                }
                className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Save Table
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table Billing Modal */}
      {billingTable && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setBillingTable(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-[#681D1C]">
                  {billingTable.zone} • {billingTable.capacity} Seats
                </p>
                <h2 className="font-display text-lg font-bold text-[#1F1210]">
                  Table {billingTable.tableName} — Billing
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBillingTable(null)}
                className="jevan-btn-glass rounded-lg p-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {billingTable.liveOrder ? (
              <div className="space-y-3 text-xs">
                <div className="jevan-glass-subtle rounded-xl p-3 space-y-1">
                  <p>
                    <span className="text-[#5A4B46]">Captain:</span>{' '}
                    <strong>{billingTable.liveOrder.captain}</strong>
                  </p>
                  <p>
                    <span className="text-[#5A4B46]">Guests:</span>{' '}
                    <strong>{billingTable.liveOrder.guests}</strong> • Elapsed:{' '}
                    <strong>{billingTable.liveOrder.minutesLapsed} mins</strong>
                  </p>
                  <p className="text-[#5A4B46]">
                    Items: {billingTable.liveOrder.itemsSummary}
                  </p>
                </div>
                <div className="flex justify-between border-t border-[#681D1C]/12 pt-3 text-sm font-extrabold text-[#1F1210]">
                  <span>Running Bill Total</span>
                  <span className="text-[#681D1C] tabular-nums">
                    {formatINR(billingTable.liveOrder.amount)}
                  </span>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onActionToast(
                        `Printed bill for Table ${billingTable.tableName}.`
                      );
                      setBillingTable(null);
                    }}
                    className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print Bill
                  </button>
                </div>
              </div>
            ) : (
              <div className="jevan-glass-subtle rounded-xl p-4 text-center text-xs text-[#5A4B46]">
                No active KOT or open bill on Table {billingTable.tableName}. Status:{' '}
                <strong>{billingTable.status}</strong>.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. TABLE STATUS VIEW (Live Status + Table History)                         */
/* -------------------------------------------------------------------------- */

interface TableHistoryRecord {
  id: string;
  tableLabel: string;
  floorLabel: string;
  orderNo: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  channel: string;
  paymentMode: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  status: string;
  itemsSummary: string;
  kots: KotTicket[];
}

interface TableStatusViewProps {
  outletId: SpecificOutletId;
  outletName: string;
  tables: MergedFloorTable[];
  onActionToast: (msg: string) => void;
}

export const TableStatusView: React.FC<TableStatusViewProps> = ({
  outletId,
  outletName,
  tables,
  onActionToast,
}) => {
  const [mode, setMode] = useState<'live' | 'history'>('live');
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Occupied' | 'Available' | 'Reserved'
  >('All');
  const [selectedTable, setSelectedTable] = useState<MergedFloorTable | null>(
    null
  );
  const [historySearch, setHistorySearch] = useState('');
  const [selectedHistory, setSelectedHistory] =
    useState<TableHistoryRecord | null>(null);

  const outletKots = useMemo(
    () =>
      [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS].filter(
        (k) => k.outletId === outletId
      ),
    [outletId]
  );

  const liveCounts = useMemo(
    () => ({
      all: tables.length,
      occupied: tables.filter((t) => t.status === 'Occupied').length,
      available: tables.filter((t) => t.status === 'Available').length,
      reserved: tables.filter((t) => t.status === 'Reserved').length,
    }),
    [tables]
  );

  const filteredLiveTables = useMemo(
    () =>
      tables.filter(
        (t) => statusFilter === 'All' || t.status === statusFilter
      ),
    [tables, statusFilter]
  );

  const historyRecords: TableHistoryRecord[] = useMemo(() => {
    const orders: OutletOrderRecord[] = [
      ...INITIAL_OUTLET_ORDERS,
      ...INITIAL_CANCELLED_AND_REFUNDS_ORDERS,
    ].filter((o) => o.outletId === outletId && o.channel === 'Dine In');

    return orders.map((ord) => {
      const matchedTable = tables.find((t) =>
        ord.tableOrRef.toLowerCase().includes(t.tableName.toLowerCase())
      );
      const matchedKots = outletKots.filter(
        (k) =>
          k.orderNo === ord.billNo ||
          (matchedTable &&
            k.tableOrChannel
              .toLowerCase()
              .includes(matchedTable.tableName.toLowerCase()))
      );
      return {
        id: ord.id,
        tableLabel: matchedTable ? `Table ${matchedTable.tableName}` : ord.tableOrRef,
        floorLabel: matchedTable?.zone ?? 'Dining Floor',
        orderNo: ord.billNo,
        createdAt: ord.createdAt,
        customerName: ord.customerName,
        customerPhone: ord.customerPhone,
        channel: ord.channel,
        paymentMode: ord.paymentMode,
        subtotal: ord.subtotal,
        tax: ord.tax,
        discount: ord.discount,
        total: ord.total,
        status: ord.status,
        itemsSummary: ord.itemsSummary,
        kots: matchedKots,
      };
    });
  }, [outletId, tables, outletKots]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return historyRecords;
    return historyRecords.filter(
      (h) =>
        h.tableLabel.toLowerCase().includes(q) ||
        h.orderNo.toLowerCase().includes(q) ||
        h.customerName.toLowerCase().includes(q) ||
        h.customerPhone.toLowerCase().includes(q) ||
        h.itemsSummary.toLowerCase().includes(q)
    );
  }, [historyRecords, historySearch]);

  return (
    <div className="space-y-4">
      {/* Two-Option Mode Switcher */}
      <div className="jevan-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="jevan-glass-subtle inline-flex rounded-xl p-1 gap-1">
          <button
            type="button"
            onClick={() => setMode('live')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              mode === 'live'
                ? 'jevan-btn-primary'
                : 'text-[#5A4B46] hover:text-[#1F1210]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Live Table Status
          </button>
          <button
            type="button"
            onClick={() => setMode('history')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              mode === 'history'
                ? 'jevan-btn-primary'
                : 'text-[#5A4B46] hover:text-[#1F1210]'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Table History
          </button>
        </div>

        {mode === 'live' ? (
          <TableOptionFilterDropdown
            ariaLabel="Filter tables by live status"
            value={statusFilter}
            onChange={(val) =>
              setStatusFilter(
                val as 'All' | 'Occupied' | 'Available' | 'Reserved'
              )
            }
            options={[
              { value: 'All', label: `All (${liveCounts.all})` },
              { value: 'Occupied', label: `Occupied (${liveCounts.occupied})` },
              {
                value: 'Available',
                label: `Available (${liveCounts.available})`,
              },
              { value: 'Reserved', label: `Reserved (${liveCounts.reserved})` },
            ]}
          />
        ) : (
          <div className="relative min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search table, bill no, customer, dish..."
              className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
            />
          </div>
        )}
      </div>

      {mode === 'live' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredLiveTables.map((tbl) => (
            <button
              key={tbl.id}
              type="button"
              onClick={() => setSelectedTable(tbl)}
              className="jevan-card jevan-card-hover p-4 text-left space-y-2.5 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[10.5px] font-bold text-[#681D1C]">
                    {tbl.zone}
                  </span>
                  <h3 className="mt-1 font-display text-base font-bold text-[#1F1210]">
                    Table {tbl.tableName} ({tbl.capacity} Seats)
                  </h3>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    tbl.status === 'Occupied'
                      ? 'bg-[#FEF3C7] text-[#B45309]'
                      : tbl.status === 'Reserved'
                      ? 'bg-[#E0E7FF] text-[#3730A3]'
                      : 'bg-[#E6F6EE] text-[#15965B]'
                  }`}
                >
                  {tbl.status}
                </span>
              </div>

              {tbl.liveOrder ? (
                <div className="jevan-glass-subtle rounded-xl p-2.5 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#5A4B46]">
                      Captain: {tbl.liveOrder.captain}
                    </span>
                    <strong className="text-[#681D1C] tabular-nums">
                      {formatINR(tbl.liveOrder.amount)}
                    </strong>
                  </div>
                  <p className="text-[11px] text-[#7F6F69] truncate">
                    {tbl.liveOrder.guests} guests • {tbl.liveOrder.minutesLapsed} mins elapsed
                  </p>
                </div>
              ) : tbl.reservation ? (
                <div className="jevan-glass-subtle rounded-xl p-2.5 text-xs space-y-1">
                  <p className="font-semibold text-[#1F1210] truncate">
                    Reserved: {tbl.reservation.guestName}
                  </p>
                  <p className="text-[11px] text-[#5A4B46]">
                    {tbl.reservation.partySize} guests • {tbl.reservation.slotTime}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[#7F6F69]">
                  Click to view table details &amp; seating status.
                </p>
              )}
            </button>
          ))}
        </div>
      ) : (
        /* Table History Mode */
        <div className="jevan-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                  <th className="px-4 py-3">Table &amp; Floor</th>
                  <th className="px-4 py-3">Bill / KOTs</th>
                  <th className="px-4 py-3">Customer Details</th>
                  <th className="px-4 py-3">Ordered Dishes</th>
                  <th className="px-4 py-3">Payment &amp; Status</th>
                  <th className="px-4 py-3 text-right">Bill Total</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#681D1C]/10">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#7F6F69]">
                      No table history records match your search for {outletName}.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((row) => (
                    <tr key={row.id} className="hover:bg-[#FBF7F1]/80">
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#1F1210]">{row.tableLabel}</p>
                        <p className="text-[11px] text-[#7F6F69]">{row.floorLabel}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#681D1C]">#{row.orderNo}</p>
                        <p className="text-[11px] text-[#5A4B46]">{row.createdAt}</p>
                        {row.kots.length > 0 && (
                          <p className="text-[10.5px] font-semibold text-[#B45309]">
                            {row.kots.map((k) => k.kotNo).join(', ')}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1F1210]">
                          {row.customerName}
                        </p>
                        <p className="text-[11px] text-[#7F6F69]">
                          {row.customerPhone || '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3 max-w-[230px]">
                        <p className="truncate text-[#5A4B46]" title={row.itemsSummary}>
                          {row.itemsSummary}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1F1210]">{row.paymentMode}</p>
                        <span
                          className={`mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                            row.status === 'Completed'
                              ? 'bg-[#E6F6EE] text-[#15965B]'
                              : row.status === 'Cancelled'
                              ? 'bg-[#FEE2E2] text-[#DC4545]'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-[#1F1210]">
                        {formatINR(row.total)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedHistory(row)}
                          className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Click-on-Table Detail Modal */}
      {selectedTable && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setSelectedTable(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-[#681D1C]">
                  {selectedTable.zone} • {selectedTable.capacity} Seats
                </p>
                <h2 className="font-display text-lg font-bold text-[#1F1210]">
                  Table {selectedTable.tableName} Details
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTable(null)}
                className="jevan-btn-glass rounded-lg p-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#F8F3EB] px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-[#5A4B46]">Current Status</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-bold ${
                  selectedTable.status === 'Occupied'
                    ? 'bg-[#FEF3C7] text-[#B45309]'
                    : selectedTable.status === 'Reserved'
                    ? 'bg-[#E0E7FF] text-[#3730A3]'
                    : 'bg-[#E6F6EE] text-[#15965B]'
                }`}
              >
                {selectedTable.status}
              </span>
            </div>

            {selectedTable.liveOrder && (
              <div className="jevan-glass-subtle rounded-xl p-3.5 text-xs space-y-1.5">
                <p className="font-bold text-[#681D1C]">Active Dining Session</p>
                <p>
                  <span className="text-[#5A4B46]">Server / Captain:</span>{' '}
                  <strong>{selectedTable.liveOrder.captain}</strong>
                </p>
                <p>
                  <span className="text-[#5A4B46]">Guests Seated:</span>{' '}
                  <strong>{selectedTable.liveOrder.guests}</strong> • Duration:{' '}
                  <strong>{selectedTable.liveOrder.minutesLapsed} mins</strong>
                </p>
                <p>
                  <span className="text-[#5A4B46]">Active KOTs:</span>{' '}
                  <strong>{selectedTable.liveOrder.kotCount}</strong>
                </p>
                <p className="text-[#5A4B46]">
                  Dishes: {selectedTable.liveOrder.itemsSummary}
                </p>
                <div className="flex justify-between border-t border-[#681D1C]/10 pt-2 font-bold text-[#1F1210]">
                  <span>Running Bill</span>
                  <span className="text-[#681D1C] tabular-nums">
                    {formatINR(selectedTable.liveOrder.amount)}
                  </span>
                </div>
              </div>
            )}

            {selectedTable.reservation && (
              <div className="jevan-glass-subtle rounded-xl p-3.5 text-xs space-y-1.5">
                <p className="font-bold text-[#3730A3]">Upcoming / Seated Reservation</p>
                <p>
                  <span className="text-[#5A4B46]">Guest:</span>{' '}
                  <strong>{selectedTable.reservation.guestName}</strong> (
                  {selectedTable.reservation.phone})
                </p>
                <p>
                  <span className="text-[#5A4B46]">Party &amp; Slot:</span>{' '}
                  {selectedTable.reservation.partySize} guests •{' '}
                  {selectedTable.reservation.slotTime}
                </p>
                {selectedTable.reservation.occasion && (
                  <p>
                    <span className="text-[#5A4B46]">Occasion:</span>{' '}
                    {selectedTable.reservation.occasion}
                  </p>
                )}
              </div>
            )}

            {!selectedTable.liveOrder && !selectedTable.reservation && (
              <div className="jevan-glass-subtle rounded-xl p-3.5 text-xs text-[#5A4B46]">
                Table {selectedTable.tableName} is clean and available for walk-in
                or reservation seating. Server assigned:{' '}
                <strong>{selectedTable.serverName ?? 'Unassigned'}</strong>.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full Table History (KOT + Customer + Bill) Modal */}
      {selectedHistory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setSelectedHistory(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-lg rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-[#681D1C]">
                  {selectedHistory.tableLabel} ({selectedHistory.floorLabel}) • Bill #
                  {selectedHistory.orderNo}
                </p>
                <h2 className="font-display text-lg font-bold text-[#1F1210]">
                  Complete Table Order &amp; Bill Details
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHistory(null)}
                className="jevan-btn-glass rounded-lg p-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="jevan-glass-subtle rounded-xl p-3.5 text-xs space-y-1.5">
              <p className="font-bold text-[#1F1210]">Customer Information</p>
              <p>
                <span className="text-[#5A4B46]">Name:</span>{' '}
                <strong>{selectedHistory.customerName || 'Walk-in Guest'}</strong>
              </p>
              <p>
                <span className="text-[#5A4B46]">Phone:</span>{' '}
                {selectedHistory.customerPhone || 'Not provided'}
              </p>
              <p>
                <span className="text-[#5A4B46]">Timestamp:</span>{' '}
                {selectedHistory.createdAt}
              </p>
            </div>

            <div className="jevan-glass-subtle rounded-xl p-3.5 text-xs space-y-2">
              <p className="font-bold text-[#1F1210]">Ordering KOTs &amp; Items</p>
              <p className="text-[#5A4B46]">{selectedHistory.itemsSummary}</p>
              {selectedHistory.kots.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-[#681D1C]/10">
                  {selectedHistory.kots.map((kot) => (
                    <div key={kot.id} className="flex justify-between text-[11px]">
                      <span className="font-semibold text-[#681D1C]">
                        {kot.kotNo} ({kot.station}) — Captain {kot.captain}
                      </span>
                      <span className="text-[#5A4B46]">{kot.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1 text-xs border-t border-[#681D1C]/12 pt-3">
              <div className="flex justify-between text-[#5A4B46]">
                <span>Net Amount</span>
                <span className="tabular-nums">
                  ₹{formatIndianDecimal(selectedHistory.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#5A4B46]">
                <span>Tax (GST)</span>
                <span className="tabular-nums">
                  ₹{formatIndianDecimal(selectedHistory.tax)}
                </span>
              </div>
              <div className="flex justify-between text-[#15965B]">
                <span>Discount</span>
                <span className="tabular-nums">
                  (₹{formatIndianDecimal(selectedHistory.discount)})
                </span>
              </div>
              <div className="flex justify-between border-t border-[#681D1C]/10 pt-1.5 text-sm font-bold text-[#1F1210]">
                <span>Grand Total ({selectedHistory.paymentMode})</span>
                <span className="text-[#681D1C] tabular-nums">
                  ₹{formatIndianDecimal(selectedHistory.total)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onActionToast(`Reprinted Bill #${selectedHistory.orderNo}.`);
                  setSelectedHistory(null);
                }}
                className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Reprint Bill
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. RESERVATIONS REGISTRY VIEW (Matches Screenshot 2)                       */
/* -------------------------------------------------------------------------- */

interface ReservationsRegistryViewProps {
  outletId: SpecificOutletId;
  outletName: string;
  tables: MergedFloorTable[];
  reservations: TableReservationRecord[];
  onSeatReservation: (id: string) => void;
  onChangeAllotment: (id: string, tableAssigned: string) => void;
}

export const ReservationsRegistryView: React.FC<
  ReservationsRegistryViewProps
> = ({
  outletName,
  tables,
  reservations,
  onSeatReservation,
  onChangeAllotment,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Confirmed' | 'Seated' | 'Cancelled'
  >('All');
  const [detailTarget, setDetailTarget] =
    useState<TableReservationRecord | null>(null);
  const [allotTarget, setAllotTarget] =
    useState<TableReservationRecord | null>(null);
  const [selectedAllotTable, setSelectedAllotTable] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reservations.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (
        q &&
        !r.guestName.toLowerCase().includes(q) &&
        !r.phone.toLowerCase().includes(q) &&
        !r.tableAssigned.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [reservations, search, statusFilter]);

  const splitSlot = (slot: string) => {
    const idx = slot.indexOf(',');
    if (idx === -1) return { datePart: 'Today', timePart: slot };
    return {
      datePart: slot.slice(0, idx).trim(),
      timePart: slot.slice(idx + 1).trim(),
    };
  };

  const splitTable = (assigned: string) => {
    const m = assigned.match(/^(.+?)\s*\(([^)]+)\)$/);
    if (!m) return { tableCode: assigned, floorName: 'Dining Hall' };
    return { tableCode: m[1].trim(), floorName: m[2].trim() };
  };

  return (
    <div className="space-y-4">
      <div className="jevan-card overflow-hidden">
        {/* Top Registry Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 px-4 py-3.5 sm:px-5">
          <h2 className="font-display text-base sm:text-lg font-bold text-[#1F1210]">
            Table Reservations Registry
          </h2>
        </div>

        {/* Search + Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 px-4 py-3 sm:px-5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, phone or table..."
              className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
            />
          </div>

          <div className="relative inline-flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-[#681D1C]" />
            <select
              aria-label="Filter reservations by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as 'All' | 'Confirmed' | 'Seated' | 'Cancelled'
                )
              }
              className="jevan-btn-glass rounded-xl px-3 py-1.5 text-xs font-semibold text-[#1F1210] cursor-pointer focus:outline-none"
            >
              <option value="All">Filter: All</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Seated">Seated</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Reservations Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/70 text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">Customer Details</th>
                <th className="px-4 py-3">Guests</th>
                <th className="px-4 py-3">Date &amp; Time Slot</th>
                <th className="px-4 py-3">Allotted Table</th>
                <th className="px-4 py-3">Occasion &amp; Special Notes</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#7F6F69]">
                    No reservations match your filters for {outletName}.
                  </td>
                </tr>
              ) : (
                filtered.map((res) => {
                  const { datePart, timePart } = splitSlot(res.slotTime);
                  const { tableCode, floorName } = splitTable(res.tableAssigned);
                  return (
                    <tr key={res.id} className="hover:bg-[#FBF7F1]/80 align-top">
                      <td className="px-4 py-3.5 space-y-0.5">
                        <p className="font-bold text-[#1F1210] flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 text-[#7F6F69]" />
                          {res.guestName}
                        </p>
                        <p className="text-[11px] text-[#5A4B46] flex items-center gap-1.5">
                          <Phone className="h-3 w-3 text-[#7F6F69]" />
                          {res.phone}
                        </p>
                        {res.email && (
                          <p className="text-[11px] text-[#7F6F69] flex items-center gap-1.5">
                            <Mail className="h-3 w-3" />
                            {res.email}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 font-semibold text-[#1F1210]">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-[#7F6F69]" />
                          {res.partySize} Guests
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#1F1210] flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#681D1C]" />
                          {timePart}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#7F6F69]">
                          {datePart}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[11px] font-bold text-[#681D1C]">
                            Table {tableCode}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setAllotTarget(res);
                              setSelectedAllotTable(res.tableAssigned);
                            }}
                            className="text-[11px] font-semibold text-[#5A4B46] hover:text-[#681D1C] cursor-pointer"
                          >
                            Change Allotment
                          </button>
                        </div>
                        <p className="mt-1 text-[11px] text-[#7F6F69]">
                          {floorName}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 max-w-[260px]">
                        <p className="font-semibold text-[#681D1C] flex items-center gap-1">
                          <Gift className="h-3.5 w-3.5 shrink-0" />
                          {res.occasion ?? 'Dining Reservation'}
                        </p>
                        {res.notes && (
                          <p className="mt-0.5 truncate text-[11px] text-[#5A4B46]">
                            {res.notes}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            res.status === 'Seated'
                              ? 'bg-[#E0E7FF] text-[#3730A3]'
                              : res.status === 'Cancelled'
                              ? 'bg-[#FEE2E2] text-[#DC4545]'
                              : 'bg-[#E6F6EE] text-[#15965B]'
                          }`}
                        >
                          {res.status}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailTarget(res)}
                            className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            <Eye className="h-3 w-3" />
                            Details
                          </button>
                          {res.status === 'Confirmed' && (
                            <button
                              type="button"
                              onClick={() => onSeatReservation(res.id)}
                              className="jevan-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                            >
                              <Utensils className="h-3 w-3" />
                              Seat
                            </button>
                          )}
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

      {/* Change Allotment Modal */}
      {allotTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setAllotTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-sm rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Change Table Allotment
              </h2>
              <button
                type="button"
                onClick={() => setAllotTarget(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="text-xs space-y-2">
              <p className="text-[#5A4B46]">
                Guest: <strong>{allotTarget.guestName}</strong> (
                {allotTarget.partySize} pax)
              </p>
              <select
                value={selectedAllotTable}
                onChange={(e) => setSelectedAllotTable(e.target.value)}
                className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
              >
                {tables.map((t) => (
                  <option key={t.id} value={`${t.tableName} (${t.zone})`}>
                    Table {t.tableName} ({t.zone}) — {t.capacity} Seats
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAllotTarget(null)}
                className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeAllotment(allotTarget.id, selectedAllotTable);
                  setAllotTarget(null);
                }}
                className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Update Table
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reservation Details Modal */}
      {detailTarget && (() => {
        const { datePart, timePart } = splitSlot(detailTarget.slotTime);
        const { tableCode, floorName } = splitTable(detailTarget.tableAssigned);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
            onClick={() => setDetailTarget(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="jevan-glass-popover w-full max-w-2xl overflow-hidden rounded-2xl shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#EFE7DC]/80 px-5 py-3.5">
                <h2 className="flex items-center gap-2 font-display text-sm sm:text-base font-bold text-[#1F1210]">
                  <Calendar className="h-4 w-4 text-[#681D1C]" />
                  <span>Reservation Details ({detailTarget.guestName})</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  aria-label="Close reservation details"
                  className="rounded-lg p-1 text-[#5A4B46] hover:bg-[#681D1C]/10 hover:text-[#1F1210] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="space-y-3.5 p-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Customer Details Card */}
                  <div className="rounded-xl border border-[#681D1C]/12 bg-white/95 p-4 space-y-2 text-xs">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#7F6F69]">
                      CUSTOMER DETAILS
                    </p>
                    <p className="text-sm font-bold text-[#1F1210]">
                      {detailTarget.guestName}
                    </p>
                    <p className="flex items-center gap-1.5 text-[#5A4B46]">
                      <Phone className="h-3.5 w-3.5 text-[#7F6F69]" />
                      <span>{detailTarget.phone}</span>
                    </p>
                    <p className="flex items-center gap-1.5 text-[#5A4B46]">
                      <Mail className="h-3.5 w-3.5 text-[#7F6F69]" />
                      <span>{detailTarget.email ?? 'Not provided'}</span>
                    </p>
                    <p className="pt-0.5 text-[#5A4B46]">
                      Booking Source:{' '}
                      <strong className="text-[#1F1210]">
                        {detailTarget.bookingSource ?? 'Phone Booking'}
                      </strong>
                    </p>
                  </div>

                  {/* Allotted Seating Card */}
                  <div className="rounded-xl border border-[#681D1C]/12 bg-white/95 p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#7F6F69]">
                        ALLOTTED SEATING
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setAllotTarget(detailTarget);
                          setSelectedAllotTable(detailTarget.tableAssigned);
                          setDetailTarget(null);
                        }}
                        className="text-[11px] font-bold text-[#681D1C] hover:underline cursor-pointer"
                      >
                        Re-Allot Table
                      </button>
                    </div>

                    <div className="pt-0.5">
                      <span className="inline-block rounded-lg border border-[#681D1C]/20 bg-[#FAF6F0] px-2.5 py-1 text-xs font-bold text-[#681D1C]">
                        Table {tableCode}
                      </span>
                    </div>

                    <p className="text-[#5A4B46]">Floor: {floorName}</p>
                    <p className="flex items-center gap-1.5 font-semibold text-[#1F1210]">
                      <Clock className="h-3.5 w-3.5 text-[#681D1C]" />
                      <span>
                        {timePart} ({datePart})
                      </span>
                    </p>
                    <p className="text-[#5A4B46]">
                      Party Size:{' '}
                      <strong className="text-[#1F1210]">
                        {detailTarget.partySize} Guests
                      </strong>
                    </p>
                  </div>
                </div>

                {/* Occasion, Advance Deposit & Notes Card */}
                <div className="rounded-xl border border-[#681D1C]/12 bg-white/95 p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#5A4B46]">
                      Occasion:
                    </span>
                    <span className="rounded-lg border border-[#D97706]/30 bg-[#FEF3C7]/75 px-2.5 py-0.5 text-[11px] font-bold text-[#92400E]">
                      {detailTarget.occasion ?? 'Dining Reservation'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#5A4B46]">
                      Advance Deposit Paid:
                    </span>
                    <span className="font-bold tabular-nums text-[#15965B]">
                      ₹{(detailTarget.advanceDeposit ?? 0).toFixed(2)}
                    </span>
                  </div>

                  <div className="border-t border-[#681D1C]/10 pt-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#7F6F69]">
                      SPECIAL SEATING / FOOD NOTES
                    </p>
                    <div className="mt-2 rounded-lg border border-[#681D1C]/12 bg-[#FAF6F0]/80 px-3 py-2 text-xs italic text-[#1F1210]">
                      &ldquo;
                      {detailTarget.notes ??
                        'No special seating or food notes provided.'}
                      &rdquo;
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="border-t border-[#681D1C]/12 px-5 py-3.5 flex justify-start">
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className="jevan-btn-glass rounded-xl px-4 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. QR CODE MANAGEMENT VIEW (Floor-wise + Generate QR button per table)     */
/* -------------------------------------------------------------------------- */

interface QrCodeManagementViewProps {
  outletId: SpecificOutletId;
  outletName: string;
  floors: string[];
  tables: MergedFloorTable[];
  onGenerateQr: (tableId: string) => void;
  onToggleQrActive: (tableId: string) => void;
  onGenerateAllFloorQr: (floorName: string) => void;
  onActionToast: (msg: string) => void;
}

export const QrCodeManagementView: React.FC<QrCodeManagementViewProps> = ({
  outletId,
  outletName,
  floors,
  tables,
  onGenerateQr,
  onToggleQrActive,
  onGenerateAllFloorQr,
  onActionToast,
}) => {
  return (
    <div className="space-y-4">
      {floors.map((floor) => {
        const floorTables = tables.filter((t) => t.zone === floor);
        if (floorTables.length === 0) return null;

        return (
          <div key={floor} className="jevan-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#EFE7DC]/75 px-4 py-3 border-b border-[#681D1C]/10">
              <div>
                <h2 className="font-display text-sm font-bold text-[#1F1210]">
                  {floor}
                </h2>
                <p className="text-[11px] text-[#5A4B46]">
                  {floorTables.length} Table{floorTables.length === 1 ? '' : 's'} •
                  Self-Order QR Menu
                </p>
              </div>
              <button
                type="button"
                onClick={() => onGenerateAllFloorQr(floor)}
                className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
              >
                <QrCode className="h-3.5 w-3.5" />
                Generate All {floor} QRs
              </button>
            </div>

            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
              {floorTables.map((tbl) => (
                <div
                  key={tbl.id}
                  className="rounded-2xl border border-[#681D1C]/14 bg-white/95 p-4 flex flex-col items-center text-center gap-3 shadow-xs"
                >
                  <div className="flex w-full items-center justify-between text-[11px]">
                    <span className="font-bold text-[#1F1210]">
                      Table {tbl.tableName}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        tbl.qrGenerated && tbl.qrActive
                          ? 'bg-[#E6F6EE] text-[#15965B]'
                          : tbl.qrGenerated
                          ? 'bg-[#FEF3C7] text-[#B45309]'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {tbl.qrGenerated
                        ? tbl.qrActive
                          ? 'QR Active'
                          : 'Paused'
                        : 'Not Generated'}
                    </span>
                  </div>

                  {tbl.qrGenerated ? (
                    <DeterministicQrSvg
                      value={`https://jevanpos.in/qr/${outletId}/${tbl.tableName}`}
                      size={92}
                    />
                  ) : (
                    <div className="flex h-[92px] w-[92px] flex-col items-center justify-center rounded-xl border border-dashed border-[#681D1C]/25 bg-[#F8F3EB] text-[#7F6F69]">
                      <QrCode className="h-8 w-8 opacity-50" />
                      <span className="mt-1 text-[10px]">No QR yet</span>
                    </div>
                  )}

                  <div className="text-[11px] text-[#5A4B46]">
                    {tbl.capacity} Seats • {tbl.zone}
                  </div>

                  <div className="w-full space-y-1.5">
                    <button
                      type="button"
                      onClick={() => onGenerateQr(tbl.id)}
                      className="jevan-btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-semibold cursor-pointer"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      {tbl.qrGenerated ? 'Regenerate QR' : 'Generate QR'}
                    </button>

                    {tbl.qrGenerated && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleQrActive(tbl.id)}
                          className="jevan-btn-glass rounded-lg py-1 text-[10.5px] font-semibold cursor-pointer"
                        >
                          {tbl.qrActive ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onActionToast(
                              `Downloaded QR poster for Table ${tbl.tableName} (${outletName}).`
                            )
                          }
                          className="jevan-btn-glass inline-flex items-center justify-center gap-1 rounded-lg py-1 text-[10.5px] font-semibold cursor-pointer"
                        >
                          <Download className="h-3 w-3" />
                          Save
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
