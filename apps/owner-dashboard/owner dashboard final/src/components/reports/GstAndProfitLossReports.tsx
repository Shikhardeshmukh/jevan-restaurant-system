import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  FileSpreadsheet,
  Info,
  Search,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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
  OutletGrnRecord,
  OutletSupplierRecord,
  SpecificOutletId,
} from '../../data/outletOperationsData';
import {
  GstReportSnapshot,
  ProfitAndLossSnapshot,
  fetchGstReportSnapshot,
  fetchProfitAndLossSnapshot,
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
// PHASE 7: GST REPORTS PAGE
// ============================================================================

interface GstReportsPageProps {
  selectedOutlet: OutletId;
  authRole: AuthRole;
  assignedOutletId: SpecificOutletId;
  purchaseOrders: PurchaseOrderRecord[];
  grns: OutletGrnRecord[];
  suppliers: OutletSupplierRecord[];
  onActionToast: (msg: string) => void;
}

export const GstReportsPage: React.FC<GstReportsPageProps> = ({
  selectedOutlet,
  authRole,
  assignedOutletId,
  purchaseOrders,
  grns,
  suppliers,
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
  const [activeTab, setActiveTab] = useState<
    'sales' | 'purchase' | 'gstr1' | 'gstr3b'
  >('sales');
  const [searchQuery, setSearchQuery] = useState('');

  const [snapshot, setSnapshot] = useState<GstReportSnapshot | null>(null);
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
        const res = await fetchGstReportSnapshot({
          selectedOutlets: selectedOutletsForQuery,
          dateRange,
          customStartDate,
          customEndDate,
          purchaseOrders,
          grns,
          suppliers,
        });
        setSnapshot(res);
        if (isManual) onActionToast('GST Reports refreshed.');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load GST Reports.');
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
      onActionToast,
    ]
  );

  useEffect(() => {
    void loadReport(false);
  }, [loadReport]);

  const filteredSales = useMemo(() => {
    if (!snapshot) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return snapshot.salesGstRows;
    return snapshot.salesGstRows.filter(
      (r) =>
        r.invoiceNumber.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerGstin.toLowerCase().includes(q)
    );
  }, [snapshot, searchQuery]);

  const filteredPurchases = useMemo(() => {
    if (!snapshot) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return snapshot.purchaseGstRows;
    return snapshot.purchaseGstRows.filter(
      (r) =>
        r.supplierName.toLowerCase().includes(q) ||
        r.supplierInvoiceNumber.toLowerCase().includes(q) ||
        r.supplierGstin.toLowerCase().includes(q)
    );
  }, [snapshot, searchQuery]);

  const buildExportPayload = () => {
    if (!snapshot) return null;
    const { kpis } = snapshot;
    return {
      fileSlug: `jevan-gst-report-${snapshot.dateWindow.startDateKey}`,
      reportTitle: 'GST Return Preparation & Tax Summary Report',
      outletLabel: `${snapshot.outletScopeLabel} (${snapshot.outletGstin})`,
      dateRangeLabel: snapshot.dateWindow.label,
      filterSummary: `View=${activeTab}; Search=${searchQuery || 'None'}`,
      disclaimer:
        'Return Preparation Summary Only — Validate with tax consultant before GST portal filing. This software prepares GSTR-1 / GSTR-3B working figures without direct GSTN filing.',
      summaryItems: [
        { label: 'Taxable Sales', value: formatINR(kpis.totalTaxableSales) },
        { label: 'Output CGST', value: formatINR(kpis.outputCgst) },
        { label: 'Output SGST', value: formatINR(kpis.outputSgst) },
        { label: 'Output IGST', value: formatINR(kpis.outputIgst) },
        { label: 'Total Output GST', value: formatINR(kpis.totalOutputGst) },
        { label: 'Eligible Input GST (ITC)', value: formatINR(kpis.eligibleInputGst) },
        { label: 'Taxable Purchases', value: formatINR(kpis.totalTaxablePurchases) },
        { label: 'Est. Net GST Liability', value: formatINR(kpis.estimatedNetGstLiability) },
      ],
      headers:
        activeTab === 'purchase'
          ? [
              'Supplier Name',
              'Supplier GSTIN',
              'Invoice No',
              'Invoice Date',
              'HSN/SAC',
              'Taxable Value',
              'GST Rate',
              'CGST',
              'SGST',
              'IGST',
              'Total GST',
              'ITC Eligibility',
            ]
          : [
              'Invoice Number',
              'Invoice Date',
              'Customer Name',
              'Customer GSTIN',
              'HSN/SAC',
              'Taxable Value',
              'GST Rate',
              'CGST',
              'SGST',
              'IGST',
              'Invoice Total',
              'Invoice Status',
            ],
      rows:
        activeTab === 'purchase'
          ? filteredPurchases.map((r) => [
              r.supplierName,
              r.supplierGstin,
              r.supplierInvoiceNumber,
              r.invoiceDate,
              r.hsnSacCode,
              r.taxableValue.toFixed(2),
              `${r.gstRate}%`,
              r.cgst.toFixed(2),
              r.sgst.toFixed(2),
              r.igst.toFixed(2),
              r.totalGst.toFixed(2),
              r.itcEligibility,
            ])
          : filteredSales.map((r) => [
              r.invoiceNumber,
              r.invoiceDate,
              r.customerName,
              r.customerGstin,
              r.hsnSacCode,
              r.taxableValue.toFixed(2),
              `${r.gstRate}%`,
              r.cgst.toFixed(2),
              r.sgst.toFixed(2),
              r.igst.toFixed(2),
              r.invoiceTotal.toFixed(2),
              r.invoiceStatus,
            ]),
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
        title="GST Reports & Return Preparation"
        subtitle={`${snapshot.outletScopeLabel} · GSTIN: ${snapshot.outletGstin} · ${snapshot.dateWindow.label}`}
        icon={<FileSpreadsheet className="h-5 w-5 text-[#681D1C]" />}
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
            onActionToast('Exported GST Report (Excel CSV).');
          }
        }}
        onExportPdf={() => {
          const p = buildExportPayload();
          if (p) {
            const ok = exportReportToPdf(p);
            onActionToast(ok ? 'Prepared GST Report PDF.' : 'Allow popups for PDF.');
          }
        }}
        onPrint={() => {
          window.print();
          onActionToast('Opened Print dialog for GST Reports.');
        }}
      />

      {/* Portal Filing Disclaimer */}
      <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-xs text-[#92400E] flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>
          <strong>Return Preparation Data Only:</strong> GSTR-1 and GSTR-3B figures are generated from outlet invoices and GRN records for accounting preparation. Direct GSTN portal filing requires an authorized GST integration.
        </span>
      </div>

      {/* 8 GST SUMMARY CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {[
          { label: 'Total Taxable Sales', val: formatINR(kpis.totalTaxableSales), tone: 'text-[#1F1210]' },
          { label: 'Output CGST', val: formatINR(kpis.outputCgst), tone: 'text-[#681D1C]' },
          { label: 'Output SGST', val: formatINR(kpis.outputSgst), tone: 'text-[#681D1C]' },
          { label: 'Output IGST', val: formatINR(kpis.outputIgst), tone: 'text-[#5A4B46]' },
          { label: 'Total Output GST', val: formatINR(kpis.totalOutputGst), tone: 'text-[#1D4ED8]' },
          { label: 'Eligible Input GST', val: formatINR(kpis.eligibleInputGst), tone: 'text-[#15803D]' },
          { label: 'Taxable Purchases', val: formatINR(kpis.totalTaxablePurchases), tone: 'text-[#1F1210]' },
          { label: 'Est. Net Liability', val: formatINR(kpis.estimatedNetGstLiability), tone: 'text-[#B91C1C]' },
        ].map((c) => (
          <div key={c.label} className="jevan-card p-3.5">
            <p className="text-[11px] font-semibold text-[#5A4B46]">{c.label}</p>
            <p className={`mt-1 font-display text-lg font-extrabold ${c.tone} tabular-nums`}>
              {c.val}
            </p>
          </div>
        ))}
      </div>

      {/* GST TAX RATE SUMMARY */}
      <section className="jevan-card p-4 sm:p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-[#1F1210]">
          GST Tax Rate Summary
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E6D8CA] bg-[#F8F3EB] text-[#5A4B46]">
                <th className="px-3 py-2 text-left">GST Slab</th>
                <th className="px-3 py-2 text-right">Taxable Value</th>
                <th className="px-3 py-2 text-right">CGST</th>
                <th className="px-3 py-2 text-right">SGST</th>
                <th className="px-3 py-2 text-right">IGST</th>
                <th className="px-3 py-2 text-right">Total Output Tax</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EAE0]">
              {snapshot.rateSummary.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-5 text-center text-[#5A4B46]">
                    No taxable supplies in selected date range.
                  </td>
                </tr>
              ) : (
                snapshot.rateSummary.map((r) => (
                  <tr key={r.gstRateLabel}>
                    <td className="px-3 py-2 font-semibold">{r.gstRateLabel}</td>
                    <td className="px-3 py-2 text-right font-mono">{formatINR(r.taxableValue)}</td>
                    <td className="px-3 py-2 text-right font-mono">{formatINR(r.cgst)}</td>
                    <td className="px-3 py-2 text-right font-mono">{formatINR(r.sgst)}</td>
                    <td className="px-3 py-2 text-right font-mono">{formatINR(r.igst)}</td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-[#681D1C]">
                      {formatINR(r.totalTax)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* TABBED SECTIONS: SALES GST, PURCHASE GST, GSTR-1, GSTR-3B */}
      <section className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-xl bg-[#F6F0E8] p-1 border border-[#E6D8CA]">
            {(
              [
                { id: 'sales', label: `Sales GST (${filteredSales.length})` },
                { id: 'purchase', label: `Purchase GST (${filteredPurchases.length})` },
                { id: 'gstr1', label: 'GSTR-1 Preparation' },
                { id: 'gstr3b', label: 'GSTR-3B Summary' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  activeTab === t.id ? 'bg-[#681D1C] text-white' : 'text-[#5A4B46]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {(activeTab === 'sales' || activeTab === 'purchase') && (
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search invoice, party, GSTIN..."
                className="w-full rounded-xl border border-[#E6D8CA] bg-white pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
          )}
        </div>

        {activeTab === 'sales' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] text-xs">
              <thead>
                <tr className="border-b border-[#E6D8CA] bg-[#F8F3EB] text-[#5A4B46]">
                  <th className="px-2.5 py-2 text-left">Invoice No</th>
                  <th className="px-2.5 py-2 text-left">Date</th>
                  <th className="px-2.5 py-2 text-left">Customer</th>
                  <th className="px-2.5 py-2 text-left">Customer GSTIN</th>
                  <th className="px-2.5 py-2 text-left">HSN/SAC</th>
                  <th className="px-2.5 py-2 text-right">Taxable</th>
                  <th className="px-2.5 py-2 text-right">Rate</th>
                  <th className="px-2.5 py-2 text-right">CGST</th>
                  <th className="px-2.5 py-2 text-right">SGST</th>
                  <th className="px-2.5 py-2 text-right">IGST</th>
                  <th className="px-2.5 py-2 text-right">Total</th>
                  <th className="px-2.5 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EAE0]">
                {filteredSales.map((r) => (
                  <tr key={r.invoiceNumber} className="hover:bg-[#FFFDF9]">
                    <td className="px-2.5 py-2 font-bold text-[#681D1C]">{r.invoiceNumber}</td>
                    <td className="px-2.5 py-2 text-[#5A4B46]">{r.invoiceDate}</td>
                    <td className="px-2.5 py-2 font-medium">{r.customerName}</td>
                    <td className="px-2.5 py-2 font-mono">{r.customerGstin}</td>
                    <td className="px-2.5 py-2 font-mono">{r.hsnSacCode}</td>
                    <td className="px-2.5 py-2 text-right font-mono">{formatINR(r.taxableValue)}</td>
                    <td className="px-2.5 py-2 text-right">{r.gstRate}%</td>
                    <td className="px-2.5 py-2 text-right font-mono">{formatINR(r.cgst)}</td>
                    <td className="px-2.5 py-2 text-right font-mono">{formatINR(r.sgst)}</td>
                    <td className="px-2.5 py-2 text-right font-mono">{formatINR(r.igst)}</td>
                    <td className="px-2.5 py-2 text-right font-mono font-bold">{formatINR(r.invoiceTotal)}</td>
                    <td className="px-2.5 py-2">{r.invoiceStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'purchase' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] text-xs">
              <thead>
                <tr className="border-b border-[#E6D8CA] bg-[#F8F3EB] text-[#5A4B46]">
                  <th className="px-2.5 py-2 text-left">Supplier</th>
                  <th className="px-2.5 py-2 text-left">Supplier GSTIN</th>
                  <th className="px-2.5 py-2 text-left">Invoice No</th>
                  <th className="px-2.5 py-2 text-left">Date</th>
                  <th className="px-2.5 py-2 text-left">HSN/SAC</th>
                  <th className="px-2.5 py-2 text-right">Taxable</th>
                  <th className="px-2.5 py-2 text-right">Rate</th>
                  <th className="px-2.5 py-2 text-right">CGST</th>
                  <th className="px-2.5 py-2 text-right">SGST</th>
                  <th className="px-2.5 py-2 text-right">IGST</th>
                  <th className="px-2.5 py-2 text-right">Total GST</th>
                  <th className="px-2.5 py-2 text-left">ITC Eligibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EAE0]">
                {filteredPurchases.map((r, idx) => (
                  <tr key={idx} className="hover:bg-[#FFFDF9]">
                    <td className="px-2.5 py-2 font-medium">{r.supplierName}</td>
                    <td className="px-2.5 py-2 font-mono">{r.supplierGstin}</td>
                    <td className="px-2.5 py-2 font-mono">{r.supplierInvoiceNumber}</td>
                    <td className="px-2.5 py-2 text-[#5A4B46]">{r.invoiceDate}</td>
                    <td className="px-2.5 py-2 font-mono">{r.hsnSacCode}</td>
                    <td className="px-2.5 py-2 text-right font-mono">{formatINR(r.taxableValue)}</td>
                    <td className="px-2.5 py-2 text-right">{r.gstRate}%</td>
                    <td className="px-2.5 py-2 text-right font-mono">{formatINR(r.cgst)}</td>
                    <td className="px-2.5 py-2 text-right font-mono">{formatINR(r.sgst)}</td>
                    <td className="px-2.5 py-2 text-right font-mono">{formatINR(r.igst)}</td>
                    <td className="px-2.5 py-2 text-right font-mono font-bold">{formatINR(r.totalGst)}</td>
                    <td className="px-2.5 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          r.itcEligibility === 'Eligible (Verified GRN)'
                            ? 'bg-[#E6F6EE] text-[#15803D]'
                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                        }`}
                      >
                        {r.itcEligibility}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'gstr1' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] p-4 space-y-2">
              <h3 className="font-bold text-[#681D1C]">GSTR-1 Outward Supplies</h3>
              <div className="flex justify-between">
                <span>B2B Supplies ({snapshot.gstr1Summary.outwardB2bCount} invoices)</span>
                <strong>{formatINR(snapshot.gstr1Summary.outwardB2bTaxable)}</strong>
              </div>
              <div className="flex justify-between">
                <span>B2C Small/Large ({snapshot.gstr1Summary.outwardB2cCount} invoices)</span>
                <strong>{formatINR(snapshot.gstr1Summary.outwardB2cTaxable)}</strong>
              </div>
              <div className="flex justify-between text-[#B91C1C]">
                <span>Credit / Debit Notes ({snapshot.gstr1Summary.creditNotesCount} refunds)</span>
                <strong>-{formatINR(snapshot.gstr1Summary.creditNotesTotal)}</strong>
              </div>
            </div>
            <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] p-4 space-y-2">
              <h3 className="font-bold text-[#681D1C]">HSN / SAC Summary (Table 12)</h3>
              <p><strong>SAC Code:</strong> {snapshot.gstr1Summary.hsnSacCode}</p>
              <p className="text-[#5A4B46]">{snapshot.gstr1Summary.hsnDescription}</p>
              <div className="flex justify-between pt-2 border-t border-[#EFE7DE]">
                <span>Total Outward Taxable Value</span>
                <strong>{formatINR(kpis.totalTaxableSales)}</strong>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'gstr3b' && (
          <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] p-4 space-y-2 text-xs max-w-2xl">
            <h3 className="font-bold text-[#681D1C]">GSTR-3B Liability &amp; ITC Summary</h3>
            <div className="flex justify-between">
              <span>3.1(a) Outward Taxable Supplies</span>
              <strong>{formatINR(snapshot.gstr3bSummary.outwardTaxableSupplies)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Total Output Tax Payable (CGST + SGST + IGST)</span>
              <strong>{formatINR(snapshot.gstr3bSummary.outputTaxPayable)}</strong>
            </div>
            <div className="flex justify-between text-[#15803D]">
              <span>4(A) Eligible Input Tax Credit (Verified GRNs only)</span>
              <strong>-{formatINR(snapshot.gstr3bSummary.eligibleItc)}</strong>
            </div>
            <div className="flex justify-between border-t border-[#EFE7DE] pt-2 text-sm font-extrabold text-[#681D1C]">
              <span>6.1 Estimated Net GST Payable in Cash</span>
              <span>{formatINR(snapshot.gstr3bSummary.netTaxPayable)}</span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

// ============================================================================
// PHASE 8: PROFIT & LOSS STATEMENT PAGE
// ============================================================================

interface ProfitAndLossReportPageProps {
  selectedOutlet: OutletId;
  authRole: AuthRole;
  assignedOutletId: SpecificOutletId;
  onActionToast: (msg: string) => void;
}

export const ProfitAndLossReportPage: React.FC<ProfitAndLossReportPageProps> = ({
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

  const [snapshot, setSnapshot] = useState<ProfitAndLossSnapshot | null>(null);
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
        const res = await fetchProfitAndLossSnapshot({
          selectedOutlets: selectedOutletsForQuery,
          dateRange,
          customStartDate,
          customEndDate,
        });
        setSnapshot(res);
        if (isManual) onActionToast('Profit & Loss statement refreshed.');
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to compute Profit & Loss.'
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

  const buildExportPayload = () => {
    if (!snapshot) return null;
    const { kpis } = snapshot;
    return {
      fileSlug: `jevan-profit-loss-${snapshot.dateWindow.startDateKey}`,
      reportTitle: 'Profit & Loss Statement',
      outletLabel: snapshot.outletScopeLabel,
      dateRangeLabel: snapshot.dateWindow.label,
      disclaimer: snapshot.cogsBasisNote,
      summaryItems: [
        { label: 'Gross Sales (Excl. Tax)', value: formatINR(kpis.grossSales) },
        { label: 'Net Revenue', value: formatINR(kpis.netRevenue) },
        { label: 'COGS', value: formatINR(kpis.cogs) },
        { label: 'Gross Profit', value: formatINR(kpis.grossProfit) },
        { label: 'Operating Expenses', value: formatINR(kpis.operatingExpenses) },
        { label: 'Other Income', value: formatINR(kpis.otherIncome) },
        { label: 'Net Profit', value: formatINR(kpis.netProfit) },
        { label: 'Profit Margin', value: `${kpis.profitMarginPct}%` },
      ],
      headers: ['Section', 'Line Item', 'Amount (INR)'],
      rows: snapshot.statementLines.map((l) => [
        l.section,
        l.label,
        l.amount.toFixed(2),
      ]),
    };
  };

  if (loading && !snapshot) return <OutletDashboardSkeleton />;
  if (error && !snapshot) {
    return <OutletDashboardErrorState message={error} onRetry={() => void loadReport(false)} />;
  }
  if (!snapshot) return null;

  const { kpis, ratios } = snapshot;

  return (
    <div className="space-y-4">
      <ReportCommonHeader
        title="Profit & Loss Statement"
        subtitle={`${snapshot.outletScopeLabel} · ${snapshot.dateWindow.label} · Revenue excludes GST collected; COGS uses inventory consumption / recipes`}
        icon={<TrendingUp className="h-5 w-5 text-[#681D1C]" />}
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
            onActionToast('Exported Profit & Loss (Excel CSV).');
          }
        }}
        onExportPdf={() => {
          const p = buildExportPayload();
          if (p) {
            const ok = exportReportToPdf(p);
            onActionToast(ok ? 'Prepared Profit & Loss PDF.' : 'Allow popups for PDF.');
          }
        }}
        onPrint={() => {
          window.print();
          onActionToast('Opened Print dialog for Profit & Loss.');
        }}
      />

      {/* COGS Completeness Banner */}
      <div className="rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] px-4 py-2.5 text-xs text-[#5A4B46] flex items-center gap-2">
        <Info className="h-4 w-4 text-[#681D1C] shrink-0" />
        <span>
          <strong>COGS &amp; Estimate Basis:</strong> {snapshot.cogsBasisNote}
        </span>
      </div>

      {/* 8 KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {[
          { label: 'Gross Sales', val: formatINR(kpis.grossSales), tone: 'text-[#1F1210]' },
          { label: 'Net Revenue', val: formatINR(kpis.netRevenue), tone: 'text-[#681D1C]' },
          {
            label: 'COGS (Consumed)',
            val: snapshot.cogsReliable ? formatINR(kpis.cogs) : 'Incomplete',
            tone: 'text-[#B45309]',
          },
          { label: 'Gross Profit', val: formatINR(kpis.grossProfit), tone: 'text-[#15803D]' },
          { label: 'Operating Expenses', val: formatINR(kpis.operatingExpenses), tone: 'text-[#B91C1C]' },
          { label: 'Other Income', val: formatINR(kpis.otherIncome), tone: 'text-[#5A4B46]' },
          {
            label: 'Net Profit',
            val: formatINR(kpis.netProfit),
            tone: kpis.netProfit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]',
          },
          {
            label: 'Profit Margin',
            val: `${kpis.profitMarginPct}%`,
            tone: kpis.profitMarginPct >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]',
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

      {/* STRUCTURED STATEMENT + RATIOS / CHART */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <section className="xl:col-span-6 jevan-card p-4 sm:p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-[#1F1210]">
            Structured Financial Statement
          </h2>
          <table className="w-full text-xs">
            <tbody className="divide-y divide-[#F3EAE0]">
              {snapshot.statementLines.map((line, idx) => (
                <tr
                  key={idx}
                  className={
                    line.isSubtotal ? 'bg-[#F8F3EB] font-bold text-[#1F1210]' : ''
                  }
                >
                  <td className="px-3 py-2 text-[#5A4B46]">{line.section}</td>
                  <td className="px-3 py-2">{line.label}</td>
                  <td
                    className={`px-3 py-2 text-right font-mono ${
                      line.amount < 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
                    }`}
                  >
                    {line.amount < 0
                      ? `-${formatINR(Math.abs(line.amount))}`
                      : formatINR(line.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="xl:col-span-6 jevan-card p-4 sm:p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-[#1F1210]">
            Revenue vs Expenses &amp; Margin Ratios
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] p-2.5">
              <span className="text-[#5A4B46]">Food Cost %</span>
              <p className="font-bold text-[#B45309]">{ratios.foodCostPct}%</p>
            </div>
            <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] p-2.5">
              <span className="text-[#5A4B46]">OpEx %</span>
              <p className="font-bold text-[#B91C1C]">{ratios.operatingExpensePct}%</p>
            </div>
            <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] p-2.5">
              <span className="text-[#5A4B46]">Gross Margin</span>
              <p className="font-bold text-[#15803D]">{ratios.grossProfitMarginPct}%</p>
            </div>
            <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] p-2.5">
              <span className="text-[#5A4B46]">Net Margin</span>
              <p className="font-bold text-[#681D1C]">{ratios.netProfitMarginPct}%</p>
            </div>
          </div>

          {snapshot.dailyTrend.length === 0 ? (
            <SectionEmptyState
              title="No trend data"
              description="No recognized sales or expenses in selected range."
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={snapshot.dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE7DE" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="revenue" name="Net Revenue" fill="#15803D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="COGS + OpEx" fill="#B91C1C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* OUTLET-WISE PROFITABILITY */}
      <section className="jevan-card p-4 sm:p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-[#1F1210]">
          Outlet-wise Profitability Comparison
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E6D8CA] bg-[#F8F3EB] text-[#5A4B46]">
                <th className="px-3 py-2 text-left">Outlet</th>
                <th className="px-3 py-2 text-right">Net Revenue</th>
                <th className="px-3 py-2 text-right">COGS</th>
                <th className="px-3 py-2 text-right">Operating Expenses</th>
                <th className="px-3 py-2 text-right">Net Profit</th>
                <th className="px-3 py-2 text-right">Net Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EAE0]">
              {snapshot.outletComparison.map((o) => (
                <tr key={o.outletId}>
                  <td className="px-3 py-2 font-semibold">{o.outletName}</td>
                  <td className="px-3 py-2 text-right font-mono">{formatINR(o.netRevenue)}</td>
                  <td className="px-3 py-2 text-right font-mono text-[#B45309]">{formatINR(o.cogs)}</td>
                  <td className="px-3 py-2 text-right font-mono text-[#B91C1C]">{formatINR(o.operatingExpenses)}</td>
                  <td
                    className={`px-3 py-2 text-right font-mono font-bold ${
                      o.netProfit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {formatINR(o.netProfit)}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">{o.marginPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
