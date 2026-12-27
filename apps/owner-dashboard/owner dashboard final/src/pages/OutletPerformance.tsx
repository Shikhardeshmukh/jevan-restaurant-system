import React from 'react';
import { ArrowLeft, Building2, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import {
  DateRangeKey,
  OUTLETS,
  OutletId,
  getLiveOrderMetrics,
  getSalesSnapshot,
} from '../data/dashboardData';
import { formatINR } from '../utils/format';

interface OutletPerformanceProps {
  dateRange: DateRangeKey;
  customDays: number;
  selectedOutlet: OutletId;
  onSelectOutlet: (id: OutletId) => void;
  onBackToDashboard: () => void;
}

export const OutletPerformance: React.FC<OutletPerformanceProps> = ({
  dateRange,
  customDays,
  selectedOutlet,
  onSelectOutlet,
  onBackToDashboard,
}) => {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2D6C8] bg-white text-[#2B1B18] hover:border-[#681D1C] hover:text-[#681D1C] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#2B1B18]">
              Dynamic Outlet Performance
            </h1>
            <p className="text-sm text-[#756560]">
              Side-by-side revenue, channel split, and verification health across your restaurants
            </p>
          </div>
        </div>
      </div>

      <div className="jevan-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#EFE6DA] bg-[#FBF7F1] text-[11px] font-bold uppercase tracking-wider text-[#756560]">
                <th className="px-5 py-3.5">Outlet</th>
                <th className="px-4 py-3.5">Verification</th>
                <th className="px-4 py-3.5 text-right">Gross Sell</th>
                <th className="px-4 py-3.5 text-right">Net Sell</th>
                <th className="px-4 py-3.5 text-right">Online</th>
                <th className="px-4 py-3.5 text-right">Offline</th>
                <th className="px-4 py-3.5 text-right">Orders</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4ECE0] text-sm">
              {OUTLETS.map((outlet) => {
                const sales = getSalesSnapshot(outlet.id, dateRange, customDays);
                const orders = getLiveOrderMetrics(outlet.id, dateRange, customDays);
                const isSelected = selectedOutlet === outlet.id;

                return (
                  <tr
                    key={outlet.id}
                    className={`transition-colors hover:bg-[#FBF7F1] ${
                      isSelected ? 'bg-[#F7EAE0]/45' : ''
                    }`}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7EAE0] text-[#681D1C]">
                          <Building2 className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-[#2B1B18]">{outlet.name}</p>
                          <p className="text-xs text-[#756560]">
                            Mgr: {outlet.manager} • {outlet.city}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      {outlet.verificationStatus === 'verified' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-xs font-semibold text-[#15965B]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verified
                        </span>
                      ) : outlet.verificationStatus === 'pending' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#B45309]">
                          <Clock className="h-3.5 w-3.5" />
                          Pending
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-xs font-semibold text-[#DC4545]">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Action Needed
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-4 text-right font-semibold tabular-nums text-[#2B1B18]">
                      {formatINR(sales.grossSell)}
                    </td>
                    <td className="px-4 py-4 text-right font-semibold tabular-nums text-[#681D1C]">
                      {formatINR(sales.netSell)}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums text-[#2B1B18]">
                      {formatINR(sales.onlineSell)}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums text-[#2B1B18]">
                      {formatINR(sales.offlineSell)}
                    </td>
                    <td className="px-4 py-4 text-right font-semibold tabular-nums text-[#2B1B18]">
                      {orders.totalOrders}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectOutlet(outlet.id);
                          onBackToDashboard();
                        }}
                        className="rounded-lg bg-[#681D1C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#521413] cursor-pointer"
                      >
                        Focus Outlet
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
