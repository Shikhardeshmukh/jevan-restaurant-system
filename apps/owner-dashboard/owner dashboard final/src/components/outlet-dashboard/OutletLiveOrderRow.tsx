import React from 'react';
import {
  Activity,
  AlarmClock,
  ArrowUpRight,
  CheckCircle2,
  ChefHat,
  Flame,
  ListChecks,
  XCircle,
} from 'lucide-react';
import { OutletNavRoute } from '../../data/outletOperationsData';
import { LiveOrderStatusOverview } from '../../services/outletDashboardService';
import { DateFilterDropdown, DateFilterValue } from '../DateFilterDropdown';

interface OutletLiveOrderRowProps {
  liveOrders: LiveOrderStatusOverview;
  filter: DateFilterValue;
  onFilterChange: (next: DateFilterValue) => void;
  onNavigateOutlet: (route: OutletNavRoute) => void;
  hideDateFilter?: boolean;
}

export const OutletLiveOrderRow: React.FC<OutletLiveOrderRowProps> = ({
  liveOrders,
  filter,
  onFilterChange,
  onNavigateOutlet,
  hideDateFilter = false,
}) => {
  const statusTiles: {
    key: string;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
    badgeClass: string;
    dotClass: string;
    route: OutletNavRoute;
    hint: string;
  }[] = [
    {
      key: 'new',
      label: 'New Orders',
      count: liveOrders.newOrders,
      icon: Flame,
      badgeClass: 'bg-[#FEE2E2]/80 text-[#DC4545]',
      dotClass: 'bg-[#DC4545]',
      route: 'outlet-kds-system',
      hint: 'Awaiting kitchen accept',
    },
    {
      key: 'preparing',
      label: 'Preparing',
      count: liveOrders.preparing,
      icon: Activity,
      badgeClass: 'bg-[#FEF3C7]/90 text-[#B45309]',
      dotClass: 'bg-[#F59E0B]',
      route: 'outlet-kds-system',
      hint: 'Active on KDS stations',
    },
    {
      key: 'ready',
      label: 'Ready',
      count: liveOrders.ready,
      icon: ChefHat,
      badgeClass: 'bg-[#E6F6EE]/90 text-[#15965B]',
      dotClass: 'bg-[#15965B]',
      route: 'outlet-kds-system',
      hint: 'Ready for table / pickup',
    },
    {
      key: 'completed',
      label: 'Completed',
      count: liveOrders.completed,
      icon: CheckCircle2,
      badgeClass: 'bg-[#F7EAE0] text-[#681D1C]',
      dotClass: 'bg-[#681D1C]',
      route: 'outlet-kds-history',
      hint: 'Served in selected period',
    },
    {
      key: 'cancelled',
      label: 'Cancelled',
      count: liveOrders.cancelled,
      icon: XCircle,
      badgeClass: 'bg-[#F3ECE2] text-[#5A4B46]',
      dotClass: 'bg-[#7F6F69]',
      route: 'outlet-pos-cancelled-orders',
      hint: 'Voided / cancelled bills',
    },
    {
      key: 'delayed',
      label: 'Delayed',
      count: liveOrders.delayed,
      icon: AlarmClock,
      badgeClass:
        liveOrders.delayed > 0
          ? 'bg-[#FEE2E2] text-[#DC4545]'
          : 'bg-[#F3ECE2] text-[#5A4B46]',
      dotClass: liveOrders.delayed > 0 ? 'bg-[#DC4545]' : 'bg-[#15965B]',
      route: 'outlet-pos-live-orders',
      hint: `>${liveOrders.delayedSlaMinutes} mins SLA breach`,
    },
  ];

  return (
    <section className="jevan-card p-4 sm:p-5" aria-label="Live Order Overview">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#681D1C]/10">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-[#681D1C]" />
            Live Order Overview
          </h2>
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#15965B]"
            title={
              liveOrders.realtimeMode === 'supabase-realtime'
                ? 'Connected to Supabase Realtime'
                : 'Synced with local outlet telemetry (Supabase Realtime pending setup)'
            }
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#15965B]" />
            {liveOrders.realtimeMode === 'supabase-realtime'
              ? 'Realtime Live'
              : 'Live Sync'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!hideDateFilter && (
            <DateFilterDropdown
              value={filter}
              onChange={onFilterChange}
              ariaLabel="Filter live orders by date"
              compact
            />
          )}
          <button
            type="button"
            onClick={() => onNavigateOutlet('outlet-pos-live-orders')}
            className="jevan-btn-glass inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#681D1C] cursor-pointer"
          >
            <span>View All Orders</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {statusTiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.key}
              type="button"
              onClick={() => onNavigateOutlet(tile.route)}
              className="jevan-glass-subtle group flex flex-col justify-between rounded-2xl p-3.5 text-left transition-all hover:border-[#681D1C]/30 hover:bg-white/90 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${tile.badgeClass}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className={`h-2 w-2 rounded-full ${tile.dotClass}`} />
              </div>

              <div className="mt-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                  {tile.label}
                </p>
                <p className="mt-0.5 font-display text-2xl font-extrabold tabular-nums text-[#1F1210]">
                  {tile.count.toLocaleString('en-IN')}
                </p>
                <p className="mt-0.5 truncate text-[10.5px] text-[#7F6F69]">
                  {tile.hint}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
