import { DateRangeKey, OutletInfo } from '../data/dashboardData';
import {
  DishRecipeBom,
  INITIAL_DISH_RECIPES,
  INITIAL_OUTLET_MENU_CATEGORIES,
  INITIAL_OUTLET_MENU_ITEMS,
  OutletMenuItem,
  SpecificOutletId,
} from '../data/outletOperationsData';
import {
  DateRangeWindow,
  getDateRangeWindow,
  isRecordInWindow,
} from '../utils/dateRange';
import {
  SUPABASE_DEPENDENCY_STATUS,
  SupabaseDependencyGap,
} from './outletDashboardService';
import {
  KpiComparisonMetric,
  NormalizedSalesOrder,
  SalesChannelName,
  collectOutletOrders,
  computeComparison,
  getPreviousWindow,
  normalizeDishToken,
  parseItemSummaryEntries,
} from './salesOverviewService';

export type ItemDietaryFilter = 'All' | 'Veg' | 'Non-Veg';
export type ItemWiseSortKey =
  | 'highestQty'
  | 'highestRevenue'
  | 'lowestRevenue'
  | 'highestProfit'
  | 'highestMargin';

export type ItemSalesChannelSlot = Record<
  SalesChannelName,
  { qty: number; revenue: number }
>;

export interface RecipeIngredientCostDetail {
  ingredientName: string;
  qtyRequiredPerUnit: number;
  recipeUnitSymbol: string;
  qtyInBasePerUnit: number;
  baseUnit: string;
  unitCostPerBase: number;
  costPerDishUnit: number;
  totalIngredientQtyBase: number;
  totalIngredientCost: number;
}

export interface ItemOrderOccurrence {
  orderId: string;
  orderNo: string;
  dateKey: string;
  createdAt: string;
  channel: SalesChannelName;
  orderStatus: NormalizedSalesOrder['orderStatus'];
  qty: number;
  grossRevenue: number;
  discount: number;
  netRevenue: number;
  tax: number;
}

export interface ItemWiseSalesRow {
  id: string;
  itemName: string;
  category: string;
  isVeg: boolean;
  itemTypeLabel: 'Veg' | 'Non-Veg';
  imageUrl?: string;
  hasImage: boolean;
  imageLabel?: string;
  quantitySold: number;
  complimentaryQty: number;
  refundedQty: number;
  refundedAmount: number;
  averageSellingPrice: number;
  grossRevenue: number;
  discount: number;
  netRevenue: number;
  tax: number;
  revenueSharePct: number;
  hasReliableCost: boolean;
  unitCost: number | null;
  totalCost: number | null;
  estimatedProfit: number | null;
  profitMarginPct: number | null;
  recipeIngredients: RecipeIngredientCostDetail[];
  recipePortionLabel?: string;
  prevQuantitySold: number;
  prevNetRevenue: number;
  qtyTrendPct: number | null;
  lastSoldDateKey: string | null;
  channels: ItemSalesChannelSlot;
  occurrences: ItemOrderOccurrence[];
}

export interface ItemWiseKpis {
  totalItemsSold: number;
  itemsSoldComparison: KpiComparisonMetric;
  totalItemRevenue: number;
  itemRevenueComparison: KpiComparisonMetric;
  uniqueItemsSold: number;
  uniqueItemsComparison: KpiComparisonMetric;
  averageSellingPrice: number;
  aspComparison: KpiComparisonMetric;
  topSellingItem: { name: string; qty: number; netRevenue: number } | null;
  topRevenueItem: { name: string; netRevenue: number; qty: number } | null;
  totalComplimentaryQty: number;
}

export interface CategoryItemPerformanceRow {
  category: string;
  totalItemsSold: number;
  uniqueItemsCount: number;
  grossRevenue: number;
  discount: number;
  netRevenue: number;
  contributionPct: number;
  averageSellingPrice: number;
}

export interface ItemWiseTotalsRow {
  quantitySold: number;
  complimentaryQty: number;
  grossRevenue: number;
  discount: number;
  netRevenue: number;
  tax: number;
  costConfiguredItemsCount: number;
  totalCostForConfiguredItems: number | null;
  totalProfitForConfiguredItems: number | null;
  avgMarginForConfiguredItems: number | null;
}

export interface ItemWiseSalesSnapshot {
  outletScopeLabel: string;
  outletIdsIncluded: SpecificOutletId[];
  dateWindow: DateRangeWindow;
  previousWindow: DateRangeWindow;
  channelFilter: 'All' | SalesChannelName;
  categories: string[];
  allItems: ItemWiseSalesRow[];
  hasAnyReliableCostData: boolean;
  excludedOrdersSummary: {
    cancelledCount: number;
    pendingCount: number;
    fullyRefundedCount: number;
  };
  dependencyStatus: SupabaseDependencyGap;
  dataLimitations: string[];
}

export interface FilteredItemWiseView {
  filteredAllItems: ItemWiseSalesRow[];
  soldItems: ItemWiseSalesRow[];
  zeroSaleItems: ItemWiseSalesRow[];
  lowPerformingSoldItems: ItemWiseSalesRow[];
  topSellingItems: ItemWiseSalesRow[];
  highestRevenueItems: ItemWiseSalesRow[];
  categoryPerformance: CategoryItemPerformanceRow[];
  profitableItems: ItemWiseSalesRow[];
  kpis: ItemWiseKpis;
  totals: ItemWiseTotalsRow;
}

function emptyChannels(): ItemSalesChannelSlot {
  return {
    'Dine-in': { qty: 0, revenue: 0 },
    Takeaway: { qty: 0, revenue: 0 },
    'Direct Delivery': { qty: 0, revenue: 0 },
    Swiggy: { qty: 0, revenue: 0 },
    Zomato: { qty: 0, revenue: 0 },
  };
}

function resolveMenuPriceForEntry(
  rawEntryName: string,
  menuItem: OutletMenuItem | undefined
): { unitPrice: number; isComplimentary: boolean } {
  const lower = rawEntryName.toLowerCase();
  if (lower.includes('complimentary') || lower.includes('(free)')) {
    return { unitPrice: 0, isComplimentary: true };
  }
  if (!menuItem) {
    return { unitPrice: 0, isComplimentary: false };
  }
  if (menuItem.portionMode === 'plate' && menuItem.platePrices) {
    if (lower.includes('half')) {
      return { unitPrice: menuItem.platePrices.half, isComplimentary: false };
    }
    return { unitPrice: menuItem.platePrices.full, isComplimentary: false };
  }
  if (menuItem.portionMode === 'pizza' && menuItem.pizzaPrices) {
    if (lower.includes('small') || lower.includes('regular')) {
      return { unitPrice: menuItem.pizzaPrices.small, isComplimentary: false };
    }
    if (lower.includes('large')) {
      return { unitPrice: menuItem.pizzaPrices.large, isComplimentary: false };
    }
    return { unitPrice: menuItem.pizzaPrices.medium, isComplimentary: false };
  }
  return { unitPrice: menuItem.price, isComplimentary: false };
}

function matchMenuItem(
  rawName: string,
  outletMenu: OutletMenuItem[]
): OutletMenuItem | undefined {
  const cleanEntry = normalizeDishToken(rawName);
  if (!cleanEntry) return undefined;

  const exact = outletMenu.find((m) => normalizeDishToken(m.name) === cleanEntry);
  if (exact) return exact;

  return outletMenu.find((m) => {
    const cleanMenu = normalizeDishToken(m.name);
    return (
      cleanMenu.length > 0 &&
      (cleanMenu.includes(cleanEntry) || cleanEntry.includes(cleanMenu))
    );
  });
}

function matchRecipeForDish(
  canonicalName: string,
  recipes: DishRecipeBom[]
): DishRecipeBom | undefined {
  const cleanDish = normalizeDishToken(canonicalName);
  if (!cleanDish) return undefined;
  return recipes.find((r) => {
    const cleanRec = normalizeDishToken(r.dishName);
    return (
      cleanRec === cleanDish ||
      cleanRec.includes(cleanDish) ||
      cleanDish.includes(cleanRec)
    );
  });
}

interface MutableItemAccumulator {
  itemKey: string;
  itemName: string;
  category: string;
  isVeg: boolean;
  imageUrl?: string;
  hasImage: boolean;
  imageLabel?: string;
  quantitySold: number;
  complimentaryQty: number;
  refundedQty: number;
  refundedAmount: number;
  grossRevenue: number;
  discount: number;
  netRevenue: number;
  tax: number;
  prevQuantitySold: number;
  prevNetRevenue: number;
  lastSoldDateKey: string | null;
  channels: ItemSalesChannelSlot;
  occurrences: ItemOrderOccurrence[];
  recipe?: DishRecipeBom;
}

export async function fetchItemWiseSalesSnapshot(params: {
  selectedOutlets: OutletInfo[];
  dateRange: DateRangeKey;
  customStartDate: string;
  customEndDate: string;
  channelFilter: 'All' | SalesChannelName;
  now?: Date;
}): Promise<ItemWiseSalesSnapshot> {
  const {
    selectedOutlets,
    dateRange,
    customStartDate,
    customEndDate,
    channelFilter,
    now = new Date(),
  } = params;

  const dateWindow = getDateRangeWindow(
    dateRange,
    customStartDate,
    customEndDate,
    now
  );
  const previousWindow = getPreviousWindow(dateWindow);

  const outletIdsIncluded = selectedOutlets
    .map((o) => o.id)
    .filter((id): id is SpecificOutletId => id !== 'jevan-store');

  const outletScopeLabel =
    selectedOutlets.length === 1
      ? `${selectedOutlets[0].name} (${selectedOutlets[0].outletCode})`
      : `All Authorized Outlets (${outletIdsIncluded.length})`;

  const itemAccMap = new Map<string, MutableItemAccumulator>();
  const categorySet = new Set<string>();
  let cancelledCount = 0;
  let pendingCount = 0;
  let fullyRefundedCount = 0;

  const ensureAccumulator = (
    itemName: string,
    category: string,
    isVeg: boolean,
    menuItem?: OutletMenuItem,
    recipe?: DishRecipeBom
  ): MutableItemAccumulator => {
    const itemKey = normalizeDishToken(itemName);
    let acc = itemAccMap.get(itemKey);
    if (!acc) {
      acc = {
        itemKey,
        itemName,
        category,
        isVeg,
        imageUrl: menuItem?.imageUrl,
        hasImage: menuItem?.hasImage ?? false,
        imageLabel: menuItem?.imageLabel,
        quantitySold: 0,
        complimentaryQty: 0,
        refundedQty: 0,
        refundedAmount: 0,
        grossRevenue: 0,
        discount: 0,
        netRevenue: 0,
        tax: 0,
        prevQuantitySold: 0,
        prevNetRevenue: 0,
        lastSoldDateKey: null,
        channels: emptyChannels(),
        occurrences: [],
        recipe,
      };
      itemAccMap.set(itemKey, acc);
    } else {
      if (!acc.imageUrl && menuItem?.imageUrl) acc.imageUrl = menuItem.imageUrl;
      if (!acc.hasImage && menuItem?.hasImage) {
        acc.hasImage = true;
        acc.imageLabel = menuItem.imageLabel;
      }
      if (!acc.recipe && recipe) acc.recipe = recipe;
    }
    return acc;
  };

  for (const outletId of outletIdsIncluded) {
    const outletMenu = INITIAL_OUTLET_MENU_ITEMS.filter(
      (m) => m.outletId === outletId
    );
    const outletRecipes = INITIAL_DISH_RECIPES.filter(
      (r) => r.outletId === outletId
    );

    for (const cat of INITIAL_OUTLET_MENU_CATEGORIES) {
      if (cat.outletId === outletId) {
        categorySet.add(cat.name);
      }
    }

    // Seed every configured menu item so zero-sale items are accurately visible
    for (const m of outletMenu) {
      categorySet.add(m.category);
      const rec = matchRecipeForDish(m.name, outletRecipes);
      ensureAccumulator(m.name, m.category, m.veg, m, rec);
    }

    const allOutletOrders = collectOutletOrders(outletId);

    for (const ord of allOutletOrders) {
      if (channelFilter !== 'All' && ord.channel !== channelFilter) {
        continue;
      }

      const inCurrent = isRecordInWindow(ord.dateKey, dateWindow);
      const inPrev = isRecordInWindow(ord.dateKey, previousWindow);

      if (inCurrent) {
        if (ord.orderStatus === 'Cancelled') {
          cancelledCount += 1;
          continue;
        }
        if (ord.orderStatus === 'Pending') {
          pendingCount += 1;
          continue;
        }
        if (ord.orderStatus === 'Refunded') {
          fullyRefundedCount += 1;
        }
      }

      const rawEntries = parseItemSummaryEntries(ord.itemsSummary);
      if (rawEntries.length === 0) continue;

      const resolvedLines = rawEntries.map((entry) => {
        const menuItem = matchMenuItem(entry.name, outletMenu);
        const canonicalName = menuItem?.name ?? entry.name;
        const category = menuItem?.category ?? 'Specials & Combos';
        const isVeg = menuItem?.veg ?? true;
        const recipe = matchRecipeForDish(canonicalName, outletRecipes);
        const { unitPrice, isComplimentary } = resolveMenuPriceForEntry(
          entry.name,
          menuItem
        );
        return {
          qty: entry.qty,
          canonicalName,
          category,
          isVeg,
          menuItem,
          recipe,
          isComplimentary,
          rawLineSubtotal: isComplimentary ? 0 : unitPrice * entry.qty,
        };
      });

      const billableLines = resolvedLines.filter((l) => !l.isComplimentary);
      const rawSubtotalSum = billableLines.reduce(
        (s, l) => s + l.rawLineSubtotal,
        0
      );
      const billableQtySum = Math.max(
        1,
        billableLines.reduce((s, l) => s + l.qty, 0)
      );

      // Update historical Last Sold Date across all completed/recognized outlet orders
      if (ord.isRecognizedSale) {
        for (const line of billableLines) {
          categorySet.add(line.category);
          const acc = ensureAccumulator(
            line.canonicalName,
            line.category,
            line.isVeg,
            line.menuItem,
            line.recipe
          );
          if (!acc.lastSoldDateKey || ord.dateKey > acc.lastSoldDateKey) {
            acc.lastSoldDateKey = ord.dateKey;
          }
        }
      }

      // Refunded orders in current window: track refunded qty/amount without counting in completed revenue
      if (inCurrent && ord.orderStatus === 'Refunded') {
        for (const line of billableLines) {
          const share =
            rawSubtotalSum > 0
              ? line.rawLineSubtotal / rawSubtotalSum
              : line.qty / billableQtySum;
          const acc = ensureAccumulator(
            line.canonicalName,
            line.category,
            line.isVeg,
            line.menuItem,
            line.recipe
          );
          acc.refundedQty += line.qty;
          acc.refundedAmount = Number(
            (acc.refundedAmount + ord.refundAmount * share).toFixed(2)
          );
        }
        continue;
      }

      if (!ord.isRecognizedSale) continue;

      // Partial refund ratio reduces net item revenue proportionally (pre-tax basis)
      const orderPreTaxNet = Math.max(0, ord.subtotal - ord.discount);
      const preTaxRefundDeduction =
        ord.refundAmount > 0 && ord.grossAmount > 0
          ? ord.refundAmount * (ord.subtotal / ord.grossAmount)
          : 0;

      for (const line of resolvedLines) {
        categorySet.add(line.category);
        const acc = ensureAccumulator(
          line.canonicalName,
          line.category,
          line.isVeg,
          line.menuItem,
          line.recipe
        );

        if (line.isComplimentary) {
          if (inCurrent) {
            acc.complimentaryQty += line.qty;
          }
          continue;
        }

        const share =
          rawSubtotalSum > 0
            ? line.rawLineSubtotal / rawSubtotalSum
            : line.qty / billableQtySum;

        // Allocate order pre-tax subtotal so sum of item Gross Revenue equals order subtotal cleanly
        const lineGross = Number((ord.subtotal * share).toFixed(2));
        const lineDiscount = Number((ord.discount * share).toFixed(2));
        const lineRefundPreTax = Number(
          (preTaxRefundDeduction * share).toFixed(2)
        );
        const lineNet = Number(
          Math.max(0, lineGross - lineDiscount - lineRefundPreTax).toFixed(2)
        );
        const lineTax = Number(
          (
            orderPreTaxNet > 0
              ? ord.tax *
                (Math.max(0, lineGross - lineDiscount) / orderPreTaxNet)
              : ord.tax * share
          ).toFixed(2)
        );

        if (inCurrent) {
          acc.quantitySold += line.qty;
          acc.grossRevenue = Number((acc.grossRevenue + lineGross).toFixed(2));
          acc.discount = Number((acc.discount + lineDiscount).toFixed(2));
          acc.netRevenue = Number((acc.netRevenue + lineNet).toFixed(2));
          acc.tax = Number((acc.tax + lineTax).toFixed(2));
          if (lineRefundPreTax > 0) {
            acc.refundedAmount = Number(
              (acc.refundedAmount + ord.refundAmount * share).toFixed(2)
            );
          }

          acc.channels[ord.channel].qty += line.qty;
          acc.channels[ord.channel].revenue = Number(
            (acc.channels[ord.channel].revenue + lineNet).toFixed(2)
          );

          acc.occurrences.push({
            orderId: ord.id,
            orderNo: ord.orderNo,
            dateKey: ord.dateKey,
            createdAt: ord.createdAt,
            channel: ord.channel,
            orderStatus: ord.orderStatus,
            qty: line.qty,
            grossRevenue: lineGross,
            discount: lineDiscount,
            netRevenue: lineNet,
            tax: lineTax,
          });
        } else if (inPrev) {
          acc.prevQuantitySold += line.qty;
          acc.prevNetRevenue = Number((acc.prevNetRevenue + lineNet).toFixed(2));
        }
      }
    }
  }

  const allRowsRaw = Array.from(itemAccMap.values());
  const totalPeriodNetRevenue = Math.max(
    1,
    allRowsRaw.reduce((s, r) => s + r.netRevenue, 0)
  );

  let hasAnyReliableCostData = false;

  const allItems: ItemWiseSalesRow[] = allRowsRaw.map((acc) => {
    const avgSellingPrice =
      acc.quantitySold > 0
        ? Number((acc.netRevenue / acc.quantitySold).toFixed(2))
        : 0;
    const sharePct =
      acc.netRevenue > 0
        ? Number(((acc.netRevenue / totalPeriodNetRevenue) * 100).toFixed(1))
        : 0;

    let hasReliableCost = false;
    let unitCost: number | null = null;
    let totalCost: number | null = null;
    let estimatedProfit: number | null = null;
    let profitMarginPct: number | null = null;
    let recipeIngredients: RecipeIngredientCostDetail[] = [];

    if (acc.recipe && acc.recipe.ingredients.length > 0) {
      hasReliableCost = true;
      hasAnyReliableCostData = true;
      unitCost = Number(
        acc.recipe.ingredients
          .reduce((s, ing) => s + ing.qtyInBaseUnit * ing.unitCostPerBase, 0)
          .toFixed(2)
      );
      totalCost = Number((unitCost * acc.quantitySold).toFixed(2));
      estimatedProfit = Number((acc.netRevenue - totalCost).toFixed(2));
      profitMarginPct =
        acc.netRevenue > 0
          ? Number(((estimatedProfit / acc.netRevenue) * 100).toFixed(1))
          : null;

      recipeIngredients = acc.recipe.ingredients.map((ing) => {
        const costPerDishUnit = Number(
          (ing.qtyInBaseUnit * ing.unitCostPerBase).toFixed(2)
        );
        return {
          ingredientName: ing.ingredientName,
          qtyRequiredPerUnit: ing.qtyRequired,
          recipeUnitSymbol: ing.recipeUnitSymbol,
          qtyInBasePerUnit: ing.qtyInBaseUnit,
          baseUnit: ing.baseUnit,
          unitCostPerBase: ing.unitCostPerBase,
          costPerDishUnit,
          totalIngredientQtyBase: Number(
            (ing.qtyInBaseUnit * acc.quantitySold).toFixed(3)
          ),
          totalIngredientCost: Number(
            (costPerDishUnit * acc.quantitySold).toFixed(2)
          ),
        };
      });
    }

    const qtyTrendPct =
      acc.prevQuantitySold > 0
        ? Number(
            (
              ((acc.quantitySold - acc.prevQuantitySold) /
                acc.prevQuantitySold) *
              100
            ).toFixed(1)
          )
        : null;

    return {
      id: `iws-${acc.itemKey}`,
      itemName: acc.itemName,
      category: acc.category,
      isVeg: acc.isVeg,
      itemTypeLabel: acc.isVeg ? 'Veg' : 'Non-Veg',
      imageUrl: acc.imageUrl,
      hasImage: acc.hasImage,
      imageLabel: acc.imageLabel,
      quantitySold: acc.quantitySold,
      complimentaryQty: acc.complimentaryQty,
      refundedQty: acc.refundedQty,
      refundedAmount: acc.refundedAmount,
      averageSellingPrice: avgSellingPrice,
      grossRevenue: acc.grossRevenue,
      discount: acc.discount,
      netRevenue: acc.netRevenue,
      tax: acc.tax,
      revenueSharePct: sharePct,
      hasReliableCost,
      unitCost,
      totalCost,
      estimatedProfit,
      profitMarginPct,
      recipeIngredients,
      recipePortionLabel: acc.recipe?.portionLabel,
      prevQuantitySold: acc.prevQuantitySold,
      prevNetRevenue: acc.prevNetRevenue,
      qtyTrendPct,
      lastSoldDateKey: acc.lastSoldDateKey,
      channels: acc.channels,
      occurrences: acc.occurrences.sort((a, b) =>
        b.dateKey.localeCompare(a.dateKey)
      ),
    };
  });

  const dataLimitations: string[] = [];
  if (!SUPABASE_DEPENDENCY_STATUS.availableInWorkspace) {
    dataLimitations.push(
      'Supabase client & database env vars are not configured; calculations use outlet-isolated Jevan repository orders, menu catalog, and Inventory Setup recipes.'
    );
  }
  const configuredCostCount = allItems.filter((i) => i.hasReliableCost).length;
  dataLimitations.push(
    `Recipe ingredient cost is configured in Inventory Setup for ${configuredCostCount} of ${allItems.length} tracked dishes; unconfigured items display "Not configured" instead of estimated costs.`
  );
  dataLimitations.push(
    'Order-level discounts and taxes are allocated proportionally across non-complimentary items by pre-tax subtotal share; complimentary items are tracked separately with ₹0 revenue.'
  );

  return {
    outletScopeLabel,
    outletIdsIncluded,
    dateWindow,
    previousWindow,
    channelFilter,
    categories: Array.from(categorySet),
    allItems,
    hasAnyReliableCostData,
    excludedOrdersSummary: {
      cancelledCount,
      pendingCount,
      fullyRefundedCount,
    },
    dependencyStatus: SUPABASE_DEPENDENCY_STATUS,
    dataLimitations,
  };
}

export function applyItemWiseViewFilters(params: {
  snapshot: ItemWiseSalesSnapshot;
  searchQuery: string;
  categoryFilter: string;
  dietaryFilter: ItemDietaryFilter;
  sortBy: ItemWiseSortKey;
  topLimit: 5 | 10;
}): FilteredItemWiseView {
  const {
    snapshot,
    searchQuery,
    categoryFilter,
    dietaryFilter,
    sortBy,
    topLimit,
  } = params;

  const q = searchQuery.trim().toLowerCase();

  const matchingBase = snapshot.allItems.filter((item) => {
    if (categoryFilter !== 'All' && item.category !== categoryFilter) {
      return false;
    }
    if (dietaryFilter === 'Veg' && !item.isVeg) return false;
    if (dietaryFilter === 'Non-Veg' && item.isVeg) return false;
    if (
      q &&
      !item.itemName.toLowerCase().includes(q) &&
      !item.category.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  // Recompute contribution % relative to the active filtered scope
  const scopedNetRevenueTotal = matchingBase.reduce(
    (s, r) => s + r.netRevenue,
    0
  );
  const filteredWithRelativeShare = matchingBase.map((item) => ({
    ...item,
    revenueSharePct:
      scopedNetRevenueTotal > 0 && item.netRevenue > 0
        ? Number(((item.netRevenue / scopedNetRevenueTotal) * 100).toFixed(1))
        : 0,
  }));

  const sortedAll = [...filteredWithRelativeShare].sort((a, b) => {
    if (sortBy === 'highestQty') {
      return b.quantitySold - a.quantitySold || b.netRevenue - a.netRevenue;
    }
    if (sortBy === 'highestRevenue') {
      return b.netRevenue - a.netRevenue || b.quantitySold - a.quantitySold;
    }
    if (sortBy === 'lowestRevenue') {
      return a.netRevenue - b.netRevenue || a.quantitySold - b.quantitySold;
    }
    if (sortBy === 'highestProfit') {
      const pa = a.estimatedProfit ?? -Infinity;
      const pb = b.estimatedProfit ?? -Infinity;
      return pb - pa || b.netRevenue - a.netRevenue;
    }
    // highestMargin
    const ma = a.profitMarginPct ?? -Infinity;
    const mb = b.profitMarginPct ?? -Infinity;
    return mb - ma || b.netRevenue - a.netRevenue;
  });

  const soldItems = sortedAll.filter((i) => i.quantitySold > 0);
  const zeroSaleItems = filteredWithRelativeShare
    .filter((i) => i.quantitySold === 0)
    .sort((a, b) => a.itemName.localeCompare(b.itemName));

  const lowPerformingSoldItems = [...soldItems]
    .sort((a, b) => a.quantitySold - b.quantitySold || a.netRevenue - b.netRevenue)
    .slice(0, 8);

  const topSellingItems = [...soldItems]
    .sort((a, b) => b.quantitySold - a.quantitySold || b.netRevenue - a.netRevenue)
    .slice(0, topLimit);

  const highestRevenueItems = [...soldItems]
    .sort((a, b) => b.netRevenue - a.netRevenue || b.quantitySold - a.quantitySold)
    .slice(0, topLimit);

  // KPI Totals across active filters
  const totalItemsSold = soldItems.reduce((s, i) => s + i.quantitySold, 0);
  const totalItemRevenue = Number(
    soldItems.reduce((s, i) => s + i.netRevenue, 0).toFixed(2)
  );
  const uniqueItemsSold = soldItems.length;
  const averageSellingPrice =
    totalItemsSold > 0
      ? Number((totalItemRevenue / totalItemsSold).toFixed(2))
      : 0;
  const totalComplimentaryQty = filteredWithRelativeShare.reduce(
    (s, i) => s + i.complimentaryQty,
    0
  );

  // Previous-period comparisons for the same active filter slice
  const prevTotalItemsSold = filteredWithRelativeShare.reduce(
    (s, i) => s + i.prevQuantitySold,
    0
  );
  const prevTotalItemRevenue = Number(
    filteredWithRelativeShare.reduce((s, i) => s + i.prevNetRevenue, 0).toFixed(2)
  );
  const prevUniqueItemsSold = filteredWithRelativeShare.filter(
    (i) => i.prevQuantitySold > 0
  ).length;
  const prevAsp =
    prevTotalItemsSold > 0
      ? Number((prevTotalItemRevenue / prevTotalItemsSold).toFixed(2))
      : 0;

  const topSellingCandidate = topSellingItems[0] ?? null;
  const topRevenueCandidate = highestRevenueItems[0] ?? null;

  // Totals Summary Row matching detailed table
  const grossTotal = Number(
    filteredWithRelativeShare.reduce((s, i) => s + i.grossRevenue, 0).toFixed(2)
  );
  const discountTotal = Number(
    filteredWithRelativeShare.reduce((s, i) => s + i.discount, 0).toFixed(2)
  );
  const taxTotal = Number(
    filteredWithRelativeShare.reduce((s, i) => s + i.tax, 0).toFixed(2)
  );

  const configuredSoldItems = soldItems.filter(
    (i) => i.hasReliableCost && i.totalCost !== null && i.estimatedProfit !== null
  );
  const totalCostForConfiguredItems =
    configuredSoldItems.length > 0
      ? Number(
          configuredSoldItems
            .reduce((s, i) => s + (i.totalCost ?? 0), 0)
            .toFixed(2)
        )
      : null;
  const totalProfitForConfiguredItems =
    configuredSoldItems.length > 0
      ? Number(
          configuredSoldItems
            .reduce((s, i) => s + (i.estimatedProfit ?? 0), 0)
            .toFixed(2)
        )
      : null;
  const configuredNetRev = configuredSoldItems.reduce(
    (s, i) => s + i.netRevenue,
    0
  );
  const avgMarginForConfiguredItems =
    totalProfitForConfiguredItems !== null && configuredNetRev > 0
      ? Number(
          ((totalProfitForConfiguredItems / configuredNetRev) * 100).toFixed(1)
        )
      : null;

  // Category-wise Item Performance (computed over category-unfiltered base when clicking a category is useful, or full snapshot categories filtered by search/type)
  const catSourceItems = snapshot.allItems.filter((item) => {
    if (dietaryFilter === 'Veg' && !item.isVeg) return false;
    if (dietaryFilter === 'Non-Veg' && item.isVeg) return false;
    if (
      q &&
      !item.itemName.toLowerCase().includes(q) &&
      !item.category.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const catMap = new Map<
    string,
    {
      qty: number;
      uniqueIds: Set<string>;
      gross: number;
      discount: number;
      net: number;
    }
  >();
  for (const cat of snapshot.categories) {
    catMap.set(cat, {
      qty: 0,
      uniqueIds: new Set<string>(),
      gross: 0,
      discount: 0,
      net: 0,
    });
  }
  for (const item of catSourceItems) {
    const slot = catMap.get(item.category) ?? {
      qty: 0,
      uniqueIds: new Set<string>(),
      gross: 0,
      discount: 0,
      net: 0,
    };
    if (item.quantitySold > 0) {
      slot.qty += item.quantitySold;
      slot.uniqueIds.add(item.id);
      slot.gross = Number((slot.gross + item.grossRevenue).toFixed(2));
      slot.discount = Number((slot.discount + item.discount).toFixed(2));
      slot.net = Number((slot.net + item.netRevenue).toFixed(2));
    }
    catMap.set(item.category, slot);
  }

  const allCatNetTotal = Array.from(catMap.values()).reduce(
    (s, c) => s + c.net,
    0
  );
  const categoryPerformance: CategoryItemPerformanceRow[] = Array.from(
    catMap.entries()
  )
    .map(([category, d]) => ({
      category,
      totalItemsSold: d.qty,
      uniqueItemsCount: d.uniqueIds.size,
      grossRevenue: d.gross,
      discount: d.discount,
      netRevenue: d.net,
      contributionPct:
        allCatNetTotal > 0 && d.net > 0
          ? Number(((d.net / allCatNetTotal) * 100).toFixed(1))
          : 0,
      averageSellingPrice:
        d.qty > 0 ? Number((d.net / d.qty).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.netRevenue - a.netRevenue || b.totalItemsSold - a.totalItemsSold);

  const profitableItems = soldItems
    .filter((i) => i.hasReliableCost)
    .sort((a, b) => (b.estimatedProfit ?? 0) - (a.estimatedProfit ?? 0));

  return {
    filteredAllItems: sortedAll,
    soldItems,
    zeroSaleItems,
    lowPerformingSoldItems,
    topSellingItems,
    highestRevenueItems,
    categoryPerformance,
    profitableItems,
    kpis: {
      totalItemsSold,
      itemsSoldComparison: computeComparison(
        totalItemsSold,
        prevTotalItemsSold,
        snapshot.dateWindow.comparisonLabel
      ),
      totalItemRevenue,
      itemRevenueComparison: computeComparison(
        totalItemRevenue,
        prevTotalItemRevenue,
        snapshot.dateWindow.comparisonLabel
      ),
      uniqueItemsSold,
      uniqueItemsComparison: computeComparison(
        uniqueItemsSold,
        prevUniqueItemsSold,
        snapshot.dateWindow.comparisonLabel
      ),
      averageSellingPrice,
      aspComparison: computeComparison(
        averageSellingPrice,
        prevAsp,
        snapshot.dateWindow.comparisonLabel
      ),
      topSellingItem: topSellingCandidate
        ? {
            name: topSellingCandidate.itemName,
            qty: topSellingCandidate.quantitySold,
            netRevenue: topSellingCandidate.netRevenue,
          }
        : null,
      topRevenueItem: topRevenueCandidate
        ? {
            name: topRevenueCandidate.itemName,
            netRevenue: topRevenueCandidate.netRevenue,
            qty: topRevenueCandidate.quantitySold,
          }
        : null,
      totalComplimentaryQty,
    },
    totals: {
      quantitySold: totalItemsSold,
      complimentaryQty: totalComplimentaryQty,
      grossRevenue: grossTotal,
      discount: discountTotal,
      netRevenue: totalItemRevenue,
      tax: taxTotal,
      costConfiguredItemsCount: configuredSoldItems.length,
      totalCostForConfiguredItems,
      totalProfitForConfiguredItems,
      avgMarginForConfiguredItems,
    },
  };
}
