import React, { useMemo, useState } from 'react';
import {
  ChefHat,
  ChevronDown,
  ChevronUp,
  Clock,
  RotateCw,
  ShoppingBag,
  TrendingUp,
  Truck,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import {
  OUTLETS,
  OutletId,
  RUNNING_TABLES,
  RunningTableItem,
  getLiveOrderMetrics,
} from '../data/dashboardData';
import { formatIndianDecimal } from '../utils/format';

interface LiveOrdersPageProps {
  selectedOutlet: OutletId;
  onRefreshToast: () => void;
}

type LiveTab = 'running-orders' | 'running-tables';

export const LiveOrdersPage: React.FC<LiveOrdersPageProps> = ({
  selectedOutlet,
  onRefreshToast,
}) => {
  const [activeTab, setActiveTab] = useState<LiveTab>('running-orders');
  const [refreshing, setRefreshing] = useState(false);
  const [accordionOpen, setAccordionOpen] = useState(true);
  const [selectedTable, setSelectedTable] = useState<RunningTableItem | null>(null);

  const metrics = getLiveOrderMetrics(selectedOutlet, 'today');

  const visibleTables = useMemo(() => {
    return selectedOutlet === 'all'
      ? RUNNING_TABLES
      : RUNNING_TABLES.filter((t) => t.outletId === selectedOutlet);
  }, [selectedOutlet]);

  const totalTableRevenue = useMemo(
    () => visibleTables.reduce((sum, t) => sum + t.amount, 0),
    [visibleTables]
  );

  // Proportional channel & stage amounts derived from live metrics
  const runningTotalOrders = Math.max(1, metrics.running.totalOrders);
  const runningDineInAmt = Math.round(
    (metrics.running.dineIn / runningTotalOrders) * metrics.running.totalAmount
  );
  const runningPickUpAmt = Math.round(
    (metrics.running.pickUp / runningTotalOrders) * metrics.running.totalAmount
  );
  const runningDeliveryAmt = Math.max(
    0,
    metrics.running.totalAmount - runningDineInAmt - runningPickUpAmt
  );

  const pendingTotalOrders = Math.max(1, metrics.pending.totalOrders);
  const pendingPrepAmt = Math.round(
    (metrics.pending.inPreparation / pendingTotalOrders) * metrics.pending.totalAmount
  );
  const pendingWaitAmt = Math.round(
    (metrics.pending.waitingForPickup / pendingTotalOrders) *
      metrics.pending.totalAmount
  );
  const pendingOutAmt = Math.max(
    0,
    metrics.pending.totalAmount - pendingPrepAmt - pendingWaitAmt
  );

  const handleRefresh = () => {
    setRefreshing(true);
    onRefreshToast();
    window.setTimeout(() => setRefreshing(false), 600);
  };

  const outletHeading =
    selectedOutlet === 'all'
      ? 'Jevan Family Restaurant'
      : `Jevan Family Restaurant — ${
          OUTLETS.find((o) => o.id === selectedOutlet)?.name ?? ''
        }`;

  return (
    <div className="space-y-5">
      {/* Page Header: Title + Tabs (Running Orders | Running Tables) + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210]">
            Live Orders
          </h1>

          <div
            className="jevan-glass-subtle inline-flex items-center rounded-xl p-1"
            role="tablist"
            aria-label="Live order views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'running-orders'}
              onClick={() => setActiveTab('running-orders')}
              className={`rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-all cursor-pointer ${
                activeTab === 'running-orders'
                  ? 'jevan-btn-primary'
                  : 'text-[#5A4B46] hover:bg-white/70 hover:text-[#1F1210]'
              }`}
            >
              Running Orders
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'running-tables'}
              onClick={() => setActiveTab('running-tables')}
              className={`rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-all cursor-pointer ${
                activeTab === 'running-tables'
                  ? 'jevan-btn-primary'
                  : 'text-[#5A4B46] hover:bg-white/70 hover:text-[#1F1210]'
              }`}
            >
              Running Tables
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          className="jevan-btn-glass inline-flex h-9.5 items-center gap-2 rounded-xl px-3.5 text-[13px] font-semibold cursor-pointer"
        >
          <RotateCw
            className={`h-4 w-4 text-[#681D1C] transition-transform duration-500 ${
              refreshing ? 'animate-spin' : ''
            }`}
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* TAB 1: RUNNING ORDERS */}
      {activeTab === 'running-orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Running Orders Card */}
          <section className="jevan-card p-5 sm:p-6">
            <div className="flex items-center gap-2.5 pb-4">
              <span className="h-2.5 w-2.5 rounded-full bg-[#681D1C]" />
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Running Orders
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="jevan-glass-subtle rounded-xl px-4 py-3.5 text-center">
                <p className="text-xs font-medium text-[#5A4B46]">Total Orders</p>
                <p className="mt-1 font-display text-xl sm:text-2xl font-bold tabular-nums text-[#1F1210]">
                  {metrics.running.totalOrders}
                </p>
              </div>
              <div className="jevan-glass-subtle rounded-xl px-4 py-3.5 text-center">
                <p className="text-xs font-medium text-[#5A4B46]">Total Amount</p>
                <p className="mt-1 font-display text-xl sm:text-2xl font-bold tabular-nums text-[#681D1C]">
                  ₹ {formatIndianDecimal(metrics.running.totalAmount)}
                </p>
              </div>
            </div>

            <div className="mt-4 divide-y divide-[#681D1C]/10">
              {[
                {
                  label: 'Dine in',
                  count: metrics.running.dineIn,
                  amount: runningDineInAmt,
                  icon: Utensils,
                },
                {
                  label: 'Pick up',
                  count: metrics.running.pickUp,
                  amount: runningPickUpAmt,
                  icon: ShoppingBag,
                },
                {
                  label: 'Delivery',
                  count: metrics.running.delivery,
                  amount: runningDeliveryAmt,
                  icon: Truck,
                },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="jevan-glass-warm flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#681D1C]">
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1F1210]">
                          {row.label}
                        </p>
                        <p className="text-xs text-[#7F6F69]">
                          {row.count} orders
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-bold tabular-nums text-[#1F1210]">
                      ₹ {formatIndianDecimal(row.amount)}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Pending Orders Card */}
          <section className="jevan-card p-5 sm:p-6">
            <div className="flex items-center gap-2.5 pb-4">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D94B38]" />
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Pending Orders
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="jevan-glass-subtle rounded-xl px-4 py-3.5 text-center">
                <p className="text-xs font-medium text-[#5A4B46]">Total Orders</p>
                <p className="mt-1 font-display text-xl sm:text-2xl font-bold tabular-nums text-[#1F1210]">
                  {metrics.pending.totalOrders}
                </p>
              </div>
              <div className="jevan-glass-subtle rounded-xl px-4 py-3.5 text-center">
                <p className="text-xs font-medium text-[#5A4B46]">Total Amount</p>
                <p className="mt-1 font-display text-xl sm:text-2xl font-bold tabular-nums text-[#681D1C]">
                  ₹ {formatIndianDecimal(metrics.pending.totalAmount)}
                </p>
              </div>
            </div>

            <div className="mt-4 divide-y divide-[#681D1C]/10">
              {[
                {
                  label: 'In Preparation',
                  count: metrics.pending.inPreparation,
                  amount: pendingPrepAmt,
                  icon: ChefHat,
                },
                {
                  label: 'Waiting For Pickup',
                  count: metrics.pending.waitingForPickup,
                  amount: pendingWaitAmt,
                  icon: ShoppingBag,
                },
                {
                  label: 'Out For Delivery',
                  count: metrics.pending.outForDelivery,
                  amount: pendingOutAmt,
                  icon: Truck,
                },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="jevan-glass-warm flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#681D1C]">
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1F1210]">
                          {row.label}
                        </p>
                        <p className="text-xs text-[#7F6F69]">
                          {row.count} orders
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-bold tabular-nums text-[#1F1210]">
                      ₹ {formatIndianDecimal(row.amount)}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: RUNNING TABLES */}
      {activeTab === 'running-tables' && (
        <div className="space-y-5">
          {/* Summary Tiles */}
          <div className="flex flex-wrap gap-4">
            <div className="jevan-card flex items-center gap-3.5 px-5 py-4 min-w-[210px]">
              <div className="jevan-glass-warm flex h-10 w-10 items-center justify-center rounded-xl text-[#681D1C]">
                <Utensils className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="font-display text-lg font-bold tabular-nums text-[#1F1210]">
                  {visibleTables.length}
                </p>
                <p className="text-xs text-[#5A4B46]">Active Tables</p>
              </div>
            </div>

            <div className="jevan-card flex items-center gap-3.5 px-5 py-4 min-w-[240px]">
              <div className="jevan-glass-warm flex h-10 w-10 items-center justify-center rounded-xl text-[#681D1C]">
                <TrendingUp className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="font-display text-lg font-bold tabular-nums text-[#681D1C]">
                  ₹ {formatIndianDecimal(totalTableRevenue)}
                </p>
                <p className="text-xs text-[#5A4B46]">Revenue (Estimated)</p>
              </div>
            </div>
          </div>

          {/* Outlet Tables Accordion Card */}
          <section className="jevan-card overflow-hidden">
            <button
              type="button"
              onClick={() => setAccordionOpen((prev) => !prev)}
              className="flex w-full flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/10 bg-[#F8F3EB]/60 px-5 py-4 text-left cursor-pointer"
              aria-expanded={accordionOpen}
            >
              <h2 className="font-display text-sm sm:text-base font-bold text-[#1F1210]">
                {outletHeading}
              </h2>

              <div className="flex items-center gap-3 text-xs sm:text-sm">
                <span className="font-semibold text-[#1F1210]">
                  {visibleTables.length}{' '}
                  <span className="font-normal text-[#5A4B46]">Active Tables</span>
                </span>
                <span className="text-[#681D1C]/30">|</span>
                <span className="font-semibold tabular-nums text-[#681D1C]">
                  ₹ {formatIndianDecimal(totalTableRevenue)}{' '}
                  <span className="font-normal text-[#5A4B46]">Revenue (Est.)</span>
                </span>
                {accordionOpen ? (
                  <ChevronUp className="h-4 w-4 text-[#5A4B46]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#5A4B46]" />
                )}
              </div>
            </button>

            {accordionOpen && (
              <div className="p-5">
                {visibleTables.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#5A4B46]">
                    No active tables at this outlet right now.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
                    {visibleTables.map((table) => (
                      <button
                        key={table.id}
                        type="button"
                        onClick={() => setSelectedTable(table)}
                        className="group flex flex-col items-center text-center focus:outline-none cursor-pointer"
                      >
                        <div className="jevan-card jevan-card-hover relative flex h-28 w-full flex-col items-center justify-center rounded-2xl px-3">
                          <span className="font-display text-sm font-bold text-[#1F1210] group-hover:text-[#681D1C]">
                            {table.tableName}
                          </span>
                          <span className="mt-1 text-[11px] text-[#7F6F69]">
                            {table.area}
                          </span>

                          <span className="jevan-btn-glass -bottom-3 absolute rounded-full px-3 py-1 text-xs font-bold tabular-nums text-[#681D1C]">
                            ₹ {formatIndianDecimal(table.amount)}
                          </span>
                        </div>

                        <div className="mt-5">
                          <p className="text-xs font-bold text-[#1F1210]">
                            {table.minutesLapsed} Min
                          </p>
                          <p className="text-[11px] text-[#7F6F69]">Time Lapsed</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Quick Table Detail Modal when clicking any table card */}
      {selectedTable && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setSelectedTable(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#681D1C]/12 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#1F1210]">
                  {selectedTable.tableName} • {selectedTable.area}
                </h3>
                <p className="text-xs text-[#5A4B46]">
                  {OUTLETS.find((o) => o.id === selectedTable.outletId)?.name} •
                  Captain: {selectedTable.captain}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTable(null)}
                className="jevan-btn-glass rounded-lg p-1 text-[#5A4B46] cursor-pointer"
                aria-label="Close table details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="jevan-glass-subtle rounded-xl p-2.5">
                <Users className="mx-auto h-4 w-4 text-[#681D1C]" />
                <p className="mt-1 text-xs font-bold text-[#1F1210]">
                  {selectedTable.guests} Guests
                </p>
              </div>
              <div className="jevan-glass-subtle rounded-xl p-2.5">
                <Clock className="mx-auto h-4 w-4 text-[#681D1C]" />
                <p className="mt-1 text-xs font-bold text-[#1F1210]">
                  {selectedTable.minutesLapsed} Min
                </p>
              </div>
              <div className="jevan-glass-subtle rounded-xl p-2.5">
                <Utensils className="mx-auto h-4 w-4 text-[#681D1C]" />
                <p className="mt-1 text-xs font-bold text-[#1F1210]">
                  {selectedTable.kotCount} KOTs
                </p>
              </div>
            </div>

            <div className="jevan-glass-subtle rounded-xl p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7F6F69]">
                Running Items
              </p>
              <p className="mt-1 text-sm text-[#1F1210]">{selectedTable.itemsSummary}</p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div>
                <p className="text-xs text-[#7F6F69]">Estimated Bill</p>
                <p className="font-display text-xl font-bold tabular-nums text-[#681D1C]">
                  ₹ {formatIndianDecimal(selectedTable.amount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTable(null)}
                className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
