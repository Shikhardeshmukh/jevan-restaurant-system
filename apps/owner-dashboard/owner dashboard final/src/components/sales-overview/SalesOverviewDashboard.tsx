import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  IndianRupee,
  Info,
  Layers,
  Minus,
  Percent,
  Printer,
  Receipt,
  Search,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DateRangeKey, OUTLETS, OutletId } from '../../data/dashboardData';
import { OutletNavRoute, SpecificOutletId } from '../../data/outletOperationsData';
import {
  CategorySalesMetricRow,
  NormalizedOrderStatus,
  NormalizedSalesOrder,
  SalesChannelName,
  SalesChartInterval,
  SalesChartMetric,
  SalesOverviewSnapshot,
  fetchSalesOverviewSnapshot,
} from '../../services/salesOverviewService';
import {
  OutletDashboardErrorState,
  OutletDashboardSkeleton,
  SectionEmptyState,
} from '../outlet-dashboard/OutletDashboardStates';
import { formatINR } from '../../utils/format';

interface SalesOverviewDashboardProps {
  outletId: SpecificOutletId;
  onActionToast: (msg: string) => void;
  onNavigateOutlet?: (route: OutletNavRoute) => void;
}

const DATE_RANGE_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'thisWeek', label: 'This Week' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'custom', label: 'Custom Date Range' },
];

const CHANNEL_COLORS: Record<SalesChannelName, string> = {
  'Dine-in': '#681D1C',
  Takeaway: '#B45309',
  'Direct Delivery': '#15965B',
  Swiggy: '#EA580C',
  Zomato: '#DC2626',
};

const PAYMENT_COLORS: Record<string, string> = {
  UPI: '#681D1C',
  Card: '#1D4ED8',
  Cash: '#15965B',
  'Online Payment': '#EA580C',
  Other: '#78716C',
};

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

function getOrderStatusBadgeClass(status: NormalizedOrderStatus): string {
  switch (status) {
    case 'Completed':
      return 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]';
    case 'Cancelled':
      return 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]';
    case 'Refunded':
    case 'Partially Refunded':
      return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
    case 'Pending':
      return 'bg-[#DBEAFE] text-[#1D4ED8] border-[#BFDBFE]';
    case 'Due':
      return 'bg-[#FCE7F3] text-[#9D174D] border-[#FBCFE8]';
    default:
      return 'bg-[#F3EAE0] text-[#5A4B46] border-[#E6D8CA]';
  }
}

function getPaymentStatusBadgeClass(status: NormalizedSalesOrder['paymentStatus']): string {
  switch (status) {
    case 'Paid':
      return 'bg-[#DCFCE7] text-[#15803D]';
    case 'Partially Paid':
      return 'bg-[#FEF3C7] text-[#B45309]';
    case 'Refunded':
      return 'bg-[#FFEDD5] text-[#C2410C]';
    case 'Failed':
      return 'bg-[#FEE2E2] text-[#B91C1C]';
    default:
      return 'bg-[#E0F2FE] text-[#0369A1]';
  }
}

export const SalesOverviewDashboard: React.FC<SalesOverviewDashboardProps> = ({
  outletId,
  onActionToast,
  onNavigateOutlet,
}) => {
  const outlet = useMemo(() => {
    return (
      OUTLETS.find((o) => o.id === (outletId as OutletId)) ?? OUTLETS[0]
    );
  }, [outletId]);

  // Filter & Header Controls
  const [dateRange, setDateRange] = useState<DateRangeKey>('thisMonth');
  const [customStartDate, setCustomStartDate] = useState<string>('2026-12-01');
  const [customEndDate, setCustomEndDate] = useState<string>('2026-12-14');
  const compareEnabled = true;
  const [chartMetric, setChartMetric] = useState<SalesChartMetric>('revenue');
  const [chartInterval, setChartInterval] = useState<SalesChartInterval>('daily');
  const [hourlyMetric, setHourlyMetric] = useState<'revenue' | 'orders'>('revenue');

  // Best Selling Items Controls
  const [bestSellerLimit, setBestSellerLimit] = useState<'top5' | 'top10' | 'all'>('top5');
  const [bestSellerSort, setBestSellerSort] = useState<'revenue' | 'quantity'>('revenue');
  const [bestSellerCategory, setBestSellerCategory] = useState<string>('All');

  // Recent Transactions Controls
  const [txSearch, setTxSearch] = useState<string>('');
  const [txStatusFilter, setTxStatusFilter] = useState<'All' | NormalizedOrderStatus>('All');
  const [txChannelFilter, setTxChannelFilter] = useState<'All' | SalesChannelName>('All');
  const [txPage, setTxPage] = useState<number>(1);
  const txPageSize = 8;

  // Interactive Modals / Drawers
  const [selectedCategoryDrilldown, setSelectedCategoryDrilldown] =
    useState<CategorySalesMetricRow | null>(null);
  const [modalOrder, setModalOrder] = useState<{
    order: NormalizedSalesOrder;
    tab: 'order' | 'bill' | 'payment';
  } | null>(null);
  const [showAllLimitations, setShowAllLimitations] = useState<boolean>(false);

  // Data Loading State
  const [snapshot, setSnapshot] = useState<SalesOverviewSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSalesOverviewSnapshot({
        outlet,
        dateRange,
        customStartDate,
        customEndDate,
        interval: chartInterval,
      });
      setSnapshot(result);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error while computing Sales Overview.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [outlet, dateRange, customStartDate, customEndDate, chartInterval]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  // Reset pagination when filters change
  useEffect(() => {
    setTxPage(1);
  }, [outletId, dateRange, customStartDate, customEndDate, txSearch, txStatusFilter, txChannelFilter]);

  // Reset category filter if outlet switches
  useEffect(() => {
    setBestSellerCategory('All');
    setSelectedCategoryDrilldown(null);
    setModalOrder(null);
  }, [outletId]);

  // Computed Best Selling Items
  const visibleBestSellingItems = useMemo(() => {
    if (!snapshot) return [];
    let rows = snapshot.bestSellingItems.filter((item) =>
      bestSellerCategory === 'All' ? true : item.category === bestSellerCategory
    );
    rows = [...rows].sort((a, b) =>
      bestSellerSort === 'revenue'
        ? b.totalRevenue - a.totalRevenue
        : b.quantitySold - a.quantitySold
    );
    if (bestSellerLimit === 'top5') return rows.slice(0, 5);
    if (bestSellerLimit === 'top10') return rows.slice(0, 10);
    return rows;
  }, [snapshot, bestSellerCategory, bestSellerSort, bestSellerLimit]);

  // Computed Recent Transactions
  const filteredTransactions = useMemo(() => {
    if (!snapshot) return [];
    const q = txSearch.trim().toLowerCase();
    return snapshot.recentTransactions.filter((tx) => {
      if (txStatusFilter !== 'All' && tx.orderStatus !== txStatusFilter) return false;
      if (txChannelFilter !== 'All' && tx.channel !== txChannelFilter) return false;
      if (q) {
        const matches =
          tx.orderNo.toLowerCase().includes(q) ||
          tx.customerName.toLowerCase().includes(q) ||
          tx.customerPhone.toLowerCase().includes(q) ||
          tx.paymentMethodLabel.toLowerCase().includes(q) ||
          tx.channel.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [snapshot, txSearch, txStatusFilter, txChannelFilter]);

  const txTotalPages = Math.max(1, Math.ceil(filteredTransactions.length / txPageSize));
  const safeTxPage = Math.min(txPage, txTotalPages);
  const paginatedTransactions = useMemo(() => {
    const start = (safeTxPage - 1) * txPageSize;
    return filteredTransactions.slice(start, start + txPageSize);
  }, [filteredTransactions, safeTxPage]);

  // Category drilldown items
  const drilldownItems = useMemo(() => {
    if (!snapshot || !selectedCategoryDrilldown) return [];
    return snapshot.bestSellingItems
      .filter((i) => i.category === selectedCategoryDrilldown.category)
      .sort((a, b) => b.totalRevenue - a.totalRevenue);
  }, [snapshot, selectedCategoryDrilldown]);

  // Export to Excel (.csv with UTF-8 BOM so Excel opens INR & symbols cleanly)
  const handleExportExcel = () => {
    if (!snapshot) return;
    const generatedAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
    const lines: string[] = [];

    lines.push(['Report Title', 'Sales Overview Report'].map(escapeCsvValue).join(','));
    lines.push(['Outlet', `${snapshot.outletName} (${snapshot.outletCode})`].map(escapeCsvValue).join(','));
    lines.push(['Date Range', snapshot.dateWindow.label].map(escapeCsvValue).join(','));
    lines.push(['Generated On', generatedAt].map(escapeCsvValue).join(','));
    lines.push(
      [
        'Active Transaction Filters',
        `Status=${txStatusFilter}; Channel=${txChannelFilter}; Search=${txSearch || 'None'}; BestSellerCategory=${bestSellerCategory}`,
      ]
        .map(escapeCsvValue)
        .join(',')
    );
    lines.push('');

    lines.push(['SALES KPI SUMMARY'].join(','));
    lines.push(['Metric', 'Value'].join(','));
    lines.push(['Gross Sales', snapshot.kpis.grossSales.toFixed(2)].map(escapeCsvValue).join(','));
    lines.push(['Net Sales', snapshot.kpis.netSales.toFixed(2)].map(escapeCsvValue).join(','));
    lines.push(['Completed Orders', snapshot.kpis.completedOrders].map(escapeCsvValue).join(','));
    lines.push(
      ['Average Order Value', snapshot.kpis.averageOrderValue.toFixed(2)]
        .map(escapeCsvValue)
        .join(',')
    );
    lines.push(['Net Collections', snapshot.kpis.netCollections.toFixed(2)].map(escapeCsvValue).join(','));
    lines.push(
      ['Outstanding Amount', snapshot.kpis.outstandingAmount.toFixed(2)]
        .map(escapeCsvValue)
        .join(',')
    );
    lines.push(['Unique Customers', snapshot.kpis.uniqueCustomers].map(escapeCsvValue).join(','));
    lines.push(['Total Discounts', snapshot.kpis.totalDiscounts.toFixed(2)].map(escapeCsvValue).join(','));
    lines.push(['Total Refunds', snapshot.kpis.totalRefunds.toFixed(2)].map(escapeCsvValue).join(','));
    lines.push('');

    lines.push(['SALES CHANNEL BREAKDOWN'].join(','));
    lines.push(['Channel', 'Orders', 'Revenue (INR)', 'Contribution (%)', 'AOV (INR)'].join(','));
    for (const ch of snapshot.channelBreakdown) {
      lines.push(
        [
          ch.channel,
          ch.orders,
          ch.revenue.toFixed(2),
          ch.contributionPct.toFixed(1),
          ch.aov.toFixed(2),
        ]
          .map(escapeCsvValue)
          .join(',')
      );
    }
    lines.push('');

    lines.push(['PAYMENT METHOD BREAKDOWN'].join(','));
    lines.push(
      ['Payment Method', 'Transactions', 'Collected (INR)', 'Refunded (INR)', 'Net Collected (INR)'].join(
        ','
      )
    );
    for (const pm of snapshot.paymentBreakdown) {
      lines.push(
        [
          pm.method,
          pm.transactions,
          pm.collectedAmount.toFixed(2),
          pm.refundAmount.toFixed(2),
          pm.netCollectedAmount.toFixed(2),
        ]
          .map(escapeCsvValue)
          .join(',')
      );
    }
    lines.push('');

    lines.push(['FILTERED TRANSACTIONS'].join(','));
    lines.push(
      [
        'Order ID',
        'Date & Time',
        'Customer Name',
        'Channel',
        'Order Type',
        'Total Amount (INR)',
        'Payment Method',
        'Payment Status',
        'Order Status',
      ].join(',')
    );
    for (const tx of filteredTransactions) {
      lines.push(
        [
          tx.orderNo,
          tx.createdAt,
          tx.customerName,
          tx.channel,
          tx.orderType,
          tx.netAmount.toFixed(2),
          tx.paymentMethodLabel,
          tx.paymentStatus,
          tx.orderStatus,
        ]
          .map(escapeCsvValue)
          .join(',')
      );
    }

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jevan-sales-overview-${snapshot.outletCode.toLowerCase()}-${snapshot.dateWindow.startDateKey}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onActionToast(`Exported Excel CSV for ${snapshot.outletName} (${snapshot.dateWindow.label}).`);
  };

  // Export PDF (clean printable report window)
  const handleExportPdf = () => {
    if (!snapshot) return;
    const generatedAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
    const win = window.open('', '_blank', 'width=1024,height=780');
    if (!win) {
      onActionToast('Popup blocked — please allow popups or use Print Report.');
      return;
    }

    const channelRows = snapshot.channelBreakdown
      .map(
        (c) => `
      <tr>
        <td>${escapeHtml(c.channel)}</td>
        <td style="text-align:right">${c.orders}</td>
        <td style="text-align:right">${escapeHtml(formatINR(c.revenue))}</td>
        <td style="text-align:right">${c.contributionPct.toFixed(1)}%</td>
        <td style="text-align:right">${escapeHtml(formatINR(c.aov))}</td>
      </tr>`
      )
      .join('');

    const txRows = filteredTransactions
      .slice(0, 50)
      .map(
        (t) => `
      <tr>
        <td>${escapeHtml(t.orderNo)}</td>
        <td>${escapeHtml(t.createdAt)}</td>
        <td>${escapeHtml(t.customerName)}</td>
        <td>${escapeHtml(t.channel)}</td>
        <td>${escapeHtml(t.orderType)}</td>
        <td style="text-align:right">${escapeHtml(formatINR(t.netAmount))}</td>
        <td>${escapeHtml(t.paymentMethodLabel)}</td>
        <td>${escapeHtml(t.paymentStatus)}</td>
        <td>${escapeHtml(t.orderStatus)}</td>
      </tr>`
      )
      .join('');

    win.document.write(`<!doctype html>
<html>
<head>
  <title>Sales Overview — ${escapeHtml(snapshot.outletName)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #1F1210; padding: 24px; }
    h1 { color: #681D1C; margin: 0 0 4px 0; font-size: 22px; }
    .meta { font-size: 12px; color: #5A4B46; margin-bottom: 18px; }
    .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 20px; }
    .kpi { border: 1px solid #E6D8CA; border-radius: 8px; padding: 10px 12px; background: #FFFDF9; }
    .kpi-title { font-size: 11px; color: #5A4B46; text-transform: uppercase; }
    .kpi-val { font-size: 18px; font-weight: bold; margin: 4px 0; color: #1F1210; }
    .kpi-sub { font-size: 11px; color: #5A4B46; }
    h2 { font-size: 14px; color: #681D1C; margin: 18px 0 8px 0; border-bottom: 1px solid #E6D8CA; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 14px; }
    th, td { border: 1px solid #E6D8CA; padding: 6px 8px; text-align: left; }
    th { background: #F6F0E8; font-weight: bold; }
    @media print { body { padding: 8px; } }
  </style>
</head>
<body>
  <h1>Sales Overview Report — ${escapeHtml(snapshot.outletName)}</h1>
  <div class="meta">
    Outlet Code: <strong>${escapeHtml(snapshot.outletCode)}</strong> &nbsp;|&nbsp;
    Date Range: <strong>${escapeHtml(snapshot.dateWindow.label)}</strong> &nbsp;|&nbsp;
    Generated: <strong>${escapeHtml(generatedAt)} IST</strong>
  </div>
  <div class="kpis">
    <div class="kpi"><div class="kpi-title">Total Sales (Net / Gross)</div><div class="kpi-val">${escapeHtml(formatINR(snapshot.kpis.netSales))}</div><div class="kpi-sub">Gross: ${escapeHtml(formatINR(snapshot.kpis.grossSales))}</div></div>
    <div class="kpi"><div class="kpi-title">Completed Orders</div><div class="kpi-val">${snapshot.kpis.completedOrders}</div><div class="kpi-sub">AOV: ${escapeHtml(formatINR(snapshot.kpis.averageOrderValue))}</div></div>
    <div class="kpi"><div class="kpi-title">Net Collections</div><div class="kpi-val">${escapeHtml(formatINR(snapshot.kpis.netCollections))}</div><div class="kpi-sub">Due: ${escapeHtml(formatINR(snapshot.kpis.outstandingAmount))} (${escapeHtml(snapshot.kpis.reconciliationLabel)})</div></div>
    <div class="kpi"><div class="kpi-title">Total Customers</div><div class="kpi-val">${snapshot.kpis.uniqueCustomers}</div><div class="kpi-sub">Unique customers served</div></div>
    <div class="kpi"><div class="kpi-title">Discounts</div><div class="kpi-val">${escapeHtml(formatINR(snapshot.kpis.totalDiscounts))}</div><div class="kpi-sub">Deducted from gross</div></div>
    <div class="kpi"><div class="kpi-title">Refunds</div><div class="kpi-val">${escapeHtml(formatINR(snapshot.kpis.totalRefunds))}</div><div class="kpi-sub">Processed refunds</div></div>
  </div>
  <h2>Sales Channel Breakdown</h2>
  <table>
    <thead><tr><th>Channel</th><th style="text-align:right">Orders</th><th style="text-align:right">Revenue</th><th style="text-align:right">Share</th><th style="text-align:right">AOV</th></tr></thead>
    <tbody>${channelRows}</tbody>
  </table>
  <h2>Filtered Sales Transactions (${filteredTransactions.length} matching records)</h2>
  <table>
    <thead><tr><th>Order ID</th><th>Date & Time</th><th>Customer</th><th>Channel</th><th>Type</th><th style="text-align:right">Amount</th><th>Payment</th><th>Pay Status</th><th>Order Status</th></tr></thead>
    <tbody>${txRows || '<tr><td colspan="9">No transactions match current filters.</td></tr>'}</tbody>
  </table>
</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 250);
    onActionToast(`Prepared PDF print preview for ${snapshot.outletName}.`);
  };

  const handlePrintReport = () => {
    window.print();
    if (snapshot) {
      onActionToast(`Print dialog opened for ${snapshot.outletName} Sales Overview.`);
    }
  };

  const navigateRoute = (route: OutletNavRoute, fallbackMsg: string) => {
    if (onNavigateOutlet) {
      onNavigateOutlet(route);
    } else {
      onActionToast(fallbackMsg);
    }
  };

  // Render loading / error states cleanly
  if (loading && !snapshot) {
    return <OutletDashboardSkeleton />;
  }

  if (error && !snapshot) {
    return <OutletDashboardErrorState message={error} onRetry={() => void loadSnapshot()} />;
  }

  if (!snapshot) return null;

  const { kpis } = snapshot;

  const totalPeriodChartValue =
    chartMetric === 'revenue'
      ? formatINR(kpis.netSales)
      : chartMetric === 'orders'
      ? `${kpis.completedOrders} orders`
      : formatINR(kpis.averageOrderValue);

  const hasRecognizedSales = kpis.completedOrders > 0;
  const activeChannelTotal = snapshot.channelBreakdown.reduce((s, r) => s + r.revenue, 0);
  const activePaymentTotal = snapshot.paymentBreakdown.reduce((s, r) => s + r.netCollectedAmount, 0);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* SECTION 1: PAGE HEADER & FILTERS */}
      <section className="jevan-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1F1210]">
            Sales Overview
          </h1>

          {/* Only Date Range Filter + Excel, PDF, Print options */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#681D1C]" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as DateRangeKey)}
                aria-label="Filter Sales Overview by date range"
                className="bg-transparent text-xs font-semibold text-[#1F1210] focus:outline-none cursor-pointer"
              >
                {DATE_RANGE_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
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

            <div className="inline-flex items-center rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] p-0.5">
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#15803D] hover:bg-[#F0FDF4] cursor-pointer"
                title="Export Sales Overview to Excel (.csv)"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#681D1C] hover:bg-[#F6F0E8] cursor-pointer"
                title="Export printable Sales Overview PDF"
              >
                <FileText className="h-3.5 w-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={handlePrintReport}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#5A4B46] hover:bg-[#F6F0E8] cursor-pointer"
                title="Print Sales Overview"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: SIX SALES KPI CARDS */}
      <section aria-label="Sales Key Performance Indicators">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {/* Card 1: Total Sales */}
          <KpiCard
            title="Total Sales"
            icon={<IndianRupee className="h-4 w-4 text-[#681D1C]" />}
            iconBg="bg-[#681D1C]/10"
            value={formatINR(kpis.netSales)}
            subtext={`Gross: ${formatINR(kpis.grossSales)}`}
            comparison={compareEnabled ? kpis.salesComparison : null}
            comparisonWindow={snapshot.dateWindow.comparisonLabel}
          />

          {/* Card 2: Total Orders */}
          <KpiCard
            title="Total Orders"
            icon={<ShoppingBag className="h-4 w-4 text-[#B45309]" />}
            iconBg="bg-[#FEF3C7]"
            value={`${kpis.completedOrders}`}
            subtext="Completed & billed orders"
            comparison={compareEnabled ? kpis.ordersComparison : null}
            comparisonWindow={snapshot.dateWindow.comparisonLabel}
          />

          {/* Card 3: Average Order Value */}
          <KpiCard
            title="Avg Order Value"
            icon={<TrendingUp className="h-4 w-4 text-[#15803D]" />}
            iconBg="bg-[#DCFCE7]"
            value={formatINR(kpis.averageOrderValue)}
            subtext="Net Sales ÷ Completed"
            comparison={compareEnabled ? kpis.aovComparison : null}
            comparisonWindow={snapshot.dateWindow.comparisonLabel}
          />

          {/* Card 4: Net Collections */}
          <KpiCard
            title="Net Collections"
            icon={<Wallet className="h-4 w-4 text-[#1D4ED8]" />}
            iconBg="bg-[#DBEAFE]"
            value={formatINR(kpis.netCollections)}
            subtext={
              kpis.outstandingAmount > 0
                ? `Due: ${formatINR(kpis.outstandingAmount)} · ${kpis.reconciliationLabel}`
                : `Collected: ${formatINR(kpis.totalCollectedGross)} · ${kpis.reconciliationLabel}`
            }
            badgeText={kpis.reconciliationLabel}
            badgeTone={
              kpis.outstandingAmount > 0
                ? 'warning'
                : kpis.netCollections > 0
                ? 'success'
                : 'neutral'
            }
          />

          {/* Card 5: Total Customers */}
          <KpiCard
            title="Total Customers"
            icon={<Users className="h-4 w-4 text-[#7C3AED]" />}
            iconBg="bg-[#EDE9FE]"
            value={`${kpis.uniqueCustomers}`}
            subtext={
              kpis.newCustomersCount !== null
                ? `New customers: ${kpis.newCustomersCount}`
                : 'New vs repeat unverified (POS)'
            }
          />

          {/* Card 6: Discounts and Refunds */}
          <div className="jevan-card p-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#5A4B46]">Discounts & Refunds</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEE2E2]">
                <Percent className="h-4 w-4 text-[#B91C1C]" />
              </span>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-medium text-[#5A4B46]">Discounts</span>
                <span className="text-sm font-bold text-[#1F1210]">
                  {formatINR(kpis.totalDiscounts)}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-[#EFE7DE]">
                <span className="text-[11px] font-medium text-[#5A4B46]">Refunds</span>
                <span className="text-sm font-bold text-[#B91C1C]">
                  {formatINR(kpis.totalRefunds)}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-[#786A65]">Tracked separately</p>
          </div>
        </div>
      </section>

      {/* SECTION 3: MAIN SALES ANALYTICS CHART */}
      <section className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1F1210]">
              Sales Analytics Trend
            </h2>
            <p className="text-xs text-[#5A4B46]">
              Recognized sales across {snapshot.dateWindow.label}
              {compareEnabled ? ` with ${snapshot.previousWindow.label} comparison` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Metric Toggle */}
            <div className="inline-flex rounded-xl bg-[#F6F0E8] p-1 border border-[#E6D8CA]">
              {(
                [
                  { id: 'revenue', label: 'Revenue' },
                  { id: 'orders', label: 'Orders' },
                  { id: 'aov', label: 'Average Order Value' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setChartMetric(m.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    chartMetric === m.id
                      ? 'bg-[#681D1C] text-white shadow-xs'
                      : 'text-[#5A4B46] hover:text-[#1F1210]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Interval Toggle */}
            <div className="inline-flex rounded-xl bg-[#F6F0E8] p-1 border border-[#E6D8CA]">
              {(
                [
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'monthly', label: 'Monthly' },
                ] as const
              ).map((intv) => (
                <button
                  key={intv.id}
                  type="button"
                  onClick={() => setChartInterval(intv.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    chartInterval === intv.id
                      ? 'bg-[#1F1210] text-white shadow-xs'
                      : 'text-[#5A4B46] hover:text-[#1F1210]'
                  }`}
                >
                  {intv.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary Strip: Highest / Lowest / Total */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-xs text-[#5A4B46]">Highest Sales Day</span>
            <span className="text-xs font-bold text-[#15803D]">
              {snapshot.highestSalesDay
                ? `${snapshot.highestSalesDay.label} · ${formatINR(snapshot.highestSalesDay.revenue)}`
                : 'No sales recorded'}
            </span>
          </div>
          <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-xs text-[#5A4B46]">Lowest Sales Day</span>
            <span className="text-xs font-bold text-[#B45309]">
              {snapshot.lowestSalesDay
                ? `${snapshot.lowestSalesDay.label} · ${formatINR(snapshot.lowestSalesDay.revenue)}`
                : 'No sales recorded'}
            </span>
          </div>
          <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-xs text-[#5A4B46]">
              Period {chartMetric === 'revenue' ? 'Net Sales' : chartMetric === 'orders' ? 'Orders' : 'Avg Order Value'}
            </span>
            <span className="text-xs font-bold text-[#681D1C]">{totalPeriodChartValue}</span>
          </div>
        </div>

        {/* Chart Area */}
        {!hasRecognizedSales || snapshot.trendSeries.length === 0 ? (
          <SectionEmptyState
            title="No sales trend data in this date range"
            description={`No completed recognized orders exist for ${snapshot.outletName} during ${snapshot.dateWindow.label}. Try selecting This Week, This Month, or a Custom Date Range.`}
          />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={snapshot.trendSeries}
                margin={{ top: 10, right: 14, left: 4, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="salesCurrentFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#681D1C" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#681D1C" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DE" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#5A4B46', fontSize: 11 }}
                  axisLine={{ stroke: '#E6D8CA' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#5A4B46', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val: number) =>
                    chartMetric === 'orders'
                      ? `${val}`
                      : val >= 1000
                      ? `₹${(val / 1000).toFixed(0)}k`
                      : `₹${val}`
                  }
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const row = payload[0]?.payload as SalesOverviewSnapshot['trendSeries'][number];
                    if (!row) return null;
                    return (
                      <div className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] p-3 shadow-md text-xs space-y-1">
                        <p className="font-bold text-[#1F1210]">{label}</p>
                        <p className="text-[#681D1C] font-semibold">
                          Revenue: {formatINR(row.revenue)}
                        </p>
                        <p className="text-[#1F1210]">
                          Orders: {row.orders} · AOV: {formatINR(row.aov)}
                        </p>
                        {compareEnabled && (
                          <p className="text-[#5A4B46] pt-1 border-t border-[#EFE7DE]">
                            Prev Period:{' '}
                            {chartMetric === 'orders'
                              ? `${row.prevOrders} orders`
                              : chartMetric === 'aov'
                              ? formatINR(row.prevAov)
                              : formatINR(row.prevRevenue)}
                          </p>
                        )}
                      </div>
                    );
                  }}
                />
                {compareEnabled && (
                  <Area
                    type="monotone"
                    dataKey={
                      chartMetric === 'revenue'
                        ? 'prevRevenue'
                        : chartMetric === 'orders'
                        ? 'prevOrders'
                        : 'prevAov'
                    }
                    name="Previous Period"
                    stroke="#A89890"
                    strokeWidth={1.75}
                    strokeDasharray="4 4"
                    fill="none"
                  />
                )}
                <Area
                  type="monotone"
                  dataKey={chartMetric}
                  name="Current Period"
                  stroke="#681D1C"
                  strokeWidth={2.5}
                  fill="url(#salesCurrentFill)"
                  activeDot={{ r: 5, fill: '#681D1C' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* SECTION 4: TWO-COLUMN — SALES CHANNEL BREAKDOWN & PAYMENT METHOD BREAKDOWN */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* LEFT: Sales Channel Breakdown */}
        <section className="jevan-card p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Sales Channel Breakdown
              </h2>
              <p className="text-xs text-[#5A4B46]">
                Non-overlapping channel split (Direct Delivery separated from Swiggy & Zomato)
              </p>
            </div>
            <span className="rounded-lg bg-[#F6F0E8] px-2.5 py-1 text-[11px] font-semibold text-[#681D1C]">
              Recognized Orders
            </span>
          </div>

          {activeChannelTotal <= 0 ? (
            <SectionEmptyState
              title="No channel sales recorded"
              description="No completed orders found across Dine-in, Takeaway, Direct Delivery, Swiggy, or Zomato in this window."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-5 h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={snapshot.channelBreakdown.filter((c) => c.revenue > 0)}
                      dataKey="revenue"
                      nameKey="channel"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={2}
                    >
                      {snapshot.channelBreakdown
                        .filter((c) => c.revenue > 0)
                        .map((entry) => (
                          <Cell
                            key={entry.channel}
                            fill={CHANNEL_COLORS[entry.channel] ?? '#681D1C'}
                          />
                        ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => [formatINR(Number(val ?? 0)), 'Revenue']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="md:col-span-7 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                      <th className="py-2 text-left font-semibold">Channel</th>
                      <th className="py-2 text-right font-semibold">Orders</th>
                      <th className="py-2 text-right font-semibold">Revenue</th>
                      <th className="py-2 text-right font-semibold">Share</th>
                      <th className="py-2 text-right font-semibold">AOV</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EAE0]">
                    {snapshot.channelBreakdown.map((ch) => (
                      <tr key={ch.channel} className="hover:bg-[#FFFDF9]">
                        <td className="py-2 font-medium text-[#1F1210]">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: CHANNEL_COLORS[ch.channel] }}
                            />
                            {ch.channel}
                          </span>
                        </td>
                        <td className="py-2 text-right text-[#1F1210]">{ch.orders}</td>
                        <td className="py-2 text-right font-semibold text-[#1F1210]">
                          {formatINR(ch.revenue)}
                        </td>
                        <td className="py-2 text-right text-[#5A4B46]">
                          {ch.contributionPct.toFixed(1)}%
                        </td>
                        <td className="py-2 text-right text-[#5A4B46]">
                          {formatINR(ch.aov)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT: Payment Method Breakdown */}
        <section className="jevan-card p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Payment Method Breakdown
              </h2>
              <p className="text-xs text-[#5A4B46]">
                Actual payment collections & refunds (split-payment safe, excludes uncollected dues)
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#F6F0E8] px-2.5 py-1 text-[11px] font-semibold text-[#15803D]">
              <CreditCard className="h-3.5 w-3.5" />
              Collections
            </span>
          </div>

          {activePaymentTotal <= 0 &&
          snapshot.paymentBreakdown.every((p) => p.transactions === 0) ? (
            <SectionEmptyState
              title="No payment transactions recorded"
              description="No settled Cash, UPI, Card, or Online Payment entries were found for this period."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-5 h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={snapshot.paymentBreakdown.filter((p) => p.netCollectedAmount > 0)}
                      dataKey="netCollectedAmount"
                      nameKey="method"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={2}
                    >
                      {snapshot.paymentBreakdown
                        .filter((p) => p.netCollectedAmount > 0)
                        .map((entry) => (
                          <Cell
                            key={entry.method}
                            fill={PAYMENT_COLORS[entry.method] ?? '#78716C'}
                          />
                        ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => [
                        formatINR(Number(val ?? 0)),
                        'Net Collected',
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="md:col-span-7 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                      <th className="py-2 text-left font-semibold">Method</th>
                      <th className="py-2 text-right font-semibold">Txns</th>
                      <th className="py-2 text-right font-semibold">Collected</th>
                      <th className="py-2 text-right font-semibold">Refund</th>
                      <th className="py-2 text-right font-semibold">Net</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EAE0]">
                    {snapshot.paymentBreakdown.map((pm) => (
                      <tr key={pm.method} className="hover:bg-[#FFFDF9]">
                        <td className="py-2 font-medium text-[#1F1210]">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: PAYMENT_COLORS[pm.method] }}
                            />
                            {pm.method}
                          </span>
                        </td>
                        <td className="py-2 text-right text-[#1F1210]">{pm.transactions}</td>
                        <td className="py-2 text-right text-[#1F1210]">
                          {formatINR(pm.collectedAmount)}
                        </td>
                        <td className="py-2 text-right text-[#B91C1C]">
                          {pm.refundAmount > 0 ? formatINR(pm.refundAmount) : '—'}
                        </td>
                        <td className="py-2 text-right font-semibold text-[#15803D]">
                          {formatINR(pm.netCollectedAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* SECTION 5: TWO-COLUMN — BEST SELLING ITEMS & CATEGORY-WISE SALES */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* LEFT (7 cols): Best Selling Items */}
        <section className="xl:col-span-7 jevan-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div>
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Best Selling Items
              </h2>
              <p className="text-xs text-[#5A4B46]">
                Discount-adjusted item revenue from recognized sales
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {/* Top 5 / Top 10 / All */}
              <div className="inline-flex rounded-xl bg-[#F6F0E8] p-0.5 border border-[#E6D8CA]">
                {(
                  [
                    { id: 'top5', label: 'Top 5' },
                    { id: 'top10', label: 'Top 10' },
                    { id: 'all', label: 'View All' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBestSellerLimit(opt.id)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                      bestSellerLimit === opt.id
                        ? 'bg-[#681D1C] text-white'
                        : 'text-[#5A4B46] hover:text-[#1F1210]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Sort Toggle */}
              <button
                type="button"
                onClick={() =>
                  setBestSellerSort((s) => (s === 'revenue' ? 'quantity' : 'revenue'))
                }
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1 text-[11px] font-semibold text-[#5A4B46] hover:bg-[#F6F0E8] cursor-pointer"
              >
                Sort: {bestSellerSort === 'revenue' ? 'Revenue' : 'Qty Sold'}
              </button>

              {/* Category Filter */}
              <select
                value={bestSellerCategory}
                onChange={(e) => setBestSellerCategory(e.target.value)}
                aria-label="Filter best selling items by category"
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1 text-[11px] font-semibold text-[#1F1210]"
              >
                <option value="All">All Categories</option>
                {snapshot.menuCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {visibleBestSellingItems.length === 0 ? (
            <SectionEmptyState
              title="No best selling items found"
              description="No item-level sales match the selected date range or category filter."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                    <th className="py-2 text-left font-semibold">Item</th>
                    <th className="py-2 text-left font-semibold">Category</th>
                    <th className="py-2 text-right font-semibold">Qty Sold</th>
                    <th className="py-2 text-right font-semibold">Revenue</th>
                    <th className="py-2 text-right font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EAE0]">
                  {visibleBestSellingItems.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-[#FFFDF9]">
                      <td className="py-2.5 pr-2">
                        <div className="flex items-center gap-2.5">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="h-8 w-8 rounded-lg object-cover border border-[#E6D8CA] shrink-0"
                            />
                          ) : (
                            <div
                              className="h-8 w-8 rounded-lg bg-[#F6F0E8] border border-[#E6D8CA] flex items-center justify-center text-[11px] font-bold text-[#681D1C] shrink-0"
                              title="Menu cover image not uploaded"
                            >
                              {item.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1F1210] truncate">
                              {idx + 1}. {item.name}
                            </p>
                            {!item.hasImage && (
                              <span className="text-[10px] text-[#8D7D77]">No item image</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 text-[#5A4B46]">
                        <span className="rounded-md bg-[#F6F0E8] px-2 py-0.5 text-[11px]">
                          {item.category}
                        </span>
                      </td>
                      <td className="py-2.5 text-right font-semibold text-[#1F1210]">
                        {item.quantitySold}
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#681D1C]">
                        {formatINR(item.totalRevenue)}
                      </td>
                      <td className="py-2.5 text-right text-[#5A4B46]">
                        {item.contributionPct.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* RIGHT (5 cols): Category-wise Sales */}
        <section className="xl:col-span-5 jevan-card p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Category-wise Sales
              </h2>
              <p className="text-xs text-[#5A4B46]">
                Menu Management categories · Click any category to inspect dishes
              </p>
            </div>
            <Layers className="h-4 w-4 text-[#681D1C] shrink-0 mt-1" />
          </div>

          {snapshot.categorySales.every((c) => c.totalRevenue === 0) ? (
            <SectionEmptyState
              title="No category sales in selected period"
              description="Complete orders during the selected date range to populate category revenue."
            />
          ) : (
            <>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={snapshot.categorySales.filter((c) => c.totalRevenue > 0).slice(0, 6)}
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
                      width={110}
                      tick={{ fill: '#1F1210', fontSize: 11 }}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [formatINR(Number(val ?? 0)), 'Revenue']}
                    />
                    <Bar
                      dataKey="totalRevenue"
                      fill="#681D1C"
                      radius={[0, 6, 6, 0]}
                      barSize={16}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {snapshot.categorySales.map((cat) => (
                  <button
                    key={cat.category}
                    type="button"
                    onClick={() => setSelectedCategoryDrilldown(cat)}
                    className="w-full rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] hover:border-[#681D1C]/40 hover:bg-[#FBF6F0] px-3 py-2 text-left transition flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1F1210] truncate">
                        {cat.category}
                      </p>
                      <p className="text-[11px] text-[#5A4B46]">
                        {cat.quantitySold} units · {cat.itemsCount} dish(es)
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-[#681D1C]">
                        {formatINR(cat.totalRevenue)}
                      </p>
                      <p className="text-[10px] text-[#5A4B46]">
                        {cat.contributionPct.toFixed(1)}% of sales
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {/* SECTION 6: HOURLY SALES ANALYSIS */}
      <section className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1F1210]">
              Hourly Sales Analysis
            </h2>
            <p className="text-xs text-[#5A4B46]">
              Grouped in outlet business timezone ({snapshot.outletName} · IST Asia/Kolkata)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {snapshot.peakHour && (
              <span className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] px-3 py-1 text-xs font-semibold text-[#15803D]">
                Peak Hour: {snapshot.peakHour.hourLabel} ({formatINR(snapshot.peakHour.revenue)} ·{' '}
                {snapshot.peakHour.orders} orders)
              </span>
            )}
            {snapshot.lowestActiveHour && (
              <span className="rounded-xl bg-[#FEF3C7] border border-[#FDE68A] px-3 py-1 text-xs font-semibold text-[#B45309]">
                Lowest Active Hour: {snapshot.lowestActiveHour.hourLabel} (
                {formatINR(snapshot.lowestActiveHour.revenue)})
              </span>
            )}
            <div className="inline-flex rounded-xl bg-[#F6F0E8] p-0.5 border border-[#E6D8CA]">
              <button
                type="button"
                onClick={() => setHourlyMetric('revenue')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  hourlyMetric === 'revenue'
                    ? 'bg-[#681D1C] text-white'
                    : 'text-[#5A4B46]'
                }`}
              >
                Revenue / Hr
              </button>
              <button
                type="button"
                onClick={() => setHourlyMetric('orders')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  hourlyMetric === 'orders'
                    ? 'bg-[#681D1C] text-white'
                    : 'text-[#5A4B46]'
                }`}
              >
                Orders / Hr
              </button>
            </div>
          </div>
        </div>

        {!hasRecognizedSales ? (
          <SectionEmptyState
            title="No hourly breakdown available"
            description="Complete recognized sales in the selected window to inspect peak and off-peak hours."
          />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={snapshot.hourlyAnalysis}
                margin={{ top: 8, right: 10, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DE" vertical={false} />
                <XAxis
                  dataKey="hourLabel"
                  tick={{ fill: '#5A4B46', fontSize: 10 }}
                  interval={1}
                  axisLine={{ stroke: '#E6D8CA' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#5A4B46', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    hourlyMetric === 'orders'
                      ? `${v}`
                      : v >= 1000
                      ? `₹${(v / 1000).toFixed(0)}k`
                      : `₹${v}`
                  }
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const row = payload[0]?.payload as SalesOverviewSnapshot['hourlyAnalysis'][number];
                    if (!row) return null;
                    return (
                      <div className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] p-2.5 shadow-md text-xs space-y-0.5">
                        <p className="font-bold text-[#1F1210]">{row.hourLabel}</p>
                        <p className="text-[#681D1C] font-semibold">
                          Revenue: {formatINR(row.revenue)}
                        </p>
                        <p className="text-[#1F1210]">
                          Orders: {row.orders} · AOV: {formatINR(row.aov)}
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey={hourlyMetric} radius={[5, 5, 0, 0]} maxBarSize={26}>
                  {snapshot.hourlyAnalysis.map((entry) => {
                    const isPeak = snapshot.peakHour?.hour24 === entry.hour24 && entry.revenue > 0;
                    return (
                      <Cell
                        key={entry.hour24}
                        fill={isPeak ? '#15965B' : '#681D1C'}
                        fillOpacity={entry.orders === 0 ? 0.25 : 0.9}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* SECTION 7: ORDER STATUS SUMMARY */}
      <section className="jevan-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#1F1210]">
              Order Status Summary
            </h2>
            <p className="text-xs text-[#5A4B46]">
              Click any status to inspect its filtered module list · Cancelled & Pending orders are excluded from sales KPIs
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {snapshot.orderStatusSummary.map((item) => {
            const toneClasses =
              item.tone === 'success'
                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                : item.tone === 'danger'
                ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                : item.tone === 'warning'
                ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                : 'border-[#E6D8CA] bg-[#FFFDF9] text-[#1F1210]';

            return (
              <button
                key={item.status}
                type="button"
                onClick={() =>
                  navigateRoute(
                    item.targetRoute,
                    `Opening ${item.status} view for ${snapshot.outletName}.`
                  )
                }
                className={`rounded-2xl border p-3.5 text-left transition hover:shadow-sm cursor-pointer flex items-center justify-between gap-2 ${toneClasses}`}
              >
                <div>
                  <p className="text-xs font-semibold opacity-85">{item.status}</p>
                  <p className="mt-1 font-display text-2xl font-bold">{item.count}</p>
                </div>
                <ExternalLink className="h-4 w-4 opacity-70 shrink-0" />
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 8: RECENT SALES TRANSACTIONS */}
      <section className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1F1210]">
              Recent Sales Transactions
            </h2>
            <p className="text-xs text-[#5A4B46]">
              Latest transactions first · Showing {filteredTransactions.length} order(s) in{' '}
              {snapshot.dateWindow.label}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[#786A65] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Search order ID, customer..."
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] pl-8 pr-3 py-1.5 text-xs text-[#1F1210] placeholder:text-[#8D7D77] w-52"
              />
            </div>

            {/* Order Status Filter */}
            <div className="inline-flex items-center gap-1">
              <Filter className="h-3.5 w-3.5 text-[#5A4B46]" />
              <select
                value={txStatusFilter}
                onChange={(e) =>
                  setTxStatusFilter(e.target.value as 'All' | NormalizedOrderStatus)
                }
                aria-label="Filter transactions by order status"
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="All">All Statuses</option>
                <option value="Completed">Completed</option>
                <option value="Pending">Pending</option>
                <option value="Due">Due</option>
                <option value="Partially Refunded">Partially Refunded</option>
                <option value="Refunded">Refunded</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            {/* Channel Filter */}
            <select
              value={txChannelFilter}
              onChange={(e) => setTxChannelFilter(e.target.value as 'All' | SalesChannelName)}
              aria-label="Filter transactions by channel"
              className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#1F1210]"
            >
              <option value="All">All Channels</option>
              <option value="Dine-in">Dine-in</option>
              <option value="Takeaway">Takeaway</option>
              <option value="Direct Delivery">Direct Delivery</option>
              <option value="Swiggy">Swiggy</option>
              <option value="Zomato">Zomato</option>
            </select>

            <button
              type="button"
              onClick={() =>
                navigateRoute(
                  'outlet-pos-order-history',
                  `Navigated to Order History for ${snapshot.outletName}.`
                )
              }
              className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              View All Orders
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {paginatedTransactions.length === 0 ? (
          <SectionEmptyState
            title="No matching transactions"
            description="Adjust the search query, status filter, channel filter, or selected date range."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E6D8CA] bg-[#F6F0E8]/60 text-[#5A4B46]">
                    <th className="px-2.5 py-2.5 text-left font-semibold">Order ID</th>
                    <th className="px-2.5 py-2.5 text-left font-semibold">Date & Time</th>
                    <th className="px-2.5 py-2.5 text-left font-semibold">Customer Name</th>
                    <th className="px-2.5 py-2.5 text-left font-semibold">Order Channel</th>
                    <th className="px-2.5 py-2.5 text-left font-semibold">Order Type</th>
                    <th className="px-2.5 py-2.5 text-right font-semibold">Total Amount</th>
                    <th className="px-2.5 py-2.5 text-left font-semibold">Payment Method</th>
                    <th className="px-2.5 py-2.5 text-left font-semibold">Payment Status</th>
                    <th className="px-2.5 py-2.5 text-left font-semibold">Order Status</th>
                    <th className="px-2.5 py-2.5 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EAE0]">
                  {paginatedTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#FFFDF9]">
                      <td className="px-2.5 py-2.5 font-bold text-[#681D1C] whitespace-nowrap">
                        {tx.orderNo}
                      </td>
                      <td className="px-2.5 py-2.5 text-[#5A4B46] whitespace-nowrap">
                        {tx.createdAt}
                      </td>
                      <td className="px-2.5 py-2.5 font-medium text-[#1F1210]">
                        {tx.customerName}
                      </td>
                      <td className="px-2.5 py-2.5 text-[#1F1210] whitespace-nowrap">
                        {tx.channel}
                      </td>
                      <td className="px-2.5 py-2.5 text-[#5A4B46] whitespace-nowrap">
                        {tx.orderType}
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-bold text-[#1F1210] whitespace-nowrap">
                        {formatINR(tx.netAmount)}
                      </td>
                      <td className="px-2.5 py-2.5 text-[#1F1210] whitespace-nowrap">
                        {tx.paymentMethodLabel}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${getPaymentStatusBadgeClass(
                            tx.paymentStatus
                          )}`}
                        >
                          {tx.paymentStatus}
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getOrderStatusBadgeClass(
                            tx.orderStatus
                          )}`}
                        >
                          {tx.orderStatus}
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setModalOrder({ order: tx, tab: 'order' })}
                            className="rounded-lg border border-[#E6D8CA] bg-white px-2 py-1 text-[11px] font-semibold text-[#1F1210] hover:bg-[#F6F0E8] cursor-pointer inline-flex items-center gap-1"
                            title="View Order"
                          >
                            <Eye className="h-3 w-3" />
                            Order
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalOrder({ order: tx, tab: 'bill' })}
                            className="rounded-lg border border-[#E6D8CA] bg-white px-2 py-1 text-[11px] font-semibold text-[#681D1C] hover:bg-[#F6F0E8] cursor-pointer inline-flex items-center gap-1"
                            title="View Bill"
                          >
                            <Receipt className="h-3 w-3" />
                            Bill
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalOrder({ order: tx, tab: 'payment' })}
                            className="rounded-lg border border-[#E6D8CA] bg-white px-2 py-1 text-[11px] font-semibold text-[#15803D] hover:bg-[#F0FDF4] cursor-pointer inline-flex items-center gap-1"
                            title="View Payment Details"
                          >
                            <Banknote className="h-3 w-3" />
                            Payment
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-[#EFE7DE] text-xs text-[#5A4B46]">
              <span>
                Page <strong>{safeTxPage}</strong> of <strong>{txTotalPages}</strong> (
                {filteredTransactions.length} total records)
              </span>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeTxPage <= 1}
                  onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1 font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={safeTxPage >= txTotalPages}
                  onClick={() => setTxPage((p) => Math.min(txTotalPages, p + 1))}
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

      {/* DATA SOURCE & LIMITATIONS NOTICE */}
      <section className="rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] p-3.5 text-xs text-[#5A4B46]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 text-[#681D1C] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#1F1210]">
                Data Integration & Calculation Audit ({snapshot.outletName}):
              </span>{' '}
              {snapshot.dependencyStatus.availableInWorkspace
                ? 'Live Supabase queries active with outlet RLS isolation.'
                : 'Workspace Supabase client/env is not installed — using outlet-isolated Jevan store records without inventing missing fields.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAllLimitations((v) => !v)}
            className="text-xs font-semibold text-[#681D1C] underline shrink-0 cursor-pointer self-start sm:self-auto"
          >
            {showAllLimitations ? 'Hide Details' : `View ${snapshot.dataLimitations.length} Note(s)`}
          </button>
        </div>

        {showAllLimitations && (
          <ul className="mt-2.5 ml-6 list-disc space-y-1 text-[11px] text-[#5A4B46]">
            {snapshot.dataLimitations.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        )}
      </section>

      {/* MODAL: CATEGORY DRILLDOWN */}
      {selectedCategoryDrilldown && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#EFE7DE] px-5 py-3.5 bg-[#F6F0E8]">
              <div>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Category Performance — {selectedCategoryDrilldown.category}
                </h3>
                <p className="text-xs text-[#5A4B46]">
                  {selectedCategoryDrilldown.quantitySold} item(s) sold · Total Revenue:{' '}
                  {formatINR(selectedCategoryDrilldown.totalRevenue)} (
                  {selectedCategoryDrilldown.contributionPct.toFixed(1)}% of sales)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCategoryDrilldown(null)}
                className="rounded-lg p-1.5 text-[#5A4B46] hover:bg-[#E6D8CA]/50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 max-h-[65vh] overflow-y-auto">
              {drilldownItems.length === 0 ? (
                <SectionEmptyState
                  title="No sold dishes in this category"
                  description="Dishes belonging to this Menu Management category have 0 recognized sales in the selected period."
                />
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                      <th className="py-2 text-left font-semibold">Dish Name</th>
                      <th className="py-2 text-right font-semibold">Qty Sold</th>
                      <th className="py-2 text-right font-semibold">Revenue</th>
                      <th className="py-2 text-right font-semibold">Sales Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EAE0]">
                    {drilldownItems.map((d) => (
                      <tr key={d.id}>
                        <td className="py-2.5 font-semibold text-[#1F1210]">{d.name}</td>
                        <td className="py-2.5 text-right text-[#1F1210]">{d.quantitySold}</td>
                        <td className="py-2.5 text-right font-bold text-[#681D1C]">
                          {formatINR(d.totalRevenue)}
                        </td>
                        <td className="py-2.5 text-right text-[#5A4B46]">
                          {d.contributionPct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIEW ORDER / VIEW BILL / VIEW PAYMENT DETAILS */}
      {modalOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#EFE7DE] px-5 py-3.5 bg-[#F6F0E8]">
              <div>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  {modalOrder.order.orderNo} — {modalOrder.order.customerName}
                </h3>
                <p className="text-xs text-[#5A4B46]">
                  {modalOrder.order.channel} · {modalOrder.order.orderType} ·{' '}
                  {modalOrder.order.createdAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOrder(null)}
                className="rounded-lg p-1.5 text-[#5A4B46] hover:bg-[#E6D8CA]/50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-[#EFE7DE] bg-[#FFFDF9] px-5 pt-2 gap-4 text-xs font-semibold">
              {(
                [
                  { id: 'order', label: 'Order Details' },
                  { id: 'bill', label: 'Tax Bill Breakdown' },
                  { id: 'payment', label: 'Payment Details' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setModalOrder((prev) => (prev ? { ...prev, tab: t.id } : null))}
                  className={`pb-2 border-b-2 cursor-pointer transition ${
                    modalOrder.tab === t.id
                      ? 'border-[#681D1C] text-[#681D1C]'
                      : 'border-transparent text-[#5A4B46] hover:text-[#1F1210]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-5 space-y-4 text-xs">
              {modalOrder.tab === 'order' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#EFE7DE] bg-white p-3.5">
                    <div>
                      <span className="text-[#5A4B46]">Order Status</span>
                      <p className="mt-0.5 font-bold text-[#1F1210]">
                        {modalOrder.order.orderStatus}
                      </p>
                    </div>
                    <div>
                      <span className="text-[#5A4B46]">Customer Phone</span>
                      <p className="mt-0.5 font-bold text-[#1F1210]">
                        {modalOrder.order.customerPhone || 'Walk-in Guest'}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[#5A4B46]">Items Ordered</span>
                      <p className="mt-0.5 font-semibold text-[#1F1210]">
                        {modalOrder.order.itemsSummary || 'Line item details synced with POS'}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setModalOrder(null);
                        navigateRoute(
                          modalOrder.order.orderStatus === 'Cancelled' ||
                            modalOrder.order.orderStatus === 'Refunded'
                            ? 'outlet-pos-cancelled-orders'
                            : 'outlet-pos-order-history',
                          `Opened Order History module.`
                        );
                      }}
                      className="jevan-btn-primary rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      Open in Order History
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {modalOrder.tab === 'bill' && (
                <div className="rounded-xl border border-[#EFE7DE] bg-white p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[#5A4B46]">Subtotal</span>
                    <span className="font-semibold text-[#1F1210]">
                      {formatINR(modalOrder.order.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5A4B46]">Taxes & Charges</span>
                    <span className="font-semibold text-[#1F1210]">
                      {formatINR(modalOrder.order.tax)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5A4B46]">Gross Total</span>
                    <span className="font-semibold text-[#1F1210]">
                      {formatINR(modalOrder.order.grossAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#B45309]">
                    <span>Discounts Applied</span>
                    <span>-{formatINR(modalOrder.order.discount)}</span>
                  </div>
                  {modalOrder.order.refundAmount > 0 && (
                    <div className="flex justify-between text-[#B91C1C]">
                      <span>Refunds Issued</span>
                      <span>-{formatINR(modalOrder.order.refundAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#EFE7DE] pt-2 text-sm font-bold text-[#681D1C]">
                    <span>Net Bill Value</span>
                    <span>{formatINR(modalOrder.order.netAmount)}</span>
                  </div>
                </div>
              )}

              {modalOrder.tab === 'payment' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-[#EFE7DE] bg-white p-3.5">
                    <div>
                      <span className="text-[#5A4B46]">Payment Status</span>
                      <p className="mt-0.5 font-bold text-[#1F1210]">
                        {modalOrder.order.paymentStatus}
                      </p>
                    </div>
                    <div>
                      <span className="text-[#5A4B46]">Collected</span>
                      <p className="mt-0.5 font-bold text-[#15803D]">
                        {formatINR(modalOrder.order.collectedAmount)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[#5A4B46]">Outstanding</span>
                      <p className="mt-0.5 font-bold text-[#B91C1C]">
                        {formatINR(modalOrder.order.outstandingAmount)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#EFE7DE] bg-white overflow-hidden">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-[#F6F0E8] text-[#5A4B46] border-b border-[#EFE7DE]">
                          <th className="px-3 py-2 text-left">Payment ID</th>
                          <th className="px-3 py-2 text-left">Method</th>
                          <th className="px-3 py-2 text-right">Collected</th>
                          <th className="px-3 py-2 text-right">Refunded</th>
                          <th className="px-3 py-2 text-left">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3EAE0]">
                        {modalOrder.order.payments.map((p) => (
                          <tr key={p.id}>
                            <td className="px-3 py-2 font-mono text-[11px] text-[#5A4B46]">
                              {p.id}
                            </td>
                            <td className="px-3 py-2 font-semibold text-[#1F1210]">{p.method}</td>
                            <td className="px-3 py-2 text-right font-semibold text-[#15803D]">
                              {formatINR(p.collectedAmount)}
                            </td>
                            <td className="px-3 py-2 text-right text-[#B91C1C]">
                              {p.refundAmount > 0 ? formatINR(p.refundAmount) : '—'}
                            </td>
                            <td className="px-3 py-2 text-[#5A4B46]">{p.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface KpiCardProps {
  title: string;
  icon: React.ReactNode;
  iconBg: string;
  value: string;
  subtext: string;
  comparison?: SalesOverviewSnapshot['kpis']['salesComparison'] | null;
  comparisonWindow?: string;
  badgeText?: string;
  badgeTone?: 'success' | 'warning' | 'neutral';
}

const KpiCard: React.FC<KpiCardProps> = ({
  title,
  icon,
  iconBg,
  value,
  subtext,
  comparison,
  comparisonWindow,
  badgeText,
  badgeTone = 'neutral',
}) => {
  return (
    <div className="jevan-card p-4 flex flex-col justify-between gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#5A4B46]">{title}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${iconBg}`}>
          {icon}
        </span>
      </div>
      <div className="font-display text-xl sm:text-2xl font-bold text-[#1F1210] tracking-tight">
        {value}
      </div>
      <div className="space-y-1">
        <p className="text-[11px] text-[#5A4B46] truncate" title={subtext}>
          {subtext}
        </p>
        {comparison && (
          <div className="flex items-center gap-1 text-[11px] font-semibold">
            {comparison.direction === 'up' ? (
              <span className="inline-flex items-center gap-0.5 text-[#15803D]">
                <ArrowUpRight className="h-3.5 w-3.5" />
                {comparison.label}
              </span>
            ) : comparison.direction === 'down' ? (
              <span className="inline-flex items-center gap-0.5 text-[#B91C1C]">
                <ArrowDownRight className="h-3.5 w-3.5" />
                {comparison.label}
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-[#5A4B46]">
                <Minus className="h-3.5 w-3.5" />
                {comparison.label}
              </span>
            )}
            {comparisonWindow && (
              <span className="font-normal text-[#786A65] truncate">vs {comparisonWindow}</span>
            )}
          </div>
        )}
        {!comparison && badgeText && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              badgeTone === 'success'
                ? 'bg-[#DCFCE7] text-[#15803D]'
                : badgeTone === 'warning'
                ? 'bg-[#FEF3C7] text-[#B45309]'
                : 'bg-[#F3EAE0] text-[#5A4B46]'
            }`}
          >
            {badgeTone === 'success' ? (
              <CheckCircle2 className="h-3 w-3" />
            ) : badgeTone === 'warning' ? (
              <AlertCircle className="h-3 w-3" />
            ) : null}
            {badgeText}
          </span>
        )}
      </div>
    </div>
  );
};
