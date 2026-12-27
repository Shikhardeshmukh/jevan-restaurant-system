import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRightLeft,
  Boxes,
  Calculator,
  ChefHat,
  Edit3,
  Layers,
  Plus,
  Scale,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  InventoryCategory,
  InventoryStockItem,
} from '../../data/dashboardData';
import {
  DishRecipeBom,
  DishRecipeIngredientLine,
  InventoryUnitRecord,
  OutletNavRoute,
} from '../../data/outletOperationsData';
import { formatINR } from '../../utils/format';

/* -------------------------------------------------------------------------- */
/* SHARED UNIT CONVERSION HELPER                                              */
/* -------------------------------------------------------------------------- */

export function convertQtyUsingUnits(
  qty: number,
  fromSymbol: string,
  toSymbol: string,
  units: InventoryUnitRecord[]
): number {
  const fromKey = fromSymbol.trim().toLowerCase();
  const toKey = toSymbol.trim().toLowerCase();
  if (fromKey === toKey) return qty;

  const fromUnit = units.find(
    (u) => u.symbol.trim().toLowerCase() === fromKey
  );
  const toUnit = units.find((u) => u.symbol.trim().toLowerCase() === toKey);

  if (!fromUnit || !toUnit) return qty;

  // Same base unit family (e.g. g -> kg, ml -> ltr, box -> bottle, packs -> kg)
  if (
    fromUnit.baseUnitSymbol.toLowerCase() ===
    toUnit.baseUnitSymbol.toLowerCase()
  ) {
    const qtyInSharedBase = qty * fromUnit.conversionFactorToBase;
    return Number((qtyInSharedBase / toUnit.conversionFactorToBase).toFixed(4));
  }

  return qty;
}

/* -------------------------------------------------------------------------- */
/* WORKFLOW SUMMARY BANNER (Matches User's Workflow Diagram)                  */
/* -------------------------------------------------------------------------- */

interface InventoryWorkflowBannerProps {
  outletName: string;
  ingredientsCount: number;
  totalValuation: number;
  lowStockCount: number;
  recentMovementsCount: number;
  onNavigateTab?: (tab: string) => void;
  onNavigateOutlet?: (route: OutletNavRoute) => void;
}

export const InventoryWorkflowBanner: React.FC<InventoryWorkflowBannerProps> = ({
  outletName,
  ingredientsCount,
  totalValuation,
  lowStockCount,
  recentMovementsCount,
  onNavigateTab,
  onNavigateOutlet,
}) => {
  return (
    <div className="jevan-card p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#681D1C]">
            INVENTORY WORKFLOW PIPELINE — {outletName}
          </p>
          <p className="text-xs text-[#5A4B46]">
            Master Setup &amp; Units → Central Stock Balance → Live Transactions
            → Updated Balance &amp; Reports
          </p>
        </div>
      </div>

      {/* Step 1 -> Step 2 */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-xs">
        <div className="md:col-span-5 rounded-xl border border-[#15965B]/25 bg-[#E6F6EE]/45 p-3 text-center">
          <p className="font-bold text-[#1F1210]">
            1. Ingredient / Stock Master &amp; Recipes
          </p>
          <p className="text-[11px] text-[#5A4B46]">
            Ingredient name • Category • Unit • Minimum level • Cost ({ingredientsCount} items)
          </p>
        </div>

        <div className="hidden md:flex md:col-span-2 justify-center text-[#681D1C]">
          <ArrowDown className="h-4 w-4 -rotate-90" />
        </div>

        <div className="md:col-span-5 rounded-xl border border-[#681D1C]/20 bg-[#FAF6F0] p-3 text-center">
          <p className="font-bold text-[#1F1210]">
            2. Central Inventory Balance
          </p>
          <p className="text-[11px] text-[#5A4B46]">
            Current balance &amp; stock valuation:{' '}
            <strong className="text-[#681D1C]">{formatINR(totalValuation)}</strong>
          </p>
        </div>
      </div>

      {/* Step 3: 6 Transactions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px]">
        {[
          {
            label: 'Stock In',
            badge: '+ Quantity',
            cls: 'bg-[#E6F6EE] text-[#15965B]',
            tab: 'stock-in',
          },
          {
            label: 'Stock Out',
            badge: '- Quantity',
            cls: 'bg-[#FEE2E2] text-[#DC4545]',
            tab: 'stock-out',
          },
          {
            label: 'Adjustment',
            badge: '+ / - Quantity',
            cls: 'bg-[#EFF6FF] text-[#1D4ED8]',
            tab: 'adjustment',
          },
          {
            label: 'Wastage',
            badge: '- Quantity',
            cls: 'bg-[#FEE2E2] text-[#DC4545]',
            tab: 'wastage',
          },
          {
            label: 'Transfer In',
            badge: '+ Quantity',
            cls: 'bg-[#E6F6EE] text-[#15965B]',
            tab: 'transfer',
          },
          {
            label: 'Transfer Out',
            badge: '- Quantity',
            cls: 'bg-[#FEF3C7] text-[#B45309]',
            tab: 'transfer',
          },
        ].map((tx) => (
          <button
            key={tx.label}
            type="button"
            onClick={() => onNavigateTab?.(tx.tab)}
            className="rounded-xl border border-[#681D1C]/12 bg-white/95 p-2 text-left hover:border-[#681D1C]/35 cursor-pointer transition-colors"
          >
            <p className="font-bold text-[#1F1210]">{tx.label}</p>
            <span
              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${tx.cls}`}
            >
              {tx.badge}
            </span>
          </button>
        ))}
      </div>

      {/* Step 4 -> Step 5 Outputs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
        <button
          type="button"
          onClick={() => onNavigateOutlet?.('outlet-inv-overview')}
          className="rounded-xl border border-[#681D1C]/12 bg-[#FAF6F0]/80 px-3 py-2 text-left hover:border-[#681D1C]/35 cursor-pointer"
        >
          <p className="font-bold text-[#1F1210]">Stock Overview</p>
          <p className="text-[#7F6F69]">Current status ({ingredientsCount} items)</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab?.('low-stock')}
          className="rounded-xl border border-[#681D1C]/12 bg-[#FAF6F0]/80 px-3 py-2 text-left hover:border-[#681D1C]/35 cursor-pointer"
        >
          <p className="font-bold text-[#1F1210]">Low Stock Alerts</p>
          <p className="text-[#DC4545] font-semibold">
            {lowStockCount} automatic alert{lowStockCount === 1 ? '' : 's'}
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateOutlet?.('outlet-rep-stock-summary')}
          className="rounded-xl border border-[#681D1C]/12 bg-[#FAF6F0]/80 px-3 py-2 text-left hover:border-[#681D1C]/35 cursor-pointer"
        >
          <p className="font-bold text-[#1F1210]">Stock Summary</p>
          <p className="text-[#7F6F69]">Closing stock &amp; valuation</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab?.('movements')}
          className="rounded-xl border border-[#681D1C]/12 bg-[#FAF6F0]/80 px-3 py-2 text-left hover:border-[#681D1C]/35 cursor-pointer"
        >
          <p className="font-bold text-[#1F1210]">Movement Report</p>
          <p className="text-[#7F6F69]">
            Transaction history ({recentMovementsCount} logs)
          </p>
        </button>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 1. INVENTORY SETUP VIEW (Dish Recipe BOM + Ingredient Master)              */
/* -------------------------------------------------------------------------- */

interface InventorySetupViewProps {
  outletName: string;
  stockItems: InventoryStockItem[];
  units: InventoryUnitRecord[];
  recipes: DishRecipeBom[];
  onSaveRecipes: (next: DishRecipeBom[]) => void;
  onAddIngredient: (input: {
    name: string;
    sku: string;
    category: InventoryCategory;
    unit: string;
    parLevel: number;
    unitPrice: number;
    openingStock: number;
  }) => void;
  onUpdateIngredient: (
    id: string,
    patch: Partial<
      Pick<InventoryStockItem, 'name' | 'category' | 'unit' | 'parLevel' | 'unitPrice'>
    >
  ) => void;
  onDeductRecipeBatch: (recipe: DishRecipeBom, servingsCount: number) => void;
  onActionToast: (msg: string) => void;
}

const INVENTORY_CATEGORIES: InventoryCategory[] = [
  'Dairy & Paneer',
  'Grains & Flours',
  'Spices & Oils',
  'Vegetables & Fresh',
  'Beverages & Packaging',
];

export const InventorySetupView: React.FC<InventorySetupViewProps> = ({
  outletName,
  stockItems,
  units,
  recipes,
  onSaveRecipes,
  onAddIngredient,
  onUpdateIngredient,
  onDeductRecipeBatch,
  onActionToast,
}) => {
  const [setupTab, setSetupTab] = useState<'recipes' | 'master'>('recipes');
  const [recipeSearch, setRecipeSearch] = useState('');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(
    () => recipes[0]?.id ?? ''
  );

  // Add ingredient line into selected recipe
  const [draftIngId, setDraftIngId] = useState<string>(
    () => stockItems[0]?.id ?? ''
  );
  const [draftQty, setDraftQty] = useState('200');
  const [draftUnit, setDraftUnit] = useState('g');
  const [batchServings, setBatchServings] = useState('5');

  // New recipe modal
  const [newRecipeOpen, setNewRecipeOpen] = useState(false);
  const [newDishName, setNewDishName] = useState('');
  const [newDishCategory, setNewDishCategory] = useState('Main Course');
  const [newPortionLabel, setNewPortionLabel] = useState('1 Full Plate');
  const [newSellingPrice, setNewSellingPrice] = useState('280');

  // Stock Master modal/add state
  const [addMasterOpen, setAddMasterOpen] = useState(false);
  const [editMaster, setEditMaster] = useState<InventoryStockItem | null>(null);
  const [masterName, setMasterName] = useState('');
  const [masterSku, setMasterSku] = useState('');
  const [masterCategory, setMasterCategory] =
    useState<InventoryCategory>('Dairy & Paneer');
  const [masterUnit, setMasterUnit] = useState('kg');
  const [masterMinLevel, setMasterMinLevel] = useState('10');
  const [masterCost, setMasterCost] = useState('320');
  const [masterOpening, setMasterOpening] = useState('15');

  const activeUnits = useMemo(() => units.filter((u) => u.active), [units]);

  const filteredRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter(
      (r) =>
        r.dishName.toLowerCase().includes(q) ||
        r.menuCategory.toLowerCase().includes(q)
    );
  }, [recipes, recipeSearch]);

  const selectedRecipe = useMemo(
    () =>
      recipes.find((r) => r.id === selectedRecipeId) ?? recipes[0] ?? null,
    [recipes, selectedRecipeId]
  );

  const selectedMasterItem = useMemo(
    () => stockItems.find((s) => s.id === draftIngId) ?? stockItems[0] ?? null,
    [stockItems, draftIngId]
  );

  const previewConvertedBaseQty = useMemo(() => {
    if (!selectedMasterItem) return 0;
    return convertQtyUsingUnits(
      Math.max(0, Number(draftQty) || 0),
      draftUnit,
      selectedMasterItem.unit,
      units
    );
  }, [draftQty, draftUnit, selectedMasterItem, units]);

  const calcRecipeCost = (rec: DishRecipeBom) =>
    rec.ingredients.reduce(
      (sum, line) => sum + line.qtyInBaseUnit * line.unitCostPerBase,
      0
    );

  const handleAddLineToRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecipe || !selectedMasterItem) return;
    const rawQty = Math.max(0.001, Number(draftQty) || 0);
    const converted = convertQtyUsingUnits(
      rawQty,
      draftUnit,
      selectedMasterItem.unit,
      units
    );
    const newLine: DishRecipeIngredientLine = {
      id: `line-${Date.now()}`,
      ingredientId: selectedMasterItem.id,
      ingredientName: selectedMasterItem.name,
      baseUnit: selectedMasterItem.unit,
      qtyRequired: rawQty,
      recipeUnitSymbol: draftUnit,
      qtyInBaseUnit: converted,
      unitCostPerBase: selectedMasterItem.unitPrice,
    };

    const nextRecipes = recipes.map((r) =>
      r.id === selectedRecipe.id
        ? {
            ...r,
            updatedAt: 'Just now',
            ingredients: [...r.ingredients, newLine],
          }
        : r
    );
    onSaveRecipes(nextRecipes);
    onActionToast(
      `Added ${rawQty} ${draftUnit} of ${selectedMasterItem.name} to ${selectedRecipe.dishName}.`
    );
  };

  const handleRemoveLineFromRecipe = (lineId: string) => {
    if (!selectedRecipe) return;
    const nextRecipes = recipes.map((r) =>
      r.id === selectedRecipe.id
        ? {
            ...r,
            updatedAt: 'Just now',
            ingredients: r.ingredients.filter((l) => l.id !== lineId),
          }
        : r
    );
    onSaveRecipes(nextRecipes);
    onActionToast(`Removed ingredient from ${selectedRecipe.dishName}.`);
  };

  const handleCreateNewRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDishName.trim()) return;
    const created: DishRecipeBom = {
      id: `rec-${Date.now()}`,
      outletId: recipes[0]?.outletId ?? 'indore',
      dishName: newDishName.trim(),
      menuCategory: newDishCategory,
      portionLabel: newPortionLabel.trim() || '1 Full Plate',
      sellingPrice: Math.max(10, Number(newSellingPrice) || 250),
      ingredients: [],
      updatedAt: 'Just now',
    };
    onSaveRecipes([created, ...recipes]);
    setSelectedRecipeId(created.id);
    setNewDishName('');
    setNewRecipeOpen(false);
    onActionToast(
      `Created recipe setup for "${created.dishName}". Add ingredients on the right.`
    );
  };

  const handleCreateMasterIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!masterName.trim()) return;
    onAddIngredient({
      name: masterName.trim(),
      sku:
        masterSku.trim().toUpperCase() ||
        `RM-${Math.floor(100 + Math.random() * 899)}`,
      category: masterCategory,
      unit: masterUnit,
      parLevel: Math.max(0, Number(masterMinLevel) || 5),
      unitPrice: Math.max(1, Number(masterCost) || 100),
      openingStock: Math.max(0, Number(masterOpening) || 10),
    });
    setMasterName('');
    setMasterSku('');
    setAddMasterOpen(false);
  };

  const handleSaveEditMaster = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMaster) return;
    onUpdateIngredient(editMaster.id, {
      name: editMaster.name,
      category: editMaster.category,
      unit: editMaster.unit,
      parLevel: editMaster.parLevel,
      unitPrice: editMaster.unitPrice,
    });
    setEditMaster(null);
  };

  return (
    <div className="space-y-4">
      {/* Sub-mode switcher: Dish Recipe Setup vs Ingredient / Stock Master */}
      <div className="jevan-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="jevan-glass-subtle inline-flex rounded-xl p-1 gap-1">
          <button
            type="button"
            onClick={() => setSetupTab('recipes')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              setupTab === 'recipes'
                ? 'jevan-btn-primary'
                : 'text-[#5A4B46] hover:text-[#1F1210]'
            }`}
          >
            <ChefHat className="h-3.5 w-3.5" />
            Dish Recipe &amp; Quantity Setup (BOM)
          </button>
          <button
            type="button"
            onClick={() => setSetupTab('master')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              setupTab === 'master'
                ? 'jevan-btn-primary'
                : 'text-[#5A4B46] hover:text-[#1F1210]'
            }`}
          >
            <Boxes className="h-3.5 w-3.5" />
            Ingredient / Stock Master ({stockItems.length})
          </button>
        </div>

        {setupTab === 'recipes' ? (
          <button
            type="button"
            onClick={() => setNewRecipeOpen(true)}
            className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Dish Recipe
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setAddMasterOpen(true)}
            className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Ingredient to Master
          </button>
        )}
      </div>

      {setupTab === 'recipes' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT: Dish List */}
          <div className="jevan-card p-4 space-y-3 lg:col-span-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
              <input
                type="text"
                value={recipeSearch}
                onChange={(e) => setRecipeSearch(e.target.value)}
                placeholder="Search dish (e.g. Paneer Masala)..."
                className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
              />
            </div>

            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {filteredRecipes.map((rec) => {
                const cost = calcRecipeCost(rec);
                const foodCostPct =
                  rec.sellingPrice > 0
                    ? Math.round((cost / rec.sellingPrice) * 100)
                    : 0;
                const active = selectedRecipe?.id === rec.id;
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setSelectedRecipeId(rec.id)}
                    className={`w-full rounded-xl border p-3 text-left cursor-pointer transition-all ${
                      active
                        ? 'border-[#681D1C] bg-[#F7EAE0]/75 ring-2 ring-[#681D1C]/20'
                        : 'border-[#681D1C]/12 bg-white hover:bg-[#FAF6F0]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#1F1210]">
                          {rec.dishName}
                        </p>
                        <p className="text-[11px] text-[#7F6F69]">
                          {rec.menuCategory} • {rec.portionLabel}
                        </p>
                      </div>
                      <span className="rounded-md bg-[#FAF6F0] border border-[#681D1C]/15 px-2 py-0.5 text-[10.5px] font-bold text-[#681D1C] tabular-nums">
                        {rec.ingredients.length} ing
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="text-[#5A4B46]">
                        Recipe Cost:{' '}
                        <strong className="text-[#1F1210]">
                          {formatINR(cost)}
                        </strong>
                      </span>
                      <span
                        className={`font-bold ${
                          foodCostPct > 40 ? 'text-[#B45309]' : 'text-[#15965B]'
                        }`}
                      >
                        {foodCostPct}% COGS
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Recipe BOM Builder & Auto-Deduction Preview */}
          <div className="jevan-card p-4 sm:p-5 space-y-4 lg:col-span-8">
            {!selectedRecipe ? (
              <p className="text-xs text-[#7F6F69] py-8 text-center">
                Select or create a dish recipe to configure required ingredient
                quantities.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#681D1C]/10 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-base sm:text-lg font-bold text-[#1F1210] flex items-center gap-2">
                        <UtensilsCrossed className="h-4 w-4 text-[#681D1C]" />
                        {selectedRecipe.dishName}
                      </h2>
                      <span className="rounded-full bg-[#F7EAE0] px-2.5 py-0.5 text-[11px] font-bold text-[#681D1C]">
                        {selectedRecipe.portionLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#5A4B46]">
                      Define exact raw material quantities required to prepare 1
                      serving of <strong>{selectedRecipe.dishName}</strong> at{' '}
                      {outletName}.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <div className="rounded-xl border border-[#681D1C]/14 bg-[#FAF6F0] px-3 py-1.5 text-right">
                      <p className="text-[10px] uppercase tracking-wider text-[#7F6F69]">
                        Making Cost
                      </p>
                      <p className="font-display text-sm font-bold text-[#681D1C] tabular-nums">
                        {formatINR(calcRecipeCost(selectedRecipe))}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#15965B]/25 bg-[#E6F6EE]/60 px-3 py-1.5 text-right">
                      <p className="text-[10px] uppercase tracking-wider text-[#15965B]">
                        Menu Price
                      </p>
                      <p className="font-display text-sm font-bold text-[#1F1210] tabular-nums">
                        {formatINR(selectedRecipe.sellingPrice)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Recipe Ingredient Lines Table */}
                <div className="overflow-x-auto rounded-xl border border-[#681D1C]/12">
                  <table className="w-full min-w-[620px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[10.5px] font-bold uppercase tracking-wider text-[#5A4B46]">
                        <th className="px-4 py-2.5">Ingredient</th>
                        <th className="px-3 py-2.5 text-right">
                          Required Qty (Recipe Unit)
                        </th>
                        <th className="px-3 py-2.5 text-right">
                          Deducted Base Qty
                        </th>
                        <th className="px-3 py-2.5 text-right">
                          Est. Cost (₹)
                        </th>
                        <th className="px-4 py-2.5 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#681D1C]/10 bg-white">
                      {selectedRecipe.ingredients.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-6 text-center text-[#7F6F69]"
                          >
                            No ingredients mapped yet. Add raw materials below.
                          </td>
                        </tr>
                      ) : (
                        selectedRecipe.ingredients.map((line) => (
                          <tr key={line.id} className="hover:bg-[#FBF7F1]/80">
                            <td className="px-4 py-2.5 font-bold text-[#1F1210]">
                              {line.ingredientName}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold text-[#681D1C] tabular-nums">
                              {line.qtyRequired} {line.recipeUnitSymbol}
                            </td>
                            <td className="px-3 py-2.5 text-right text-[#5A4B46] tabular-nums">
                              {line.qtyInBaseUnit} {line.baseUnit}
                            </td>
                            <td className="px-3 py-2.5 text-right font-bold tabular-nums">
                              {formatINR(
                                line.qtyInBaseUnit * line.unitCostPerBase
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveLineFromRecipe(line.id)
                                }
                                className="rounded-lg p-1 text-[#DC4545] hover:bg-[#FEE2E2] cursor-pointer"
                                title="Remove ingredient line"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Add Ingredient to Recipe Form */}
                <form
                  onSubmit={handleAddLineToRecipe}
                  className="rounded-2xl border border-[#681D1C]/12 bg-[#FAF6F0]/80 p-3.5 space-y-3 text-xs"
                >
                  <p className="font-bold text-[#1F1210]">
                    + Add Ingredient Required for {selectedRecipe.dishName}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-semibold text-[#5A4B46] mb-1">
                        Select Ingredient
                      </label>
                      <select
                        value={selectedMasterItem?.id ?? ''}
                        onChange={(e) => setDraftIngId(e.target.value)}
                        className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1210]"
                      >
                        {stockItems.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.unit})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#5A4B46] mb-1">
                        Quantity
                      </label>
                      <input
                        type="number"
                        step="any"
                        min={0.001}
                        value={draftQty}
                        onChange={(e) => setDraftQty(e.target.value)}
                        className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-1.5 text-xs font-bold text-[#1F1210]"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold text-[#5A4B46] mb-1">
                        Recipe Unit
                      </label>
                      <select
                        value={draftUnit}
                        onChange={(e) => setDraftUnit(e.target.value)}
                        className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1210]"
                      >
                        {activeUnits.map((u) => (
                          <option key={u.id} value={u.symbol}>
                            {u.name} ({u.symbol})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        className="jevan-btn-primary w-full inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                  </div>
                  {selectedMasterItem && (
                    <p className="text-[11px] text-[#5A4B46]">
                      Unit conversion preview:{' '}
                      <strong>
                        {draftQty || 0} {draftUnit}
                      </strong>{' '}
                      ={' '}
                      <strong className="text-[#681D1C]">
                        {previewConvertedBaseQty} {selectedMasterItem.unit}
                      </strong>{' '}
                      ({formatINR(previewConvertedBaseQty * selectedMasterItem.unitPrice)}
                      )
                    </p>
                  )}
                </form>

                {/* Apply Recipe Consumption (Stock Out from Central Balance) */}
                {selectedRecipe.ingredients.length > 0 && (
                  <div className="rounded-xl border border-[#15965B]/25 bg-[#E6F6EE]/40 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-[#1F1210]">
                        Batch Stock Deduction (Auto-Deduct on Dish Prep / Sale)
                      </p>
                      <p className="text-[11px] text-[#5A4B46]">
                        Deducts exact recipe quantities from{' '}
                        <strong>{outletName}</strong> Stock Balance &amp; logs
                        Stock Out movements.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={200}
                        aria-label="Servings prepared"
                        value={batchServings}
                        onChange={(e) => setBatchServings(e.target.value)}
                        className="w-20 rounded-xl border border-[#681D1C]/20 bg-white px-2.5 py-1.5 text-xs font-bold text-center text-[#1F1210]"
                      />
                      <span className="text-[11px] font-semibold text-[#5A4B46]">
                        servings
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onDeductRecipeBatch(
                            selectedRecipe,
                            Math.max(1, Number(batchServings) || 1)
                          )
                        }
                        className="jevan-btn-primary rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        Deduct Recipe Stock Out
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        /* TAB B: INGREDIENT / STOCK MASTER */
        <div className="jevan-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[10.5px] font-bold uppercase tracking-wider text-[#5A4B46]">
                  <th className="px-4 py-3">Ingredient Name &amp; SKU</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Unit</th>
                  <th className="px-3 py-3 text-right">Min Level (Par)</th>
                  <th className="px-3 py-3 text-right">Cost / Unit</th>
                  <th className="px-3 py-3 text-right">Central Balance</th>
                  <th className="px-3 py-3 text-right">Valuation</th>
                  <th className="px-4 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#681D1C]/10">
                {stockItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FBF7F1]/80">
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#1F1210]">{item.name}</p>
                      <p className="text-[10.5px] text-[#7F6F69]">{item.sku}</p>
                    </td>
                    <td className="px-3 py-3 text-[#5A4B46]">{item.category}</td>
                    <td className="px-3 py-3 font-semibold uppercase text-[#681D1C]">
                      {item.unit}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {item.parLevel} {item.unit}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums font-semibold">
                      {formatINR(item.unitPrice)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums font-bold text-[#1F1210]">
                      {Number(item.closingStock.toFixed(3))} {item.unit}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums font-bold text-[#681D1C]">
                      {formatINR(Math.max(0, item.closingStock) * item.unitPrice)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setEditMaster(item)}
                        className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Dish Recipe Modal */}
      {newRecipeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setNewRecipeOpen(false)}
        >
          <form
            onSubmit={handleCreateNewRecipe}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                New Dish Recipe Setup
              </h2>
              <button
                type="button"
                onClick={() => setNewRecipeOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Dish Name
                </label>
                <input
                  type="text"
                  required
                  value={newDishName}
                  onChange={(e) => setNewDishName(e.target.value)}
                  placeholder="e.g. Kadhai Paneer"
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Menu Category
                  </label>
                  <input
                    type="text"
                    value={newDishCategory}
                    onChange={(e) => setNewDishCategory(e.target.value)}
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Portion Label
                  </label>
                  <input
                    type="text"
                    value={newPortionLabel}
                    onChange={(e) => setNewPortionLabel(e.target.value)}
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Menu Selling Price (₹)
                </label>
                <input
                  type="number"
                  min={10}
                  value={newSellingPrice}
                  onChange={(e) => setNewSellingPrice(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewRecipeOpen(false)}
                className="jevan-btn-glass rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Create Recipe
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Ingredient to Master Modal */}
      {addMasterOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setAddMasterOpen(false)}
        >
          <form
            onSubmit={handleCreateMasterIngredient}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Add Ingredient to Stock Master
              </h2>
              <button
                type="button"
                onClick={() => setAddMasterOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Ingredient Name
                </label>
                <input
                  type="text"
                  required
                  value={masterName}
                  onChange={(e) => setMasterName(e.target.value)}
                  placeholder="e.g. Cashew Whole W320 [kg]"
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  SKU Code
                </label>
                <input
                  type="text"
                  value={masterSku}
                  onChange={(e) => setMasterSku(e.target.value)}
                  placeholder="RM-SPC-101"
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 uppercase"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Category
                </label>
                <select
                  value={masterCategory}
                  onChange={(e) =>
                    setMasterCategory(e.target.value as InventoryCategory)
                  }
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                >
                  {INVENTORY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Base Unit
                </label>
                <select
                  value={masterUnit}
                  onChange={(e) => setMasterUnit(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                >
                  {activeUnits.map((u) => (
                    <option key={u.id} value={u.symbol}>
                      {u.name} ({u.symbol})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Minimum Stock Level
                </label>
                <input
                  type="number"
                  step="any"
                  value={masterMinLevel}
                  onChange={(e) => setMasterMinLevel(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Purchase Cost / Unit (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={masterCost}
                  onChange={(e) => setMasterCost(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Opening Stock Qty
                </label>
                <input
                  type="number"
                  step="any"
                  value={masterOpening}
                  onChange={(e) => setMasterOpening(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddMasterOpen(false)}
                className="jevan-btn-glass rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Save Ingredient
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Ingredient Master Modal */}
      {editMaster && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setEditMaster(null)}
        >
          <form
            onSubmit={handleSaveEditMaster}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Edit Ingredient — {editMaster.sku}
              </h2>
              <button
                type="button"
                onClick={() => setEditMaster(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Ingredient Name
                </label>
                <input
                  type="text"
                  required
                  value={editMaster.name}
                  onChange={(e) =>
                    setEditMaster({ ...editMaster, name: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Unit
                </label>
                <select
                  value={editMaster.unit}
                  onChange={(e) =>
                    setEditMaster({ ...editMaster, unit: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                >
                  {activeUnits.map((u) => (
                    <option key={u.id} value={u.symbol}>
                      {u.name} ({u.symbol})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Minimum Stock Level
                </label>
                <input
                  type="number"
                  step="any"
                  value={editMaster.parLevel}
                  onChange={(e) =>
                    setEditMaster({
                      ...editMaster,
                      parLevel: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Purchase Cost / Unit (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={editMaster.unitPrice}
                  onChange={(e) =>
                    setEditMaster({
                      ...editMaster,
                      unitPrice: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditMaster(null)}
                className="jevan-btn-glass rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Update Ingredient
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. UNIT MANAGEMENT VIEW (Units & Kitchen Conversions)                      */
/* -------------------------------------------------------------------------- */

interface UnitManagementViewProps {
  outletName: string;
  units: InventoryUnitRecord[];
  onAddUnit: (input: Omit<InventoryUnitRecord, 'id' | 'outletId' | 'createdAt'>) => void;
  onUpdateUnit: (id: string, patch: Partial<InventoryUnitRecord>) => void;
}

export const UnitManagementView: React.FC<UnitManagementViewProps> = ({
  outletName,
  units,
  onAddUnit,
  onUpdateUnit,
}) => {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('All');
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Add unit form state
  const [unitName, setUnitName] = useState('');
  const [unitSymbol, setUnitSymbol] = useState('');
  const [unitType, setUnitType] =
    useState<InventoryUnitRecord['unitType']>('Weight');
  const [baseUnitSymbol, setBaseUnitSymbol] = useState('kg');
  const [factor, setFactor] = useState('0.001');

  // Interactive converter preview
  const [convQty, setConvQty] = useState('250');
  const [convFrom, setConvFrom] = useState('g');
  const [convTo, setConvTo] = useState('kg');

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return units.filter((u) => {
      if (groupFilter !== 'All' && u.unitType !== groupFilter) return false;
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.symbol.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [units, search, groupFilter]);

  const convertedValue = useMemo(
    () =>
      convertQtyUsingUnits(
        Math.max(0, Number(convQty) || 0),
        convFrom,
        convTo,
        units
      ),
    [convQty, convFrom, convTo, units]
  );

  const handleCreateUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitName.trim() || !unitSymbol.trim()) return;
    const convNum = Math.max(0.0001, Number(factor) || 1);
    onAddUnit({
      name: unitName.trim(),
      symbol: unitSymbol.trim().toLowerCase(),
      unitType,
      baseUnitSymbol: baseUnitSymbol.trim().toLowerCase() || unitSymbol.trim().toLowerCase(),
      conversionFactorToBase: convNum,
      isBaseUnit: convNum === 1 && baseUnitSymbol.trim().toLowerCase() === unitSymbol.trim().toLowerCase(),
      active: true,
    });
    setUnitName('');
    setUnitSymbol('');
    setFactor('1');
    setAddModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Top Bar + Quick Unit Conversion Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="jevan-card p-4 space-y-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#1F1210] flex items-center gap-2">
                <Scale className="h-4 w-4 text-[#681D1C]" />
                Measurement Units &amp; Conversions — {outletName}
              </h2>
              <p className="text-[11px] text-[#5A4B46]">
                Shared across Dish Recipes (Inventory Setup), Purchase Units &amp;
                Stock Transactions
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Unit
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search unit name or symbol..."
                className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {(['All', 'Weight', 'Volume', 'Count', 'Pack'] as const).map(
                (grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setGroupFilter(grp)}
                    className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                      groupFilter === grp
                        ? 'jevan-btn-primary'
                        : 'jevan-btn-glass text-[#5A4B46]'
                    }`}
                  >
                    {grp}
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {/* Interactive Converter Card */}
        <div className="jevan-card p-4 space-y-3 lg:col-span-5 text-xs">
          <p className="font-display text-sm font-bold text-[#1F1210] flex items-center gap-2">
            <Calculator className="h-4 w-4 text-[#681D1C]" />
            Quick Recipe Unit Converter
          </p>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10.5px] font-semibold text-[#5A4B46] mb-1">
                Qty
              </label>
              <input
                type="number"
                step="any"
                value={convQty}
                onChange={(e) => setConvQty(e.target.value)}
                className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-2.5 py-1.5 font-bold text-[#1F1210]"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-[#5A4B46] mb-1">
                From
              </label>
              <select
                value={convFrom}
                onChange={(e) => setConvFrom(e.target.value)}
                className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-2 py-1.5 font-semibold"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.symbol}>
                    {u.symbol}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-[#5A4B46] mb-1">
                To
              </label>
              <select
                value={convTo}
                onChange={(e) => setConvTo(e.target.value)}
                className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-2 py-1.5 font-semibold"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.symbol}>
                    {u.symbol}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="rounded-xl border border-[#681D1C]/14 bg-[#FAF6F0] px-3 py-2 flex items-center justify-between">
            <span className="text-[#5A4B46] inline-flex items-center gap-1.5">
              <ArrowRightLeft className="h-3.5 w-3.5 text-[#681D1C]" />
              {convQty || 0} {convFrom} equals
            </span>
            <strong className="font-display text-sm text-[#681D1C] tabular-nums">
              {convertedValue} {convTo}
            </strong>
          </div>
        </div>
      </div>

      {/* Units Table */}
      <div className="jevan-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[10.5px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">Unit Name</th>
                <th className="px-3 py-3">Symbol</th>
                <th className="px-3 py-3">Group</th>
                <th className="px-3 py-3">Conversion Rule</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {filteredUnits.map((unit) => (
                <tr key={unit.id} className="hover:bg-[#FBF7F1]/80">
                  <td className="px-4 py-3 font-bold text-[#1F1210]">
                    {unit.name}
                    {unit.isBaseUnit && (
                      <span className="ml-2 rounded-md bg-[#F7EAE0] px-1.5 py-0.5 text-[10px] font-bold text-[#681D1C]">
                        Base Unit
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 font-mono font-bold text-[#681D1C]">
                    {unit.symbol}
                  </td>
                  <td className="px-3 py-3 text-[#5A4B46]">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3 w-3 text-[#7F6F69]" />
                      {unit.unitType}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-[#1F1210] tabular-nums">
                    1 {unit.symbol} = {unit.conversionFactorToBase}{' '}
                    {unit.baseUnitSymbol}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        unit.active
                          ? 'bg-[#E6F6EE] text-[#15965B]'
                          : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {unit.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateUnit(unit.id, { active: !unit.active })
                      }
                      className="jevan-btn-glass rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                    >
                      {unit.active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Unit Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setAddModalOpen(false)}
        >
          <form
            onSubmit={handleCreateUnit}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Add Measurement Unit
              </h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Unit Name
                </label>
                <input
                  type="text"
                  required
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="e.g. Tablespoon"
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Short Symbol
                </label>
                <input
                  type="text"
                  required
                  value={unitSymbol}
                  onChange={(e) => setUnitSymbol(e.target.value)}
                  placeholder="e.g. tbsp"
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Group
                </label>
                <select
                  value={unitType}
                  onChange={(e) =>
                    setUnitType(
                      e.target.value as InventoryUnitRecord['unitType']
                    )
                  }
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                >
                  <option value="Weight">Weight</option>
                  <option value="Volume">Volume</option>
                  <option value="Count">Count</option>
                  <option value="Pack">Pack</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Base Unit Symbol
                </label>
                <input
                  type="text"
                  required
                  value={baseUnitSymbol}
                  onChange={(e) => setBaseUnitSymbol(e.target.value)}
                  placeholder="kg / ltr / pcs"
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Conversion Factor to Base Unit (e.g. 1 unit = X base units)
                </label>
                <input
                  type="number"
                  step="any"
                  min={0.0001}
                  value={factor}
                  onChange={(e) => setFactor(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="jevan-btn-glass rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Save Unit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
