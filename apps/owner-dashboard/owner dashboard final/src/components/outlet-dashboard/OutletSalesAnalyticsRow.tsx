import React, { useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  PieChart as PieChartIcon,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { OutletNavRoute } from '../../data/outletOperationsData';
import {
  RevenueAnalyticsData,
  RevenueMetricFilter,
  RevenueTrendPeriod,
  SalesChannelBreakdownItem,
} from '../../services/outletDashboardService';
import { formatINR, formatINRCompact } from '../../utils/format';
import { DateFilterDropdown, DateFilterValue } from '../DateFilterDropdown';
import { SectionEmptyState } from './OutletDashboardStates';

interface OutletSalesAnalyticsRowProps {
  revenueAnalytics: RevenueAnalyticsData;
  trendPeriod: RevenueTrendPeriod;
  onTrendPeriodChange: (period: RevenueTrendPeriod) => void;
  revenueFilter: DateFilterValue;
  onRevenueFilterChange: (next: DateFilterValue) => void;
  channelBreakdown: SalesChannelBreakdownItem[];
  channelFilter: DateFilterValue;
  onChannelFilterChange: (next: DateFilterValue) => void;
  comparisonLabel: string;
  onNavigateOutlet: (route: OutletNavRoute) => void;
}

const PERIOD_TABS: { key: RevenueTrendPeriod; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

const METRIC_TABS: { key: RevenueMetricFilter; label: string }[] = [
  { key: 'revenue', label: 'Revenue' },
  { key: 'orders', label: 'Orders' },
  { key: 'aov', label: 'Average Order Value' },
];

export const OutletSalesAnalyticsRow: React.FC<OutletSalesAnalyticsRowProps> = ({
  revenueAnalytics,
  trendPeriod,
  onTrendPeriodChange,
  revenueFilter,
  onRevenueFilterChange,
  channelBreakdown,
  channelFilter,
  onChannelFilterChange,
  comparisonLabel,
  onNavigateOutlet,
}) => {
  const [metricFilter, setMetricFilter] = useState<RevenueMetricFilter>('revenue');

  const isPositive = revenueAnalytics.previousPeriodChangePct >= 0;
  const totalChannelRevenue = channelBreakdown.reduce((s, c) => s + c.revenue, 0);
  const totalChannelOrders = channelBreakdown.reduce((s, c) => s + c.orders, 0);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* LEFT: Revenue Analytics */}
      <div className="jevan-card flex flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="space-y-2 pb-3 border-b border-[#681D1C]/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-[15px] font-bold text-[#1F1210]">
                Revenue Analytics
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <DateFilterDropdown
                  value={revenueFilter}
                  onChange={onRevenueFilterChange}
                  ariaLabel="Filter revenue analytics by date"
                  compact
                />
                <div
                  className="jevan-glass-subtle inline-flex items-center gap-1 rounded-xl p-1"
                  role="tablist"
                  aria-label="Revenue trend timeframe"
                >
                  {PERIOD_TABS.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={trendPeriod === tab.key}
                      onClick={() => onTrendPeriodChange(tab.key)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                        trendPeriod === tab.key
                          ? 'jevan-btn-primary'
                          : 'text-[#5A4B46] hover:text-[#1F1210]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  isPositive
                    ? 'bg-[#E6F6EE] text-[#15965B]'
                    : 'bg-[#FEE2E2] text-[#DC4545]'
                }`}
              >
                {isPositive ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {isPositive ? '+' : ''}
                {revenueAnalytics.previousPeriodChangePct}% {comparisonLabel}
              </span>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#F7EAE0] px-2 py-0.5 text-[11px] font-semibold text-[#681D1C]">
                <Clock className="h-3 w-3" />
                Peak Hour: {revenueAnalytics.peakHourLabel} (
                {formatINRCompact(revenueAnalytics.peakHourRevenue)} •{' '}
                {revenueAnalytics.peakHourOrders} orders)
              </span>
            </div>
          </div>

          {/* Metric Switcher: Revenue | Orders | Average Order Value */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div
              className="jevan-glass-subtle inline-flex flex-wrap items-center gap-1 rounded-xl p-1"
              role="tablist"
              aria-label="Revenue chart metric"
            >
              {METRIC_TABS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  role="tab"
                  aria-selected={metricFilter === m.key}
                  onClick={() => setMetricFilter(m.key)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    metricFilter === m.key
                      ? 'jevan-btn-glass-active'
                      : 'text-[#5A4B46] hover:text-[#1F1210]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigateOutlet('outlet-sales-peak-hours')}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#681D1C] hover:underline cursor-pointer"
            >
              <span>Peak Hours</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          {revenueAnalytics.points.length === 0 ? (
            <div className="mt-4">
              <SectionEmptyState
                title="No trend data for selected window"
                description="Select another timeframe or refresh outlet sales data."
              />
            </div>
          ) : (
            <div className="mt-3 h-[225px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={revenueAnalytics.points}
                  margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient
                      id="outletRevenueAreaGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#681D1C" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#F7EAE0" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="rgba(104, 29, 28, 0.12)"
                    strokeDasharray="4 4"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#5A4B46', fontSize: 11, fontWeight: 500 }}
                    dy={6}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) =>
                      metricFilter === 'orders' ? String(v) : formatINRCompact(v)
                    }
                    tick={{ fill: '#5A4B46', fontSize: 11, fontWeight: 500 }}
                    width={52}
                  />
                  <Tooltip
                    cursor={{
                      stroke: '#681D1C',
                      strokeWidth: 1,
                      strokeDasharray: '4 4',
                    }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload || !payload.length) return null;
                      const pt = payload[0].payload as RevenueAnalyticsData['points'][number];
                      return (
                        <div className="jevan-glass-popover rounded-xl px-3 py-2 text-xs">
                          <p className="font-bold text-[#1F1210]">{label}</p>
                          <p className="mt-1 font-semibold text-[#681D1C] tabular-nums">
                            Revenue: {formatINR(pt.revenue)}
                          </p>
                          <p className="text-[#5A4B46] tabular-nums">
                            Orders: {pt.orders} • AOV: {formatINR(pt.aov)}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={metricFilter}
                    stroke="#681D1C"
                    strokeWidth={2.5}
                    fill="url(#outletRevenueAreaGrad)"
                    dot={{
                      r: 4,
                      fill: '#FFFFFF',
                      stroke: '#681D1C',
                      strokeWidth: 2,
                    }}
                    activeDot={{
                      r: 6,
                      fill: '#D94B38',
                      stroke: '#FFFFFF',
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Sales Channel Breakdown */}
      <div className="jevan-card flex flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
            <div>
              <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
                <PieChartIcon className="h-4 w-4 text-[#681D1C]" />
                Sales Channel Breakdown
              </h2>
              <p className="mt-0.5 text-xs text-[#7F6F69]">
                Mutually exclusive revenue &amp; order split across channels
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <DateFilterDropdown
                value={channelFilter}
                onChange={onChannelFilterChange}
                ariaLabel="Filter sales channel breakdown by date"
                compact
              />
              <button
                type="button"
                onClick={() => onNavigateOutlet('outlet-sales-order-source')}
                className="jevan-btn-glass inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#681D1C] cursor-pointer"
              >
                <span>Channel Report</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {totalChannelRevenue === 0 ? (
            <div className="mt-4">
              <SectionEmptyState
                title="No channel sales recorded"
                description="Sales across Dine-in, Takeaway, Delivery, Swiggy, and Zomato will appear here."
              />
            </div>
          ) : (
            <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              {/* Donut Chart */}
              <div className="sm:col-span-5 relative h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={channelBreakdown}
                      dataKey="revenue"
                      nameKey="label"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2.5}
                      stroke="none"
                    >
                      {channelBreakdown.map((ch) => (
                        <Cell key={ch.key} fill={ch.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: number) => formatINR(val)}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid rgba(104, 29, 28, 0.16)',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7F6F69]">
                    {totalChannelOrders} Orders
                  </span>
                  <span className="font-display text-sm font-extrabold tabular-nums text-[#1F1210]">
                    {formatINRCompact(totalChannelRevenue)}
                  </span>
                </div>
              </div>

              {/* Channel Table / Summary */}
              <div className="sm:col-span-7 space-y-2">
                {channelBreakdown.map((ch) => (
                  <div
                    key={ch.key}
                    className="jevan-glass-subtle flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: ch.color }}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#1F1210]">
                          {ch.label}
                        </p>
                        <p className="text-[10.5px] text-[#7F6F69] tabular-nums">
                          {ch.orders} orders
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-bold tabular-nums text-[#1F1210]">
                        {formatINR(ch.revenue)}
                      </p>
                      <p className="text-[10.5px] font-semibold text-[#681D1C] tabular-nums">
                        {ch.percentage}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
