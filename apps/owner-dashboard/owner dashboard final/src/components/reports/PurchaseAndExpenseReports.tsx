import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FilePlus2,
  Plus,
  Receipt,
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
import {
  DateRangeKey,
  OUTLETS,
  OutletId,
  PurchaseOrderRecord,
} from '../../data/dashboardData';
import {
  AuthRole,
  OutletExpenseRecord,
  OutletGrnRecord,
  OutletSupplierRecord,
  SpecificOutletId,
  SupplierPaymentRecord,
} from '../../data/outletOperationsData';
import {
  ExpenseReportRow,
  ExpenseReportSnapshot,
  PurchaseLifecycleStatus,
  PurchaseReportSnapshot,
  PurchaseSummaryRow,
  SupplierPayStatus,
  fetchExpenseReportSnapshot,
  fetchPurchaseReportSnapshot,
} from '../../services/reportsGstService';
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

// ============================================================================
// PHASE 5: PURCHASE REPORT PAGE
// ============================================================================

interface PurchaseReportPageProps {
  selectedOutlet: OutletId;
  authRole: AuthRole;
  assignedOutletId: SpecificOutletId;
  purchaseOrders: PurchaseOrderRecord[];
  grns: OutletGrnRecord[];
  suppliers: OutletSupplierRecord[];
  supplierPayments: SupplierPaymentRecord[];
  onActionToast: (msg: string) => void;
}

export const PurchaseReportPage: React.FC<PurchaseReportPageProps> = ({
  selectedOutlet,
  authRole,
  assignedOutletId,
  purchaseOrders,
  grns,
  suppliers,
  supplierPayments,
  onActionToast,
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
  const [supplierFilter, setSupplierFilter] = useState('All');
  const [purStatusFilter, setPurStatusFilter] = useState<
    'All' | PurchaseLifecycleStatus
  >('All');
  const [payStatusFilter, setPayStatusFilter] = useState<'All' | SupplierPayStatus>(
    'All'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [snapshot, setSnapshot] = useState<PurchaseReportSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewPo, setViewPo] = useState<PurchaseSummaryRow | null>(null);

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
        const res = await fetchPurchaseReportSnapshot({
          selectedOutlets: selectedOutletsForQuery,
          dateRange,
          customStartDate,
          customEndDate,
          purchaseOrders,
          grns,
          suppliers,
          supplierPayments,
        });
        setSnapshot(res);
        if (isManual) onActionToast('Purchase Report refreshed.');
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load Purchase Report.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      selectedOutletsForQuery,
      dateRange,
      customStartDate,
      customEndDate,
      purchaseOrders,
      grns,
      suppliers,
      supplierPayments,
      onActionToast,
    ]
  );

  useEffect(() => {
    void loadReport(false);
  }, [loadReport]);

  useEffect(() => {
    setPage(1);
  }, [outletScope, dateRange, customStartDate, customEndDate, supplierFilter, purStatusFilter, payStatusFilter, searchQuery]);

  const filteredRows = useMemo(() => {
    if (!snapshot) return [];
    const q = searchQuery.trim().toLowerCase();
    return snapshot.rows.filter((r) => {
      if (supplierFilter !== 'All' && r.supplierName !== supplierFilter) return false;
      if (purStatusFilter !== 'All' && r.purchaseStatus !== purStatusFilter) return false;
      if (payStatusFilter !== 'All' && r.paymentStatus !== payStatusFilter) return false;
      if (q) {
        const hit =
          r.poNumber.toLowerCase().includes(q) ||
          r.supplierName.toLowerCase().includes(q) ||
          r.invoiceNumber.toLowerCase().includes(q) ||
          r.itemsSummary.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [snapshot, supplierFilter, purStatusFilter, payStatusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, safePage]);

  const buildExportPayload = () => {
    if (!snapshot) return null;
    const { kpis } = snapshot;
    const totAmt = filteredRows.reduce((s, r) => s + r.totalAmount, 0);
    const totPaid = filteredRows.reduce((s, r) => s + r.paidAmount, 0);
    const totOut = filteredRows.reduce((s, r) => s + r.outstandingAmount, 0);

    return {
      fileSlug: `jevan-purchase-report-${snapshot.dateWindow.startDateKey}`,
      reportTitle: 'Purchase Report',
      outletLabel: snapshot.outletScopeLabel,
      dateRangeLabel: snapshot.dateWindow.label,
      filterSummary: `Supplier=${supplierFilter}; PO Status=${purStatusFilter}; Pay Status=${payStatusFilter}`,
      summaryItems: [
        { label: 'Total Purchase Amount', value: formatINR(kpis.totalPurchaseAmount) },
        { label: 'Purchase Orders', value: kpis.totalPurchaseOrders },
        { label: 'Goods Received (GRN)', value: kpis.totalGoodsReceived },
        { label: 'Pending Orders', value: kpis.pendingPurchaseOrders },
        { label: 'Supplier Invoices', value: kpis.totalSupplierInvoices },
        { label: 'Paid Amount', value: formatINR(kpis.paidAmount) },
        { label: 'Pending Payment', value: formatINR(kpis.pendingPayment) },
        { label: 'Supplier Ledger Balance', value: formatINR(kpis.outstandingSupplierBalance) },
      ],
      headers: [
        'PO ID',
        'Supplier Name',
        'Purchase Date',
        'Invoice No',
        'Items',
        'Ordered Qty',
        'Received Qty',
        'Taxable Amt',
        'GST Amt',
        'Total Amt',
        'Paid Amt',
        'Outstanding Amt',
        'Purchase Status',
        'Payment Status',
      ],
      rows: filteredRows.map((r) => [
        r.poNumber,
        r.supplierName,
        r.purchaseDate,
        r.invoiceNumber,
        r.itemCount,
        r.orderedQty,
        r.receivedQty,
        r.purchaseAmount.toFixed(2),
        r.gstAmount.toFixed(2),
        r.totalAmount.toFixed(2),
        r.paidAmount.toFixed(2),
        r.outstandingAmount.toFixed(2),
        r.purchaseStatus,
        r.paymentStatus,
      ]),
      totalsRow: [
        `TOTAL (${filteredRows.length})`,
        '',
        '',
        '',
        '',
        '',
        '',
        filteredRows.reduce((s, r) => s + r.purchaseAmount, 0).toFixed(2),
        filteredRows.reduce((s, r) => s + r.gstAmount, 0).toFixed(2),
        totAmt.toFixed(2),
        totPaid.toFixed(2),
        totOut.toFixed(2),
        '',
        '',
      ],
    };
  };

  if (loading && !snapshot) return <OutletDashboardSkeleton />;
  if (error && !snapshot) {
    return <OutletDashboardErrorState message={error} onRetry={() => void loadReport(false)} />;
  }
  if (!snapshot) return null;

  const { kpis } = snapshot;

  return (
    <div className="space-y-4">
      <ReportCommonHeader
        title="Purchase Report"
        subtitle={`${snapshot.outletScopeLabel} · ${snapshot.dateWindow.label} · Only confirmed GRNs increase stock; payments reduce balances only`}
        icon={<FilePlus2 className="h-5 w-5 text-[#681D1C]" />}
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
            onActionToast('Exported Purchase Report (Excel CSV).');
          }
        }}
        onExportPdf={() => {
          const p = buildExportPayload();
          if (p) {
            const ok = exportReportToPdf(p);
            onActionToast(ok ? 'Prepared Purchase Report PDF.' : 'Allow popups for PDF.');
          }
        }}
        onPrint={() => {
          window.print();
          onActionToast('Opened Print dialog for Purchase Report.');
        }}
        extraFilters={
          <>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
              <span>Supplier</span>
              <select
                value={supplierFilter}
                onChange={(e) => setSupplierFilter(e.target.value)}
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
              >
                <option value="All">All Suppliers</option>
                {snapshot.suppliers.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
              <span>Purchase Status</span>
              <select
                value={purStatusFilter}
                onChange={(e) =>
                  setPurStatusFilter(e.target.value as 'All' | PurchaseLifecycleStatus)
                }
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
              >
                <option value="All">All Statuses</option>
                <option value="Draft">Draft</option>
                <option value="Pending Approval">Pending Approval</option>
                <option value="Approved">Approved</option>
                <option value="Sent">Sent</option>
                <option value="Partially Received">Partially Received</option>
                <option value="Fully Received">Fully Received</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
              <span>Payment Status</span>
              <select
                value={payStatusFilter}
                onChange={(e) =>
                  setPayStatusFilter(e.target.value as 'All' | SupplierPayStatus)
                }
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
              >
                <option value="All">All Pay Status</option>
                <option value="Paid">Paid</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Unpaid">Unpaid</option>
                <option value="Overdue">Overdue</option>
              </select>
            </label>
          </>
        }
      />

      {/* 8 KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {[
          { label: 'Total Purchase Amt', val: formatINR(kpis.totalPurchaseAmount), tone: 'text-[#1F1210]' },
          { label: 'Purchase Orders', val: `${kpis.totalPurchaseOrders}`, tone: 'text-[#681D1C]' },
          { label: 'Goods Received', val: `${kpis.totalGoodsReceived}`, tone: 'text-[#15803D]' },
          { label: 'Pending Orders', val: `${kpis.pendingPurchaseOrders}`, tone: 'text-[#B45309]' },
          { label: 'Supplier Invoices', val: `${kpis.totalSupplierInvoices}`, tone: 'text-[#1F1210]' },
          { label: 'Paid Amount', val: formatINR(kpis.paidAmount), tone: 'text-[#15803D]' },
          { label: 'Pending Payment', val: formatINR(kpis.pendingPayment), tone: 'text-[#B91C1C]' },
          {
            label: 'Supplier Balance',
            val: formatINR(kpis.outstandingSupplierBalance),
            tone: 'text-[#681D1C]',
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

      {/* PURCHASE SUMMARY TABLE */}
      <section className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[#1F1210]">
            Purchase Summary ({filteredRows.length})
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search PO, supplier, invoice..."
              className="w-full rounded-xl border border-[#E6D8CA] bg-white pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
        </div>

        {pagedRows.length === 0 ? (
          <SectionEmptyState
            title="No purchases found"
            description="No purchase orders or GRNs match the selected filters."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1220px] text-xs">
                <thead>
                  <tr className="border-b border-[#E6D8CA] bg-[#F8F3EB] text-[#5A4B46]">
                    <th className="px-2.5 py-2.5 text-left">PO ID</th>
                    <th className="px-2.5 py-2.5 text-left">Supplier</th>
                    <th className="px-2.5 py-2.5 text-left">Date</th>
                    <th className="px-2.5 py-2.5 text-left">Invoice No</th>
                    <th className="px-2.5 py-2.5 text-right">Items</th>
                    <th className="px-2.5 py-2.5 text-right">Ord Qty</th>
                    <th className="px-2.5 py-2.5 text-right">Rec Qty</th>
                    <th className="px-2.5 py-2.5 text-right">Taxable</th>
                    <th className="px-2.5 py-2.5 text-right">GST</th>
                    <th className="px-2.5 py-2.5 text-right">Total</th>
                    <th className="px-2.5 py-2.5 text-right">Paid</th>
                    <th className="px-2.5 py-2.5 text-right">Outstanding</th>
                    <th className="px-2.5 py-2.5 text-left">PO Status</th>
                    <th className="px-2.5 py-2.5 text-left">Pay Status</th>
                    <th className="px-2.5 py-2.5 text-right">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EAE0]">
                  {pagedRows.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FFFDF9]">
                      <td className="px-2.5 py-2 font-bold text-[#681D1C]">{r.poNumber}</td>
                      <td className="px-2.5 py-2 font-medium">{r.supplierName}</td>
                      <td className="px-2.5 py-2 text-[#5A4B46]">{r.purchaseDate}</td>
                      <td className="px-2.5 py-2 font-mono">{r.invoiceNumber}</td>
                      <td className="px-2.5 py-2 text-right">{r.itemCount}</td>
                      <td className="px-2.5 py-2 text-right">{r.orderedQty}</td>
                      <td className="px-2.5 py-2 text-right font-semibold text-[#15803D]">{r.receivedQty}</td>
                      <td className="px-2.5 py-2 text-right font-mono">{formatINR(r.purchaseAmount)}</td>
                      <td className="px-2.5 py-2 text-right font-mono">{formatINR(r.gstAmount)}</td>
                      <td className="px-2.5 py-2 text-right font-mono font-bold">{formatINR(r.totalAmount)}</td>
                      <td className="px-2.5 py-2 text-right font-mono text-[#15803D]">{formatINR(r.paidAmount)}</td>
                      <td className="px-2.5 py-2 text-right font-mono font-bold text-[#B91C1C]">
                        {formatINR(r.outstandingAmount)}
                      </td>
                      <td className="px-2.5 py-2 font-semibold">{r.purchaseStatus}</td>
                      <td className="px-2.5 py-2">{r.paymentStatus}</td>
                      <td className="px-2.5 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => setViewPo(r)}
                          className="rounded-lg border border-[#E6D8CA] px-2 py-1 text-[11px] font-semibold hover:bg-[#F6F0E8] cursor-pointer inline-flex items-center gap-1"
                        >
                          <Eye className="h-3 w-3" /> Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 border-t border-[#EFE7DE] text-xs">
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
            )}
          </>
        )}
      </section>

      {/* SUPPLIER SUMMARY, ITEM-WISE PURCHASE & PURCHASE TREND */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <section className="jevan-card p-4 space-y-3">
          <h3 className="font-display text-sm font-bold">Supplier-wise Purchases</h3>
          {snapshot.supplierSummary.length === 0 ? (
            <SectionEmptyState title="No supplier data" description="No purchases in window." />
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                  <th className="py-1.5 text-left">Supplier</th>
                  <th className="py-1.5 text-right">Total</th>
                  <th className="py-1.5 text-right">Paid</th>
                  <th className="py-1.5 text-right">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EAE0]">
                {snapshot.supplierSummary.map((s) => (
                  <tr key={s.supplierName}>
                    <td className="py-2 font-medium">{s.supplierName}</td>
                    <td className="py-2 text-right font-semibold">{formatINR(s.totalPurchases)}</td>
                    <td className="py-2 text-right text-[#15803D]">{formatINR(s.paidAmount)}</td>
                    <td className="py-2 text-right text-[#B91C1C]">{formatINR(s.outstandingAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="jevan-card p-4 space-y-3">
          <h3 className="font-display text-sm font-bold">Item-wise Purchase Summary</h3>
          {snapshot.itemSummary.length === 0 ? (
            <SectionEmptyState title="No item purchases" description="No line items in window." />
          ) : (
            <div className="max-h-60 overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                    <th className="py-1.5 text-left">Ingredient</th>
                    <th className="py-1.5 text-right">Qty</th>
                    <th className="py-1.5 text-right">Avg Rate</th>
                    <th className="py-1.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EAE0]">
                  {snapshot.itemSummary.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-medium">{it.ingredientName}</td>
                      <td className="py-2 text-right">
                        {it.purchasedQty} {it.unit}
                      </td>
                      <td className="py-2 text-right">{formatINR(it.avgRate)}</td>
                      <td className="py-2 text-right font-bold">{formatINR(it.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="jevan-card p-4 space-y-3">
          <h3 className="font-display text-sm font-bold">Purchase Trend</h3>
          {snapshot.dailyTrend.length === 0 ? (
            <SectionEmptyState title="No trend data" description="No purchases recorded." />
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={snapshot.dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DE" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: unknown) => [formatINR(Number(v ?? 0)), 'Purchase']} />
                  <Bar dataKey="amount" fill="#681D1C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {viewPo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setViewPo(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] p-5 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFE7DE] pb-2">
              <h3 className="font-display text-base font-bold">
                {viewPo.poNumber} — {viewPo.supplierName}
              </h3>
              <button type="button" onClick={() => setViewPo(null)} className="p-1 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[#5A4B46]">
              Date: {viewPo.purchaseDate} · Invoice: {viewPo.invoiceNumber} · GRN:{' '}
              {viewPo.grnNo ?? 'Not received yet'}
            </p>
            <p className="font-medium text-[#1F1210]">Items: {viewPo.itemsSummary}</p>
            <div className="rounded-xl border border-[#EFE7DE] bg-white p-3 space-y-1">
              <div className="flex justify-between"><span>Taxable Value</span><span>{formatINR(viewPo.purchaseAmount)}</span></div>
              <div className="flex justify-between"><span>GST</span><span>{formatINR(viewPo.gstAmount)}</span></div>
              <div className="flex justify-between font-bold"><span>Total Bill</span><span>{formatINR(viewPo.totalAmount)}</span></div>
              <div className="flex justify-between text-[#15803D]"><span>Paid</span><span>{formatINR(viewPo.paidAmount)}</span></div>
              <div className="flex justify-between font-bold text-[#B91C1C]"><span>Outstanding</span><span>{formatINR(viewPo.outstandingAmount)}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// PHASE 6: EXPENSE REPORT PAGE
// ============================================================================

interface ExpenseReportPageProps {
  selectedOutlet: OutletId;
  authRole: AuthRole;
  assignedOutletId: SpecificOutletId;
  onActionToast: (msg: string) => void;
}

export const ExpenseReportPage: React.FC<ExpenseReportPageProps> = ({
  selectedOutlet,
  authRole,
  assignedOutletId,
  onActionToast,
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
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Paid' | 'Pending'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Configurable Categories & Live recorded expenses
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [extraExpenses, setExtraExpenses] = useState<OutletExpenseRecord[]>([]);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [viewExpense, setViewExpense] = useState<ExpenseReportRow | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newExpCat, setNewExpCat] = useState('Rent');
  const [newExpDesc, setNewExpDesc] = useState('');
  const [newExpVendor, setNewExpVendor] = useState('');
  const [newExpAmt, setNewExpAmt] = useState('');
  const [newExpMode, setNewExpMode] = useState<OutletExpenseRecord['mode']>('UPI');

  const [snapshot, setSnapshot] = useState<ExpenseReportSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        const res = await fetchExpenseReportSnapshot({
          selectedOutlets: selectedOutletsForQuery,
          dateRange,
          customStartDate,
          customEndDate,
          extraExpenses,
          customCategories,
        });
        setSnapshot(res);
        if (isManual) onActionToast('Expense Report refreshed.');
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load Expense Report.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      selectedOutletsForQuery,
      dateRange,
      customStartDate,
      customEndDate,
      extraExpenses,
      customCategories,
      onActionToast,
    ]
  );

  useEffect(() => {
    void loadReport(false);
  }, [loadReport]);

  useEffect(() => {
    setPage(1);
  }, [outletScope, dateRange, customStartDate, customEndDate, categoryFilter, paymentFilter, statusFilter, searchQuery]);

  const filteredRows = useMemo(() => {
    if (!snapshot) return [];
    const q = searchQuery.trim().toLowerCase();
    return snapshot.rows.filter((r) => {
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      if (paymentFilter !== 'All' && r.paymentMethod !== paymentFilter) return false;
      if (statusFilter !== 'All' && r.paymentStatus !== statusFilter) return false;
      if (q) {
        const hit =
          r.expenseId.toLowerCase().includes(q) ||
          r.vendor.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [snapshot, categoryFilter, paymentFilter, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, safePage]);

  const buildExportPayload = () => {
    if (!snapshot) return null;
    const { kpis } = snapshot;
    return {
      fileSlug: `jevan-expense-report-${snapshot.dateWindow.startDateKey}`,
      reportTitle: 'Expense Report',
      outletLabel: snapshot.outletScopeLabel,
      dateRangeLabel: snapshot.dateWindow.label,
      filterSummary: `Category=${categoryFilter}; Payment=${paymentFilter}; Status=${statusFilter}`,
      summaryItems: [
        { label: 'Total Expenses', value: formatINR(kpis.totalExpenses) },
        { label: 'Paid Expenses', value: formatINR(kpis.paidExpenses) },
        { label: 'Pending Expenses', value: formatINR(kpis.pendingExpenses) },
        { label: 'Cash Expenses', value: formatINR(kpis.cashExpenses) },
        { label: 'UPI Expenses', value: formatINR(kpis.upiExpenses) },
        { label: 'Bank/Card Expenses', value: formatINR(kpis.bankCardExpenses) },
        { label: 'This Month', value: formatINR(kpis.thisMonthExpenses) },
        {
          label: 'Highest Category',
          value: kpis.highestExpenseCategory
            ? `${kpis.highestExpenseCategory.category} (${formatINR(kpis.highestExpenseCategory.amount)})`
            : 'None',
        },
      ],
      headers: [
        'Expense ID',
        'Expense Date',
        'Category',
        'Description',
        'Vendor',
        'Amount',
        'Tax Amount',
        'Payment Method',
        'Payment Status',
        'Recorded By',
        'Approved By',
        'Attachment',
      ],
      rows: filteredRows.map((r) => [
        r.expenseId,
        r.date,
        r.category,
        r.description,
        r.vendor,
        r.amount.toFixed(2),
        r.taxAmount.toFixed(2),
        r.paymentMethod,
        r.paymentStatus,
        r.recordedBy,
        r.approvedBy,
        r.attachmentLabel,
      ]),
      totalsRow: [
        `TOTAL (${filteredRows.length})`,
        '',
        '',
        '',
        '',
        filteredRows.reduce((s, r) => s + r.amount, 0).toFixed(2),
        filteredRows.reduce((s, r) => s + r.taxAmount, 0).toFixed(2),
        '',
        '',
        '',
        '',
        '',
      ],
    };
  };

  if (loading && !snapshot) return <OutletDashboardSkeleton />;
  if (error && !snapshot) {
    return <OutletDashboardErrorState message={error} onRetry={() => void loadReport(false)} />;
  }
  if (!snapshot) return null;

  const { kpis } = snapshot;

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(newExpAmt) || 0;
    if (!newExpDesc.trim() || !newExpVendor.trim() || amt <= 0) return;
    const targetOutlet = (selectedOutletsForQuery[0]?.id ?? 'indore') as SpecificOutletId;
    const rec: OutletExpenseRecord = {
      id: `exp-add-${Date.now()}`,
      outletId: targetOutlet,
      date: snapshot.dateWindow.endDateKey,
      voucherNo: `VCH-${String(Date.now()).slice(-4)}`,
      category: newExpCat,
      description: newExpDesc.trim(),
      paidTo: newExpVendor.trim(),
      mode: newExpMode,
      amount: amt,
      status: 'Approved',
    };
    setExtraExpenses((prev) => [rec, ...prev]);
    setAddModalOpen(false);
    setNewExpDesc('');
    setNewExpVendor('');
    setNewExpAmt('');
    onActionToast(`Recorded operating expense ${rec.voucherNo} (${formatINR(amt)}).`);
  };

  return (
    <div className="space-y-4">
      <ReportCommonHeader
        title="Expense Report"
        subtitle={`${snapshot.outletScopeLabel} · ${snapshot.dateWindow.label} · Operating expenses separated from inventory purchases`}
        icon={<Receipt className="h-5 w-5 text-[#681D1C]" />}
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
            onActionToast('Exported Expense Report (Excel CSV).');
          }
        }}
        onExportPdf={() => {
          const p = buildExportPayload();
          if (p) {
            const ok = exportReportToPdf(p);
            onActionToast(ok ? 'Prepared Expense Report PDF.' : 'Allow popups for PDF.');
          }
        }}
        onPrint={() => {
          window.print();
          onActionToast('Opened Print dialog for Expense Report.');
        }}
        extraFilters={
          <>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
              <span>Category</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
              >
                <option value="All">All Categories</option>
                {snapshot.categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
              <span>Payment Mode</span>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
              >
                <option value="All">All Modes</option>
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
              <span>Status</span>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'All' | 'Paid' | 'Pending')
                }
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
              >
                <option value="All">All Status</option>
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </label>
          </>
        }
      />

      {/* 8 KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {[
          { label: 'Total Expenses', val: formatINR(kpis.totalExpenses), tone: 'text-[#681D1C]' },
          { label: 'Paid Expenses', val: formatINR(kpis.paidExpenses), tone: 'text-[#15803D]' },
          { label: 'Pending Expenses', val: formatINR(kpis.pendingExpenses), tone: 'text-[#B91C1C]' },
          { label: 'Cash Expenses', val: formatINR(kpis.cashExpenses), tone: 'text-[#1F1210]' },
          { label: 'UPI Expenses', val: formatINR(kpis.upiExpenses), tone: 'text-[#1F1210]' },
          { label: 'Bank/Card Expenses', val: formatINR(kpis.bankCardExpenses), tone: 'text-[#1F1210]' },
          { label: "This Month's Total", val: formatINR(kpis.thisMonthExpenses), tone: 'text-[#681D1C]' },
          {
            label: 'Highest Category',
            val: kpis.highestExpenseCategory ? kpis.highestExpenseCategory.category : 'None',
            tone: 'text-[#B45309]',
          },
        ].map((c) => (
          <div key={c.label} className="jevan-card p-3.5">
            <p className="text-[11px] font-semibold text-[#5A4B46]">{c.label}</p>
            <p className={`mt-1 font-display text-sm sm:text-base font-extrabold ${c.tone} truncate`}>
              {c.val}
            </p>
          </div>
        ))}
      </div>

      {/* EXPENSE SUMMARY TABLE */}
      <section className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[#1F1210]">
            Expense Summary ({filteredRows.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, vendor, category..."
                className="w-full rounded-xl border border-[#E6D8CA] bg-white pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="jevan-btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Record Expense
            </button>
          </div>
        </div>

        {pagedRows.length === 0 ? (
          <SectionEmptyState
            title="No expenses found"
            description="No operating expenses match the selected filters."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1160px] text-xs">
                <thead>
                  <tr className="border-b border-[#E6D8CA] bg-[#F8F3EB] text-[#5A4B46]">
                    <th className="px-2.5 py-2.5 text-left">Expense ID</th>
                    <th className="px-2.5 py-2.5 text-left">Date</th>
                    <th className="px-2.5 py-2.5 text-left">Category</th>
                    <th className="px-2.5 py-2.5 text-left">Description</th>
                    <th className="px-2.5 py-2.5 text-left">Vendor</th>
                    <th className="px-2.5 py-2.5 text-right">Amount</th>
                    <th className="px-2.5 py-2.5 text-right">Tax</th>
                    <th className="px-2.5 py-2.5 text-left">Mode</th>
                    <th className="px-2.5 py-2.5 text-left">Status</th>
                    <th className="px-2.5 py-2.5 text-left">Recorded By</th>
                    <th className="px-2.5 py-2.5 text-left">Approved By</th>
                    <th className="px-2.5 py-2.5 text-left">Attachment</th>
                    <th className="px-2.5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EAE0]">
                  {pagedRows.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FFFDF9]">
                      <td className="px-2.5 py-2 font-bold text-[#681D1C]">{r.expenseId}</td>
                      <td className="px-2.5 py-2 text-[#5A4B46]">{r.date}</td>
                      <td className="px-2.5 py-2 font-medium">{r.category}</td>
                      <td className="px-2.5 py-2 max-w-[200px] truncate">{r.description}</td>
                      <td className="px-2.5 py-2">{r.vendor}</td>
                      <td className="px-2.5 py-2 text-right font-mono font-bold">{formatINR(r.amount)}</td>
                      <td className="px-2.5 py-2 text-right font-mono">{formatINR(r.taxAmount)}</td>
                      <td className="px-2.5 py-2">{r.paymentMethod}</td>
                      <td className="px-2.5 py-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            r.paymentStatus === 'Paid'
                              ? 'bg-[#E6F6EE] text-[#15803D]'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {r.paymentStatus}
                        </span>
                      </td>
                      <td className="px-2.5 py-2">{r.recordedBy}</td>
                      <td className="px-2.5 py-2">{r.approvedBy}</td>
                      <td className="px-2.5 py-2 font-mono text-[11px] text-[#5A4B46]">
                        {r.attachmentLabel}
                      </td>
                      <td className="px-2.5 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => setViewExpense(r)}
                          className="rounded-lg border border-[#E6D8CA] px-2 py-1 text-[11px] font-semibold hover:bg-[#F6F0E8] cursor-pointer inline-flex items-center gap-1"
                        >
                          <Eye className="h-3 w-3" /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 border-t border-[#EFE7DE] text-xs">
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
            )}
          </>
        )}
      </section>

      {/* CATEGORY-WISE, MONTHLY TREND, PAYMENT BREAKDOWN & PENDING */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="jevan-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold">Category-wise Expenses</h3>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newCategoryInput}
                onChange={(e) => setNewCategoryInput(e.target.value)}
                placeholder="Add category..."
                className="rounded-lg border border-[#E6D8CA] px-2 py-1 text-[11px] w-32"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = newCategoryInput.trim();
                  if (!trimmed) return;
                  if (!snapshot.categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
                    setCustomCategories((p) => [...p, trimmed]);
                    onActionToast(`Added expense category "${trimmed}".`);
                  }
                  setNewCategoryInput('');
                }}
                className="jevan-btn-glass rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer"
              >
                + Add
              </button>
            </div>
          </div>
          {snapshot.categoryBreakdown.length === 0 ? (
            <SectionEmptyState title="No categories" description="No expenses in range." />
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                  <th className="py-1.5 text-left">Category</th>
                  <th className="py-1.5 text-right">Amount</th>
                  <th className="py-1.5 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EAE0]">
                {snapshot.categoryBreakdown.map((c) => (
                  <tr key={c.category}>
                    <td className="py-2 font-medium">{c.category}</td>
                    <td className="py-2 text-right font-bold">{formatINR(c.totalAmount)}</td>
                    <td className="py-2 text-right text-[#5A4B46]">{c.pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="jevan-card p-4 space-y-3">
          <h3 className="font-display text-sm font-bold">Monthly Expense Trend &amp; Pending</h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={snapshot.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DE" vertical={false} />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v: unknown) => [formatINR(Number(v ?? 0)), 'Expense']} />
                <Bar dataKey="totalAmount" fill="#681D1C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {snapshot.pendingExpenseItems.length > 0 && (
            <div className="pt-2 border-t border-[#EFE7DE] space-y-1 text-xs">
              <p className="font-bold text-[#B91C1C]">Pending Approvals ({snapshot.pendingExpenseItems.length})</p>
              {snapshot.pendingExpenseItems.map((p) => (
                <div key={p.expenseId} className="flex justify-between">
                  <span>{p.expenseId} · {p.vendor} ({p.daysPending}d pending)</span>
                  <strong>{formatINR(p.amount)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {viewExpense && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setViewExpense(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] p-5 space-y-2.5 text-xs shadow-2xl"
          >
            <div className="flex justify-between border-b border-[#EFE7DE] pb-2">
              <h3 className="font-display text-base font-bold">{viewExpense.expenseId}</h3>
              <button type="button" onClick={() => setViewExpense(null)} className="p-1 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p><strong>Category:</strong> {viewExpense.category}</p>
            <p><strong>Vendor:</strong> {viewExpense.vendor}</p>
            <p><strong>Description:</strong> {viewExpense.description}</p>
            <p><strong>Amount:</strong> {formatINR(viewExpense.amount)} ({viewExpense.paymentMethod})</p>
            <p><strong>Status:</strong> {viewExpense.paymentStatus} · Recorded by {viewExpense.recordedBy}</p>
          </div>
        </div>
      )}

      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setAddModalOpen(false)}
        >
          <form
            onSubmit={handleAddExpenseSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] p-5 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex justify-between border-b border-[#EFE7DE] pb-2">
              <h3 className="font-display text-base font-bold">Record Operating Expense</h3>
              <button type="button" onClick={() => setAddModalOpen(false)} className="p-1 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold mb-1">Category</label>
              <select
                value={newExpCat}
                onChange={(e) => setNewExpCat(e.target.value)}
                className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3 py-2"
              >
                {snapshot.categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Vendor / Paid To *</label>
              <input
                type="text"
                required
                value={newExpVendor}
                onChange={(e) => setNewExpVendor(e.target.value)}
                className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Description *</label>
              <input
                type="text"
                required
                value={newExpDesc}
                onChange={(e) => setNewExpDesc(e.target.value)}
                className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold mb-1">Amount (₹) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={newExpAmt}
                  onChange={(e) => setNewExpAmt(e.target.value)}
                  className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Payment Mode</label>
                <select
                  value={newExpMode}
                  onChange={(e) => setNewExpMode(e.target.value as OutletExpenseRecord['mode'])}
                  className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3 py-2"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash Drawer">Cash Drawer</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddModalOpen(false)} className="rounded-xl border border-[#E6D8CA] px-3 py-1.5 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="jevan-btn-primary rounded-xl px-4 py-1.5 font-semibold cursor-pointer">
                Save Expense
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
