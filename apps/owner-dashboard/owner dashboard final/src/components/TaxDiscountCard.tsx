import React from 'react';
import { Percent, Tag, TrendingUp } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatINR } from '../utils/format';
import { DateFilterDropdown, DateFilterValue } from './DateFilterDropdown';

interface TaxDiscountCardProps {
  totalTax: number;
  taxChange: number;
  totalDiscount: number;
  discountChange: number;
  grossSell: number;
  comparisonLabel: string;
  dateFilter?: DateFilterValue;
  onDateFilterChange?: (next: DateFilterValue) => void;
}

export const TaxDiscountCard: React.FC<TaxDiscountCardProps> = ({
  totalTax,
  taxChange,
  totalDiscount,
  discountChange,
  grossSell,
  comparisonLabel,
  dateFilter,
  onDateFilterChange,
}) => {
  const safeGross = Math.max(1, grossSell);
  const taxShare = Math.min(100, Number(((totalTax / safeGross) * 100).toFixed(1)));
  const discountShare = Math.min(
    100,
    Number(((totalDiscount / safeGross) * 100).toFixed(1))
  );
  const combinedTotal = Math.max(1, totalTax + totalDiscount);
  const taxSplit = Math.round((totalTax / combinedTotal) * 100);
  const discountSplit = 100 - taxSplit;

  const taxRingData = [
    { name: 'Total Tax', value: totalTax, color: '#681D1C' },
    {
      name: 'Remaining Gross',
      value: Math.max(0, safeGross - totalTax),
      color: 'rgba(104, 29, 28, 0.14)',
    },
  ];

  const discountRingData = [
    { name: 'Total Discount', value: totalDiscount, color: '#D94B38' },
    {
      name: 'Remaining Gross',
      value: Math.max(0, safeGross - totalDiscount),
      color: 'rgba(217, 75, 56, 0.16)',
    },
  ];

  const combinedRingData = [
    { name: 'Total Tax', value: totalTax, color: '#681D1C' },
    { name: 'Total Discount', value: totalDiscount, color: '#D94B38' },
  ];

  return (
    <section
      aria-label="Tax and Discount Circular Graphs"
      className="jevan-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#681D1C]/10">
        <div>
          <h2 className="font-display text-[15px] font-bold text-[#2B1B18]">
            Tax &amp; Discount Breakdown
          </h2>
          <p className="mt-0.5 text-xs text-[#756560]">
            Circular share of GST collected and promotional discounts vs gross sell
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#756560]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#681D1C]" />
            Total Tax ({taxSplit}%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D94B38]" />
            Total Discount ({discountSplit}%)
          </span>
          {dateFilter && onDateFilterChange && (
            <DateFilterDropdown
              value={dateFilter}
              onChange={onDateFilterChange}
              ariaLabel="Filter tax and discount breakdown by date"
              compact
            />
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        {/* CIRCLE 1: TOTAL TAX */}
        <div className="jevan-glass-warm flex items-center gap-4 rounded-2xl p-4">
          <div className="relative h-28 w-28 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={taxRingData}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  innerRadius={34}
                  outerRadius={48}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                >
                  {taxRingData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [formatINR(value), name]}
                  contentStyle={{
                    borderRadius: '12px',
                    background: 'rgba(255, 252, 248, 0.9)',
                    backdropFilter: 'blur(12px)',
                    borderColor: 'rgba(255, 255, 255, 0.85)',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <Percent className="h-3.5 w-3.5 text-[#681D1C]" />
              <span className="text-xs font-bold tabular-nums text-[#2B1B18]">
                {taxShare}%
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#521413]/80">
              Total Tax
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#2B1B18]">
              {formatINR(totalTax)}
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#15965B]">
              <TrendingUp className="h-3.5 w-3.5" />
              +{taxChange}%{' '}
              <span className="font-normal text-[#756560]">{comparisonLabel}</span>
            </p>
          </div>
        </div>

        {/* CIRCLE 2: TOTAL DISCOUNT */}
        <div className="jevan-glass-warm flex items-center gap-4 rounded-2xl p-4">
          <div className="relative h-28 w-28 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={discountRingData}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  innerRadius={34}
                  outerRadius={48}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                >
                  {discountRingData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [formatINR(value), name]}
                  contentStyle={{
                    borderRadius: '12px',
                    background: 'rgba(255, 252, 248, 0.9)',
                    backdropFilter: 'blur(12px)',
                    borderColor: 'rgba(255, 255, 255, 0.85)',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <Tag className="h-3.5 w-3.5 text-[#D94B38]" />
              <span className="text-xs font-bold tabular-nums text-[#2B1B18]">
                {discountShare}%
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#521413]/80">
              Total Discount
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#2B1B18]">
              {formatINR(totalDiscount)}
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#15965B]">
              <TrendingUp className="h-3.5 w-3.5" />
              +{discountChange}%{' '}
              <span className="font-normal text-[#756560]">{comparisonLabel}</span>
            </p>
          </div>
        </div>

        {/* CIRCLE 3: COMBINED TAX VS DISCOUNT RATIO */}
        <div className="jevan-glass-subtle flex items-center gap-4 rounded-2xl p-4">
          <div className="relative h-28 w-28 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={combinedRingData}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  innerRadius={34}
                  outerRadius={48}
                  paddingAngle={3}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                >
                  {combinedRingData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [formatINR(value), name]}
                  contentStyle={{
                    borderRadius: '12px',
                    background: 'rgba(255, 252, 248, 0.9)',
                    backdropFilter: 'blur(12px)',
                    borderColor: 'rgba(255, 255, 255, 0.85)',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-semibold uppercase text-[#756560]">
                Ratio
              </span>
              <span className="text-xs font-bold tabular-nums text-[#681D1C]">
                {taxSplit}/{discountSplit}
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#521413]/80">
              Combined Total
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#681D1C]">
              {formatINR(totalTax + totalDiscount)}
            </p>
            <p className="mt-1 text-xs text-[#756560]">
              Tax {taxSplit}% • Discount {discountSplit}%
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
