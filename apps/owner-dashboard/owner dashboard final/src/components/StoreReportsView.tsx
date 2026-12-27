import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  ChevronDown,
  Columns3,
  Download,
  FileSearch,
  FileSpreadsheet,
  Info,
  PackageCheck,
  RefreshCw,
  Star,
  TrendingUp,
  X,
} from 'lucide-react';
import { INITIAL_MANAGE_STOCK_ITEMS } from '../data/jevanStoreData';
import { formatINR } from '../utils/format';

export type StoreReportsRoute =
  | 'store-report-current-stock'
  | 'store-report-stock-summary'
  | 'store-report-orderwise-consumption'
  | 'store-report-other';

interface StoreReportsViewProps {
  route: StoreReportsRoute;
  onActionToast: (msg: string) => void;
}

interface StockSummaryRow {
  id: string;
  material: string;
  category: string;
  unit: string;
  opening: number;
  purchase: number;
  excess: number;
  consumed: number;
  wastage: number;
  normalLoss: number;
  transfer: number;
  shortage: number;
  production: number;
  closingStock: number;
  closingSummary: number;
}

interface OtherReportCard {
  id: string;
  title: string;
  description: string;
  tab:
    | 'Purchase And Transfer Movements'
    | 'Closing Stock Tracking'
    | 'Purchase Order Monitoring'
    | 'Cost & Profitability'
    | 'Other Reports';
  accentBg: string;
  accentText: string;
  bookmarked: boolean;
}

const EmptyReportGraphic: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <div className="relative flex h-24 w-24 items-center justify-center">
      <span className="absolute left-2 top-2 h-3.5 w-3.5 rounded-full bg-[#681D1C]/8" />
      <span className="absolute right-2 top-1 h-4 w-4 rounded-full bg-[#681D1C]/8" />
      <span className="absolute bottom-2 left-1 h-4 w-4 rounded-full bg-[#681D1C]/8" />
      <span className="absolute bottom-3 right-1 h-3 w-3 rounded-full bg-[#681D1C]/8" />
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-[#681D1C]/12 bg-[#FAF7F2] text-[#7F6F69] shadow-xs">
        <FileSearch className="h-9 w-9 stroke-[1.4]" />
      </div>
    </div>
    <p className="mt-2 text-sm font-medium text-[#5A4B46]">{label}</p>
  </div>
);

const INITIAL_SUMMARY_ROWS: StockSummaryRow[] = [
  {
    id: 'ss-1',
    material: '7up 500ml [Bottel]',
    category: 'Beverages & Consumables',
    unit: 'Bottel',
    opening: 0,
    purchase: 0,
    excess: 0,
    consumed: 0,
    wastage: 0,
    normalLoss: 0,
    transfer: 0,
    shortage: 0,
    production: 0,
    closingStock: 0,
    closingSummary: 0,
  },
  {
    id: 'ss-2',
    material: 'Sprite 500ml [Bottel]',
    category: 'Beverages & Consumables',
    unit: 'Bottel',
    opening: 12,
    purchase: 24,
    excess: 0,
    consumed: 14,
    wastage: 0,
    normalLoss: 0,
    transfer: 0,
    shortage: 0,
    production: 0,
    closingStock: 22,
    closingSummary: 22,
  },
  {
    id: 'ss-3',
    material: 'Amul Taaza Milk [1 Ltr]',
    category: 'Dairy & Paneer',
    unit: 'Ltr',
    opening: 18,
    purchase: 20,
    excess: 0,
    consumed: 24.5,
    wastage: 0.5,
    normalLoss: 0,
    transfer: 4,
    shortage: 0,
    production: 0,
    closingStock: 9,
    closingSummary: 9,
  },
  {
    id: 'ss-4',
    material: 'Fresh Malai Paneer [Kg]',
    category: 'Dairy & Paneer',
    unit: 'Kg',
    opening: 14,
    purchase: 20,
    excess: 0,
    consumed: 18.2,
    wastage: 0.3,
    normalLoss: 0,
    transfer: 0,
    shortage: 0,
    production: 0,
    closingStock: 15.5,
    closingSummary: 15.5,
  },
  {
    id: 'ss-5',
    material: 'Aged Basmati Rice [Kg]',
    category: 'Grains & Flours',
    unit: 'Kg',
    opening: 85,
    purchase: 100,
    excess: 0,
    consumed: 42,
    wastage: 0,
    normalLoss: 0,
    transfer: 20,
    shortage: 0,
    production: 0,
    closingStock: 123,
    closingSummary: 123,
  },
  {
    id: 'ss-6',
    material: 'MP Sharbati Atta [Kg]',
    category: 'Grains & Flours',
    unit: 'Kg',
    opening: 120,
    purchase: 0,
    excess: 0,
    consumed: 36.5,
    wastage: 0,
    normalLoss: 0,
    transfer: 0,
    shortage: 0,
    production: 0,
    closingStock: 83.5,
    closingSummary: 83.5,
  },
  {
    id: 'ss-7',
    material: 'Achaar [Kg]',
    category: 'No category',
    unit: 'Kg',
    opening: 5,
    purchase: 0,
    excess: 0,
    consumed: 0.8,
    wastage: 0,
    normalLoss: 0,
    transfer: 0,
    shortage: 0,
    production: 0,
    closingStock: 4.2,
    closingSummary: 4.2,
  },
  {
    id: 'ss-8',
    material: 'Adrak (ginger) [Kg]',
    category: 'Vegetables & Produce',
    unit: 'Kg',
    opening: 4,
    purchase: 5,
    excess: 0,
    consumed: 3.1,
    wastage: 0.2,
    normalLoss: 0,
    transfer: 0,
    shortage: 0,
    production: 0,
    closingStock: 5.7,
    closingSummary: 5.7,
  },
];

const INITIAL_OTHER_REPORTS: OtherReportCard[] = [
  {
    id: 'rep-1',
    title: 'Consumption Summary',
    description:
      'Displays raw material consumption details, including usage from bills, wastage, transfers, and capturing all types...',
    tab: 'Closing Stock Tracking',
    accentBg: 'bg-[#EEF1F7]',
    accentText: 'text-[#3F51B5]',
    bookmarked: true,
  },
  {
    id: 'rep-2',
    title: 'Opening - Closing Report',
    description:
      'Displays opening and closing balances, avg purchase price, and total stock value for each raw material over the selected...',
    tab: 'Closing Stock Tracking',
    accentBg: 'bg-[#E9F7EF]',
    accentText: 'text-[#15965B]',
    bookmarked: true,
  },
  {
    id: 'rep-3',
    title: 'Purchase Register Summary',
    description:
      'Item-wise purchase bills, GST breakup, supplier rates, and inward quantity trends across date ranges.',
    tab: 'Purchase And Transfer Movements',
    accentBg: 'bg-[#F7EAE0]',
    accentText: 'text-[#681D1C]',
    bookmarked: false,
  },
  {
    id: 'rep-4',
    title: 'Inter-Outlet Transfer Ledger',
    description:
      'Tracks store-to-outlet stock challans dispatched across Indore, Bhopal, Ujjain and Dewas outlets.',
    tab: 'Purchase And Transfer Movements',
    accentBg: 'bg-[#FEF3C7]',
    accentText: 'text-[#B45309]',
    bookmarked: false,
  },
  {
    id: 'rep-5',
    title: 'Pending PO vs GRN Variance',
    description:
      'Compares ordered quantities in approved Purchase Orders against physically received stock quantities.',
    tab: 'Purchase Order Monitoring',
    accentBg: 'bg-[#EEF1F7]',
    accentText: 'text-[#3F51B5]',
    bookmarked: false,
  },
  {
    id: 'rep-6',
    title: 'Recipe COGS & Menu Margin',
    description:
      'Calculates ingredient cost percentage and gross profit margin per menu dish using current vendor rates.',
    tab: 'Cost & Profitability',
    accentBg: 'bg-[#E9F7EF]',
    accentText: 'text-[#15965B]',
    bookmarked: false,
  },
  {
    id: 'rep-7',
    title: 'Wastage & Expiry Financial Impact',
    description:
      'Summarizes spoiled, damaged, and expired stock value lost by category and kitchen shift.',
    tab: 'Other Reports',
    accentBg: 'bg-[#FEE2E2]',
    accentText: 'text-[#DC4545]',
    bookmarked: false,
  },
];

const downloadCsv = (filename: string, headers: string[], rows: string[][]) => {
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const StoreReportsView: React.FC<StoreReportsViewProps> = ({
  route,
  onActionToast,
}) => {
  // ===== 1. Current Stock Report state =====
  const [csQuery, setCsQuery] = useState('');
  const [csCategory, setCsCategory] = useState('Select Category');
  const [csLevel, setCsLevel] = useState('All');
  const [csStatus, setCsStatus] = useState<'Up to date' | 'All' | 'Low Stock Alert'>(
    'Up to date'
  );
  const [appliedCsStatus, setAppliedCsStatus] = useState(csStatus);
  const [colPrefOpen, setColPrefOpen] = useState(false);
  const [showBarcodeCol, setShowBarcodeCol] = useState(true);
  const [showCategoryCol, setShowCategoryCol] = useState(true);

  // ===== 2. Stock Summary Report state =====
  const [ssQuery, setSsQuery] = useState('');
  const [ssCategory, setSsCategory] = useState('Select Category');
  const [ssUnitType, setSsUnitType] = useState('Purchase Unit');
  const [ssFromDate, setSsFromDate] = useState('2026-12-11');
  const [ssToDate, setSsToDate] = useState('2026-12-11');
  const [appliedSsFilter, setAppliedSsFilter] = useState({
    query: '',
    category: 'Select Category',
  });
  const [ssPage, setSsPage] = useState(1);
  const [ssExportOpen, setSsExportOpen] = useState(false);

  // ===== 3. Orderwise Consumption Report state =====
  const [ocOrderNo, setOcOrderNo] = useState('');
  const [ocFromDate, setOcFromDate] = useState('2026-12-11');
  const [ocToDate, setOcToDate] = useState('2026-12-11');
  const [ocOrderType, setOcOrderType] = useState('Orders');
  const [ocExportOpen, setOcExportOpen] = useState(false);
  const [ocShowQueue, setOcShowQueue] = useState(false);

  // ===== 4. Other Reports state =====
  const [otherReports, setOtherReports] = useState<OtherReportCard[]>(
    INITIAL_OTHER_REPORTS
  );
  const [otherTab, setOtherTab] = useState<
    | 'Bookmarked Reports'
    | 'Purchase And Transfer Movements'
    | 'Closing Stock Tracking'
    | 'Purchase Order Monitoring'
    | 'Cost & Profitability'
    | 'Other Reports'
  >('Bookmarked Reports');
  const [previewReport, setPreviewReport] = useState<OtherReportCard | null>(null);

  const filteredSummaryRows = useMemo(() => {
    return INITIAL_SUMMARY_ROWS.filter((row) => {
      if (
        appliedSsFilter.category !== 'Select Category' &&
        row.category !== appliedSsFilter.category
      ) {
        return false;
      }
      if (
        appliedSsFilter.query.trim() &&
        !row.material
          .toLowerCase()
          .includes(appliedSsFilter.query.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [appliedSsFilter]);

  const currentStockRows = useMemo(() => {
    // Matches Screenshot 1: when Status === 'Up to date' and default filters apply, show clean empty state; switching to 'All' / 'Low Stock Alert' reveals live inventory rows
    if (appliedCsStatus === 'Up to date') return [];
    return INITIAL_MANAGE_STOCK_ITEMS.filter((it) => {
      if (csCategory !== 'Select Category' && it.category !== csCategory) return false;
      if (csQuery.trim() && !it.name.toLowerCase().includes(csQuery.trim().toLowerCase())) {
        return false;
      }
      if (csLevel === 'Low Stock' && it.currentAvailable > 10) return false;
      return true;
    });
  }, [appliedCsStatus, csCategory, csQuery, csLevel]);

  // ==================== 1. CURRENT STOCK REPORT (Screenshot 1) ====================
  if (route === 'store-report-current-stock') {
    return (
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-lg font-bold text-[#1F1210]">
            Current Stock Report
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setColPrefOpen((v) => !v)}
                className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                <Columns3 className="h-3.5 w-3.5 text-[#5A4B46]" />
                <span>Column Preferences</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
              </button>
              {colPrefOpen && (
                <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-52 rounded-xl p-3 shadow-lg space-y-2 text-xs">
                  <p className="font-bold text-[#1F1210]">Visible Columns</p>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showBarcodeCol}
                      onChange={(e) => setShowBarcodeCol(e.target.checked)}
                      className="accent-[#681D1C]"
                    />
                    <span>Barcode / SKU</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showCategoryCol}
                      onChange={(e) => setShowCategoryCol(e.target.checked)}
                      className="accent-[#681D1C]"
                    />
                    <span>Category</span>
                  </label>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                downloadCsv(
                  'jevan-current-stock-report.csv',
                  ['Raw Material', 'Barcode', 'Category', 'Available Stock', 'Unit'],
                  INITIAL_MANAGE_STOCK_ITEMS.map((i) => [
                    i.name,
                    i.barcode,
                    i.category,
                    String(i.currentAvailable),
                    i.primaryUnit,
                  ])
                );
                onActionToast('Exported Current Stock Report CSV.');
              }}
              className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#5A4B46]" />
              <span>Export All</span>
            </button>
          </div>
        </div>

        <div className="jevan-card overflow-hidden">
          <div className="flex flex-wrap items-end gap-3 border-b border-[#681D1C]/10 px-4 py-4">
            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Raw Material
              </label>
              <input
                type="text"
                value={csQuery}
                onChange={(e) => setCsQuery(e.target.value)}
                className="jevan-glass-subtle h-9 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none"
              />
            </div>

            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Category
              </label>
              <select
                value={csCategory}
                onChange={(e) => setCsCategory(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="Select Category">Select Category</option>
                <option value="Dairy & Paneer">Dairy &amp; Paneer</option>
                <option value="Vegetables & Produce">Vegetables &amp; Produce</option>
                <option value="Grains & Flours">Grains &amp; Flours</option>
                <option value="Spices & Condiments">Spices &amp; Condiments</option>
                <option value="Beverages & Consumables">Beverages &amp; Consumables</option>
              </select>
            </div>

            <div className="w-40">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Stock Level
              </label>
              <select
                value={csLevel}
                onChange={(e) => setCsLevel(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="All">All</option>
                <option value="Low Stock">Low Stock</option>
                <option value="In Stock">In Stock</option>
              </select>
            </div>

            <div className="w-40">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Status
              </label>
              <select
                value={csStatus}
                onChange={(e) =>
                  setCsStatus(e.target.value as 'Up to date' | 'All' | 'Low Stock Alert')
                }
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="Up to date">Up to date</option>
                <option value="All">All Stock Items</option>
                <option value="Low Stock Alert">Low Stock Alert</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setAppliedCsStatus(csStatus);
                onActionToast(`Searched Current Stock Report (${csStatus}).`);
              }}
              className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
            >
              Search
            </button>
          </div>

          {currentStockRows.length === 0 ? (
            <EmptyReportGraphic label="No Current Stock Report Found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/70 font-bold text-[#1F1210]">
                    <th className="px-4 py-3">Raw Material</th>
                    {showBarcodeCol && <th className="px-4 py-3">Barcode</th>}
                    {showCategoryCol && <th className="px-4 py-3">Category</th>}
                    <th className="px-4 py-3 text-right">Available Stock</th>
                    <th className="px-4 py-3">Update Cycle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/8">
                  {currentStockRows.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FAF7F2]/80">
                      <td className="px-4 py-3 font-semibold text-[#1F1210]">
                        {item.name}
                      </td>
                      {showBarcodeCol && (
                        <td className="px-4 py-3 font-mono text-xs text-[#681D1C]">
                          {item.barcode}
                        </td>
                      )}
                      {showCategoryCol && (
                        <td className="px-4 py-3 text-[#5A4B46]">{item.category}</td>
                      )}
                      <td className="px-4 py-3 text-right font-bold tabular-nums">
                        {item.currentAvailable} {item.primaryUnit}
                      </td>
                      <td className="px-4 py-3 text-[#5A4B46]">{item.updateCycle}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== 2. STOCK SUMMARY REPORT (Screenshot 2) ====================
  if (route === 'store-report-stock-summary') {
    const pageRows =
      ssPage === 1 ? filteredSummaryRows : filteredSummaryRows.slice(0, 4);

    return (
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-lg font-bold text-[#1F1210]">
            Stock Summary Report
          </h1>

          <div className="relative">
            <button
              type="button"
              onClick={() => setSsExportOpen((v) => !v)}
              className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#5A4B46]" />
              <span>Export</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
            </button>
            {ssExportOpen && (
              <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-44 rounded-xl p-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setSsExportOpen(false);
                    downloadCsv(
                      'jevan-stock-summary-report.csv',
                      [
                        'Raw Material',
                        'Opening (A)',
                        'Purchase (B)',
                        'Excess (C)',
                        'Total Inward',
                        'Consumed (D)',
                        'Wastage (E)',
                        'Closing Stock',
                      ],
                      filteredSummaryRows.map((r) => [
                        r.material,
                        r.opening.toFixed(3),
                        r.purchase.toFixed(3),
                        r.excess.toFixed(3),
                        (r.opening + r.purchase + r.excess).toFixed(3),
                        r.consumed.toFixed(3),
                        r.wastage.toFixed(3),
                        r.closingStock.toFixed(3),
                      ])
                    );
                    onActionToast('Exported Stock Summary Report CSV.');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#15965B]" />
                  <span>Export Excel (CSV)</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="jevan-card overflow-hidden">
          {/* Two-row filter block */}
          <div className="border-b border-[#681D1C]/10 px-4 py-4 space-y-3">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-44">
                <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                  Raw Material
                </label>
                <input
                  type="text"
                  value={ssQuery}
                  onChange={(e) => setSsQuery(e.target.value)}
                  className="jevan-glass-subtle h-9 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none"
                />
              </div>

              <div className="w-44">
                <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                  Category
                </label>
                <select
                  value={ssCategory}
                  onChange={(e) => setSsCategory(e.target.value)}
                  className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                >
                  <option value="Select Category">Select Category</option>
                  <option value="Dairy & Paneer">Dairy &amp; Paneer</option>
                  <option value="Vegetables & Produce">Vegetables &amp; Produce</option>
                  <option value="Grains & Flours">Grains &amp; Flours</option>
                  <option value="Beverages & Consumables">Beverages &amp; Consumables</option>
                </select>
              </div>

              <div className="w-44">
                <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                  Unit Type
                </label>
                <select
                  value={ssUnitType}
                  onChange={(e) => setSsUnitType(e.target.value)}
                  className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                >
                  <option value="Purchase Unit">Purchase Unit</option>
                  <option value="Base Unit">Base Unit</option>
                </select>
              </div>

              <div className="w-40">
                <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                  From Date
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#5A4B46]" />
                  <input
                    type="date"
                    value={ssFromDate}
                    onChange={(e) => setSsFromDate(e.target.value)}
                    className="jevan-glass-subtle h-9 w-full rounded-lg pl-8 pr-2 text-xs text-[#1F1210] focus:outline-none"
                  />
                </div>
              </div>

              <div className="w-40">
                <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                  To Date
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#5A4B46]" />
                  <input
                    type="date"
                    value={ssToDate}
                    onChange={(e) => setSsToDate(e.target.value)}
                    className="jevan-glass-subtle h-9 w-full rounded-lg pl-8 pr-2 text-xs text-[#1F1210] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setAppliedSsFilter({ query: ssQuery, category: ssCategory });
                  setSsPage(1);
                }}
                className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => {
                  setSsQuery('');
                  setSsCategory('Select Category');
                  setSsUnitType('Purchase Unit');
                  setSsFromDate('2026-12-11');
                  setSsToDate('2026-12-11');
                  setAppliedSsFilter({ query: '', category: 'Select Category' });
                  setSsPage(1);
                }}
                className="jevan-btn-glass h-9 rounded-lg px-5 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Wide Horizontal 15-Column Stock Summary Table matching Screenshot 2 */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1160px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/80 font-bold text-[#1F1210] align-top">
                  <th className="px-3.5 py-3 sticky left-0 bg-[#F4F0EA] z-10 min-w-[165px]">
                    Raw Material
                  </th>
                  <th className="px-3 py-3">
                    Opening
                    <br />
                    (A)
                  </th>
                  <th className="px-3 py-3">
                    Purchase
                    <br />
                    (B) <Info className="inline h-3 w-3 text-[#7F6F69]" />
                  </th>
                  <th className="px-3 py-3">
                    Excess
                    <br />
                    (C)
                  </th>
                  <th className="px-3 py-3 bg-[#E3F3FA]/80">
                    Total
                    <br />
                    <Info className="inline h-3 w-3 text-[#7F6F69]" />
                  </th>
                  <th className="px-3 py-3">
                    Consumed
                    <br />
                    (D)
                  </th>
                  <th className="px-3 py-3">
                    Wastage
                    <br />
                    (E)
                  </th>
                  <th className="px-3 py-3">
                    Normal Loss
                    <br />
                    (F)
                  </th>
                  <th className="px-3 py-3">
                    Transfer
                    <br />
                    (G) <Info className="inline h-3 w-3 text-[#7F6F69]" />
                  </th>
                  <th className="px-3 py-3">
                    Shortage
                    <br />
                    (H)
                  </th>
                  <th className="px-3 py-3">
                    Production
                    <br />
                    (I)
                  </th>
                  <th className="px-3 py-3 bg-[#E3F3FA]/80">
                    Total
                    <br />
                    <Info className="inline h-3 w-3 text-[#7F6F69]" />
                  </th>
                  <th className="px-3 py-3">
                    Closing Stock <Info className="inline h-3 w-3 text-[#7F6F69]" />
                  </th>
                  <th className="px-3 py-3">
                    Closing Summary <Info className="inline h-3 w-3 text-[#7F6F69]" />
                  </th>
                  <th className="px-3 py-3">Difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#681D1C]/8 tabular-nums">
                {pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={15} className="px-4 py-12 text-center text-[#7F6F69]">
                      No stock summary records match the filters.
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row) => {
                    const inwardTotal = row.opening + row.purchase + row.excess;
                    const outwardTotal =
                      row.consumed +
                      row.wastage +
                      row.normalLoss +
                      row.transfer +
                      row.shortage +
                      row.production;
                    const diff = row.closingSummary - row.closingStock;

                    return (
                      <tr key={row.id} className="hover:bg-[#FAF7F2]/85">
                        <td className="px-3.5 py-3 font-semibold text-[#1F1210] sticky left-0 bg-white">
                          {row.material}
                        </td>
                        <td className="px-3 py-3 text-[#3B2E2A]">
                          {row.opening.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 font-medium text-[#15965B]">
                          {row.purchase.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 font-medium text-[#15965B]">
                          {row.excess.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 font-semibold bg-[#E3F3FA]/60 text-[#1F1210]">
                          {inwardTotal.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 font-medium text-[#15965B]">
                          {row.consumed.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 font-medium text-[#15965B]">
                          {row.wastage.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 font-medium text-[#15965B]">
                          {row.normalLoss.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 font-medium text-[#15965B]">
                          {row.transfer.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 font-medium text-[#15965B]">
                          {row.shortage.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 font-medium text-[#15965B]">
                          {row.production.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 font-semibold bg-[#E3F3FA]/60 text-[#1F1210]">
                          {outwardTotal.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 text-[#3B2E2A]">
                          {row.closingStock.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 text-[#3B2E2A]">
                          {row.closingSummary.toFixed(3)}
                        </td>
                        <td className="px-3 py-3 font-medium text-[#3B2E2A]">
                          {diff.toFixed(3)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer matching Screenshot 2 */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#681D1C]/10 bg-[#F4F0EA]/65 px-4 py-3 text-xs">
            <span className="font-semibold text-[#1F1210]">
              Showing 1 to {pageRows.length} of {filteredSummaryRows.length} records
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSsPage(1)}
                className={`h-8 w-8 rounded-lg border text-xs font-semibold cursor-pointer ${
                  ssPage === 1
                    ? 'border-[#1F1210] bg-white text-[#1F1210]'
                    : 'jevan-btn-glass text-[#5A4B46]'
                }`}
              >
                1
              </button>
              <button
                type="button"
                onClick={() => setSsPage(2)}
                className={`h-8 w-8 rounded-lg border text-xs font-semibold cursor-pointer ${
                  ssPage === 2
                    ? 'border-[#1F1210] bg-white text-[#1F1210]'
                    : 'jevan-btn-glass text-[#5A4B46]'
                }`}
              >
                2
              </button>
              <button
                type="button"
                onClick={() => setSsPage((p) => (p === 1 ? 2 : 1))}
                className="jevan-btn-glass h-8 rounded-lg px-3 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                Next
              </button>
              <button
                type="button"
                onClick={() => setSsPage(2)}
                className="jevan-btn-glass h-8 rounded-lg px-3 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                Last
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 3. ORDERWISE CONSUMPTION REPORT (Screenshot 3) ====================
  if (route === 'store-report-orderwise-consumption') {
    const sampleQueuedOrders = ocShowQueue
      ? [
          {
            orderNo: '#JVN-4821',
            time: '11 Dec 2026, 01:40 PM',
            orderType: 'Dine In',
            items: 'Paneer Butter Masala × 2, Butter Naan × 4',
            deducted: 'Paneer (0.40 kg), Butter (0.14 kg), Atta (0.48 kg)',
            cost: 294,
          },
          {
            orderNo: '#JVN-4822',
            time: '11 Dec 2026, 01:45 PM',
            orderType: 'Delivery',
            items: 'Veg Biryani Family Pack × 1',
            deducted: 'Basmati Rice (0.45 kg), Mixed Veg (0.30 kg), Ghee (0.06 ltr)',
            cost: 186,
          },
        ].filter(
          (o) =>
            (ocOrderType === 'Orders' || o.orderType === ocOrderType) &&
            (!ocOrderNo.trim() ||
              o.orderNo.toLowerCase().includes(ocOrderNo.trim().toLowerCase()))
        )
      : [];

    return (
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-lg font-bold text-[#1F1210]">
            Orderwise Consumption Report
          </h1>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOcShowQueue((v) => !v);
                onActionToast(
                  ocShowQueue
                    ? 'Returned to posted consumption records.'
                    : 'Loaded In Queue Orders consumption preview.'
                );
              }}
              className={`h-9 rounded-xl border px-4 text-xs font-semibold transition-colors cursor-pointer ${
                ocShowQueue
                  ? 'border-[#681D1C] bg-[#681D1C] text-white'
                  : 'border-[#681D1C] bg-white text-[#681D1C] hover:bg-[#F7EAE0]'
              }`}
            >
              In Queue Orders
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setOcExportOpen((v) => !v)}
                className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#5A4B46]" />
                <span>Export</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
              </button>
              {ocExportOpen && (
                <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-44 rounded-xl p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setOcExportOpen(false);
                      downloadCsv(
                        'jevan-orderwise-consumption.csv',
                        ['Order No', 'Time', 'Type', 'Menu Items', 'Ingredients Deducted'],
                        sampleQueuedOrders.map((o) => [
                          o.orderNo,
                          o.time,
                          o.orderType,
                          o.items,
                          o.deducted,
                        ])
                      );
                      onActionToast('Exported Orderwise Consumption CSV.');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-[#15965B]" />
                    <span>Export Excel (CSV)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="jevan-card overflow-hidden">
          <div className="flex flex-wrap items-end gap-3 border-b border-[#681D1C]/10 px-4 py-4">
            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Order Number
              </label>
              <input
                type="text"
                value={ocOrderNo}
                onChange={(e) => setOcOrderNo(e.target.value)}
                className="jevan-glass-subtle h-9 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none"
              />
            </div>

            <div className="w-40">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                From Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#5A4B46]" />
                <input
                  type="date"
                  value={ocFromDate}
                  onChange={(e) => setOcFromDate(e.target.value)}
                  className="jevan-glass-subtle h-9 w-full rounded-lg pl-8 pr-2 text-xs text-[#1F1210] focus:outline-none"
                />
              </div>
            </div>

            <div className="w-40">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                To Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#5A4B46]" />
                <input
                  type="date"
                  value={ocToDate}
                  onChange={(e) => setOcToDate(e.target.value)}
                  className="jevan-glass-subtle h-9 w-full rounded-lg pl-8 pr-2 text-xs text-[#1F1210] focus:outline-none"
                />
              </div>
            </div>

            <div className="w-40">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Order Type
              </label>
              <select
                value={ocOrderType}
                onChange={(e) => setOcOrderType(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="Orders">Orders</option>
                <option value="Dine In">Dine In</option>
                <option value="Delivery">Delivery</option>
                <option value="Pick Up">Pick Up</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                onActionToast(`Searched Orderwise Consumption (${ocOrderType}).`)
              }
              className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => {
                setOcOrderNo('');
                setOcFromDate('2026-12-11');
                setOcToDate('2026-12-11');
                setOcOrderType('Orders');
                setOcShowQueue(false);
              }}
              className="jevan-btn-glass h-9 rounded-lg px-5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              Clear
            </button>
          </div>

          {sampleQueuedOrders.length === 0 ? (
            <EmptyReportGraphic label="Orderwise Consumption Report Record Not Found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/70 font-bold text-[#1F1210]">
                    <th className="px-4 py-3">Order No.</th>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Order Type</th>
                    <th className="px-4 py-3">Dishes Sold</th>
                    <th className="px-4 py-3">Ingredients Deducted</th>
                    <th className="px-4 py-3 text-right">BOM Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/8">
                  {sampleQueuedOrders.map((ord) => (
                    <tr key={ord.orderNo} className="hover:bg-[#FAF7F2]/80">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#681D1C]">
                        {ord.orderNo}
                      </td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">{ord.time}</td>
                      <td className="px-4 py-3.5 font-medium">{ord.orderType}</td>
                      <td className="px-4 py-3.5 text-[#1F1210]">{ord.items}</td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">{ord.deducted}</td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-[#681D1C]">
                        {formatINR(ord.cost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== 4. OTHER REPORTS (Screenshot 4) ====================
  const OTHER_TABS: Array<typeof otherTab> = [
    'Bookmarked Reports',
    'Purchase And Transfer Movements',
    'Closing Stock Tracking',
    'Purchase Order Monitoring',
    'Cost & Profitability',
    'Other Reports',
  ];

  const visibleReportCards =
    otherTab === 'Bookmarked Reports'
      ? otherReports.filter((r) => r.bookmarked)
      : otherReports.filter((r) => r.tab === otherTab);

  const toggleBookmark = (id: string) => {
    setOtherReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, bookmarked: !r.bookmarked } : r))
    );
  };

  return (
    <div className="jevan-card p-5 space-y-5">
      {/* Horizontal Scrollable Underline Category Tabs */}
      <div className="flex items-center gap-6 overflow-x-auto border-b border-[#681D1C]/12 pb-px">
        {OTHER_TABS.map((tab) => {
          const active = otherTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setOtherTab(tab)}
              className={`shrink-0 pb-3 text-xs sm:text-[13px] font-semibold border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#681D1C] text-[#1F1210]'
                  : 'border-transparent text-[#5A4B46] hover:text-[#1F1210]'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Section Title + Subtitle */}
      <div>
        <h2 className="font-display text-sm sm:text-base font-bold text-[#1F1210]">
          {otherTab === 'Bookmarked Reports' ? 'Bookmarked' : otherTab}
        </h2>
        <p className="mt-1 text-xs text-[#5A4B46]">
          {otherTab === 'Bookmarked Reports'
            ? "This section shows all the reports you've bookmarked for easy and frequent access."
            : `All ${otherTab.toLowerCase()} reports available for Jevan Store (#87029).`}
        </p>
      </div>

      {/* Report Cards Grid */}
      {visibleReportCards.length === 0 ? (
        <EmptyReportGraphic label="No Bookmarked Reports Yet" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleReportCards.map((card, idx) => (
            <div
              key={card.id}
              className="rounded-2xl border border-[#681D1C]/12 bg-white p-5 shadow-xs flex flex-col justify-between gap-4 transition-all hover:border-[#681D1C]/30 hover:shadow-md"
            >
              <div className="flex items-start gap-3.5">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${card.accentBg} ${card.accentText}`}
                >
                  {idx % 3 === 0 ? (
                    <RefreshCw className="h-5 w-5" />
                  ) : idx % 3 === 1 ? (
                    <BarChart3 className="h-5 w-5" />
                  ) : card.tab === 'Cost & Profitability' ? (
                    <TrendingUp className="h-5 w-5" />
                  ) : (
                    <PackageCheck className="h-5 w-5" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#1F1210]">
                      {card.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(card.id)}
                      title={card.bookmarked ? 'Remove Bookmark' : 'Bookmark Report'}
                      className="shrink-0 text-[#A5A0A2] hover:text-[#F59E0B] cursor-pointer"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          card.bookmarked
                            ? 'fill-[#F59E0B] text-[#F59E0B]'
                            : ''
                        }`}
                      />
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5A4B46] line-clamp-3">
                    {card.description}
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setPreviewReport(card)}
                  className="text-xs font-semibold text-[#1F1210] underline underline-offset-4 hover:text-[#681D1C] cursor-pointer"
                >
                  View Report
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Report Detail Preview Modal */}
      {previewReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setPreviewReport(null)}
        >
          <div
            className="jevan-glass-popover w-full max-w-2xl rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
              <div>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  {previewReport.title}
                </h3>
                <p className="text-[11px] text-[#5A4B46]">
                  Jevan Store (#87029) · Live Inventory Snapshot (11 Dec 2026)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewReport(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="overflow-x-auto rounded-xl border border-[#681D1C]/10">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#F4F0EA] font-bold text-[#1F1210]">
                      <th className="px-3.5 py-2.5">Raw Material</th>
                      <th className="px-3.5 py-2.5 text-right">Opening</th>
                      <th className="px-3.5 py-2.5 text-right">Consumed</th>
                      <th className="px-3.5 py-2.5 text-right">Wastage</th>
                      <th className="px-3.5 py-2.5 text-right">Closing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#681D1C]/10 tabular-nums">
                    {INITIAL_SUMMARY_ROWS.slice(1, 6).map((row) => (
                      <tr key={row.id}>
                        <td className="px-3.5 py-2.5 font-semibold text-[#1F1210]">
                          {row.material}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          {row.opening.toFixed(2)} {row.unit}
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-[#681D1C]">
                          {row.consumed.toFixed(2)} {row.unit}
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-[#DC4545]">
                          {row.wastage.toFixed(2)} {row.unit}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-bold text-[#15965B]">
                          {row.closingStock.toFixed(2)} {row.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    downloadCsv(
                      `${previewReport.title.toLowerCase().replace(/\s+/g, '-')}.csv`,
                      ['Raw Material', 'Opening', 'Consumed', 'Wastage', 'Closing'],
                      INITIAL_SUMMARY_ROWS.slice(1, 6).map((r) => [
                        r.material,
                        r.opening.toFixed(2),
                        r.consumed.toFixed(2),
                        r.wastage.toFixed(2),
                        r.closingStock.toFixed(2),
                      ])
                    );
                    onActionToast(`Exported ${previewReport.title} CSV.`);
                  }}
                  className="jevan-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
