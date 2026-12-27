import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
} from 'lucide-react';
import { OutletNavRoute } from '../../data/outletOperationsData';
import {
  ActivityCategory,
  OperationalAlertItem,
  OperationalAlertSeverity,
  RecentActivityItem,
} from '../../services/outletDashboardService';
import { DateFilterDropdown, DateFilterValue } from '../DateFilterDropdown';
import { SectionEmptyState } from './OutletDashboardStates';

interface OutletAlertsAndActivityRowProps {
  alerts: OperationalAlertItem[];
  activities: RecentActivityItem[];
  alertsFilter: DateFilterValue;
  onAlertsFilterChange: (next: DateFilterValue) => void;
  activitiesFilter: DateFilterValue;
  onActivitiesFilterChange: (next: DateFilterValue) => void;
  onNavigateOutlet: (route: OutletNavRoute) => void;
}

const ALERT_BADGE: Record<OperationalAlertSeverity, string> = {
  Critical: 'bg-[#FEE2E2] text-[#DC4545]',
  High: 'bg-[#FEF3C7] text-[#B45309]',
  Warning: 'bg-[#F7EAE0] text-[#681D1C]',
};

const ACTIVITY_PAGE_SIZE = 5;

export const OutletAlertsAndActivityRow: React.FC<
  OutletAlertsAndActivityRowProps
> = ({
  alerts,
  activities,
  alertsFilter,
  onAlertsFilterChange,
  activitiesFilter,
  onActivitiesFilterChange,
  onNavigateOutlet,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'All' | ActivityCategory>(
    'All'
  );
  const [page, setPage] = useState(1);

  const filteredActivities = useMemo(() => {
    if (categoryFilter === 'All') return activities;
    return activities.filter((a) => a.category === categoryFilter);
  }, [activities, categoryFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredActivities.length / ACTIVITY_PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedActivities = filteredActivities.slice(
    (safePage - 1) * ACTIVITY_PAGE_SIZE,
    safePage * ACTIVITY_PAGE_SIZE
  );

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* LEFT: Alerts and Pending Tasks */}
      <div className="jevan-card flex flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
            <div>
              <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#681D1C]" />
                Alerts &amp; Pending Tasks
                {alerts.length > 0 && (
                  <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[10.5px] font-bold text-[#DC4545]">
                    {alerts.length}
                  </span>
                )}
              </h2>
              <p className="mt-0.5 text-xs text-[#7F6F69]">
                Actionable operational exceptions requiring attention
              </p>
            </div>
            <DateFilterDropdown
              value={alertsFilter}
              onChange={onAlertsFilterChange}
              ariaLabel="Filter operational alerts by date"
              compact
            />
          </div>

          {alerts.length === 0 ? (
            <div className="mt-4">
              <SectionEmptyState
                title="All operational tasks clear"
                description="No delayed orders, critical stockouts, pending approvals, or unclosed registers."
              />
            </div>
          ) : (
            <div className="mt-3.5 space-y-2.5">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="jevan-glass-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl p-3.5"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          ALERT_BADGE[alert.severity]
                        }`}
                      >
                        {alert.severity}
                      </span>
                      <p className="text-xs font-bold text-[#1F1210] truncate">
                        {alert.title}
                      </p>
                    </div>
                    <p className="text-[11.5px] text-[#5A4B46]">
                      {alert.description}
                    </p>
                    {alert.timestamp && (
                      <p className="text-[10.5px] text-[#7F6F69]">
                        Recorded: {alert.timestamp}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateOutlet(alert.targetRoute)}
                    className="jevan-btn-primary inline-flex shrink-0 items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                  >
                    <span>{alert.actionLabel}</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Recent Activities */}
      <div className="jevan-card flex flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
            <div>
              <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#681D1C]" />
                Recent Activities
              </h2>
              <p className="mt-0.5 text-xs text-[#7F6F69]">
                Latest outlet orders, stock updates, expenses &amp; audit events
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <DateFilterDropdown
                value={activitiesFilter}
                onChange={(next) => {
                  onActivitiesFilterChange(next);
                  setPage(1);
                }}
                ariaLabel="Filter recent activities by date"
                compact
              />
              <select
                aria-label="Filter recent activities by category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value as 'All' | ActivityCategory);
                  setPage(1);
                }}
                className="jevan-btn-glass h-8 rounded-xl px-2.5 text-[11px] font-semibold text-[#1F1210] focus:outline-none cursor-pointer"
              >
                <option value="All">All Categories</option>
                <option value="Order">Order</option>
                <option value="Inventory">Inventory</option>
                <option value="Purchase">Purchase</option>
                <option value="Expense">Expense</option>
                <option value="Staff">Staff</option>
                <option value="Cash Closing">Cash Closing</option>
                <option value="Audit">Audit</option>
              </select>
            </div>
          </div>

          {paginatedActivities.length === 0 ? (
            <div className="mt-4">
              <SectionEmptyState
                title="No activity records match"
                description="Try switching the activity category filter or refreshing."
              />
            </div>
          ) : (
            <div className="mt-3.5 space-y-2">
              {paginatedActivities.map((act) => (
                <div
                  key={act.id}
                  className="jevan-glass-subtle flex items-start justify-between gap-3 rounded-xl px-3.5 py-2.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#F7EAE0] px-1.5 py-0.5 text-[10px] font-bold text-[#681D1C]">
                        <ClipboardCheck className="h-2.5 w-2.5" />
                        {act.category}
                      </span>
                      <span className="text-[11px] font-semibold text-[#5A4B46]">
                        {act.actorName}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#1F1210]">
                      {act.description}
                    </p>
                  </div>

                  <span className="shrink-0 text-[10.5px] font-medium text-[#7F6F69] tabular-nums">
                    {act.timestamp}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        {filteredActivities.length > ACTIVITY_PAGE_SIZE && (
          <div className="mt-3 flex items-center justify-between border-t border-[#681D1C]/10 pt-3 text-[11px] text-[#5A4B46]">
            <span>
              Page <strong className="text-[#1F1210]">{safePage}</strong> of{' '}
              <strong className="text-[#1F1210]">{totalPages}</strong> (
              {filteredActivities.length} logs)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="jevan-btn-glass inline-flex h-7 w-7 items-center justify-center rounded-lg disabled:opacity-40 cursor-pointer"
                aria-label="Previous activities page"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="jevan-btn-glass inline-flex h-7 w-7 items-center justify-center rounded-lg disabled:opacity-40 cursor-pointer"
                aria-label="Next activities page"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
