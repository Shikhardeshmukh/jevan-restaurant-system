import React, { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, MapPin } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartFilterKey,
  OUTLETS,
  OutletId,
  SalesTrendPoint,
} from '../data/dashboardData';
import { formatINR, formatINRCompact } from '../utils/format';

interface SalesTrendChartProps {
  data: SalesTrendPoint[];
  filter: ChartFilterKey;
  onFilterChange: (filter: ChartFilterKey) => void;
  selectedOutlet: OutletId;
  onSelectOutlet: (outletId: OutletId) => void;
  customStartDate: string;
  customEndDate: string;
  onCustomStartChange: (date: string) => void;
  onCustomEndChange: (date: string) => void;
}

const FILTER_OPTIONS: { key: ChartFilterKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7days', label: '7 Days' },
  { key: '30days', label: '30 Days' },
  { key: 'custom', label: 'Custom' },
];

export const SalesTrendChart: React.FC<SalesTrendChartProps> = ({
  data,
  filter,
  onFilterChange,
  selectedOutlet,
  onSelectOutlet,
  customStartDate,
  customEndDate,
  onCustomStartChange,
  onCustomEndChange,
}) => {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(customStartDate);
  const [draftEnd, setDraftEnd] = useState(customEndDate);

  const calendarRef = useRef<HTMLDivElement>(null);
  const startInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftStart(customStartDate);
    setDraftEnd(customEndDate);
  }, [customStartDate, customEndDate]);

  useEffect(() => {
    if (!calendarOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (calendarRef.current && !calendarRef.current.contains(e.target as Node)) {
        setCalendarOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [calendarOpen]);

  const totalPeriodSales = data.reduce((sum, pt) => sum + pt.sales, 0);

  const formatShortDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  };

  const handleFilterClick = (key: ChartFilterKey) => {
    onFilterChange(key);
    if (key === 'custom') {
      setCalendarOpen((prev) => (filter === 'custom' ? !prev : true));
      window.setTimeout(() => {
        startInputRef.current?.focus();
      }, 30);
    } else {
      setCalendarOpen(false);
    }
  };

  const handleApplyRange = (e: React.FormEvent) => {
    e.preventDefault();
    onCustomStartChange(draftStart);
    onCustomEndChange(draftEnd);
    onFilterChange('custom');
    setCalendarOpen(false);
  };

  return (
    <section className="jevan-card relative flex flex-1 flex-col justify-between p-4 sm:p-5">
      {/* Header + Filter Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#681D1C]/12">
        <div>
          <h2 className="font-display text-[15px] font-bold text-[#1F1210]">
            Sales Trend
          </h2>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#5A4B46]">
            <span>
              Period Revenue:{' '}
              <span className="font-semibold tabular-nums text-[#681D1C]">
                {formatINR(totalPeriodSales)}
              </span>
            </span>
            {filter === 'custom' && (
              <button
                type="button"
                onClick={() => setCalendarOpen(true)}
                className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-[#681D1C] cursor-pointer"
              >
                <Calendar className="h-3 w-3" />
                {formatShortDate(customStartDate)} – {formatShortDate(customEndDate)}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Outlet Selector on Sales Trend Graph */}
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#681D1C]" />
            <select
              aria-label="Filter sales trend graph by outlet"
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

          <div className="relative" ref={calendarRef}>
            <div
              className="jevan-glass-subtle inline-flex items-center gap-1 rounded-xl p-1"
              role="tablist"
              aria-label="Sales trend range"
            >
              {FILTER_OPTIONS.map((opt) => {
                const active = filter === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleFilterClick(opt.key)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'jevan-btn-primary'
                        : 'text-[#5A4B46] hover:bg-white/70 hover:text-[#1F1210]'
                    }`}
                  >
                    {opt.key === 'custom' && <Calendar className="h-3.5 w-3.5" />}
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Custom Date Calendar Popover */}
            {calendarOpen && (
              <form
                onSubmit={handleApplyRange}
                className="jevan-glass-popover absolute right-0 mt-2 w-[300px] sm:w-[320px] rounded-2xl p-4 z-40 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-[#681D1C]/10 pb-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#681D1C]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1F1210]">
                      Custom Date Calendar
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5A4B46] mb-1">
                      From Date
                    </label>
                    <input
                      ref={startInputRef}
                      type="date"
                      value={draftStart}
                      max={draftEnd}
                      onChange={(e) => setDraftStart(e.target.value)}
                      onClick={(e) =>
                        (e.currentTarget as HTMLInputElement & { showPicker?: () => void })
                          .showPicker?.()
                      }
                      className="jevan-btn-glass h-9 w-full rounded-xl px-2.5 text-xs font-semibold text-[#1F1210] focus:outline-none cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5A4B46] mb-1">
                      To Date
                    </label>
                    <input
                      type="date"
                      value={draftEnd}
                      min={draftStart}
                      onChange={(e) => setDraftEnd(e.target.value)}
                      onClick={(e) =>
                        (e.currentTarget as HTMLInputElement & { showPicker?: () => void })
                          .showPicker?.()
                      }
                      className="jevan-btn-glass h-9 w-full rounded-xl px-2.5 text-xs font-semibold text-[#1F1210] focus:outline-none cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setCalendarOpen(false)}
                    className="jevan-btn-glass rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="jevan-btn-primary rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    Apply Dates
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Smooth Curved Maroon Area/Line Graph */}
      <div className="mt-3.5 h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 14, left: 0, bottom: 4 }}
          >
            <defs>
              <linearGradient id="jevanSalesGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#681D1C" stopOpacity={0.26} />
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
              tick={{ fill: '#5A4B46', fontSize: 12, fontWeight: 500 }}
              dy={8}
            />

            <YAxis
              axisLine={false}
              tickLine={false}
              tickFormatter={(val: number) => formatINRCompact(val)}
              tick={{ fill: '#5A4B46', fontSize: 12, fontWeight: 500 }}
              width={56}
            />

            <Tooltip
              cursor={{ stroke: '#681D1C', strokeWidth: 1, strokeDasharray: '4 4' }}
              content={({ active, payload, label }) => {
                if (!active || !payload || !payload.length) return null;
                const point = payload[0].payload as SalesTrendPoint;
                return (
                  <div className="jevan-glass-popover rounded-xl px-3.5 py-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5A4B46]">
                      {label}
                    </p>
                    <p className="mt-1 font-display text-base font-bold tabular-nums text-[#681D1C]">
                      {formatINR(point.sales)}
                    </p>
                    <p className="text-[11px] text-[#5A4B46]">
                      {point.orders} orders completed
                    </p>
                  </div>
                );
              }}
            />

            <Area
              type="monotone"
              dataKey="sales"
              stroke="#681D1C"
              strokeWidth={2.75}
              fill="url(#jevanSalesGradient)"
              dot={{
                r: 4.5,
                fill: '#FFFFFF',
                stroke: '#681D1C',
                strokeWidth: 2.25,
              }}
              activeDot={{
                r: 6.5,
                fill: '#D94B38',
                stroke: '#FFFFFF',
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
