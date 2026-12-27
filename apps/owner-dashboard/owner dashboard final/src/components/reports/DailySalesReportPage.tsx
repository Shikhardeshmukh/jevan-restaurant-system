import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FileBarChart2,
  Search,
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
import { AuthRole, OutletNavRoute, SpecificOutletId } from '../../data/outletOperationsData';
import {
  DailySalesReportSnapshot,
  fetchDailySalesReportSnapshot,
} from '../../services/reportsGstService';
import {
  NormalizedOrderStatus,
  NormalizedSalesOrder,
  SalesChannelName,
} from '../../services/salesOverviewService';
import { formatINR } from '../../utils/format';
import { exportReportToCsv, exportReportToPdf } from '../../utils/reportExport';
import {
  OutletDashboardErrorState,
  OutletDashboardSkeleton,
  SectionEmptyState,
} from '../outlet-dashboard/OutletDashboardStates';
import {
  ReportCommonHeader,
  resolveAuthorizedOutlets,
} from './ReportCommonHeader';

interface DailySalesReportPageProps {
  selectedOutlet: OutletId;
  authRole: AuthRole;
  assignedOutletId: SpecificOutletId;
  onActionToast: (msg: string) => void;
  onNavigateOutlet?: (route: OutletNavRoute) => void;
}

type SortCol = 'date' | 'gross' | 'discount' | 'net';

export const DailySalesReportPage: React.FC<DailySalesReportPageProps> = ({
  selectedOutlet,
  authRole,
  assignedOutletId,
  onActionToast,
  onNavigateOutlet,
}) => {
  const authorizedOutlets = useMemo(
    () => resolveAuthorizedOutlets(OUTLETS, authRole, assignedOutletId),
    [authRole, assignedOutletId]
  );

  const initialScope = useMemo(() => {
    if (authRole !== 'owner') return assignedOutletId;
    if (selectedOutlet === 'all') return 'all-authorized';
    if (
      selectedOutlet !== 'jevan-store' &&
      authorizedOutlets.some((o) => o.id === selectedOutlet)
    ) {
      return selectedOutlet;
    }
    return authorizedOutlets[0]?.id ?? 'indore';
  }, [authRole, assignedOutletId, selectedOutlet, authorizedOutlets]);

  const [outletScope, setOutletScope] = useState<string>(initialScope);
  useEffect(() => {
    setOutletScope(initialScope);
  }, [initialScope]);

  const [dateRange, setDateRange] = useState<DateRangeKey>('thisMonth');
  const [customStartDate, setCustomStartDate] = useState('2026-12-01');
  const [customEndDate, setCustomEndDate] = useState('2026-12-14');

  // Extra filters
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<'All' | SalesChannelName>('All');
  const [paymentFilter, setPaymentFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | NormalizedOrderStatus>('All');
  const [sortCol, setSortCol] = useState<SortCol>('date');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [snapshot, setSnapshot] = useState<DailySalesReportSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewOrder, setViewOrder] = useState<NormalizedSalesOrder | null>(null);

  const selectedOutletsForQuery = useMemo(() => {
    if (authRole === 'owner' && outletScope === 'all-authorized') {
      return authorizedOutlets;
    }
    const hit = authorizedOutlets.find((o) => o.id === outletScope);
    return hit ? [hit] : [authorizedOutlets[0]];
  }, [authRole, outletScope, authorizedOutlets]);

  const loadReport = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await fetchDailySalesReportSnapshot({
          selectedOutlets: selectedOutletsForQuery,
          dateRange,
          customStartDate,
          customEndDate,
        });
        setSnapshot(res);
        if (isManual) onActionToast('Daily Sales Report refreshed.');
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load Daily Sales Report.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedOutletsForQuery, dateRange, customStartDate, customEndDate, onActionToast]
  );

  useEffect(() => {
    void loadReport(false);
  }, [loadReport]);

  useEffect(() => {
    setPage(1);
  }, [outletScope, dateRange, customStartDate, customEndDate, searchQuery, channelFilter, paymentFilter, statusFilter]);

  const filteredTx = useMemo(() => {
    if (!snapshot) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = snapshot.transactions.filter((t) => {
      if (channelFilter !== 'All' && t.channel !== channelFilter) return false;
      if (statusFilter !== 'All' && t.orderStatus !== statusFilter) return false;
      if (
        paymentFilter !== 'All' &&
        !t.paymentMethodLabel.toLowerCase().includes(paymentFilter.toLowerCase())
      ) {
        return false;
      }
      if (q) {
        const hit =
          t.orderNo.toLowerCase().includes(q) ||
          t.customerName.toLowerCase().includes(q) ||
          t.customerPhone.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let diff = 0;
      if (sortCol === 'date') {
        diff = a.dateKey.localeCompare(b.dateKey) || a.hour24 - b.hour24;
      } else if (sortCol === 'gross') {
        diff = a.grossAmount - b.grossAmount;
      } else if (sortCol === 'discount') {
        diff = a.discount - b.discount;
      } else {
        diff = a.netAmount - b.netAmount;
      }
      return sortAsc ? diff : -diff;
    });
  }, [snapshot, searchQuery, channelFilter, paymentFilter, statusFilter, sortCol, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredTx.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTx = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredTx.slice(start, start + pageSize);
  }, [filteredTx, safePage]);

  const buildExportPayload = () => {
    if (!snapshot) return null;
    const { kpis } = snapshot;
    const rows = filteredTx.map((t) => [
      t.orderNo,
      t.createdAt,
      t.customerName,
      t.orderType,
      t.channel,
      t.grossAmount.toFixed(2),
      t.discount.toFixed(2),
      t.refundAmount.toFixed(2),
      t.tax.toFixed(2),
      t.netAmount.toFixed(2),
      t.paymentMethodLabel,
      t.paymentStatus,
      t.orderStatus,
    ]);
    const recognizedFiltered = filteredTx.filter((t) => t.isRecognizedSale);
    const totGross = recognizedFiltered.reduce((s, r) => s + r.grossAmount, 0);
    const totDisc = recognizedFiltered.reduce((s, r) => s + r.discount, 0);
    const totRef = filteredTx.reduce((s, r) => s + r.refundAmount, 0);
    const totTax = recognizedFiltered.reduce((s, r) => s + r.tax, 0);
    const totNet = recognizedFiltered.reduce((s, r) => s + r.netAmount, 0);

    return {
      fileSlug: `jevan-daily-sales-${snapshot.dateWindow.startDateKey}`,
      reportTitle: 'Daily Sales Report',
      outletLabel: snapshot.outletScopeLabel,
      dateRangeLabel: snapshot.dateWindow.label,
      filterSummary: `Channel=${channelFilter}; Payment=${paymentFilter}; Status=${statusFilter}; Search=${searchQuery || 'None'}`,
      summaryItems: [
        { label: 'Gross Sales', value: formatINR(kpis.grossSales) },
        { label: 'Discounts', value: formatINR(kpis.totalDiscounts) },
        { label: 'Refunds', value: formatINR(kpis.refundAmount) },
        { label: 'Net Sales', value: formatINR(kpis.netSales) },
        { label: 'Completed Orders', value: kpis.totalCompletedOrders },
        { label: 'Avg Order Value', value: formatINR(kpis.averageOrderValue) },
        { label: 'Tax Collected', value: formatINR(kpis.taxCollected) },
        { label: 'Payment Collection', value: formatINR(kpis.totalPaymentCollection) },
      ],
      headers: [
        'Order ID',
        'Order Date & Time',
        'Customer',
        'Order Type',
        'Sales Channel',
        'Gross Amount',
        'Discount',
        'Refund',
        'Tax',
        'Net Amount',
        'Payment Method',
        'Payment Status',
        'Order Status',
      ],
      rows,
      totalsRow: [
        `TOTAL (${filteredTx.length} rows)`,
        '',
        '',
        '',
        '',
        totGross.toFixed(2),
        totDisc.toFixed(2),
        totRef.toFixed(2),
        totTax.toFixed(2),
        totNet.toFixed(2),
        '',
        '',
        '',
      ],
    };
  };

  if (loading && !snapshot) return <OutletDashboardSkeleton />;
  if (error && !snapshot) {
    return (
      <OutletDashboardErrorState
        message={error}
        onRetry={() => void loadReport(false)}
      />
    );
  }
  if (!snapshot) return null;

  const { kpis } = snapshot;

  const toggleSort = (col: SortCol) => {
    if (sortCol === col) setSortAsc((p) => !p);
    else {
      setSortCol(col);
      setSortAsc(false);
    }
  };

  return (
    <div className="space-y-4">
      <ReportCommonHeader
        title="Daily Sales Report"
        subtitle={`${snapshot.outletScopeLabel} · ${snapshot.dateWindow.label} · Sales, Taxes & Payment Collections separated`}
        icon={<FileBarChart2 className="h-5 w-5 text-[#681D1C]" />}
        authRole={authRole}
        authorizedOutlets={authorizedOutlets}
        outletScope={outletScope}
        allowAllOutlets
        onOutletScopeChange={setOutletScope}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        onCustomStartDateChange={setCustomStartDate}
        onCustomEndDateChange={setCustomEndDate}
        onRefresh={() => void loadReport(true)}
        refreshing={refreshing}
        onExportExcel={() => {
          const p = buildExportPayload();
          if (p) {
            exportReportToCsv(p);
            onActionToast('Exported Daily Sales Report (Excel CSV).');
          }
        }}
        onExportPdf={() => {
          const p = buildExportPayload();
          if (p) {
            const ok = exportReportToPdf(p);
            onActionToast(
              ok ? 'Prepared Daily Sales PDF preview.' : 'Allow popups to export PDF.'
            );
          }
        }}
        onPrint={() => {
          window.print();
          onActionToast('Opened Print dialog for Daily Sales Report.');
        }}
        extraFilters={
          <>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
              <span>Channel</span>
              <select
                value={channelFilter}
                onChange={(e) =>
                  setChannelFilter(e.target.value as 'All' | SalesChannelName)
                }
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
              >
                <option value="All">All Channels</option>
                <option value="Dine-in">Dine-in</option>
                <option value="Takeaway">Takeaway</option>
                <option value="Direct Delivery">Direct Delivery</option>
                <option value="Swiggy">Swiggy</option>
                <option value="Zomato">Zomato</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
              <span>Payment Method</span>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
              >
                <option value="All">All Methods</option>
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Online">Online</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
              <span>Order Status</span>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'All' | NormalizedOrderStatus)
                }
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
              >
                <option value="All">All Statuses</option>
                <option value="Completed">Completed</option>
                <option value="Pending">Pending</option>
                <option value="Due">Due</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Refunded">Refunded</option>
              </select>
            </label>
          </>
        }
      />

      {/* 8 KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {[
          { label: 'Gross Sales', val: formatINR(kpis.grossSales), tone: 'text-[#1F1210]' },
          { label: 'Total Discounts', val: formatINR(kpis.totalDiscounts), tone: 'text-[#B45309]' },
          { label: 'Refund Amount', val: formatINR(kpis.refundAmount), tone: 'text-[#B91C1C]' },
          { label: 'Net Sales', val: formatINR(kpis.netSales), tone: 'text-[#681D1C]' },
          { label: 'Completed Orders', val: `${kpis.totalCompletedOrders}`, tone: 'text-[#15803D]' },
          { label: 'Avg Order Value', val: formatINR(kpis.averageOrderValue), tone: 'text-[#1F1210]' },
          { label: 'Tax Collected', val: formatINR(kpis.taxCollected), tone: 'text-[#1D4ED8]' },
          {
            label: 'Payment Collection',
            val: formatINR(kpis.totalPaymentCollection),
            tone: 'text-[#15803D]',
          },
        ].map((c) => (
          <div key={c.label} className="jevan-card p-3.5">
            <p className="text-[11px] font-semibold text-[#5A4B46]">{c.label}</p>
            <p className={`mt-1 font-display text-lg font-extrabold ${c.tone} tabular-nums`}>
              {c.val}
            </p>
          </div>
        ))}
      </div>

      {/* ORDER TYPE, SALES CHANNEL & PAYMENT METHOD BREAKDOWNS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Order Type */}
        <section className="jevan-card p-4 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#1F1210]">
            Order Type Breakdown
          </h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                <th className="py-1.5 text-left">Type</th>
                <th className="py-1.5 text-right">Orders</th>
                <th className="py-1.5 text-right">Revenue</th>
                <th className="py-1.5 text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EAE0]">
              {snapshot.orderTypeBreakdown.map((r) => (
                <tr key={r.orderType}>
                  <td className="py-2 font-medium">{r.orderType}</td>
                  <td className="py-2 text-right">{r.orders}</td>
                  <td className="py-2 text-right font-semibold">{formatINR(r.revenue)}</td>
                  <td className="py-2 text-right text-[#5A4B46]">{r.sharePct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Sales Channel */}
        <section className="jevan-card p-4 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#1F1210]">
            Sales Channel Breakdown
          </h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                <th className="py-1.5 text-left">Channel</th>
                <th className="py-1.5 text-right">Orders</th>
                <th className="py-1.5 text-right">Revenue</th>
                <th className="py-1.5 text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EAE0]">
              {snapshot.channelBreakdown.map((c) => (
                <tr key={c.channel}>
                  <td className="py-2 font-medium">{c.channel}</td>
                  <td className="py-2 text-right">{c.orders}</td>
                  <td className="py-2 text-right font-semibold">{formatINR(c.revenue)}</td>
                  <td className="py-2 text-right text-[#5A4B46]">{c.contributionPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Payment Method */}
        <section className="jevan-card p-4 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#1F1210]">
            Payment Method Breakdown
          </h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                <th className="py-1.5 text-left">Method</th>
                <th className="py-1.5 text-right">Txns</th>
                <th className="py-1.5 text-right">Net Collected</th>
                <th className="py-1.5 text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EAE0]">
              {snapshot.paymentBreakdown.map((p) => (
                <tr key={p.method}>
                  <td className="py-2 font-medium">{p.method}</td>
                  <td className="py-2 text-right">{p.transactions}</td>
                  <td className="py-2 text-right font-semibold text-[#15803D]">
                    {formatINR(p.netCollectedAmount)}
                  </td>
                  <td className="py-2 text-right text-[#5A4B46]">{p.sharePct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {/* HOURLY SALES ANALYSIS + ITEM PERFORMANCE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <section className="xl:col-span-6 jevan-card p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Hourly Sales Analysis
              </h2>
              <p className="text-xs text-[#5A4B46]">
                Peak: {snapshot.peakHour ? `${snapshot.peakHour.hourLabel} (${formatINR(snapshot.peakHour.revenue)})` : 'N/A'} · Lowest Active:{' '}
                {snapshot.lowestActiveHour ? `${snapshot.lowestActiveHour.hourLabel} (${formatINR(snapshot.lowestActiveHour.revenue)})` : 'N/A'}
              </p>
            </div>
          </div>
          {kpis.totalCompletedOrders === 0 ? (
            <SectionEmptyState
              title="No hourly sales"
              description="Complete orders during the selected date window to inspect hourly volume."
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={snapshot.hourlyAnalysis}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DE" vertical={false} />
                  <XAxis dataKey="hourLabel" tick={{ fontSize: 10, fill: '#5A4B46' }} interval={2} />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#5A4B46' }}
                    tickFormatter={(v: number) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                  />
                  <Tooltip formatter={(val: unknown) => [formatINR(Number(val ?? 0)), 'Revenue']} />
                  <Bar dataKey="revenue" fill="#681D1C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="xl:col-span-6 jevan-card p-4 sm:p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-[#1F1210]">
            Best Selling &amp; Top Revenue Items + Category Summary
          </h2>
          {snapshot.bestSellingItems.length === 0 ? (
            <SectionEmptyState
              title="No item sales recorded"
              description="No menu items sold in this period."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <p className="font-bold text-[#681D1C] mb-1.5">Top Items (Qty &amp; Revenue)</p>
                <div className="space-y-1">
                  {snapshot.bestSellingItems.slice(0, 5).map((i, idx) => (
                    <div
                      key={i.id}
                      className="flex items-center justify-between rounded-lg bg-[#FFFDF9] border border-[#EFE7DE] px-2.5 py-1.5"
                    >
                      <span className="truncate font-medium">
                        {idx + 1}. {i.name} ({i.quantitySold}x)
                      </span>
                      <strong className="text-[#681D1C]">{formatINR(i.totalRevenue)}</strong>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-bold text-[#681D1C] mb-1.5">Category-wise Sales</p>
                <div className="space-y-1">
                  {snapshot.categorySales.slice(0, 5).map((c) => (
                    <div
                      key={c.category}
                      className="flex items-center justify-between rounded-lg bg-[#FFFDF9] border border-[#EFE7DE] px-2.5 py-1.5"
                    >
                      <span className="truncate font-medium">
                        {c.category} ({c.quantitySold})
                      </span>
                      <strong className="text-[#15803D]">{formatINR(c.totalRevenue)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* DETAILED SALES TRANSACTIONS TABLE */}
      <section className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#1F1210]">
              Detailed Sales Transactions ({filteredTx.length})
            </h2>
            <p className="text-xs text-[#5A4B46]">
              Cancelled &amp; pending orders excluded from completed sales totals
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Order ID or Customer..."
              className="w-full rounded-xl border border-[#E6D8CA] bg-white pl-8 pr-3 py-1.5 text-xs text-[#1F1210]"
            />
          </div>
        </div>

        {pagedTx.length === 0 ? (
          <SectionEmptyState
            title="No sales transactions found"
            description="Adjust date range, channel, payment method, status, or search filters."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1160px] text-xs">
                <thead>
                  <tr className="border-b border-[#E6D8CA] bg-[#F8F3EB] text-[#5A4B46]">
                    <th className="px-2.5 py-2.5 text-left">Order ID</th>
                    <th className="px-2.5 py-2.5 text-left">
                      <button type="button" onClick={() => toggleSort('date')} className="cursor-pointer hover:text-[#681D1C]">
                        Date &amp; Time
                      </button>
                    </th>
                    <th className="px-2.5 py-2.5 text-left">Customer</th>
                    <th className="px-2.5 py-2.5 text-left">Order Type</th>
                    <th className="px-2.5 py-2.5 text-left">Channel</th>
                    <th className="px-2.5 py-2.5 text-right">
                      <button type="button" onClick={() => toggleSort('gross')} className="cursor-pointer hover:text-[#681D1C]">
                        Gross
                      </button>
                    </th>
                    <th className="px-2.5 py-2.5 text-right">
                      <button type="button" onClick={() => toggleSort('discount')} className="cursor-pointer hover:text-[#681D1C]">
                        Discount
                      </button>
                    </th>
                    <th className="px-2.5 py-2.5 text-right">Refund</th>
                    <th className="px-2.5 py-2.5 text-right">Tax</th>
                    <th className="px-2.5 py-2.5 text-right">
                      <button type="button" onClick={() => toggleSort('net')} className="cursor-pointer hover:text-[#681D1C]">
                        Net Amount
                      </button>
                    </th>
                    <th className="px-2.5 py-2.5 text-left">Payment</th>
                    <th className="px-2.5 py-2.5 text-left">Pay Status</th>
                    <th className="px-2.5 py-2.5 text-left">Order Status</th>
                    <th className="px-2.5 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EAE0]">
                  {pagedTx.map((t) => (
                    <tr key={t.id} className="hover:bg-[#FFFDF9]">
                      <td className="px-2.5 py-2 font-bold text-[#681D1C]">{t.orderNo}</td>
                      <td className="px-2.5 py-2 text-[#5A4B46]">{t.createdAt}</td>
                      <td className="px-2.5 py-2 font-medium">{t.customerName}</td>
                      <td className="px-2.5 py-2">{t.orderType}</td>
                      <td className="px-2.5 py-2">{t.channel}</td>
                      <td className="px-2.5 py-2 text-right font-mono">{formatINR(t.grossAmount)}</td>
                      <td className="px-2.5 py-2 text-right font-mono text-[#B45309]">{formatINR(t.discount)}</td>
                      <td className="px-2.5 py-2 text-right font-mono text-[#B91C1C]">{formatINR(t.refundAmount)}</td>
                      <td className="px-2.5 py-2 text-right font-mono">{formatINR(t.tax)}</td>
                      <td className="px-2.5 py-2 text-right font-mono font-bold text-[#1F1210]">{formatINR(t.netAmount)}</td>
                      <td className="px-2.5 py-2">{t.paymentMethodLabel}</td>
                      <td className="px-2.5 py-2">{t.paymentStatus}</td>
                      <td className="px-2.5 py-2 font-semibold">{t.orderStatus}</td>
                      <td className="px-2.5 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => setViewOrder(t)}
                          className="rounded-lg border border-[#E6D8CA] bg-white px-2 py-1 text-[11px] font-semibold hover:bg-[#F6F0E8] cursor-pointer inline-flex items-center gap-1"
                        >
                          <Eye className="h-3 w-3" />
                          Bill
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#EFE7DE] text-xs text-[#5A4B46]">
              <span>
                Page <strong>{safePage}</strong> of <strong>{totalPages}</strong>
              </span>
              <div className="inline-flex gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6D8CA] px-2.5 py-1 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6D8CA] px-2.5 py-1 disabled:opacity-40 cursor-pointer"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {viewOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setViewOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] p-5 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFE7DE] pb-2.5">
              <h3 className="font-display text-base font-bold">
                POS Bill #{viewOrder.orderNo} — {viewOrder.customerName}
              </h3>
              <button type="button" onClick={() => setViewOrder(null)} className="p-1 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[#5A4B46]">
              {viewOrder.channel} · {viewOrder.orderType} · {viewOrder.createdAt}
            </p>
            <p className="font-medium text-[#1F1210]">Items: {viewOrder.itemsSummary}</p>
            <div className="rounded-xl border border-[#EFE7DE] bg-white p-3 space-y-1">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(viewOrder.subtotal)}</span></div>
              <div className="flex justify-between"><span>Tax (GST)</span><span>{formatINR(viewOrder.tax)}</span></div>
              <div className="flex justify-between text-[#B45309]"><span>Discount</span><span>-{formatINR(viewOrder.discount)}</span></div>
              <div className="flex justify-between text-[#B91C1C]"><span>Refund</span><span>-{formatINR(viewOrder.refundAmount)}</span></div>
              <div className="flex justify-between font-bold text-[#681D1C] border-t border-[#EFE7DE] pt-1">
                <span>Net Bill</span><span>{formatINR(viewOrder.netAmount)}</span>
              </div>
            </div>
            {onNavigateOutlet && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setViewOrder(null);
                    onNavigateOutlet('outlet-pos-order-history');
                  }}
                  className="jevan-btn-primary rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                >
                  Open in POS Order History
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
