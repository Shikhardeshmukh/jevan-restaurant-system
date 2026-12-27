import {
  DateRangeKey,
  INITIAL_INVENTORY_ITEMS,
  INITIAL_PURCHASE_ORDERS,
  InventoryStockItem,
  OUTLETS,
  OutletId,
  OutletInfo,
  PurchaseOrderRecord,
} from '../data/dashboardData';
import {
  INITIAL_INVENTORY_MOVEMENTS,
  INITIAL_OUTLET_SUPPLIERS,
  OutletInventoryMovement,
  SpecificOutletId,
} from '../data/outletOperationsData';
import {
  DateRangeWindow,
  getDateRangeWindow,
  isRecordInWindow,
  parseRecordDateKey,
} from '../utils/dateRange';
import { SUPABASE_DEPENDENCY_STATUS, SupabaseDependencyGap } from './outletDashboardService';

export type StockStatusType =
  | 'Available'
  | 'Low Stock'
  | 'Out of Stock'
  | 'Overstock';

export type WastageReasonCategory =
  | 'Expired'
  | 'Spoiled'
  | 'Preparation Mistake'
  | 'Overproduction'
  | 'Damaged Stock'
  | 'Recorded Loss';

export interface IngredientMovementEntry {
  id: string;
  date: string;
  dateKey: string;
  kind: OutletInventoryMovement['kind'] | 'Opening Snapshot' | 'Period Sale/Prep';
  qty: number;
  unit: string;
  reference: string;
  actor: string;
  note: string;
}

export interface StockIngredientReportRow {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  openingStock: number;
  purchases: number;
  transfersIn: number;
  consumed: number;
  wastage: number;
  transfersOut: number;
  adjustments: number;
  closingStock: number;
  minStockLevel: number;
  maxStockLevel: number | null;
  weightedAvgCost: number | null;
  openingValue: number;
  purchasedValue: number;
  consumedValue: number;
  wastageValue: number;
  closingValue: number;
  status: StockStatusType;
  preferredSupplier: string | null;
  suggestedReorderQty: number;
  hasMissingCost: boolean;
  movements: IngredientMovementEntry[];
}

export interface StockMovementSummaryTotals {
  openingStock: number;
  purchases: number;
  transfersIn: number;
  consumed: number;
  wastage: number;
  transfersOut: number;
  adjustments: number;
  closingStock: number;
}

export interface StockValuationTotals {
  openingStockValue: number;
  purchasedStockValue: number;
  consumedStockValue: number;
  wastageValue: number;
  closingStockValue: number;
  itemsMissingCostCount: number;
}

export interface CategoryStockSummaryRow {
  category: string;
  totalIngredients: number;
  availableQuantity: number;
  stockValue: number;
  lowStockItems: number;
  outOfStockItems: number;
}

export interface LowStockReportRow {
  id: string;
  sku: string;
  ingredientName: string;
  category: string;
  currentQty: number;
  minStockLevel: number;
  suggestedReorderQty: number;
  unit: string;
  weightedAvgCost: number | null;
  estimatedOrderValue: number;
  preferredSupplier: string | null;
  status: 'Low Stock' | 'Out of Stock';
}

export interface WastageSummaryEntry {
  id: string;
  ingredientId: string;
  ingredientName: string;
  category: string;
  unit: string;
  qtyWasted: number;
  wastageValue: number;
  reason: WastageReasonCategory;
  rawNote: string;
  date: string;
  dateKey: string;
  reference: string;
}

export interface StockOverviewTotals {
  totalStockItems: number;
  availableStockValue: number;
  totalPurchasedQty: number;
  totalPurchasedValue: number;
  totalConsumedQty: number;
  totalConsumedValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalWastageQty: number;
  totalWastageValue: number;
}

export interface StockSummaryReportSnapshot {
  outletId: SpecificOutletId | 'all';
  outletName: string;
  dateWindow: DateRangeWindow;
  categories: string[];
  overview: StockOverviewTotals;
  movementSummary: StockMovementSummaryTotals;
  valuationSummary: StockValuationTotals;
  ingredients: StockIngredientReportRow[];
  categorySummaries: CategoryStockSummaryRow[];
  lowStockItems: LowStockReportRow[];
  wastageEntries: WastageSummaryEntry[];
  existingPendingPoCount: number;
  dependencyStatus: SupabaseDependencyGap;
  snapshotRecordDate: string;
  matchedTransactionsCount: number;
}

export interface FetchStockSummaryParams {
  outlet: Omit<OutletInfo, 'id'> & { id: OutletId };
  dateRange: DateRangeKey;
  customStartDate: string;
  customEndDate: string;
  now?: Date;
}

const INVENTORY_SNAPSHOT_DATE_KEY = '2026-12-09';

function roundQty(value: number): number {
  const rounded = Number(value.toFixed(3));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundCurrency(value: number): number {
  return Number(value.toFixed(2));
}

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchMovementToItem(
  movItemName: string,
  catalogItemName: string
): boolean {
  const a = normalizeToken(movItemName);
  const b = normalizeToken(catalogItemName);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;

  const wordsA = a.split(' ').filter((w) => w.length > 3);
  const wordsB = b.split(' ').filter((w) => w.length > 3);
  const overlap = wordsA.filter((w) => wordsB.includes(w));
  return overlap.length >= 2;
}

function classifyWastageReason(note: string): WastageReasonCategory {
  const n = note.toLowerCase();
  if (n.includes('expir') || n.includes('shelf')) return 'Expired';
  if (n.includes('spoil') || n.includes('wilt') || n.includes('rot')) return 'Spoiled';
  if (
    n.includes('burn') ||
    n.includes('spill') ||
    n.includes('prep') ||
    n.includes('mistake')
  ) {
    return 'Preparation Mistake';
  }
  if (n.includes('overproduc') || n.includes('excess prep') || n.includes('leftover')) {
    return 'Overproduction';
  }
  if (n.includes('damag') || n.includes('broken') || n.includes('crush')) {
    return 'Damaged Stock';
  }
  return 'Recorded Loss';
}

function inferSupplierForCategory(
  outletId: SpecificOutletId,
  category: string
): string | null {
  const outletSuppliers = INITIAL_OUTLET_SUPPLIERS.filter(
    (s) => s.outletId === outletId
  );
  if (outletSuppliers.length === 0) return null;

  const catLower = category.toLowerCase();
  const matched = outletSuppliers.find((s) => {
    const supCat = s.category.toLowerCase();
    return (
      supCat.includes(catLower) ||
      catLower.includes(supCat) ||
      (catLower.includes('dairy') && supCat.includes('dairy')) ||
      ((catLower.includes('vegetable') || catLower.includes('spice')) &&
        (supCat.includes('vegetable') || supCat.includes('spice')))
    );
  });

  return matched?.name ?? null;
}

function inferCategoryFromMovement(itemName: string): string {
  const n = itemName.toLowerCase();
  if (n.includes('paneer') || n.includes('milk') || n.includes('butter') || n.includes('ghee')) {
    return 'Dairy & Paneer';
  }
  if (n.includes('rice') || n.includes('atta') || n.includes('flour')) {
    return 'Grains & Flours';
  }
  if (n.includes('oil') || n.includes('spice') || n.includes('masala')) {
    return 'Spices & Oils';
  }
  if (n.includes('coriander') || n.includes('mint') || n.includes('ginger') || n.includes('onion')) {
    return 'Vegetables & Fresh';
  }
  if (n.includes('foil') || n.includes('box') || n.includes('pack') || n.includes('7up')) {
    return 'Beverages & Packaging';
  }
  return 'Kitchen Movements';
}

function evaluateStockStatus(
  closingStock: number,
  minStockLevel: number,
  maxStockLevel: number | null
): StockStatusType {
  if (closingStock <= 0) return 'Out of Stock';
  if (minStockLevel > 0 && closingStock <= minStockLevel) return 'Low Stock';
  if (maxStockLevel !== null && closingStock > maxStockLevel) return 'Overstock';
  return 'Available';
}

/**
 * Queries and aggregates outlet-isolated Stock Summary Report metrics.
 * Enforces exact transaction accounting without fabricating missing values or using selling prices.
 */
export async function fetchStockSummaryReport(
  params: FetchStockSummaryParams
): Promise<StockSummaryReportSnapshot> {
  const {
    outlet,
    dateRange,
    customStartDate,
    customEndDate,
    now = new Date(),
  } = params;

  const outletId = outlet.id as SpecificOutletId | 'all';
  const isAllOutlets = outletId === 'all';
  const dateWindow = getDateRangeWindow(
    dateRange,
    customStartDate,
    customEndDate,
    now
  );

  // Filter source tables strictly by selected outlet_id (or include all outlets when 'all')
  const outletCatalog: InventoryStockItem[] = isAllOutlets
    ? INITIAL_INVENTORY_ITEMS
    : INITIAL_INVENTORY_ITEMS.filter((item) => item.outletId === outletId);

  const outletMovements: OutletInventoryMovement[] = isAllOutlets
    ? INITIAL_INVENTORY_MOVEMENTS
    : INITIAL_INVENTORY_MOVEMENTS.filter((m) => m.outletId === outletId);

  const outletPendingPos: PurchaseOrderRecord[] = INITIAL_PURCHASE_ORDERS.filter(
    (po) =>
      (isAllOutlets || po.outletId === outletId) &&
      po.status === 'Pending Approval'
  );

  const snapshotInWindow =
    INVENTORY_SNAPSHOT_DATE_KEY >= dateWindow.startDateKey &&
    INVENTORY_SNAPSHOT_DATE_KEY <= dateWindow.endDateKey;

  const snapshotBeforeWindow =
    INVENTORY_SNAPSHOT_DATE_KEY < dateWindow.startDateKey;

  const consumedMovementIds = new Set<string>();
  const ingredients: StockIngredientReportRow[] = [];
  const wastageEntries: WastageSummaryEntry[] = [];

  // Process each outlet catalog ingredient
  for (const item of outletCatalog) {
    const matchingMovs = outletMovements.filter((m) =>
      matchMovementToItem(m.itemName, item.name)
    );
    matchingMovs.forEach((m) => consumedMovementIds.add(m.id));

    // Calculate net movement effect from movements BEFORE the selected window (for carry-forward opening stock)
    let priorMovNet = 0;
    for (const mov of matchingMovs) {
      const mKey = parseRecordDateKey(mov.date);
      if (!mKey || mKey >= dateWindow.startDateKey) continue;
      if (mov.kind === 'Stock In') priorMovNet += Math.abs(mov.qty);
      else if (mov.kind === 'Stock Out' || mov.kind === 'Wastage') {
        priorMovNet -= Math.abs(mov.qty);
      } else if (mov.kind === 'Transfer') {
        const isIncoming = mov.note.toLowerCase().includes('from ');
        priorMovNet += isIncoming ? Math.abs(mov.qty) : -Math.abs(mov.qty);
      } else if (mov.kind === 'Adjustment') {
        priorMovNet += mov.qty;
      }
    }

    // Opening stock reflects balance at startDateKey
    let openingStock = 0;
    let purchases = 0;
    let transfersIn = 0;
    let consumed = 0;
    let wastage = 0;
    let transfersOut = 0;
    let adjustments = 0;

    const itemMovements: IngredientMovementEntry[] = [];

    if (snapshotInWindow) {
      openingStock = roundQty(item.openingStock + priorMovNet);
      purchases += item.purchaseQty;
      consumed += item.consumedQty + item.productionQty;
      wastage += item.wastageQty;
      transfersOut += item.transferQty;
      adjustments += item.excessQty - item.shortageQty - item.normalLossQty;

      if (item.purchaseQty > 0 || item.consumedQty > 0 || item.wastageQty > 0) {
        itemMovements.push({
          id: `${item.id}-snap`,
          date: '09 Dec 2026',
          dateKey: INVENTORY_SNAPSHOT_DATE_KEY,
          kind: 'Period Sale/Prep',
          qty: roundQty(item.purchaseQty - item.consumedQty - item.wastageQty),
          unit: item.unit,
          reference: `DAILY-${item.sku}`,
          actor: outlet.name,
          note: `Catalog ledger: +${item.purchaseQty} bought, -${item.consumedQty} consumed, -${item.wastageQty} wasted`,
        });
      }

      if (item.wastageQty > 0) {
        wastageEntries.push({
          id: `${item.id}-snap-wastage`,
          ingredientId: item.id,
          ingredientName: item.name,
          category: item.category,
          unit: item.unit,
          qtyWasted: roundQty(item.wastageQty),
          wastageValue: roundCurrency(item.wastageQty * item.unitPrice),
          reason: 'Preparation Mistake',
          rawNote: 'Daily kitchen prep / closing reconciliation loss',
          date: '09 Dec 2026',
          dateKey: INVENTORY_SNAPSHOT_DATE_KEY,
          reference: `WST-${item.sku}`,
        });
      }
    } else if (snapshotBeforeWindow) {
      openingStock = roundQty(item.closingStock + priorMovNet);
    } else {
      // Window ends entirely before the recorded Dec 9 baseline
      openingStock = roundQty(priorMovNet);
    }

    // Add dated movements strictly inside the active DateRangeWindow
    for (const mov of matchingMovs) {
      if (!isRecordInWindow(mov.date, dateWindow)) continue;
      const mKey = parseRecordDateKey(mov.date) ?? dateWindow.startDateKey;

      if (mov.kind === 'Stock In') {
        purchases += Math.abs(mov.qty);
      } else if (mov.kind === 'Stock Out') {
        consumed += Math.abs(mov.qty);
      } else if (mov.kind === 'Wastage') {
        const wQty = Math.abs(mov.qty);
        wastage += wQty;
        wastageEntries.push({
          id: mov.id,
          ingredientId: item.id,
          ingredientName: item.name,
          category: item.category,
          unit: item.unit,
          qtyWasted: roundQty(wQty),
          wastageValue: roundCurrency(wQty * item.unitPrice),
          reason: classifyWastageReason(mov.note),
          rawNote: mov.note,
          date: mov.date,
          dateKey: mKey,
          reference: mov.reference,
        });
      } else if (mov.kind === 'Transfer') {
        const isIncoming = mov.note.toLowerCase().includes('from ');
        if (isIncoming) transfersIn += Math.abs(mov.qty);
        else transfersOut += Math.abs(mov.qty);
      } else if (mov.kind === 'Adjustment') {
        adjustments += mov.qty;
      }

      itemMovements.push({
        id: mov.id,
        date: mov.date,
        dateKey: mKey,
        kind: mov.kind,
        qty: mov.qty,
        unit: mov.unit,
        reference: mov.reference,
        actor: mov.actor,
        note: mov.note,
      });
    }

    openingStock = roundQty(openingStock);
    purchases = roundQty(purchases);
    transfersIn = roundQty(transfersIn);
    consumed = roundQty(consumed);
    wastage = roundQty(wastage);
    transfersOut = roundQty(transfersOut);
    adjustments = roundQty(adjustments);

    // Formula: Closing Stock = Opening Stock + Purchases + Transfers In - Consumption - Wastage - Transfers Out ± Adjustments
    const closingStock = roundQty(
      openingStock +
        purchases +
        transfersIn -
        consumed -
        wastage -
        transfersOut +
        adjustments
    );

    // Weighted-average purchase cost valuation (strictly purchase cost, never selling price)
    const unitCost = item.unitPrice > 0 ? item.unitPrice : null;
    const weightedAvgCost =
      unitCost !== null && openingStock > 0 && purchases > 0
        ? roundCurrency(
            (openingStock * unitCost + purchases * unitCost) /
              (openingStock + purchases)
          )
        : unitCost;

    const effectiveCost = weightedAvgCost ?? 0;
    const minStockLevel = item.parLevel;
    const maxStockLevel = minStockLevel > 0 ? roundQty(minStockLevel * 2.5) : null;
    const status = evaluateStockStatus(
      closingStock,
      minStockLevel,
      maxStockLevel
    );

    const targetStock = minStockLevel > 0 ? minStockLevel * 2 : 0;
    const suggestedReorderQty =
      status === 'Low Stock' || status === 'Out of Stock'
        ? Math.max(
            minStockLevel > 0 ? Math.ceil(targetStock - Math.max(0, closingStock)) : 1,
            1
          )
        : 0;

    const itemOutletLabel = isAllOutlets
      ? OUTLETS.find((o) => o.id === item.outletId)?.name ?? item.outletId
      : null;

    ingredients.push({
      id: item.id,
      sku: item.sku,
      name: itemOutletLabel ? `${item.name} (${itemOutletLabel})` : item.name,
      category: item.category,
      unit: item.unit,
      openingStock,
      purchases,
      transfersIn,
      consumed,
      wastage,
      transfersOut,
      adjustments,
      closingStock,
      minStockLevel,
      maxStockLevel,
      weightedAvgCost,
      openingValue: roundCurrency(Math.max(0, openingStock) * effectiveCost),
      purchasedValue: roundCurrency(purchases * effectiveCost),
      consumedValue: roundCurrency(consumed * effectiveCost),
      wastageValue: roundCurrency(wastage * effectiveCost),
      closingValue: roundCurrency(Math.max(0, closingStock) * effectiveCost),
      status,
      preferredSupplier: inferSupplierForCategory(
        item.outletId as SpecificOutletId,
        item.category
      ),
      suggestedReorderQty,
      hasMissingCost: weightedAvgCost === null,
      movements: itemMovements,
    });
  }

  // Handle any standalone outlet inventory movements in window not mapped to INITIAL_INVENTORY_ITEMS
  // Note: Unit purchase costs are not fabricated if unavailable in catalog.
  const unmatchedInWindow = outletMovements.filter(
    (m) => !consumedMovementIds.has(m.id) && isRecordInWindow(m.date, dateWindow)
  );
  const groupedUnmatched = new Map<string, OutletInventoryMovement[]>();
  for (const mov of unmatchedInWindow) {
    const key = mov.itemName.trim().toLowerCase();
    const list = groupedUnmatched.get(key) ?? [];
    list.push(mov);
    groupedUnmatched.set(key, list);
  }

  for (const [, movs] of groupedUnmatched.entries()) {
    const sample = movs[0];
    const derivedCat = inferCategoryFromMovement(sample.itemName);
    let purchases = 0;
    let transfersIn = 0;
    let consumed = 0;
    let wastage = 0;
    let transfersOut = 0;
    let adjustments = 0;
    const itemMovements: IngredientMovementEntry[] = [];

    for (const mov of movs) {
      const mKey = parseRecordDateKey(mov.date) ?? dateWindow.startDateKey;
      if (mov.kind === 'Stock In') purchases += Math.abs(mov.qty);
      else if (mov.kind === 'Stock Out') consumed += Math.abs(mov.qty);
      else if (mov.kind === 'Wastage') {
        const wQty = Math.abs(mov.qty);
        wastage += wQty;
        wastageEntries.push({
          id: mov.id,
          ingredientId: `mov-ing-${sample.id}`,
          ingredientName: sample.itemName,
          category: derivedCat,
          unit: sample.unit.toLowerCase(),
          qtyWasted: roundQty(wQty),
          wastageValue: 0,
          reason: classifyWastageReason(mov.note),
          rawNote: `${mov.note} (Purchase cost unavailable)`,
          date: mov.date,
          dateKey: mKey,
          reference: mov.reference,
        });
      } else if (mov.kind === 'Transfer') {
        const isIncoming = mov.note.toLowerCase().includes('from ');
        if (isIncoming) transfersIn += Math.abs(mov.qty);
        else transfersOut += Math.abs(mov.qty);
      } else if (mov.kind === 'Adjustment') {
        adjustments += mov.qty;
      }

      itemMovements.push({
        id: mov.id,
        date: mov.date,
        dateKey: mKey,
        kind: mov.kind,
        qty: mov.qty,
        unit: mov.unit.toLowerCase(),
        reference: mov.reference,
        actor: mov.actor,
        note: mov.note,
      });
    }

    const closingStock = roundQty(
      purchases + transfersIn - consumed - wastage - transfersOut + adjustments
    );
    const status = evaluateStockStatus(closingStock, 0, null);

    ingredients.push({
      id: `mov-ing-${sample.id}`,
      sku: sample.reference,
      name: sample.itemName,
      category: derivedCat,
      unit: sample.unit.toLowerCase(),
      openingStock: 0,
      purchases: roundQty(purchases),
      transfersIn: roundQty(transfersIn),
      consumed: roundQty(consumed),
      wastage: roundQty(wastage),
      transfersOut: roundQty(transfersOut),
      adjustments: roundQty(adjustments),
      closingStock,
      minStockLevel: 0,
      maxStockLevel: null,
      weightedAvgCost: null,
      openingValue: 0,
      purchasedValue: 0,
      consumedValue: 0,
      wastageValue: 0,
      closingValue: 0,
      status,
      preferredSupplier: inferSupplierForCategory(
        sample.outletId as SpecificOutletId,
        derivedCat
      ),
      suggestedReorderQty: closingStock <= 0 ? 5 : 0,
      hasMissingCost: true,
      movements: itemMovements,
    });
  }

  // Aggregate Movement & Valuation Summaries from reconciled ingredient rows
  const movementSummary: StockMovementSummaryTotals = ingredients.reduce(
    (acc, row) => ({
      openingStock: roundQty(acc.openingStock + row.openingStock),
      purchases: roundQty(acc.purchases + row.purchases),
      transfersIn: roundQty(acc.transfersIn + row.transfersIn),
      consumed: roundQty(acc.consumed + row.consumed),
      wastage: roundQty(acc.wastage + row.wastage),
      transfersOut: roundQty(acc.transfersOut + row.transfersOut),
      adjustments: roundQty(acc.adjustments + row.adjustments),
      closingStock: roundQty(acc.closingStock + row.closingStock),
    }),
    {
      openingStock: 0,
      purchases: 0,
      transfersIn: 0,
      consumed: 0,
      wastage: 0,
      transfersOut: 0,
      adjustments: 0,
      closingStock: 0,
    }
  );

  const valuationSummary: StockValuationTotals = ingredients.reduce(
    (acc, row) => ({
      openingStockValue: roundCurrency(acc.openingStockValue + row.openingValue),
      purchasedStockValue: roundCurrency(
        acc.purchasedStockValue + row.purchasedValue
      ),
      consumedStockValue: roundCurrency(
        acc.consumedStockValue + row.consumedValue
      ),
      wastageValue: roundCurrency(acc.wastageValue + row.wastageValue),
      closingStockValue: roundCurrency(acc.closingStockValue + row.closingValue),
      itemsMissingCostCount:
        acc.itemsMissingCostCount + (row.hasMissingCost ? 1 : 0),
    }),
    {
      openingStockValue: 0,
      purchasedStockValue: 0,
      consumedStockValue: 0,
      wastageValue: 0,
      closingStockValue: 0,
      itemsMissingCostCount: 0,
    }
  );

  // Category-wise summary
  const catMap = new Map<string, CategoryStockSummaryRow>();
  for (const row of ingredients) {
    const existing = catMap.get(row.category) ?? {
      category: row.category,
      totalIngredients: 0,
      availableQuantity: 0,
      stockValue: 0,
      lowStockItems: 0,
      outOfStockItems: 0,
    };
    existing.totalIngredients += 1;
    existing.availableQuantity = roundQty(
      existing.availableQuantity + Math.max(0, row.closingStock)
    );
    existing.stockValue = roundCurrency(existing.stockValue + row.closingValue);
    if (row.status === 'Low Stock') existing.lowStockItems += 1;
    if (row.status === 'Out of Stock') existing.outOfStockItems += 1;
    catMap.set(row.category, existing);
  }
  const categorySummaries = Array.from(catMap.values()).sort(
    (a, b) => b.stockValue - a.stockValue
  );

  // Low Stock summary rows
  const lowStockItems: LowStockReportRow[] = ingredients
    .filter(
      (row) => row.status === 'Low Stock' || row.status === 'Out of Stock'
    )
    .map((row) => ({
      id: row.id,
      sku: row.sku,
      ingredientName: row.name,
      category: row.category,
      currentQty: row.closingStock,
      minStockLevel: row.minStockLevel,
      suggestedReorderQty: row.suggestedReorderQty,
      unit: row.unit,
      weightedAvgCost: row.weightedAvgCost,
      estimatedOrderValue: roundCurrency(
        row.suggestedReorderQty * (row.weightedAvgCost ?? 0)
      ),
      preferredSupplier: row.preferredSupplier,
      status: row.status as 'Low Stock' | 'Out of Stock',
    }));

  const overview: StockOverviewTotals = {
    totalStockItems: ingredients.length,
    availableStockValue: valuationSummary.closingStockValue,
    totalPurchasedQty: movementSummary.purchases,
    totalPurchasedValue: valuationSummary.purchasedStockValue,
    totalConsumedQty: movementSummary.consumed,
    totalConsumedValue: valuationSummary.consumedStockValue,
    lowStockCount: lowStockItems.length,
    outOfStockCount: ingredients.filter((i) => i.status === 'Out of Stock')
      .length,
    totalWastageQty: movementSummary.wastage,
    totalWastageValue: valuationSummary.wastageValue,
  };

  const matchedTransactionsCount =
    (snapshotInWindow ? outletCatalog.length : 0) +
    outletMovements.filter((m) => isRecordInWindow(m.date, dateWindow)).length;

  return {
    outletId,
    outletName: outlet.name,
    dateWindow,
    categories: categorySummaries.map((c) => c.category),
    overview,
    movementSummary,
    valuationSummary,
    ingredients,
    categorySummaries,
    lowStockItems,
    wastageEntries: wastageEntries.sort((a, b) =>
      b.dateKey.localeCompare(a.dateKey)
    ),
    existingPendingPoCount: outletPendingPos.length,
    dependencyStatus: SUPABASE_DEPENDENCY_STATUS,
    snapshotRecordDate: INVENTORY_SNAPSHOT_DATE_KEY,
    matchedTransactionsCount,
  };
}
