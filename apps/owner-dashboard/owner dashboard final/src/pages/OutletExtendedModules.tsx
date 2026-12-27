import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  Boxes,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  LayoutGrid,
  MessageSquareHeart,
  Plus,
  ShoppingCart,
  Smartphone,
  Star,
  Store,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  INITIAL_INVENTORY_ITEMS,
  INITIAL_PURCHASE_ORDERS,
  InventoryCategory,
  InventoryStockItem,
  NotificationItem,
  OUTLETS,
  PurchaseOrderLineItem,
  PurchaseOrderRecord,
  RUNNING_TABLES,
  getSalesSnapshot,
} from '../data/dashboardData';
import {
  DishRecipeBom,
  INITIAL_DISH_RECIPES,
  INITIAL_INVENTORY_MOVEMENTS,
  INITIAL_INVENTORY_UNITS,
  INITIAL_OUTLET_CUSTOMERS,
  INITIAL_OUTLET_GRNS,
  INITIAL_OUTLET_SUPPLIERS,
  INITIAL_SUPPLIER_PAYMENTS,
  INITIAL_TABLE_RESERVATIONS,
  InventoryUnitRecord,
  OUTLET_FLOOR_TABLES,
  OutletGrnRecord,
  OutletInventoryMovement,
  OutletSupplierRecord,
  SpecificOutletId,
  SupplierIngredientSpec,
  SupplierPaymentRecord,
  TableReservationRecord,
} from '../data/outletOperationsData';
import {
  InventorySetupView,
  UnitManagementView,
  convertQtyUsingUnits,
} from '../components/outlet-inventory/InventorySetupAndUnitsViews';
import {
  GoodsReceivedView,
  PurchaseHistoryView,
  PurchaseOrdersView,
  SupplierPaymentsView,
  SuppliersView,
} from '../components/outlet-purchases/PurchaseSuppliersViews';
import {
  CustomerHistoryView,
  CustomerListView,
} from '../components/outlet-customers/CustomerManagementViews';
import {
  FloorPlanView,
  MergedFloorTable,
  QrCodeManagementView,
  ReservationsRegistryView,
  TableStatusView,
} from '../components/outlet-tables/TableManagementViews';

import { formatINR } from '../utils/format';

interface BaseProps {
  outletId: SpecificOutletId;
  outletName: string;
  onActionToast: (msg: string) => void;
}

/* -------------------------------------------------------------------------- */
/* 1. TABLE MANAGEMENT (Floor Plan, Table Status, Reservations, QR Codes)     */
/* -------------------------------------------------------------------------- */

export type TableTab = 'floor-plan' | 'status' | 'reservations' | 'qr-codes';

export const OutletTableManagementPage: React.FC<
  BaseProps & { initialTab?: TableTab }
> = ({
  outletId,
  outletName,
  onActionToast,
  initialTab = 'floor-plan',
}) => {
  const activeTab = initialTab;
  const [tables, setTables] = useState(OUTLET_FLOOR_TABLES);
  const [customFloors, setCustomFloors] = useState<
    Record<SpecificOutletId, string[]>
  >({
    indore: [],
    bhopal: [],
    ujjain: [],
    dewas: [],
  });
  const [generatedQrIds, setGeneratedQrIds] = useState<Record<string, boolean>>(
    () =>
      Object.fromEntries(
        OUTLET_FLOOR_TABLES.filter((t) => t.qrActive).map((t) => [t.id, true])
      )
  );
  const [reservations, setReservations] = useState<TableReservationRecord[]>(
    INITIAL_TABLE_RESERVATIONS
  );

  const outletTables = useMemo(
    () => tables.filter((t) => t.outletId === outletId),
    [tables, outletId]
  );

  const runningForOutlet = useMemo(
    () => RUNNING_TABLES.filter((rt) => rt.outletId === outletId),
    [outletId]
  );

  const outletReservations = useMemo(
    () => reservations.filter((r) => r.outletId === outletId),
    [reservations, outletId]
  );

  const mergedTables: MergedFloorTable[] = useMemo(() => {
    const matchedRunningIds = new Set<string>();
    const baseMerged: MergedFloorTable[] = outletTables.map((tbl) => {
      const liveOrder = runningForOutlet.find((rt) =>
        rt.tableName.toLowerCase().includes(tbl.tableName.toLowerCase())
      );
      if (liveOrder) matchedRunningIds.add(liveOrder.id);

      const reservation = outletReservations.find(
        (r) =>
          r.status !== 'Cancelled' &&
          r.tableAssigned.toLowerCase().includes(tbl.tableName.toLowerCase())
      );

      const status: MergedFloorTable['status'] = liveOrder
        ? 'Occupied'
        : reservation && reservation.status === 'Confirmed'
        ? 'Reserved'
        : reservation && reservation.status === 'Seated'
        ? 'Occupied'
        : 'Available';

      return {
        id: tbl.id,
        tableName: tbl.tableName,
        zone: tbl.zone,
        capacity: tbl.capacity,
        serverName: tbl.serverName,
        qrActive: tbl.qrActive,
        qrGenerated: Boolean(generatedQrIds[tbl.id]),
        liveOrder,
        reservation,
        status,
      };
    });

    // Surface active running tables if not explicitly in OUTLET_FLOOR_TABLES
    for (const rt of runningForOutlet) {
      if (matchedRunningIds.has(rt.id)) continue;
      baseMerged.push({
        id: `live-${rt.id}`,
        tableName: rt.tableName.replace(/^Table\s+/i, ''),
        zone: rt.area,
        capacity: Math.max(2, rt.guests),
        serverName: rt.captain,
        qrActive: true,
        qrGenerated: Boolean(generatedQrIds[`live-${rt.id}`] ?? true),
        liveOrder: rt,
        status: 'Occupied',
      });
    }

    return baseMerged;
  }, [outletTables, runningForOutlet, outletReservations, generatedQrIds]);

  const floors = useMemo(() => {
    const set = new Set<string>();
    for (const t of mergedTables) set.add(t.zone);
    for (const f of customFloors[outletId] ?? []) set.add(f);
    return Array.from(set);
  }, [mergedTables, customFloors, outletId]);

  const handleAddFloor = (floorName: string) => {
    setCustomFloors((prev) => ({
      ...prev,
      [outletId]: Array.from(new Set([...(prev[outletId] ?? []), floorName])),
    }));
    onActionToast(`Added floor "${floorName}" to ${outletName}.`);
  };

  const handleDeleteFloor = (floorName: string) => {
    setTables((prev) =>
      prev.filter((t) => !(t.outletId === outletId && t.zone === floorName))
    );
    setCustomFloors((prev) => ({
      ...prev,
      [outletId]: (prev[outletId] ?? []).filter((f) => f !== floorName),
    }));
    onActionToast(`Deleted floor "${floorName}" from ${outletName}.`);
  };

  const handleAddTable = (input: {
    tableName: string;
    zone: string;
    capacity: number;
    serverName?: string;
  }) => {
    const id = `ft-${Date.now()}`;
    setTables((prev) => [
      ...prev,
      {
        id,
        outletId,
        tableName: input.tableName,
        zone: input.zone,
        capacity: input.capacity,
        serverName: input.serverName,
        qrActive: false,
      },
    ]);
    onActionToast(
      `Added Table ${input.tableName} to ${input.zone} (${outletName}).`
    );
  };

  const handleDeleteTable = (id: string) => {
    const target = mergedTables.find((t) => t.id === id);
    setTables((prev) => prev.filter((t) => t.id !== id));
    onActionToast(
      `Removed Table ${target?.tableName ?? id} from ${outletName}.`
    );
  };

  const seatReservation = (id: string) => {
    setReservations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'Seated' } : r))
    );
    onActionToast(`Marked reservation as Seated at ${outletName}.`);
  };

  const changeReservationAllotment = (id: string, tableAssigned: string) => {
    setReservations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, tableAssigned } : r))
    );
    onActionToast(`Updated table allotment to ${tableAssigned}.`);
  };

  const handleGenerateQr = (tableId: string) => {
    setGeneratedQrIds((prev) => ({ ...prev, [tableId]: true }));
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, qrActive: true } : t))
    );
    const tbl = mergedTables.find((t) => t.id === tableId);
    onActionToast(
      `Generated QR code for Table ${tbl?.tableName ?? tableId} (${outletName}).`
    );
  };

  const handleToggleQrActive = (tableId: string) => {
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, qrActive: !t.qrActive } : t))
    );
    onActionToast(`Updated QR active status for ${outletName}.`);
  };

  const handleGenerateAllFloorQr = (floorName: string) => {
    const targetIds = mergedTables
      .filter((t) => t.zone === floorName)
      .map((t) => t.id);
    setGeneratedQrIds((prev) => {
      const next = { ...prev };
      for (const id of targetIds) next[id] = true;
      return next;
    });
    setTables((prev) =>
      prev.map((t) =>
        t.outletId === outletId && t.zone === floorName
          ? { ...t, qrActive: true }
          : t
      )
    );
    onActionToast(`Generated QR codes for all ${floorName} tables.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <LayoutGrid className="h-5 w-5 text-[#681D1C]" />
            Table Management — {outletName}
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Floor zones, live table occupancy, reservations &amp; QR self-ordering codes
          </p>
        </div>
      </div>

      {activeTab === 'floor-plan' && (
        <FloorPlanView
          outletId={outletId}
          outletName={outletName}
          floors={floors}
          tables={mergedTables}
          onAddFloor={handleAddFloor}
          onDeleteFloor={handleDeleteFloor}
          onAddTable={handleAddTable}
          onDeleteTable={handleDeleteTable}
          onActionToast={onActionToast}
        />
      )}

      {activeTab === 'status' && (
        <TableStatusView
          outletId={outletId}
          outletName={outletName}
          tables={mergedTables}
          onActionToast={onActionToast}
        />
      )}

      {activeTab === 'reservations' && (
        <ReservationsRegistryView
          outletId={outletId}
          outletName={outletName}
          tables={mergedTables}
          reservations={outletReservations}
          onSeatReservation={seatReservation}
          onChangeAllotment={changeReservationAllotment}
        />
      )}

      {activeTab === 'qr-codes' && (
        <QrCodeManagementView
          outletId={outletId}
          outletName={outletName}
          floors={floors}
          tables={mergedTables}
          onGenerateQr={handleGenerateQr}
          onToggleQrActive={handleToggleQrActive}
          onGenerateAllFloorQr={handleGenerateAllFloorQr}
          onActionToast={onActionToast}
        />
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. OUTLET INVENTORY OPS (Stock In/Out, Low Stock, Adjustment, Wastage...)   */
/* -------------------------------------------------------------------------- */

export type InventoryOpTab =
  | 'setup'
  | 'units'
  | 'stock-in'
  | 'stock-out'
  | 'low-stock'
  | 'adjustment'
  | 'wastage'
  | 'transfer'
  | 'movements';

export const OutletInventoryOpsPage: React.FC<
  BaseProps & {
    initialTab?: InventoryOpTab;
    allowOutletFilter?: boolean;
  }
> = ({
  outletId,
  outletName,
  onActionToast,
  initialTab = 'low-stock',
  allowOutletFilter = false,
}) => {
  const activeTab = initialTab;
  const [outletFilter, setOutletFilter] = useState<'all' | SpecificOutletId>(
    allowOutletFilter ? 'all' : outletId
  );
  React.useEffect(() => {
    if (!allowOutletFilter) {
      setOutletFilter(outletId);
    }
  }, [allowOutletFilter, outletId]);

  const effectiveOutletId: SpecificOutletId =
    outletFilter === 'all' ? outletId : outletFilter;
  const effectiveOutletName =
    outletFilter === 'all'
      ? 'All Outlets'
      : OUTLETS.find((o) => o.id === outletFilter)?.name ?? outletName;

  const [stockItems, setStockItems] = useState<InventoryStockItem[]>(
    INITIAL_INVENTORY_ITEMS
  );
  const [units, setUnits] = useState<InventoryUnitRecord[]>(
    INITIAL_INVENTORY_UNITS
  );
  const [recipes, setRecipes] = useState<DishRecipeBom[]>(INITIAL_DISH_RECIPES);
  const [movements, setMovements] = useState<OutletInventoryMovement[]>(
    INITIAL_INVENTORY_MOVEMENTS
  );
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [qty, setQty] = useState('5');
  const [txUnit, setTxUnit] = useState('');
  const [transferDirection, setTransferDirection] = useState<
    'Transfer In' | 'Transfer Out'
  >('Transfer In');
  const [note, setNote] = useState('');

  const outletStock = useMemo(
    () =>
      outletFilter === 'all'
        ? stockItems
        : stockItems.filter((i) => i.outletId === outletFilter),
    [stockItems, outletFilter]
  );

  const outletUnits = useMemo(
    () =>
      outletFilter === 'all'
        ? units.filter((u) => u.outletId === effectiveOutletId)
        : units.filter((u) => u.outletId === outletFilter),
    [units, outletFilter, effectiveOutletId]
  );

  const outletRecipes = useMemo(
    () =>
      outletFilter === 'all'
        ? recipes
        : recipes.filter((r) => r.outletId === outletFilter),
    [recipes, outletFilter]
  );

  React.useEffect(() => {
    if (!outletStock.some((s) => s.id === selectedItemId)) {
      const first = outletStock[0];
      setSelectedItemId(first?.id ?? '');
      setTxUnit(first?.unit ?? 'kg');
    }
  }, [outletStock, selectedItemId]);

  const activeTxItem = useMemo(
    () => outletStock.find((s) => s.id === selectedItemId) ?? outletStock[0],
    [outletStock, selectedItemId]
  );

  const lowStockItems = useMemo(
    () => outletStock.filter((i) => i.closingStock <= i.parLevel),
    [outletStock]
  );

  const tabKindMap: Record<
    InventoryOpTab,
    OutletInventoryMovement['kind'] | null
  > = {
    setup: null,
    units: null,
    'stock-in': 'Stock In',
    'stock-out': 'Stock Out',
    'low-stock': null,
    adjustment: 'Adjustment',
    wastage: 'Wastage',
    transfer: transferDirection,
    movements: null,
  };

  const visibleMovements = useMemo(() => {
    return movements.filter((m) => {
      if (outletFilter !== 'all' && m.outletId !== outletFilter) return false;
      if (activeTab === 'movements') return true;
      if (activeTab === 'transfer') {
        return (
          m.kind === 'Transfer' ||
          m.kind === 'Transfer In' ||
          m.kind === 'Transfer Out'
        );
      }
      const kind = tabKindMap[activeTab];
      return kind === null || m.kind === kind;
    });
  }, [movements, outletFilter, activeTab, transferDirection]);

  const handleRecordMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTxItem) return;

    const kind = tabKindMap[activeTab] ?? 'Stock In';
    const rawQty = Number(qty) || 1;
    const chosenUnit = txUnit || activeTxItem.unit;
    const deltaInBase = convertQtyUsingUnits(
      rawQty,
      chosenUnit,
      activeTxItem.unit,
      outletUnits
    );

    const signedBaseChange =
      kind === 'Stock In' || kind === 'Transfer In'
        ? Math.abs(deltaInBase)
        : kind === 'Stock Out' ||
          kind === 'Wastage' ||
          kind === 'Transfer Out'
        ? -Math.abs(deltaInBase)
        : deltaInBase; // Adjustment can be + or -

    // Step 4 in workflow: Recalculate Updated Stock Balance after confirmed transaction
    setStockItems((prev) =>
      prev.map((item) => {
        if (item.id !== activeTxItem.id) return item;
        const nextClosing = Number(
          Math.max(0, item.closingStock + signedBaseChange).toFixed(3)
        );
        return {
          ...item,
          purchaseQty:
            kind === 'Stock In'
              ? Number((item.purchaseQty + Math.abs(deltaInBase)).toFixed(3))
              : item.purchaseQty,
          consumedQty:
            kind === 'Stock Out'
              ? Number((item.consumedQty + Math.abs(deltaInBase)).toFixed(3))
              : item.consumedQty,
          wastageQty:
            kind === 'Wastage'
              ? Number((item.wastageQty + Math.abs(deltaInBase)).toFixed(3))
              : item.wastageQty,
          transferQty:
            kind === 'Transfer Out'
              ? Number((item.transferQty + Math.abs(deltaInBase)).toFixed(3))
              : item.transferQty,
          closingStock: nextClosing,
          physicalClosing: nextClosing,
        };
      })
    );

    const txOutletId = activeTxItem.outletId as SpecificOutletId;
    const txOutletLabel =
      OUTLETS.find((o) => o.id === txOutletId)?.name ?? effectiveOutletName;

    const entry: OutletInventoryMovement = {
      id: `mov-${Date.now()}`,
      outletId: txOutletId,
      date: 'Just now',
      itemName: activeTxItem.name,
      unit: chosenUnit,
      qty: kind === 'Adjustment' ? rawQty : Math.abs(rawQty),
      kind,
      reference: `OP-${Math.floor(100 + Math.random() * 900)}`,
      actor: txOutletLabel,
      note:
        note.trim() ||
        `${kind}: ${rawQty} ${chosenUnit} (${signedBaseChange >= 0 ? '+' : ''}${signedBaseChange} ${activeTxItem.unit} updated balance)`,
    };
    setMovements((prev) => [entry, ...prev]);
    setNote('');
    onActionToast(
      `Recorded ${kind} (${rawQty} ${chosenUnit} ${activeTxItem.name}) — Updated stock balance recalculated.`
    );
  };

  const handleSaveRecipesForOutlet = (nextOutletRecipes: DishRecipeBom[]) => {
    if (outletFilter === 'all') {
      setRecipes(nextOutletRecipes);
      return;
    }
    setRecipes((prev) => [
      ...nextOutletRecipes,
      ...prev.filter((r) => r.outletId !== outletFilter),
    ]);
  };

  const handleAddIngredient = (input: {
    name: string;
    sku: string;
    category: InventoryCategory;
    unit: string;
    parLevel: number;
    unitPrice: number;
    openingStock: number;
  }) => {
    const created: InventoryStockItem = {
      id: `inv-${Date.now()}`,
      sku: input.sku,
      name: input.name,
      category: input.category,
      outletId: effectiveOutletId,
      unit: input.unit,
      purchaseUnitFactor: 1,
      openingStock: input.openingStock,
      purchaseQty: 0,
      excessQty: 0,
      consumedQty: 0,
      wastageQty: 0,
      normalLossQty: 0,
      transferQty: 0,
      shortageQty: 0,
      productionQty: 0,
      closingStock: input.openingStock,
      physicalClosing: input.openingStock,
      parLevel: input.parLevel,
      unitPrice: input.unitPrice,
    };
    setStockItems((prev) => [created, ...prev]);
    onActionToast(`Added "${input.name}" to ${effectiveOutletName} Stock Master.`);
  };

  const handleUpdateIngredient = (
    id: string,
    patch: Partial<
      Pick<
        InventoryStockItem,
        'name' | 'category' | 'unit' | 'parLevel' | 'unitPrice'
      >
    >
  ) => {
    setStockItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
    onActionToast(`Updated ingredient master record in ${effectiveOutletName}.`);
  };

  const handleDeductRecipeBatch = (
    recipe: DishRecipeBom,
    servingsCount: number
  ) => {
    const recipeOutletId = recipe.outletId;
    const recipeOutletLabel =
      OUTLETS.find((o) => o.id === recipeOutletId)?.name ?? effectiveOutletName;
    const newMovs: OutletInventoryMovement[] = [];
    setStockItems((prev) =>
      prev.map((item) => {
        if (item.outletId !== recipeOutletId) return item;
        const matchedLine = recipe.ingredients.find(
          (l) =>
            l.ingredientId === item.id ||
            l.ingredientName.toLowerCase() === item.name.toLowerCase()
        );
        if (!matchedLine) return item;
        const deductBase = Number(
          (matchedLine.qtyInBaseUnit * servingsCount).toFixed(3)
        );
        const nextClosing = Number(
          Math.max(0, item.closingStock - deductBase).toFixed(3)
        );
        newMovs.push({
          id: `mov-rec-${Date.now()}-${item.id}`,
          outletId: recipeOutletId,
          date: 'Just now',
          itemName: item.name,
          unit: item.unit,
          qty: deductBase,
          kind: 'Stock Out',
          reference: `BOM-${servingsCount}X`,
          actor: recipeOutletLabel,
          note: `Recipe deduction for ${servingsCount}x ${recipe.dishName}`,
        });
        return {
          ...item,
          consumedQty: Number((item.consumedQty + deductBase).toFixed(3)),
          closingStock: nextClosing,
          physicalClosing: nextClosing,
        };
      })
    );

    if (newMovs.length > 0) {
      setMovements((prev) => [...newMovs, ...prev]);
    }
    onActionToast(
      `Deducted recipe ingredients for ${servingsCount}x ${recipe.dishName} and updated Central Inventory Balance.`
    );
  };

  const handleAddUnit = (
    input: Omit<InventoryUnitRecord, 'id' | 'outletId' | 'createdAt'>
  ) => {
    const created: InventoryUnitRecord = {
      ...input,
      id: `${effectiveOutletId}-unit-${Date.now()}`,
      outletId: effectiveOutletId,
      createdAt: 'Just now',
    };
    setUnits((prev) => [created, ...prev]);
    onActionToast(
      `Added unit "${input.name} (${input.symbol})" to ${effectiveOutletName}.`
    );
  };

  const handleUpdateUnit = (
    id: string,
    patch: Partial<InventoryUnitRecord>
  ) => {
    setUnits((prev) =>
      prev.map((u) => (u.id === id ? { ...u, ...patch } : u))
    );
    onActionToast(`Updated measurement unit settings for ${effectiveOutletName}.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <Boxes className="h-5 w-5 text-[#681D1C]" />
            Inventory Management — {effectiveOutletName}
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Dish recipe setup, measurement units, central balance, live stock
            movements &amp; low-stock alerts
          </p>
        </div>

        {allowOutletFilter && (
          <div className="relative min-w-[180px]">
            <Store className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#681D1C]" />
            <select
              aria-label="Filter inventory by outlet"
              value={outletFilter}
              onChange={(e) =>
                setOutletFilter(e.target.value as 'all' | SpecificOutletId)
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
      </div>

      {activeTab === 'setup' ? (
        <InventorySetupView
          outletName={effectiveOutletName}
          stockItems={outletStock}
          units={outletUnits}
          recipes={outletRecipes}
          onSaveRecipes={handleSaveRecipesForOutlet}
          onAddIngredient={handleAddIngredient}
          onUpdateIngredient={handleUpdateIngredient}
          onDeductRecipeBatch={handleDeductRecipeBatch}
          onActionToast={onActionToast}
        />
      ) : activeTab === 'units' ? (
        <UnitManagementView
          outletName={effectiveOutletName}
          units={outletUnits}
          onAddUnit={handleAddUnit}
          onUpdateUnit={handleUpdateUnit}
        />
      ) : activeTab === 'low-stock' ? (
        <div className="jevan-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                  <th className="px-4 py-3">Item</th>
                  {outletFilter === 'all' && <th className="px-4 py-3">Outlet</th>}
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Current Stock</th>
                  <th className="px-4 py-3 text-right">Par Level</th>
                  <th className="px-4 py-3">Alert Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#681D1C]/10">
                {lowStockItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FBF7F1]/80">
                    <td className="px-4 py-3 font-semibold text-[#1F1210]">
                      {item.name}
                    </td>
                    {outletFilter === 'all' && (
                      <td className="px-4 py-3 font-medium text-[#681D1C]">
                        {OUTLETS.find((o) => o.id === item.outletId)?.name ??
                          item.outletId}
                      </td>
                    )}
                    <td className="px-4 py-3 text-[#5A4B46]">{item.category}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">
                      {item.closingStock} {item.unit}
                    </td>
                    <td className="px-4 py-3 text-right text-[#5A4B46] tabular-nums">
                      {item.parLevel} {item.unit}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-[11px] font-semibold text-[#DC4545]">
                        <AlertTriangle className="h-3 w-3" />
                        {item.closingStock <= item.parLevel * 0.5
                          ? 'Critical'
                          : 'Low Stock'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {activeTab !== 'movements' && (
            <form
              onSubmit={handleRecordMovement}
              className="jevan-card p-4 space-y-3 text-xs"
            >
              {activeTab === 'transfer' && (
                <div className="flex flex-wrap items-center gap-2 pb-1">
                  <span className="font-semibold text-[#5A4B46]">
                    Transfer Direction:
                  </span>
                  <button
                    type="button"
                    onClick={() => setTransferDirection('Transfer In')}
                    className={`rounded-lg px-3 py-1 font-semibold cursor-pointer ${
                      transferDirection === 'Transfer In'
                        ? 'jevan-btn-primary'
                        : 'jevan-btn-glass text-[#5A4B46]'
                    }`}
                  >
                    Transfer In (+ Quantity)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransferDirection('Transfer Out')}
                    className={`rounded-lg px-3 py-1 font-semibold cursor-pointer ${
                      transferDirection === 'Transfer Out'
                        ? 'jevan-btn-primary'
                        : 'jevan-btn-glass text-[#5A4B46]'
                    }`}
                  >
                    Transfer Out (- Quantity)
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-4">
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Raw Material (Current:{' '}
                    {activeTxItem
                      ? `${activeTxItem.closingStock} ${activeTxItem.unit}`
                      : '—'}
                    )
                  </label>
                  <select
                    value={activeTxItem?.id ?? ''}
                    onChange={(e) => {
                      const next = outletStock.find(
                        (s) => s.id === e.target.value
                      );
                      setSelectedItemId(e.target.value);
                      if (next) setTxUnit(next.unit);
                    }}
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold"
                  >
                    {outletStock.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                        {outletFilter === 'all'
                          ? ` • ${OUTLETS.find((o) => o.id === s.outletId)?.name ?? s.outletId}`
                          : ''}{' '}
                        ({s.closingStock} {s.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Unit
                  </label>
                  <select
                    value={txUnit || activeTxItem?.unit || 'kg'}
                    onChange={(e) => setTxUnit(e.target.value)}
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-2.5 py-2 font-semibold"
                  >
                    {outletUnits
                      .filter((u) => u.active)
                      .map((u) => (
                        <option key={u.id} value={u.symbol}>
                          {u.symbol}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Reason / Note
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Reference note"
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                  />
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="jevan-btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-semibold cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Record {tabKindMap[activeTab]}
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="jevan-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                    <th className="px-4 py-3">Ref</th>
                    {outletFilter === 'all' && <th className="px-4 py-3">Outlet</th>}
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-4 py-3">Note</th>
                    <th className="px-4 py-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/10">
                  {visibleMovements.map((m) => (
                    <tr key={m.id} className="hover:bg-[#FBF7F1]/80">
                      <td className="px-4 py-3 font-bold text-[#681D1C]">
                        {m.reference}
                      </td>
                      {outletFilter === 'all' && (
                        <td className="px-4 py-3 font-medium text-[#1F1210]">
                          {OUTLETS.find((o) => o.id === m.outletId)?.name ??
                            m.outletId}
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[10.5px] font-bold text-[#681D1C]">
                          {m.kind}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#1F1210]">
                        {m.itemName}
                      </td>
                      <td className="px-4 py-3 font-bold tabular-nums">
                        {m.qty} {m.unit}
                      </td>
                      <td className="px-4 py-3 text-[#5A4B46]">{m.note}</td>
                      <td className="px-4 py-3 text-[#7F6F69]">{m.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. PURCHASE & SUPPLIERS (Suppliers, POs, GRN, History, Supplier Payments)  */
/* -------------------------------------------------------------------------- */

export type PurchaseTab = 'suppliers' | 'orders' | 'grn' | 'history' | 'payments';

interface OutletPurchaseSuppliersPageProps extends BaseProps {
  initialTab?: PurchaseTab;
  purchaseOrders?: PurchaseOrderRecord[];
  onPurchaseOrdersChange?: React.Dispatch<
    React.SetStateAction<PurchaseOrderRecord[]>
  >;
  suppliers?: OutletSupplierRecord[];
  onSuppliersChange?: React.Dispatch<
    React.SetStateAction<OutletSupplierRecord[]>
  >;
  grns?: OutletGrnRecord[];
  onGrnsChange?: React.Dispatch<React.SetStateAction<OutletGrnRecord[]>>;
  payments?: SupplierPaymentRecord[];
  onPaymentsChange?: React.Dispatch<
    React.SetStateAction<SupplierPaymentRecord[]>
  >;
}

export const OutletPurchaseSuppliersPage: React.FC<
  OutletPurchaseSuppliersPageProps
> = ({
  outletId,
  outletName,
  onActionToast,
  initialTab = 'suppliers',
  purchaseOrders: controlledPos,
  onPurchaseOrdersChange,
  suppliers: controlledSuppliers,
  onSuppliersChange,
  grns: controlledGrns,
  onGrnsChange,
  payments: controlledPayments,
  onPaymentsChange,
}) => {
  const activeTab = initialTab;
  const [localSuppliers, setLocalSuppliers] = useState<OutletSupplierRecord[]>(
    INITIAL_OUTLET_SUPPLIERS
  );
  const [localPos, setLocalPos] = useState<PurchaseOrderRecord[]>(
    INITIAL_PURCHASE_ORDERS
  );
  const [localGrns, setLocalGrns] =
    useState<OutletGrnRecord[]>(INITIAL_OUTLET_GRNS);
  const [localPayments, setLocalPayments] = useState<SupplierPaymentRecord[]>(
    INITIAL_SUPPLIER_PAYMENTS
  );

  const suppliers = controlledSuppliers ?? localSuppliers;
  const setSuppliers = onSuppliersChange ?? setLocalSuppliers;
  const purchaseOrders = controlledPos ?? localPos;
  const setPurchaseOrders = onPurchaseOrdersChange ?? setLocalPos;
  const grns = controlledGrns ?? localGrns;
  const setGrns = onGrnsChange ?? setLocalGrns;
  const payments = controlledPayments ?? localPayments;
  const setPayments = onPaymentsChange ?? setLocalPayments;

  const outletSuppliers = useMemo(
    () => suppliers.filter((s) => s.outletId === outletId),
    [suppliers, outletId]
  );

  const outletPos = useMemo(
    () => purchaseOrders.filter((po) => po.outletId === outletId),
    [purchaseOrders, outletId]
  );

  const approvedPendingDelivery = useMemo(
    () =>
      outletPos.filter((po) => po.status === 'Approved' && !po.receivedAt),
    [outletPos]
  );

  const receivedHistoryOrders = useMemo(
    () =>
      outletPos.filter(
        (po) => po.status === 'Approved' && Boolean(po.receivedAt)
      ),
    [outletPos]
  );

  const outletGrns = useMemo(
    () => grns.filter((g) => g.outletId === outletId),
    [grns, outletId]
  );

  const outletPayments = useMemo(
    () => payments.filter((p) => p.outletId === outletId),
    [payments, outletId]
  );

  const handleAddSupplier = (
    input: Omit<OutletSupplierRecord, 'id' | 'outletId' | 'lastDelivery'>
  ) => {
    const created: OutletSupplierRecord = {
      ...input,
      id: `${outletId}-sup-${Date.now()}`,
      outletId,
      lastDelivery: 'New Vendor',
    };
    setSuppliers((prev) => [created, ...prev]);
    onActionToast(
      `Created supplier "${created.name}" with ${created.suppliedIngredients.length} ingredient(s) for ${outletName}.`
    );
  };

  const handleUpdateSupplierIngredients = (
    supplierId: string,
    ingredients: SupplierIngredientSpec[]
  ) => {
    setSuppliers((prev) =>
      prev.map((s) =>
        s.id === supplierId ? { ...s, suppliedIngredients: ingredients } : s
      )
    );
    onActionToast(`Updated vendor ingredient catalog for ${outletName}.`);
  };

  const handleCreatePurchaseOrder = (input: {
    vendorName: string;
    items: PurchaseOrderLineItem[];
    expectedDelivery: string;
    notes?: string;
  }) => {
    const poNum = `PO-2026-${Math.floor(1050 + Math.random() * 899)}`;
    const totalAmount = input.items.reduce((sum, l) => sum + l.amount, 0);
    const summary = input.items
      .map((l) => `${l.ingredientName} (${l.qty} ${l.unit})`)
      .join(', ');

    const createdPo: PurchaseOrderRecord = {
      id: `po-${Date.now()}`,
      poNumber: poNum,
      outletId,
      vendorName: input.vendorName,
      itemsSummary: summary,
      itemCount: input.items.length,
      totalAmount,
      requestedBy: `${outletName} Manager`,
      requestedDate: '14 Dec 2026',
      isoDate: '2026-12-14',
      expectedDelivery: input.expectedDelivery,
      status: 'Pending Approval',
      items: input.items,
      notes: input.notes,
    };
    setPurchaseOrders((prev) => [createdPo, ...prev]);
    onActionToast(
      `Submitted ${poNum} (${formatINR(totalAmount)}) to Owner Dashboard for approval.`
    );
  };

  const handleConfirmPoDelivered = (poId: string) => {
    const targetPo = purchaseOrders.find((p) => p.id === poId);
    if (!targetPo) return;
    const grnNo = `GRN-${Math.floor(4030 + Math.random() * 899)}`;
    const receivedStamp = '14 Dec 2026, Delivered';

    setPurchaseOrders((prev) =>
      prev.map((p) =>
        p.id === poId ? { ...p, receivedAt: receivedStamp, grnNo } : p
      )
    );

    const newGrn: OutletGrnRecord = {
      id: `${outletId}-grn-${Date.now()}`,
      grnNo,
      poNumber: targetPo.poNumber,
      outletId,
      supplierName: targetPo.vendorName,
      itemsSummary: targetPo.itemsSummary,
      receivedDate: '14 Dec 2026',
      itemsCount: targetPo.itemCount,
      totalAmount: targetPo.totalAmount,
      status: 'Verified',
    };
    setGrns((prev) => [newGrn, ...prev]);

    setSuppliers((prev) =>
      prev.map((s) =>
        s.outletId === outletId && s.name === targetPo.vendorName
          ? {
              ...s,
              outstandingPayable: s.outstandingPayable + targetPo.totalAmount,
              lastDelivery: '14 Dec 2026',
            }
          : s
      )
    );

    onActionToast(
      `Confirmed delivery for ${targetPo.poNumber} (${grnNo}). Order moved to Purchase History.`
    );
  };

  const handleAddPaymentRecord = (
    input: Omit<SupplierPaymentRecord, 'id' | 'outletId'>
  ) => {
    const newPay: SupplierPaymentRecord = {
      ...input,
      id: `${outletId}-spay-${Date.now()}`,
      outletId,
    };
    setPayments((prev) => [newPay, ...prev]);
    setSuppliers((prev) =>
      prev.map((s) =>
        s.id === input.supplierId
          ? {
              ...s,
              outstandingPayable: Math.max(
                0,
                s.outstandingPayable - input.amountPaid
              ),
            }
          : s
      )
    );
    onActionToast(
      `Recorded ${formatINR(input.amountPaid)} (${input.paymentMode}) payment to ${input.supplierName}.`
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
          <ShoppingCart className="h-5 w-5 text-[#681D1C]" />
          Purchase &amp; Suppliers — {outletName}
        </h1>
        <p className="text-xs text-[#5A4B46]">
          Outlet vendors, stock orders for owner approval, GRN delivery
          confirmation, purchase history &amp; manual supplier payments
        </p>
      </div>

      {activeTab === 'suppliers' && (
        <SuppliersView
          outletId={outletId}
          outletName={outletName}
          suppliers={outletSuppliers}
          onAddSupplier={handleAddSupplier}
          onUpdateSupplierIngredients={handleUpdateSupplierIngredients}
          onActionToast={onActionToast}
        />
      )}

      {activeTab === 'orders' && (
        <PurchaseOrdersView
          outletName={outletName}
          suppliers={outletSuppliers}
          purchaseOrders={outletPos}
          onCreatePurchaseOrder={handleCreatePurchaseOrder}
          onActionToast={onActionToast}
        />
      )}

      {activeTab === 'grn' && (
        <GoodsReceivedView
          outletName={outletName}
          approvedPendingDelivery={approvedPendingDelivery}
          grns={outletGrns}
          onConfirmPoDelivered={handleConfirmPoDelivered}
        />
      )}

      {activeTab === 'history' && (
        <PurchaseHistoryView
          outletName={outletName}
          receivedOrders={receivedHistoryOrders}
        />
      )}

      {activeTab === 'payments' && (
        <SupplierPaymentsView
          outletName={outletName}
          suppliers={outletSuppliers}
          payments={outletPayments}
          onAddPaymentRecord={handleAddPaymentRecord}
        />
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. CUSTOMER MANAGEMENT (Customer List, History, Feedback)                  */
/* -------------------------------------------------------------------------- */

export type CustomerTab = 'list' | 'history' | 'feedback';

export const OutletCustomerManagementPage: React.FC<
  BaseProps & { initialTab?: CustomerTab }
> = ({ outletId, outletName, initialTab = 'list' }) => {
  const [activeTab, setActiveTab] = useState<CustomerTab>(initialTab);

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const customers = useMemo(
    () => INITIAL_OUTLET_CUSTOMERS.filter((c) => c.outletId === outletId),
    [outletId]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <Award className="h-5 w-5 text-[#681D1C]" />
            Customer Management — {outletName}
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Guest profiles, complete details, past orders by order type &amp;
            dining feedback
          </p>
        </div>

        <div className="jevan-glass-subtle flex flex-wrap rounded-xl p-1 gap-1">
          {(
            [
              ['list', 'Customer List'],
              ['history', 'Customer History'],
              ['feedback', 'Feedback'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setActiveTab(k)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                activeTab === k
                  ? 'jevan-btn-primary'
                  : 'text-[#5A4B46] hover:text-[#1F1210]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'list' && (
        <CustomerListView
          outletId={outletId}
          outletName={outletName}
          customers={customers}
        />
      )}

      {activeTab === 'history' && (
        <CustomerHistoryView outletId={outletId} outletName={outletName} />
      )}

      {activeTab === 'feedback' && (
        <div className="space-y-3">
          {customers.map((c) => (
            <div key={c.id} className="jevan-card p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquareHeart className="h-4 w-4 text-[#681D1C]" />
                  <span className="font-display text-sm font-bold text-[#1F1210]">
                    {c.name}
                  </span>
                </div>
                <div className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-bold text-[#B45309]">
                  <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  {c.feedbackRating ?? 5}.0
                </div>
              </div>
              <p className="text-xs text-[#5A4B46]">
                &ldquo;{c.feedbackComment ?? 'Great food and prompt service.'}&rdquo;
              </p>
              <p className="text-[11px] text-[#7F6F69]">
                Favorite Dish: {c.favoriteDish}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. ANALYTICS & PAYMENTS (Peak Hours, Source, UPI, Card, Profit & Loss)     */
/* -------------------------------------------------------------------------- */

export type AnalyticsPaymentMode =
  | 'peak-hours'
  | 'order-source'
  | 'upi'
  | 'card'
  | 'profit-loss';

export const OutletAnalyticsAndPaymentsPage: React.FC<
  BaseProps & { mode: AnalyticsPaymentMode }
> = ({ outletId, outletName, mode }) => {
  const sales = getSalesSnapshot(outletId, 'today');

  const peakData = [
    { slot: '12 PM', orders: Math.round(sales.grossSell / 1400) },
    { slot: '2 PM', orders: Math.round(sales.grossSell / 950) },
    { slot: '5 PM', orders: Math.round(sales.grossSell / 1700) },
    { slot: '8 PM', orders: Math.round(sales.grossSell / 680) },
    { slot: '10 PM', orders: Math.round(sales.grossSell / 820) },
  ];

  const sourceData = [
    { channel: 'Dine In', revenue: sales.offlineBreakdown.dineIn },
    { channel: 'Pick Up', revenue: sales.offlineBreakdown.pickUp },
    { channel: 'Swiggy', revenue: sales.onlineBreakdown.swiggy },
    { channel: 'Zomato', revenue: sales.onlineBreakdown.zomato },
    { channel: 'Direct', revenue: sales.onlineBreakdown.directOnline },
  ];

  const upiAmount = Math.round(sales.offlineSell * 0.54);
  const cardAmount = Math.round(sales.offlineSell * 0.15);
  const cogsEstimate = Math.round(sales.netSell * 0.34);
  const operatingExpenses = outletId === 'indore' ? 14200 : 9800;
  const netProfit = sales.netSell - cogsEstimate - operatingExpenses;

  const titleMap: Record<AnalyticsPaymentMode, string> = {
    'peak-hours': 'Peak Hours Analysis',
    'order-source': 'Order Source Analysis',
    upi: 'UPI Payments',
    card: 'Card Payments',
    'profit-loss': 'Profit & Loss Statement',
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
          {mode === 'upi' ? (
            <Smartphone className="h-5 w-5 text-[#681D1C]" />
          ) : mode === 'card' ? (
            <CreditCard className="h-5 w-5 text-[#681D1C]" />
          ) : mode === 'peak-hours' ? (
            <Clock className="h-5 w-5 text-[#681D1C]" />
          ) : (
            <TrendingUp className="h-5 w-5 text-[#681D1C]" />
          )}
          {titleMap[mode]} — {outletName}
        </h1>
        <p className="text-xs text-[#5A4B46]">
          Outlet-isolated telemetry &amp; financial settlement metrics
        </p>
      </div>

      {(mode === 'peak-hours' || mode === 'order-source') && (
        <div className="jevan-card p-5 space-y-3">
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mode === 'peak-hours' ? peakData : sourceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8DDD0" />
                <XAxis
                  dataKey={mode === 'peak-hours' ? 'slot' : 'channel'}
                  tick={{ fontSize: 12, fill: '#5A4B46' }}
                />
                <YAxis tick={{ fontSize: 12, fill: '#5A4B46' }} />
                <Tooltip />
                <Bar
                  dataKey={mode === 'peak-hours' ? 'orders' : 'revenue'}
                  fill="#681D1C"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {(mode === 'upi' || mode === 'card') && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="jevan-card p-4">
            <p className="text-xs font-semibold text-[#5A4B46]">
              {mode === 'upi' ? 'UPI / QR Collected Today' : 'POS Card Settled Today'}
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-[#681D1C] tabular-nums">
              {formatINR(mode === 'upi' ? upiAmount : cardAmount)}
            </p>
          </div>
          <div className="jevan-card p-4">
            <p className="text-xs font-semibold text-[#5A4B46]">Settlement Status</p>
            <p className="mt-1 inline-flex items-center gap-1.5 font-display text-lg font-bold text-[#15965B]">
              <CheckCircle2 className="h-4 w-4" />
              Reconciled (T+0)
            </p>
          </div>
          <div className="jevan-card p-4">
            <p className="text-xs font-semibold text-[#5A4B46]">Gateway / MDR Fee</p>
            <p className="mt-1 font-display text-xl font-extrabold text-[#1F1210] tabular-nums">
              {mode === 'upi' ? '₹0 (Zero MDR)' : formatINR(Math.round(cardAmount * 0.015))}
            </p>
          </div>
        </div>
      )}

      {mode === 'profit-loss' && (
        <div className="jevan-card p-5 space-y-2.5 max-w-2xl text-xs">
          <div className="flex justify-between">
            <span className="text-[#5A4B46]">Net Sales Revenue</span>
            <strong className="tabular-nums">{formatINR(sales.netSell)}</strong>
          </div>
          <div className="flex justify-between text-[#DC4545]">
            <span>Estimated Kitchen COGS (34%)</span>
            <strong className="tabular-nums">-{formatINR(cogsEstimate)}</strong>
          </div>
          <div className="flex justify-between text-[#DC4545]">
            <span>Outlet Operating Expenses &amp; Payroll</span>
            <strong className="tabular-nums">-{formatINR(operatingExpenses)}</strong>
          </div>
          <div className="flex justify-between border-t border-[#681D1C]/15 pt-2.5 text-sm font-extrabold text-[#15965B]">
            <span>Estimated Net Operating Profit</span>
            <span className="tabular-nums">{formatINR(netProfit)}</span>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. OUTLET NOTIFICATIONS PAGE                                               */
/* -------------------------------------------------------------------------- */

export const OutletNotificationsPage: React.FC<{
  outletName: string;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onMarkOneRead: (id: string) => void;
}> = ({ outletName, notifications, onMarkAllRead, onMarkOneRead }) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#681D1C]" />
            Notifications — {outletName}
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Order alerts, low stock warnings &amp; verification updates
          </p>
        </div>

        <button
          type="button"
          onClick={onMarkAllRead}
          className="jevan-btn-glass rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
        >
          Mark All Read
        </button>
      </div>

      <div className="space-y-2.5">
        {notifications.map((n) => (
          <div
            key={n.id}
            onClick={() => onMarkOneRead(n.id)}
            className={`jevan-card p-4 flex items-start justify-between gap-3 cursor-pointer ${
              !n.read ? 'border-l-4 border-l-[#681D1C]' : 'opacity-80'
            }`}
          >
            <div className="space-y-1">
              <p className="font-display text-sm font-bold text-[#1F1210]">{n.title}</p>
              <p className="text-xs text-[#5A4B46]">{n.description}</p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[11px] text-[#7F6F69]">{n.time}</span>
              {!n.read && (
                <p className="mt-1 text-[10.5px] font-bold text-[#681D1C]">Unread</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
