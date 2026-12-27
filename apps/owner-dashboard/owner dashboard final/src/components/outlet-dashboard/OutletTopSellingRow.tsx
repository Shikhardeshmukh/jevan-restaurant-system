import React from 'react';
import { ArrowUpRight, Award, UtensilsCrossed } from 'lucide-react';
import { OutletNavRoute } from '../../data/outletOperationsData';
import { TopSellingItemEntry } from '../../services/outletDashboardService';
import { formatINR } from '../../utils/format';
import { DateFilterDropdown, DateFilterValue } from '../DateFilterDropdown';
import { SectionEmptyState } from './OutletDashboardStates';

interface OutletTopSellingRowProps {
  items: TopSellingItemEntry[];
  dateLabel: string;
  filter: DateFilterValue;
  onFilterChange: (next: DateFilterValue) => void;
  onNavigateOutlet: (route: OutletNavRoute) => void;
}

export const OutletTopSellingRow: React.FC<OutletTopSellingRowProps> = ({
  items,
  dateLabel,
  filter,
  onFilterChange,
  onNavigateOutlet,
}) => {
  return (
    <section className="jevan-card p-4 sm:p-5" aria-label="Top Selling Items">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
        <div>
          <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
            <Award className="h-4 w-4 text-[#681D1C]" />
            Top Selling Items
          </h2>
          <p className="mt-0.5 text-xs text-[#7F6F69]">
            Top 5 food items by revenue &amp; quantity ({dateLabel})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DateFilterDropdown
            value={filter}
            onChange={onFilterChange}
            ariaLabel="Filter top selling items by date"
            compact
          />
          <button
            type="button"
            onClick={() => onNavigateOutlet('outlet-sales-item-wise')}
            className="jevan-btn-glass inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#681D1C] cursor-pointer"
          >
            <span>View All</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-4">
          <SectionEmptyState
            title="No item sales recorded in this period"
            description="Orders placed during the selected date window will rank top dishes automatically."
            actionLabel="View Item-wise Report"
            onAction={() => onNavigateOutlet('outlet-sales-item-wise')}
          />
        </div>
      ) : (
        <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="jevan-glass-subtle flex flex-col justify-between rounded-2xl p-3.5 gap-2.5"
            >
              <div className="flex items-start gap-2.5">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-11 w-11 shrink-0 rounded-xl object-cover border border-[#681D1C]/15"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F7EAE0] text-[#681D1C] border border-[#681D1C]/12">
                    <UtensilsCrossed className="h-4 w-4" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="rounded-md bg-[#681D1C] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      #{idx + 1}
                    </span>
                    <span className="text-[11px] font-bold text-[#681D1C] tabular-nums">
                      {item.contributionPct}%
                    </span>
                  </div>
                  <p
                    className="mt-1 truncate text-xs font-bold text-[#1F1210]"
                    title={item.name}
                  >
                    {item.name}
                  </p>
                  <p className="truncate text-[10.5px] text-[#7F6F69]">
                    {item.category}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-[#681D1C]/10 pt-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5A4B46]">Qty Sold</span>
                  <strong className="tabular-nums text-[#1F1210]">
                    {item.quantitySold}
                  </strong>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5A4B46]">Revenue</span>
                  <strong className="tabular-nums text-[#681D1C]">
                    {formatINR(item.totalRevenue)}
                  </strong>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFE4D8]">
                  <div
                    className="h-full rounded-full bg-[#D94B38]"
                    style={{ width: `${Math.min(100, item.contributionPct)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
