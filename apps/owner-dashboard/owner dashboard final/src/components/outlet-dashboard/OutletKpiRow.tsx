import React from 'react';
import {
  ArrowUpRight,
  IndianRupee,
  Receipt,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { OutletNavRoute } from '../../data/outletOperationsData';
import { OutletKpiSummary } from '../../services/outletDashboardService';
import { formatINR } from '../../utils/format';
import { DateFilterDropdown, DateFilterValue } from '../DateFilterDropdown';

interface OutletKpiRowProps {
  kpis: OutletKpiSummary;
  comparisonLabel: string;
  filter: DateFilterValue;
  onFilterChange: (next: DateFilterValue) => void;
  onNavigateOutlet: (route: OutletNavRoute) => void;
}

export const OutletKpiRow: React.FC<OutletKpiRowProps> = ({
  kpis,
  comparisonLabel,
  filter,
  onFilterChange,
  onNavigateOutlet,
}) => {
  const revenuePositive = kpis.revenueChangePct >= 0;
  const aovPositive = kpis.aovChangePct >= 0;
  const profitPositive = kpis.estimatedNetProfit >= 0;

  return (
    <section aria-label="Key Performance Indicators" className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-sm font-bold text-[#1F1210]">
          Sales &amp; Performance Summary
        </h2>

        <DateFilterDropdown
          value={filter}
          onChange={onFilterChange}
          ariaLabel="Filter key performance metrics by date"
          compact
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {/* Card 1: Total Revenue */}
        <button
          type="button"
          onClick={() => onNavigateOutlet('outlet-sales-overview')}
          className="jevan-card jevan-card-hover group flex flex-col justify-between p-3.5 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="jevan-btn-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                <IndianRupee className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                Total Revenue
              </span>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#7F6F69] opacity-60 group-hover:opacity-100 group-hover:text-[#681D1C]" />
          </div>

          <div className="mt-2.5">
            <p className="font-display text-lg sm:text-xl font-extrabold tabular-nums text-[#1F1210] truncate">
              {formatINR(kpis.totalRevenue)}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px]">
              <span
                className={`inline-flex items-center gap-0.5 font-semibold ${
                  revenuePositive ? 'text-[#15965B]' : 'text-[#DC4545]'
                }`}
              >
                {revenuePositive ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {revenuePositive ? '+' : ''}
                {kpis.revenueChangePct}%
              </span>
              <span className="text-[#7F6F69] truncate">{comparisonLabel}</span>
            </div>
          </div>
        </button>

        {/* Card 2: Total Orders */}
        <button
          type="button"
          onClick={() => onNavigateOutlet('outlet-pos-order-history')}
          className="jevan-card jevan-card-hover group flex flex-col justify-between p-3.5 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="jevan-btn-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                <ShoppingBag className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                Total Orders
              </span>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#7F6F69] opacity-60 group-hover:opacity-100 group-hover:text-[#681D1C]" />
          </div>

          <div className="mt-2.5">
            <p className="font-display text-lg sm:text-xl font-extrabold tabular-nums text-[#1F1210]">
              {kpis.totalOrders.toLocaleString('en-IN')}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
              <span className="font-semibold text-[#15965B] tabular-nums">
                {kpis.completedOrders} Completed
              </span>
              <span className="font-semibold text-[#DC4545] tabular-nums">
                {kpis.cancelledOrders} Cancelled
              </span>
            </div>
          </div>
        </button>

        {/* Card 3: Average Order Value */}
        <button
          type="button"
          onClick={() => onNavigateOutlet('outlet-sales-overview')}
          className="jevan-card jevan-card-hover group flex flex-col justify-between p-3.5 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="jevan-btn-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                <TrendingUp className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                Avg Order Value
              </span>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#7F6F69] opacity-60 group-hover:opacity-100 group-hover:text-[#681D1C]" />
          </div>

          <div className="mt-2.5">
            <p className="font-display text-lg sm:text-xl font-extrabold tabular-nums text-[#1F1210]">
              {formatINR(kpis.averageOrderValue)}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px]">
              <span
                className={`inline-flex items-center gap-0.5 font-semibold ${
                  aovPositive ? 'text-[#15965B]' : 'text-[#DC4545]'
                }`}
              >
                {aovPositive ? '+' : ''}
                {kpis.aovChangePct}%
              </span>
              <span className="text-[#7F6F69] truncate">
                across {kpis.eligibleOrders} eligible
              </span>
            </div>
          </div>
        </button>

        {/* Card 4: Total Expenses */}
        <button
          type="button"
          onClick={() => onNavigateOutlet('outlet-exp-history')}
          className="jevan-card jevan-card-hover group flex flex-col justify-between p-3.5 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="jevan-btn-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                <Receipt className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                Total Expenses
              </span>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#7F6F69] opacity-60 group-hover:opacity-100 group-hover:text-[#681D1C]" />
          </div>

          <div className="mt-2.5">
            <p className="font-display text-lg sm:text-xl font-extrabold tabular-nums text-[#1F1210]">
              {formatINR(kpis.totalExpenses)}
            </p>
            <p className="mt-1 truncate text-[11px] text-[#7F6F69]">
              {kpis.expenseVouchersCount} voucher{kpis.expenseVouchersCount === 1 ? '' : 's'}
              {kpis.pendingExpensesCount > 0 && (
                <span className="ml-1 font-semibold text-[#B45309]">
                  • {kpis.pendingExpensesCount} pending
                </span>
              )}
            </p>
          </div>
        </button>

        {/* Card 5: Estimated Net Profit */}
        <button
          type="button"
          onClick={() => onNavigateOutlet('outlet-rep-profit-loss')}
          title={kpis.profitStatusReason}
          className="jevan-card jevan-card-hover group flex flex-col justify-between p-3.5 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="jevan-btn-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                <Wallet className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                Net Profit
              </span>
            </div>
            <span
              className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold ${
                kpis.profitStatus === 'Finalized'
                  ? 'bg-[#E6F6EE] text-[#15965B]'
                  : 'bg-[#FEF3C7] text-[#B45309]'
              }`}
            >
              {kpis.profitStatus}
            </span>
          </div>

          <div className="mt-2.5">
            <p
              className={`font-display text-lg sm:text-xl font-extrabold tabular-nums truncate ${
                profitPositive ? 'text-[#15965B]' : 'text-[#DC4545]'
              }`}
            >
              {formatINR(kpis.estimatedNetProfit)}
            </p>
            <p className="mt-1 truncate text-[11px] text-[#7F6F69]">
              After {kpis.cogsRatioPct}% COGS &amp; expenses
            </p>
          </div>
        </button>

        {/* Card 6: Total Customers */}
        <button
          type="button"
          onClick={() => onNavigateOutlet('outlet-cust-list')}
          className="jevan-card jevan-card-hover group flex flex-col justify-between p-3.5 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="jevan-btn-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                <Users className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                Total Customers
              </span>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#7F6F69] opacity-60 group-hover:opacity-100 group-hover:text-[#681D1C]" />
          </div>

          <div className="mt-2.5">
            <p className="font-display text-lg sm:text-xl font-extrabold tabular-nums text-[#1F1210]">
              {kpis.uniqueCustomers.toLocaleString('en-IN')}
            </p>
            <p className="mt-1 truncate text-[11px] text-[#5A4B46]">
              <strong className="text-[#681D1C] tabular-nums">
                {kpis.repeatCustomers}
              </strong>{' '}
              repeat customer{kpis.repeatCustomers === 1 ? '' : 's'}
            </p>
          </div>
        </button>
      </div>
    </section>
  );
};
