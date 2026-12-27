import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  Eye,
  HelpCircle,
  LayoutGrid,
  PhoneCall,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  INITIAL_ONLINE_ORDERS,
  OUTLETS,
  OnlineAggregator,
  OnlineOrderRecord,
  OnlineOrderStatus,
  OutletId,
} from '../data/dashboardData';
import { formatIndianDecimal } from '../utils/format';

interface OnlineOrdersPageProps {
  selectedOutlet: OutletId;
}

type AggregatorTab = 'All' | OnlineAggregator;
type RecordWindow = '24h' | '48h' | '5days' | 'all';

const STATUS_PILL: Record<OnlineOrderStatus, string> = {
  Delivered: 'bg-[#15965B] text-white',
  Preparing: 'bg-[#F59E0B] text-white',
  Accepted: 'bg-[#681D1C] text-white',
  Cancelled: 'bg-[#DC4545] text-white',
};

export const OnlineOrdersPage: React.FC<OnlineOrdersPageProps> = ({
  selectedOutlet,
}) => {
  const [aggregatorTab, setAggregatorTab] = useState<AggregatorTab>('All');
  const [dateWindow, setDateWindow] = useState<'last5' | 'last24' | 'last7'>('last5');
  const [draftOutlet, setDraftOutlet] = useState<OutletId>(selectedOutlet);
  const [draftRecordType, setDraftRecordType] = useState<RecordWindow>('24h');
  const [draftStatus, setDraftStatus] = useState<'ALL' | OnlineOrderStatus>('ALL');
  const [draftOrderNo, setDraftOrderNo] = useState('');

  const [appliedFilters, setAppliedFilters] = useState<{
    outlet: OutletId;
    recordType: RecordWindow;
    status: 'ALL' | OnlineOrderStatus;
    orderNo: string;
  }>({
    outlet: selectedOutlet,
    recordType: 'all',
    status: 'ALL',
    orderNo: '',
  });

  const [helpOpen, setHelpOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<OnlineOrderRecord | null>(null);

  const filteredOrders = useMemo(() => {
    return INITIAL_ONLINE_ORDERS.filter((ord) => {
      if (aggregatorTab !== 'All' && ord.aggregator !== aggregatorTab) return false;
      const effectiveOutlet =
        appliedFilters.outlet !== 'all' ? appliedFilters.outlet : selectedOutlet;
      if (effectiveOutlet !== 'all' && ord.outletId !== effectiveOutlet) return false;
      if (appliedFilters.status !== 'ALL' && ord.status !== appliedFilters.status)
        return false;
      if (appliedFilters.recordType === '24h' && ord.recordAgeHours > 24)
        return false;
      if (appliedFilters.recordType === '48h' && ord.recordAgeHours > 48)
        return false;
      if (appliedFilters.recordType === '5days' && ord.recordAgeHours > 120)
        return false;
      if (
        appliedFilters.orderNo.trim() &&
        !ord.orderNo.toLowerCase().includes(appliedFilters.orderNo.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [aggregatorTab, appliedFilters, selectedOutlet]);

  const handleApply = () => {
    setAppliedFilters({
      outlet: draftOutlet,
      recordType: draftRecordType,
      status: draftStatus,
      orderNo: draftOrderNo,
    });
  };

  const handleShowAll = () => {
    setAggregatorTab('All');
    setDraftOutlet('all');
    setDraftRecordType('all');
    setDraftStatus('ALL');
    setDraftOrderNo('');
    setAppliedFilters({
      outlet: 'all',
      recordType: 'all',
      status: 'ALL',
      orderNo: '',
    });
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210]">
          Online Orders Activity
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <TrendingUp className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#681D1C]" />
            <select
              aria-label="Orders date window"
              value={dateWindow}
              onChange={(e) => {
                const v = e.target.value as 'last5' | 'last24' | 'last7';
                setDateWindow(v);
                setAppliedFilters((prev) => ({
                  ...prev,
                  recordType: v === 'last24' ? '24h' : 'all',
                }));
              }}
              className="jevan-btn-glass h-9.5 appearance-none rounded-xl pl-9 pr-9 text-[13px] font-semibold text-[#681D1C] focus:outline-none cursor-pointer"
            >
              <option value="last5">Last 5 Days Orders</option>
              <option value="last24">Last 24 Hrs Orders</option>
              <option value="last7">Last 7 Days Orders</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#681D1C]" />
          </div>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="jevan-btn-glass inline-flex h-9.5 items-center gap-2 rounded-xl px-3.5 text-[13px] font-semibold cursor-pointer"
          >
            <HelpCircle className="h-4 w-4 text-[#681D1C]" />
            <span>Aggregator Help Center</span>
          </button>
        </div>
      </div>

      {/* Main Card with Channel Tabs + Filter Controls + Activity Table */}
      <section className="jevan-card overflow-hidden">
        {/* Aggregator Tabs */}
        <div className="flex flex-wrap items-center border-b border-[#681D1C]/12 bg-[#F8F3EB]/60 px-4 pt-3 gap-2">
          {(
            [
              { key: 'All' as const, label: 'All', badge: null },
              {
                key: 'Zomato' as const,
                label: 'Zomato',
                badge: { text: 'zomato', cls: 'bg-[#E23744] text-white' },
              },
              {
                key: 'Swiggy' as const,
                label: 'Swiggy',
                badge: { text: 'S', cls: 'bg-[#FC8019] text-white' },
              },
              {
                key: 'Jungle Works' as const,
                label: 'Jungle Works',
                badge: { text: 'JW', cls: 'bg-[#681D1C] text-white' },
              },
            ] as const
          ).map((tab) => {
            const active = aggregatorTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setAggregatorTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-t-xl px-4 py-2.5 text-[13px] font-semibold transition-all border-b-2 cursor-pointer ${
                  active
                    ? 'border-[#681D1C] bg-white text-[#681D1C] shadow-xs'
                    : 'border-transparent text-[#5A4B46] hover:bg-white/60 hover:text-[#1F1210]'
                }`}
              >
                {tab.badge ? (
                  <span
                    className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded px-1.5 text-[10px] font-bold ${tab.badge.cls}`}
                  >
                    {tab.badge.text}
                  </span>
                ) : (
                  <LayoutGrid className="h-4 w-4 text-[#681D1C]" />
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Filter Bar */}
        <div className="border-b border-[#681D1C]/10 p-4 sm:p-5 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#1F1210] mb-1.5">
                Select Restaurant
              </label>
              <div className="relative">
                <select
                  value={draftOutlet}
                  onChange={(e) => setDraftOutlet(e.target.value as OutletId)}
                  className="jevan-btn-glass h-10 w-full appearance-none rounded-xl px-3 pr-8 text-[13px] font-medium focus:outline-none cursor-pointer"
                >
                  <option value="all">All Jevan Outlets (4)</option>
                  {OUTLETS.map((o) => (
                    <option key={o.id} value={o.id}>
                      78619 - {o.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A4B46]" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F1210] mb-1.5">
                Record Type
              </label>
              <div className="relative">
                <select
                  value={draftRecordType}
                  onChange={(e) => setDraftRecordType(e.target.value as RecordWindow)}
                  className="jevan-btn-glass h-10 w-full appearance-none rounded-xl px-3 pr-8 text-[13px] font-medium focus:outline-none cursor-pointer"
                >
                  <option value="24h">Last 24 Hrs</option>
                  <option value="48h">Last 48 Hrs</option>
                  <option value="5days">Last 5 Days</option>
                  <option value="all">All Records</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A4B46]" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F1210] mb-1.5">
                Status
              </label>
              <div className="relative">
                <select
                  value={draftStatus}
                  onChange={(e) =>
                    setDraftStatus(e.target.value as 'ALL' | OnlineOrderStatus)
                  }
                  className="jevan-btn-glass h-10 w-full appearance-none rounded-xl px-3 pr-8 text-[13px] font-medium focus:outline-none cursor-pointer"
                >
                  <option value="ALL">All</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Preparing">Preparing</option>
                  <option value="Accepted">Accepted</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A4B46]" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F1210] mb-1.5">
                Order No.
              </label>
              <input
                type="text"
                value={draftOrderNo}
                onChange={(e) => setDraftOrderNo(e.target.value)}
                placeholder="Search order number..."
                className="jevan-glass-subtle h-10 w-full rounded-xl px-3 text-[13px] text-[#1F1210] placeholder:text-[#7F6F69] focus:border-[#681D1C] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleApply}
              className="jevan-btn-primary rounded-xl px-5 py-2 text-xs font-semibold cursor-pointer"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={handleShowAll}
              className="jevan-btn-glass rounded-xl px-5 py-2 text-xs font-semibold cursor-pointer"
            >
              Show All
            </button>
          </div>
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1060px] border-collapse text-left text-xs sm:text-[13px]">
            <thead>
              <tr className="bg-[#F7EAE0]/75 border-b border-[#681D1C]/12 text-[#1F1210] font-bold">
                <th className="px-4 py-3.5">Order No.</th>
                <th className="px-4 py-3.5">
                  <div>Outlet Name</div>
                  <div className="text-[11px] font-semibold text-[#681D1C]">
                    Order From
                  </div>
                </th>
                <th className="px-4 py-3.5">
                  <div>Order Type</div>
                  <div className="text-[11px] font-semibold text-[#681D1C]">
                    Rider Details
                  </div>
                </th>
                <th className="px-4 py-3.5">Customer Details</th>
                <th className="px-3 py-3.5">OTP</th>
                <th className="px-4 py-3.5">Date Time</th>
                <th className="bg-[#E6F6EE]/80 px-4 py-3.5 text-center">Total</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-sm text-[#5A4B46]">
                    No online orders match your selected filters. Click &ldquo;Show All&rdquo; to reset.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => {
                  const outletName =
                    OUTLETS.find((o) => o.id === ord.outletId)?.name ?? ord.outletId;
                  return (
                    <tr
                      key={ord.id}
                      className="transition-colors hover:bg-[#F8F3EB]/70 align-top"
                    >
                      <td className="px-4 py-3.5 font-medium text-[#1F1210]">
                        <div className="font-mono text-xs font-semibold">
                          {ord.orderNo}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#5A4B46]">
                          ({ord.paymentType})
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#1F1210]">
                          Jevan Family Restaurant
                        </div>
                        <div className="text-[11px] text-[#5A4B46]">
                          ({outletName})
                        </div>
                        <span className="mt-1 inline-block text-xs font-semibold text-[#681D1C]">
                          {ord.aggregator}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#1F1210]">
                          {ord.orderType}
                        </div>
                        <div className="my-1 border-t border-dashed border-[#681D1C]/20" />
                        <div className="text-xs font-semibold text-[#681D1C]">
                          {ord.riderName}
                        </div>
                        <div className="text-[11px] text-[#5A4B46]">
                          {ord.riderPhone}
                        </div>
                        <div className="text-[11px] font-bold text-[#15965B]">
                          {ord.riderState}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#1F1210]">
                          {ord.customerName}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#5A4B46]">
                          {ord.customerPhone}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 font-mono font-bold text-[#1F1210]">
                        {ord.otp}
                      </td>

                      <td className="px-4 py-3.5 text-[11.5px] leading-relaxed text-[#3A2925] whitespace-nowrap">
                        <div>Created : {ord.createdAt}</div>
                        <div>Received : {ord.receivedAt}</div>
                        <div>Accepted : {ord.acceptedAt}</div>
                        <div>Updated : {ord.updatedAt}</div>
                      </td>

                      <td className="bg-[#E6F6EE]/65 px-4 py-3.5 text-center font-display text-sm font-bold tabular-nums text-[#1F1210]">
                        {formatIndianDecimal(ord.total)}
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold shadow-xs ${
                            STATUS_PILL[ord.status]
                          }`}
                        >
                          {ord.status}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#681D1C] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Aggregator Help Center Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setHelpOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="jevan-glass-popover w-full max-w-lg rounded-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 pb-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-[#681D1C]" />
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Aggregator Help Center
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              {[
                { name: 'Zomato Partner Desk', phone: '+91 800-103-7890', status: 'API Webhook Healthy' },
                { name: 'Swiggy Partner Support', phone: '+91 800-208-9944', status: 'Order Relay Connected' },
                { name: 'Jungle Works Direct', phone: '+91 172-402-5511', status: 'Sync Active' },
              ].map((s) => (
                <div
                  key={s.name}
                  className="jevan-glass-subtle flex items-center justify-between rounded-xl p-3.5"
                >
                  <div>
                    <p className="font-semibold text-[#1F1210]">{s.name}</p>
                    <p className="text-xs text-[#15965B] font-medium">{s.status}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#681D1C]">
                    <PhoneCall className="h-3.5 w-3.5" />
                    {s.phone}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setSelectedOrder(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#681D1C]/12 pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-[#681D1C]">
                  #{selectedOrder.orderNo}
                </p>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  {selectedOrder.aggregator} • {selectedOrder.orderType}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="jevan-glass-subtle rounded-xl p-3.5 space-y-1.5 text-xs">
              <p>
                <span className="font-semibold text-[#1F1210]">Customer:</span>{' '}
                {selectedOrder.customerName} ({selectedOrder.customerPhone})
              </p>
              <p>
                <span className="font-semibold text-[#1F1210]">Rider:</span>{' '}
                {selectedOrder.riderName} ({selectedOrder.riderPhone})
              </p>
              <p>
                <span className="font-semibold text-[#1F1210]">Items:</span>{' '}
                {selectedOrder.itemsSummary}
              </p>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="font-display text-lg font-bold tabular-nums text-[#681D1C]">
                Total: ₹ {formatIndianDecimal(selectedOrder.total)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
