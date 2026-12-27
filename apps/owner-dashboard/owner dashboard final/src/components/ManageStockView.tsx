import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileSpreadsheet,
  LayoutGrid,
  MessageSquarePlus,
  RotateCcw,
  Search,
  Star,
  Upload,
  X,
} from 'lucide-react';
import {
  INITIAL_MANAGE_STOCK_ITEMS,
  MANAGE_STOCK_CATEGORIES,
  StoreManageStockItem,
} from '../data/jevanStoreData';

export type ManageStockMode = 'available' | 'closing';

interface ManageStockViewProps {
  mode: ManageStockMode;
  onActionToast: (msg: string) => void;
}

interface StockEntryDraft {
  primary: string;
  sub: string;
  note?: string;
}

interface HistoryLogEntry {
  id: string;
  timestamp: string;
  mode: ManageStockMode;
  itemsUpdated: number;
  summary: string;
}

export const ManageStockView: React.FC<ManageStockViewProps> = ({
  mode,
  onActionToast,
}) => {
  const isAvailable = mode === 'available';

  // Stateful stock balances so Quick Save / Review Save persists cleanly in session
  const [items, setItems] = useState<StoreManageStockItem[]>(INITIAL_MANAGE_STOCK_ITEMS);
  const [activeTab, setActiveTab] = useState<'entry' | 'import'>('entry');
  const [selectedDate, setSelectedDate] = useState(
    isAvailable ? '2026-12-11' : '2026-12-10'
  );
  const [categoriesOpen, setCategoriesOpen] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All categories');
  const [searchQuery, setSearchQuery] = useState('');
  const [updateCycle, setUpdateCycle] = useState<'Daily' | 'Weekly' | 'Monthly'>('Daily');
  const [onlyFavourites, setOnlyFavourites] = useState(false);
  const [onlyEnteredToday, setOnlyEnteredToday] = useState(false);

  // Per-mode drafts keyed by item id so switching Available <-> Closing stays clean
  const [drafts, setDrafts] = useState<Record<string, StockEntryDraft>>({});
  const [activeNoteRowId, setActiveNoteRowId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [historyLogs, setHistoryLogs] = useState<HistoryLogEntry[]>([
    {
      id: 'h-1',
      timestamp: '10 Dec 2026, 11:45 PM',
      mode: 'closing',
      itemsUpdated: 6,
      summary: 'Night closing stock count verified by Store Manager',
    },
    {
      id: 'h-2',
      timestamp: '10 Dec 2026, 09:10 AM',
      mode: 'available',
      itemsUpdated: 4,
      summary: 'Morning replenishment for Atta, Paneer & Achaar',
    },
  ]);

  // Reset tab if switching into closing (Closing Stock only has 'Add Closing Stock')
  React.useEffect(() => {
    setActiveTab('entry');
    setSelectedDate(mode === 'available' ? '2026-12-11' : '2026-12-10');
    setDrafts({});
    setActiveNoteRowId(null);
  }, [mode]);

  const getDraftKey = (id: string) => `${mode}:${id}`;

  const getItemBaseQty = (item: StoreManageStockItem) =>
    isAvailable ? item.currentAvailable : item.closingStock;

  const parseDraftTotal = (item: StoreManageStockItem, draft?: StockEntryDraft): number | null => {
    if (!draft) return null;
    const hasPrimary = draft.primary.trim() !== '';
    const hasSub = draft.sub.trim() !== '';
    if (!hasPrimary && !hasSub) return null;
    const pVal = parseFloat(draft.primary || '0');
    const sVal = parseFloat(draft.sub || '0');
    if (Number.isNaN(pVal) && Number.isNaN(sVal)) return null;
    const factor = item.subUnitFactor || 1000;
    return (Number.isNaN(pVal) ? 0 : pVal) + (Number.isNaN(sVal) ? 0 : sVal) / factor;
  };

  const modifiedEntries = useMemo(() => {
    return items
      .map((item) => {
        const draft = drafts[getDraftKey(item.id)];
        const newTotal = parseDraftTotal(item, draft);
        if (newTotal === null) return null;
        const currentQty = getItemBaseQty(item);
        const variance = Number((newTotal - currentQty).toFixed(3));
        return {
          item,
          draft,
          currentQty,
          newTotal: Number(newTotal.toFixed(3)),
          variance,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [items, drafts, mode]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedCategory !== 'All categories' && item.category !== selectedCategory) {
        return false;
      }
      if (item.updateCycle !== updateCycle) {
        return false;
      }
      if (onlyFavourites && !item.isFavourite) {
        return false;
      }
      const draft = drafts[getDraftKey(item.id)];
      if (onlyEnteredToday && parseDraftTotal(item, draft) === null) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        if (
          !item.name.toLowerCase().includes(q) &&
          !item.barcode.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    items,
    selectedCategory,
    updateCycle,
    onlyFavourites,
    onlyEnteredToday,
    searchQuery,
    drafts,
    mode,
  ]);

  const updateDraftField = (
    itemId: string,
    field: 'primary' | 'sub' | 'note',
    value: string
  ) => {
    const key = getDraftKey(itemId);
    setDrafts((prev) => ({
      ...prev,
      [key]: {
        primary: prev[key]?.primary ?? '',
        sub: prev[key]?.sub ?? '',
        note: prev[key]?.note ?? '',
        [field]: value,
      },
    }));
  };

  const handleResetRow = (itemId: string) => {
    const key = getDraftKey(itemId);
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (activeNoteRowId === itemId) setActiveNoteRowId(null);
  };

  const handleClearAllEntries = () => {
    setDrafts({});
    setActiveNoteRowId(null);
    onActionToast(`Cleared all unsaved ${isAvailable ? 'available' : 'closing'} stock entries.`);
  };

  const handleToggleFavourite = (itemId: string) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === itemId ? { ...it, isFavourite: !it.isFavourite } : it
      )
    );
  };

  const handleCommitStock = () => {
    if (modifiedEntries.length === 0) {
      onActionToast('Enter at least one New Stock value before saving.');
      return;
    }

    const updatedMap = new Map(
      modifiedEntries.map((entry) => [entry.item.id, entry.newTotal])
    );

    setItems((prev) =>
      prev.map((it) => {
        const nextVal = updatedMap.get(it.id);
        if (nextVal === undefined) return it;
        return isAvailable
          ? { ...it, currentAvailable: nextVal }
          : { ...it, closingStock: nextVal };
      })
    );

    const newLog: HistoryLogEntry = {
      id: `h-${Date.now()}`,
      timestamp: `${selectedDate}, Just now`,
      mode,
      itemsUpdated: modifiedEntries.length,
      summary: modifiedEntries
        .slice(0, 3)
        .map((e) => `${e.item.name} (${e.newTotal} ${e.item.primaryUnit})`)
        .join(', '),
    };

    setHistoryLogs((prev) => [newLog, ...prev]);
    setDrafts({});
    setReviewOpen(false);
    onActionToast(
      `Saved ${modifiedEntries.length} ${isAvailable ? 'Available' : 'Closing'} Stock update(s).`
    );
  };

  const handleDownloadTemplate = () => {
    const csv = [
      ['Raw Material', 'Barcode', 'Category', 'Current Stock', 'Unit', 'New Stock'].join(','),
      ...items.map((it) =>
        [
          `"${it.name}"`,
          it.barcode,
          `"${it.category}"`,
          getItemBaseQty(it),
          it.primaryUnit,
          '',
        ].join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jevan-store-${mode}-stock-template.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onActionToast('Downloaded stock import template CSV.');
  };

  return (
    <div className="space-y-3.5 pb-16">
      {/* Top Header Row matching Screenshots 4 & 5 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-lg font-bold text-[#1F1210]">
          {isAvailable ? 'Available Stock' : 'Closing Stock'}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {/* Date Picker */}
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#5A4B46]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="jevan-btn-glass h-9 rounded-xl pl-8 pr-2.5 text-xs font-semibold text-[#1F1210] focus:outline-none"
            />
          </div>

          {/* History Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              className="jevan-btn-glass inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              <Clock className="h-3.5 w-3.5 text-[#5A4B46]" />
              <span>History</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
            </button>

            {historyOpen && (
              <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-80 rounded-2xl p-3 shadow-xl">
                <div className="mb-2 flex items-center justify-between border-b border-[#681D1C]/10 pb-2">
                  <span className="text-xs font-bold text-[#1F1210]">
                    Recent Stock History
                  </span>
                  <button
                    type="button"
                    onClick={() => setHistoryOpen(false)}
                    className="text-[#5A4B46] hover:text-[#1F1210] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {historyLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl border border-[#681D1C]/10 bg-[#FAF7F2] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#681D1C]">
                          {log.mode === 'available' ? 'Available Stock' : 'Closing Stock'}
                        </span>
                        <span className="text-[10px] text-[#7F6F69]">{log.timestamp}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#3B2E2A]">{log.summary}</p>
                      <p className="mt-0.5 text-[10px] font-semibold text-[#15965B]">
                        {log.itemsUpdated} item(s) updated
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Reset Button */}
          <button
            type="button"
            onClick={handleClearAllEntries}
            className="jevan-btn-glass inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
          >
            <X className="h-3.5 w-3.5 text-[#5A4B46]" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Underline Tabs Row */}
      <div className="flex items-center gap-6 border-b border-[#681D1C]/12">
        <button
          type="button"
          onClick={() => setActiveTab('entry')}
          className={`pb-2.5 text-xs sm:text-[13px] font-semibold transition-colors border-b-2 -mb-px cursor-pointer ${
            activeTab === 'entry'
              ? 'border-[#681D1C] text-[#1F1210]'
              : 'border-transparent text-[#7F6F69] hover:text-[#1F1210]'
          }`}
        >
          {isAvailable ? 'Add Available Stock' : 'Add Closing Stock'}
        </button>

        {isAvailable && (
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`pb-2.5 text-xs sm:text-[13px] font-semibold transition-colors border-b-2 -mb-px cursor-pointer ${
              activeTab === 'import'
                ? 'border-[#681D1C] text-[#1F1210]'
                : 'border-transparent text-[#7F6F69] hover:text-[#1F1210]'
            }`}
          >
            Import Via Excel
          </button>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'import' && isAvailable ? (
        <div className="jevan-card p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F7EAE0] text-[#681D1C]">
            <FileSpreadsheet className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-base font-bold text-[#1F1210]">
            Bulk Import Available Stock via Excel / CSV
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#5A4B46]">
            Download the formatted raw material sheet, fill in physical quantities, and upload to
            populate New Stock entries for review.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="jevan-btn-glass inline-flex h-9.5 items-center gap-2 rounded-xl px-4 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              <Download className="h-4 w-4 text-[#681D1C]" />
              <span>Download Sample Sheet</span>
            </button>
            <label className="jevan-btn-primary inline-flex h-9.5 items-center gap-2 rounded-xl px-4 text-xs font-semibold cursor-pointer">
              <Upload className="h-4 w-4" />
              <span>Upload Excel / CSV</span>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onActionToast(`Loaded "${file.name}" into Available Stock review queue.`);
                    setActiveTab('entry');
                  }
                }}
              />
            </label>
          </div>
        </div>
      ) : (
        /* Main Split Layout: Categories Sidebar + Table */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Panel: CATEGORIES */}
          <aside className="lg:col-span-3 xl:col-span-2 jevan-card overflow-hidden">
            <button
              type="button"
              onClick={() => setCategoriesOpen((v) => !v)}
              className="flex w-full items-center justify-between bg-[#F7EAE0]/70 px-3.5 py-3 text-left border-b border-[#681D1C]/10 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-[#1F1210]">
                <LayoutGrid className="h-3.5 w-3.5 text-[#681D1C]" />
                <span>CATEGORIES</span>
              </span>
              {categoriesOpen ? (
                <ChevronUp className="h-4 w-4 text-[#5A4B46]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#5A4B46]" />
              )}
            </button>

            {categoriesOpen && (
              <div className="divide-y divide-[#681D1C]/8 py-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All categories')}
                  className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                    selectedCategory === 'All categories'
                      ? 'border-l-3 border-[#681D1C] bg-[#F7EAE0]/45 font-bold text-[#1F1210]'
                      : 'text-[#5A4B46] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <span>All categories</span>
                  {selectedCategory === 'All categories' && (
                    <CheckCircle2 className="h-4 w-4 text-[#681D1C]" />
                  )}
                </button>

                {MANAGE_STOCK_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-l-3 border-[#681D1C] bg-[#F7EAE0]/45 font-bold text-[#1F1210]'
                          : 'text-[#5A4B46] hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <span className="truncate">{cat}</span>
                      {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#681D1C]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right Panel: Filter Controls + Stock Entry Table */}
          <div className="lg:col-span-9 xl:col-span-10 space-y-3">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="relative min-w-[230px] flex-1 max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#681D1C]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search raw material or barcode"
                  className="jevan-glass-subtle h-9 w-full rounded-xl pl-9 pr-3 text-xs text-[#1F1210] placeholder:text-[#7F6F69] focus:outline-none focus:ring-1 focus:ring-[#681D1C]/40"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#5A4B46]">
                    Stock update cycle:
                  </span>
                  <select
                    value={updateCycle}
                    onChange={(e) =>
                      setUpdateCycle(e.target.value as 'Daily' | 'Weekly' | 'Monthly')
                    }
                    className="jevan-btn-glass h-9 rounded-xl px-3 text-xs font-semibold text-[#1F1210]"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setOnlyFavourites((v) => !v)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    onlyFavourites
                      ? 'border border-[#681D1C] bg-[#681D1C] text-white'
                      : 'jevan-btn-glass text-[#1F1210]'
                  }`}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${onlyFavourites ? 'fill-white' : 'text-[#5A4B46]'}`}
                  />
                  <span>Favourites</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyEnteredToday((v) => !v)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    onlyEnteredToday
                      ? 'border border-[#15965B] bg-[#15965B] text-white'
                      : 'jevan-btn-glass text-[#1F1210]'
                  }`}
                >
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${
                      onlyEnteredToday ? 'text-white' : 'text-[#5A4B46]'
                    }`}
                  />
                  <span>Entered Today</span>
                </button>
              </div>
            </div>

            {/* Raw Materials Entry Table */}
            <div className="jevan-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-xs sm:text-[13px]">
                  <thead>
                    <tr className="border-b border-[#681D1C]/10 bg-[#F7EAE0]/70 font-bold text-[#1F1210]">
                      <th className="px-4 py-3 w-[22%]">Raw Material</th>
                      <th className="px-4 py-3 w-[13%]">
                        {isAvailable ? 'Current' : 'Closing Stock'}
                      </th>
                      <th className="px-4 py-3 w-[40%]">New Stock</th>
                      <th className="px-4 py-3 w-[12%]">Variance</th>
                      <th className="px-4 py-3 w-[13%] text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#681D1C]/8">
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-12 text-center text-xs text-[#7F6F69]"
                        >
                          No raw materials match the current category or filter.
                        </td>
                      </tr>
                    ) : (
                      filteredItems.map((item) => {
                        const key = getDraftKey(item.id);
                        const draft = drafts[key] || { primary: '', sub: '', note: '' };
                        const baseQty = getItemBaseQty(item);
                        const parsedTotal = parseDraftTotal(item, draft);
                        const variance =
                          parsedTotal !== null
                            ? Number((parsedTotal - baseQty).toFixed(3))
                            : null;
                        const hasNote = Boolean(draft.note?.trim());

                        return (
                          <React.Fragment key={item.id}>
                            <tr className="hover:bg-[#FAF7F2]/75">
                              {/* Raw Material + Star */}
                              <td className="px-4 py-3 font-medium text-[#1F1210]">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleFavourite(item.id)}
                                    title="Toggle Favourite"
                                    className="text-[#A5A0A2] hover:text-[#F59E0B] cursor-pointer"
                                  >
                                    <Star
                                      className={`h-3.5 w-3.5 ${
                                        item.isFavourite
                                          ? 'fill-[#F59E0B] text-[#F59E0B]'
                                          : ''
                                      }`}
                                    />
                                  </button>
                                  <span>{item.name}</span>
                                </div>
                              </td>

                              {/* Current / Closing Stock */}
                              <td className="px-4 py-3 tabular-nums text-[#3B2E2A]">
                                {baseQty} {item.primaryUnit}
                              </td>

                              {/* New Stock Dual or Single Unit Input */}
                              <td className="px-4 py-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <div className="flex h-9 w-36 items-center overflow-hidden rounded-lg border border-[#681D1C]/18 bg-white focus-within:border-[#681D1C]">
                                    <input
                                      type="number"
                                      min="0"
                                      step="any"
                                      value={draft.primary}
                                      onChange={(e) =>
                                        updateDraftField(item.id, 'primary', e.target.value)
                                      }
                                      className="h-full w-full px-2.5 text-xs text-[#1F1210] focus:outline-none tabular-nums"
                                    />
                                    <span className="flex h-full items-center border-l border-[#681D1C]/12 bg-[#FAF7F2] px-2.5 text-[11px] font-semibold text-[#5A4B46]">
                                      / {item.primaryUnit}
                                    </span>
                                  </div>

                                  {item.subUnit && (
                                    <>
                                      <span className="text-xs font-bold text-[#7F6F69]">
                                        +
                                      </span>
                                      <div className="flex h-9 w-36 items-center overflow-hidden rounded-lg border border-[#681D1C]/18 bg-white focus-within:border-[#681D1C]">
                                        <input
                                          type="number"
                                          min="0"
                                          step="any"
                                          value={draft.sub}
                                          onChange={(e) =>
                                            updateDraftField(item.id, 'sub', e.target.value)
                                          }
                                          className="h-full w-full px-2.5 text-xs text-[#1F1210] focus:outline-none tabular-nums"
                                        />
                                        <span className="flex h-full items-center border-l border-[#681D1C]/12 bg-[#FAF7F2] px-2.5 text-[11px] font-semibold text-[#5A4B46]">
                                          / {item.subUnit}
                                        </span>
                                      </div>
                                    </>
                                  )}
                                </div>
                              </td>

                              {/* Live Variance */}
                              <td className="px-4 py-3 tabular-nums font-semibold">
                                {variance === null ? (
                                  <span className="text-[#A5A0A2]">—</span>
                                ) : variance > 0 ? (
                                  <span className="text-[#15965B]">
                                    +{variance} {item.primaryUnit}
                                  </span>
                                ) : variance < 0 ? (
                                  <span className="text-[#DC4545]">
                                    {variance} {item.primaryUnit}
                                  </span>
                                ) : (
                                  <span className="text-[#5A4B46]">
                                    0 {item.primaryUnit}
                                  </span>
                                )}
                              </td>

                              {/* Comment & Reset Action Buttons */}
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveNoteRowId((cur) =>
                                        cur === item.id ? null : item.id
                                      )
                                    }
                                    title="Add note"
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                                      hasNote
                                        ? 'border-[#681D1C] bg-[#F7EAE0] text-[#681D1C]'
                                        : 'border-[#681D1C]/12 bg-[#FAF7F2] text-[#5A4B46] hover:bg-[#F7EAE0]/70'
                                    }`}
                                  >
                                    <MessageSquarePlus className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleResetRow(item.id)}
                                    title="Reset row"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#681D1C]/12 bg-[#FAF7F2] text-[#5A4B46] hover:bg-[#F7EAE0]/70 cursor-pointer"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {activeNoteRowId === item.id && (
                              <tr className="bg-[#FAF7F2]/90">
                                <td colSpan={5} className="px-4 py-2.5">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-semibold text-[#5A4B46]">
                                      Note for {item.name}:
                                    </span>
                                    <input
                                      type="text"
                                      value={draft.note ?? ''}
                                      onChange={(e) =>
                                        updateDraftField(item.id, 'note', e.target.value)
                                      }
                                      placeholder="e.g. Received morning lot or trimmed kitchen prep..."
                                      className="jevan-glass-subtle h-8 flex-1 rounded-lg px-3 text-xs focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setActiveNoteRowId(null)}
                                      className="jevan-btn-primary rounded-lg px-3 py-1 text-[11px] font-semibold cursor-pointer"
                                    >
                                      Done
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Bottom Action Bar matching Screenshots 4 & 5 */}
      <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#681D1C]/15 bg-[#F7EAE0]/90 px-5 py-3 shadow-md backdrop-blur-md">
        <div className="text-xs font-medium text-[#5A4B46]">
          {modifiedEntries.length > 0 ? (
            <span>
              <strong className="text-[#681D1C]">{modifiedEntries.length}</strong> raw
              material entry(s) ready to update
            </span>
          ) : (
            <span>Enter New Stock quantities to calculate variance</span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleClearAllEntries}
            className="text-xs font-semibold text-[#3B2E2A] underline underline-offset-4 hover:text-[#681D1C] cursor-pointer"
          >
            Clear All Entries
          </button>

          <button
            type="button"
            onClick={handleCommitStock}
            className="h-9 rounded-xl border border-[#681D1C] bg-white px-4 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#F7EAE0] cursor-pointer"
          >
            Quick Save
          </button>

          <button
            type="button"
            onClick={() => {
              if (modifiedEntries.length === 0) {
                onActionToast('Enter at least one New Stock value to review.');
                return;
              }
              setReviewOpen(true);
            }}
            className="jevan-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer"
          >
            <span>Review</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Review & Confirm Modal */}
      {reviewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setReviewOpen(false)}
        >
          <div
            className="jevan-glass-popover w-full max-w-xl rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
              <div>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Review {isAvailable ? 'Available Stock' : 'Closing Stock'} Updates
                </h3>
                <p className="text-[11px] text-[#5A4B46]">
                  Date: {selectedDate} · {modifiedEntries.length} item(s) modified
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-5">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#681D1C]/12 text-[#5A4B46]">
                    <th className="pb-2">Raw Material</th>
                    <th className="pb-2 text-right">Previous</th>
                    <th className="pb-2 text-right">New Stock</th>
                    <th className="pb-2 text-right">Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/10">
                  {modifiedEntries.map((entry) => (
                    <tr key={entry.item.id}>
                      <td className="py-2.5 font-semibold text-[#1F1210]">
                        {entry.item.name}
                        {entry.draft.note && (
                          <p className="text-[10px] font-normal text-[#7F6F69]">
                            Note: {entry.draft.note}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-[#5A4B46]">
                        {entry.currentQty} {entry.item.primaryUnit}
                      </td>
                      <td className="py-2.5 text-right font-bold tabular-nums text-[#1F1210]">
                        {entry.newTotal} {entry.item.primaryUnit}
                      </td>
                      <td
                        className={`py-2.5 text-right font-semibold tabular-nums ${
                          entry.variance > 0
                            ? 'text-[#15965B]'
                            : entry.variance < 0
                            ? 'text-[#DC4545]'
                            : 'text-[#5A4B46]'
                        }`}
                      >
                        {entry.variance > 0 ? `+${entry.variance}` : entry.variance}{' '}
                        {entry.item.primaryUnit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#681D1C]/10 bg-[#FAF7F2] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Back to Edit
              </button>
              <button
                type="button"
                onClick={handleCommitStock}
                className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Confirm &amp; Save Stock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
