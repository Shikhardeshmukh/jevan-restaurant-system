import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  CheckCircle2,
  Package,
  Trash2,
  X,
} from 'lucide-react';
import {
  JevanStoreRoute,
  STORE_LOW_STOCK_ITEMS,
} from '../data/jevanStoreData';

interface JevanStoreDashboardProps {
  onNavigateStore: (route: JevanStoreRoute) => void;
  onBackToOwnerDashboard: () => void;
  onActionToast: (msg: string) => void;
  canBackToOwnerDashboard?: boolean;
}

export const JevanStoreDashboard: React.FC<JevanStoreDashboardProps> = ({
  onNavigateStore,
  onBackToOwnerDashboard,
  onActionToast,
  canBackToOwnerDashboard = true,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<'December' | 'November' | 'October'>(
    'December'
  );
  // Days 1..10 default missed (0 updated) matching reference screenshot; clicking toggles
  const [updatedDays, setUpdatedDays] = useState<number[]>([]);
  const [lowStockCategory, setLowStockCategory] = useState<string>('All Categories');
  const [updateModalOpen, setUpdateModalOpen] = useState(false);

  const todayDay = 11;
  const daysElapsed = selectedMonth === 'December' ? 10 + (updatedDays.includes(todayDay) ? 1 : 0) : 30;
  const updatedCount = updatedDays.filter((d) =>
    selectedMonth === 'December' ? d <= todayDay : true
  ).length;
  const missedCount = Math.max(0, daysElapsed - updatedCount);
  const accuracyPct =
    daysElapsed > 0 ? Math.round((updatedCount / daysElapsed) * 100) : 0;

  const isUpToDate = accuracyPct >= 80;

  const toggleDay = (day: number) => {
    if (selectedMonth === 'December' && day > todayDay) return;
    setUpdatedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleConfirmTodayUpdate = () => {
    if (!updatedDays.includes(todayDay)) {
      setUpdatedDays((prev) => [...prev, todayDay]);
    }
    setUpdateModalOpen(false);
    onActionToast("Updated today's (11 Dec) closing stock for Jevan Store.");
  };

  const categories = useMemo(
    () => [
      'All Categories',
      ...Array.from(new Set(STORE_LOW_STOCK_ITEMS.map((i) => i.category))),
    ],
    []
  );

  const visibleLowStock = useMemo(() => {
    if (lowStockCategory === 'All Categories') return STORE_LOW_STOCK_ITEMS;
    return STORE_LOW_STOCK_ITEMS.filter((i) => i.category === lowStockCategory);
  }, [lowStockCategory]);

  const calendarDays = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <div className="space-y-5">
      {/* SECTION 1: DAILY STOCK CLOSING TRACKER */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-base sm:text-lg font-bold text-[#1F1210]">
              Daily Stock Closing Tracker
            </h1>
            <p className="mt-0.5 text-xs sm:text-[13px] text-[#5A4B46]">
              Track timely stock closing and monitor manual adjustments to ensure accurate
              inventory and avoid mismatches through regular updates.
            </p>
          </div>

          {canBackToOwnerDashboard && (
            <button
              type="button"
              onClick={onBackToOwnerDashboard}
              className="jevan-btn-glass shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              Old Dashboard
            </button>
          )}
        </div>

        <div className="jevan-card p-5 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Accuracy Summary */}
            <div className="lg:col-span-5 space-y-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1F1210] tabular-nums">
                  {accuracyPct}%{' '}
                  <span className="font-bold text-base sm:text-lg">
                    Update Accuracy.
                  </span>
                </h2>
                <p
                  className={`mt-1 text-xs sm:text-[13px] font-semibold ${
                    isUpToDate ? 'text-[#15965B]' : 'text-[#DC4545]'
                  }`}
                >
                  {isUpToDate
                    ? 'Stock records are up to date.'
                    : 'Stock records are not up to date.'}
                </p>
              </div>

              {/* Updated Days Progress */}
              <div className="space-y-1.5">
                <p className="text-xs text-[#5A4B46]">
                  Closing stock has been updated on{' '}
                  <span className="font-bold text-[#1F1210]">
                    {updatedCount} days
                  </span>{' '}
                  this month.
                </p>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFE6DA]">
                  <div
                    className="h-full rounded-full bg-[#15965B] transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((updatedCount / 31) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Missed Days Progress */}
              <div className="space-y-1.5">
                <p className="text-xs text-[#5A4B46]">
                  <span className="font-bold text-[#1F1210]">
                    {missedCount} days
                  </span>{' '}
                  missed.
                </p>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFE6DA]">
                  <div
                    className="h-full rounded-full bg-[#D94B38] transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((missedCount / Math.max(1, daysElapsed)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Right Month Calendar Grid */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#1F1210]">
                  {selectedMonth}&apos;s 2026 Progress.
                </h3>

                <div className="relative">
                  <select
                    aria-label="Select month"
                    value={selectedMonth}
                    onChange={(e) =>
                      setSelectedMonth(
                        e.target.value as 'December' | 'November' | 'October'
                      )
                    }
                    className="jevan-btn-glass h-8.5 appearance-none rounded-xl pl-3 pr-8 text-xs font-semibold cursor-pointer"
                  >
                    <option value="December">December</option>
                    <option value="November">November</option>
                    <option value="October">October</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
                </div>
              </div>

              {/* 12-column responsive day pills (matching 1..12, 13..24, 25..31) */}
              <div className="grid grid-cols-7 sm:grid-cols-12 gap-2">
                {calendarDays.map((day) => {
                  const isFuture = selectedMonth === 'December' && day > todayDay;
                  const isToday = selectedMonth === 'December' && day === todayDay;
                  const isUpdated = updatedDays.includes(day);
                  const isMissed =
                    !isFuture && !isUpdated && !(isToday && !isUpdated);

                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={isFuture}
                      onClick={() => toggleDay(day)}
                      title={
                        isFuture
                          ? `${day} ${selectedMonth}`
                          : isUpdated
                          ? `${day} ${selectedMonth}: Updated (click to toggle)`
                          : isToday
                          ? `Today (${day} ${selectedMonth}): Click to update`
                          : `${day} ${selectedMonth}: Missed (click to mark updated)`
                      }
                      className={`flex h-9 items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition-all ${
                        isFuture
                          ? 'bg-[#EFE6DA]/65 text-[#A39690] cursor-not-allowed'
                          : isUpdated
                          ? 'border border-[#15965B] bg-[#E6F6EE] text-[#15965B] cursor-pointer'
                          : isToday
                          ? 'border-2 border-dashed border-[#681D1C] bg-white text-[#1F1210] hover:bg-[#F7EAE0] cursor-pointer'
                          : isMissed
                          ? 'border border-[#D94B38]/75 bg-white/80 text-[#681D1C] hover:bg-[#FEE2E2]/50 cursor-pointer'
                          : 'border border-[#E2D6C8] bg-white text-[#1F1210] cursor-pointer'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setUpdateModalOpen(true)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold text-[#1F1210] hover:text-[#681D1C] cursor-pointer"
                >
                  Update Today&apos;s Closing
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: CURRENT INVENTORY */}
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#1F1210]">
            Current Inventory
          </h2>
          <p className="mt-0.5 text-xs sm:text-[13px] text-[#5A4B46]">
            Track your current inventory and identify items that need restocking.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {/* Card 1: Worth of Stocks */}
          <div className="jevan-card flex flex-col justify-between p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7EAE0] text-[#681D1C]">
                <Package className="h-5 w-5" />
              </div>
              <button
                type="button"
                onClick={() => onNavigateStore('store-inv-overview')}
                className="jevan-btn-glass inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#681D1C] cursor-pointer"
                title="View Stock Overview"
                aria-label="View Stock Overview"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6">
              <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#681D1C]">
                ₹ 2,60,500
              </p>
              <p className="mt-1 text-xs sm:text-[13px] font-medium text-[#5A4B46]">
                Worth of Stocks
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-[#681D1C]/10 flex items-center justify-between text-xs text-[#5A4B46]">
              <span>10 active raw material SKUs</span>
              <button
                type="button"
                onClick={() => onNavigateStore('store-inv-overview')}
                className="font-semibold text-[#681D1C] hover:underline cursor-pointer"
              >
                Open Stock
              </button>
            </div>
          </div>

          {/* Card 2: Low Stock Alert */}
          <div className="jevan-card flex flex-col justify-between p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#D94B38]" />
                <h3 className="font-display text-sm font-bold text-[#1F1210]">
                  Low Stock Alert
                </h3>
              </div>

              <div className="relative">
                <select
                  aria-label="Filter low stock by category"
                  value={lowStockCategory}
                  onChange={(e) => setLowStockCategory(e.target.value)}
                  className="jevan-btn-glass h-7.5 appearance-none rounded-lg pl-2.5 pr-7 text-[11px] font-semibold cursor-pointer"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#5A4B46]" />
              </div>
            </div>

            <div className="mt-3 space-y-3">
              {visibleLowStock.slice(0, 3).map((item) => (
                <div key={item.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1F1210] truncate">
                      {item.name}
                    </span>
                    <span className="font-bold text-[#681D1C] shrink-0">
                      {item.daysLeft} Days
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFE6DA]">
                    <div
                      className="h-full rounded-full bg-[#681D1C]"
                      style={{ width: `${item.fillPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10.5px] text-[#7F6F69]">
                    <span>Available: {item.currentQty}</span>
                    <span>Par: {item.parQty}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Store Actions & Wastage Watch */}
          <div className="jevan-card flex flex-col justify-between p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
              <div className="flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-[#681D1C]" />
                <h3 className="font-display text-sm font-bold text-[#1F1210]">
                  Quick Store Actions
                </h3>
              </div>
              <span className="rounded-full bg-[#F7EAE0] px-2 py-0.5 text-[10.5px] font-bold text-[#681D1C]">
                RestId 87029
              </span>
            </div>

            <div className="mt-3 space-y-2.5 text-xs">
              <div className="jevan-glass-subtle flex items-center justify-between rounded-xl p-3">
                <div>
                  <p className="font-semibold text-[#1F1210]">Pending Purchase Orders</p>
                  <p className="text-[11px] text-[#7F6F69]">3 orders awaiting approval</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateStore('store-pur-orders')}
                  className="jevan-btn-primary rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                >
                  Review
                </button>
              </div>

              <div className="jevan-glass-subtle flex items-center justify-between rounded-xl p-3">
                <div>
                  <p className="font-semibold text-[#1F1210]">Record Daily Wastage</p>
                  <p className="text-[11px] text-[#7F6F69]">Log spoiled or prep waste</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateStore('store-wastage')}
                  className="jevan-btn-glass rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-[#681D1C] cursor-pointer"
                >
                  Log Waste
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Update Today's Closing Modal */}
      {updateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setUpdateModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#681D1C]/12 pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Update Today&apos;s Closing Stock
                </h3>
                <p className="text-xs text-[#5A4B46]">
                  Jevan Store (RestId - 87029) • 11 Dec 2026
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUpdateModalOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs sm:text-[13px] text-[#5A4B46] leading-relaxed">
              Mark today&apos;s closing stock audit as completed or open the full
              Closing Stock sheet to adjust individual ingredient quantities.
            </p>

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setUpdateModalOpen(false);
                  onNavigateStore('store-inv-overview');
                }}
                className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Open Closing Sheet
              </button>
              <button
                type="button"
                onClick={handleConfirmTodayUpdate}
                className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Mark 11 Dec Updated</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
