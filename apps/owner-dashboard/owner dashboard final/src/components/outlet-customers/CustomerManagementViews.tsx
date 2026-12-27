import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Eye,
  Mail,
  MapPin,
  Phone,
  Search,
  ShoppingBag,
  Star,
  User,
  Utensils,
  X,
} from 'lucide-react';
import { INITIAL_ONLINE_ORDERS } from '../../data/dashboardData';
import {
  INITIAL_CANCELLED_AND_REFUNDS_ORDERS,
  INITIAL_OUTLET_ORDERS,
  OutletCustomerRecord,
  SpecificOutletId,
} from '../../data/outletOperationsData';
import { formatINR } from '../../utils/format';

export type UnifiedOrderType =
  | 'Dine In'
  | 'Takeaway'
  | 'Delivery'
  | 'Zomato'
  | 'Swiggy'
  | 'Direct Online';

export interface UnifiedPastOrder {
  id: string;
  orderNo: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  orderType: UnifiedOrderType;
  tableOrRef: string;
  itemsCount: number;
  itemsSummary: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentMode: string;
  status: string;
}

const ORDER_TYPE_STYLES: Record<UnifiedOrderType, string> = {
  'Dine In': 'bg-[#F7EAE0] text-[#681D1C] border-[#681D1C]/20',
  Takeaway: 'bg-[#E0E7FF] text-[#3730A3] border-[#3730A3]/20',
  Delivery: 'bg-[#E6F6EE] text-[#15965B] border-[#15965B]/20',
  Zomato: 'bg-[#FEE2E2] text-[#DC2626] border-[#DC2626]/20',
  Swiggy: 'bg-[#FEF3C7] text-[#B45309] border-[#D97706]/25',
  'Direct Online': 'bg-[#F3E8FF] text-[#6B21A8] border-[#6B21A8]/20',
};

function mapChannelToOrderType(raw: string): UnifiedOrderType {
  const lower = raw.toLowerCase();
  if (lower.includes('pick') || lower.includes('take')) return 'Takeaway';
  if (lower.includes('zomato')) return 'Zomato';
  if (lower.includes('swiggy')) return 'Swiggy';
  if (lower.includes('direct')) return 'Direct Online';
  if (lower.includes('delivery')) return 'Delivery';
  return 'Dine In';
}

export function buildUnifiedOutletPastOrders(
  outletId: SpecificOutletId
): UnifiedPastOrder[] {
  const seenNos = new Set<string>();
  const rows: UnifiedPastOrder[] = [];

  for (const ord of [
    ...INITIAL_OUTLET_ORDERS,
    ...INITIAL_CANCELLED_AND_REFUNDS_ORDERS,
  ]) {
    if (ord.outletId !== outletId) continue;
    if (seenNos.has(ord.billNo)) continue;
    seenNos.add(ord.billNo);
    rows.push({
      id: ord.id,
      orderNo: ord.billNo,
      createdAt: ord.createdAt,
      customerName: ord.customerName,
      customerPhone: ord.customerPhone,
      orderType: mapChannelToOrderType(ord.channel),
      tableOrRef: ord.tableOrRef,
      itemsCount: ord.itemsCount,
      itemsSummary: ord.itemsSummary,
      subtotal: ord.subtotal,
      tax: ord.tax,
      discount: ord.discount,
      total: ord.total,
      paymentMode: ord.paymentMode,
      status: ord.status,
    });
  }

  for (const onl of INITIAL_ONLINE_ORDERS) {
    if (onl.outletId !== outletId) continue;
    if (seenNos.has(onl.orderNo)) continue;
    seenNos.add(onl.orderNo);
    const derivedType =
      onl.orderType === 'Pick Up'
        ? 'Takeaway'
        : mapChannelToOrderType(onl.aggregator);
    const estSub = Math.round(onl.total / 1.05);
    rows.push({
      id: onl.id,
      orderNo: onl.orderNo,
      createdAt: onl.createdAt,
      customerName: onl.customerName,
      customerPhone: onl.customerPhone,
      orderType: derivedType,
      tableOrRef: `${onl.aggregator} • ${onl.riderName}`,
      itemsCount: Math.max(1, onl.itemsSummary.split(',').length),
      itemsSummary: onl.itemsSummary,
      subtotal: estSub,
      tax: onl.total - estSub,
      discount: 0,
      total: onl.total,
      paymentMode: onl.paymentType,
      status: onl.status,
    });
  }

  return rows;
}

/* -------------------------------------------------------------------------- */
/* 1. CUSTOMER LIST VIEW (Full Details + Customer Order History Modal)        */
/* -------------------------------------------------------------------------- */

interface CustomerListViewProps {
  outletId: SpecificOutletId;
  outletName: string;
  customers: OutletCustomerRecord[];
}

export const CustomerListView: React.FC<CustomerListViewProps> = ({
  outletId,
  outletName,
  customers,
}) => {
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<
    'All' | 'Gold' | 'Silver' | 'Regular'
  >('All');
  const [selectedCustomer, setSelectedCustomer] =
    useState<OutletCustomerRecord | null>(null);

  const allOutletOrders = useMemo(
    () => buildUnifiedOutletPastOrders(outletId),
    [outletId]
  );

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (tierFilter !== 'All' && c.loyaltyTier !== tierFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.phone.toLowerCase().includes(q) &&
        !(c.email ?? '').toLowerCase().includes(q) &&
        !c.favoriteDish.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [customers, search, tierFilter]);

  const getCustomerPastOrders = (cust: OutletCustomerRecord) => {
    const cleanPhone = cust.phone.replace(/\s+/g, '');
    const cleanName = cust.name.trim().toLowerCase();
    return allOutletOrders.filter(
      (ord) =>
        (cleanPhone && ord.customerPhone.replace(/\s+/g, '') === cleanPhone) ||
        ord.customerName.trim().toLowerCase() === cleanName
    );
  };

  return (
    <div className="space-y-4">
      {/* Search + Loyalty Tier Bar */}
      <div className="jevan-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, phone, email, dish..."
            className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Gold', 'Silver', 'Regular'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setTierFilter(tier)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tierFilter === tier
                  ? 'jevan-btn-primary'
                  : 'jevan-btn-glass text-[#5A4B46]'
              }`}
            >
              {tier === 'All' ? `All (${customers.length})` : tier}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Cards with Rich Details & History Action */}
      {filteredCustomers.length === 0 ? (
        <div className="jevan-card p-8 text-center text-xs text-[#7F6F69]">
          No customers match your filter for {outletName}.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCustomers.map((c) => {
            const matchedOrders = getCustomerPastOrders(c);
            const avgOrderVal =
              c.visits > 0 ? Math.round(c.totalSpent / c.visits) : c.totalSpent;

            return (
              <div
                key={c.id}
                onClick={() => setSelectedCustomer(c)}
                className="jevan-card p-4 space-y-3 cursor-pointer hover:border-[#681D1C]/35 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#1F1210]">
                        {c.name}
                      </h3>
                      <span className="rounded-full bg-[#F7EAE0] px-2.5 py-0.5 text-[10.5px] font-bold text-[#681D1C]">
                        {c.loyaltyTier}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5A4B46]">
                      <Phone className="h-3 w-3 text-[#7F6F69]" />
                      {c.phone}
                    </p>
                    {c.email && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#7F6F69]">
                        <Mail className="h-3 w-3" />
                        {c.email}
                      </p>
                    )}
                    {c.address && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#7F6F69]">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{c.address}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCustomer(c);
                    }}
                    className="jevan-btn-glass shrink-0 inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-[#681D1C] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Full Details
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#681D1C]/10 bg-[#FAF6F0]/75 p-2.5 text-xs">
                  <div>
                    <p className="text-[10px] uppercase text-[#7F6F69]">
                      Visits
                    </p>
                    <p className="font-bold text-[#1F1210]">{c.visits}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#7F6F69]">
                      Avg Order
                    </p>
                    <p className="font-bold text-[#1F1210] tabular-nums">
                      {formatINR(avgOrderVal)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#7F6F69]">
                      Total Spend
                    </p>
                    <p className="font-bold text-[#681D1C] tabular-nums">
                      {formatINR(c.totalSpent)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#681D1C]/10 pt-2 text-[11px] text-[#5A4B46]">
                  <span>
                    Favorite: <strong>{c.favoriteDish}</strong>
                  </span>
                  <span>
                    Last Visit: <strong>{c.lastVisit}</strong> •{' '}
                    <span className="font-semibold text-[#681D1C]">
                      {matchedOrders.length} recent bill
                      {matchedOrders.length === 1 ? '' : 's'}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Customer Details & Order History Modal */}
      {selectedCustomer && (() => {
        const custOrders = getCustomerPastOrders(selectedCustomer);
        const avgOrder =
          selectedCustomer.visits > 0
            ? Math.round(selectedCustomer.totalSpent / selectedCustomer.visits)
            : selectedCustomer.totalSpent;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
            onClick={() => setSelectedCustomer(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="jevan-glass-popover w-full max-w-2xl overflow-hidden rounded-2xl shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#EFE7DC]/80 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-[#681D1C]" />
                  <h2 className="font-display text-base font-bold text-[#1F1210]">
                    Customer Profile &amp; History — {selectedCustomer.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="rounded-lg p-1 text-[#5A4B46] hover:bg-[#681D1C]/10 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs max-h-[76vh] overflow-y-auto">
                {/* Complete Customer Contact & Preference Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="rounded-xl border border-[#681D1C]/12 bg-white p-4 space-y-1.5">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#7F6F69]">
                      CONTACT &amp; PROFILE DETAILS
                    </p>
                    <p className="text-sm font-bold text-[#1F1210]">
                      {selectedCustomer.name}{' '}
                      <span className="ml-1 rounded-full bg-[#F7EAE0] px-2 py-0.5 text-[10px] font-bold text-[#681D1C]">
                        {selectedCustomer.loyaltyTier}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5 text-[#5A4B46]">
                      <Phone className="h-3.5 w-3.5 text-[#7F6F69]" />
                      {selectedCustomer.phone}
                    </p>
                    <p className="flex items-center gap-1.5 text-[#5A4B46]">
                      <Mail className="h-3.5 w-3.5 text-[#7F6F69]" />
                      {selectedCustomer.email ?? 'Not provided'}
                    </p>
                    <p className="flex items-center gap-1.5 text-[#5A4B46]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#7F6F69]" />
                      {selectedCustomer.address ?? outletName}
                    </p>
                    <p className="flex items-center gap-1.5 text-[#5A4B46]">
                      <Calendar className="h-3.5 w-3.5 text-[#7F6F69]" />
                      Member Since:{' '}
                      <strong>{selectedCustomer.joinedDate ?? '2026'}</strong>
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#681D1C]/12 bg-white p-4 space-y-2">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#7F6F69]">
                      SPEND, PREFERENCES &amp; FEEDBACK
                    </p>
                    <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#FAF6F0] p-2.5">
                      <div>
                        <p className="text-[10px] text-[#7F6F69]">Visits</p>
                        <p className="font-bold text-[#1F1210]">
                          {selectedCustomer.visits}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#7F6F69]">Avg Bill</p>
                        <p className="font-bold text-[#1F1210] tabular-nums">
                          {formatINR(avgOrder)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#7F6F69]">Total Spend</p>
                        <p className="font-bold text-[#681D1C] tabular-nums">
                          {formatINR(selectedCustomer.totalSpent)}
                        </p>
                      </div>
                    </div>
                    <p className="text-[#5A4B46]">
                      Favorite Dish:{' '}
                      <strong className="text-[#1F1210]">
                        {selectedCustomer.favoriteDish}
                      </strong>
                    </p>
                    <p className="text-[#5A4B46]">
                      Preferred Channel:{' '}
                      <strong className="text-[#1F1210]">
                        {selectedCustomer.preferredChannel ?? 'Dine In'}
                      </strong>
                    </p>
                    {selectedCustomer.dietaryNotes && (
                      <p className="text-[#5A4B46]">
                        Dietary Notes:{' '}
                        <span className="italic text-[#1F1210]">
                          {selectedCustomer.dietaryNotes}
                        </span>
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 text-[11px] text-[#B45309]">
                      <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                      <strong>
                        {selectedCustomer.feedbackRating ?? 5}.0
                      </strong>
                      <span className="text-[#5A4B46] truncate">
                        &ldquo;{selectedCustomer.feedbackComment}&rdquo;
                      </span>
                    </div>
                  </div>
                </div>

                {/* Customer's Past Orders Table */}
                <div className="rounded-xl border border-[#681D1C]/12 bg-white overflow-hidden">
                  <div className="border-b border-[#681D1C]/10 bg-[#FAF6F0] px-4 py-2.5 flex items-center justify-between">
                    <p className="font-bold text-[#1F1210]">
                      Customer Past Orders ({custOrders.length} matched records)
                    </p>
                    <span className="text-[11px] text-[#7F6F69]">
                      Last Visit: {selectedCustomer.lastVisit}
                    </span>
                  </div>
                  {custOrders.length === 0 ? (
                    <div className="p-4 text-center text-[#7F6F69]">
                      No itemized recent bills linked to{' '}
                      {selectedCustomer.phone} in current session log (Lifetime
                      visits: {selectedCustomer.visits}).
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#681D1C]/10 bg-[#EFE7DC]/55 text-[10.5px] font-bold uppercase text-[#5A4B46]">
                            <th className="px-3 py-2">Order No</th>
                            <th className="px-3 py-2">Order Type</th>
                            <th className="px-3 py-2">Items</th>
                            <th className="px-3 py-2">Date</th>
                            <th className="px-3 py-2 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#681D1C]/10">
                          {custOrders.map((ord) => (
                            <tr key={ord.id}>
                              <td className="px-3 py-2 font-mono font-bold text-[#681D1C]">
                                {ord.orderNo}
                              </td>
                              <td className="px-3 py-2">
                                <span
                                  className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                    ORDER_TYPE_STYLES[ord.orderType]
                                  }`}
                                >
                                  {ord.orderType}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-[#5A4B46] max-w-[200px] truncate">
                                {ord.itemsSummary}
                              </td>
                              <td className="px-3 py-2 text-[#7F6F69]">
                                {ord.createdAt}
                              </td>
                              <td className="px-3 py-2 text-right font-bold tabular-nums">
                                {formatINR(ord.total)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-[#681D1C]/12 px-5 py-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="jevan-btn-glass rounded-xl px-4 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. CUSTOMER HISTORY VIEW (All Past Orders + Order Type Filter & Badges)    */
/* -------------------------------------------------------------------------- */

interface CustomerHistoryViewProps {
  outletId: SpecificOutletId;
  outletName: string;
}

const ALL_ORDER_TYPES: ('All' | UnifiedOrderType)[] = [
  'All',
  'Dine In',
  'Takeaway',
  'Delivery',
  'Zomato',
  'Swiggy',
  'Direct Online',
];

export const CustomerHistoryView: React.FC<CustomerHistoryViewProps> = ({
  outletId,
  outletName,
}) => {
  const [orderTypeFilter, setOrderTypeFilter] = useState<
    'All' | UnifiedOrderType
  >('All');
  const [search, setSearch] = useState('');
  const [detailOrder, setDetailOrder] = useState<UnifiedPastOrder | null>(null);

  const allOrders = useMemo(
    () => buildUnifiedOutletPastOrders(outletId),
    [outletId]
  );

  const typeCounts = useMemo(() => {
    const map: Record<'All' | UnifiedOrderType, number> = {
      All: allOrders.length,
      'Dine In': 0,
      Takeaway: 0,
      Delivery: 0,
      Zomato: 0,
      Swiggy: 0,
      'Direct Online': 0,
    };
    for (const o of allOrders) {
      map[o.orderType] += 1;
    }
    return map;
  }, [allOrders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allOrders.filter((ord) => {
      if (orderTypeFilter !== 'All' && ord.orderType !== orderTypeFilter) {
        return false;
      }
      if (
        q &&
        !ord.customerName.toLowerCase().includes(q) &&
        !ord.customerPhone.toLowerCase().includes(q) &&
        !ord.orderNo.toLowerCase().includes(q) &&
        !ord.itemsSummary.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allOrders, orderTypeFilter, search]);

  return (
    <div className="space-y-4">
      {/* Filters: Order Type Pills + Search */}
      <div className="jevan-card p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bill no, customer, phone or dish..."
              className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
            />
          </div>

          <span className="text-xs font-semibold text-[#5A4B46]">
            Showing <strong>{filteredOrders.length}</strong> past orders for{' '}
            <strong>{outletName}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {ALL_ORDER_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setOrderTypeFilter(t)}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                orderTypeFilter === t
                  ? 'jevan-btn-primary'
                  : 'jevan-btn-glass text-[#5A4B46]'
              }`}
            >
              {t === 'Dine In' && <Utensils className="h-3 w-3" />}
              {t === 'Takeaway' && <ShoppingBag className="h-3 w-3" />}
              <span>
                {t === 'All' ? 'All Orders' : t} ({typeCounts[t]})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* All Past Orders Table */}
      <div className="jevan-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">Order / Bill No</th>
                <th className="px-3 py-3">Customer Details</th>
                <th className="px-3 py-3">Order Type</th>
                <th className="px-3 py-3">Items Ordered</th>
                <th className="px-3 py-3">Payment &amp; Status</th>
                <th className="px-3 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-[#7F6F69]"
                  >
                    No past orders found for the selected Order Type &amp; search
                    in {outletName}.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#FBF7F1]/80 align-top">
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-[#681D1C]">
                        {ord.orderNo}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-[#7F6F69]">
                        <Clock className="h-3 w-3" />
                        {ord.createdAt}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-bold text-[#1F1210]">
                        {ord.customerName}
                      </p>
                      <p className="text-[11px] text-[#5A4B46]">
                        {ord.customerPhone}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          ORDER_TYPE_STYLES[ord.orderType]
                        }`}
                      >
                        {ord.orderType}
                      </span>
                      <p className="mt-0.5 text-[10.5px] text-[#7F6F69]">
                        {ord.tableOrRef}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-[#5A4B46] max-w-[240px]">
                      <p className="font-semibold text-[#1F1210]">
                        {ord.itemsCount} item(s)
                      </p>
                      <p className="text-[11px] truncate">{ord.itemsSummary}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-[#1F1210]">
                        {ord.paymentMode}
                      </p>
                      <span
                        className={`mt-0.5 inline-block rounded-full px-2 py-0.2 text-[10px] font-bold ${
                          ord.status === 'Cancelled'
                            ? 'bg-[#FEE2E2] text-[#DC4545]'
                            : ord.status === 'Due'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#E6F6EE] text-[#15965B]'
                        }`}
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums text-[#1F1210]">
                      {formatINR(ord.total)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDetailOrder(ord)}
                        className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {detailOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setDetailOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#681D1C]">
                    {detailOrder.orderNo}
                  </span>
                  <span
                    className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                      ORDER_TYPE_STYLES[detailOrder.orderType]
                    }`}
                  >
                    {detailOrder.orderType}
                  </span>
                </div>
                <h2 className="mt-1 font-display text-base font-bold text-[#1F1210]">
                  {detailOrder.customerName}
                </h2>
                <p className="text-[#5A4B46]">
                  {detailOrder.customerPhone} • {detailOrder.createdAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-[#681D1C]/12 bg-white p-3.5 space-y-1.5">
              <p className="text-[10.5px] font-bold uppercase text-[#7F6F69]">
                ORDERED ITEMS ({detailOrder.tableOrRef})
              </p>
              <p className="font-semibold text-[#1F1210]">
                {detailOrder.itemsSummary}
              </p>
            </div>

            <div className="jevan-glass-subtle rounded-xl p-3.5 space-y-1.5">
              <div className="flex justify-between text-[#5A4B46]">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  {formatINR(detailOrder.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#5A4B46]">
                <span>GST</span>
                <span className="tabular-nums">
                  {formatINR(detailOrder.tax)}
                </span>
              </div>
              <div className="flex justify-between text-[#15965B]">
                <span>Discount</span>
                <span className="tabular-nums">
                  -{formatINR(detailOrder.discount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#681D1C]/10 pt-1.5 font-bold text-sm text-[#1F1210]">
                <span>Grand Total ({detailOrder.paymentMode})</span>
                <span className="text-[#681D1C] tabular-nums">
                  {formatINR(detailOrder.total)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
