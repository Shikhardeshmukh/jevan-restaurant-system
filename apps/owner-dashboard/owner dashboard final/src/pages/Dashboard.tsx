import React, { useEffect, useState } from 'react';
import {
  Coins,
  Download,
  Globe,
  Store,
  Wallet,
} from 'lucide-react';
import {
  ChartFilterKey,
  DATE_RANGE_OPTIONS,
  DateRangeKey,
  OutletId,
  OutletInfo,
  SalesBreakdownRow,
  getCustomRangeDays,
  getKpiSparkline,
  getLiveOrderMetrics,
  getSalesSnapshot,
  getSalesTrendData,
} from '../data/dashboardData';
import { DateFilterDropdown, DateFilterValue } from '../components/DateFilterDropdown';
import { VerificationCard } from '../components/VerificationCard';
import { SalesKpiCard } from '../components/SalesKpiCard';
import { LiveOrderSummary } from '../components/LiveOrderSummary';
import { SalesTrendChart } from '../components/SalesTrendChart';
import { TaxDiscountCard } from '../components/TaxDiscountCard';
import { io } from 'socket.io-client';
import { API_BASE, apiRequest, getToken } from '../services/api';
import { LiveManagementPanel } from '../components/LiveManagementPanel';

interface DashboardProps {
  selectedOutlet: OutletId;
  outlets: OutletInfo[];
  dateRange: DateRangeKey;
  onDateRangeChange: (range: DateRangeKey) => void;
  customStartDate: string;
  customEndDate: string;
  onCustomStartChange: (date: string) => void;
  onCustomEndChange: (date: string) => void;
  chartFilter: ChartFilterKey;
  onChartFilterChange: (filter: ChartFilterKey) => void;
  onOpenVerificationModal: () => void;
  onViewAllOrders: () => void;
  onExportSuccess: (filename: string) => void;
  hideVerification?: boolean;
}

type KpiCardKey = 'gross' | 'net' | 'online' | 'offline';

export const Dashboard: React.FC<DashboardProps> = ({
  selectedOutlet,
  outlets,
  dateRange,
  onDateRangeChange,
  customStartDate,
  customEndDate,
  onCustomStartChange,
  onCustomEndChange,
  chartFilter,
  onChartFilterChange,
  onOpenVerificationModal,
  onViewAllOrders,
  onExportSuccess,
  hideVerification = false,
}) => {
  const [openBreakdownCard, setOpenBreakdownCard] = useState<KpiCardKey | null>(null);
  const [liveOrderOutlet, setLiveOrderOutlet] = useState<OutletId>(selectedOutlet);
  const [trendOutlet, setTrendOutlet] = useState<OutletId>(selectedOutlet);
  const [liveOrderFilter, setLiveOrderFilter] = useState<DateFilterValue>({
    range: dateRange,
    customStartDate,
    customEndDate,
  });
  const [taxDiscountFilter, setTaxDiscountFilter] = useState<DateFilterValue>({
    range: dateRange,
    customStartDate,
    customEndDate,
  });

  const [liveSync, setLiveSync] = useState<{
    kpis: { totalRevenue: number; totalOrders: number; activeOrdersCount: number; completedOrders: number; totalTax?: number; totalDiscount?: number; avgOrderValue?: number };
    tables: { total: number; available: number; occupied: number };
    reservationsToday: number;
    pendingWaiterCalls: any[];
  } | null>(null);
  const [liveReport, setLiveReport] = useState<any>(null);

  useEffect(() => {
    setLiveOrderOutlet(selectedOutlet);
    setTrendOutlet(selectedOutlet);
  }, [selectedOutlet]);

  useEffect(() => {
    if (!getToken()) return;
    let active = true;
    const rangeParam =
      dateRange === 'yesterday' ? 'yesterday'
        : dateRange === 'last7' || dateRange === 'thisWeek' ? 'week'
        : dateRange === 'last30' || dateRange === 'thisMonth' || dateRange === 'lastMonth' ? 'month'
        : 'today';
    const fetchAll = () => {
      apiRequest('/api/dashboard/summary')
        .then((data) => { if (active && data?.kpis) setLiveSync(data); })
        .catch(() => {});
      const qs = dateRange === 'custom' && customStartDate && customEndDate
        ? `from=${encodeURIComponent(customStartDate)}&to=${encodeURIComponent(customEndDate)}`
        : `range=${rangeParam}`;
      apiRequest(`/api/reports/overview?${qs}`)
        .then((data) => { if (active && data?.summary) setLiveReport(data); })
        .catch(() => {});
    };
    fetchAll();
    const timer = setInterval(fetchAll, 15000);
    const socket = io(API_BASE, { auth: { token: getToken() }, reconnection: true });
    socket.on('connect', () => socket.emit('join:room', 'owner'));
    socket.on('order:new', fetchAll);
    socket.on('order:updated', fetchAll);
    socket.on('order:settled', fetchAll);
    socket.on('table:updated', fetchAll);
    socket.on('reservation:new', fetchAll);
    socket.on('inventory:updated', fetchAll);
    return () => {
      active = false;
      clearInterval(timer);
      socket.disconnect();
    };
  }, [dateRange, customStartDate, customEndDate]);

  const customDays = getCustomRangeDays(customStartDate, customEndDate);
  const mockSales = getSalesSnapshot(selectedOutlet, dateRange, customDays);
  const realSummary = liveReport?.summary;
  const srcSum = (keys: string[]) =>
    (liveReport?.sourceBreakdown || [])
      .filter((x: any) => keys.includes(x.source))
      .reduce((s: number, x: any) => s + (x.amount || 0), 0);
  const realOnline = srcSum(['QR', 'Website', 'Swiggy', 'Zomato']);
  const realOffline = srcSum(['POS', 'Captain', 'Phone', 'Direct']);
  const sales = realSummary
    ? {
        ...mockSales,
        grossSell: realSummary.totalRevenue,
        netSell: realSummary.netEstimate,
        onlineSell: realOnline,
        offlineSell: realOffline,
        tax: realSummary.totalTax,
        discount: realSummary.totalDiscount,
        grossChange: 0,
        netChange: 0,
        onlineChange: 0,
        offlineChange: 0,
        taxChange: 0,
        discountChange: 0,
        grossBreakdown: {
          coreAmount: realSummary.totalSubtotal,
          discount: realSummary.totalDiscount,
          deliveryCharge: 0,
          containerCharge: 0,
          serviceCharge: 0,
          tax: realSummary.totalTax,
          waivedOff: 0,
          roundOff: 0,
        },
        netBreakdown: {
          grossSell: realSummary.totalRevenue,
          tax: realSummary.totalTax,
          expenses: realSummary.totalExpenses,
        },
        onlineBreakdown: { swiggy: 0, zomato: 0, directOnline: realOnline },
        offlineBreakdown: { dineIn: realOffline, pickUp: 0 },
      }
    : {
        ...mockSales,
        grossSell: 0,
        netSell: 0,
        onlineSell: 0,
        offlineSell: 0,
        tax: 0,
        discount: 0,
        grossChange: 0,
        netChange: 0,
        onlineChange: 0,
        offlineChange: 0,
        taxChange: 0,
        discountChange: 0,
      };

  const liveOrderCustomDays = getCustomRangeDays(
    liveOrderFilter.customStartDate,
    liveOrderFilter.customEndDate
  );
  const liveOrders = getLiveOrderMetrics(
    liveOrderOutlet,
    liveOrderFilter.range,
    liveOrderCustomDays
  );

  const taxSales = sales;

  const trendData = getSalesTrendData(
    trendOutlet,
    chartFilter,
    customStartDate,
    customEndDate
  );

  const activeRangeMeta =
    DATE_RANGE_OPTIONS.find((opt) => opt.key === dateRange) ?? DATE_RANGE_OPTIONS[0];

  const comparisonLabel =
    dateRange === 'today' ? 'vs last period' : activeRangeMeta.comparisonLabel;

  const taxRangeMeta =
    DATE_RANGE_OPTIONS.find((opt) => opt.key === taxDiscountFilter.range) ??
    DATE_RANGE_OPTIONS[0];
  const taxComparisonLabel =
    taxDiscountFilter.range === 'today'
      ? 'vs last period'
      : taxRangeMeta.comparisonLabel;

  const grossRows: SalesBreakdownRow[] = [
    { label: 'Core Amount', amount: sales.grossBreakdown.coreAmount },
    { label: '- Discount', amount: -sales.grossBreakdown.discount },
    { label: 'Delivery Charge', amount: sales.grossBreakdown.deliveryCharge },
    { label: 'Container Charge', amount: sales.grossBreakdown.containerCharge },
    { label: 'Service Charge', amount: sales.grossBreakdown.serviceCharge },
    { label: 'Tax', amount: sales.grossBreakdown.tax },
    { label: '- Waived Off', amount: -sales.grossBreakdown.waivedOff },
    { label: 'Round Off', amount: sales.grossBreakdown.roundOff },
    { label: 'Gross Sales', amount: sales.grossSell, isTotal: true },
  ];

  const netRows: SalesBreakdownRow[] = [
    { label: 'Core Amount', amount: sales.grossBreakdown.coreAmount },
    { label: '- Discount', amount: -sales.grossBreakdown.discount },
    { label: 'Net Sales', amount: sales.netSell, isTotal: true },
  ];

  const onlineRows: SalesBreakdownRow[] = [
    { label: 'Swiggy', amount: sales.onlineBreakdown.swiggy },
    { label: 'Zomato', amount: sales.onlineBreakdown.zomato },
    { label: 'Direct Online', amount: sales.onlineBreakdown.directOnline },
    { label: 'Online Sales', amount: sales.onlineSell, isTotal: true },
  ];

  const offlineRows: SalesBreakdownRow[] = [
    { label: 'Dine In', amount: sales.offlineBreakdown.dineIn },
    { label: 'Pick Up', amount: sales.offlineBreakdown.pickUp },
    { label: 'Offline Sales', amount: sales.offlineSell, isTotal: true },
  ];

  const handleExportCsv = () => {
    const outletLabel =
      selectedOutlet === 'all'
        ? 'All Outlets'
        : outlets.find((o) => o.id === selectedOutlet)?.name ?? selectedOutlet;

    const csvRows = [
      ['Metric', 'Value'],
      ['Outlet', outletLabel],
      ['Date Range', activeRangeMeta.label],
      ['Gross Sales (INR)', String(sales.grossSell)],
      ['Core Amount (INR)', String(sales.grossBreakdown.coreAmount)],
      ['Discount (INR)', String(sales.grossBreakdown.discount)],
      ['Delivery Charge (INR)', String(sales.grossBreakdown.deliveryCharge)],
      ['Container Charge (INR)', String(sales.grossBreakdown.containerCharge)],
      ['Service Charge (INR)', String(sales.grossBreakdown.serviceCharge)],
      ['Tax (INR)', String(sales.tax)],
      ['Waived Off (INR)', String(sales.grossBreakdown.waivedOff)],
      ['Round Off (INR)', String(sales.grossBreakdown.roundOff)],
      ['Net Sales (INR)', String(sales.netSell)],
      ['Online Sales (INR)', String(sales.onlineSell)],
      ['Offline Sales (INR)', String(sales.offlineSell)],
      ['Total Orders', String(liveOrders.totalOrders)],
      ['Dine In Orders', String(liveOrders.dineIn)],
      ['Pick Up Orders', String(liveOrders.pickUp)],
      ['Delivery Orders', String(liveOrders.delivery)],
    ];

    const csvContent = csvRows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const filename = `jevan-sales-${selectedOutlet}-${dateRange}.csv`;

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onExportSuccess(filename);
  };

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* 1. VERIFICATION SECTION (hidden on individual outlet dashboards) */}
      {!hideVerification && (
        <VerificationCard
          selectedOutlet={selectedOutlet}
          outlets={outlets}
          onViewDetails={onOpenVerificationModal}
        />
      )}

      {/* 2. TODAY FILTER + EXPORT BUTTON (right of filter) + ALL 4 SELL CONTAINERS IN ONE LINE */}
      <section aria-label="Sales Statistics" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="font-display text-sm font-bold text-[#1F1210]">
            Sales Summary
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <DateFilterDropdown
              value={{ range: dateRange, customStartDate, customEndDate }}
              onChange={(next) => {
                onDateRangeChange(next.range);
                onCustomStartChange(next.customStartDate);
                onCustomEndChange(next.customEndDate);
                setLiveOrderFilter(next);
                setTaxDiscountFilter(next);
                if (next.range === 'today' || next.range === 'yesterday') {
                  onChartFilterChange('today');
                } else if (next.range === 'last7' || next.range === 'thisWeek') {
                  onChartFilterChange('7days');
                } else if (
                  next.range === 'last30' ||
                  next.range === 'thisMonth' ||
                  next.range === 'lastMonth'
                ) {
                  onChartFilterChange('30days');
                } else {
                  onChartFilterChange('custom');
                }
              }}
              ariaLabel="Filter overall dashboard by date"
            />

            {/* Export Button to the right of Today filter */}
            <button
              type="button"
              onClick={handleExportCsv}
              className="jevan-btn-primary inline-flex h-8.5 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer"
              title="Export sales summary CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Live MongoDB Sync Strip */}
        {liveSync && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-bold">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live MongoDB Sync Active</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-medium">
              <span>Revenue: <strong>₹{liveSync.kpis.totalRevenue.toLocaleString('en-IN')}</strong></span>
              <span>Orders: <strong>{liveSync.kpis.totalOrders}</strong> ({liveSync.kpis.activeOrdersCount} active)</span>
              <span>Tables: <strong>{liveSync.tables.occupied}/{liveSync.tables.total}</strong> occupied</span>
              <span>Bookings Today: <strong>{liveSync.reservationsToday}</strong></span>
              <span>Waiter Calls: <strong>{liveSync.pendingWaiterCalls?.length || 0}</strong></span>
            </div>
          </div>
        )}

        {/* All 4 Sell Data Containers in the same horizontal line */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <SalesKpiCard
            id="gross-sell"
            label="Gross Sell"
            amount={sales.grossSell}
            changePercent={sales.grossChange}
            subtitle={comparisonLabel}
            icon={Coins}
            sparkline={getKpiSparkline(sales.grossSell, 0)}
            breakdownRows={grossRows}
            isBreakdownOpen={openBreakdownCard === 'gross'}
            onToggleBreakdown={() =>
              setOpenBreakdownCard((prev) => (prev === 'gross' ? null : 'gross'))
            }
            onCloseBreakdown={() => setOpenBreakdownCard(null)}
            popoverAlign="left"
          />
          <SalesKpiCard
            id="net-sell"
            label="Net Sell"
            amount={sales.netSell}
            changePercent={sales.netChange}
            subtitle={comparisonLabel}
            icon={Wallet}
            sparkline={getKpiSparkline(sales.netSell, 1)}
            breakdownRows={netRows}
            isBreakdownOpen={openBreakdownCard === 'net'}
            onToggleBreakdown={() =>
              setOpenBreakdownCard((prev) => (prev === 'net' ? null : 'net'))
            }
            onCloseBreakdown={() => setOpenBreakdownCard(null)}
            popoverAlign="left"
          />
          <SalesKpiCard
            id="online-sell"
            label="Online Sell"
            amount={sales.onlineSell}
            changePercent={sales.onlineChange}
            subtitle={comparisonLabel}
            icon={Globe}
            sparkline={getKpiSparkline(sales.onlineSell, 2)}
            breakdownRows={onlineRows}
            isBreakdownOpen={openBreakdownCard === 'online'}
            onToggleBreakdown={() =>
              setOpenBreakdownCard((prev) => (prev === 'online' ? null : 'online'))
            }
            onCloseBreakdown={() => setOpenBreakdownCard(null)}
            popoverAlign="left"
          />
          <SalesKpiCard
            id="offline-sell"
            label="Offline Sell"
            amount={sales.offlineSell}
            changePercent={sales.offlineChange}
            subtitle={comparisonLabel}
            icon={Store}
            sparkline={getKpiSparkline(sales.offlineSell, 3)}
            breakdownRows={offlineRows}
            isBreakdownOpen={openBreakdownCard === 'offline'}
            onToggleBreakdown={() =>
              setOpenBreakdownCard((prev) => (prev === 'offline' ? null : 'offline'))
            }
            onCloseBreakdown={() => setOpenBreakdownCard(null)}
            popoverAlign="right"
          />
        </div>
      </section>

      {/* 3. SALES TREND GRAPH (below Sell data containers) */}
      <SalesTrendChart
        data={trendData}
        filter={chartFilter}
        onFilterChange={onChartFilterChange}
        selectedOutlet={trendOutlet}
        onSelectOutlet={setTrendOutlet}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        onCustomStartChange={onCustomStartChange}
        onCustomEndChange={onCustomEndChange}
      />

      {/* 4. LIVE ORDER SERVICES / SUMMARY */}
      <LiveOrderSummary
        metrics={liveOrders}
        selectedOutlet={liveOrderOutlet}
        onSelectOutlet={setLiveOrderOutlet}
        onViewAllOrders={onViewAllOrders}
        dateFilter={liveOrderFilter}
        onDateFilterChange={setLiveOrderFilter}
      />

      {/* 5. TAX & DISCOUNT IN CIRCULAR GRAPH FORM */}
      <TaxDiscountCard
        totalTax={taxSales.tax}
        taxChange={taxSales.taxChange}
        totalDiscount={taxSales.discount}
        discountChange={taxSales.discountChange}
        grossSell={taxSales.grossSell}
        comparisonLabel={taxComparisonLabel}
        dateFilter={taxDiscountFilter}
        onDateFilterChange={setTaxDiscountFilter}
      />

      {/* 6. LIVE OPERATIONS COMMAND CENTER (100% REAL MONGODB CRUD & ANALYTICS) */}
      <LiveManagementPanel />
    </div>
  );
};
