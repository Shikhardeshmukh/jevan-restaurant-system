import React from 'react';
import {
  Utensils,
  ShoppingBag,
  Truck,
  ClipboardList,
  ArrowUpRight,
  Clock3,
  Flame,
  MapPin,
  ChevronDown,
} from 'lucide-react';
import { LiveOrderMetrics, OUTLETS, OutletId } from '../data/dashboardData';
import { formatINR } from '../utils/format';
import { DateFilterDropdown, DateFilterValue } from './DateFilterDropdown';

interface LiveOrderSummaryProps {
  metrics: LiveOrderMetrics;
  selectedOutlet: OutletId;
  onSelectOutlet: (outletId: OutletId) => void;
  onViewAllOrders: () => void;
  dateFilter?: DateFilterValue;
  onDateFilterChange?: (next: DateFilterValue) => void;
}

export const LiveOrderSummary: React.FC<LiveOrderSummaryProps> = ({
  metrics,
  selectedOutlet,
  onSelectOutlet,
  onViewAllOrders,
  dateFilter,
  onDateFilterChange,
}) => {
  const categories = [
    {
      label: 'DINE IN',
      count: metrics.dineIn,
      icon: Utensils,
      dotColor: 'bg-[#15965B]',
      statusText: 'Active Tables',
    },
    {
      label: 'PICK UP',
      count: metrics.pickUp,
      icon: ShoppingBag,
      dotColor: 'bg-[#F59E0B]',
      statusText: 'Counter Queue',
    },
    {
      label: 'DELIVERY',
      count: metrics.delivery,
      icon: Truck,
      dotColor: 'bg-[#15965B]',
      statusText: 'Dispatch Live',
    },
    {
      label: 'TOTAL ORDERS',
      count: metrics.totalOrders,
      icon: ClipboardList,
      dotColor: 'bg-[#681D1C]',
      statusText: 'All Channels',
    },
  ];

  return (
    <section className="jevan-card flex flex-1 flex-col justify-between p-4 sm:p-5">
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#681D1C]/10">
        <div>
          <h2 className="font-display text-[15px] font-bold text-[#2B1B18]">
            Live Order Summary
          </h2>
          <p className="mt-0.5 text-xs text-[#756560]">
            Real-time channel distribution &amp; kitchen progress
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dateFilter && onDateFilterChange && (
            <DateFilterDropdown
              value={dateFilter}
              onChange={onDateFilterChange}
              ariaLabel="Filter live order summary by date"
              compact
            />
          )}

          {/* Outlet Selector on Live Order Summary */}
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#681D1C]" />
            <select
              aria-label="Filter live order summary by outlet"
              value={selectedOutlet}
              onChange={(e) => onSelectOutlet(e.target.value as OutletId)}
              className="jevan-btn-glass h-8 appearance-none rounded-xl pl-8 pr-7 text-xs font-semibold text-[#1F1210] focus:outline-none cursor-pointer"
            >
              <option value="all">All Outlets</option>
              {OUTLETS.map((outlet) => (
                <option key={outlet.id} value={outlet.id}>
                  {outlet.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
          </div>

          <button
            type="button"
            onClick={onViewAllOrders}
            className="jevan-btn-glass inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#681D1C] cursor-pointer"
          >
            <span>View All Orders</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 4 Order Categories */}
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#681D1C]/10 py-3.5">
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <div
              key={cat.label}
              className="flex flex-col items-center justify-center px-3 py-3 sm:py-1 text-center"
            >
              <div className="jevan-glass-warm mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl text-[#681D1C]">
                <Icon className="h-5 w-5" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${cat.dotColor}`} />
                <span className="text-[11px] font-bold tracking-wider text-[#756560]">
                  {cat.label}
                </span>
              </div>
              <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#2B1B18]">
                {cat.count}
              </p>
              <p className="mt-0.5 text-[11px] text-[#A39690]">{cat.statusText}</p>
            </div>
          );
        })}
      </div>

      {/* Running Orders & Pending Orders Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        {/* RUNNING ORDERS */}
        <div className="jevan-glass-subtle rounded-2xl p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#681D1C]/10">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6F6EE]/90 border border-white/70 text-[#15965B]">
                <Flame className="h-4 w-4" />
              </span>
              <span className="text-xs font-bold tracking-wider text-[#2B1B18]">
                RUNNING ORDERS
              </span>
            </div>
            <span className="rounded-full bg-[#15965B]/15 px-2 py-0.5 text-[11px] font-semibold text-[#15965B]">
              {metrics.running.totalOrders} Active
            </span>
          </div>

          <div className="mt-3 flex items-baseline justify-between">
            <div>
              <p className="text-[11px] font-medium text-[#756560]">Total Orders</p>
              <p className="font-display text-xl font-bold tabular-nums text-[#2B1B18]">
                {metrics.running.totalOrders}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-[#756560]">Total Amount</p>
              <p className="font-display text-xl font-bold tabular-nums text-[#681D1C]">
                {formatINR(metrics.running.totalAmount)}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 pt-3 border-t border-[#681D1C]/10 text-center">
            <div className="rounded-xl bg-white/70 backdrop-blur-sm px-2 py-1.5 border border-white/80">
              <p className="text-[10px] font-medium text-[#756560]">Dine In</p>
              <p className="text-sm font-bold tabular-nums text-[#2B1B18]">
                {metrics.running.dineIn}
              </p>
            </div>
            <div className="rounded-xl bg-white/70 backdrop-blur-sm px-2 py-1.5 border border-white/80">
              <p className="text-[10px] font-medium text-[#756560]">Pick Up</p>
              <p className="text-sm font-bold tabular-nums text-[#2B1B18]">
                {metrics.running.pickUp}
              </p>
            </div>
            <div className="rounded-xl bg-white/70 backdrop-blur-sm px-2 py-1.5 border border-white/80">
              <p className="text-[10px] font-medium text-[#756560]">Delivery</p>
              <p className="text-sm font-bold tabular-nums text-[#2B1B18]">
                {metrics.running.delivery}
              </p>
            </div>
          </div>
        </div>

        {/* PENDING ORDERS */}
        <div className="jevan-glass-subtle rounded-2xl p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#681D1C]/10">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FEF3C7]/90 border border-white/70 text-[#B45309]">
                <Clock3 className="h-4 w-4" />
              </span>
              <span className="text-xs font-bold tracking-wider text-[#2B1B18]">
                PENDING ORDERS
              </span>
            </div>
            <span className="rounded-full bg-[#F59E0B]/15 px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
              {metrics.pending.totalOrders} In Queue
            </span>
          </div>

          <div className="mt-3 flex items-baseline justify-between">
            <div>
              <p className="text-[11px] font-medium text-[#756560]">Total Orders</p>
              <p className="font-display text-xl font-bold tabular-nums text-[#2B1B18]">
                {metrics.pending.totalOrders}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-[#756560]">Total Amount</p>
              <p className="font-display text-xl font-bold tabular-nums text-[#681D1C]">
                {formatINR(metrics.pending.totalAmount)}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 pt-3 border-t border-[#681D1C]/10 text-center">
            <div className="rounded-xl bg-white/70 backdrop-blur-sm px-1.5 py-1.5 border border-white/80">
              <p className="truncate text-[10px] font-medium text-[#756560]" title="In Preparation">
                In Prep
              </p>
              <p className="text-sm font-bold tabular-nums text-[#2B1B18]">
                {metrics.pending.inPreparation}
              </p>
            </div>
            <div className="rounded-xl bg-white/70 backdrop-blur-sm px-1.5 py-1.5 border border-white/80">
              <p className="truncate text-[10px] font-medium text-[#756560]" title="Waiting For Pickup">
                Wait Pickup
              </p>
              <p className="text-sm font-bold tabular-nums text-[#2B1B18]">
                {metrics.pending.waitingForPickup}
              </p>
            </div>
            <div className="rounded-xl bg-white/70 backdrop-blur-sm px-1.5 py-1.5 border border-white/80">
              <p className="truncate text-[10px] font-medium text-[#756560]" title="Out For Delivery">
                Out Delivery
              </p>
              <p className="text-sm font-bold tabular-nums text-[#2B1B18]">
                {metrics.pending.outForDelivery}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
