import React from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import { OutletNavRoute } from '../../data/outletOperationsData';
import { StaffOverviewSummary } from '../../services/outletDashboardService';
import { DateFilterDropdown, DateFilterValue } from '../DateFilterDropdown';
import { SectionEmptyState } from './OutletDashboardStates';

interface OutletStaffOverviewRowProps {
  staffOverview: StaffOverviewSummary;
  filter: DateFilterValue;
  onFilterChange: (next: DateFilterValue) => void;
  onNavigateOutlet: (route: OutletNavRoute) => void;
}

export const OutletStaffOverviewRow: React.FC<OutletStaffOverviewRowProps> = ({
  staffOverview,
  filter,
  onFilterChange,
  onNavigateOutlet,
}) => {
  const stats = [
    {
      label: 'Total Employees',
      value: staffOverview.totalEmployees,
      icon: Users,
      tone: 'bg-[#F7EAE0] text-[#681D1C]',
      valueTone: 'text-[#1F1210]',
    },
    {
      label: 'Currently On Duty',
      value: staffOverview.onDutyCount,
      icon: UserCheck,
      tone: 'bg-[#E6F6EE] text-[#15965B]',
      valueTone: 'text-[#15965B]',
    },
    {
      label: 'Employees Absent',
      value: staffOverview.absentCount,
      icon: UserMinus,
      tone: 'bg-[#FEE2E2] text-[#DC4545]',
      valueTone:
        staffOverview.absentCount > 0 ? 'text-[#DC4545]' : 'text-[#1F1210]',
    },
    {
      label: 'Pending Attendance',
      value: staffOverview.pendingAttendanceCount,
      icon: CalendarClock,
      tone: 'bg-[#FEF3C7] text-[#B45309]',
      valueTone:
        staffOverview.pendingAttendanceCount > 0
          ? 'text-[#B45309]'
          : 'text-[#1F1210]',
    },
  ];

  return (
    <section className="jevan-card p-4 sm:p-5" aria-label="Staff Overview">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
        <div>
          <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
            <Users className="h-4 w-4 text-[#681D1C]" />
            Staff Overview
          </h2>
          <p className="mt-0.5 text-xs text-[#7F6F69]">
            Live shift roster &amp; attendance compliance
            {staffOverview.lateCount > 0 && (
              <span className="ml-1.5 font-semibold text-[#B45309]">
                • {staffOverview.lateCount} late check-in
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DateFilterDropdown
            value={filter}
            onChange={onFilterChange}
            ariaLabel="Filter staff overview by date"
            compact
          />
          <button
            type="button"
            onClick={() => onNavigateOutlet('outlet-staff-employees')}
            className="jevan-btn-glass inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#681D1C] cursor-pointer"
          >
            <span>View Staff</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {staffOverview.totalEmployees === 0 ? (
        <div className="mt-4">
          <SectionEmptyState
            title="No staff records found"
            description="Add outlet employees to track duty status and attendance."
            actionLabel="Manage Staff"
            onAction={() => onNavigateOutlet('outlet-staff-employees')}
          />
        </div>
      ) : (
        <div className="mt-3.5 space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="jevan-glass-subtle flex items-center justify-between gap-3 rounded-2xl p-3.5"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-[#5A4B46]">
                      {stat.label}
                    </p>
                    <p
                      className={`mt-1 font-display text-2xl font-extrabold tabular-nums ${stat.valueTone}`}
                    >
                      {stat.value}
                    </p>
                  </div>
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${stat.tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
              );
            })}
          </div>

          {staffOverview.activeStaffNames.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#5A4B46]">
              <span className="font-semibold text-[#7F6F69]">On duty now:</span>
              {staffOverview.activeStaffNames.map((name) => (
                <span
                  key={name}
                  className="rounded-full bg-[#E6F6EE] px-2.5 py-0.5 font-semibold text-[#15965B]"
                >
                  {name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
