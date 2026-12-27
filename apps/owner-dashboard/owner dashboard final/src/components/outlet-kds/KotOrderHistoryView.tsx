import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Layers,
  Phone,
  Printer,
  Receipt,
  Search,
  ShoppingBag,
  Truck,
  Utensils,
  X,
} from 'lucide-react';
import { OutletInfo } from '../../data/dashboardData';
import {
  INITIAL_KOT_TICKETS,
  INITIAL_NEW_KOT_TICKETS,
  INITIAL_OUTLET_MENU_ITEMS,
  INITIAL_OUTLET_ORDERS,
  OutletOrderRecord,
  SpecificOutletId,
} from '../../data/outletOperationsData';
import { formatINR, formatIndianDecimal } from '../../utils/format';
import { DateFilterDropdown, DateFilterValue } from '../DateFilterDropdown';
import { getDateRangeWindow } from '../../utils/dateRange';

interface KotOrderHistoryViewProps {
  outletId: SpecificOutletId;
  outlet: OutletInfo;
  onActionToast: (msg: string) => void;
}

type KotChannelFilter = 'All Orders' | 'Dine In' | 'Delivery' | 'Pick Up';
type KotHistoryStatus = 'Printed' | 'Saved' | 'Paid';

interface KotDishLine {
  name: string;
  category: string;
  qty: number;
  rate: number;
  note?: string;
  amount: number;
}

interface KotHistoryRecord {
  id: string;
  kotNo: string;
  billNo: string;
  tableOrChannel: string;
  floorOrMeta: string;
  captain: string;
  channel: 'Dine In' | 'Delivery' | 'Pick Up';
  orderTime: string;
  orderDate: string;
  customerName: string | null;
  customerPhone: string | null;
  customerLocation: string;
  itemsSummary: string;
  dishCount: number;
  unitCount: number;
  dishes: KotDishLine[];
  subtotal: number;
  cgst: number;
  sgst: number;
  discount: number;
  grandTotal: number;
  paymentMode: string;
  status: KotHistoryStatus;
}

export const KotOrderHistoryView: React.FC<KotOrderHistoryViewProps> = ({
  outletId,
  outlet,
  onActionToast,
}) => {
  const [channelFilter, setChannelFilter] =
    useState<KotChannelFilter>('All Orders');
  const [statusFilter, setStatusFilter] = useState<'All' | KotHistoryStatus>(
    'All'
  );
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilterValue>({
    range: 'today',
    customStartDate: '2026-12-07',
    customEndDate: '2026-12-13',
  });
  const [detailRecord, setDetailRecord] = useState<KotHistoryRecord | null>(
    null
  );
  const [kotSlipTarget, setKotSlipTarget] = useState<KotHistoryRecord | null>(
    null
  );
  const [billSlipTarget, setBillSlipTarget] = useState<KotHistoryRecord | null>(
    null
  );

  const outletMenu = useMemo(
    () => INITIAL_OUTLET_MENU_ITEMS.filter((m) => m.outletId === outletId),
    [outletId]
  );

  const outletOrdersByBill = useMemo(() => {
    const map = new Map<string, OutletOrderRecord>();
    for (const o of INITIAL_OUTLET_ORDERS) {
      if (o.outletId === outletId) {
        map.set(o.billNo, o);
        map.set(o.tableOrRef, o);
      }
    }
    return map;
  }, [outletId]);

  const kotRecords: KotHistoryRecord[] = useMemo(() => {
    const allKots = [...INITIAL_NEW_KOT_TICKETS, ...INITIAL_KOT_TICKETS].filter(
      (k) => k.outletId === outletId
    );

    const resolveMenuItem = (dishName: string) => {
      const lower = dishName.toLowerCase();
      return (
        outletMenu.find((m) => m.name.toLowerCase() === lower) ??
        outletMenu.find(
          (m) =>
            m.name.toLowerCase().includes(lower) ||
            lower.includes(m.name.toLowerCase())
        )
      );
    };

    const records: KotHistoryRecord[] = allKots.map((kot) => {
      const linkedOrder = outletOrdersByBill.get(kot.orderNo);
      const isDelivery =
        kot.tableOrChannel.toLowerCase().includes('zomato') ||
        kot.tableOrChannel.toLowerCase().includes('swiggy') ||
        kot.tableOrChannel.toLowerCase().includes('delivery');
      const isPickup = kot.tableOrChannel.toLowerCase().includes('pick');
      const channel: KotHistoryRecord['channel'] = isDelivery
        ? 'Delivery'
        : isPickup
        ? 'Pick Up'
        : 'Dine In';

      const dishes: KotDishLine[] = kot.items.map((item) => {
        const match = resolveMenuItem(item.name);
        const rate = match?.price ?? 220;
        return {
          name: item.name,
          category: match?.category ?? 'Main Course',
          qty: item.qty,
          rate,
          note: item.note,
          amount: rate * item.qty,
        };
      });

      const subtotal = dishes.reduce((s, d) => s + d.amount, 0);
      const cgst = Number((subtotal * 0.025).toFixed(2));
      const sgst = Number((subtotal * 0.025).toFixed(2));
      const discount = linkedOrder?.discount ?? 0;
      const grandTotal = Number((subtotal + cgst + sgst - discount).toFixed(2));

      const status: KotHistoryStatus =
        kot.status === 'Served'
          ? 'Paid'
          : kot.status === 'Ready' || kot.status === 'Preparing'
          ? 'Printed'
          : 'Saved';

      return {
        id: kot.id,
        kotNo: kot.kotNo,
        billNo: kot.orderNo,
        tableOrChannel: kot.tableOrChannel,
        floorOrMeta: `${
          channel === 'Dine In'
            ? 'Dining Floor'
            : channel === 'Delivery'
            ? 'Online Dispatch'
            : 'Takeaway Counter'
        } • ${kot.captain}`,
        captain: kot.captain,
        channel,
        orderTime: kot.createdAt,
        orderDate: 'Today, 13 Dec 2026',
        customerName: linkedOrder?.customerName ?? null,
        customerPhone: linkedOrder?.customerPhone ?? null,
        customerLocation: outlet.city,
        itemsSummary: kot.items.map((i) => `${i.qty}x ${i.name}`).join(', '),
        dishCount: kot.items.length,
        unitCount: kot.items.reduce((s, i) => s + i.qty, 0),
        dishes,
        subtotal,
        cgst,
        sgst,
        discount,
        grandTotal,
        paymentMode: linkedOrder?.paymentMode ?? 'Cash',
        status,
      };
    });

    // Also include historical outlet orders not already represented by KOTs
    const seenOrders = new Set(records.map((r) => r.billNo));
    INITIAL_OUTLET_ORDERS.filter(
      (o) =>
        o.outletId === outletId &&
        o.status !== 'Cancelled' &&
        !seenOrders.has(o.billNo) &&
        !seenOrders.has(o.tableOrRef)
    ).forEach((ord, idx) => {
      const parsedDishes: KotDishLine[] = ord.itemsSummary
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          const m = part.match(/^(\d+)\s*x\s+(.+)$/i);
          const qty = m ? Number(m[1]) : 1;
          const name = m ? m[2].trim() : part;
          const match = resolveMenuItem(name);
          const rate = match?.price ?? Math.round(ord.subtotal / Math.max(1, ord.itemsCount));
          return {
            name,
            category: match?.category ?? 'Main Course',
            qty,
            rate,
            amount: rate * qty,
          };
        });

      const cgst = Number((ord.tax / 2).toFixed(2));
      const sgst = Number((ord.tax / 2).toFixed(2));

      records.push({
        id: `ord-kot-${ord.id}`,
        kotNo: `KOT-${760 + idx}`,
        billNo: ord.billNo,
        tableOrChannel: ord.tableOrRef,
        floorOrMeta: `${ord.channel} • Counter POS`,
        captain: 'POS Billing',
        channel:
          ord.channel === 'Dine In'
            ? 'Dine In'
            : ord.channel === 'Pick Up'
            ? 'Pick Up'
            : 'Delivery',
        orderTime: ord.createdAt.split(',')[1]?.trim() ?? ord.createdAt,
        orderDate: ord.createdAt.split(',')[0]?.trim() ?? 'Recent',
        customerName: ord.customerName,
        customerPhone: ord.customerPhone,
        customerLocation: outlet.city,
        itemsSummary: ord.itemsSummary,
        dishCount: parsedDishes.length,
        unitCount: parsedDishes.reduce((s, d) => s + d.qty, 0),
        dishes: parsedDishes,
        subtotal: ord.subtotal,
        cgst,
        sgst,
        discount: ord.discount,
        grandTotal: ord.total,
        paymentMode: ord.paymentMode,
        status:
          ord.status === 'Completed'
            ? 'Paid'
            : ord.status === 'Preparing'
            ? 'Printed'
            : 'Saved',
      });
    });

    return records;
  }, [outletId, outlet.city, outletMenu, outletOrdersByBill]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return kotRecords.filter((rec) => {
      if (channelFilter !== 'All Orders' && rec.channel !== channelFilter) {
        return false;
      }
      if (statusFilter !== 'All' && rec.status !== statusFilter) {
        return false;
      }
      if (
        q &&
        !rec.kotNo.toLowerCase().includes(q) &&
        !rec.billNo.toLowerCase().includes(q) &&
        !rec.tableOrChannel.toLowerCase().includes(q) &&
        !(rec.customerName ?? '').toLowerCase().includes(q) &&
        !rec.itemsSummary.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [kotRecords, channelFilter, statusFilter, search]);

  const statusCounts = useMemo(
    () => ({
      saved: kotRecords.filter((r) => r.status === 'Saved').length,
      printed: kotRecords.filter((r) => r.status === 'Printed').length,
      paid: kotRecords.filter((r) => r.status === 'Paid').length,
    }),
    [kotRecords]
  );

  const totalValue = filteredRecords.reduce((s, r) => s + r.grandTotal, 0);
  const dateWindow = useMemo(
    () =>
      getDateRangeWindow(
        dateFilter.range,
        dateFilter.customStartDate,
        dateFilter.customEndDate
      ),
    [dateFilter]
  );

  const channelTabs: {
    key: KotChannelFilter;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: 'All Orders', icon: Layers },
    { key: 'Dine In', icon: Utensils },
    { key: 'Delivery', icon: Truck },
    { key: 'Pick Up', icon: ShoppingBag },
  ];

  /* -------------------------- DETAIL VIEW (Screenshot 4) ------------------ */
  if (detailRecord) {
    return (
      <div className="space-y-4">
        <div className="jevan-card p-4 sm:p-5 space-y-4">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 pb-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDetailRecord(null)}
                className="jevan-btn-glass inline-flex h-8.5 w-8.5 items-center justify-center rounded-xl cursor-pointer"
                aria-label="Back to KOT history"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-lg font-extrabold text-[#681D1C]">
                    {detailRecord.kotNo}
                  </h1>
                  <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[11px] font-bold text-[#681D1C]">
                    {detailRecord.tableOrChannel}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase ${
                      detailRecord.status === 'Paid'
                        ? 'bg-[#E6F6EE] text-[#15965B]'
                        : detailRecord.status === 'Printed'
                        ? 'bg-[#FEF3C7] text-[#B45309]'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {detailRecord.status}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#7F6F69]">
                  Bill No: <strong className="text-[#1F1210]">{detailRecord.billNo}</strong> • Created at: {detailRecord.orderTime} ({detailRecord.orderDate})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setKotSlipTarget(detailRecord)}
                className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print KOT Slip
              </button>
              <button
                type="button"
                onClick={() => setBillSlipTarget(detailRecord)}
                className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <Receipt className="h-3.5 w-3.5" />
                Print Bill Invoice
              </button>
              <button
                type="button"
                onClick={() => setDetailRecord(null)}
                className="jevan-btn-glass rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                Back
              </button>
            </div>
          </div>

          {/* 3 Info Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="jevan-glass-subtle rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-[#681D1C]/10 pb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#681D1C]">
                  Table &amp; Floor Information
                </span>
                <span className="font-bold text-[#681D1C]">
                  {detailRecord.tableOrChannel}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#7F6F69]">Table / Channel:</span>
                  <strong className="text-[#1F1210]">{detailRecord.tableOrChannel}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7F6F69]">Order Type:</span>
                  <strong className="text-[#1F1210]">{detailRecord.channel}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7F6F69]">Order Time:</span>
                  <strong className="text-[#1F1210]">{detailRecord.orderTime}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7F6F69]">Order Date:</span>
                  <strong className="text-[#1F1210]">{detailRecord.orderDate}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7F6F69]">Captain / Server:</span>
                  <strong className="text-[#1F1210]">{detailRecord.captain}</strong>
                </div>
              </div>
            </div>

            <div className="jevan-glass-subtle rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-[#681D1C]/10 pb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#681D1C]">
                  Customer Details
                </span>
                <span className="rounded-full bg-[#E6F6EE] px-2 py-0.5 text-[10px] font-bold text-[#15965B]">
                  {detailRecord.customerName ? 'Registered' : 'Walk-in'}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#7F6F69]">Customer Name:</span>
                  <strong className="text-[#1F1210]">
                    {detailRecord.customerName ?? 'Walk-in Guest'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7F6F69]">Mobile No:</span>
                  <strong className="inline-flex items-center gap-1 text-[#1F1210]">
                    <Phone className="h-3 w-3 text-[#681D1C]" />
                    {detailRecord.customerPhone ?? '—'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7F6F69]">Location:</span>
                  <strong className="text-[#1F1210]">{detailRecord.customerLocation}</strong>
                </div>
              </div>
            </div>

            <div className="jevan-glass-subtle rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-[#681D1C]/10 pb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#681D1C]">
                  Bill &amp; Financials
                </span>
                <span className="font-bold text-[#1F1210]">{detailRecord.billNo}</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#7F6F69]">Items Subtotal:</span>
                  <strong className="tabular-nums">
                    ₹{formatIndianDecimal(detailRecord.subtotal)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7F6F69]">CGST (2.5%):</span>
                  <strong className="tabular-nums">
                    ₹{formatIndianDecimal(detailRecord.cgst)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7F6F69]">SGST (2.5%):</span>
                  <strong className="tabular-nums">
                    ₹{formatIndianDecimal(detailRecord.sgst)}
                  </strong>
                </div>
                <div className="flex justify-between border-t border-[#681D1C]/10 pt-1 text-sm font-extrabold text-[#681D1C]">
                  <span>Grand Total:</span>
                  <span className="tabular-nums">
                    ₹{formatIndianDecimal(detailRecord.grandTotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7F6F69]">Payment Mode:</span>
                  <strong className="text-[#1F1210]">{detailRecord.paymentMode}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Ordered Dishes Table */}
          <div className="jevan-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[#681D1C]/10 bg-[#FAF6F0] px-4 py-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#681D1C]">
                Ordered Dishes in {detailRecord.kotNo}
              </span>
              <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[10.5px] font-bold text-[#681D1C]">
                {detailRecord.dishCount} ITEMS ({detailRecord.unitCount} UNITS)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#681D1C]/10 bg-[#F8F3EB] text-[10.5px] font-bold uppercase tracking-wider text-[#5A4B46]">
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Item Name</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5 text-center">Qty</th>
                    <th className="px-4 py-2.5 text-right">Rate (₹)</th>
                    <th className="px-4 py-2.5">Kitchen Notes / Addons</th>
                    <th className="px-4 py-2.5 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/10">
                  {detailRecord.dishes.map((d, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2.5 text-[#7F6F69]">{idx + 1}</td>
                      <td className="px-4 py-2.5 font-bold text-[#1F1210]">{d.name}</td>
                      <td className="px-4 py-2.5 text-[#5A4B46]">{d.category}</td>
                      <td className="px-4 py-2.5 text-center font-bold text-[#681D1C]">
                        {d.qty}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        ₹{formatIndianDecimal(d.rate)}
                      </td>
                      <td className="px-4 py-2.5">
                        {d.note ? (
                          <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-medium text-[#B45309]">
                            {d.note}
                          </span>
                        ) : (
                          <span className="text-[#9A8B84]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold tabular-nums text-[#1F1210]">
                        ₹{formatIndianDecimal(d.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[#7F6F69]">
              KOT Record ID: <strong className="text-[#1F1210]">{detailRecord.id}</strong>
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setKotSlipTarget(detailRecord)}
                className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Kitchen KOT Slip
              </button>
              <button
                type="button"
                onClick={() => setBillSlipTarget(detailRecord)}
                className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Receipt className="h-3.5 w-3.5" />
                Print Customer Bill (Tax Invoice)
              </button>
            </div>
          </div>
        </div>

        {/* Modals still available from detail view */}
        {renderReceiptModals()}
      </div>
    );
  }

  function renderReceiptModals() {
    return (
      <>
        {/* Screenshot 5: Kitchen Order Ticket Modal */}
        {kotSlipTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
            onClick={() => setKotSlipTarget(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[#681D1C]/12 px-5 py-3.5">
                <h2 className="font-display text-sm font-bold text-[#1F1210] flex items-center gap-2">
                  <Printer className="h-4 w-4 text-[#681D1C]" />
                  Kitchen Order Ticket ({kotSlipTarget.kotNo})
                </h2>
                <button
                  type="button"
                  onClick={() => setKotSlipTarget(null)}
                  className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5">
                <div className="rounded-xl border border-dashed border-[#681D1C]/30 bg-white p-5 font-mono text-xs text-[#1F1210] space-y-3">
                  <div className="text-center space-y-1">
                    <span className="inline-block rounded bg-[#1F1210] px-3 py-0.5 text-[11px] font-bold tracking-widest text-white">
                      *** KITCHEN ORDER TICKET ***
                    </span>
                    <p className="text-xl font-extrabold tracking-wide pt-1">
                      {kotSlipTarget.kotNo}
                    </p>
                    <p className="font-semibold">{kotSlipTarget.tableOrChannel}</p>
                    <p className="text-[11px] text-[#5A4B46]">
                      Order Type: {kotSlipTarget.channel}
                    </p>
                  </div>

                  <div className="border-t border-b border-dashed border-[#681D1C]/25 py-2.5 space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span>KOT No: <strong>{kotSlipTarget.kotNo}</strong></span>
                      <span>Bill No: <strong>{kotSlipTarget.billNo}</strong></span>
                    </div>
                    <div className="flex justify-between">
                      <span>Table: <strong>{kotSlipTarget.tableOrChannel}</strong></span>
                      <span>Server: <strong>{kotSlipTarget.captain}</strong></span>
                    </div>
                    <div className="flex justify-between">
                      <span>Date: {kotSlipTarget.orderDate}</span>
                      <span>Time: {kotSlipTarget.orderTime}</span>
                    </div>
                    <p>
                      Customer: <strong>{kotSlipTarget.customerName ?? 'Walk-in Guest'}</strong>{' '}
                      {kotSlipTarget.customerPhone ? `(${kotSlipTarget.customerPhone})` : ''}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex gap-3 border-b border-[#681D1C]/20 pb-1 font-bold text-[11px]">
                      <span className="w-10">Qty</span>
                      <span>Item</span>
                    </div>
                    {kotSlipTarget.dishes.map((d, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <span className="w-10 shrink-0 rounded bg-[#F7EAE0] px-1.5 py-0.5 text-center font-bold text-[#681D1C]">
                          {d.qty}x
                        </span>
                        <div>
                          <p className="font-bold">{d.name}</p>
                          {d.note && (
                            <p className="text-[10.5px] italic text-[#B91C1C]">
                              * {d.note}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-dashed border-[#681D1C]/25 pt-2 flex justify-between text-[11px]">
                    <span>Total Dishes: {kotSlipTarget.dishCount}</span>
                    <span>Total Quantity: {kotSlipTarget.unitCount} Units</span>
                  </div>

                  <p className="text-center text-[10.5px] text-[#7F6F69] pt-1">
                    *** FOR KITCHEN USE ONLY ***
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#681D1C]/12 bg-[#FAF6F0] px-5 py-3">
                <button
                  type="button"
                  onClick={() => setKotSlipTarget(null)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onActionToast(`Sent ${kotSlipTarget.kotNo} thermal KOT slip to kitchen printer.`);
                    setKotSlipTarget(null);
                  }}
                  className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Thermal Slip
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Screenshot 6: Tax Invoice Modal */}
        {billSlipTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
            onClick={() => setBillSlipTarget(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[#681D1C]/12 px-5 py-3.5">
                <h2 className="font-display text-sm font-bold text-[#1F1210] flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-[#681D1C]" />
                  Tax Invoice ({billSlipTarget.billNo})
                </h2>
                <button
                  type="button"
                  onClick={() => setBillSlipTarget(null)}
                  className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 max-h-[75vh] overflow-y-auto jevan-scroll">
                <div className="rounded-xl border border-dashed border-[#681D1C]/30 bg-white p-5 font-mono text-xs text-[#1F1210] space-y-3">
                  <div className="text-center space-y-1">
                    <img
                      src="/assets/jevan-wordmark.png"
                      alt="Jevan Restaurant"
                      className="mx-auto h-7 w-auto object-contain"
                    />
                    <p className="font-display text-sm font-bold text-[#681D1C]">
                      {outlet.name}
                    </p>
                    <p className="text-[10.5px] text-[#5A4B46]">{outlet.address}</p>
                    <p className="text-[10px] text-[#7F6F69]">
                      GSTIN: {outlet.gstin} • FSSAI: {outlet.fssai}
                    </p>
                  </div>

                  <div className="border-t border-b border-dashed border-[#681D1C]/25 py-2 space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span>KOT No: <strong>{billSlipTarget.kotNo}</strong></span>
                      <span>Bill No: <strong>{billSlipTarget.billNo}</strong></span>
                    </div>
                    <div className="flex justify-between">
                      <span>Table: <strong>{billSlipTarget.tableOrChannel}</strong></span>
                      <span>Server: <strong>{billSlipTarget.captain}</strong></span>
                    </div>
                    <div className="flex justify-between">
                      <span>Date: {billSlipTarget.orderDate}</span>
                      <span>Time: {billSlipTarget.orderTime}</span>
                    </div>
                    <p>
                      Customer: <strong>{billSlipTarget.customerName ?? 'Walk-in Guest'}</strong>{' '}
                      {billSlipTarget.customerPhone ? `(${billSlipTarget.customerPhone})` : ''}
                    </p>
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    <div className="grid grid-cols-12 border-b border-[#681D1C]/20 pb-1 font-bold">
                      <span className="col-span-2">Qty</span>
                      <span className="col-span-6">Item</span>
                      <span className="col-span-2 text-right">Rate</span>
                      <span className="col-span-2 text-right">Amt</span>
                    </div>
                    {billSlipTarget.dishes.map((d, idx) => (
                      <div key={idx} className="grid grid-cols-12 items-start gap-1">
                        <span className="col-span-2 font-bold text-[#681D1C]">
                          {d.qty}x
                        </span>
                        <div className="col-span-6">
                          <p className="font-bold">{d.name}</p>
                          {d.note && (
                            <p className="text-[10px] italic text-[#B91C1C]">
                              * {d.note}
                            </p>
                          )}
                        </div>
                        <span className="col-span-2 text-right tabular-nums">
                          ₹{d.rate}
                        </span>
                        <span className="col-span-2 text-right font-bold tabular-nums">
                          ₹{d.amount}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-dashed border-[#681D1C]/25 pt-2 space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span className="tabular-nums">
                        ₹{formatIndianDecimal(billSlipTarget.subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>CGST (2.5%):</span>
                      <span className="tabular-nums">
                        ₹{formatIndianDecimal(billSlipTarget.cgst)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>SGST (2.5%):</span>
                      <span className="tabular-nums">
                        ₹{formatIndianDecimal(billSlipTarget.sgst)}
                      </span>
                    </div>
                    {billSlipTarget.discount > 0 && (
                      <div className="flex justify-between text-[#15965B]">
                        <span>Discount:</span>
                        <span className="tabular-nums">
                          -₹{formatIndianDecimal(billSlipTarget.discount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[#681D1C]/20 pt-1.5 text-sm font-extrabold text-[#681D1C]">
                      <span>Grand Total:</span>
                      <span className="tabular-nums">
                        ₹{formatIndianDecimal(billSlipTarget.grandTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#681D1C]/12 bg-[#FAF6F0] px-5 py-3">
                <button
                  type="button"
                  onClick={() => setBillSlipTarget(null)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onActionToast(`Printed Tax Invoice ${billSlipTarget.billNo} for ${outlet.name}.`);
                    setBillSlipTarget(null);
                  }}
                  className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Thermal Slip
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  /* -------------------------- LIST VIEW (Screenshot 3) -------------------- */
  return (
    <div className="space-y-4">
      <div className="jevan-card overflow-hidden">
        {/* Top Channel Pills + Status Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            {channelTabs.map((tab) => {
              const Icon = tab.icon;
              const active = channelFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setChannelFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    active ? 'jevan-btn-primary' : 'jevan-btn-glass text-[#5A4B46]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.key}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#7F6F69] mr-1">
              STATUS:
            </span>
            {(['All', 'Printed', 'Saved', 'Paid'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer ${
                  statusFilter === st
                    ? 'jevan-btn-primary'
                    : 'jevan-btn-glass text-[#5A4B46]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Search + Date Filter + Total Value */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 px-4 py-3 sm:px-5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search KOT No., Table, Bill No., Customer..."
              className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <DateFilterDropdown
              value={dateFilter}
              onChange={setDateFilter}
              ariaLabel="Filter KOT history by date"
              compact
            />
            <div className="jevan-glass-subtle rounded-xl px-3 py-1.5 text-xs font-semibold text-[#5A4B46]">
              Total Value:{' '}
              <strong className="text-[#1F1210] tabular-nums">
                {formatINR(totalValue)}
              </strong>
            </div>
          </div>
        </div>

        {/* KOT-wise Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1020px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[10.5px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-3.5 py-3">KOT No.</th>
                <th className="px-3.5 py-3">Bill No.</th>
                <th className="px-3.5 py-3">Table / Channel</th>
                <th className="px-3.5 py-3">Order Time</th>
                <th className="px-3.5 py-3">Customer Name</th>
                <th className="px-3.5 py-3">Items Summary</th>
                <th className="px-3.5 py-3 text-right">Amount (₹)</th>
                <th className="px-3.5 py-3 text-center">Status</th>
                <th className="px-3.5 py-3 text-right">Print Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-[#7F6F69]">
                    No KOT order records match your current filters for {outlet.name}.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => (
                  <tr
                    key={rec.id}
                    className={`transition-colors ${
                      rec.status === 'Printed'
                        ? 'bg-[#E6F6EE]/70 hover:bg-[#E6F6EE]'
                        : rec.status === 'Paid'
                        ? 'bg-[#FEF9C3]/75 hover:bg-[#FEF9C3]'
                        : 'bg-white hover:bg-[#FBF7F1]'
                    }`}
                  >
                    <td className="px-3.5 py-3">
                      <span className="inline-block rounded-lg border border-[#681D1C]/20 bg-white px-2 py-1 font-bold text-[#681D1C] tabular-nums">
                        {rec.kotNo}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 font-bold text-[#1F1210] tabular-nums">
                      {rec.billNo}
                    </td>
                    <td className="px-3.5 py-3">
                      <p className="font-bold text-[#1F1210] flex items-center gap-1">
                        <Utensils className="h-3 w-3 text-[#15965B]" />
                        {rec.tableOrChannel}
                      </p>
                      <p className="text-[10.5px] text-[#7F6F69]">
                        {rec.floorOrMeta}
                      </p>
                    </td>
                    <td className="px-3.5 py-3">
                      <p className="font-bold text-[#1F1210]">{rec.orderTime}</p>
                      <p className="text-[10.5px] text-[#7F6F69]">{rec.orderDate}</p>
                    </td>
                    <td className="px-3.5 py-3">
                      {rec.customerName ? (
                        <>
                          <p className="font-bold text-[#1F1210]">
                            {rec.customerName}
                          </p>
                          <p className="text-[10.5px] text-[#7F6F69] tabular-nums">
                            {rec.customerPhone}
                          </p>
                        </>
                      ) : (
                        <span className="italic text-[#7F6F69]">
                          — Walk-in Guest —
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-3 max-w-[240px]">
                      <p className="font-bold text-[#1F1210]">
                        {rec.dishCount} dishes ({rec.unitCount} pcs)
                      </p>
                      <p
                        className="truncate text-[11px] text-[#5A4B46]"
                        title={rec.itemsSummary}
                      >
                        {rec.itemsSummary}
                      </p>
                    </td>
                    <td className="px-3.5 py-3 text-right font-extrabold tabular-nums text-[#1F1210]">
                      ₹{formatIndianDecimal(rec.grandTotal)}
                    </td>
                    <td className="px-3.5 py-3 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase ${
                          rec.status === 'Paid'
                            ? 'bg-[#E6F6EE] text-[#15965B]'
                            : rec.status === 'Printed'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailRecord(rec)}
                          className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => setKotSlipTarget(rec)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#F59E0B]/40 bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-bold text-[#92400E] hover:bg-[#FDE68A] cursor-pointer"
                        >
                          <Printer className="h-3 w-3" />
                          KOT
                        </button>
                        <button
                          type="button"
                          onClick={() => setBillSlipTarget(rec)}
                          className="jevan-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                        >
                          <Receipt className="h-3 w-3" />
                          Bill
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Status Counts */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#681D1C]/10 bg-[#FAF6F0] px-4 py-2.5 text-[11px] font-semibold text-[#5A4B46]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-[#9A8B84] bg-white" />
              Saved ({statusCounts.saved})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#15965B]" />
              Printed ({statusCounts.printed})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
              Paid ({statusCounts.paid})
            </span>
          </div>
          <span>
            Showing {filteredRecords.length} of {kotRecords.length} total KOTs • Filter:{' '}
            <strong className="uppercase text-[#1F1210]">{dateWindow.label}</strong>
          </span>
        </div>
      </div>

      {renderReceiptModals()}
    </div>
  );
};
