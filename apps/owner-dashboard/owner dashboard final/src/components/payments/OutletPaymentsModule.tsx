import React, { useMemo, useState } from 'react';
import {
  Banknote,
  ChefHat,
  CreditCard,
  Eye,
  FileCheck2,
  Layers,
  Receipt,
  Search,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { INITIAL_ONLINE_ORDERS, OUTLETS } from '../../data/dashboardData';
import {
  DuePaymentRecord,
  INITIAL_KOT_TICKETS,
  INITIAL_NEW_KOT_TICKETS,
  INITIAL_OUTLET_MENU_ITEMS,
  INITIAL_OUTLET_ORDERS,
  KotTicket,
  PartPaymentDishLine,
  PartPaymentKotRef,
  PartPaymentRecord,
  SettlementTenderMode,
  SpecificOutletId,
} from '../../data/outletOperationsData';
import { formatINR } from '../../utils/format';

function formatAmount2(amount: number): string {
  return Number(amount || 0).toFixed(2);
}

function parseDishesFromSummary(
  outletId: SpecificOutletId,
  summary: string,
  targetSubtotal: number
): PartPaymentDishLine[] {
  const outletMenu = INITIAL_OUTLET_MENU_ITEMS.filter(
    (m) => m.outletId === outletId
  );
  const raw = summary
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((part) => {
      const m = part.match(/^(\d+)\s*x?\s+(.+)$/i);
      const qty = m ? Number(m[1]) || 1 : 1;
      const name = m ? m[2].trim() : part;
      const found = outletMenu.find(
        (mi) =>
          mi.name.toLowerCase() === name.toLowerCase() ||
          mi.name.toLowerCase().includes(name.toLowerCase()) ||
          name.toLowerCase().includes(mi.name.toLowerCase())
      );
      return { name: found?.name ?? name, qty, unitRate: found?.price ?? 0 };
    });

  if (raw.length === 0) return [];
  const rawSum = raw.reduce((s, r) => s + r.unitRate * r.qty, 0);
  const totalQty = Math.max(
    1,
    raw.reduce((s, r) => s + r.qty, 0)
  );

  return raw.map((r) => {
    const amount =
      rawSum > 0
        ? Number(((r.unitRate * r.qty / rawSum) * targetSubtotal).toFixed(2))
        : Number(((r.qty / totalQty) * targetSubtotal).toFixed(2));
    const rate = Number((amount / Math.max(1, r.qty)).toFixed(2));
    return {
      name: r.name,
      qty: r.qty,
      rate,
      amount,
    };
  });
}

function findLinkedKotsForBill(
  outletId: SpecificOutletId,
  billNo: string,
  tableOrRef: string,
  itemsSummary: string,
  createdAt: string
): PartPaymentKotRef[] {
  const allKots: KotTicket[] = [
    ...INITIAL_NEW_KOT_TICKETS,
    ...INITIAL_KOT_TICKETS,
  ].filter((k) => k.outletId === outletId);

  const matched = allKots.filter(
    (k) =>
      k.orderNo === billNo ||
      k.orderNo === tableOrRef ||
      k.tableOrChannel === tableOrRef
  );

  if (matched.length > 0) {
    return matched.map((k) => ({
      kotNo: k.kotNo,
      station: k.station,
      captain: k.captain,
      createdAt: k.createdAt,
      status: k.status,
      itemsSummary: k.items.map((i) => `${i.qty}x ${i.name}`).join(', '),
    }));
  }

  // Fallback derived KOT reference tied directly to the order bill number
  const numericSeed = billNo.replace(/\D/g, '').slice(-3) || '101';
  return [
    {
      kotNo: `KOT-${numericSeed}`,
      station: 'Main Kitchen',
      captain: 'POS Sync',
      createdAt,
      status: 'Served',
      itemsSummary,
    },
  ];
}

function deriveDeterministicTxDetails(
  billNo: string,
  mode: 'cash' | 'upi' | 'card',
  outletId: SpecificOutletId,
  channel: string
) {
  const digits = billNo.replace(/\D/g, '').padStart(4, '1').slice(-4);
  const outletCode = outletId.slice(0, 3).toUpperCase();

  if (mode === 'cash') {
    return {
      transactionId: `CASH-${outletCode}-${digits}`,
      gatewayOrApp: 'Counter Cash Drawer #1',
      accountOrTerminal: 'Verified Physical Cash Tender',
      settlementStatus: 'Drawer Reconciled',
      authOrSettlementRef: `RCV-${digits}`,
    };
  }
  if (mode === 'upi') {
    const isAgg =
      channel.toLowerCase().includes('zomato') ||
      channel.toLowerCase().includes('swiggy');
    return {
      transactionId: isAgg ? `PG-ONL-${outletCode}${digits}` : `UTR6346${digits}921`,
      gatewayOrApp: isAgg ? `${channel} Online Gateway` : 'PhonePe / GPay QR (UPI)',
      accountOrTerminal: isAgg ? 'Escrow Direct Settlement' : 'jevan.outlet@okhdfcbank',
      settlementStatus: 'Settled (T+0 · Zero MDR)',
      authOrSettlementRef: `NPCI-${digits}88`,
    };
  }
  return {
    transactionId: `RRN6346${digits}412`,
    gatewayOrApp: 'HDFC EDC POS Terminal',
    accountOrTerminal: `Visa / Mastercard •••• ${digits}`,
    settlementStatus: 'Settled (T+1 · 1.5% MDR)',
    authOrSettlementRef: `AUTH-${digits.slice(-2)}91`,
  };
}

// ============================================================================
// SHARED SETTLE DUE MODAL (Matches uploaded Settle UI exactly)
// ============================================================================

export interface SettleDueSubmitPayload {
  recordId: string;
  billNo: string;
  amount: number;
  mode: SettlementTenderMode;
  reference: string;
}

interface SettleDueModalProps {
  billNo: string;
  customerName: string;
  phone: string;
  totalBill: number;
  paidSoFar: number;
  duePending: number;
  recordId: string;
  onClose: () => void;
  onConfirm: (payload: SettleDueSubmitPayload) => void;
}

const SettleDueModal: React.FC<SettleDueModalProps> = ({
  billNo,
  customerName,
  phone,
  totalBill,
  paidSoFar,
  duePending,
  recordId,
  onClose,
  onConfirm,
}) => {
  const [amountInput, setAmountInput] = useState<string>(String(duePending));
  const [mode, setMode] = useState<SettlementTenderMode>('Cash');
  const [remarks, setRemarks] = useState<string>(`Settled by ${customerName}`);

  const parsedAmount = Math.min(
    duePending,
    Math.max(0, Number(amountInput) || 0)
  );
  const remainingDue = Math.max(0, duePending - parsedAmount);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedAmount <= 0) return;
    onConfirm({
      recordId,
      billNo,
      amount: parsedAmount,
      mode,
      reference: remarks.trim() || `Settled by ${customerName}`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#EFE7DE] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <CreditCard className="h-4 w-4 text-[#681D1C]" />
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1F1210]">
              Settle Due · Bill #{billNo.replace(/^#/, '')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#786A65] hover:bg-[#F6F0E8] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Customer & 3-Column Bill Summary Card */}
          <div className="rounded-xl border border-[#EFE7DE] bg-white p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5A4B46]">Customer:</span>
              <strong className="text-[#1F1210]">{customerName}</strong>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5A4B46]">Phone:</span>
              <span className="font-mono text-[#1F1210]">{phone}</span>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[#EFE7DE] text-center">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#786A65]">
                  TOTAL BILL
                </p>
                <p className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-[#1F1210]">
                  ₹{formatAmount2(totalBill)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#786A65]">
                  PAID SO FAR
                </p>
                <p className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-[#15965B]">
                  ₹{formatAmount2(paidSoFar)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#786A65]">
                  DUE PENDING
                </p>
                <p className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-[#681D1C]">
                  ₹{formatAmount2(duePending)}
                </p>
              </div>
            </div>
          </div>

          {/* Settlement Amount Input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#1F1210]">
              Settlement Amount (₹) *
            </label>
            <input
              type="number"
              min={1}
              max={duePending}
              step="0.01"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              required
              className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 text-sm font-mono font-bold text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
            />
            <div className="flex items-center justify-between text-xs pt-0.5">
              <span className="text-[#5A4B46]">Remaining Due After Settlement:</span>
              <strong className="font-mono text-[#681D1C]">
                ₹{formatAmount2(remainingDue)}
              </strong>
            </div>
          </div>

          {/* Payment Mode Selector (Cash | Online/UPI | Card) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#1F1210]">
              Payment Mode *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Cash', 'Online/UPI', 'Card'] as const).map((opt) => {
                const active = mode === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setMode(opt)}
                    className={`rounded-xl border py-2.5 px-2 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'border-[#681D1C] bg-[#FFFDF9] text-[#681D1C] ring-1 ring-[#681D1C]'
                        : 'border-[#E6D8CA] bg-white text-[#5A4B46] hover:bg-[#F6F0E8]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payment Reference / Remarks */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#1F1210]">
              Payment Reference / Remarks
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={`Settled by ${customerName}`}
              className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#EFE7DE] px-5 py-3.5 bg-[#FFFDF9]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E6D8CA] bg-white px-4 py-2 text-xs font-semibold text-[#5A4B46] hover:bg-[#F6F0E8] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={parsedAmount <= 0}
            className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            Confirm Settlement
          </button>
        </div>
      </form>
    </div>
  );
};

// ============================================================================
// 1. DUE PAYMENT PAGE (Matches uploaded table + Settle UI)
// ============================================================================

interface DuePaymentPageProps {
  outletId: SpecificOutletId;
  outletName: string;
  dueRecords: DuePaymentRecord[];
  partPayments: PartPaymentRecord[];
  onSettleDue: (payload: SettleDueSubmitPayload) => void;
}

export const DuePaymentPage: React.FC<DuePaymentPageProps> = ({
  outletId,
  outletName,
  dueRecords,
  partPayments,
  onSettleDue,
}) => {
  const [search, setSearch] = useState('');
  const [settlingRecord, setSettlingRecord] = useState<DuePaymentRecord | null>(null);
  const [viewingRecord, setViewingRecord] = useState<DuePaymentRecord | null>(null);

  const outletCity =
    OUTLETS.find((o) => o.id === outletId)?.city ?? outletName;

  const outletDues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dueRecords.filter((r) => {
      if (r.outletId !== outletId) return false;
      if (q) {
        const hit =
          r.partyName.toLowerCase().includes(q) ||
          r.phone.toLowerCase().includes(q) ||
          r.billNo.toLowerCase().includes(q) ||
          (r.location ?? '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [dueRecords, outletId, search]);

  const dueAccountsCount = outletDues.filter((r) => r.dueAmount > 0).length;
  const totalOutstanding = outletDues.reduce((s, r) => s + r.dueAmount, 0);

  const getRowStatusBadge = (rec: DuePaymentRecord) => {
    if (rec.dueAmount <= 0 || rec.status === 'Settled') {
      return { label: 'Settled', cls: 'bg-[#E6F6EE] text-[#15965B]' };
    }
    if (rec.paidAmount > 0 || rec.status === 'Partially Paid') {
      return {
        label: 'Partially Settled',
        cls: 'bg-[#F3EAE0] text-[#5A4B46]',
      };
    }
    if (rec.status === 'Overdue') {
      return { label: 'Overdue', cls: 'bg-[#FEE2E2] text-[#DC4545]' };
    }
    return { label: 'Pending Due', cls: 'bg-[#FEF3C7] text-[#B45309]' };
  };

  const viewModalDetails = useMemo(() => {
    if (!viewingRecord) return null;
    const partRec = partPayments.find((p) => p.billNo === viewingRecord.billNo);
    const matchedOrder = INITIAL_OUTLET_ORDERS.find(
      (o) => o.outletId === outletId && o.billNo === viewingRecord.billNo
    );
    const subtotal =
      partRec?.subtotal ??
      matchedOrder?.subtotal ??
      Number((viewingRecord.totalBill / 1.05).toFixed(2));
    const discount = partRec?.discount ?? matchedOrder?.discount ?? 0;
    const tax =
      partRec?.tax ??
      matchedOrder?.tax ??
      Number((viewingRecord.totalBill - subtotal).toFixed(2));
    const dishes =
      partRec?.dishes ??
      parseDishesFromSummary(
        outletId,
        viewingRecord.itemsSummary ?? matchedOrder?.itemsSummary ?? '2x Meal Platter',
        subtotal
      );
    const kots =
      partRec?.kots ??
      findLinkedKotsForBill(
        outletId,
        viewingRecord.billNo,
        matchedOrder?.tableOrRef ?? viewingRecord.orderChannel ?? viewingRecord.type,
        viewingRecord.itemsSummary ?? matchedOrder?.itemsSummary ?? '',
        viewingRecord.billDate
      );
    return {
      subtotal,
      discount,
      tax,
      dishes,
      kots,
      parts: partRec?.parts ?? [],
    };
  }, [viewingRecord, partPayments, outletId]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-[#681D1C]" />
            Due Payment — {outletName}
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Track pending &amp; partially settled dues, view bills, and collect settlements
          </p>
        </div>
      </div>

      <div className="jevan-card p-4 sm:p-5 space-y-4">
        {/* Top Bar matching uploaded Due Payment UI */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="relative w-full md:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F6F69]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Customer Name, Phone, Bill No..."
              className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-9 pr-3 py-2 text-xs text-[#1F1210] placeholder:text-[#8D7D77] focus:border-[#681D1C] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-3.5 py-2 text-xs text-[#5A4B46]">
              Due Accounts:{' '}
              <strong className="font-bold text-[#1F1210]">{dueAccountsCount}</strong>
            </div>
            <div className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-3.5 py-2 text-xs text-[#5A4B46]">
              Total Outstanding:{' '}
              <strong className="font-mono font-bold text-[#681D1C]">
                ₹ {formatAmount2(totalOutstanding)}
              </strong>
            </div>
          </div>
        </div>

        {/* Exact 11-column Table matching screenshot */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[10px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-3 py-3">BILL NO.</th>
                <th className="px-3 py-3">CUSTOMER NAME</th>
                <th className="px-3 py-3">PHONE NO.</th>
                <th className="px-3 py-3">LOCATION</th>
                <th className="px-3 py-3">ORDER / CHANNEL</th>
                <th className="px-3 py-3">DUE DATE</th>
                <th className="px-3 py-3 text-right">TOTAL BILL (₹)</th>
                <th className="px-3 py-3 text-right">PAID (₹)</th>
                <th className="px-3 py-3 text-right">DUE AMOUNT (₹)</th>
                <th className="px-3 py-3">STATUS</th>
                <th className="px-3 py-3 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {outletDues.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-8 text-center text-xs text-[#5A4B46]">
                    No due accounts found for {outletName}.
                  </td>
                </tr>
              ) : (
                outletDues.map((rec) => {
                  const badge = getRowStatusBadge(rec);
                  return (
                    <tr key={rec.id} className="hover:bg-[#FBF7F1]/80">
                      <td className="px-3 py-3 font-bold text-[#1F1210] whitespace-nowrap">
                        #{rec.billNo}
                      </td>
                      <td className="px-3 py-3 font-medium text-[#1F1210]">
                        {rec.partyName}
                      </td>
                      <td className="px-3 py-3 text-[#5A4B46] whitespace-nowrap">
                        {rec.phone}
                      </td>
                      <td className="px-3 py-3 text-[#5A4B46]">
                        {rec.location ?? outletCity}
                      </td>
                      <td className="px-3 py-3 text-[#1F1210]">
                        {rec.orderChannel ?? rec.type}
                      </td>
                      <td className="px-3 py-3 font-mono text-[#5A4B46] whitespace-nowrap">
                        {rec.dueDate}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-semibold text-[#1F1210] tabular-nums">
                        {formatAmount2(rec.totalBill)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-[#5A4B46] tabular-nums">
                        {formatAmount2(rec.paidAmount)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-[#681D1C] tabular-nums">
                        {formatAmount2(rec.dueAmount)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => setViewingRecord(rec)}
                            className="text-[#1F1210] hover:text-[#681D1C] hover:underline cursor-pointer"
                          >
                            View
                          </button>
                          <span className="text-[#D6C8BC]">|</span>
                          {rec.dueAmount > 0 ? (
                            <button
                              type="button"
                              onClick={() => setSettlingRecord(rec)}
                              className="text-[#681D1C] hover:underline cursor-pointer font-bold"
                            >
                              Settle
                            </button>
                          ) : (
                            <span className="text-[#15965B] font-semibold">Cleared</span>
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

      {/* Settle Due Modal (Matches uploaded Image 2) */}
      {settlingRecord && (
        <SettleDueModal
          recordId={settlingRecord.id}
          billNo={settlingRecord.billNo}
          customerName={settlingRecord.partyName}
          phone={settlingRecord.phone}
          totalBill={settlingRecord.totalBill}
          paidSoFar={settlingRecord.paidAmount}
          duePending={settlingRecord.dueAmount}
          onClose={() => setSettlingRecord(null)}
          onConfirm={(payload) => {
            onSettleDue(payload);
            setSettlingRecord(null);
          }}
        />
      )}

      {/* View Due Account Modal (Dishes, KOT, Bill & Payment Parts) */}
      {viewingRecord && viewModalDetails && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setViewingRecord(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#EFE7DE] bg-[#F6F0E8] px-5 py-3.5">
              <div>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Due Bill #{viewingRecord.billNo} — {viewingRecord.partyName}
                </h3>
                <p className="text-xs text-[#5A4B46]">
                  {viewingRecord.orderChannel ?? viewingRecord.type} ·{' '}
                  {viewingRecord.location ?? outletCity} · Due {viewingRecord.dueDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                className="rounded-lg p-1.5 text-[#5A4B46] hover:bg-[#E6D8CA]/50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              {/* KOTs */}
              <div className="space-y-1.5">
                <p className="font-bold text-[#1F1210] flex items-center gap-1.5">
                  <ChefHat className="h-3.5 w-3.5 text-[#681D1C]" />
                  Linked KOT Tickets ({viewModalDetails.kots.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {viewModalDetails.kots.map((k) => (
                    <div
                      key={k.kotNo}
                      className="rounded-xl border border-[#EFE7DE] bg-white p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-[#681D1C]">{k.kotNo}</span>
                        <span className="rounded-md bg-[#F6F0E8] px-2 py-0.5 text-[10px] text-[#5A4B46]">
                          {k.station} · {k.status}
                        </span>
                      </div>
                      <p className="text-[#5A4B46]">{k.itemsSummary}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dishes & Bill */}
              <div className="space-y-1.5">
                <p className="font-bold text-[#1F1210] flex items-center gap-1.5">
                  <Receipt className="h-3.5 w-3.5 text-[#681D1C]" />
                  Dishes &amp; Bill Details
                </p>
                <div className="rounded-xl border border-[#EFE7DE] bg-white overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-[#F6F0E8] text-[#5A4B46] border-b border-[#EFE7DE]">
                        <th className="px-3 py-2 text-left">Dish</th>
                        <th className="px-3 py-2 text-right">Qty</th>
                        <th className="px-3 py-2 text-right">Rate</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3EAE0]">
                      {viewModalDetails.dishes.map((d, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-medium text-[#1F1210]">
                            {d.name}
                          </td>
                          <td className="px-3 py-2 text-right">{d.qty}</td>
                          <td className="px-3 py-2 text-right font-mono">
                            ₹{formatAmount2(d.rate)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold">
                            ₹{formatAmount2(d.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="border-t border-[#EFE7DE] bg-[#FFFDF9] p-3 space-y-1">
                    <div className="flex justify-between text-[#5A4B46]">
                      <span>Subtotal</span>
                      <span className="font-mono">₹{formatAmount2(viewModalDetails.subtotal)}</span>
                    </div>
                    {viewModalDetails.discount > 0 && (
                      <div className="flex justify-between text-[#B45309]">
                        <span>Discount</span>
                        <span className="font-mono">
                          -₹{formatAmount2(viewModalDetails.discount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#5A4B46]">
                      <span>Tax (GST)</span>
                      <span className="font-mono">₹{formatAmount2(viewModalDetails.tax)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-[#1F1210] pt-1 border-t border-[#EFE7DE]">
                      <span>Total Bill / Paid / Balance Due</span>
                      <span className="font-mono">
                        ₹{formatAmount2(viewingRecord.totalBill)} /{' '}
                        <span className="text-[#15965B]">
                          ₹{formatAmount2(viewingRecord.paidAmount)}
                        </span>{' '}
                        /{' '}
                        <span className="text-[#681D1C]">
                          ₹{formatAmount2(viewingRecord.dueAmount)}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Installments so far */}
              {viewModalDetails.parts.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-bold text-[#1F1210]">
                    Settlement Parts Recorded ({viewModalDetails.parts.length})
                  </p>
                  <div className="space-y-1.5">
                    {viewModalDetails.parts.map((pt) => (
                      <div
                        key={pt.id}
                        className="rounded-xl border border-[#EFE7DE] bg-white px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-bold text-[#681D1C]">
                            Part #{pt.partNo} · {pt.mode}
                          </span>
                          <p className="text-[11px] text-[#5A4B46]">
                            {pt.paidAt} · Ref: {pt.referenceNo} · {pt.remarks}
                          </p>
                        </div>
                        <strong className="font-mono text-[#15965B]">
                          ₹{formatAmount2(pt.amount)}
                        </strong>
                      </div>
                    ))}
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

// ============================================================================
// 2. PART PAYMENT PAGE (Multi-part distribution + Dishes + KOT + Bill details)
// ============================================================================

interface PartPaymentPageProps {
  outletId: SpecificOutletId;
  outletName: string;
  partPayments: PartPaymentRecord[];
  onAddPartInstallment: (payload: SettleDueSubmitPayload) => void;
}

export const PartPaymentPage: React.FC<PartPaymentPageProps> = ({
  outletId,
  outletName,
  partPayments,
  onAddPartInstallment,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Partially Settled' | 'Split Settled'
  >('All');
  const [partsCountFilter, setPartsCountFilter] = useState<'all' | '2plus' | '3plus'>('all');
  const [detailRecord, setDetailRecord] = useState<PartPaymentRecord | null>(null);
  const [settlingPartRec, setSettlingPartRec] = useState<PartPaymentRecord | null>(
    null
  );

  const outletPartPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partPayments.filter((rec) => {
      if (rec.outletId !== outletId) return false;
      if (statusFilter !== 'All' && rec.status !== statusFilter) return false;
      if (partsCountFilter === '2plus' && rec.parts.length < 2) return false;
      if (partsCountFilter === '3plus' && rec.parts.length < 3) return false;
      if (q) {
        const hit =
          rec.billNo.toLowerCase().includes(q) ||
          rec.customerName.toLowerCase().includes(q) ||
          rec.phone.toLowerCase().includes(q) ||
          rec.kots.some((k) => k.kotNo.toLowerCase().includes(q)) ||
          rec.dishes.some((d) => d.name.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [partPayments, outletId, statusFilter, partsCountFilter, search]);

  const totals = useMemo(() => {
    const totalBill = outletPartPayments.reduce((s, r) => s + r.totalBill, 0);
    const totalPaid = outletPartPayments.reduce((s, r) => s + r.paidAmount, 0);
    const totalDue = outletPartPayments.reduce((s, r) => s + r.dueAmount, 0);
    const totalParts = outletPartPayments.reduce(
      (s, r) => s + r.parts.length,
      0
    );
    return { totalBill, totalPaid, totalDue, totalParts };
  }, [outletPartPayments]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
          <Layers className="h-5 w-5 text-[#681D1C]" />
          Part Payment Ledger — {outletName}
        </h1>
        <p className="text-xs text-[#5A4B46]">
          Track payment distribution across multiple parts, payment modes, dishes, KOTs &amp; bills
        </p>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">Part-Paid Bills</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#1F1210]">
            {outletPartPayments.length}
          </p>
          <p className="text-[11px] text-[#786A65] mt-0.5">
            {totals.totalParts} total payment parts recorded
          </p>
        </div>
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">Total Bill Value</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#1F1210] tabular-nums">
            {formatINR(totals.totalBill)}
          </p>
        </div>
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">
            Collected Across Parts
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#15965B] tabular-nums">
            {formatINR(totals.totalPaid)}
          </p>
        </div>
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">Remaining Balance</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#681D1C] tabular-nums">
            {formatINR(totals.totalDue)}
          </p>
        </div>
      </div>

      {/* Filters & Table */}
      <div className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F6F69]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bill no, customer, KOT, dish..."
              className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-9 pr-3 py-2 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={partsCountFilter}
              onChange={(e) =>
                setPartsCountFilter(e.target.value as 'all' | '2plus' | '3plus')
              }
              aria-label="Filter by number of payment parts"
              className="rounded-xl border border-[#E6D8CA] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1210]"
            >
              <option value="all">All Part Counts</option>
              <option value="2plus">2+ Parts</option>
              <option value="3plus">3+ Parts</option>
            </select>

            <div className="inline-flex rounded-xl bg-[#F6F0E8] p-0.5 border border-[#E6D8CA]">
              {(['All', 'Partially Settled', 'Split Settled'] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      statusFilter === tab
                        ? 'bg-[#681D1C] text-white'
                        : 'text-[#5A4B46]'
                    }`}
                  >
                    {tab}
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1140px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[10px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-3 py-3">Bill No.</th>
                <th className="px-3 py-3">Customer</th>
                <th className="px-3 py-3">KOTs &amp; Dishes</th>
                <th className="px-3 py-3 text-center">No. of Parts</th>
                <th className="px-3 py-3">Part-Wise Payment Breakdown</th>
                <th className="px-3 py-3 text-right">Total Bill</th>
                <th className="px-3 py-3 text-right">Paid</th>
                <th className="px-3 py-3 text-right">Due</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {outletPartPayments.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-[#5A4B46]">
                    No part payment records found for {outletName}.
                  </td>
                </tr>
              ) : (
                outletPartPayments.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#FBF7F1]/80 align-top">
                    <td className="px-3 py-3 whitespace-nowrap">
                      <p className="font-bold text-[#681D1C]">#{rec.billNo}</p>
                      <p className="text-[10px] text-[#786A65]">{rec.billDate}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-[#1F1210]">
                        {rec.customerName}
                      </p>
                      <p className="text-[11px] text-[#5A4B46]">{rec.phone}</p>
                      <p className="text-[10px] text-[#786A65]">
                        {rec.orderChannel}
                      </p>
                    </td>
                    <td className="px-3 py-3 max-w-[230px]">
                      <div className="flex flex-wrap gap-1 mb-1">
                        {rec.kots.map((k) => (
                          <span
                            key={k.kotNo}
                            className="rounded-md bg-[#F6F0E8] border border-[#E6D8CA] px-1.5 py-0.5 text-[10px] font-bold text-[#681D1C]"
                          >
                            {k.kotNo}
                          </span>
                        ))}
                      </div>
                      <p className="text-[11px] text-[#5A4B46] line-clamp-2">
                        {rec.dishes.map((d) => `${d.qty}x ${d.name}`).join(', ')}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <span className="inline-flex flex-col items-center rounded-xl border border-[#681D1C]/20 bg-[#681D1C]/10 px-3 py-1.5">
                        <span className="font-display text-sm font-extrabold text-[#681D1C]">
                          {rec.parts.length} {rec.parts.length === 1 ? 'Part' : 'Parts'}
                        </span>
                        <span className="text-[10px] text-[#5A4B46]">
                          {rec.dueAmount > 0 ? '+1 balance left' : 'Fully split'}
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-3 max-w-[310px]">
                      <div className="space-y-1">
                        {rec.parts.map((pt) => (
                          <div
                            key={pt.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#EFE7DE] bg-white px-2.5 py-1 text-[11px]"
                          >
                            <div>
                              <span className="font-medium text-[#1F1210]">
                                Part {pt.partNo}: <strong>{pt.mode}</strong>
                              </span>
                              <p className="text-[10px] text-[#786A65]">
                                {pt.paidAt} · {pt.referenceNo}
                              </p>
                            </div>
                            <span className="font-mono font-bold text-[#15965B] shrink-0">
                              ₹{formatAmount2(pt.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-[#1F1210] whitespace-nowrap">
                      ₹{formatAmount2(rec.totalBill)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-[#15965B] whitespace-nowrap">
                      ₹{formatAmount2(rec.paidAmount)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-[#681D1C] whitespace-nowrap">
                      ₹{formatAmount2(rec.dueAmount)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          rec.status === 'Split Settled'
                            ? 'bg-[#E6F6EE] text-[#15965B]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailRecord(rec)}
                          className="rounded-lg border border-[#E6D8CA] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1F1210] hover:bg-[#F6F0E8] cursor-pointer inline-flex items-center gap-1"
                        >
                          <Eye className="h-3 w-3" />
                          View Details
                        </button>
                        {rec.dueAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => setSettlingPartRec(rec)}
                            className="jevan-btn-primary rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            + Add Part
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal: All Payment Parts + All Dishes + All KOTs + Bill */}
      {detailRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setDetailRecord(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#EFE7DE] bg-[#F6F0E8] px-5 py-3.5">
              <div>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Part Payment Details — Bill #{detailRecord.billNo}
                </h3>
                <p className="text-xs text-[#5A4B46]">
                  {detailRecord.customerName} ({detailRecord.phone}) ·{' '}
                  {detailRecord.orderChannel} · {detailRecord.billDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailRecord(null)}
                className="rounded-lg p-1.5 text-[#5A4B46] hover:bg-[#E6D8CA]/50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto text-xs">
              {/* 1. Payment Parts */}
              <div className="space-y-2">
                <p className="font-bold text-[#1F1210]">
                  Payment Distributed in {detailRecord.parts.length} Part(s)
                </p>
                <div className="rounded-xl border border-[#EFE7DE] bg-white overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-[#F6F0E8] text-[#5A4B46] border-b border-[#EFE7DE]">
                        <th className="px-3 py-2 text-left">Part</th>
                        <th className="px-3 py-2 text-left">Payment Mode</th>
                        <th className="px-3 py-2 text-left">Date &amp; Time</th>
                        <th className="px-3 py-2 text-left">Transaction Ref</th>
                        <th className="px-3 py-2 text-left">Remarks</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3EAE0]">
                      {detailRecord.parts.map((pt) => (
                        <tr key={pt.id}>
                          <td className="px-3 py-2 font-bold text-[#681D1C]">
                            Part #{pt.partNo}
                          </td>
                          <td className="px-3 py-2 font-semibold">{pt.mode}</td>
                          <td className="px-3 py-2 text-[#5A4B46]">{pt.paidAt}</td>
                          <td className="px-3 py-2 font-mono text-[11px] text-[#5A4B46]">
                            {pt.referenceNo}
                          </td>
                          <td className="px-3 py-2 text-[#5A4B46]">{pt.remarks}</td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-[#15965B]">
                            ₹{formatAmount2(pt.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2. Linked KOT Tickets */}
              <div className="space-y-2">
                <p className="font-bold text-[#1F1210] flex items-center gap-1.5">
                  <ChefHat className="h-3.5 w-3.5 text-[#681D1C]" />
                  All KOT Tickets ({detailRecord.kots.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {detailRecord.kots.map((k) => (
                    <div
                      key={k.kotNo}
                      className="rounded-xl border border-[#EFE7DE] bg-white p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-[#681D1C]">{k.kotNo}</span>
                        <span className="text-[11px] text-[#5A4B46]">
                          {k.station} · {k.createdAt}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#786A65]">
                        Captain: {k.captain} · Status: {k.status}
                      </p>
                      <p className="text-[#1F1210] font-medium">{k.itemsSummary}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. All Dishes & Bill Totals */}
              <div className="space-y-2">
                <p className="font-bold text-[#1F1210] flex items-center gap-1.5">
                  <Receipt className="h-3.5 w-3.5 text-[#681D1C]" />
                  All Dishes &amp; Tax Bill
                </p>
                <div className="rounded-xl border border-[#EFE7DE] bg-white overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-[#F6F0E8] text-[#5A4B46] border-b border-[#EFE7DE]">
                        <th className="px-3 py-2 text-left">Dish Name</th>
                        <th className="px-3 py-2 text-right">Qty</th>
                        <th className="px-3 py-2 text-right">Rate</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3EAE0]">
                      {detailRecord.dishes.map((d, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-medium text-[#1F1210]">
                            {d.name}
                          </td>
                          <td className="px-3 py-2 text-right">{d.qty}</td>
                          <td className="px-3 py-2 text-right font-mono">
                            ₹{formatAmount2(d.rate)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold">
                            ₹{formatAmount2(d.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="border-t border-[#EFE7DE] bg-[#FFFDF9] p-3 space-y-1">
                    <div className="flex justify-between text-[#5A4B46]">
                      <span>Subtotal</span>
                      <span className="font-mono">₹{formatAmount2(detailRecord.subtotal)}</span>
                    </div>
                    {detailRecord.discount > 0 && (
                      <div className="flex justify-between text-[#B45309]">
                        <span>Discount</span>
                        <span className="font-mono">
                          -₹{formatAmount2(detailRecord.discount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#5A4B46]">
                      <span>GST</span>
                      <span className="font-mono">₹{formatAmount2(detailRecord.tax)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-[#1F1210] pt-1 border-t border-[#EFE7DE]">
                      <span>Total Bill</span>
                      <span className="font-mono">₹{formatAmount2(detailRecord.totalBill)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-[#15965B]">
                      <span>Paid Across {detailRecord.parts.length} Part(s)</span>
                      <span className="font-mono">₹{formatAmount2(detailRecord.paidAmount)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-[#681D1C]">
                      <span>Remaining Due</span>
                      <span className="font-mono">₹{formatAmount2(detailRecord.dueAmount)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settle Next Part Modal */}
      {settlingPartRec && (
        <SettleDueModal
          recordId={settlingPartRec.id}
          billNo={settlingPartRec.billNo}
          customerName={settlingPartRec.customerName}
          phone={settlingPartRec.phone}
          totalBill={settlingPartRec.totalBill}
          paidSoFar={settlingPartRec.paidAmount}
          duePending={settlingPartRec.dueAmount}
          onClose={() => setSettlingPartRec(null)}
          onConfirm={(payload) => {
            onAddPartInstallment(payload);
            setSettlingPartRec(null);
          }}
        />
      )}
    </div>
  );
};

// ============================================================================
// 3. CASH MANAGEMENT, UPI PAYMENTS & CARD PAYMENTS LEDGER PAGES
//    (All paid orders for the selected tender + KOT + Bill + Txn/Payment details)
// ============================================================================

interface ModeLedgerRow {
  id: string;
  billNo: string;
  dateTime: string;
  customerName: string;
  customerPhone: string;
  orderChannel: string;
  paymentSourceLabel: string;
  dishesSummary: string;
  dishes: PartPaymentDishLine[];
  kots: PartPaymentKotRef[];
  subtotal: number;
  discount: number;
  tax: number;
  paidAmount: number;
  totalBill: number;
  status: string;
  transactionId: string;
  gatewayOrApp: string;
  accountOrTerminal: string;
  settlementStatus: string;
  authOrSettlementRef: string;
}

interface PaymentModeLedgerPageProps {
  outletId: SpecificOutletId;
  outletName: string;
  mode: 'cash' | 'upi' | 'card';
  partPayments: PartPaymentRecord[];
}

export const PaymentModeLedgerPage: React.FC<PaymentModeLedgerPageProps> = ({
  outletId,
  outletName,
  mode,
  partPayments,
}) => {
  const [search, setSearch] = useState('');
  const [selectedRow, setSelectedRow] = useState<ModeLedgerRow | null>(null);

  const ledgerRows = useMemo<ModeLedgerRow[]>(() => {
    const rows: ModeLedgerRow[] = [];
    const seenKeys = new Set<string>();

    // 1. Direct POS & Outlet Orders matching tender mode
    for (const ord of INITIAL_OUTLET_ORDERS) {
      if (ord.outletId !== outletId) continue;
      if (ord.status === 'Cancelled') continue;

      const matchesMode =
        (mode === 'cash' && ord.paymentMode === 'Cash') ||
        (mode === 'upi' &&
          (ord.paymentMode === 'UPI' || ord.paymentMode === 'Online Paid')) ||
        (mode === 'card' && ord.paymentMode === 'Card');
      if (!matchesMode) continue;

      seenKeys.add(ord.billNo);
      const tx = deriveDeterministicTxDetails(
        ord.billNo,
        mode,
        outletId,
        ord.channel
      );
      rows.push({
        id: `ord-led-${ord.id}`,
        billNo: ord.billNo,
        dateTime: ord.createdAt,
        customerName: ord.customerName,
        customerPhone: ord.customerPhone,
        orderChannel: `${ord.channel} (${ord.tableOrRef})`,
        paymentSourceLabel: ord.paymentMode,
        dishesSummary: ord.itemsSummary,
        dishes: parseDishesFromSummary(outletId, ord.itemsSummary, ord.subtotal),
        kots: findLinkedKotsForBill(
          outletId,
          ord.billNo,
          ord.tableOrRef,
          ord.itemsSummary,
          ord.createdAt
        ),
        subtotal: ord.subtotal,
        discount: ord.discount,
        tax: ord.tax,
        paidAmount: ord.total,
        totalBill: ord.total,
        status: ord.status,
        ...tx,
      });
    }

    // 2. Aggregator / Online Orders matching Cash (COD) or UPI/Online Paid
    for (const onl of INITIAL_ONLINE_ORDERS) {
      if (onl.outletId !== outletId) continue;
      if (onl.status === 'Cancelled') continue;
      if (seenKeys.has(onl.orderNo)) continue;

      const matchesMode =
        (mode === 'cash' && onl.paymentType === 'COD') ||
        (mode === 'upi' && onl.paymentType === 'Online Paid');
      if (!matchesMode) continue;

      seenKeys.add(onl.orderNo);
      const subtotal = Number((onl.total / 1.05).toFixed(2));
      const tax = Number((onl.total - subtotal).toFixed(2));
      const tx = deriveDeterministicTxDetails(
        onl.orderNo,
        mode,
        outletId,
        onl.aggregator
      );
      rows.push({
        id: `onl-led-${onl.id}`,
        billNo: onl.orderNo,
        dateTime: onl.createdAt,
        customerName: onl.customerName,
        customerPhone: onl.customerPhone,
        orderChannel: `${onl.aggregator} · ${onl.orderType}`,
        paymentSourceLabel: onl.paymentType,
        dishesSummary: onl.itemsSummary,
        dishes: parseDishesFromSummary(outletId, onl.itemsSummary, subtotal),
        kots: findLinkedKotsForBill(
          outletId,
          onl.orderNo,
          onl.orderNo,
          onl.itemsSummary,
          onl.createdAt
        ),
        subtotal,
        discount: 0,
        tax,
        paidAmount: onl.total,
        totalBill: onl.total,
        status: onl.status,
        ...tx,
      });
    }

    // 3. Part Payment / Settlement installments paid in this tender mode
    for (const pp of partPayments) {
      if (pp.outletId !== outletId) continue;
      for (const pt of pp.parts) {
        const matchesMode =
          (mode === 'cash' && pt.mode === 'Cash') ||
          (mode === 'upi' && pt.mode === 'Online/UPI') ||
          (mode === 'card' && pt.mode === 'Card');
        if (!matchesMode) continue;

        const baseTx = deriveDeterministicTxDetails(
          pp.billNo,
          mode,
          outletId,
          pp.orderChannel
        );
        rows.push({
          id: `pp-led-${pt.id}`,
          billNo: pp.billNo,
          dateTime: pt.paidAt,
          customerName: pp.customerName,
          customerPhone: pp.phone,
          orderChannel: pp.orderChannel,
          paymentSourceLabel: `Part #${pt.partNo} (${pt.mode})`,
          dishesSummary: pp.dishes.map((d) => `${d.qty}x ${d.name}`).join(', '),
          dishes: pp.dishes,
          kots: pp.kots,
          subtotal: pp.subtotal,
          discount: pp.discount,
          tax: pp.tax,
          paidAmount: pt.amount,
          totalBill: pp.totalBill,
          status: pp.status,
          transactionId: pt.referenceNo,
          gatewayOrApp: baseTx.gatewayOrApp,
          accountOrTerminal: baseTx.accountOrTerminal,
          settlementStatus: baseTx.settlementStatus,
          authOrSettlementRef: pt.remarks || baseTx.authOrSettlementRef,
        });
      }
    }

    return rows;
  }, [outletId, mode, partPayments]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ledgerRows;
    return ledgerRows.filter(
      (r) =>
        r.billNo.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.transactionId.toLowerCase().includes(q) ||
        r.dishesSummary.toLowerCase().includes(q) ||
        r.kots.some((k) => k.kotNo.toLowerCase().includes(q))
    );
  }, [ledgerRows, search]);

  const totalCollected = filteredRows.reduce((s, r) => s + r.paidAmount, 0);
  const avgTicket =
    filteredRows.length > 0 ? totalCollected / filteredRows.length : 0;

  const meta =
    mode === 'cash'
      ? {
          title: `Cash Management — ${outletName}`,
          subtitle:
            'All orders and split installments paid via Cash with linked KOTs and full bills',
          icon: <Banknote className="h-5 w-5 text-[#681D1C]" />,
          totalLabel: 'Total Cash Collected',
          thirdLabel: 'Avg Cash Order Value',
          thirdValue: formatINR(avgTicket),
        }
      : mode === 'upi'
      ? {
          title: `UPI Payments — ${outletName}`,
          subtitle:
            'All UPI & Online QR paid orders with Transaction IDs (UTR), VPA details, KOTs & bills',
          icon: <Smartphone className="h-5 w-5 text-[#681D1C]" />,
          totalLabel: 'Total UPI / Online Collected',
          thirdLabel: 'Gateway / MDR Fee',
          thirdValue: '₹0 (Zero MDR)',
        }
      : {
          title: `Card Payments — ${outletName}`,
          subtitle:
            'All Credit/Debit Card paid orders with RRN Transaction IDs, terminal details, KOTs & bills',
          icon: <CreditCard className="h-5 w-5 text-[#681D1C]" />,
          totalLabel: 'Total Card Collected',
          thirdLabel: 'Est. Card MDR (1.5%)',
          thirdValue: formatINR(Math.round(totalCollected * 0.015)),
        };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
          {meta.icon}
          {meta.title}
        </h1>
        <p className="text-xs text-[#5A4B46]">{meta.subtitle}</p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">
            {mode === 'cash'
              ? 'Cash Paid Orders'
              : mode === 'upi'
              ? 'UPI Transactions'
              : 'Card Transactions'}
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#1F1210]">
            {filteredRows.length}
          </p>
        </div>
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">
            {meta.totalLabel}
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#681D1C] tabular-nums">
            {formatINR(totalCollected)}
          </p>
        </div>
        <div className="jevan-card p-4">
          <p className="text-xs font-semibold text-[#5A4B46]">
            {meta.thirdLabel}
          </p>
          <p className="mt-1 font-display text-xl font-extrabold text-[#15965B] tabular-nums">
            {meta.thirdValue}
          </p>
        </div>
      </div>

      {/* Orders & Payment Details Table */}
      <div className="jevan-card p-4 sm:p-5 space-y-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F6F69]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              mode === 'cash'
                ? 'Search bill no, customer, KOT, dish...'
                : 'Search bill no, transaction ID, UTR/RRN, KOT...'
            }
            className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-9 pr-3 py-2 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[10px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-3 py-3">Bill No. &amp; Time</th>
                <th className="px-3 py-3">Customer &amp; Channel</th>
                <th className="px-3 py-3">KOT No(s).</th>
                <th className="px-3 py-3">Dishes / Order Items</th>
                {mode !== 'cash' && (
                  <>
                    <th className="px-3 py-3">Transaction ID</th>
                    <th className="px-3 py-3">Payment Details</th>
                  </>
                )}
                <th className="px-3 py-3 text-right">Bill Total</th>
                <th className="px-3 py-3 text-right">Paid ({mode.toUpperCase()})</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={mode === 'cash' ? 8 : 10}
                    className="px-4 py-8 text-center text-[#5A4B46]"
                  >
                    No {mode.toUpperCase()} orders recorded for {outletName}.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FBF7F1]/80 align-top">
                    <td className="px-3 py-3 whitespace-nowrap">
                      <p className="font-bold text-[#681D1C]">#{row.billNo}</p>
                      <p className="text-[10px] text-[#786A65]">{row.dateTime}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-[#1F1210]">
                        {row.customerName}
                      </p>
                      <p className="text-[11px] text-[#5A4B46]">
                        {row.customerPhone}
                      </p>
                      <p className="text-[10px] text-[#786A65]">
                        {row.orderChannel}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        {row.kots.map((k) => (
                          <span
                            key={k.kotNo}
                            className="rounded-md bg-[#F6F0E8] border border-[#E6D8CA] px-2 py-0.5 text-[10px] font-bold text-[#681D1C]"
                          >
                            {k.kotNo}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3 max-w-[230px] text-[#5A4B46]">
                      {row.dishesSummary}
                    </td>
                    {mode !== 'cash' && (
                      <>
                        <td className="px-3 py-3 font-mono text-[11px] font-semibold text-[#1F1210] whitespace-nowrap">
                          {row.transactionId}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-[#1F1210]">
                            {row.gatewayOrApp}
                          </p>
                          <p className="text-[11px] text-[#5A4B46]">
                            {row.accountOrTerminal}
                          </p>
                          <p className="text-[10px] text-[#15965B] font-semibold">
                            {row.settlementStatus}
                          </p>
                        </td>
                      </>
                    )}
                    <td className="px-3 py-3 text-right font-mono text-[#5A4B46] whitespace-nowrap">
                      ₹{formatAmount2(row.totalBill)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-[#15965B] whitespace-nowrap">
                      ₹{formatAmount2(row.paidAmount)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="inline-flex rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#15965B]">
                        {row.paymentSourceLabel}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedRow(row)}
                        className="rounded-lg border border-[#E6D8CA] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1F1210] hover:bg-[#F6F0E8] cursor-pointer inline-flex items-center gap-1"
                      >
                        <Eye className="h-3 w-3" />
                        KOT &amp; Bill
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order KOT + Bill + Transaction Details Modal */}
      {selectedRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setSelectedRow(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#EFE7DE] bg-[#F6F0E8] px-5 py-3.5">
              <div>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Order Bill #{selectedRow.billNo} — {selectedRow.customerName}
                </h3>
                <p className="text-xs text-[#5A4B46]">
                  {selectedRow.orderChannel} · {selectedRow.dateTime}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRow(null)}
                className="rounded-lg p-1.5 text-[#5A4B46] hover:bg-[#E6D8CA]/50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              {/* Payment & Transaction Details */}
              <div className="rounded-xl border border-[#EFE7DE] bg-white p-3.5 space-y-1.5">
                <p className="font-bold text-[#1F1210] flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5 text-[#681D1C]" />
                  Payment &amp; Transaction Details
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="text-[#5A4B46]">Transaction / Ref ID:</span>{' '}
                    <strong className="font-mono text-[#1F1210]">
                      {selectedRow.transactionId}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#5A4B46]">Tender / Mode:</span>{' '}
                    <strong className="text-[#681D1C]">
                      {selectedRow.paymentSourceLabel}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#5A4B46]">App / Gateway / Drawer:</span>{' '}
                    <strong className="text-[#1F1210]">
                      {selectedRow.gatewayOrApp}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#5A4B46]">Account / Card / Status:</span>{' '}
                    <strong className="text-[#15965B]">
                      {selectedRow.accountOrTerminal} ({selectedRow.settlementStatus})
                    </strong>
                  </div>
                </div>
              </div>

              {/* Linked KOTs */}
              <div className="space-y-1.5">
                <p className="font-bold text-[#1F1210] flex items-center gap-1.5">
                  <ChefHat className="h-3.5 w-3.5 text-[#681D1C]" />
                  KOT Ticket Details ({selectedRow.kots.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedRow.kots.map((k) => (
                    <div
                      key={k.kotNo}
                      className="rounded-xl border border-[#EFE7DE] bg-white p-3 space-y-1"
                    >
                      <div className="flex justify-between font-bold">
                        <span className="text-[#681D1C]">{k.kotNo}</span>
                        <span className="text-[#5A4B46]">
                          {k.station} · {k.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#786A65]">
                        Captain: {k.captain} · Fired: {k.createdAt}
                      </p>
                      <p className="text-[#1F1210] font-medium">{k.itemsSummary}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dishes & Tax Bill */}
              <div className="space-y-1.5">
                <p className="font-bold text-[#1F1210] flex items-center gap-1.5">
                  <Receipt className="h-3.5 w-3.5 text-[#681D1C]" />
                  Dishes &amp; Tax Bill
                </p>
                <div className="rounded-xl border border-[#EFE7DE] bg-white overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-[#F6F0E8] text-[#5A4B46] border-b border-[#EFE7DE]">
                        <th className="px-3 py-2 text-left">Dish</th>
                        <th className="px-3 py-2 text-right">Qty</th>
                        <th className="px-3 py-2 text-right">Rate</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3EAE0]">
                      {selectedRow.dishes.map((d, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-medium text-[#1F1210]">
                            {d.name}
                          </td>
                          <td className="px-3 py-2 text-right">{d.qty}</td>
                          <td className="px-3 py-2 text-right font-mono">
                            ₹{formatAmount2(d.rate)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold">
                            ₹{formatAmount2(d.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="border-t border-[#EFE7DE] bg-[#FFFDF9] p-3 space-y-1">
                    <div className="flex justify-between text-[#5A4B46]">
                      <span>Subtotal</span>
                      <span className="font-mono">₹{formatAmount2(selectedRow.subtotal)}</span>
                    </div>
                    {selectedRow.discount > 0 && (
                      <div className="flex justify-between text-[#B45309]">
                        <span>Discount</span>
                        <span className="font-mono">
                          -₹{formatAmount2(selectedRow.discount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#5A4B46]">
                      <span>Tax (GST)</span>
                      <span className="font-mono">₹{formatAmount2(selectedRow.tax)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-[#1F1210] pt-1 border-t border-[#EFE7DE]">
                      <span>Net Bill Total</span>
                      <span className="font-mono">₹{formatAmount2(selectedRow.totalBill)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-[#15965B]">
                      <span>Amount Paid ({selectedRow.paymentSourceLabel})</span>
                      <span className="font-mono">₹{formatAmount2(selectedRow.paidAmount)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
