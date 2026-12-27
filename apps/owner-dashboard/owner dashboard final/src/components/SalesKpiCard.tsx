import React, { useEffect, useRef } from 'react';
import { LucideIcon, MoreVertical, TrendingDown, TrendingUp } from 'lucide-react';
import { SalesBreakdownRow } from '../data/dashboardData';
import { formatINR, formatIndianDecimal } from '../utils/format';

interface SalesKpiCardProps {
  id: string;
  label: string;
  amount: number;
  changePercent: number;
  subtitle: string;
  icon: LucideIcon;
  sparkline: number[];
  breakdownRows: SalesBreakdownRow[];
  isBreakdownOpen: boolean;
  onToggleBreakdown: () => void;
  onCloseBreakdown: () => void;
  popoverAlign?: 'left' | 'right';
}

export const SalesKpiCard: React.FC<SalesKpiCardProps> = ({
  id,
  label,
  amount,
  changePercent,
  subtitle,
  icon: Icon,
  sparkline,
  breakdownRows,
  isBreakdownOpen,
  onToggleBreakdown,
  onCloseBreakdown,
  popoverAlign = 'left',
}) => {
  const cardRef = useRef<HTMLElement>(null);
  const isPositive = changePercent >= 0;

  useEffect(() => {
    if (!isBreakdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        onCloseBreakdown();
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseBreakdown();
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isBreakdownOpen, onCloseBreakdown]);

  const minVal = Math.min(...sparkline);
  const maxVal = Math.max(...sparkline);
  const range = Math.max(1, maxVal - minVal);
  const width = 54;
  const height = 24;
  const padY = 3;

  const points = sparkline.map((val, idx) => {
    const x = (idx / Math.max(1, sparkline.length - 1)) * width;
    const y = height - padY - ((val - minVal) / range) * (height - padY * 2);
    return { x, y };
  });

  const linePath = points.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    const prev = arr[i - 1];
    const cx = ((prev.x + pt.x) / 2).toFixed(1);
    return `${acc} Q ${cx} ${prev.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, '');

  const lastPoint = points[points.length - 1];

  return (
    <article
      ref={cardRef}
      className={`jevan-card jevan-card-hover relative flex flex-col justify-between p-3.5 sm:p-4 min-w-0 ${
        isBreakdownOpen ? 'z-30' : 'z-10'
      }`}
    >
      {/* Top Row: Icon + Label + Three-dot menu button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="jevan-btn-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
            <Icon className="h-3.5 w-3.5" />
          </div>
          <span className="truncate text-[11.5px] font-bold uppercase tracking-wider text-[#5A4B46]">
            {label}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleBreakdown}
          aria-expanded={isBreakdownOpen}
          aria-controls={`${id}-breakdown`}
          aria-label={`View ${label} breakdown`}
          title={`${label} details`}
          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
            isBreakdownOpen
              ? 'jevan-btn-glass-active'
              : 'text-[#5A4B46] hover:bg-[#F7EAE0]/80 hover:text-[#681D1C]'
          }`}
        >
          <MoreVertical className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Main Value + Sparkline */}
      <div className="mt-2.5 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-lg sm:text-xl font-bold tracking-tight tabular-nums text-[#1F1210] truncate">
            {formatINR(amount)}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px]">
            <span
              className={`inline-flex items-center gap-0.5 font-semibold ${
                isPositive ? 'text-[#15965B]' : 'text-[#DC4545]'
              }`}
            >
              {isPositive ? (
                <TrendingUp className="h-3.5 w-3.5" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" />
              )}
              {isPositive ? '+' : ''}
              {changePercent}%
            </span>
            <span className="text-[#7F6F69] truncate">{subtitle}</span>
          </div>
        </div>

        {/* Mini decorative line chart on the right side */}
        <div className="shrink-0 pb-0.5" aria-hidden="true">
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="overflow-visible"
          >
            <path
              d={linePath}
              fill="none"
              stroke={isPositive ? '#A43833' : '#DC4545'}
              strokeWidth="2"
              strokeLinecap="round"
            />
            {lastPoint && (
              <circle
                cx={lastPoint.x}
                cy={lastPoint.y}
                r="2.75"
                fill="#FFFFFF"
                stroke={isPositive ? '#681D1C' : '#DC4545'}
                strokeWidth="2"
              />
            )}
          </svg>
        </div>
      </div>

      {/* 3-Dot Sales Breakdown Popover */}
      {isBreakdownOpen && (
        <div
          id={`${id}-breakdown`}
          role="dialog"
          aria-label={`${label} breakdown`}
          className={`jevan-glass-popover absolute top-14 w-[275px] sm:w-[295px] max-w-[88vw] rounded-2xl p-4 z-40 ${
            popoverAlign === 'right' ? 'right-2' : 'left-2 sm:left-4'
          }`}
        >
          <div className="space-y-2.5">
            {breakdownRows.map((row) => (
              <div
                key={row.label}
                className={`flex items-center justify-between gap-4 text-[13px] ${
                  row.isTotal
                    ? 'border-t border-[#681D1C]/15 pt-2.5 mt-2.5 font-bold text-[#1F1210]'
                    : 'font-medium text-[#3A2925]'
                }`}
              >
                <span>{row.label}</span>
                <span
                  className={`tabular-nums ${
                    row.isTotal
                      ? 'text-[#681D1C] font-bold'
                      : row.amount < 0
                      ? 'text-[#DC4545]'
                      : 'text-[#1F1210]'
                  }`}
                >
                  {formatIndianDecimal(row.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );
};
