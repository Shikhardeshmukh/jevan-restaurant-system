import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  History,
  Lock,
  Printer,
  RefreshCw,
  RotateCcw,
  Store,
} from 'lucide-react';
import { DateRangeKey, OUTLETS, OutletId } from '../../data/dashboardData';
import {
  AUTH_ROLE_META,
  AuthRole,
  DuePaymentRecord,
  PartPaymentRecord,
  SpecificOutletId,
} from '../../data/outletOperationsData';
import {
  DayClosingSnapshot,
  fetchDayClosingSnapshot,
} from '../../services/reportsGstService';
import { formatINR } from '../../utils/format';
import { exportReportToCsv, exportReportToPdf } from '../../utils/reportExport';
import {
  OutletDashboardErrorState,
  OutletDashboardSkeleton,
} from '../outlet-dashboard/OutletDashboardStates';
import { resolveAuthorizedOutlets } from './ReportCommonHeader';

interface ClosingAuditEntry {
  id: string;
  action: 'Finalized' | 'Reopened';
  actor: string;
  role: string;
  timestamp: string;
  reasonOrNote: string;
}

interface ImmutableDayClosingRecord {
  key: string; // `${outletId}::${closingDateKey}`
  outletId: SpecificOutletId;
  outletName: string;
  closingDateKey: string;
  status: 'Finalized' | 'Reopened';
  closedBy: string;
  managerApproval: string;
  closingNotes: string;
  actualClosingCash: number;
  bankDeposits: number;
  differenceReason: string;
  closedAt: string;
  frozenSnapshot: DayClosingSnapshot;
  auditHistory: ClosingAuditEntry[];
}

const CLOSING_STORAGE_KEY = 'jevan.day_closing.records.v1';

function loadStoredClosings(): Record<string, ImmutableDayClosingRecord> {
  try {
    const raw = window.localStorage.getItem(CLOSING_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ImmutableDayClosingRecord>) : {};
  } catch {
    return {};
  }
}

interface DayClosingReportPageProps {
  selectedOutlet: OutletId;
  authRole: AuthRole;
  assignedOutletId: SpecificOutletId;
  duePayments: DuePaymentRecord[];
  partPayments: PartPaymentRecord[];
  onActionToast: (msg: string) => void;
}

export const DayClosingReportPage: React.FC<DayClosingReportPageProps> = ({
  selectedOutlet,
  authRole,
  assignedOutletId,
  duePayments,
  partPayments,
  onActionToast,
}) => {
  const authorizedOutlets = useMemo(
    () => resolveAuthorizedOutlets(OUTLETS, authRole, assignedOutletId),
    [authRole, assignedOutletId]
  );

  const initialOutletId = useMemo<SpecificOutletId>(() => {
    if (authRole !== 'owner') return assignedOutletId;
    if (
      selectedOutlet !== 'all' &&
      selectedOutlet !== 'jevan-store' &&
      authorizedOutlets.some((o) => o.id === selectedOutlet)
    ) {
      return selectedOutlet as SpecificOutletId;
    }
    return (authorizedOutlets[0]?.id as SpecificOutletId) ?? 'indore';
  }, [authRole, assignedOutletId, selectedOutlet, authorizedOutlets]);

  const [activeOutletId, setActiveOutletId] =
    useState<SpecificOutletId>(initialOutletId);
  useEffect(() => {
    setActiveOutletId(initialOutletId);
  }, [initialOutletId]);

  const [datePreset, setDatePreset] = useState<'today' | 'yesterday' | 'custom'>('custom');
  const [closingDateKey, setClosingDateKey] = useState('2026-12-11');

  const handlePresetChange = (preset: DateRangeKey) => {
    if (preset === 'today') {
      setDatePreset('today');
      setClosingDateKey('2026-12-14');
    } else if (preset === 'yesterday') {
      setDatePreset('yesterday');
      setClosingDateKey('2026-12-13');
    } else {
      setDatePreset('custom');
    }
  };

  const activeOutlet = useMemo(
    () =>
      authorizedOutlets.find((o) => o.id === activeOutletId) ??
      authorizedOutlets[0],
    [authorizedOutlets, activeOutletId]
  );

  // Cash Closing Editable Controls
  const [bankDepositsInput, setBankDepositsInput] = useState('0');
  const [actualCashInput, setActualCashInput] = useState('');
  const [differenceReason, setDifferenceReason] = useState('');
  const [closingNotes, setClosingNotes] = useState('');
  const [managerApprovalName, setManagerApprovalName] = useState(
    AUTH_ROLE_META[authRole].userName
  );

  // Immutable persisted closings + reopen flow
  const [closingRecords, setClosingRecords] = useState<
    Record<string, ImmutableDayClosingRecord>
  >(() => loadStoredClosings());
  const [reopenModalOpen, setReopenModalOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  const [liveSnapshot, setLiveSnapshot] = useState<DayClosingSnapshot | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closingKey = `${activeOutletId}::${closingDateKey}`;
  const persistedRecord = closingRecords[closingKey];
  const isFinalized = persistedRecord?.status === 'Finalized';

  const loadSnapshot = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await fetchDayClosingSnapshot({
          outlet: activeOutlet,
          closingDateKey,
          duePayments,
          partPayments,
        });
        setLiveSnapshot(res);
        setActualCashInput(String(res.cashClosing.expectedClosingCash));
        if (isManual) onActionToast('Day Closing data refreshed.');
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load Day Closing Report.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeOutlet, closingDateKey, duePayments, partPayments, onActionToast]
  );

  useEffect(() => {
    void loadSnapshot(false);
  }, [loadSnapshot]);

  // Display frozen immutable snapshot if finalized, otherwise live snapshot
  const displaySnapshot = isFinalized
    ? persistedRecord.frozenSnapshot
    : liveSnapshot;

  const bankDepositsNum = isFinalized
    ? persistedRecord.bankDeposits
    : Math.max(0, Number(bankDepositsInput) || 0);
  const adjustedExpectedCash = displaySnapshot
    ? Number(
        (
          displaySnapshot.cashClosing.expectedClosingCash - bankDepositsNum
        ).toFixed(2)
      )
    : 0;
  const actualCashNum = isFinalized
    ? persistedRecord.actualClosingCash
    : Math.max(0, Number(actualCashInput) || 0);
  const cashDifference = Number((actualCashNum - adjustedExpectedCash).toFixed(2));

  const persistMap = (next: Record<string, ImmutableDayClosingRecord>) => {
    setClosingRecords(next);
    try {
      window.localStorage.setItem(CLOSING_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage failures
    }
  };

  const handleFinalizeDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveSnapshot) return;
    if (Math.abs(cashDifference) > 0.01 && !differenceReason.trim()) {
      onActionToast('Please enter a reason for the Cash Difference before finalizing.');
      return;
    }

    const nowTs = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
    });
    const actor = AUTH_ROLE_META[authRole].userName;
    const prevAudit = persistedRecord?.auditHistory ?? [];

    const frozenCopy: DayClosingSnapshot = JSON.parse(
      JSON.stringify(liveSnapshot)
    ) as DayClosingSnapshot;

    const record: ImmutableDayClosingRecord = {
      key: closingKey,
      outletId: activeOutletId,
      outletName: activeOutlet.name,
      closingDateKey,
      status: 'Finalized',
      closedBy: actor,
      managerApproval: managerApprovalName.trim() || actor,
      closingNotes: closingNotes.trim() || 'End-of-day register verified',
      actualClosingCash: actualCashNum,
      bankDeposits: bankDepositsNum,
      differenceReason: differenceReason.trim(),
      closedAt: `${nowTs} IST`,
      frozenSnapshot: frozenCopy,
      auditHistory: [
        {
          id: `aud-${Date.now()}`,
          action: 'Finalized',
          actor,
          role: AUTH_ROLE_META[authRole].label,
          timestamp: `${nowTs} IST`,
          reasonOrNote: closingNotes.trim() || 'Day closing finalized & locked',
        },
        ...prevAudit,
      ],
    };

    persistMap({ ...closingRecords, [closingKey]: record });
    onActionToast(
      `Finalized & locked Day Closing for ${activeOutlet.name} (${closingDateKey}).`
    );
  };

  const canReopen = authRole === 'owner' || authRole === 'outlet-manager';

  const handleConfirmReopen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!persistedRecord || !reopenReason.trim() || !canReopen) return;
    const nowTs = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
    });
    const actor = AUTH_ROLE_META[authRole].userName;

    const updated: ImmutableDayClosingRecord = {
      ...persistedRecord,
      status: 'Reopened',
      auditHistory: [
        {
          id: `aud-${Date.now()}`,
          action: 'Reopened',
          actor,
          role: AUTH_ROLE_META[authRole].label,
          timestamp: `${nowTs} IST`,
          reasonOrNote: reopenReason.trim(),
        },
        ...persistedRecord.auditHistory,
      ],
    };
    persistMap({ ...closingRecords, [closingKey]: updated });
    setReopenModalOpen(false);
    setReopenReason('');
    onActionToast(`Day Closing reopened by ${actor}. Reason logged in audit history.`);
  };

  const buildExportPayload = () => {
    if (!displaySnapshot) return null;
    const { kpis } = displaySnapshot;
    return {
      fileSlug: `jevan-day-closing-${activeOutletId}-${closingDateKey}`,
      reportTitle: `Day Closing Report (${isFinalized ? 'FINALIZED SNAPSHOT' : 'OPEN SHIFT'})`,
      outletLabel: `${activeOutlet.name} (${activeOutlet.outletCode})`,
      dateRangeLabel: closingDateKey,
      summaryItems: [
        { label: 'Total Orders', value: kpis.totalOrders },
        { label: 'Completed / Cancelled', value: `${kpis.completedOrders} / ${kpis.cancelledOrders}` },
        { label: 'Gross Sales', value: formatINR(kpis.grossSales) },
        { label: 'Net Sales', value: formatINR(kpis.netSales) },
        { label: 'Discounts / Refunds', value: `${formatINR(kpis.totalDiscounts)} / ${formatINR(kpis.totalRefunds)}` },
        { label: 'Total Payment Collection', value: formatINR(kpis.totalPaymentCollection) },
        { label: 'Expected Closing Cash', value: formatINR(adjustedExpectedCash) },
        { label: 'Actual Cash / Diff', value: `${formatINR(actualCashNum)} (${formatINR(cashDifference)})` },
      ],
      headers: ['Tender / Channel', 'Transactions', 'Gross / Collected', 'Refunds', 'Net'],
      rows: [
        ...displaySnapshot.salesByChannel.map((c) => [
          `Channel: ${c.channel}`,
          c.orders,
          c.revenue.toFixed(2),
          '0.00',
          c.revenue.toFixed(2),
        ]),
        ...displaySnapshot.paymentSummary.map((p) => [
          `Payment: ${p.method}`,
          p.transactions,
          p.collectedAmount.toFixed(2),
          p.refundAmount.toFixed(2),
          p.netCollectedAmount.toFixed(2),
        ]),
      ],
    };
  };

  if (loading && !displaySnapshot) return <OutletDashboardSkeleton />;
  if (error && !displaySnapshot) {
    return (
      <OutletDashboardErrorState
        message={error}
        onRetry={() => void loadSnapshot(false)}
      />
    );
  }
  if (!displaySnapshot) return null;

  const { kpis, cashClosing, pendingActivities } = displaySnapshot;

  return (
    <div className="space-y-4">
      {/* HEADER */}
      <section className="jevan-card p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
                <FileCheck2 className="h-5 w-5 text-[#681D1C]" />
                Day Closing Report
              </h1>
              {isFinalized ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] px-2.5 py-0.5 text-xs font-bold text-[#15803D]">
                  <Lock className="h-3 w-3" />
                  Finalized Snapshot ({persistedRecord.closedAt})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-0.5 text-xs font-bold text-[#B45309]">
                  Open / Unclosed Business Day
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#5A4B46]">
              {activeOutlet.name} · Business Date: <strong>{closingDateKey}</strong>
              {isFinalized && (
                <> · Finalized snapshots remain immutable across later edits</>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadSnapshot(true)}
              disabled={refreshing}
              className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <div className="inline-flex items-center rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] p-0.5">
              <button
                type="button"
                onClick={() => {
                  const p = buildExportPayload();
                  if (p) {
                    exportReportToCsv(p);
                    onActionToast('Exported Day Closing Report (Excel CSV).');
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#15803D] hover:bg-[#F0FDF4] cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = buildExportPayload();
                  if (p) {
                    const ok = exportReportToPdf(p);
                    onActionToast(ok ? 'Prepared Day Closing PDF.' : 'Allow popups for PDF.');
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#681D1C] hover:bg-[#F6F0E8] cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" /> PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                  onActionToast('Opened Print dialog for Day Closing Report.');
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#5A4B46] hover:bg-[#F6F0E8] cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2.5 pt-2.5 border-t border-[#EFE7DE]">
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
            <span className="inline-flex items-center gap-1">
              <Store className="h-3 w-3 text-[#681D1C]" /> Outlet
            </span>
            <select
              value={activeOutletId}
              disabled={authRole !== 'owner'}
              onChange={(e) => setActiveOutletId(e.target.value as SpecificOutletId)}
              className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210] disabled:opacity-75"
            >
              {authorizedOutlets.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.outletCode})
                </option>
              ))}
            </select>
          </label>

          <div className="inline-flex rounded-xl bg-[#F6F0E8] p-0.5 border border-[#E6D8CA]">
            {(
              [
                { id: 'today', label: 'Today (14 Dec)' },
                { id: 'yesterday', label: 'Yesterday (13 Dec)' },
                { id: 'custom', label: 'Pick Date' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handlePresetChange(opt.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  datePreset === opt.id ? 'bg-[#681D1C] text-white' : 'text-[#5A4B46]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3 text-[#681D1C]" /> Business Date
            </span>
            <input
              type="date"
              value={closingDateKey}
              onChange={(e) => {
                setDatePreset('custom');
                setClosingDateKey(e.target.value);
              }}
              className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
            />
          </label>
        </div>
      </section>

      {/* A. 8 CLOSING OVERVIEW KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {[
          { label: 'Total Orders', val: `${kpis.totalOrders}`, tone: 'text-[#1F1210]' },
          { label: 'Completed Orders', val: `${kpis.completedOrders}`, tone: 'text-[#15803D]' },
          { label: 'Cancelled Orders', val: `${kpis.cancelledOrders}`, tone: 'text-[#B91C1C]' },
          { label: 'Gross Sales', val: formatINR(kpis.grossSales), tone: 'text-[#1F1210]' },
          { label: 'Net Sales', val: formatINR(kpis.netSales), tone: 'text-[#681D1C]' },
          { label: 'Total Discounts', val: formatINR(kpis.totalDiscounts), tone: 'text-[#B45309]' },
          { label: 'Total Refunds', val: formatINR(kpis.totalRefunds), tone: 'text-[#B91C1C]' },
          { label: 'Payment Collection', val: formatINR(kpis.totalPaymentCollection), tone: 'text-[#15803D]' },
        ].map((c) => (
          <div key={c.label} className="jevan-card p-3.5">
            <p className="text-[11px] font-semibold text-[#5A4B46]">{c.label}</p>
            <p className={`mt-1 font-display text-lg font-extrabold ${c.tone} tabular-nums`}>
              {c.val}
            </p>
          </div>
        ))}
      </div>

      {/* B. SALES SUMMARY & C. PAYMENT SUMMARY */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="jevan-card p-4 space-y-3">
          <h2 className="font-display text-sm font-bold">Sales Summary by Channel</h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                <th className="py-1.5 text-left">Channel</th>
                <th className="py-1.5 text-right">Orders</th>
                <th className="py-1.5 text-right">Sales</th>
                <th className="py-1.5 text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EAE0]">
              {displaySnapshot.salesByChannel.map((c) => (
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

        <section className="jevan-card p-4 space-y-3">
          <h2 className="font-display text-sm font-bold">Payment Summary (Split-Safe)</h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#EFE7DE] text-[#5A4B46]">
                <th className="py-1.5 text-left">Payment Mode</th>
                <th className="py-1.5 text-right">Txns</th>
                <th className="py-1.5 text-right">Collected</th>
                <th className="py-1.5 text-right">Refunds</th>
                <th className="py-1.5 text-right">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EAE0]">
              {displaySnapshot.paymentSummary.map((p) => (
                <tr key={p.method}>
                  <td className="py-2 font-medium">{p.method}</td>
                  <td className="py-2 text-right">{p.transactions}</td>
                  <td className="py-2 text-right">{formatINR(p.collectedAmount)}</td>
                  <td className="py-2 text-right text-[#B91C1C]">{formatINR(p.refundAmount)}</td>
                  <td className="py-2 text-right font-bold text-[#15803D]">
                    {formatINR(p.netCollectedAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {/* D. CASH CLOSING + F. PENDING ACTIVITIES */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <section className="xl:col-span-7 jevan-card p-4 sm:p-5 space-y-3">
          <h2 className="font-display text-base font-bold">Cash Closing Drawer Reconciliation</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] p-3">
              <span className="text-[#5A4B46]">Opening Cash</span>
              <p className="font-bold text-[#1F1210] mt-0.5">{formatINR(cashClosing.openingCash)}</p>
            </div>
            <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] p-3">
              <span className="text-[#5A4B46]">Cash Sales</span>
              <p className="font-bold text-[#15803D] mt-0.5">+{formatINR(cashClosing.cashSalesCollected)}</p>
            </div>
            <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] p-3">
              <span className="text-[#5A4B46]">Cash In (Dues/Parts)</span>
              <p className="font-bold text-[#15803D] mt-0.5">+{formatINR(cashClosing.cashIn)}</p>
            </div>
            <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] p-3">
              <span className="text-[#5A4B46]">Cash Out (Expenses)</span>
              <p className="font-bold text-[#B91C1C] mt-0.5">-{formatINR(cashClosing.cashOut)}</p>
            </div>
            <div className="rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] p-3">
              <span className="text-[#5A4B46]">Cash Refunds</span>
              <p className="font-bold text-[#B91C1C] mt-0.5">-{formatINR(cashClosing.cashRefunds)}</p>
            </div>
            <div className="rounded-xl border border-[#681D1C]/20 bg-[#F8F3EB] p-3">
              <span className="text-[#5A4B46]">Expected Closing Cash</span>
              <p className="font-bold text-[#681D1C] mt-0.5">{formatINR(adjustedExpectedCash)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-[#5A4B46]">Bank Deposits (₹)</span>
              <input
                type="number"
                min={0}
                disabled={isFinalized}
                value={isFinalized ? persistedRecord.bankDeposits : bankDepositsInput}
                onChange={(e) => setBankDepositsInput(e.target.value)}
                className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3 py-2 font-mono font-semibold disabled:opacity-70"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#5A4B46]">Actual Counted Cash (₹) *</span>
              <input
                type="number"
                min={0}
                step="0.01"
                disabled={isFinalized}
                value={isFinalized ? persistedRecord.actualClosingCash : actualCashInput}
                onChange={(e) => setActualCashInput(e.target.value)}
                className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3 py-2 font-mono font-bold text-[#1F1210] disabled:opacity-70"
              />
            </label>
            <div className="space-y-1">
              <span className="font-semibold text-[#5A4B46]">Cash Difference</span>
              <div
                className={`rounded-xl border px-3 py-2 font-mono font-bold ${
                  Math.abs(cashDifference) < 0.01
                    ? 'border-[#BBF7D0] bg-[#E6F6EE] text-[#15803D]'
                    : 'border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C]'
                }`}
              >
                {cashDifference >= 0 ? `+${formatINR(cashDifference)}` : formatINR(cashDifference)}
              </div>
            </div>
          </div>

          {(Math.abs(cashDifference) > 0.01 || (isFinalized && persistedRecord.differenceReason)) && (
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-[#B91C1C]">
                Reason for Cash Difference *
              </span>
              <input
                type="text"
                disabled={isFinalized}
                value={isFinalized ? persistedRecord.differenceReason : differenceReason}
                onChange={(e) => setDifferenceReason(e.target.value)}
                placeholder="Explain drawer overage / shortage..."
                className="w-full rounded-xl border border-[#FECACA] bg-white px-3 py-2 text-xs"
              />
            </label>
          )}
        </section>

        {/* F. PENDING ACTIVITIES */}
        <section className="xl:col-span-5 jevan-card p-4 sm:p-5 space-y-3">
          <h2 className="font-display text-base font-bold flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-[#B45309]" />
            Pending Activities Check
          </h2>
          <div className="space-y-2 text-xs">
            {[
              { label: 'Pending / Active POS Orders', val: `${pendingActivities.pendingOrdersCount}` },
              {
                label: 'Unsettled Due Bills',
                val: `${pendingActivities.pendingDueBillsCount} (${formatINR(pendingActivities.pendingDueAmount)})`,
              },
              { label: 'Open Part-Payment Balances', val: `${pendingActivities.pendingPartBillsCount}` },
              { label: 'Pending Daily Closing Days (Tracker)', val: `${pendingActivities.pendingTrackerDaysCount}` },
              { label: 'Pending Expense Approvals', val: `${pendingActivities.pendingExpensesCount}` },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-xl border border-[#EFE7DE] bg-[#FFFDF9] px-3 py-2"
              >
                <span className="text-[#5A4B46]">{item.label}</span>
                <strong className="text-[#1F1210]">{item.val}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* E. STAFF AND SHIFT SUMMARY */}
      <section className="jevan-card p-4 sm:p-5 space-y-3">
        <h2 className="font-display text-base font-bold">Staff &amp; Shift Summary</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E6D8CA] bg-[#F8F3EB] text-[#5A4B46]">
                <th className="px-3 py-2 text-left">Employee Name</th>
                <th className="px-3 py-2 text-left">Role</th>
                <th className="px-3 py-2 text-left">Shift</th>
                <th className="px-3 py-2 text-left">Check-In / Out</th>
                <th className="px-3 py-2 text-right">Orders Handled</th>
                <th className="px-3 py-2 text-right">Sales Handled</th>
                <th className="px-3 py-2 text-right">Cash Collected</th>
                <th className="px-3 py-2 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EAE0]">
              {displaySnapshot.staffSummary.map((st) => (
                <tr key={st.employeeName}>
                  <td className="px-3 py-2 font-semibold">{st.employeeName}</td>
                  <td className="px-3 py-2">{st.role}</td>
                  <td className="px-3 py-2 text-[#5A4B46]">{st.shift}</td>
                  <td className="px-3 py-2 font-mono">{st.checkIn} / {st.checkOut}</td>
                  <td className="px-3 py-2 text-right">{st.ordersHandled}</td>
                  <td className="px-3 py-2 text-right font-mono">{formatINR(st.salesHandled)}</td>
                  <td className="px-3 py-2 text-right font-mono text-[#15803D]">{formatINR(st.cashCollected)}</td>
                  <td className="px-3 py-2">{st.closingStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* G. CLOSING CONFIRMATION & AUDIT HISTORY */}
      <section className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold">
            Closing Confirmation &amp; Immutable Audit History
          </h2>
          {isFinalized && canReopen && (
            <button
              type="button"
              onClick={() => setReopenModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#B45309]/40 bg-[#FFFBEB] px-3 py-1.5 text-xs font-semibold text-[#B45309] hover:bg-[#FEF3C7] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reopen Closed Day
            </button>
          )}
        </div>

        {isFinalized ? (
          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div><span className="text-[#5A4B46]">Closed By:</span><p className="font-bold">{persistedRecord.closedBy}</p></div>
            <div><span className="text-[#5A4B46]">Manager Approval:</span><p className="font-bold">{persistedRecord.managerApproval}</p></div>
            <div><span className="text-[#5A4B46]">Closing Timestamp:</span><p className="font-bold">{persistedRecord.closedAt}</p></div>
            <div><span className="text-[#5A4B46]">Notes:</span><p className="font-bold">{persistedRecord.closingNotes}</p></div>
          </div>
        ) : (
          <form onSubmit={handleFinalizeDay} className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs items-end">
            <label className="space-y-1">
              <span className="font-semibold text-[#5A4B46]">Manager Approval</span>
              <input
                type="text"
                value={managerApprovalName}
                onChange={(e) => setManagerApprovalName(e.target.value)}
                className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#5A4B46]">Closing Notes</span>
              <input
                type="text"
                value={closingNotes}
                onChange={(e) => setClosingNotes(e.target.value)}
                placeholder="Shift handover & drawer verification notes..."
                className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3 py-2"
              />
            </label>
            <button
              type="submit"
              className="jevan-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              Finalize &amp; Lock Day Closing
            </button>
          </form>
        )}

        {persistedRecord && persistedRecord.auditHistory.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-[#EFE7DE] text-xs">
            <p className="font-bold text-[#1F1210] flex items-center gap-1.5">
              <History className="h-3.5 w-3.5 text-[#681D1C]" />
              Closing Audit History ({persistedRecord.auditHistory.length})
            </p>
            <div className="space-y-1">
              {persistedRecord.auditHistory.map((aud) => (
                <div
                  key={aud.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EFE7DE] bg-[#FFFDF9] px-3 py-1.5"
                >
                  <span>
                    <strong className={aud.action === 'Finalized' ? 'text-[#15803D]' : 'text-[#B45309]'}>
                      {aud.action}
                    </strong>{' '}
                    by <strong>{aud.actor}</strong> ({aud.role}) — {aud.reasonOrNote}
                  </span>
                  <span className="font-mono text-[11px] text-[#5A4B46]">{aud.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {reopenModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setReopenModalOpen(false)}
        >
          <form
            onSubmit={handleConfirmReopen}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] p-5 space-y-3 text-xs shadow-2xl"
          >
            <h3 className="font-display text-base font-bold text-[#1F1210]">
              Reopen Finalized Day Closing ({closingDateKey})
            </h3>
            <p className="text-[#5A4B46]">
              Only authorized roles ({AUTH_ROLE_META[authRole].label}) can reopen a locked day closing. Provide an audit reason:
            </p>
            <textarea
              required
              rows={3}
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="Enter mandatory reason for reopening..."
              className="w-full rounded-xl border border-[#E6D8CA] bg-white p-3"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReopenModalOpen(false)}
                className="rounded-xl border border-[#E6D8CA] px-3.5 py-1.5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-1.5 font-semibold cursor-pointer"
              >
                Confirm Reopen
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
