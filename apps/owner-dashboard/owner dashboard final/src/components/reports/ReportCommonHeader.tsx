import React from 'react';
import {
  Calendar,
  FileSpreadsheet,
  FileText,
  Printer,
  RefreshCw,
  Store,
} from 'lucide-react';
import { DateRangeKey, OutletInfo } from '../../data/dashboardData';
import { AuthRole, SpecificOutletId } from '../../data/outletOperationsData';

export const STANDARD_REPORT_DATE_OPTIONS: {
  key: DateRangeKey;
  label: string;
}[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'thisWeek', label: 'This Week' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'lastMonth', label: 'Previous Month' },
  { key: 'custom', label: 'Custom Date Range' },
];

interface ReportCommonHeaderProps {
  title: string;
  subtitle: string;
  icon?: React.ReactNode;
  authRole: AuthRole;
  authorizedOutlets: OutletInfo[];
  outletScope: string;
  allowAllOutlets?: boolean;
  onOutletScopeChange: (scope: string) => void;
  dateRange: DateRangeKey;
  onDateRangeChange: (range: DateRangeKey) => void;
  customStartDate: string;
  customEndDate: string;
  onCustomStartDateChange: (val: string) => void;
  onCustomEndDateChange: (val: string) => void;
  onRefresh: () => void;
  refreshing?: boolean;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onPrint: () => void;
  extraFilters?: React.ReactNode;
}

export function resolveAuthorizedOutlets(
  allOutlets: OutletInfo[],
  authRole: AuthRole,
  assignedOutletId: SpecificOutletId
): OutletInfo[] {
  const specific = allOutlets.filter((o) => o.id !== 'jevan-store');
  if (authRole === 'owner') return specific;
  const matched = specific.find((o) => o.id === assignedOutletId);
  return matched ? [matched] : specific.slice(0, 1);
}

export const ReportCommonHeader: React.FC<ReportCommonHeaderProps> = ({
  title,
  subtitle,
  icon,
  authRole,
  authorizedOutlets,
  outletScope,
  allowAllOutlets = false,
  onOutletScopeChange,
  dateRange,
  onDateRangeChange,
  customStartDate,
  customEndDate,
  onCustomStartDateChange,
  onCustomEndDateChange,
  onRefresh,
  refreshing = false,
  onExportExcel,
  onExportPdf,
  onPrint,
  extraFilters,
}) => {
  return (
    <section className="jevan-card p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            {icon}
            <span>{title}</span>
          </h1>
          <p className="mt-0.5 text-xs text-[#5A4B46]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
            />
            {refreshing ? 'Refreshing' : 'Refresh'}
          </button>

          <div className="inline-flex items-center rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] p-0.5">
            <button
              type="button"
              onClick={onExportExcel}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#15803D] hover:bg-[#F0FDF4] cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Excel
            </button>
            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#681D1C] hover:bg-[#F6F0E8] cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              PDF
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#5A4B46] hover:bg-[#F6F0E8] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>
          </div>
        </div>
      </div>

      {/* Authorized Outlet + Date Filters + Custom Range + Page-specific filters */}
      <div className="flex flex-wrap items-end gap-2.5 pt-2.5 border-t border-[#EFE7DE]">
        {/* Authorized Outlet Selector */}
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
          <span className="inline-flex items-center gap-1">
            <Store className="h-3 w-3 text-[#681D1C]" />
            Outlet
          </span>
          <select
            value={outletScope}
            disabled={authRole !== 'owner'}
            onChange={(e) => onOutletScopeChange(e.target.value)}
            className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210] disabled:opacity-75"
          >
            {authRole === 'owner' && allowAllOutlets && (
              <option value="all-authorized">All Authorized Outlets</option>
            )}
            {authorizedOutlets.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} ({o.outletCode})
              </option>
            ))}
          </select>
        </label>

        {/* Date Range Filter */}
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3 text-[#681D1C]" />
            Date Range
          </span>
          <select
            value={dateRange}
            onChange={(e) => onDateRangeChange(e.target.value as DateRangeKey)}
            className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-semibold text-[#1F1210]"
          >
            {STANDARD_REPORT_DATE_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        {dateRange === 'custom' && (
          <>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
              <span>From</span>
              <input
                type="date"
                value={customStartDate}
                max={customEndDate}
                onChange={(e) => onCustomStartDateChange(e.target.value)}
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs text-[#1F1210]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#5A4B46]">
              <span>To</span>
              <input
                type="date"
                value={customEndDate}
                min={customStartDate}
                onChange={(e) => onCustomEndDateChange(e.target.value)}
                className="rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-2.5 py-1.5 text-xs text-[#1F1210]"
              />
            </label>
          </>
        )}

        {extraFilters}
      </div>
    </section>
  );
};
