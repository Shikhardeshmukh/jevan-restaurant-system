import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  Award,
  BarChart3,
  Calendar,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  IndianRupee,
  Info,
  Layers,
  Minus,
  Package,
  Printer,
  Search,
  Sparkles,
  Tag,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DateRangeKey, OUTLETS, OutletId } from '../../data/dashboardData';
import { AuthRole, SpecificOutletId } from '../../data/outletOperationsData';
import {
  ItemDietaryFilter,
  ItemWiseSalesRow,
  ItemWiseSalesSnapshot,
  ItemWiseSortKey,
  applyItemWiseViewFilters,
  fetchItemWiseSalesSnapshot,
} from '../../services/itemWiseSalesService';
import { SalesChannelName } from '../../services/salesOverviewService';
import {
  OutletDashboardErrorState,
  OutletDashboardSkeleton,
  SectionEmptyState,
} from '../outlet-dashboard/OutletDashboardStates';
import { formatINR } from '../../utils/format';

interface ItemWiseSalesDashboardProps {
  selectedOutlet: OutletId;
  authRole: AuthRole;
  assignedOutletId: SpecificOutletId;
  onActionToast: (msg: string) => void;
}

const DATE_RANGE_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'thisWeek', label: 'This Week' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'custom', label: 'Custom Date Range' },
];

const CHANNELS: SalesChannelName[] = [
  'Dine-in',
  'Takeaway',
  'Direct Delivery',
  'Swiggy',
  'Zomato',
];

function escapeCsvValue(val: string | number): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function escapeHtml(val: string | number): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const ItemThumb: React.FC<{ item: ItemWiseSalesRow; size?: 'sm' | 'md' }> = ({
  item,
  size = 'sm',
}) => {
  const dims = size === 'sm' ? 'h-8 w-8 text-[10px]' : 'h-10 w-10 text-xs';
  if (item.imageUrl) {
    return (
      <img
        src={item.imageUrl}
        alt={item.itemName}
        className={`${dims} rounded-lg object-cover border border-[#E6D8CA] shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${dims} rounded-lg bg-[#F6F0E8] border border-[#E6D8CA] flex items-center justify-center font-bold text-[#681D1C] shrink-0`}
      title={item.hasImage ? item.imageLabel ?? item.itemName : 'No menu cover image'}
    >
      {item.itemName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()}
    </div>
  );
};

const DietaryDot: React.FC<{ isVeg: boolean }> = ({ isVeg }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
      isVeg
        ? 'border-[#15803D]/30 bg-[#F0FDF4] text-[#15803D]'
        : 'border-[#B91C1C]/30 bg-[#FEF2F2] text-[#B91C1C]'
    }`}
  >
    <span
      className={`h-1.5 w-1.5 rounded-full ${
        isVeg ? 'bg-[#15803D]' : 'bg-[#B91C1C]'
      }`}
    />
    {isVeg ? 'Veg' : 'Non-Veg'}
  </span>
);

export const ItemWiseSalesDashboard: React.FC<ItemWiseSalesDashboardProps> = ({
  selectedOutlet,
  authRole,
  assignedOutletId,
  onActionToast,
}) => {
  const allSpecificOutlets = useMemo(
    () => OUTLETS.filter((o) => o.id !== 'jevan-store'),
    []
  );

  // Authorized outlets enforced according to user role
  const authorizedOutlets = useMemo(() => {
    if (authRole === 'owner') {
      return allSpecificOutlets;
    }
    const assigned = allSpecificOutlets.find((o) => o.id === assignedOutletId);
    return assigned ? [assigned] : allSpecificOutlets.slice(0, 1);
  }, [authRole, assignedOutletId, allSpecificOutlets]);

  const initialOutletSelection = useMemo<string>(() => {
    if (authRole !== 'owner') {
      return assignedOutletId;
    }
    if (
      selectedOutlet !== 'all' &&
      selectedOutlet !== 'jevan-store' &&
      authorizedOutlets.some((o) => o.id === selectedOutlet)
    ) {
      return selectedOutlet;
    }
    return 'all-authorized';
  }, [authRole, assignedOutletId, selectedOutlet, authorizedOutlets]);

  // Filter state
  const [dateRange, setDateRange] = useState<DateRangeKey>('thisMonth');
  const [customStartDate, setCustomStartDate] = useState<string>('2026-12-01');
  const [customEndDate, setCustomEndDate] = useState<string>('2026-12-14');
  const [channelFilter, setChannelFilter] = useState<'All' | SalesChannelName>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [dietaryFilter, setDietaryFilter] = useState<ItemDietaryFilter>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<ItemWiseSortKey>('highestQty');
  const [topLimit, setTopLimit] = useState<5 | 10>(5);
  const [lowPerformMode, setLowPerformMode] = useState<'zero' | 'lowestSold'>('zero');
  const [tableShowZeroSales, setTableShowZeroSales] = useState<boolean>(false);

  // Pagination & modals
  const [page, setPage] = useState<number>(1);
  const pageSize = 10;
  const [channelPage, setChannelPage] = useState<number>(1);
  const channelPageSize = 8;
  const [selectedItemModal, setSelectedItemModal] = useState<ItemWiseSalesRow | null>(
    null
  );
  const [showLimitations, setShowLimitations] = useState<boolean>(false);

  // Snapshot data state
  const [snapshot, setSnapshot] = useState<ItemWiseSalesSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const selectedOutletsForQuery = useMemo(() => {
    if (authRole === 'owner' && initialOutletSelection === 'all-authorized') {
      return authorizedOutlets;
    }
    const found = authorizedOutlets.find((o) => o.id === initialOutletSelection);
    return found ? [found] : [authorizedOutlets[0]];
  }, [authRole, initialOutletSelection, authorizedOutlets]);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchItemWiseSalesSnapshot({
        selectedOutlets: selectedOutletsForQuery,
        dateRange,
        customStartDate,
        customEndDate,
        channelFilter,
      });
      setSnapshot(result);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to compute Item-wise Sales.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [
    selectedOutletsForQuery,
    dateRange,
    customStartDate,
    customEndDate,
    channelFilter,
  ]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  // Guard profit sorting when reliable cost data is absent
  useEffect(() => {
    if (
      snapshot &&
      !snapshot.hasAnyReliableCostData &&
      (sortBy === 'highestProfit' || sortBy === 'highestMargin')
    ) {
      setSortBy('highestRevenue');
    }
  }, [snapshot, sortBy]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setPage(1);
    setChannelPage(1);
  }, [
    initialOutletSelection,
    dateRange,
    customStartDate,
    customEndDate,
    channelFilter,
    categoryFilter,
    dietaryFilter,
    searchQuery,
    sortBy,
    tableShowZeroSales,
  ]);

  const view = useMemo(() => {
    if (!snapshot) return null;
    return applyItemWiseViewFilters({
      snapshot,
      searchQuery,
      categoryFilter,
      dietaryFilter,
      sortBy,
      topLimit,
    });
  }, [
    snapshot,
    searchQuery,
    categoryFilter,
    dietaryFilter,
    sortBy,
    topLimit,
  ]);

  // Table pagination
  const tableRows = useMemo(() => {
    if (!view) return [];
    return tableShowZeroSales ? view.filteredAllItems : view.soldItems;
  }, [view, tableShowZeroSales]);

  const totalPages = Math.max(1, Math.ceil(tableRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return tableRows.slice(start, start + pageSize);
  }, [tableRows, safePage]);

  // Channel table pagination (sold items only)
  const channelTotalPages = useMemo(() => {
    if (!view) return 1;
    return Math.max(1, Math.ceil(view.soldItems.length / channelPageSize));
  }, [view]);
  const safeChannelPage = Math.min(channelPage, channelTotalPages);
  const paginatedChannelRows = useMemo(() => {
    if (!view) return [];
    const start = (safeChannelPage - 1) * channelPageSize;
    return view.soldItems.slice(start, start + channelPageSize);
  }, [view, safeChannelPage]);

  // Export Excel (.csv respecting active filters)
  const handleExportExcel = () => {
    if (!snapshot || !view) return;
    const generatedAt = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
    });
    const lines: string[] = [];

    lines.push(['Report Title', 'Item-wise Sales Report'].map(escapeCsvValue).join(','));
    lines.push(['Outlet Scope', snapshot.outletScopeLabel].map(escapeCsvValue).join(','));
    lines.push(['Date Range', snapshot.dateWindow.label].map(escapeCsvValue).join(','));
    lines.push(
      [
        'Active Filters',
        `Channel=${channelFilter}; Category=${categoryFilter}; Type=${dietaryFilter}; Search=${
          searchQuery || 'None'
        }; Sort=${sortBy}`,
      ]
        .map(escapeCsvValue)
        .join(',')
    );
    lines.push(['Generated On', `${generatedAt} IST`].map(escapeCsvValue).join(','));
    lines.push('');

    lines.push(['KPI SUMMARY'].join(','));
    lines.push(['Total Items Sold', view.kpis.totalItemsSold].map(escapeCsvValue).join(','));
    lines.push(
      ['Total Item Revenue (Pre-Tax Net INR)', view.kpis.totalItemRevenue.toFixed(2)]
        .map(escapeCsvValue)
        .join(',')
    );
    lines.push(['Unique Items Sold', view.kpis.uniqueItemsSold].map(escapeCsvValue).join(','));
    lines.push(
      ['Average Selling Price (INR)', view.kpis.averageSellingPrice.toFixed(2)]
        .map(escapeCsvValue)
        .join(',')
    );
    lines.push(
      [
        'Top Selling Item',
        view.kpis.topSellingItem
          ? `${view.kpis.topSellingItem.name} (${view.kpis.topSellingItem.qty} units)`
          : 'None',
      ]
        .map(escapeCsvValue)
        .join(',')
    );
    lines.push(
      [
        'Top Revenue Item',
        view.kpis.topRevenueItem
          ? `${view.kpis.topRevenueItem.name} (${view.kpis.topRevenueItem.netRevenue.toFixed(2)})`
          : 'None',
      ]
        .map(escapeCsvValue)
        .join(',')
    );
    lines.push('');

    const headers = [
      'Item Name',
      'Category',
      'Type',
      'Quantity Sold',
      'Average Selling Price (INR)',
      'Gross Revenue (INR)',
      'Discount (INR)',
      'Net Revenue (INR)',
      'Tax (INR)',
      ...(snapshot.hasAnyReliableCostData
        ? ['Cost Price (INR)', 'Est. Gross Profit (INR)', 'Profit Margin (%)']
        : []),
    ];
    lines.push(headers.map(escapeCsvValue).join(','));

    for (const r of tableRows) {
      const baseCols: (string | number)[] = [
        r.itemName,
        r.category,
        r.itemTypeLabel,
        r.quantitySold,
        r.averageSellingPrice.toFixed(2),
        r.grossRevenue.toFixed(2),
        r.discount.toFixed(2),
        r.netRevenue.toFixed(2),
        r.tax.toFixed(2),
      ];
      if (snapshot.hasAnyReliableCostData) {
        baseCols.push(
          r.totalCost !== null ? r.totalCost.toFixed(2) : 'Not configured',
          r.estimatedProfit !== null ? r.estimatedProfit.toFixed(2) : 'Not configured',
          r.profitMarginPct !== null ? `${r.profitMarginPct.toFixed(1)}%` : 'Not configured'
        );
      }
      lines.push(baseCols.map(escapeCsvValue).join(','));
    }

    const totalCols: (string | number)[] = [
      'TOTAL',
      '',
      '',
      view.totals.quantitySold,
      view.kpis.averageSellingPrice.toFixed(2),
      view.totals.grossRevenue.toFixed(2),
      view.totals.discount.toFixed(2),
      view.totals.netRevenue.toFixed(2),
      view.totals.tax.toFixed(2),
    ];
    if (snapshot.hasAnyReliableCostData) {
      totalCols.push(
        view.totals.totalCostForConfiguredItems !== null
          ? view.totals.totalCostForConfiguredItems.toFixed(2)
          : '—',
        view.totals.totalProfitForConfiguredItems !== null
          ? view.totals.totalProfitForConfiguredItems.toFixed(2)
          : '—',
        view.totals.avgMarginForConfiguredItems !== null
          ? `${view.totals.avgMarginForConfiguredItems.toFixed(1)}%`
          : '—'
      );
    }
    lines.push(totalCols.map(escapeCsvValue).join(','));

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jevan-item-wise-sales-${snapshot.dateWindow.startDateKey}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onActionToast(`Exported Item-wise Sales Excel CSV (${tableRows.length} items).`);
  };

  // Export PDF (clean formatted printable window)
  const handleExportPdf = () => {
    if (!snapshot || !view) return;
    const generatedAt = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
    });
    const win = window.open('', '_blank', 'width=1100,height=800');
    if (!win) {
      onActionToast('Popup blocked — please allow popups or use Print.');
      return;
    }

    const rowHtml = tableRows
      .map(
        (r) => `
      <tr>
        <td>${escapeHtml(r.itemName)}</td>
        <td>${escapeHtml(r.category)}</td>
        <td>${escapeHtml(r.itemTypeLabel)}</td>
        <td style="text-align:right">${r.quantitySold}</td>
        <td style="text-align:right">${escapeHtml(formatINR(r.averageSellingPrice))}</td>
        <td style="text-align:right">${escapeHtml(formatINR(r.grossRevenue))}</td>
        <td style="text-align:right">${escapeHtml(formatINR(r.discount))}</td>
        <td style="text-align:right"><strong>${escapeHtml(formatINR(r.netRevenue))}</strong></td>
        <td style="text-align:right">${escapeHtml(formatINR(r.tax))}</td>
        ${
          snapshot.hasAnyReliableCostData
            ? `<td style="text-align:right">${
                r.totalCost !== null ? escapeHtml(formatINR(r.totalCost)) : 'Not configured'
              }</td>
              <td style="text-align:right">${
                r.estimatedProfit !== null
                  ? escapeHtml(formatINR(r.estimatedProfit))
                  : 'Not configured'
              }</td>`
            : ''
        }
      </tr>`
      )
      .join('');

    win.document.write(`<!doctype html>
<html>
<head>
  <title>Item-wise Sales Report — ${escapeHtml(snapshot.outletScopeLabel)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #1F1210; padding: 24px; }
    h1 { color: #681D1C; margin: 0 0 4px 0; font-size: 20px; }
    .meta { font-size: 12px; color: #5A4B46; margin-bottom: 16px; }
    .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 18px; }
    .kpi { border: 1px solid #E6D8CA; border-radius: 8px; padding: 10px; background: #FFFDF9; }
    .kpi-t { font-size: 11px; color: #5A4B46; }
    .kpi-v { font-size: 16px; font-weight: bold; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #E6D8CA; padding: 6px 8px; text-align: left; }
    th { background: #F6F0E8; }
    tfoot td { background: #F6F0E8; font-weight: bold; }
    @media print { body { padding: 8px; } }
  </style>
</head>
<body>
  <h1>Item-wise Sales Report — ${escapeHtml(snapshot.outletScopeLabel)}</h1>
  <div class="meta">
    Date Range: <strong>${escapeHtml(snapshot.dateWindow.label)}</strong> &nbsp;|&nbsp;
    Channel: <strong>${escapeHtml(channelFilter)}</strong> &nbsp;|&nbsp;
    Category: <strong>${escapeHtml(categoryFilter)}</strong> &nbsp;|&nbsp;
    Type: <strong>${escapeHtml(dietaryFilter)}</strong> &nbsp;|&nbsp;
    Generated: <strong>${escapeHtml(generatedAt)} IST</strong>
  </div>
  <div class="kpis">
    <div class="kpi"><div class="kpi-t">Total Items Sold</div><div class="kpi-v">${view.kpis.totalItemsSold}</div></div>
    <div class="kpi"><div class="kpi-t">Total Item Revenue (Net Pre-Tax)</div><div class="kpi-v">${escapeHtml(formatINR(view.kpis.totalItemRevenue))}</div></div>
    <div class="kpi"><div class="kpi-t">Unique Items Sold / ASP</div><div class="kpi-v">${view.kpis.uniqueItemsSold} items · ${escapeHtml(formatINR(view.kpis.averageSellingPrice))}</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Item Name</th><th>Category</th><th>Type</th>
        <th style="text-align:right">Qty</th><th style="text-align:right">ASP</th>
        <th style="text-align:right">Gross</th><th style="text-align:right">Discount</th>
        <th style="text-align:right">Net Rev</th><th style="text-align:right">Tax</th>
        ${
          snapshot.hasAnyReliableCostData
            ? '<th style="text-align:right">Cost</th><th style="text-align:right">Est. Profit</th>'
            : ''
        }
      </tr>
    </thead>
    <tbody>${rowHtml || '<tr><td colspan="11">No item sales match selected filters.</td></tr>'}</tbody>
    <tfoot>
      <tr>
        <td colspan="3">TOTAL (${tableRows.length} items)</td>
        <td style="text-align:right">${view.totals.quantitySold}</td>
        <td style="text-align:right">${escapeHtml(formatINR(view.kpis.averageSellingPrice))}</td>
        <td style="text-align:right">${escapeHtml(formatINR(view.totals.grossRevenue))}</td>
        <td style="text-align:right">${escapeHtml(formatINR(view.totals.discount))}</td>
        <td style="text-align:right">${escapeHtml(formatINR(view.totals.netRevenue))}</td>
        <td style="text-align:right">${escapeHtml(formatINR(view.totals.tax))}</td>
        ${
          snapshot.hasAnyReliableCostData
            ? `<td style="text-align:right">${
                view.totals.totalCostForConfiguredItems !== null
                  ? escapeHtml(formatINR(view.totals.totalCostForConfiguredItems))
                  : '—'
              }</td>
              <td style="text-align:right">${
                view.totals.totalProfitForConfiguredItems !== null
                  ? escapeHtml(formatINR(view.totals.totalProfitForConfiguredItems))
                  : '—'
              }</td>`
            : ''
        }
      </tr>
    </tfoot>
  </table>
</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
    onActionToast(`Prepared Item-wise Sales PDF preview.`);
  };

  const handlePrintReport = () => {
    window.print();
    onActionToast('Opened print view for Item-wise Sales.');
  };

  if (loading && !snapshot) {
    return <OutletDashboardSkeleton />;
  }

  if (error && !snapshot) {
    return (
      <OutletDashboardErrorState
        message={error}
        onRetry={() => void loadSnapshot()}
      />
    );
  }

  if (!snapshot || !view) return null;

  const { kpis, totals } = view;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* SECTION 1: PAGE TITLE & ALL FILTERS */}
      <section className="jevan-card p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1F1210]">
              Item-wise Sales
            </h1>
            <p className="mt-0.5 text-xs text-[#5A4B46]">
              {snapshot.outletScopeLabel} · {snapshot.dateWindow.label} · Excludes{' '}
              {snapshot.excludedOrdersSummary.cancelledCount} cancelled &{' '}
              {snapshot.excludedOrdersSummary.pendingCount} pending order(s)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Export Buttons */}
            <div className="inline-flex items-center rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] p-0.5">
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#15803D] hover:bg-[#F0FDF4] cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#681D1C] hover:bg-[#F6F0E8] cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={handlePrintReport}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#5A4B46] hover:bg-[#F6F0E8] cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>
          </div>
        </div>

        {/* Comprehensive Filter Toolbar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5 pt-2.5 border-t border-[#EFE7DE]">
          {/* Date Range */}
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3 text-[#681D1C]" />
              Date Range
            </span>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRangeKey)}
              className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
            >
              {DATE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {/* Category Filter */}
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3 w-3 text-[#681D1C]" />
              Category
            </span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
            >
              <option value="All">All Categories</option>
              {snapshot.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          {/* Order Channel Filter */}
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
            <span className="inline-flex items-center gap-1">
              <Filter className="h-3 w-3 text-[#681D1C]" />
              Order Channel
            </span>
            <select
              value={channelFilter}
              onChange={(e) =>
                setChannelFilter(e.target.value as 'All' | SalesChannelName)
              }
              className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
            >
              <option value="All">All Channels</option>
              {CHANNELS.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </label>

          {/* Item Type (Veg / Non-Veg) */}
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
            <span className="inline-flex items-center gap-1">
              <Tag className="h-3 w-3 text-[#681D1C]" />
              Item Type
            </span>
            <select
              value={dietaryFilter}
              onChange={(e) =>
                setDietaryFilter(e.target.value as ItemDietaryFilter)
              }
              className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
            >
              <option value="All">All (Veg & Non-Veg)</option>
              <option value="Veg">Veg Only</option>
              <option value="Non-Veg">Non-Veg Only</option>
            </select>
          </label>

          {/* Sort By */}
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
            <span className="inline-flex items-center gap-1">
              <ArrowUpDown className="h-3 w-3 text-[#681D1C]" />
              Sort Items
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ItemWiseSortKey)}
              className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
            >
              <option value="highestQty">Highest Quantity Sold</option>
              <option value="highestRevenue">Highest Revenue</option>
              <option value="lowestRevenue">Lowest Revenue</option>
              {snapshot.hasAnyReliableCostData && (
                <>
                  <option value="highestProfit">Highest Profit (Recipe Cost)</option>
                  <option value="highestMargin">Highest Margin %</option>
                </>
              )}
            </select>
          </label>
        </div>

        {/* Search + Optional Custom Date Pickers */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="h-3.5 w-3.5 text-[#786A65] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search menu item name or category..."
              className="w-full rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] pl-8 pr-8 py-1.5 text-xs text-[#1F1210] placeholder:text-[#8D7D77]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#786A65] hover:text-[#1F1210] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {dateRange === 'custom' && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1">
              <label className="flex items-center gap-1.5 text-xs text-[#5A4B46]">
                From
                <input
                  type="date"
                  value={customStartDate}
                  max={customEndDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="rounded-lg border border-[#E6D8CA] bg-white px-2 py-1 text-xs text-[#1F1210]"
                />
              </label>
              <label className="flex items-center gap-1.5 text-xs text-[#5A4B46]">
                To
                <input
                  type="date"
                  value={customEndDate}
                  min={customStartDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="rounded-lg border border-[#E6D8CA] bg-white px-2 py-1 text-xs text-[#1F1210]"
                />
              </label>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 2: SIX KPI SUMMARY CARDS */}
      <section aria-label="Item-wise Sales KPIs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          <ItemKpiCard
            title="Total Items Sold"
            value={`${kpis.totalItemsSold}`}
            subtitle={
              kpis.totalComplimentaryQty > 0
                ? `+${kpis.totalComplimentaryQty} complimentary`
                : 'Billable eligible units'
            }
            comparison={kpis.itemsSoldComparison}
            icon={<Package className="h-4 w-4 text-[#681D1C]" />}
            iconBg="bg-[#681D1C]/10"
          />

          <ItemKpiCard
            title="Total Item Revenue"
            value={formatINR(kpis.totalItemRevenue)}
            subtitle="After discounts, before tax"
            comparison={kpis.itemRevenueComparison}
            icon={<IndianRupee className="h-4 w-4 text-[#15803D]" />}
            iconBg="bg-[#DCFCE7]"
          />

          <ItemKpiCard
            title="Unique Items Sold"
            value={`${kpis.uniqueItemsSold}`}
            subtitle={`Of ${view.filteredAllItems.length} menu items`}
            comparison={kpis.uniqueItemsComparison}
            icon={<Sparkles className="h-4 w-4 text-[#1D4ED8]" />}
            iconBg="bg-[#DBEAFE]"
          />

          <ItemKpiCard
            title="Avg Selling Price"
            value={formatINR(kpis.averageSellingPrice)}
            subtitle="Net revenue ÷ qty sold"
            comparison={kpis.aspComparison}
            icon={<TrendingUp className="h-4 w-4 text-[#B45309]" />}
            iconBg="bg-[#FEF3C7]"
          />

          <ItemKpiCard
            title="Top Selling Item"
            value={
              kpis.topSellingItem ? kpis.topSellingItem.name : 'No sales'
            }
            subtitle={
              kpis.topSellingItem
                ? `${kpis.topSellingItem.qty} units · ${formatINR(
                    kpis.topSellingItem.netRevenue
                  )}`
                : 'No sold items in window'
            }
            icon={<Award className="h-4 w-4 text-[#681D1C]" />}
            iconBg="bg-[#F6F0E8]"
            compactTitleValue
          />

          <ItemKpiCard
            title="Top Revenue Item"
            value={
              kpis.topRevenueItem ? kpis.topRevenueItem.name : 'No sales'
            }
            subtitle={
              kpis.topRevenueItem
                ? `${formatINR(kpis.topRevenueItem.netRevenue)} · ${
                    kpis.topRevenueItem.qty
                  } units`
                : 'No sold items in window'
            }
            icon={<BarChart3 className="h-4 w-4 text-[#7C3AED]" />}
            iconBg="bg-[#EDE9FE]"
            compactTitleValue
          />
        </div>
      </section>

      {/* SECTION 3: DETAILED ITEM-WISE SALES TABLE */}
      <section className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1F1210]">
              Detailed Item-wise Sales Table
            </h2>
            <p className="text-xs text-[#5A4B46]">
              Line-item revenue calculated from order items (excludes cancelled & pending orders)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categoryFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setCategoryFilter('All')}
                className="inline-flex items-center gap-1 rounded-full bg-[#681D1C]/10 border border-[#681D1C]/20 px-2.5 py-1 text-[11px] font-semibold text-[#681D1C] cursor-pointer"
              >
                Category: {categoryFilter}
                <X className="h-3 w-3" />
              </button>
            )}
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#5A4B46] cursor-pointer">
              <input
                type="checkbox"
                checked={tableShowZeroSales}
                onChange={(e) => setTableShowZeroSales(e.target.checked)}
                className="rounded border-[#E6D8CA]"
              />
              Include 0-sale items ({view.zeroSaleItems.length})
            </label>
          </div>
        </div>

        {paginatedRows.length === 0 ? (
          <SectionEmptyState
            title="No item sales found"
            description={`No menu items match the current outlet, date range (${snapshot.dateWindow.label}), channel, category, or search filter.`}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E6D8CA] bg-[#F6F0E8]/70 text-[#5A4B46]">
                    <th className="px-2.5 py-2.5 text-left font-semibold">Item Name</th>
                    <th className="px-2.5 py-2.5 text-left font-semibold">Category</th>
                    <th className="px-2.5 py-2.5 text-left font-semibold">Type</th>
                    <th className="px-2.5 py-2.5 text-right font-semibold">
                      <button
                        type="button"
                        onClick={() => setSortBy('highestQty')}
                        className="inline-flex items-center gap-1 hover:text-[#681D1C] cursor-pointer"
                      >
                        Qty Sold
                      </button>
                    </th>
                    <th className="px-2.5 py-2.5 text-right font-semibold">Avg Price</th>
                    <th className="px-2.5 py-2.5 text-right font-semibold">Gross Rev</th>
                    <th className="px-2.5 py-2.5 text-right font-semibold">Discount</th>
                    <th className="px-2.5 py-2.5 text-right font-semibold">
                      <button
                        type="button"
                        onClick={() => setSortBy('highestRevenue')}
                        className="inline-flex items-center gap-1 hover:text-[#681D1C] cursor-pointer"
                      >
                        Net Rev
                      </button>
                    </th>
                    <th className="px-2.5 py-2.5 text-right font-semibold">Tax</th>
                    {snapshot.hasAnyReliableCostData && (
                      <>
                        <th className="px-2.5 py-2.5 text-right font-semibold">Cost Price</th>
                        <th className="px-2.5 py-2.5 text-right font-semibold">
                          <button
                            type="button"
                            onClick={() => setSortBy('highestProfit')}
                            className="inline-flex items-center gap-1 hover:text-[#681D1C] cursor-pointer"
                          >
                            Est. Profit
                          </button>
                        </th>
                        <th className="px-2.5 py-2.5 text-right font-semibold">
                          <button
                            type="button"
                            onClick={() => setSortBy('highestMargin')}
                            className="inline-flex items-center gap-1 hover:text-[#681D1C] cursor-pointer"
                          >
                            Margin
                          </button>
                        </th>
                      </>
                    )}
                    <th className="px-2.5 py-2.5 text-right font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EAE0]">
                  {paginatedRows.map((row) => (
                    <tr key={row.id} className="hover:bg-[#FFFDF9]">
                      <td className="px-2.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <ItemThumb item={row} />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1F1210] truncate max-w-[190px]">
                              {row.itemName}
                            </p>
                            {row.complimentaryQty > 0 && (
                              <span className="text-[10px] text-[#7C3AED]">
                                +{row.complimentaryQty} complimentary
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-2.5 py-2.5 text-[#5A4B46] whitespace-nowrap">
                        {row.category}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <DietaryDot isVeg={row.isVeg} />
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-semibold text-[#1F1210]">
                        {row.quantitySold}
                      </td>
                      <td className="px-2.5 py-2.5 text-right text-[#5A4B46] whitespace-nowrap">
                        {row.quantitySold > 0 ? formatINR(row.averageSellingPrice) : '—'}
                      </td>
                      <td className="px-2.5 py-2.5 text-right text-[#1F1210] whitespace-nowrap">
                        {formatINR(row.grossRevenue)}
                      </td>
                      <td className="px-2.5 py-2.5 text-right text-[#B45309] whitespace-nowrap">
                        {row.discount > 0 ? formatINR(row.discount) : '—'}
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-bold text-[#681D1C] whitespace-nowrap">
                        {formatINR(row.netRevenue)}
                      </td>
                      <td className="px-2.5 py-2.5 text-right text-[#5A4B46] whitespace-nowrap">
                        {formatINR(row.tax)}
                      </td>
                      {snapshot.hasAnyReliableCostData && (
                        <>
                          <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                            {row.totalCost !== null ? (
                              <span className="text-[#1F1210]">
                                {formatINR(row.totalCost)}
                              </span>
                            ) : (
                              <span className="text-[10px] text-[#8D7D77]">
                                Not configured
                              </span>
                            )}
                          </td>
                          <td className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap">
                            {row.estimatedProfit !== null ? (
                              <span
                                className={
                                  row.estimatedProfit >= 0
                                    ? 'text-[#15803D]'
                                    : 'text-[#B91C1C]'
                                }
                              >
                                {formatINR(row.estimatedProfit)}
                              </span>
                            ) : (
                              <span className="text-[10px] text-[#8D7D77]">—</span>
                            )}
                          </td>
                          <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                            {row.profitMarginPct !== null ? (
                              <span className="rounded-md bg-[#F0FDF4] px-1.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                                {row.profitMarginPct.toFixed(1)}%
                              </span>
                            ) : (
                              <span className="text-[10px] text-[#8D7D77]">—</span>
                            )}
                          </td>
                        </>
                      )}
                      <td className="px-2.5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedItemModal(row)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E6D8CA] bg-white px-2 py-1 text-[11px] font-semibold text-[#1F1210] hover:bg-[#F6F0E8] cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[#E6D8CA] bg-[#F6F0E8]/70 font-bold text-[#1F1210]">
                    <td className="px-2.5 py-2.5" colSpan={3}>
                      Filtered Summary ({tableRows.length} items)
                    </td>
                    <td className="px-2.5 py-2.5 text-right">{totals.quantitySold}</td>
                    <td className="px-2.5 py-2.5 text-right">
                      {formatINR(kpis.averageSellingPrice)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right">
                      {formatINR(totals.grossRevenue)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right text-[#B45309]">
                      {formatINR(totals.discount)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right text-[#681D1C]">
                      {formatINR(totals.netRevenue)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right">{formatINR(totals.tax)}</td>
                    {snapshot.hasAnyReliableCostData && (
                      <>
                        <td className="px-2.5 py-2.5 text-right">
                          {totals.totalCostForConfiguredItems !== null
                            ? formatINR(totals.totalCostForConfiguredItems)
                            : '—'}
                        </td>
                        <td className="px-2.5 py-2.5 text-right text-[#15803D]">
                          {totals.totalProfitForConfiguredItems !== null
                            ? formatINR(totals.totalProfitForConfiguredItems)
                            : '—'}
                        </td>
                        <td className="px-2.5 py-2.5 text-right text-[#15803D]">
                          {totals.avgMarginForConfiguredItems !== null
                            ? `${totals.avgMarginForConfiguredItems.toFixed(1)}%`
                            : '—'}
                        </td>
                      </>
                    )}
                    <td className="px-2.5 py-2.5 text-right text-[10px] font-normal text-[#5A4B46]">
                      {snapshot.hasAnyReliableCostData
                        ? `${totals.costConfiguredItemsCount} mapped`
                        : ''}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-[#EFE7DE] text-xs text-[#5A4B46]">
              <span>
                Page <strong>{safePage}</strong> of <strong>{totalPages}</strong> (
                {tableRows.length} items)
              </span>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1 font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1 font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* SECTION 4: TWO-COLUMN — TOP SELLING ITEMS & HIGHEST REVENUE ITEMS */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* LEFT: Top Selling Items (Quantity Ranked) */}
        <section className="jevan-card p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Top Selling Items (By Quantity)
              </h2>
              <p className="text-xs text-[#5A4B46]">
                Most frequently ordered dishes in {snapshot.dateWindow.label}
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-[#F6F0E8] p-0.5 border border-[#E6D8CA]">
              {([5, 10] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setTopLimit(n)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    topLimit === n ? 'bg-[#681D1C] text-white' : 'text-[#5A4B46]'
                  }`}
                >
                  Top {n}
                </button>
              ))}
            </div>
          </div>

          {view.topSellingItems.length === 0 ? (
            <SectionEmptyState
              title="No sold items to rank"
              description="No item quantities recorded in the selected filters."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                    <th className="py-2 text-left font-semibold">Item</th>
                    <th className="py-2 text-left font-semibold">Category</th>
                    <th className="py-2 text-right font-semibold">Qty Sold</th>
                    <th className="py-2 text-right font-semibold">Net Rev</th>
                    <th className="py-2 text-right font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EAE0]">
                  {view.topSellingItems.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-[#FFFDF9]">
                      <td className="py-2.5 pr-2">
                        <div className="flex items-center gap-2">
                          <ItemThumb item={item} />
                          <span className="font-semibold text-[#1F1210]">
                            {idx + 1}. {item.itemName}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 text-[#5A4B46]">{item.category}</td>
                      <td className="py-2.5 text-right font-bold text-[#1F1210]">
                        {item.quantitySold}
                      </td>
                      <td className="py-2.5 text-right font-semibold text-[#681D1C]">
                        {formatINR(item.netRevenue)}
                      </td>
                      <td className="py-2.5 text-right text-[#5A4B46]">
                        {item.revenueSharePct.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* RIGHT: Highest Revenue Items (Net Revenue Ranked) */}
        <section className="jevan-card p-4 sm:p-5 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#1F1210]">
              Highest Revenue Items (Top {topLimit} By Net Revenue)
            </h2>
            <p className="text-xs text-[#5A4B46]">
              High-ticket dishes ranked independently from unit volume
            </p>
          </div>

          {view.highestRevenueItems.length === 0 ? (
            <SectionEmptyState
              title="No revenue items to rank"
              description="No item revenue recorded in the selected filters."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                    <th className="py-2 text-left font-semibold">Item</th>
                    <th className="py-2 text-right font-semibold">Qty</th>
                    <th className="py-2 text-right font-semibold">Gross</th>
                    <th className="py-2 text-right font-semibold">Disc</th>
                    <th className="py-2 text-right font-semibold">Net Rev</th>
                    <th className="py-2 text-right font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EAE0]">
                  {view.highestRevenueItems.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-[#FFFDF9]">
                      <td className="py-2.5 pr-2">
                        <div className="flex items-center gap-2">
                          <ItemThumb item={item} />
                          <span className="font-semibold text-[#1F1210]">
                            {idx + 1}. {item.itemName}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 text-right text-[#1F1210]">
                        {item.quantitySold}
                      </td>
                      <td className="py-2.5 text-right text-[#5A4B46]">
                        {formatINR(item.grossRevenue)}
                      </td>
                      <td className="py-2.5 text-right text-[#B45309]">
                        {item.discount > 0 ? formatINR(item.discount) : '—'}
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#681D1C]">
                        {formatINR(item.netRevenue)}
                      </td>
                      <td className="py-2.5 text-right text-[#5A4B46]">
                        {item.revenueSharePct.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* SECTION 5: TWO-COLUMN — LOW-PERFORMING ITEMS & CATEGORY-WISE PERFORMANCE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* LEFT (6 cols): Low-performing Items */}
        <section className="xl:col-span-6 jevan-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Low-performing Items
              </h2>
              <p className="text-xs text-[#5A4B46]">
                Period: {snapshot.dateWindow.label} · Criterion:{' '}
                {lowPerformMode === 'zero'
                  ? 'Zero unit sales recorded'
                  : 'Lowest sold qty & net revenue among active sellers'}
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-[#F6F0E8] p-0.5 border border-[#E6D8CA]">
              <button
                type="button"
                onClick={() => setLowPerformMode('zero')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  lowPerformMode === 'zero'
                    ? 'bg-[#681D1C] text-white'
                    : 'text-[#5A4B46]'
                }`}
              >
                Zero Sales ({view.zeroSaleItems.length})
              </button>
              <button
                type="button"
                onClick={() => setLowPerformMode('lowestSold')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  lowPerformMode === 'lowestSold'
                    ? 'bg-[#681D1C] text-white'
                    : 'text-[#5A4B46]'
                }`}
              >
                Lowest Sold
              </button>
            </div>
          </div>

          {(() => {
            const list =
              lowPerformMode === 'zero'
                ? view.zeroSaleItems
                : view.lowPerformingSoldItems;

            if (list.length === 0) {
              return (
                <SectionEmptyState
                  title={
                    lowPerformMode === 'zero'
                      ? 'Every menu item recorded sales'
                      : 'No sold items in selected range'
                  }
                  description="Switch criteria or adjust the date range / category filters to inspect menu items."
                />
              );
            }

            return (
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                      <th className="py-2 text-left font-semibold">Item</th>
                      <th className="py-2 text-right font-semibold">Qty</th>
                      <th className="py-2 text-right font-semibold">Net Rev</th>
                      <th className="py-2 text-left font-semibold pl-3">Last Sold</th>
                      <th className="py-2 text-right font-semibold">Prior Trend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EAE0]">
                    {list.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FFFDF9]">
                        <td className="py-2.5">
                          <p className="font-semibold text-[#1F1210]">
                            {item.itemName}
                          </p>
                          <span className="text-[10px] text-[#5A4B46]">
                            {item.category}
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-semibold text-[#1F1210]">
                          {item.quantitySold}
                        </td>
                        <td className="py-2.5 text-right text-[#5A4B46]">
                          {formatINR(item.netRevenue)}
                        </td>
                        <td className="py-2.5 pl-3 text-[#5A4B46]">
                          {item.lastSoldDateKey ?? 'Not sold in history'}
                        </td>
                        <td className="py-2.5 text-right">
                          {item.qtyTrendPct === null ? (
                            <span className="text-[10px] text-[#8D7D77]">No prior data</span>
                          ) : item.qtyTrendPct >= 0 ? (
                            <span className="inline-flex items-center gap-0.5 font-semibold text-[#15803D]">
                              <TrendingUp className="h-3 w-3" />+{item.qtyTrendPct}%
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 font-semibold text-[#B91C1C]">
                              <TrendingDown className="h-3 w-3" />
                              {item.qtyTrendPct}%
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </section>

        {/* RIGHT (6 cols): Category-wise Item Performance */}
        <section className="xl:col-span-6 jevan-card p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Category-wise Item Performance
              </h2>
              <p className="text-xs text-[#5A4B46]">
                Click any category row to filter the Detailed Item-wise Sales table
              </p>
            </div>
            {categoryFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setCategoryFilter('All')}
                className="text-xs font-semibold text-[#681D1C] underline cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>

          {view.categoryPerformance.every((c) => c.totalItemsSold === 0) ? (
            <SectionEmptyState
              title="No category sales in period"
              description="Complete orders during this window to analyze category performance."
            />
          ) : (
            <>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={view.categoryPerformance
                      .filter((c) => c.netRevenue > 0)
                      .slice(0, 6)}
                    layout="vertical"
                    margin={{ top: 2, right: 16, left: 6, bottom: 2 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DE" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fill: '#5A4B46', fontSize: 10 }}
                      tickFormatter={(v: number) =>
                        v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`
                      }
                    />
                    <YAxis
                      type="category"
                      dataKey="category"
                      width={118}
                      tick={{ fill: '#1F1210', fontSize: 11 }}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [
                        formatINR(Number(val ?? 0)),
                        'Net Item Revenue',
                      ]}
                    />
                    <Bar
                      dataKey="netRevenue"
                      fill="#681D1C"
                      radius={[0, 6, 6, 0]}
                      barSize={16}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto max-h-52 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                      <th className="py-2 text-left font-semibold">Category</th>
                      <th className="py-2 text-right font-semibold">Items Sold</th>
                      <th className="py-2 text-right font-semibold">Net Rev</th>
                      <th className="py-2 text-right font-semibold">Share</th>
                      <th className="py-2 text-right font-semibold">Avg Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EAE0]">
                    {view.categoryPerformance.map((cat) => {
                      const active = categoryFilter === cat.category;
                      return (
                        <tr
                          key={cat.category}
                          onClick={() =>
                            setCategoryFilter(active ? 'All' : cat.category)
                          }
                          className={`cursor-pointer transition ${
                            active
                              ? 'bg-[#681D1C]/10 font-semibold'
                              : 'hover:bg-[#FFFDF9]'
                          }`}
                        >
                          <td className="py-2 text-[#1F1210] font-medium">
                            {cat.category}
                          </td>
                          <td className="py-2 text-right text-[#1F1210]">
                            {cat.totalItemsSold}
                          </td>
                          <td className="py-2 text-right font-bold text-[#681D1C]">
                            {formatINR(cat.netRevenue)}
                          </td>
                          <td className="py-2 text-right text-[#5A4B46]">
                            {cat.contributionPct.toFixed(1)}%
                          </td>
                          <td className="py-2 text-right text-[#5A4B46]">
                            {cat.totalItemsSold > 0
                              ? formatINR(cat.averageSellingPrice)
                              : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>

      {/* SECTION 6: ITEM SALES BY ORDER CHANNEL */}
      <section className="jevan-card p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#1F1210]">
            Item Sales by Order Channel
          </h2>
          <p className="text-xs text-[#5A4B46]">
            Item quantity and net revenue split without overlapping Direct Delivery and aggregator sales
          </p>
        </div>

        {paginatedChannelRows.length === 0 ? (
          <SectionEmptyState
            title="No channel sales data"
            description="No sold items match the selected date range and channel filter."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E6D8CA] bg-[#F6F0E8]/70 text-[#5A4B46]">
                    <th className="px-2.5 py-2.5 text-left font-semibold">Item Name</th>
                    {CHANNELS.map((ch) => (
                      <th
                        key={ch}
                        className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap"
                      >
                        {ch}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EAE0]">
                  {paginatedChannelRows.map((row) => (
                    <tr key={row.id} className="hover:bg-[#FFFDF9]">
                      <td className="px-2.5 py-2.5 font-semibold text-[#1F1210]">
                        {row.itemName}
                      </td>
                      {CHANNELS.map((ch) => {
                        const slot = row.channels[ch];
                        return (
                          <td
                            key={ch}
                            className="px-2.5 py-2.5 text-right whitespace-nowrap"
                          >
                            {slot.qty > 0 ? (
                              <div>
                                <span className="font-bold text-[#1F1210]">
                                  {slot.qty}x
                                </span>{' '}
                                <span className="text-[#681D1C]">
                                  ({formatINR(slot.revenue)})
                                </span>
                              </div>
                            ) : (
                              <span className="text-[#B5A8A3]">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {channelTotalPages > 1 && (
              <div className="flex items-center justify-between pt-2 border-t border-[#EFE7DE] text-xs text-[#5A4B46]">
                <span>
                  Page <strong>{safeChannelPage}</strong> of{' '}
                  <strong>{channelTotalPages}</strong>
                </span>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeChannelPage <= 1}
                    onClick={() => setChannelPage((p) => Math.max(1, p - 1))}
                    className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1 font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={safeChannelPage >= channelTotalPages}
                    onClick={() =>
                      setChannelPage((p) => Math.min(channelTotalPages, p + 1))
                    }
                    className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1 font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* SECTION 7: ITEM-WISE PROFITABILITY (ONLY WHEN RELIABLE COST DATA EXISTS) */}
      {snapshot.hasAnyReliableCostData && (
        <section className="jevan-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <ChefHat className="h-4 w-4 text-[#681D1C]" />
                <h2 className="font-display text-base sm:text-lg font-bold text-[#1F1210]">
                  Item-wise Estimated Gross Profitability
                </h2>
                <span className="rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-0.5 text-[10px] font-semibold text-[#B45309]">
                  Estimated Gross Item Profit
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#5A4B46]">
                Ingredient Cost = Sum of (Qty Used × Unit Cost from Inventory Setup). Excludes operating overhead, rent, and utilities.
              </p>
            </div>
          </div>

          {view.profitableItems.length === 0 ? (
            <SectionEmptyState
              title="No sold items have configured recipe costs in this filter"
              description="Configured Inventory Setup recipes (e.g., Paneer Masala, Paneer Lababdar, Royal Veg Biryani) recorded 0 units under the active filter, or remaining items lack ingredient mappings."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {view.profitableItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <ItemThumb item={item} size="md" />
                      <div>
                        <h3 className="font-bold text-sm text-[#1F1210]">
                          {item.itemName}
                        </h3>
                        <p className="text-[11px] text-[#5A4B46]">
                          {item.quantitySold} units sold · Recipe basis:{' '}
                          {item.recipePortionLabel ?? '1 Unit'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-[#15803D]">
                        Est. Profit: {formatINR(item.estimatedProfit ?? 0)}
                      </p>
                      <p className="text-[11px] font-semibold text-[#5A4B46]">
                        Gross Margin: {item.profitMarginPct?.toFixed(1)}%
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F6F0E8] p-2.5 text-xs">
                    <div>
                      <span className="text-[10px] text-[#5A4B46]">Net Revenue</span>
                      <p className="font-bold text-[#1F1210]">
                        {formatINR(item.netRevenue)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#5A4B46]">
                        Ingredient Cost ({formatINR(item.unitCost ?? 0)}/unit)
                      </span>
                      <p className="font-bold text-[#B45309]">
                        {formatINR(item.totalCost ?? 0)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#5A4B46]">
                        Est. Gross Profit
                      </span>
                      <p className="font-bold text-[#15803D]">
                        {formatINR(item.estimatedProfit ?? 0)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-[#5A4B46]">
                      Ingredient Breakdown:
                    </p>
                    <ul className="divide-y divide-[#EFE7DE] text-[11px]">
                      {item.recipeIngredients.map((ing) => (
                        <li
                          key={ing.ingredientName}
                          className="py-1 flex items-center justify-between gap-2"
                        >
                          <span className="text-[#1F1210]">
                            {ing.ingredientName} ({ing.qtyRequiredPerUnit}{' '}
                            {ing.recipeUnitSymbol}/unit · {ing.totalIngredientQtyBase}{' '}
                            {ing.baseUnit} total)
                          </span>
                          <span className="font-semibold text-[#5A4B46]">
                            {formatINR(ing.totalIngredientCost)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* DATA SOURCES & LIMITATIONS FOOTER */}
      <section className="rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] p-3.5 text-xs text-[#5A4B46]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 text-[#681D1C] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#1F1210]">
                Data Integration & Recipe Audit ({snapshot.outletScopeLabel}):
              </span>{' '}
              {snapshot.dependencyStatus.availableInWorkspace
                ? 'Live Supabase queries active with outlet RLS policies.'
                : 'Workspace Supabase client/env is not installed — using outlet-isolated repository records and Inventory Setup recipes.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowLimitations((v) => !v)}
            className="text-xs font-semibold text-[#681D1C] underline shrink-0 cursor-pointer self-start sm:self-auto"
          >
            {showLimitations
              ? 'Hide Audit Notes'
              : `View ${snapshot.dataLimitations.length} Note(s)`}
          </button>
        </div>

        {showLimitations && (
          <ul className="mt-2.5 ml-6 list-disc space-y-1 text-[11px]">
            {snapshot.dataLimitations.map((n, idx) => (
              <li key={idx}>{n}</li>
            ))}
          </ul>
        )}
      </section>

      {/* ITEM DETAIL MODAL */}
      {selectedItemModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#EFE7DE] bg-[#F6F0E8] px-5 py-3.5">
              <div className="flex items-center gap-3">
                <ItemThumb item={selectedItemModal} size="md" />
                <div>
                  <h3 className="font-display text-base font-bold text-[#1F1210]">
                    {selectedItemModal.itemName}
                  </h3>
                  <p className="text-xs text-[#5A4B46]">
                    {selectedItemModal.category} · {selectedItemModal.itemTypeLabel} ·{' '}
                    Last sold: {selectedItemModal.lastSoldDateKey ?? 'No history'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItemModal(null)}
                className="rounded-lg p-1.5 text-[#5A4B46] hover:bg-[#E6D8CA]/50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl border border-[#EFE7DE] bg-white p-3">
                  <span className="text-[#5A4B46]">Qty Sold</span>
                  <p className="mt-0.5 text-base font-bold text-[#1F1210]">
                    {selectedItemModal.quantitySold}
                  </p>
                </div>
                <div className="rounded-xl border border-[#EFE7DE] bg-white p-3">
                  <span className="text-[#5A4B46]">Net Revenue</span>
                  <p className="mt-0.5 text-base font-bold text-[#681D1C]">
                    {formatINR(selectedItemModal.netRevenue)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#EFE7DE] bg-white p-3">
                  <span className="text-[#5A4B46]">Discounts / Tax</span>
                  <p className="mt-0.5 font-bold text-[#1F1210]">
                    {formatINR(selectedItemModal.discount)} /{' '}
                    {formatINR(selectedItemModal.tax)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#EFE7DE] bg-white p-3">
                  <span className="text-[#5A4B46]">Refunds / Comp</span>
                  <p className="mt-0.5 font-bold text-[#B91C1C]">
                    {selectedItemModal.refundedQty} ref /{' '}
                    {selectedItemModal.complimentaryQty} comp
                  </p>
                </div>
              </div>

              {selectedItemModal.hasReliableCost ? (
                <div className="rounded-xl border border-[#EFE7DE] bg-white p-3.5 space-y-1.5">
                  <p className="font-bold text-[#1F1210]">
                    Estimated Gross Recipe Cost Breakdown (
                    {formatINR(selectedItemModal.unitCost ?? 0)}/unit)
                  </p>
                  {selectedItemModal.recipeIngredients.map((ing) => (
                    <div
                      key={ing.ingredientName}
                      className="flex justify-between text-[#5A4B46]"
                    >
                      <span>
                        {ing.ingredientName} — {ing.qtyRequiredPerUnit}{' '}
                        {ing.recipeUnitSymbol} × ₹{ing.unitCostPerBase}/{ing.baseUnit}
                      </span>
                      <span className="font-semibold text-[#1F1210]">
                        {formatINR(ing.costPerDishUnit)} / unit
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-[#EFE7DE] bg-white p-3 flex items-center gap-2 text-[#5A4B46]">
                  <AlertCircle className="h-4 w-4 text-[#B45309] shrink-0" />
                  Recipe ingredient cost is not configured for this dish in Inventory Setup.
                </div>
              )}

              <div className="rounded-xl border border-[#EFE7DE] bg-white overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#F6F0E8] border-b border-[#EFE7DE] text-[#5A4B46]">
                      <th className="px-3 py-2 text-left">Order</th>
                      <th className="px-3 py-2 text-left">Date</th>
                      <th className="px-3 py-2 text-left">Channel</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Net Rev</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EAE0]">
                    {selectedItemModal.occurrences.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-3 py-4 text-center text-[#5A4B46]"
                        >
                          No completed sales orders for this dish in the selected window.
                        </td>
                      </tr>
                    ) : (
                      selectedItemModal.occurrences.map((occ) => (
                        <tr key={`${occ.orderId}-${occ.qty}`}>
                          <td className="px-3 py-2 font-bold text-[#681D1C]">
                            {occ.orderNo}
                          </td>
                          <td className="px-3 py-2 text-[#5A4B46]">{occ.createdAt}</td>
                          <td className="px-3 py-2 text-[#1F1210]">{occ.channel}</td>
                          <td className="px-3 py-2 text-right font-semibold">
                            {occ.qty}
                          </td>
                          <td className="px-3 py-2 text-right font-bold">
                            {formatINR(occ.netRevenue)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface ItemKpiCardProps {
  title: string;
  value: string;
  subtitle: string;
  comparison?: ItemWiseViewComparison;
  icon: React.ReactNode;
  iconBg: string;
  compactTitleValue?: boolean;
}

type ItemWiseViewComparison =
  | ItemWiseSalesSnapshot['allItems'][number] extends never
    ? never
    : {
        pctChange: number | null;
        direction: 'up' | 'down' | 'flat';
        label: string;
      };

const ItemKpiCard: React.FC<ItemKpiCardProps> = ({
  title,
  value,
  subtitle,
  comparison,
  icon,
  iconBg,
  compactTitleValue = false,
}) => (
  <div className="jevan-card p-4 flex flex-col justify-between gap-2">
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-semibold text-[#5A4B46]">{title}</span>
      <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${iconBg}`}>
        {icon}
      </span>
    </div>
    <div
      className={`font-display font-bold text-[#1F1210] ${
        compactTitleValue ? 'text-sm sm:text-base line-clamp-2' : 'text-xl sm:text-2xl'
      }`}
      title={value}
    >
      {value}
    </div>
    <div className="space-y-1">
      <p className="text-[11px] text-[#5A4B46] truncate" title={subtitle}>
        {subtitle}
      </p>
      {comparison && (
        <div className="flex items-center gap-1 text-[11px] font-semibold">
          {comparison.direction === 'up' ? (
            <span className="inline-flex items-center gap-0.5 text-[#15803D]">
              <ArrowUpRight className="h-3.5 w-3.5" />
              {comparison.pctChange !== null ? `+${comparison.pctChange}%` : 'New'}
            </span>
          ) : comparison.direction === 'down' ? (
            <span className="inline-flex items-center gap-0.5 text-[#B91C1C]">
              <ArrowDownRight className="h-3.5 w-3.5" />
              {comparison.pctChange !== null ? `${comparison.pctChange}%` : '0%'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 text-[#5A4B46]">
              <Minus className="h-3.5 w-3.5" />
              0%
            </span>
          )}
          <span className="font-normal text-[#786A65] truncate">
            {comparison.label}
          </span>
        </div>
      )}
    </div>
  </div>
);
