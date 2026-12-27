import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  Clock,
  LayoutGrid,
} from 'lucide-react';
import { OutletNavRoute } from '../../data/outletOperationsData';
import {
  InventoryAlertItem,
  InventoryAlertSeverity,
  TableOccupancySummary,
} from '../../services/outletDashboardService';
import { DateFilterDropdown, DateFilterValue } from '../DateFilterDropdown';
import { SectionEmptyState } from './OutletDashboardStates';

interface OutletFloorAndInventoryRowProps {
  tableOccupancy: TableOccupancySummary;
  inventoryAlerts: InventoryAlertItem[];
  tableFilter: DateFilterValue;
  onTableFilterChange: (next: DateFilterValue) => void;
  inventoryFilter: DateFilterValue;
  onInventoryFilterChange: (next: DateFilterValue) => void;
  onNavigateOutlet: (route: OutletNavRoute) => void;
}

const SEVERITY_STYLES: Record<InventoryAlertSeverity, string> = {
  'Critical Stock': 'bg-[#FEE2E2] text-[#DC4545]',
  'Low Stock': 'bg-[#FEF3C7] text-[#B45309]',
  'Reorder Required': 'bg-[#F7EAE0] text-[#681D1C]',
};

export const OutletFloorAndInventoryRow: React.FC<
  OutletFloorAndInventoryRowProps
> = ({
  tableOccupancy,
  inventoryAlerts,
  tableFilter,
  onTableFilterChange,
  inventoryFilter,
  onInventoryFilterChange,
  onNavigateOutlet,
}) => {
  const occupancyPct =
    tableOccupancy.totalTables > 0
      ? Math.round(
          (tableOccupancy.occupiedTables / tableOccupancy.totalTables) * 100
        )
      : 0;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* LEFT: Table Occupancy Overview */}
      <div className="jevan-card flex flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
            <div>
              <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
                <LayoutGrid className="h-4 w-4 text-[#681D1C]" />
                Table Occupancy Overview
              </h2>
              <p className="mt-0.5 text-xs text-[#7F6F69]">
                Live dining floor availability &amp; seating turnover
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <DateFilterDropdown
                value={tableFilter}
                onChange={onTableFilterChange}
                ariaLabel="Filter table occupancy by date"
                compact
              />
              <button
                type="button"
                onClick={() => onNavigateOutlet('outlet-table-floor-plan')}
                className="jevan-btn-glass inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#681D1C] cursor-pointer"
              >
                <span>View Floor Plan</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {tableOccupancy.totalTables === 0 ? (
            <div className="mt-4">
              <SectionEmptyState
                title="No dining tables configured"
                description="Add floor tables in Table Management to monitor live occupancy."
                actionLabel="Open Table Management"
                onAction={() => onNavigateOutlet('outlet-table-floor-plan')}
              />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {/* Utilization Bar */}
              <div className="jevan-glass-subtle rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#5A4B46]">
                    Floor Utilization
                  </span>
                  <span className="font-display font-bold tabular-nums text-[#681D1C]">
                    {occupancyPct}% Occupied ({tableOccupancy.occupiedTables}/
                    {tableOccupancy.totalTables})
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFE4D8]">
                  <div
                    className="h-full rounded-full bg-[#681D1C] transition-all duration-300"
                    style={{ width: `${occupancyPct}%` }}
                  />
                </div>
              </div>

              {/* 5 Table Occupancy Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="jevan-glass-subtle rounded-xl p-3">
                  <p className="text-[11px] font-semibold text-[#7F6F69]">
                    Total Tables
                  </p>
                  <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[#1F1210]">
                    {tableOccupancy.totalTables}
                  </p>
                </div>

                <div className="jevan-glass-subtle rounded-xl p-3">
                  <p className="text-[11px] font-semibold text-[#7F6F69]">
                    Available
                  </p>
                  <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[#15965B]">
                    {tableOccupancy.availableTables}
                  </p>
                </div>

                <div className="jevan-glass-subtle rounded-xl p-3">
                  <p className="text-[11px] font-semibold text-[#7F6F69]">
                    Occupied
                  </p>
                  <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[#D94B38]">
                    {tableOccupancy.occupiedTables}
                  </p>
                </div>

                <div className="jevan-glass-subtle rounded-xl p-3">
                  <p className="text-[11px] font-semibold text-[#7F6F69]">
                    Reserved
                  </p>
                  <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[#B45309]">
                    {tableOccupancy.reservedTables}
                  </p>
                </div>

                <div className="jevan-glass-subtle col-span-2 rounded-xl p-3 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-[#7F6F69]">
                      Avg Occupancy Duration
                    </p>
                    <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[#1F1210]">
                      {tableOccupancy.avgOccupancyMinutes !== null
                        ? `${tableOccupancy.avgOccupancyMinutes} mins`
                        : '—'}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7EAE0] text-[#681D1C]">
                    <Clock className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Inventory Alerts */}
      <div className="jevan-card flex flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#681D1C]/10">
            <div>
              <h2 className="font-display text-[15px] font-bold text-[#1F1210] flex items-center gap-2">
                <Boxes className="h-4 w-4 text-[#681D1C]" />
                Inventory Alerts
                {inventoryAlerts.length > 0 && (
                  <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[10.5px] font-bold text-[#DC4545]">
                    {inventoryAlerts.length}
                  </span>
                )}
              </h2>
              <p className="mt-0.5 text-xs text-[#7F6F69]">
                Ingredients below par level or requiring immediate reorder
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <DateFilterDropdown
                value={inventoryFilter}
                onChange={onInventoryFilterChange}
                ariaLabel="Filter inventory alerts by date"
                compact
              />
              <button
                type="button"
                onClick={() => onNavigateOutlet('outlet-inv-low-stock')}
                className="jevan-btn-glass inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#681D1C] cursor-pointer"
              >
                <span>View Inventory</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {inventoryAlerts.length === 0 ? (
            <div className="mt-4">
              <SectionEmptyState
                title="All stock levels healthy"
                description="No ingredients are currently below their minimum par threshold."
                actionLabel="Open Stock Overview"
                onAction={() => onNavigateOutlet('outlet-inv-overview')}
              />
            </div>
          ) : (
            <div className="mt-3.5 space-y-2.5 max-h-[250px] overflow-y-auto jevan-scroll pr-1">
              {inventoryAlerts.map((item) => (
                <div
                  key={item.id}
                  className="jevan-glass-subtle flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#1F1210]">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5A4B46] tabular-nums">
                      Available:{' '}
                      <strong className="text-[#1F1210]">
                        {item.availableQty} {item.unit}
                      </strong>{' '}
                      • Min Stock:{' '}
                      <strong>
                        {item.minStockLevel} {item.unit}
                      </strong>
                    </p>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                      SEVERITY_STYLES[item.severity]
                    }`}
                  >
                    <AlertTriangle className="h-3 w-3" />
                    {item.severity}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
