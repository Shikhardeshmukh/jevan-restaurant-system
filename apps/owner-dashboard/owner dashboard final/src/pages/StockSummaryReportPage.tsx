import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  Boxes,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Info,
  PackageCheck,
  Printer,
  RefreshCw,
  Search,
  ShoppingCart,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DateRangeKey,
  OUTLETS,
  OutletId,
  OutletInfo,
  PurchaseOrderRecord,
} from '../data/dashboardData';
import {
  AuthRole,
  INITIAL_OUTLET_SUPPLIERS,
  OutletNavRoute,
  SpecificOutletId,
} from '../data/outletOperationsData';
import {
  OutletDashboardErrorState,
  OutletDashboardSkeleton,
  SectionEmptyState,
} from '../components/outlet-dashboard/OutletDashboardStates';
import {
  StockIngredientReportRow,
  StockStatusType,
  StockSummaryReportSnapshot,
  WastageReasonCategory,
  fetchStockSummaryReport,
} from '../services/stockSummaryService';
import { formatINR } from '../utils/format';

interface StockSummaryReportPageProps {
  outlet: Omit<OutletInfo, 'id'> & { id: OutletId };
  authRole?: AuthRole;
  allowAllOutlets?: boolean;
  onSelectOutlet?: (outletId: SpecificOutletId | 'all') => void;
  onActionToast: (msg: string) => void;
  onNavigateOutlet: (route: OutletNavRoute) => void;
}

type DatePresetOption = {
  key: DateRangeKey;
  label: string;
};

const REPORT_DATE_OPTIONS: DatePresetOption[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'thisWeek', label: 'This Week' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'lastMonth', label: 'Previous Month' },
  { key: 'custom', label: 'Custom Date' },
];

type OverviewCardFilter =
  | 'all'
  | 'inStock'
  | 'purchased'
  | 'consumed'
  | 'lowStock'
  | 'wastage';

type SortField = 'name' | 'closingStock' | 'closingValue' | 'status';

const STATUS_BADGE_CLASSES: Record<StockStatusType, string> = {
  Available: 'bg-[#E6F6EE] text-[#15965B] border-[#15965B]/25',
  'Low Stock': 'bg-[#FEF3C7] text-[#B45309] border-[#D97706]/30',
  'Out of Stock': 'bg-[#FEE2E2] text-[#DC4545] border-[#DC4545]/30',
  Overstock: 'bg-[#E0E7FF] text-[#3730A3] border-[#3730A3]/25',
};

const WASTAGE_REASON_CLASSES: Record<WastageReasonCategory, string> = {
  Expired: 'bg-[#FEE2E2] text-[#DC4545]',
  Spoiled: 'bg-[#FEF3C7] text-[#B45309]',
  'Preparation Mistake': 'bg-[#F7EAE0] text-[#681D1C]',
  Overproduction: 'bg-[#E0E7FF] text-[#3730A3]',
  'Damaged Stock': 'bg-[#F3F4F6] text-[#374151]',
  'Recorded Loss': 'bg-[#F7EAE0] text-[#5A4B46]',
};

const STATUS_SORT_RANK: Record<StockStatusType, number> = {
  'Out of Stock': 0,
  'Low Stock': 1,
  Available: 2,
  Overstock: 3,
};

function fmtQty(value: number): string {
  if (Math.abs(value - Math.round(value)) < 0.001) {
    return String(Math.round(value));
  }
  return value.toFixed(3).replace(/\.?0+$/, '');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const StockSummaryReportPage: React.FC<StockSummaryReportPageProps> = ({
  outlet,
  authRole = 'owner',
  allowAllOutlets = false,
  onSelectOutlet,
  onActionToast,
  onNavigateOutlet,
}) => {
  const outletId = outlet.id as SpecificOutletId | 'all';

  // Filters
  const [dateRange, setDateRange] = useState<DateRangeKey>('thisWeek');
  const [customStartDate, setCustomStartDate] = useState('2026-12-07');
  const [customEndDate, setCustomEndDate] = useState('2026-12-13');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | StockStatusType>('All');
  const [cardFilter, setCardFilter] = useState<OverviewCardFilter>('all');

  // Table Sorting & Pagination
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Async report state
  const [snapshot, setSnapshot] = useState<StockSummaryReportSnapshot | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDepBanner, setShowDepBanner] = useState(true);

  // Modals
  const [detailTarget, setDetailTarget] =
    useState<StockIngredientReportRow | null>(null);
  const [prModalTarget, setPrModalTarget] = useState<{
    ingredientName: string;
    category: string;
    unit: string;
    qty: string;
    supplier: string;
    unitCost: number;
  } | null>(null);
  const [raisedRequests, setRaisedRequests] = useState<PurchaseOrderRecord[]>(
    () => {
      try {
        const raw = window.localStorage.getItem('jevan.stock.purchase_requests');
        return raw ? (JSON.parse(raw) as PurchaseOrderRecord[]) : [];
      } catch {
        return [];
      }
    }
  );

  const ingredientTableRef = useRef<HTMLDivElement>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchStockSummaryReport({
        outlet,
        dateRange,
        customStartDate,
        customEndDate,
      });
      setSnapshot(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load Stock Summary Report.'
      );
    } finally {
      setLoading(false);
    }
  }, [outlet, dateRange, customStartDate, customEndDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  // Reset outlet-scoped category filter & page when outlet changes
  useEffect(() => {
    setCategoryFilter('All');
    setStatusFilter('All');
    setCardFilter('all');
    setPage(1);
  }, [outletId]);

  useEffect(() => {
    setPage(1);
  }, [categoryFilter, searchQuery, statusFilter, cardFilter, pageSize]);

  // Filtered + Sorted Ingredient Rows
  const filteredIngredients = useMemo(() => {
    if (!snapshot) return [];
    const q = searchQuery.trim().toLowerCase();

    const matched = snapshot.ingredients.filter((row) => {
      if (categoryFilter !== 'All' && row.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== 'All' && row.status !== statusFilter) {
        return false;
      }
      if (cardFilter === 'inStock' && row.closingStock <= 0) return false;
      if (cardFilter === 'purchased' && row.purchases <= 0) return false;
      if (cardFilter === 'consumed' && row.consumed <= 0) return false;
      if (
        cardFilter === 'lowStock' &&
        row.status !== 'Low Stock' &&
        row.status !== 'Out of Stock'
      ) {
        return false;
      }
      if (cardFilter === 'wastage' && row.wastage <= 0) return false;

      if (
        q &&
        !row.name.toLowerCase().includes(q) &&
        !row.sku.toLowerCase().includes(q) &&
        !row.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sortField === 'closingStock') {
        cmp = a.closingStock - b.closingStock;
      } else if (sortField === 'closingValue') {
        cmp = a.closingValue - b.closingValue;
      } else {
        cmp = STATUS_SORT_RANK[a.status] - STATUS_SORT_RANK[b.status];
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [
    snapshot,
    categoryFilter,
    statusFilter,
    cardFilter,
    searchQuery,
    sortField,
    sortAsc,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredIngredients.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedIngredients = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredIngredients.slice(start, start + pageSize);
  }, [filteredIngredients, safePage, pageSize]);

  // Filtered Category Summaries (respects category/search)
  const visibleCategorySummaries = useMemo(() => {
    if (!snapshot) return [];
    if (categoryFilter === 'All') return snapshot.categorySummaries;
    return snapshot.categorySummaries.filter(
      (c) => c.category === categoryFilter
    );
  }, [snapshot, categoryFilter]);

  // Filtered Low Stock & Wastage Sections (respects category/search)
  const visibleLowStock = useMemo(() => {
    if (!snapshot) return [];
    const q = searchQuery.trim().toLowerCase();
    return snapshot.lowStockItems.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (
        q &&
        !item.ingredientName.toLowerCase().includes(q) &&
        !item.sku.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [snapshot, categoryFilter, searchQuery]);

  const visibleWastage = useMemo(() => {
    if (!snapshot) return [];
    const q = searchQuery.trim().toLowerCase();
    return snapshot.wastageEntries.filter((entry) => {
      if (categoryFilter !== 'All' && entry.category !== categoryFilter) {
        return false;
      }
      if (
        q &&
        !entry.ingredientName.toLowerCase().includes(q) &&
        !entry.reason.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [snapshot, categoryFilter, searchQuery]);

  const wastageTotals = useMemo(
    () =>
      visibleWastage.reduce(
        (acc, w) => ({
          qty: Number((acc.qty + w.qtyWasted).toFixed(3)),
          value: Number((acc.value + w.wastageValue).toFixed(2)),
        }),
        { qty: 0, value: 0 }
      ),
    [visibleWastage]
  );

  // Movement chart data (Recharts)
  const movementChartData = useMemo(() => {
    if (!snapshot) return [];
    const m = snapshot.movementSummary;
    return [
      { label: 'Opening', qty: m.openingStock, fill: '#5A4B46' },
      { label: 'Purchases', qty: m.purchases, fill: '#15965B' },
      { label: 'Transfer In', qty: m.transfersIn, fill: '#2563EB' },
      { label: 'Consumed', qty: m.consumed, fill: '#681D1C' },
      { label: 'Wastage', qty: m.wastage, fill: '#DC4545' },
      { label: 'Transfer Out', qty: m.transfersOut, fill: '#D97706' },
      { label: 'Closing', qty: m.closingStock, fill: '#1F1210' },
    ];
  }, [snapshot]);

  const statusCounts = useMemo(() => {
    const counts: Record<'All' | StockStatusType, number> = {
      All: snapshot?.ingredients.length ?? 0,
      Available: 0,
      'Low Stock': 0,
      'Out of Stock': 0,
      Overstock: 0,
    };
    for (const item of snapshot?.ingredients ?? []) {
      counts[item.status] += 1;
    }
    return counts;
  }, [snapshot]);

  const outletSuppliers = useMemo(
    () =>
      outletId === 'all'
        ? INITIAL_OUTLET_SUPPLIERS
        : INITIAL_OUTLET_SUPPLIERS.filter((s) => s.outletId === outletId),
    [outletId]
  );

  const outletRaisedRequests = useMemo(
    () =>
      outletId === 'all'
        ? raisedRequests
        : raisedRequests.filter((r) => r.outletId === outletId),
    [raisedRequests, outletId]
  );

  // Export to Excel (.xls HTML workbook reflecting exact filtered rows & parameters)
  const handleExportExcel = () => {
    if (!snapshot) return;
    const rowsHtml = filteredIngredients
      .map(
        (r) => `
      <tr>
        <td>${escapeHtml(r.name)} (${escapeHtml(r.sku)})</td>
        <td>${escapeHtml(r.category)}</td>
        <td>${escapeHtml(r.unit)}</td>
        <td>${fmtQty(r.openingStock)}</td>
        <td>${fmtQty(r.purchases)}</td>
        <td>${fmtQty(r.consumed)}</td>
        <td>${fmtQty(r.wastage)}</td>
        <td>${r.adjustments >= 0 ? `+${fmtQty(r.adjustments)}` : fmtQty(r.adjustments)}</td>
        <td>${fmtQty(r.closingStock)}</td>
        <td>${r.hasMissingCost ? 'Cost N/A' : r.closingValue.toFixed(2)}</td>
        <td>${escapeHtml(r.status)}</td>
      </tr>`
      )
      .join('');

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head><meta charset="UTF-8" /></head>
        <body>
          <h3>Stock Summary Report — ${escapeHtml(outlet.name)} (${escapeHtml(outlet.outletCode)})</h3>
          <p>Period: ${escapeHtml(snapshot.dateWindow.label)} (${snapshot.dateWindow.startDateKey} to ${snapshot.dateWindow.endDateKey}) | Category: ${escapeHtml(categoryFilter)} | Status: ${escapeHtml(statusFilter)}${searchQuery ? ` | Search: ${escapeHtml(searchQuery)}` : ''}</p>
          <table border="1" cellspacing="0" cellpadding="4">
            <thead>
              <tr style="background:#EFE7DC;font-weight:bold;">
                <th>Ingredient Name</th>
                <th>Category</th>
                <th>Unit</th>
                <th>Opening Stock</th>
                <th>Purchased</th>
                <th>Consumed</th>
                <th>Wastage</th>
                <th>Adjustments</th>
                <th>Closing Stock</th>
                <th>Stock Value (INR)</th>
                <th>Stock Status</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', html], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock-summary-${outletId}-${snapshot.dateWindow.startDateKey}-to-${snapshot.dateWindow.endDateKey}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onActionToast(
      `Exported ${filteredIngredients.length} ingredient row(s) to Excel for ${outlet.name}.`
    );
  };

  // Export to PDF (formatted print-to-PDF sheet reflecting active filters)
  const handleExportPdf = () => {
    if (!snapshot) return;
    const popup = window.open('', '_blank', 'width=1024,height=760');
    if (!popup) {
      window.print();
      onActionToast('Opened browser print dialog (Save as PDF).');
      return;
    }

    const rowsHtml = filteredIngredients
      .map(
        (r) => `
      <tr>
        <td><strong>${escapeHtml(r.name)}</strong><br/><span style="color:#666;font-size:10px">${escapeHtml(r.sku)}</span></td>
        <td>${escapeHtml(r.category)}</td>
        <td>${escapeHtml(r.unit)}</td>
        <td style="text-align:right">${fmtQty(r.openingStock)}</td>
        <td style="text-align:right">${fmtQty(r.purchases)}</td>
        <td style="text-align:right">${fmtQty(r.consumed)}</td>
        <td style="text-align:right">${fmtQty(r.wastage)}</td>
        <td style="text-align:right">${r.adjustments >= 0 ? `+${fmtQty(r.adjustments)}` : fmtQty(r.adjustments)}</td>
        <td style="text-align:right"><strong>${fmtQty(r.closingStock)}</strong></td>
        <td style="text-align:right">${r.hasMissingCost ? 'N/A' : formatINR(r.closingValue)}</td>
        <td>${escapeHtml(r.status)}</td>
      </tr>`
      )
      .join('');

    popup.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Stock Summary Report — ${escapeHtml(outlet.name)}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #1F1210; margin: 24px; font-size: 12px; }
            h1 { margin: 0 0 4px; color: #681D1C; font-size: 20px; }
            .meta { color: #5A4B46; margin-bottom: 16px; font-size: 11px; }
            .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 16px; }
            .kpi { border: 1px solid #ddd; border-radius: 6px; padding: 8px 10px; background: #FAF6F0; }
            .kpi-label { font-size: 10px; color: #7F6F69; text-transform: uppercase; }
            .kpi-val { font-size: 14px; font-weight: bold; margin-top: 2px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th, td { border: 1px solid #E5DCD3; padding: 6px 8px; text-align: left; }
            th { background: #EFE7DC; font-size: 10px; text-transform: uppercase; }
            @media print { body { margin: 12px; } }
          </style>
        </head>
        <body>
          <h1>Stock Summary Report — ${escapeHtml(outlet.name)} (${escapeHtml(outlet.outletCode)})</h1>
          <div class="meta">
            Period: <strong>${escapeHtml(snapshot.dateWindow.label)}</strong> (${snapshot.dateWindow.startDateKey} to ${snapshot.dateWindow.endDateKey}) |
            Category: <strong>${escapeHtml(categoryFilter)}</strong> |
            Status: <strong>${escapeHtml(statusFilter)}</strong>
            ${searchQuery ? ` | Search: <strong>${escapeHtml(searchQuery)}</strong>` : ''}
          </div>
          <div class="kpis">
            <div class="kpi"><div class="kpi-label">Available Stock Value</div><div class="kpi-val">${formatINR(snapshot.valuationSummary.closingStockValue)}</div></div>
            <div class="kpi"><div class="kpi-label">Purchased Value</div><div class="kpi-val">${formatINR(snapshot.valuationSummary.purchasedStockValue)}</div></div>
            <div class="kpi"><div class="kpi-label">Consumed / Wastage Value</div><div class="kpi-val">${formatINR(snapshot.valuationSummary.consumedStockValue)} / ${formatINR(snapshot.valuationSummary.wastageValue)}</div></div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Ingredient</th><th>Category</th><th>Unit</th><th>Opening</th><th>Purchased</th><th>Consumed</th><th>Wastage</th><th>Adj.</th><th>Closing</th><th>Stock Value</th><th>Status</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </body>
      </html>
    `);
    popup.document.close();
    popup.focus();
    popup.print();
    onActionToast(`Prepared PDF Stock Summary Report for ${outlet.name}.`);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCardToggle = (key: OverviewCardFilter) => {
    setCardFilter((prev) => (prev === key ? 'all' : key));
    if (key === 'lowStock') {
      setStatusFilter('All');
    }
    ingredientTableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectCategoryRow = (cat: string) => {
    setCategoryFilter(cat);
    ingredientTableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmitPurchaseRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prModalTarget) return;
    const reqQty = Math.max(1, Number(prModalTarget.qty) || 1);
    const poNum = `PO-2026-${Math.floor(1100 + Math.random() * 899)}`;
    const newRequest: PurchaseOrderRecord = {
      id: `po-req-${Date.now()}`,
      poNumber: poNum,
      outletId: outletId === 'all' ? 'indore' : outletId,
      vendorName: prModalTarget.supplier || 'Preferred Outlet Supplier',
      itemsSummary: `${prModalTarget.ingredientName} (${reqQty} ${prModalTarget.unit})`,
      itemCount: 1,
      totalAmount: Math.round(reqQty * prModalTarget.unitCost),
      requestedBy: 'Stock Summary Report',
      requestedDate: snapshot?.dateWindow.currentDateFormatted ?? 'Today',
      isoDate: snapshot?.dateWindow.endDateKey ?? '2026-12-13',
      expectedDelivery: 'Next Morning Slot, 08:00 AM',
      status: 'Pending Approval',
    };
    const nextList = [newRequest, ...raisedRequests];
    setRaisedRequests(nextList);
    try {
      window.localStorage.setItem(
        'jevan.stock.purchase_requests',
        JSON.stringify(nextList)
      );
    } catch {
      // Ignore storage failures
    }
    onActionToast(
      `Created Purchase Request ${poNum} for ${prModalTarget.ingredientName} (${reqQty} ${prModalTarget.unit}).`
    );
    setPrModalTarget(null);
  };

  const clearTableFilters = () => {
    setCategoryFilter('All');
    setStatusFilter('All');
    setCardFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 2. STOCK SUMMARY REPORT HEADER */}
      <section className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
                <Boxes className="h-5 w-5 text-[#681D1C]" />
                Stock Summary Report
              </h1>
              {authRole === 'owner' && onSelectOutlet ? (
                <select
                  value={outlet.id}
                  onChange={(e) =>
                    onSelectOutlet(e.target.value as SpecificOutletId | 'all')
                  }
                  aria-label="Select outlet for Stock Summary Report"
                  className="rounded-lg bg-[#F7EAE0] border border-[#681D1C]/20 px-2.5 py-1 text-xs font-bold text-[#681D1C] cursor-pointer"
                >
                  {allowAllOutlets && <option value="all">All Outlets</option>}
                  {OUTLETS.filter((o) => o.id !== 'jevan-store').map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name} ({o.outletCode})
                    </option>
                  ))}
                </select>
              ) : (
                <span className="rounded-lg bg-[#F7EAE0] px-2.5 py-0.5 text-xs font-bold text-[#681D1C]">
                  {outlet.name} ({outlet.outletCode})
                </span>
              )}
              {snapshot && (
                <span className="rounded-lg border border-[#681D1C]/15 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#5A4B46]">
                  {snapshot.dateWindow.startDateKey} to{' '}
                  {snapshot.dateWindow.endDateKey}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#5A4B46]">
              Outlet-isolated inventory ledger, weighted-average purchase valuation,
              category breakdown, low-stock reorder &amp; wastage audit
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadReport}
              disabled={loading}
              className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#681D1C] ${
                  loading ? 'animate-spin' : ''
                }`}
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={loading || !snapshot}
              className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#15965B]" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={loading || !snapshot}
              className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <FileText className="h-3.5 w-3.5 text-[#681D1C]" />
              Export PDF
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Report
            </button>
          </div>
        </div>

        {/* Report Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#681D1C]/10 pt-3">
          {/* Date Range Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="jevan-glass-subtle inline-flex flex-wrap rounded-xl p-1 gap-1">
              {REPORT_DATE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setDateRange(opt.key)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    dateRange === opt.key
                      ? 'jevan-btn-primary'
                      : 'text-[#5A4B46] hover:text-[#1F1210]'
                  }`}
                >
                  {opt.key === 'custom' && <Calendar className="h-3 w-3" />}
                  {opt.label}
                </button>
              ))}
            </div>

            {dateRange === 'custom' && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <input
                  type="date"
                  aria-label="Custom start date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="rounded-xl border border-[#681D1C]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F1210]"
                />
                <span className="text-[#7F6F69]">to</span>
                <input
                  type="date"
                  aria-label="Custom end date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="rounded-xl border border-[#681D1C]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F1210]"
                />
              </div>
            )}
          </div>

          {/* Category Filter + Ingredient Search */}
          <div className="flex flex-wrap items-center gap-2 flex-1 justify-end min-w-[260px]">
            <select
              aria-label="Filter by ingredient category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-[#681D1C]/18 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
            >
              <option value="All">All Categories</option>
              {(snapshot?.categories ?? []).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ingredient or SKU..."
                className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Supabase Dependency Notice (Transparent when client not configured) */}
      {showDepBanner &&
        snapshot &&
        !snapshot.dependencyStatus.availableInWorkspace && (
          <div className="jevan-glass-subtle flex items-start justify-between gap-3 rounded-2xl border border-[#D97706]/25 px-4 py-2.5 text-xs text-[#5A4B46]">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
              <div>
                <strong className="text-[#1F1210]">
                  Local Repository Dataset Active:
                </strong>{' '}
                `@supabase/supabase-js` and Supabase env credentials are not
                configured in this workspace. All figures are calculated
                strictly from <strong>{outlet.name}</strong>&apos;s existing
                catalog &amp; movement records ({snapshot.matchedTransactionsCount}{' '}
                matched ledger record
                {snapshot.matchedTransactionsCount === 1 ? '' : 's'} in range).
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowDepBanner(false)}
              aria-label="Dismiss data source notice"
              className="rounded-lg p-1 text-[#7F6F69] hover:text-[#1F1210] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

      {/* Loading / Error / Report Body */}
      {loading && !snapshot ? (
        <OutletDashboardSkeleton />
      ) : error ? (
        <OutletDashboardErrorState
          message={error}
          onRetry={loadReport}
        />
      ) : snapshot ? (
        <>
          {/* 3. STOCK OVERVIEW CARDS */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {[
              {
                key: 'all' as const,
                title: 'Total Stock Items',
                value: String(snapshot.overview.totalStockItems),
                sub: `${snapshot.categories.length} Categories`,
                icon: Boxes,
                tone: 'text-[#681D1C]',
              },
              {
                key: 'inStock' as const,
                title: 'Available Stock Value',
                value: formatINR(snapshot.overview.availableStockValue),
                sub: 'Closing valuation',
                icon: IndianRupee,
                tone: 'text-[#15965B]',
              },
              {
                key: 'purchased' as const,
                title: 'Total Stock Purchased',
                value: formatINR(snapshot.overview.totalPurchasedValue),
                sub: `${fmtQty(snapshot.overview.totalPurchasedQty)} units in period`,
                icon: TrendingUp,
                tone: 'text-[#2563EB]',
              },
              {
                key: 'consumed' as const,
                title: 'Stock Consumed',
                value: formatINR(snapshot.overview.totalConsumedValue),
                sub: `${fmtQty(snapshot.overview.totalConsumedQty)} units used`,
                icon: TrendingDown,
                tone: 'text-[#681D1C]',
              },
              {
                key: 'lowStock' as const,
                title: 'Low Stock Items',
                value: String(snapshot.overview.lowStockCount),
                sub: `${snapshot.overview.outOfStockCount} out of stock`,
                icon: AlertTriangle,
                tone: 'text-[#B45309]',
              },
              {
                key: 'wastage' as const,
                title: 'Wastage',
                value: formatINR(snapshot.overview.totalWastageValue),
                sub: `${fmtQty(snapshot.overview.totalWastageQty)} units wasted`,
                icon: Trash2,
                tone: 'text-[#DC4545]',
              },
            ].map((card) => {
              const Icon = card.icon;
              const isSelected = cardFilter === card.key;
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => handleCardToggle(card.key)}
                  className={`jevan-card p-3.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? 'ring-2 ring-[#681D1C] bg-[#FAF6F0]'
                      : 'hover:border-[#681D1C]/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#5A4B46]">
                      {card.title}
                    </span>
                    <span className="rounded-lg bg-[#F7EAE0]/85 p-1.5">
                      <Icon className={`h-3.5 w-3.5 ${card.tone}`} />
                    </span>
                  </div>
                  <div>
                    <p className="font-display text-lg font-bold text-[#1F1210] tabular-nums">
                      {card.value}
                    </p>
                    <p className="text-[11px] text-[#7F6F69]">{card.sub}</p>
                  </div>
                </button>
              );
            })}
          </section>

          {/* 4. STOCK MOVEMENT SUMMARY & 7. STOCK VALUATION SUMMARY */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* LEFT: Stock Movement Summary */}
            <div className="jevan-card p-4 sm:p-5 space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#681D1C]/10 pb-3">
                <div>
                  <h2 className="font-display text-[15px] font-bold text-[#1F1210]">
                    Stock Movement Summary
                  </h2>
                  <p className="text-[11px] text-[#5A4B46]">
                    Closing Stock = Opening + Purchases + Transfers In −
                    Consumption − Wastage − Transfers Out ± Adjustments
                  </p>
                </div>
                <span className="rounded-lg bg-[#FAF6F0] border border-[#681D1C]/15 px-2.5 py-1 text-[11px] font-bold text-[#681D1C] tabular-nums">
                  Closing: {fmtQty(snapshot.movementSummary.closingStock)} units
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                {[
                  {
                    label: 'Opening Stock',
                    val: fmtQty(snapshot.movementSummary.openingStock),
                    cls: 'text-[#1F1210]',
                  },
                  {
                    label: 'Purchases (+)',
                    val: `+${fmtQty(snapshot.movementSummary.purchases)}`,
                    cls: 'text-[#15965B]',
                  },
                  {
                    label: 'Transfers In (+)',
                    val: `+${fmtQty(snapshot.movementSummary.transfersIn)}`,
                    cls: 'text-[#2563EB]',
                  },
                  {
                    label: 'Stock Consumed (-)',
                    val: `-${fmtQty(snapshot.movementSummary.consumed)}`,
                    cls: 'text-[#681D1C]',
                  },
                  {
                    label: 'Wastage (-)',
                    val: `-${fmtQty(snapshot.movementSummary.wastage)}`,
                    cls: 'text-[#DC4545]',
                  },
                  {
                    label: 'Transfers Out (-)',
                    val: `-${fmtQty(snapshot.movementSummary.transfersOut)}`,
                    cls: 'text-[#B45309]',
                  },
                  {
                    label: 'Adjustments (±)',
                    val:
                      snapshot.movementSummary.adjustments >= 0
                        ? `+${fmtQty(snapshot.movementSummary.adjustments)}`
                        : fmtQty(snapshot.movementSummary.adjustments),
                    cls: 'text-[#5A4B46]',
                  },
                  {
                    label: 'Closing Stock (=)',
                    val: fmtQty(snapshot.movementSummary.closingStock),
                    cls: 'text-[#1F1210]',
                    highlight: true,
                  },
                ].map((m) => (
                  <div
                    key={m.label}
                    className={`rounded-xl border p-2.5 ${
                      m.highlight
                        ? 'border-[#681D1C]/30 bg-[#F7EAE0]/65'
                        : 'border-[#681D1C]/10 bg-white/90'
                    }`}
                  >
                    <p className="text-[10.5px] font-semibold text-[#7F6F69]">
                      {m.label}
                    </p>
                    <p
                      className={`mt-0.5 font-display text-sm font-bold tabular-nums ${m.cls}`}
                    >
                      {m.val}
                    </p>
                  </div>
                ))}
              </div>

              {/* Compact Recharts Visual */}
              <div className="h-44 w-full pt-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={movementChartData}
                    margin={{ top: 6, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(104, 29, 28, 0.08)"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10.5, fill: '#5A4B46' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10.5, fill: '#7F6F69' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val: number) => [
                        `${fmtQty(val)} units`,
                        'Quantity',
                      ]}
                      contentStyle={{
                        borderRadius: 12,
                        borderColor: 'rgba(104,29,28,0.18)',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="qty" radius={[6, 6, 0, 0]} maxBarSize={36}>
                      {movementChartData.map((entry) => (
                        <Cell key={entry.label} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* RIGHT: Stock Valuation Summary */}
            <div className="jevan-card p-4 sm:p-5 flex flex-col justify-between gap-4 lg:col-span-5">
              <div className="space-y-3">
                <div className="border-b border-[#681D1C]/10 pb-3">
                  <h2 className="font-display text-[15px] font-bold text-[#1F1210]">
                    Stock Valuation Summary
                  </h2>
                  <p className="text-[11px] text-[#5A4B46]">
                    Weighted-Average Purchase Cost valuation (excludes selling
                    prices)
                  </p>
                </div>

                <div className="space-y-2 text-xs">
                  {[
                    {
                      label: 'Opening Stock Value',
                      val: snapshot.valuationSummary.openingStockValue,
                      tone: 'text-[#1F1210]',
                    },
                    {
                      label: 'Purchased Stock Value',
                      val: snapshot.valuationSummary.purchasedStockValue,
                      tone: 'text-[#15965B]',
                    },
                    {
                      label: 'Consumed Stock Value',
                      val: snapshot.valuationSummary.consumedStockValue,
                      tone: 'text-[#681D1C]',
                    },
                    {
                      label: 'Wastage Value',
                      val: snapshot.valuationSummary.wastageValue,
                      tone: 'text-[#DC4545]',
                    },
                  ].map((v) => (
                    <div
                      key={v.label}
                      className="flex items-center justify-between rounded-xl border border-[#681D1C]/10 bg-white/95 px-3.5 py-2.5"
                    >
                      <span className="font-medium text-[#5A4B46]">
                        {v.label}
                      </span>
                      <span
                        className={`font-display text-sm font-bold tabular-nums ${v.tone}`}
                      >
                        {formatINR(v.val)}
                      </span>
                    </div>
                  ))}

                  <div className="flex items-center justify-between rounded-xl border border-[#681D1C]/30 bg-[#F7EAE0]/75 px-3.5 py-3">
                    <span className="font-bold text-[#1F1210]">
                      Closing Stock Value
                    </span>
                    <span className="font-display text-base font-bold tabular-nums text-[#681D1C]">
                      {formatINR(snapshot.valuationSummary.closingStockValue)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="jevan-glass-subtle rounded-xl p-3 text-[11px] text-[#5A4B46] space-y-1">
                <p className="font-semibold text-[#1F1210]">
                  Valuation Method: Weighted-Average Purchase Cost
                </p>
                <p>
                  Calculated strictly from ingredient purchase unit prices in{' '}
                  <strong>{outlet.name}</strong>.
                  {snapshot.valuationSummary.itemsMissingCostCount > 0 && (
                    <span>
                      {' '}
                      {snapshot.valuationSummary.itemsMissingCostCount}{' '}
                      movement-only item(s) lack purchase cost metadata and are
                      marked <em>Cost N/A</em> without estimation.
                    </span>
                  )}
                </p>
              </div>
            </div>
          </section>

          {/* 5 & 6. INGREDIENT-WISE STOCK SUMMARY TABLE + STOCK STATUS INDICATORS */}
          <section
            ref={ingredientTableRef}
            id="ingredient-stock-table"
            className="jevan-card overflow-hidden"
          >
            <div className="border-b border-[#681D1C]/12 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-[15px] font-bold text-[#1F1210]">
                    Ingredient-wise Stock Summary
                  </h2>
                  <p className="text-[11px] text-[#5A4B46]">
                    Click any status badge to filter or click Details to inspect
                    full stock movement &amp; cost calculation
                  </p>
                </div>

                {/* Sort Controls */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    aria-label="Sort ingredient table"
                    value={sortField}
                    onChange={(e) => setSortField(e.target.value as SortField)}
                    className="rounded-xl border border-[#681D1C]/18 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
                  >
                    <option value="name">Sort: Ingredient Name</option>
                    <option value="closingStock">Sort: Closing Qty</option>
                    <option value="closingValue">Sort: Stock Value</option>
                    <option value="status">Sort: Stock Status</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setSortAsc((p) => !p)}
                    className="jevan-btn-glass inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <ArrowDownUp className="h-3.5 w-3.5 text-[#681D1C]" />
                    {sortAsc ? 'Asc' : 'Desc'}
                  </button>
                </div>
              </div>

              {/* Status Filter Pills + Active Overview Card Reset */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      'All',
                      'Available',
                      'Low Stock',
                      'Out of Stock',
                      'Overstock',
                    ] as const
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        statusFilter === st
                          ? 'jevan-btn-primary'
                          : 'jevan-btn-glass text-[#5A4B46]'
                      }`}
                    >
                      {st} ({statusCounts[st]})
                    </button>
                  ))}
                </div>

                {(cardFilter !== 'all' ||
                  statusFilter !== 'All' ||
                  categoryFilter !== 'All' ||
                  searchQuery.trim() !== '') && (
                  <button
                    type="button"
                    onClick={clearTableFilters}
                    className="text-[11px] font-bold text-[#681D1C] hover:underline cursor-pointer"
                  >
                    Reset Table Filters
                  </button>
                )}
              </div>
            </div>

            {filteredIngredients.length === 0 ? (
              <div className="p-6">
                <SectionEmptyState
                  title="No matching ingredients found"
                  description="Try clearing your search query, status badge filter, or category filter."
                  actionLabel="Clear All Filters"
                  onAction={clearTableFilters}
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[10.5px] font-bold uppercase tracking-wider text-[#5A4B46]">
                        <th className="px-4 py-3">Ingredient Name</th>
                        <th className="px-3 py-3">Category</th>
                        <th className="px-3 py-3">Unit</th>
                        <th className="px-3 py-3 text-right">Opening Stock</th>
                        <th className="px-3 py-3 text-right">Purchased</th>
                        <th className="px-3 py-3 text-right">Consumed</th>
                        <th className="px-3 py-3 text-right">Wastage</th>
                        <th className="px-3 py-3 text-right">Adjustments</th>
                        <th className="px-3 py-3 text-right">Closing Stock</th>
                        <th className="px-3 py-3 text-right">Stock Value</th>
                        <th className="px-3 py-3">Stock Status</th>
                        <th className="px-4 py-3 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#681D1C]/10">
                      {paginatedIngredients.map((row) => (
                        <tr
                          key={row.id}
                          className="hover:bg-[#FBF7F1]/85 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <p className="font-bold text-[#1F1210]">
                              {row.name}
                            </p>
                            <p className="text-[10.5px] text-[#7F6F69]">
                              {row.sku} • Min: {fmtQty(row.minStockLevel)}{' '}
                              {row.unit}
                            </p>
                          </td>
                          <td className="px-3 py-3 text-[#5A4B46]">
                            {row.category}
                          </td>
                          <td className="px-3 py-3 uppercase text-[11px] font-semibold text-[#7F6F69]">
                            {row.unit}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-[#5A4B46]">
                            {fmtQty(row.openingStock)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums font-semibold text-[#15965B]">
                            {row.purchases > 0
                              ? `+${fmtQty(row.purchases)}`
                              : '0'}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-[#681D1C]">
                            {fmtQty(row.consumed)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-[#DC4545]">
                            {fmtQty(row.wastage)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-[#5A4B46]">
                            {row.adjustments > 0
                              ? `+${fmtQty(row.adjustments)}`
                              : fmtQty(row.adjustments)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums font-bold text-[#1F1210]">
                            {fmtQty(row.closingStock)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums font-bold text-[#1F1210]">
                            {row.hasMissingCost ? (
                              <span className="text-[11px] font-medium text-[#7F6F69]">
                                Cost N/A
                              </span>
                            ) : (
                              formatINR(row.closingValue)
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <button
                              type="button"
                              onClick={() =>
                                setStatusFilter((prev) =>
                                  prev === row.status ? 'All' : row.status
                                )
                              }
                              title="Click to filter by status"
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold cursor-pointer ${
                                STATUS_BADGE_CLASSES[row.status]
                              }`}
                            >
                              {row.status}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setDetailTarget(row)}
                              className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                            >
                              <Eye className="h-3 w-3" />
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#681D1C]/10 bg-[#FAF6F0]/60 px-4 py-3 text-xs">
                  <div className="flex items-center gap-2 text-[#5A4B46]">
                    <span>
                      Showing {(safePage - 1) * pageSize + 1}–
                      {Math.min(
                        safePage * pageSize,
                        filteredIngredients.length
                      )}{' '}
                      of {filteredIngredients.length} ingredients
                    </span>
                    <select
                      aria-label="Rows per page"
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value))}
                      className="rounded-lg border border-[#681D1C]/18 bg-white px-2 py-1 text-xs font-semibold"
                    >
                      <option value={5}>5 / page</option>
                      <option value={10}>10 / page</option>
                      <option value={25}>25 / page</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <span className="px-2 font-semibold text-[#1F1210]">
                      Page {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer disabled:opacity-40"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* 8. CATEGORY-WISE STOCK SUMMARY */}
          <section className="jevan-card overflow-hidden">
            <div className="border-b border-[#681D1C]/12 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[15px] font-bold text-[#1F1210]">
                  Category-wise Stock Summary
                </h2>
                <p className="text-[11px] text-[#5A4B46]">
                  Click any category to view its ingredients in the detailed
                  stock ledger above
                </p>
              </div>
              {categoryFilter !== 'All' && (
                <button
                  type="button"
                  onClick={() => setCategoryFilter('All')}
                  className="jevan-btn-glass rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Show All Categories
                </button>
              )}
            </div>

            {visibleCategorySummaries.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#7F6F69]">
                No ingredient categories recorded for {outlet.name}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[10.5px] font-bold uppercase tracking-wider text-[#5A4B46]">
                      <th className="px-4 py-3">Category Name</th>
                      <th className="px-4 py-3 text-right">
                        Total Ingredients
                      </th>
                      <th className="px-4 py-3 text-right">
                        Available Quantity
                      </th>
                      <th className="px-4 py-3 text-right">Stock Value</th>
                      <th className="px-4 py-3 text-right">Low Stock Items</th>
                      <th className="px-4 py-3 text-right">
                        Out-of-Stock Items
                      </th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#681D1C]/10">
                    {visibleCategorySummaries.map((cat) => (
                      <tr
                        key={cat.category}
                        className="hover:bg-[#FBF7F1]/85 transition-colors"
                      >
                        <td className="px-4 py-3 font-bold text-[#1F1210]">
                          {cat.category}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-semibold">
                          {cat.totalIngredients}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {fmtQty(cat.availableQuantity)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-bold text-[#681D1C]">
                          {formatINR(cat.stockValue)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              cat.lowStockItems > 0
                                ? 'bg-[#FEF3C7] text-[#B45309]'
                                : 'text-[#7F6F69]'
                            }`}
                          >
                            {cat.lowStockItems}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              cat.outOfStockItems > 0
                                ? 'bg-[#FEE2E2] text-[#DC4545]'
                                : 'text-[#7F6F69]'
                            }`}
                          >
                            {cat.outOfStockItems}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleSelectCategoryRow(cat.category)}
                            className="jevan-btn-glass rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[#681D1C] cursor-pointer"
                          >
                            View Ingredients
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 9. LOW STOCK SUMMARY & 10. WASTAGE SUMMARY */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* LEFT: Low Stock Summary + Purchase Request Reuse */}
            <div className="jevan-card overflow-hidden xl:col-span-7">
              <div className="border-b border-[#681D1C]/12 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-[#B45309]" />
                    Low Stock Summary ({visibleLowStock.length})
                  </h2>
                  <p className="text-[11px] text-[#5A4B46]">
                    Ingredients at or below minimum par level with reorder
                    estimates
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateOutlet('outlet-pur-orders')}
                  className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#681D1C] cursor-pointer"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  Purchase Orders (
                  {snapshot.existingPendingPoCount +
                    outletRaisedRequests.length}
                  )
                </button>
              </div>

              {visibleLowStock.length === 0 ? (
                <div className="p-6">
                  <SectionEmptyState
                    title="No Low Stock Items"
                    description={`All filtered ingredients at ${outlet.name} are comfortably above minimum stock levels.`}
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[10.5px] font-bold uppercase tracking-wider text-[#5A4B46]">
                        <th className="px-4 py-2.5">Ingredient</th>
                        <th className="px-3 py-2.5 text-right">Current</th>
                        <th className="px-3 py-2.5 text-right">Min Level</th>
                        <th className="px-3 py-2.5 text-right">Reorder Qty</th>
                        <th className="px-3 py-2.5">Preferred Supplier</th>
                        <th className="px-4 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#681D1C]/10">
                      {visibleLowStock.map((item) => {
                        const existingPo = outletRaisedRequests.find((po) =>
                          po.itemsSummary
                            .toLowerCase()
                            .includes(item.ingredientName.toLowerCase())
                        );
                        return (
                          <tr
                            key={item.id}
                            className="hover:bg-[#FBF7F1]/80 align-middle"
                          >
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#1F1210]">
                                {item.ingredientName}
                              </p>
                              <span
                                className={`mt-0.5 inline-block rounded-full border px-2 py-0.2 text-[10px] font-bold ${
                                  STATUS_BADGE_CLASSES[item.status]
                                }`}
                              >
                                {item.status}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-right tabular-nums font-bold text-[#DC4545]">
                              {fmtQty(item.currentQty)} {item.unit}
                            </td>
                            <td className="px-3 py-3 text-right tabular-nums text-[#5A4B46]">
                              {fmtQty(item.minStockLevel)} {item.unit}
                            </td>
                            <td className="px-3 py-3 text-right tabular-nums font-bold text-[#681D1C]">
                              {item.suggestedReorderQty} {item.unit}
                            </td>
                            <td className="px-3 py-3 text-[#5A4B46]">
                              {item.preferredSupplier ?? 'Not Assigned'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {existingPo ? (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-[#E6F6EE] px-2.5 py-1 text-[11px] font-bold text-[#15965B]">
                                  <PackageCheck className="h-3.5 w-3.5" />
                                  {existingPo.poNumber}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPrModalTarget({
                                      ingredientName: item.ingredientName,
                                      category: item.category,
                                      unit: item.unit,
                                      qty: String(item.suggestedReorderQty),
                                      supplier:
                                        item.preferredSupplier ??
                                        outletSuppliers[0]?.name ??
                                        '',
                                      unitCost: item.weightedAvgCost ?? 0,
                                    })
                                  }
                                  className="jevan-btn-primary rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                                >
                                  Create Purchase Request
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* RIGHT: Wastage Summary */}
            <div className="jevan-card overflow-hidden xl:col-span-5">
              <div className="border-b border-[#681D1C]/12 p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
                    <Trash2 className="h-4 w-4 text-[#DC4545]" />
                    Wastage Summary
                  </h2>
                  <span className="rounded-lg bg-[#FEE2E2] px-2.5 py-0.5 text-xs font-bold text-[#DC4545] tabular-nums">
                    {formatINR(wastageTotals.value)}
                  </span>
                </div>
                <p className="text-[11px] text-[#5A4B46]">
                  Total Wastage:{' '}
                  <strong>{fmtQty(wastageTotals.qty)} units</strong> across{' '}
                  {visibleWastage.length} log entries in{' '}
                  {snapshot.dateWindow.label}
                </p>
              </div>

              {visibleWastage.length === 0 ? (
                <div className="p-6">
                  <SectionEmptyState
                    title="No Wastage Recorded"
                    description={`Zero wastage transactions found for ${outlet.name} in ${snapshot.dateWindow.label}.`}
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[10.5px] font-bold uppercase tracking-wider text-[#5A4B46]">
                        <th className="px-4 py-2.5">Ingredient</th>
                        <th className="px-3 py-2.5 text-right">Qty / Value</th>
                        <th className="px-3 py-2.5">Reason</th>
                        <th className="px-4 py-2.5 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#681D1C]/10">
                      {visibleWastage.map((w) => (
                        <tr key={w.id} className="hover:bg-[#FBF7F1]/80">
                          <td className="px-4 py-2.5">
                            <p className="font-bold text-[#1F1210]">
                              {w.ingredientName}
                            </p>
                            <p className="text-[10.5px] text-[#7F6F69] truncate max-w-[180px]">
                              {w.rawNote}
                            </p>
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            <p className="font-bold text-[#DC4545]">
                              {fmtQty(w.qtyWasted)} {w.unit}
                            </p>
                            <p className="text-[10.5px] text-[#5A4B46]">
                              {formatINR(w.wastageValue)}
                            </p>
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                WASTAGE_REASON_CLASSES[w.reason]
                              }`}
                            >
                              {w.reason}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right text-[11px] text-[#5A4B46]">
                            {w.date}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* EXPIRING STOCK SECTION */}
          <section className="jevan-card p-4 sm:p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm sm:text-base font-bold text-[#1F1210]">
                  Expiring Stock &amp; Batch Tracking
                </h2>
                <p className="text-xs text-[#5A4B46]">
                  Opening Stock Value: <strong>{formatINR(snapshot.valuationSummary.openingStockValue)}</strong> · Out-of-Stock Items:{' '}
                  <strong className="text-[#DC4545]">{statusCounts['Out of Stock']}</strong>
                </p>
              </div>
            </div>
            <SectionEmptyState
              title="No batch expiry dates configured"
              description="Current inventory schema tracks SKUs and quantities per outlet without batch numbers or expiry dates; add batch/expiry columns to track near-expiry alerts here."
            />
          </section>
        </>
      ) : null}

      {/* Individual Ingredient Detail Modal */}
      {detailTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setDetailTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-2xl overflow-hidden rounded-2xl shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#EFE7DC]/80 px-5 py-3.5">
              <div>
                <h2 className="font-display text-base font-bold text-[#1F1210]">
                  {detailTarget.name}
                </h2>
                <p className="text-[11px] text-[#5A4B46]">
                  SKU: {detailTarget.sku} • {detailTarget.category} • Unit:{' '}
                  {detailTarget.unit.toUpperCase()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="rounded-lg p-1 text-[#5A4B46] hover:bg-[#681D1C]/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
              {/* Cost & Threshold Info */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl border border-[#681D1C]/12 bg-white p-3">
                  <p className="text-[10.5px] text-[#7F6F69]">
                    Weighted Avg Cost
                  </p>
                  <p className="font-bold text-[#1F1210] mt-0.5 tabular-nums">
                    {detailTarget.weightedAvgCost !== null
                      ? `${formatINR(detailTarget.weightedAvgCost)} / ${detailTarget.unit}`
                      : 'Unavailable'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#681D1C]/12 bg-white p-3">
                  <p className="text-[10.5px] text-[#7F6F69]">
                    Closing Stock Value
                  </p>
                  <p className="font-bold text-[#681D1C] mt-0.5 tabular-nums">
                    {detailTarget.hasMissingCost
                      ? 'Cost N/A'
                      : formatINR(detailTarget.closingValue)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#681D1C]/12 bg-white p-3">
                  <p className="text-[10.5px] text-[#7F6F69]">
                    Min / Max Level
                  </p>
                  <p className="font-bold text-[#1F1210] mt-0.5 tabular-nums">
                    {fmtQty(detailTarget.minStockLevel)} /{' '}
                    {detailTarget.maxStockLevel !== null
                      ? fmtQty(detailTarget.maxStockLevel)
                      : '—'}{' '}
                    {detailTarget.unit}
                  </p>
                </div>
                <div className="rounded-xl border border-[#681D1C]/12 bg-white p-3">
                  <p className="text-[10.5px] text-[#7F6F69]">
                    Preferred Supplier
                  </p>
                  <p className="font-bold text-[#1F1210] mt-0.5 truncate">
                    {detailTarget.preferredSupplier ?? 'Not Assigned'}
                  </p>
                </div>
              </div>

              {/* Reconciliation Equation Breakdown */}
              <div className="rounded-xl border border-[#681D1C]/12 bg-[#FAF6F0]/80 p-3.5 space-y-2">
                <p className="font-bold text-[#681D1C]">
                  Stock Movement Equation Breakdown
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div>
                    Opening:{' '}
                    <strong>{fmtQty(detailTarget.openingStock)}</strong>
                  </div>
                  <div className="text-[#15965B]">
                    Purchases:{' '}
                    <strong>+{fmtQty(detailTarget.purchases)}</strong>
                  </div>
                  <div className="text-[#2563EB]">
                    Transfers In:{' '}
                    <strong>+{fmtQty(detailTarget.transfersIn)}</strong>
                  </div>
                  <div className="text-[#681D1C]">
                    Consumed:{' '}
                    <strong>-{fmtQty(detailTarget.consumed)}</strong>
                  </div>
                  <div className="text-[#DC4545]">
                    Wastage: <strong>-{fmtQty(detailTarget.wastage)}</strong>
                  </div>
                  <div className="text-[#B45309]">
                    Transfers Out:{' '}
                    <strong>-{fmtQty(detailTarget.transfersOut)}</strong>
                  </div>
                  <div>
                    Adjustments:{' '}
                    <strong>
                      {detailTarget.adjustments >= 0
                        ? `+${fmtQty(detailTarget.adjustments)}`
                        : fmtQty(detailTarget.adjustments)}
                    </strong>
                  </div>
                  <div>
                    Closing:{' '}
                    <strong className="text-[#681D1C]">
                      {fmtQty(detailTarget.closingStock)} {detailTarget.unit}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Ingredient Transactions Log */}
              <div className="space-y-2">
                <p className="font-bold text-[#1F1210]">
                  Recorded Transactions in Period (
                  {detailTarget.movements.length})
                </p>
                {detailTarget.movements.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#681D1C]/20 p-4 text-center text-[#7F6F69]">
                    No inventory movement transactions recorded in this date
                    range.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {detailTarget.movements.map((mov) => (
                      <div
                        key={mov.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#681D1C]/10 bg-white px-3 py-2"
                      >
                        <div>
                          <p className="font-semibold text-[#1F1210]">
                            {mov.kind} •{' '}
                            <span className="font-mono text-[11px] text-[#681D1C]">
                              {mov.reference}
                            </span>
                          </p>
                          <p className="text-[11px] text-[#5A4B46]">
                            {mov.note} ({mov.actor})
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold tabular-nums">
                            {mov.qty >= 0
                              ? `+${fmtQty(mov.qty)}`
                              : fmtQty(mov.qty)}{' '}
                            {mov.unit}
                          </p>
                          <p className="text-[10.5px] text-[#7F6F69]">
                            {mov.date}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-[#681D1C]/12 px-5 py-3 flex justify-end">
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
      )}

      {/* Create Purchase Request Modal (Reusing PO workflow contract) */}
      {prModalTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setPrModalTarget(null)}
        >
          <form
            onSubmit={handleSubmitPurchaseRequest}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Create Purchase Request — {outlet.name}
              </h2>
              <button
                type="button"
                onClick={() => setPrModalTarget(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Ingredient
                </label>
                <input
                  type="text"
                  readOnly
                  value={`${prModalTarget.ingredientName} (${prModalTarget.category})`}
                  className="w-full rounded-xl border border-[#681D1C]/15 bg-[#FAF6F0] px-3 py-2 font-semibold text-[#1F1210]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Request Quantity ({prModalTarget.unit})
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="0.5"
                    required
                    value={prModalTarget.qty}
                    onChange={(e) =>
                      setPrModalTarget((prev) =>
                        prev ? { ...prev, qty: e.target.value } : null
                      )
                    }
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-bold text-[#1F1210]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Estimated Cost (Purchase Rate)
                  </label>
                  <div className="rounded-xl border border-[#681D1C]/15 bg-[#FAF6F0] px-3 py-2 font-bold text-[#681D1C] tabular-nums">
                    {prModalTarget.unitCost > 0
                      ? formatINR(
                          (Number(prModalTarget.qty) || 0) *
                            prModalTarget.unitCost
                        )
                      : 'Cost N/A'}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Supplier
                </label>
                {outletSuppliers.length > 0 ? (
                  <select
                    value={prModalTarget.supplier}
                    onChange={(e) =>
                      setPrModalTarget((prev) =>
                        prev ? { ...prev, supplier: e.target.value } : null
                      )
                    }
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
                  >
                    {outletSuppliers.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name} ({s.category})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={prModalTarget.supplier}
                    onChange={(e) =>
                      setPrModalTarget((prev) =>
                        prev ? { ...prev, supplier: e.target.value } : null
                      )
                    }
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                  />
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPrModalTarget(null)}
                className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                Submit Purchase Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
