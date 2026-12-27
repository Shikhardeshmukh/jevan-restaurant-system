import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  FileSearch,
  FileText,
  Info,
  PackageCheck,
  Plus,
  ShoppingCart,
  Store,
  X,
} from 'lucide-react';
import {
  CLOSING_TRACKER_DAYS,
  INITIAL_CLOSING_TRACKER_ROWS,
  INITIAL_INVENTORY_ITEMS,
  INITIAL_PENDING_PURCHASES_AFTER_SALE,
  INITIAL_PURCHASE_ORDERS,
  InventoryCategory,
  InventoryStockItem,
  OUTLETS,
  OutletId,
  PendingPurchaseAfterSaleItem,
  PurchaseOrderRecord,
  PurchaseOrderStatus,
} from '../data/dashboardData';
import { formatINR } from '../utils/format';

export type InventoryTabRoute =
  | 'inventory-stock-summary'
  | 'inventory-closing-stock'
  | 'inventory-po-approval'
  | 'inventory-pending-purchases';

interface InventoryPageProps {
  activeTab: InventoryTabRoute;
  onSelectTab: (tab: InventoryTabRoute) => void;
  selectedOutlet: OutletId;
  onActionToast: (msg: string) => void;
  hideOutletSelector?: boolean;
  purchaseOrders?: PurchaseOrderRecord[];
  onPurchaseOrdersChange?: React.Dispatch<
    React.SetStateAction<PurchaseOrderRecord[]>
  >;
}

const CATEGORIES: ('ALL' | InventoryCategory)[] = [
  'ALL',
  'Dairy & Paneer',
  'Grains & Flours',
  'Spices & Oils',
  'Vegetables & Fresh',
  'Beverages & Packaging',
];

function formatQty3(value: number): string {
  return value.toFixed(3);
}

export const InventoryPage: React.FC<InventoryPageProps> = ({
  activeTab,
  selectedOutlet,
  onActionToast,
  hideOutletSelector = selectedOutlet !== 'all',
  purchaseOrders: controlledPurchaseOrders,
  onPurchaseOrdersChange,
}) => {
  // 1. Stock Summary Report state
  const [stockItems] = useState<InventoryStockItem[]>(INITIAL_INVENTORY_ITEMS);
  const [draftRawMaterial, setDraftRawMaterial] = useState('');
  const [draftCategory, setDraftCategory] = useState<'ALL' | InventoryCategory>('ALL');
  const [draftRestaurant, setDraftRestaurant] = useState<OutletId>(selectedOutlet);
  const [unitType, setUnitType] = useState<'Purchase Unit' | 'Consumption Unit'>(
    'Purchase Unit'
  );
  const [fromDate, setFromDate] = useState('2026-12-09');
  const [toDate, setToDate] = useState('2026-12-09');
  const [appliedStockFilters, setAppliedStockFilters] = useState({
    rawMaterial: '',
    category: 'ALL' as 'ALL' | InventoryCategory,
    restaurant: selectedOutlet,
  });

  React.useEffect(() => {
    setDraftRestaurant(selectedOutlet);
    setAppliedStockFilters((prev) => ({
      ...prev,
      restaurant: selectedOutlet,
    }));
  }, [selectedOutlet]);
  const [sortAsc, setSortAsc] = useState(true);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  // 2. Closing Stock Tracker state
  const [closingRows, setClosingRows] = useState(INITIAL_CLOSING_TRACKER_ROWS);
  const [closingOutletFilter, setClosingOutletFilter] =
    useState<OutletId>(selectedOutlet);
  React.useEffect(() => {
    setClosingOutletFilter(selectedOutlet);
  }, [selectedOutlet]);

  // 3. PO Approval Consolidated List state
  const [localPurchaseOrders, setLocalPurchaseOrders] = useState<
    PurchaseOrderRecord[]
  >(INITIAL_PURCHASE_ORDERS);
  const purchaseOrders = controlledPurchaseOrders ?? localPurchaseOrders;
  const setPurchaseOrders =
    onPurchaseOrdersChange ?? setLocalPurchaseOrders;
  const [poDraftOutlet, setPoDraftOutlet] = useState<OutletId>(selectedOutlet);
  const [poStartDate, setPoStartDate] = useState('2026-12-01');
  const [poEndDate, setPoEndDate] = useState('2026-12-31');
  const [poAppliedFilters, setPoAppliedFilters] = useState({
    outlet: selectedOutlet,
    startDate: '2026-12-01',
    endDate: '2026-12-31',
  });
  const [createPoOpen, setCreatePoOpen] = useState(false);
  const [newPoOutlet, setNewPoOutlet] =
    useState<Exclude<OutletId, 'all'>>('indore');
  const [newPoVendor, setNewPoVendor] = useState('');
  const [newPoItems, setNewPoItems] = useState('');
  const [newPoAmount, setNewPoAmount] = useState('');

  // 4. Pending Purchases after Sale state
  const [pendingPurchases, setPendingPurchases] = useState<
    PendingPurchaseAfterSaleItem[]
  >(INITIAL_PENDING_PURCHASES_AFTER_SALE);
  const [ppDraftOutlet, setPpDraftOutlet] = useState<OutletId>(selectedOutlet);
  const [ppStartDate, setPpStartDate] = useState('2026-12-03');
  const [ppEndDate, setPpEndDate] = useState('2026-12-10');
  const [ppAppliedFilters, setPpAppliedFilters] = useState({
    outlet: selectedOutlet,
    startDate: '2026-12-03',
    endDate: '2026-12-10',
  });
  const [ppExportMenuOpen, setPpExportMenuOpen] = useState(false);

  // Computed Stock Summary Rows
  const filteredStockRows = useMemo(() => {
    const effectiveOutlet =
      appliedStockFilters.restaurant !== 'all'
        ? appliedStockFilters.restaurant
        : selectedOutlet;

    const list = stockItems.filter((item) => {
      if (effectiveOutlet !== 'all' && item.outletId !== effectiveOutlet) {
        return false;
      }
      if (
        appliedStockFilters.category !== 'ALL' &&
        item.category !== appliedStockFilters.category
      ) {
        return false;
      }
      if (appliedStockFilters.rawMaterial.trim()) {
        const q = appliedStockFilters.rawMaterial.trim().toLowerCase();
        if (
          !item.name.toLowerCase().includes(q) &&
          !item.sku.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) =>
      sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
    );
  }, [stockItems, appliedStockFilters, selectedOutlet, sortAsc]);

  const handleSearchStock = () => {
    setAppliedStockFilters({
      rawMaterial: draftRawMaterial,
      category: draftCategory,
      restaurant: hideOutletSelector ? selectedOutlet : draftRestaurant,
    });
  };

  const handleClearStock = () => {
    const resetOutlet = hideOutletSelector ? selectedOutlet : 'all';
    setDraftRawMaterial('');
    setDraftCategory('ALL');
    setDraftRestaurant(resetOutlet);
    setFromDate('2026-12-09');
    setToDate('2026-12-09');
    setAppliedStockFilters({
      rawMaterial: '',
      category: 'ALL',
      restaurant: resetOutlet,
    });
  };

  const handleExportStockReport = (formatLabel: string) => {
    const scale = unitType === 'Consumption Unit' ? 1 : 1;
    const headers = [
      'Raw Material',
      'Opening (A)',
      'Purchase (B)',
      'Excess (C)',
      'Total In',
      'Consumed (D)',
      'Wastage (E)',
      'Normal Loss (F)',
      'Transfer (G)',
      'Shortage (H)',
      'Production (I)',
      'Total Out',
      'Closing Stock',
      'Closing Summary',
      'Difference',
    ];
    const rows = filteredStockRows.map((r) => {
      const factor = unitType === 'Consumption Unit' ? r.purchaseUnitFactor * scale : 1;
      const open = r.openingStock * factor;
      const purch = r.purchaseQty * factor;
      const exc = r.excessQty * factor;
      const totalIn = open + purch + exc;

      const cons = r.consumedQty * factor;
      const wast = r.wastageQty * factor;
      const norm = r.normalLossQty * factor;
      const trf = r.transferQty * factor;
      const shrt = r.shortageQty * factor;
      const prod = r.productionQty * factor;
      const totalOut = cons + wast + norm + trf + shrt + prod;

      const closingStk = r.closingStock * factor;
      const closingSum = totalIn - totalOut;
      const diff = closingStk - closingSum;

      return [
        r.name,
        formatQty3(open),
        formatQty3(purch),
        formatQty3(exc),
        formatQty3(totalIn),
        formatQty3(cons),
        formatQty3(wast),
        formatQty3(norm),
        formatQty3(trf),
        formatQty3(shrt),
        formatQty3(prod),
        formatQty3(totalOut),
        formatQty3(closingStk),
        formatQty3(closingSum),
        formatQty3(diff),
      ];
    });

    const csv = [headers, ...rows]
      .map((row) => row.map((c) => `"${c}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock-summary-report-${fromDate}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportMenuOpen(false);
    onActionToast(`Exported ${formatLabel} (stock-summary-report-${fromDate}.csv)`);
  };

  // Closing Stock Tracker derived metrics
  const visibleClosingRows = useMemo(() => {
    const effective =
      closingOutletFilter !== 'all' ? closingOutletFilter : selectedOutlet;
    return effective === 'all'
      ? closingRows
      : closingRows.filter((r) => r.outletId === effective);
  }, [closingRows, closingOutletFilter, selectedOutlet]);

  const closingMetrics = useMemo(() => {
    const todayKey = '2026-12-09';
    const outletsTracked = visibleClosingRows.length;
    const closedToday = visibleClosingRows.filter(
      (r) => r.statuses[todayKey] === 'Updated'
    ).length;
    const pendingToday = outletsTracked - closedToday;
    const totalPossible = outletsTracked * CLOSING_TRACKER_DAYS.length;
    const totalUpdates7d = visibleClosingRows.reduce((sum, row) => {
      return (
        sum +
        CLOSING_TRACKER_DAYS.filter((d) => row.statuses[d.dateKey] === 'Updated')
          .length
      );
    }, 0);
    return {
      outletsTracked,
      closedToday,
      pendingToday,
      totalUpdates7d,
      totalPossible,
    };
  }, [visibleClosingRows]);

  const toggleOutletDayStatus = (
    outletId: Exclude<OutletId, 'all'>,
    dateKey: string
  ) => {
    setClosingRows((prev) =>
      prev.map((row) => {
        if (row.outletId !== outletId) return row;
        const nextStatus =
          row.statuses[dateKey] === 'Updated' ? 'Pending' : 'Updated';
        return {
          ...row,
          statuses: { ...row.statuses, [dateKey]: nextStatus },
        };
      })
    );
    onActionToast('Updated outlet closing-stock status.');
  };

  const handleExportClosingMatrix = () => {
    const headers = [
      'Outlet',
      ...CLOSING_TRACKER_DAYS.map((d) => `${d.dayLabel} ${d.dateLabel}`),
      'Updated (7d)',
    ];
    const rows = visibleClosingRows.map((row) => {
      const updatedCount = CLOSING_TRACKER_DAYS.filter(
        (d) => row.statuses[d.dateKey] === 'Updated'
      ).length;
      return [
        `${row.outletDisplayName} (${row.outletCode})`,
        ...CLOSING_TRACKER_DAYS.map((d) => row.statuses[d.dateKey]),
        `${updatedCount}/7`,
      ];
    });
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${c}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `closing-stock-tracker-7d.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onActionToast('Exported closing-stock-tracker-7d.csv');
  };

  // PO Approval Consolidated List filtered rows
  const filteredPOs = useMemo(() => {
    const effectiveOutlet =
      poAppliedFilters.outlet !== 'all' ? poAppliedFilters.outlet : selectedOutlet;

    return purchaseOrders.filter((po) => {
      if (effectiveOutlet !== 'all' && po.outletId !== effectiveOutlet) {
        return false;
      }
      if (
        poAppliedFilters.startDate &&
        po.isoDate < poAppliedFilters.startDate
      ) {
        return false;
      }
      if (poAppliedFilters.endDate && po.isoDate > poAppliedFilters.endDate) {
        return false;
      }
      return true;
    });
  }, [purchaseOrders, poAppliedFilters, selectedOutlet]);

  const handlePoSearch = () => {
    setPoAppliedFilters({
      outlet: poDraftOutlet,
      startDate: poStartDate,
      endDate: poEndDate,
    });
  };

  const handlePoShowAll = () => {
    setPoDraftOutlet('all');
    setPoStartDate('2026-12-01');
    setPoEndDate('2026-12-31');
    setPoAppliedFilters({
      outlet: 'all',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
  };

  const handlePoDecision = (id: string, status: PurchaseOrderStatus) => {
    setPurchaseOrders((prev) =>
      prev.map((po) => (po.id === id ? { ...po, status } : po))
    );
    const target = purchaseOrders.find((p) => p.id === id);
    if (target) {
      onActionToast(`${target.poNumber} marked as ${status}.`);
    }
  };

  const handleCreatePo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPoVendor.trim() || !newPoItems.trim() || !newPoAmount.trim()) return;
    const nextNum = `PO-2026-${Math.floor(1050 + Math.random() * 899)}`;
    const newRecord: PurchaseOrderRecord = {
      id: `po-${Date.now()}`,
      poNumber: nextNum,
      outletId: newPoOutlet,
      vendorName: newPoVendor.trim(),
      itemsSummary: newPoItems.trim(),
      itemCount: newPoItems.split(',').length,
      totalAmount: Number(newPoAmount) || 0,
      requestedBy: 'Riya Sharma',
      requestedDate: '09 Dec 2026',
      isoDate: '2026-12-09',
      expectedDelivery: '10 Dec 2026, 09:00 AM',
      status: 'Pending Approval',
    };
    setPurchaseOrders((prev) => [newRecord, ...prev]);
    setCreatePoOpen(false);
    setNewPoVendor('');
    setNewPoItems('');
    setNewPoAmount('');
    onActionToast(`Created ${nextNum} for approval.`);
  };

  // Pending Purchases after Sale
  const filteredPendingAfterSale = useMemo(() => {
    const effectiveOutlet =
      ppAppliedFilters.outlet !== 'all' ? ppAppliedFilters.outlet : selectedOutlet;

    return pendingPurchases.filter((p) => {
      if (effectiveOutlet !== 'all' && p.outletId !== effectiveOutlet) {
        return false;
      }
      if (ppAppliedFilters.startDate && p.isoDate < ppAppliedFilters.startDate) {
        return false;
      }
      if (ppAppliedFilters.endDate && p.isoDate > ppAppliedFilters.endDate) {
        return false;
      }
      return true;
    });
  }, [pendingPurchases, ppAppliedFilters, selectedOutlet]);

  const handlePpSearch = () => {
    setPpAppliedFilters({
      outlet: ppDraftOutlet,
      startDate: ppStartDate,
      endDate: ppEndDate,
    });
  };

  const handlePpShowAll = () => {
    setPpDraftOutlet('all');
    setPpStartDate('2026-11-25');
    setPpEndDate('2026-12-10');
    setPpAppliedFilters({
      outlet: 'all',
      startDate: '2026-11-25',
      endDate: '2026-12-10',
    });
  };

  const handleExportPendingPurchases = (label: string) => {
    const headers = [
      'Ingredient',
      'Outlet',
      'Dishes Sold',
      'Auto-Deducted',
      'Remaining',
      'Replenish Qty',
      'Estimated Cost (INR)',
      'Urgency',
      'Date',
    ];
    const rows = filteredPendingAfterSale.map((item) => [
      item.itemName,
      OUTLETS.find((o) => o.id === item.outletId)?.name ?? item.outletId,
      String(item.soldDishesCount),
      `${item.autoDeductedQty} ${item.unit}`,
      `${item.remainingStock} ${item.unit}`,
      `${item.requiredQty} ${item.unit}`,
      String(item.estimatedCost),
      item.urgency,
      item.isoDate,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${c}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pending-purchases-after-sale.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setPpExportMenuOpen(false);
    onActionToast(`Exported ${label} (pending-purchases-after-sale.csv)`);
  };

  const handleRaisePoFromSale = (item: PendingPurchaseAfterSaleItem) => {
    const nextNum = `PO-2026-${Math.floor(1050 + Math.random() * 899)}`;
    const createdPo: PurchaseOrderRecord = {
      id: `po-${Date.now()}`,
      poNumber: nextNum,
      outletId: item.outletId,
      vendorName: 'Auto-Replenish Preferred Vendor',
      itemsSummary: `${item.itemName} (${item.requiredQty} ${item.unit})`,
      itemCount: 1,
      totalAmount: item.estimatedCost,
      requestedBy: 'POS Auto-Replenish',
      requestedDate: '09 Dec 2026',
      isoDate: '2026-12-09',
      expectedDelivery: '10 Dec 2026, 08:00 AM',
      status: 'Pending Approval',
    };
    setPurchaseOrders((prev) => [createdPo, ...prev]);
    setPendingPurchases((prev) =>
      prev.map((p) => (p.id === item.id ? { ...p, poRaised: true } : p))
    );
    onActionToast(`Generated ${nextNum} for ${item.itemName}.`);
  };

  return (
    <div className="space-y-4">
      {/* =====================================================================
          VIEW 1: CONSOLIDATED STOCK SUMMARY -> Stock Summary Report
         ===================================================================== */}
      {activeTab === 'inventory-stock-summary' && (
        <div className="space-y-4">
          {/* Header: Stock Summary Overview + Export dropdown */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-lg font-bold text-[#1F1210]">
                Stock Summary Overview
              </h1>
              <p className="text-xs text-[#5A4B46]">
                Overall stock summary across{' '}
                {(appliedStockFilters.restaurant !== 'all'
                  ? appliedStockFilters.restaurant
                  : selectedOutlet) === 'all'
                  ? 'All Outlets'
                  : OUTLETS.find(
                      (o) =>
                        o.id ===
                        (appliedStockFilters.restaurant !== 'all'
                          ? appliedStockFilters.restaurant
                          : selectedOutlet)
                    )?.name ?? 'Selected Outlet'}
              </p>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setExportMenuOpen((prev) => !prev)}
                className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 text-[#681D1C]" />
                <span>Export</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
              </button>

              {exportMenuOpen && (
                <div className="jevan-glass-popover absolute right-0 mt-1.5 w-44 rounded-xl p-1 z-30">
                  <button
                    type="button"
                    onClick={() => handleExportStockReport('CSV')}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#681D1C]" />
                    Export as CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportStockReport('Excel CSV')}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0] cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#681D1C]" />
                    Export for Excel
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Main Report Card: Filters + 15-Column Ledger Table */}
          <section className="jevan-card overflow-hidden">
            {/* Filter Controls */}
            <div className="border-b border-[#681D1C]/12 p-4 space-y-3">
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  hideOutletSelector ? 'lg:grid-cols-4' : 'lg:grid-cols-5'
                } gap-3`}
              >
                <div>
                  <label className="block text-xs font-bold text-[#1F1210] mb-1">
                    Raw Material
                  </label>
                  <input
                    type="text"
                    value={draftRawMaterial}
                    onChange={(e) => setDraftRawMaterial(e.target.value)}
                    placeholder="Search raw material..."
                    className="jevan-glass-subtle h-9 w-full rounded-xl px-3 text-xs text-[#1F1210] placeholder:text-[#7F6F69] focus:border-[#681D1C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F1210] mb-1">
                    Category
                  </label>
                  <div className="relative">
                    <select
                      value={draftCategory}
                      onChange={(e) =>
                        setDraftCategory(e.target.value as 'ALL' | InventoryCategory)
                      }
                      className="jevan-btn-glass h-9 w-full appearance-none rounded-xl px-3 pr-8 text-xs font-medium cursor-pointer"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c === 'ALL' ? 'All' : c}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
                  </div>
                </div>

                {!hideOutletSelector && (
                  <div>
                    <label className="block text-xs font-bold text-[#1F1210] mb-1">
                      Outlet
                    </label>
                    <div className="relative">
                      <select
                        value={draftRestaurant}
                        onChange={(e) => setDraftRestaurant(e.target.value as OutletId)}
                        className="jevan-btn-glass h-9 w-full appearance-none rounded-xl px-3 pr-8 text-xs font-medium cursor-pointer"
                      >
                        <option value="all">All Outlets</option>
                        {OUTLETS.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#1F1210] mb-1">
                    Unit Type
                  </label>
                  <div className="relative">
                    <select
                      value={unitType}
                      onChange={(e) =>
                        setUnitType(
                          e.target.value as 'Purchase Unit' | 'Consumption Unit'
                        )
                      }
                      className="jevan-btn-glass h-9 w-full appearance-none rounded-xl px-3 pr-8 text-xs font-medium cursor-pointer"
                    >
                      <option value="Purchase Unit">Purchase Unit</option>
                      <option value="Consumption Unit">Consumption Unit</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F1210] mb-1">
                    From Date
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="jevan-btn-glass h-9 w-full rounded-xl px-3 text-xs font-medium cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <div className="w-full sm:w-44">
                  <label className="block text-xs font-bold text-[#1F1210] mb-1">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="jevan-btn-glass h-9 w-full rounded-xl px-3 text-xs font-medium cursor-pointer"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSearchStock}
                  className="jevan-btn-primary h-9 rounded-xl px-5 text-xs font-semibold cursor-pointer"
                >
                  Search
                </button>

                <button
                  type="button"
                  onClick={handleClearStock}
                  className="jevan-btn-glass h-9 rounded-xl px-5 text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* 15-Column Stock Summary Ledger Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1220px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB]/85 font-bold text-[#1F1210]">
                    <th className="px-3.5 py-3 min-w-[155px]">
                      <button
                        type="button"
                        onClick={() => setSortAsc((prev) => !prev)}
                        className="inline-flex items-center gap-1 font-bold hover:text-[#681D1C] cursor-pointer"
                      >
                        <span>Raw Material</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-2.5 py-3">Opening (A)</th>
                    <th className="px-2.5 py-3">
                      <span className="inline-flex items-center gap-1">
                        Purchase (B)
                        <Info className="h-3 w-3 text-[#7F6F69]" />
                      </span>
                    </th>
                    <th className="px-2.5 py-3">Excess (C)</th>
                    <th className="bg-[#F7EAE0]/90 px-2.5 py-3 text-[#681D1C]">
                      <span className="inline-flex items-center gap-1">
                        Total
                        <Info className="h-3 w-3 text-[#681D1C]" />
                      </span>
                    </th>
                    <th className="px-2.5 py-3">Consumed (D)</th>
                    <th className="px-2.5 py-3">Wastage (E)</th>
                    <th className="px-2.5 py-3">Normal Loss (F)</th>
                    <th className="px-2.5 py-3">
                      <span className="inline-flex items-center gap-1">
                        Transfer (G)
                        <Info className="h-3 w-3 text-[#7F6F69]" />
                      </span>
                    </th>
                    <th className="px-2.5 py-3">Shortage (H)</th>
                    <th className="px-2.5 py-3">Production (I)</th>
                    <th className="bg-[#F7EAE0]/90 px-2.5 py-3 text-[#681D1C]">
                      <span className="inline-flex items-center gap-1">
                        Total
                        <Info className="h-3 w-3 text-[#681D1C]" />
                      </span>
                    </th>
                    <th className="px-2.5 py-3">
                      <span className="inline-flex items-center gap-1">
                        Closing Stock
                        <Info className="h-3 w-3 text-[#7F6F69]" />
                      </span>
                    </th>
                    <th className="px-2.5 py-3">
                      <span className="inline-flex items-center gap-1">
                        Closing Summary
                        <Info className="h-3 w-3 text-[#7F6F69]" />
                      </span>
                    </th>
                    <th className="px-3 py-3">Difference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/10">
                  {filteredStockRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={15}
                        className="px-6 py-10 text-center text-sm text-[#5A4B46]"
                      >
                        No raw materials match your current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredStockRows.map((r) => {
                      const factor =
                        unitType === 'Consumption Unit' ? r.purchaseUnitFactor : 1;
                      const open = r.openingStock * factor;
                      const purch = r.purchaseQty * factor;
                      const exc = r.excessQty * factor;
                      const totalIn = open + purch + exc;

                      const cons = r.consumedQty * factor;
                      const wast = r.wastageQty * factor;
                      const norm = r.normalLossQty * factor;
                      const trf = r.transferQty * factor;
                      const shrt = r.shortageQty * factor;
                      const prod = r.productionQty * factor;
                      const totalOut = cons + wast + norm + trf + shrt + prod;

                      const closingStk = r.closingStock * factor;
                      const closingSum = totalIn - totalOut;
                      const diff = closingStk - closingSum;

                      return (
                        <tr
                          key={r.id}
                          className="hover:bg-[#F8F3EB]/75 tabular-nums transition-colors"
                        >
                          <td className="px-3.5 py-3 font-medium text-[#1F1210]">
                            <div>{r.name}</div>
                            {!hideOutletSelector &&
                              appliedStockFilters.restaurant === 'all' && (
                                <span className="mt-0.5 inline-block rounded bg-[#F7EAE0] px-1.5 py-0.5 text-[10px] font-semibold text-[#681D1C]">
                                  {OUTLETS.find((o) => o.id === r.outletId)
                                    ?.name ?? r.outletId}
                                </span>
                              )}
                          </td>
                          <td className="px-2.5 py-3 text-[#1F1210]">
                            {formatQty3(open)}
                          </td>
                          <td className="px-2.5 py-3 font-medium text-[#15965B]">
                            {formatQty3(purch)}
                          </td>
                          <td className="px-2.5 py-3 font-medium text-[#15965B]">
                            {formatQty3(exc)}
                          </td>
                          <td className="bg-[#F7EAE0]/55 px-2.5 py-3 font-semibold text-[#1F1210]">
                            {formatQty3(totalIn)}
                          </td>
                          <td className="px-2.5 py-3 font-medium text-[#15965B]">
                            {formatQty3(cons)}
                          </td>
                          <td className="px-2.5 py-3 font-medium text-[#15965B]">
                            {formatQty3(wast)}
                          </td>
                          <td className="px-2.5 py-3 font-medium text-[#15965B]">
                            {formatQty3(norm)}
                          </td>
                          <td className="px-2.5 py-3 font-medium text-[#15965B]">
                            {formatQty3(trf)}
                          </td>
                          <td className="px-2.5 py-3 font-medium text-[#15965B]">
                            {formatQty3(shrt)}
                          </td>
                          <td className="px-2.5 py-3 font-medium text-[#15965B]">
                            {formatQty3(prod)}
                          </td>
                          <td className="bg-[#F7EAE0]/55 px-2.5 py-3 font-semibold text-[#1F1210]">
                            {formatQty3(totalOut)}
                          </td>
                          <td className="px-2.5 py-3 text-[#1F1210]">
                            {formatQty3(closingStk)}
                          </td>
                          <td className="px-2.5 py-3 text-[#1F1210]">
                            {formatQty3(closingSum)}
                          </td>
                          <td
                            className={`px-3 py-3 font-semibold ${
                              diff < 0
                                ? 'text-[#DC4545]'
                                : diff > 0
                                ? 'text-[#15965B]'
                                : 'text-[#1F1210]'
                            }`}
                          >
                            {formatQty3(diff)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* =====================================================================
          VIEW 2: CLOSING STOCK TRACKER -> Closing Stock Tracker — Consolidated
         ===================================================================== */}
      {activeTab === 'inventory-closing-stock' && (
        <div className="space-y-4">
          {/* Title + Subtitle + Export */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210]">
                Closing Stock Tracker — Consolidated
              </h1>
              <p className="mt-0.5 text-xs sm:text-[13px] text-[#5A4B46]">
                Closing-stock status across all outlets for the last 7 days. Spot outlets
                that haven&apos;t closed stock and follow up before mismatches build up.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!hideOutletSelector && (
                <div className="relative min-w-[165px]">
                  <Store className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#681D1C]" />
                  <select
                    aria-label="Filter closing stock by outlet"
                    value={closingOutletFilter}
                    onChange={(e) =>
                      setClosingOutletFilter(e.target.value as OutletId)
                    }
                    className="jevan-btn-glass h-9 w-full appearance-none rounded-xl pl-8.5 pr-8 text-xs font-semibold text-[#1F1210] cursor-pointer"
                  >
                    <option value="all">All Outlets</option>
                    {OUTLETS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
                </div>
              )}

              <button
                type="button"
                onClick={handleExportClosingMatrix}
                className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#681D1C]" />
                <span>Export</span>
              </button>
            </div>
          </div>

          {/* 4-Column Summary Strip */}
          <div className="jevan-card grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#681D1C]/12">
            <div className="px-5 py-4">
              <p className="font-display text-2xl font-bold tabular-nums text-[#1F1210]">
                {closingMetrics.outletsTracked}
              </p>
              <p className="mt-0.5 text-xs text-[#5A4B46]">Outlets tracked</p>
            </div>

            <div className="px-5 py-4">
              <p className="font-display text-2xl font-bold tabular-nums text-[#15965B]">
                {closingMetrics.closedToday}{' '}
                <span className="text-sm font-medium text-[#5A4B46]">
                  / {closingMetrics.outletsTracked}
                </span>
              </p>
              <p className="mt-0.5 text-xs text-[#5A4B46]">Closed today (9 Dec)</p>
            </div>

            <div className="px-5 py-4">
              <p className="font-display text-2xl font-bold tabular-nums text-[#DC4545]">
                {closingMetrics.pendingToday}
              </p>
              <p className="mt-0.5 text-xs text-[#5A4B46]">Pending today</p>
            </div>

            <div className="px-5 py-4">
              <p className="font-display text-2xl font-bold tabular-nums text-[#1F1210]">
                {closingMetrics.totalUpdates7d}{' '}
                <span className="text-sm font-medium text-[#5A4B46]">
                  / {closingMetrics.totalPossible}
                </span>
              </p>
              <p className="mt-0.5 text-xs text-[#5A4B46]">Updates in last 7 days</p>
            </div>
          </div>

          {/* Legend + Date Range + 7-Day Matrix Card */}
          <section className="jevan-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#681D1C]/12 px-4 py-3">
              <div className="flex items-center gap-4 text-xs font-medium text-[#5A4B46]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#15965B]" />
                  Updated
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#DC4545]" />
                  Pending
                </span>
              </div>

              <div className="jevan-btn-glass inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#1F1210]">
                <Calendar className="h-3.5 w-3.5 text-[#681D1C]" />
                <span>Last 7 days · 3 Dec–9 Dec 2026</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB]/70 text-[#5A4B46]">
                    <th className="px-4 py-3 font-semibold min-w-[210px]">Outlet</th>
                    {CLOSING_TRACKER_DAYS.map((day) => (
                      <th
                        key={day.dateKey}
                        className={`px-2.5 py-3 text-center ${
                          day.isToday
                            ? 'bg-[#F7EAE0]/85 text-[#681D1C]'
                            : ''
                        }`}
                      >
                        <div className="text-[11px] font-medium">{day.dayLabel}</div>
                        <div className="text-xs font-bold text-[#1F1210]">
                          {day.dateLabel}
                        </div>
                        {day.isToday && (
                          <span className="mt-1 inline-block rounded-full border border-dashed border-[#681D1C]/50 bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-[#681D1C]">
                            Today
                          </span>
                        )}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-center font-semibold">
                      Updated (7d)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/10">
                  {visibleClosingRows.map((row) => {
                    const updated7d = CLOSING_TRACKER_DAYS.filter(
                      (d) => row.statuses[d.dateKey] === 'Updated'
                    ).length;
                    const pct = Math.round(
                      (updated7d / CLOSING_TRACKER_DAYS.length) * 100
                    );
                    return (
                      <tr key={row.outletId} className="hover:bg-[#F8F3EB]/60">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#1F1210]">
                            {row.outletDisplayName}
                          </p>
                          <p className="text-[11px] font-mono text-[#7F6F69]">
                            {row.outletCode}
                          </p>
                        </td>

                        {CLOSING_TRACKER_DAYS.map((day) => {
                          const st = row.statuses[day.dateKey] ?? 'Pending';
                          const isUpdated = st === 'Updated';
                          return (
                            <td
                              key={day.dateKey}
                              className={`px-2 py-3 text-center ${
                                day.isToday ? 'bg-[#F7EAE0]/45' : ''
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  toggleOutletDayStatus(row.outletId, day.dateKey)
                                }
                                title="Click to toggle Updated / Pending"
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                                  isUpdated
                                    ? 'bg-[#E6F6EE] text-[#15965B] hover:bg-[#d2f0e0]'
                                    : 'bg-[#FEE2E2]/85 text-[#DC4545] hover:bg-[#fdd1d1]'
                                }`}
                              >
                                {isUpdated ? (
                                  <CheckCircle2 className="h-3 w-3" />
                                ) : (
                                  <Clock className="h-3 w-3" />
                                )}
                                <span>{st}</span>
                              </button>
                            </td>
                          );
                        })}

                        <td className="px-4 py-3 text-center">
                          <div className="font-bold tabular-nums text-[#1F1210]">
                            {updated7d}/7
                          </div>
                          <div className="mx-auto mt-1 h-1.5 w-14 overflow-hidden rounded-full bg-[#E8DDD0]">
                            <div
                              className="h-full rounded-full bg-[#681D1C]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {/* Summary Footer Row */}
                  <tr className="bg-[#F8F3EB]/85 font-semibold">
                    <td className="px-4 py-3 text-[#5A4B46]">Outlets updated</td>
                    {CLOSING_TRACKER_DAYS.map((day) => {
                      const dayUpdated = visibleClosingRows.filter(
                        (r) => r.statuses[day.dateKey] === 'Updated'
                      ).length;
                      const total = Math.max(1, visibleClosingRows.length);
                      const pct = Math.round((dayUpdated / total) * 100);
                      return (
                        <td
                          key={day.dateKey}
                          className={`px-2 py-3 text-center tabular-nums ${
                            day.isToday ? 'bg-[#F7EAE0]/70' : ''
                          }`}
                        >
                          <div className="font-bold text-[#1F1210]">
                            {dayUpdated}/{visibleClosingRows.length}
                          </div>
                          <div className="text-[11px] font-normal text-[#7F6F69]">
                            {pct}%
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 text-center text-[#681D1C] font-bold">
                      {closingMetrics.totalUpdates7d}/{closingMetrics.totalPossible}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* =====================================================================
          VIEW 3: PURCHASE ORDER APPROVAL -> PO Approval Consolidated List
         ===================================================================== */}
      {activeTab === 'inventory-po-approval' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-lg font-bold text-[#1F1210]">
              PO Approval Consolidated List
            </h1>

            <button
              type="button"
              onClick={() => setCreatePoOpen(true)}
              className="jevan-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Purchase Order</span>
            </button>
          </div>

          <section className="jevan-card overflow-hidden">
            {/* Filter Row: Restaurant, Start Date, End Date, Search, Show All */}
            <div className="border-b border-[#681D1C]/12 p-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-full sm:w-56">
                  <label className="block text-xs font-bold text-[#1F1210] mb-1">
                    Restaurant
                  </label>
                  <div className="relative">
                    <select
                      value={poDraftOutlet}
                      onChange={(e) => setPoDraftOutlet(e.target.value as OutletId)}
                      className="jevan-btn-glass h-9.5 w-full appearance-none rounded-xl px-3 pr-8 text-xs font-medium cursor-pointer"
                    >
                      <option value="all">All</option>
                      {OUTLETS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
                  </div>
                </div>

                <div className="w-full sm:w-44">
                  <label className="block text-xs font-bold text-[#1F1210] mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={poStartDate}
                    onChange={(e) => setPoStartDate(e.target.value)}
                    className="jevan-btn-glass h-9.5 w-full rounded-xl px-3 text-xs font-medium cursor-pointer"
                  />
                </div>

                <div className="w-full sm:w-44">
                  <label className="block text-xs font-bold text-[#1F1210] mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={poEndDate}
                    onChange={(e) => setPoEndDate(e.target.value)}
                    className="jevan-btn-glass h-9.5 w-full rounded-xl px-3 text-xs font-medium cursor-pointer"
                  />
                </div>

                <button
                  type="button"
                  onClick={handlePoSearch}
                  className="jevan-btn-primary h-9.5 rounded-xl px-5 text-xs font-semibold cursor-pointer"
                >
                  Search
                </button>

                <button
                  type="button"
                  onClick={handlePoShowAll}
                  className="jevan-btn-glass h-9.5 rounded-xl px-5 text-xs font-semibold cursor-pointer"
                >
                  Show All
                </button>
              </div>
            </div>

            {/* Empty State ("No Purchase Found") OR Purchase Orders Table */}
            {filteredPOs.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-[#F8F3EB]">
                  <FileSearch
                    className="h-12 w-12 text-[#7F6F69]"
                    strokeWidth={1.5}
                  />
                </div>
                <p className="mt-4 text-sm font-semibold text-[#5A4B46]">
                  No Purchase Found
                </p>
                <p className="mt-1 text-xs text-[#7F6F69]">
                  Try expanding the date range or click Show All to view recent purchase orders.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] border-collapse text-left text-xs sm:text-[13px]">
                  <thead>
                    <tr className="border-b border-[#681D1C]/12 bg-[#F7EAE0]/75 font-bold text-[#1F1210]">
                      <th className="px-4 py-3">PO Number</th>
                      <th className="px-4 py-3">Restaurant</th>
                      <th className="px-4 py-3">Vendor &amp; Items</th>
                      <th className="px-4 py-3">Requested By</th>
                      <th className="px-4 py-3">Expected Delivery</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Approval</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#681D1C]/10">
                    {filteredPOs.map((po) => {
                      const outletName =
                        OUTLETS.find((o) => o.id === po.outletId)?.name ??
                        po.outletId;
                      return (
                        <tr key={po.id} className="hover:bg-[#F8F3EB]/70">
                          <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#681D1C]">
                            {po.poNumber}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-[#1F1210]">
                            {outletName}
                          </td>
                          <td className="px-4 py-3.5 max-w-xs">
                            <p className="font-semibold text-[#1F1210]">
                              {po.vendorName}
                            </p>
                            <p className="text-xs text-[#5A4B46] truncate">
                              {po.itemsSummary}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-[#1F1210]">
                              {po.requestedBy}
                            </p>
                            <p className="text-[11px] text-[#7F6F69]">
                              {po.requestedDate}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#5A4B46]">
                            {po.expectedDelivery}
                          </td>
                          <td className="px-4 py-3.5 text-right font-display font-bold tabular-nums text-[#1F1210]">
                            {formatINR(po.totalAmount)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                po.status === 'Approved'
                                  ? 'bg-[#E6F6EE] text-[#15965B]'
                                  : po.status === 'Pending Approval'
                                  ? 'bg-[#FEF3C7] text-[#B45309]'
                                  : 'bg-[#FEE2E2] text-[#DC4545]'
                              }`}
                            >
                              {po.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {po.status === 'Pending Approval' ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePoDecision(po.id, 'Approved')
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#15965B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#117a49] cursor-pointer"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePoDecision(po.id, 'Rejected')
                                  }
                                  className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#DC4545] cursor-pointer"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-[#7F6F69]">
                                Completed
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* =====================================================================
          VIEW 4: PENDING PURCHASES AFTER SALE -> Purchase Pending After Sales Or Transfer
         ===================================================================== */}
      {activeTab === 'inventory-pending-purchases' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-lg font-bold text-[#1F1210]">
              Purchase Pending After Sales Or Transfer
            </h1>

            <div className="relative">
              <button
                type="button"
                onClick={() => setPpExportMenuOpen((prev) => !prev)}
                className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 text-[#681D1C]" />
                <span>Export</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
              </button>

              {ppExportMenuOpen && (
                <div className="jevan-glass-popover absolute right-0 mt-1.5 w-44 rounded-xl p-1 z-30">
                  <button
                    type="button"
                    onClick={() => handleExportPendingPurchases('CSV')}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#681D1C]" />
                    Export as CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportPendingPurchases('Excel CSV')}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0] cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#681D1C]" />
                    Export for Excel
                  </button>
                </div>
              )}
            </div>
          </div>

          <section className="jevan-card overflow-hidden">
            {/* Filter Row: Restaurant / Kitchen, Start Date, End Date, Search, Show All */}
            <div className="border-b border-[#681D1C]/12 p-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-full sm:w-56">
                  <label className="block text-xs font-bold text-[#1F1210] mb-1">
                    Restaurant / Kitchen
                  </label>
                  <div className="relative">
                    <select
                      value={ppDraftOutlet}
                      onChange={(e) => setPpDraftOutlet(e.target.value as OutletId)}
                      className="jevan-btn-glass h-9.5 w-full appearance-none rounded-xl px-3 pr-8 text-xs font-medium cursor-pointer"
                    >
                      <option value="all">Jevan Family Restaurant (All)</option>
                      {OUTLETS.map((o) => (
                        <option key={o.id} value={o.id}>
                          Jevan Family Restaurant — {o.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
                  </div>
                </div>

                <div className="w-full sm:w-44">
                  <label className="block text-xs font-bold text-[#1F1210] mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={ppStartDate}
                    onChange={(e) => setPpStartDate(e.target.value)}
                    className="jevan-btn-glass h-9.5 w-full rounded-xl px-3 text-xs font-medium cursor-pointer"
                  />
                </div>

                <div className="w-full sm:w-44">
                  <label className="block text-xs font-bold text-[#1F1210] mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={ppEndDate}
                    onChange={(e) => setPpEndDate(e.target.value)}
                    className="jevan-btn-glass h-9.5 w-full rounded-xl px-3 text-xs font-medium cursor-pointer"
                  />
                </div>

                <button
                  type="button"
                  onClick={handlePpSearch}
                  className="jevan-btn-primary h-9.5 rounded-xl px-5 text-xs font-semibold cursor-pointer"
                >
                  Search
                </button>

                <button
                  type="button"
                  onClick={handlePpShowAll}
                  className="jevan-btn-glass h-9.5 rounded-xl px-5 text-xs font-semibold cursor-pointer"
                >
                  Show All
                </button>
              </div>
            </div>

            {filteredPendingAfterSale.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-[#F8F3EB]">
                  <FileSearch
                    className="h-12 w-12 text-[#7F6F69]"
                    strokeWidth={1.5}
                  />
                </div>
                <p className="mt-4 text-sm font-semibold text-[#5A4B46]">
                  No Pending Purchase Sales / Transfer Found
                </p>
                <p className="mt-1 text-xs text-[#7F6F69]">
                  Try selecting another outlet or click Show All to inspect pending sale deductions.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] border-collapse text-left text-xs sm:text-[13px]">
                  <thead>
                    <tr className="border-b border-[#681D1C]/12 bg-[#F7EAE0]/75 font-bold text-[#1F1210]">
                      <th className="px-4 py-3">Ingredient / Item</th>
                      <th className="px-4 py-3">Outlet</th>
                      <th className="px-4 py-3 text-right">Dishes Sold</th>
                      <th className="px-4 py-3 text-right">Auto-Deducted</th>
                      <th className="px-4 py-3 text-right">Remaining</th>
                      <th className="px-4 py-3 text-right">Replenish Qty</th>
                      <th className="px-4 py-3 text-right">Est. Cost</th>
                      <th className="px-4 py-3">Urgency</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#681D1C]/10">
                    {filteredPendingAfterSale.map((item) => {
                      const outletName =
                        OUTLETS.find((o) => o.id === item.outletId)?.name ??
                        item.outletId;
                      return (
                        <tr key={item.id} className="hover:bg-[#F8F3EB]/70">
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-[#1F1210]">
                              {item.itemName}
                            </p>
                            <p className="text-[11px] text-[#7F6F69]">
                              {item.category} • {item.isoDate}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-[#1F1210]">
                            {outletName}
                          </td>
                          <td className="px-4 py-3.5 text-right tabular-nums">
                            {item.soldDishesCount} orders
                          </td>
                          <td className="px-4 py-3.5 text-right tabular-nums text-[#5A4B46]">
                            -{item.autoDeductedQty} {item.unit}
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold tabular-nums text-[#DC4545]">
                            {item.remainingStock} {item.unit}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[#1F1210]">
                            {item.requiredQty} {item.unit}
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold tabular-nums text-[#681D1C]">
                            {formatINR(item.estimatedCost)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                item.urgency === 'Critical'
                                  ? 'bg-[#FEE2E2] text-[#DC4545]'
                                  : item.urgency === 'High'
                                  ? 'bg-[#FEF3C7] text-[#B45309]'
                                  : 'bg-[#F4ECE0] text-[#5A4B46]'
                              }`}
                            >
                              {item.urgency}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {item.poRaised ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15965B]">
                                <PackageCheck className="h-3.5 w-3.5" />
                                PO Raised
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleRaisePoFromSale(item)}
                                className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                              >
                                <ShoppingCart className="h-3.5 w-3.5" />
                                Generate PO
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Create Purchase Order Modal */}
      {createPoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setCreatePoOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
              <h3 className="font-display text-base font-bold text-[#1F1210]">
                Create Purchase Order
              </h3>
              <button
                type="button"
                onClick={() => setCreatePoOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePo} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1F1210] mb-1">
                  Outlet
                </label>
                <select
                  value={newPoOutlet}
                  onChange={(e) =>
                    setNewPoOutlet(e.target.value as Exclude<OutletId, 'all'>)
                  }
                  className="jevan-btn-glass h-9.5 w-full rounded-xl px-3 text-xs font-medium"
                >
                  {OUTLETS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F1210] mb-1">
                  Vendor / Supplier
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Malwa Dairy Farms"
                  value={newPoVendor}
                  onChange={(e) => setNewPoVendor(e.target.value)}
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F1210] mb-1">
                  Items &amp; Quantities
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Fresh Paneer (15 kg), Cream (10 ltr)"
                  value={newPoItems}
                  onChange={(e) => setNewPoItems(e.target.value)}
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F1210] mb-1">
                  Estimated Amount (₹)
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  placeholder="e.g. 7600"
                  value={newPoAmount}
                  onChange={(e) => setNewPoAmount(e.target.value)}
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreatePoOpen(false)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Submit for Approval
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
