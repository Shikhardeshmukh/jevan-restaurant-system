import React, { useMemo, useRef, useState } from 'react';
import {
  Layers,
  Pizza,
  Plus,
  Search,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';
import { OUTLETS } from '../../data/dashboardData';
import {
  CategoryPortionBehavior,
  OutletMenuCategory,
  OutletMenuItem,
  SpecificOutletId,
} from '../../data/outletOperationsData';
import { formatINR } from '../../utils/format';

interface MenuAddViewProps {
  outletId: SpecificOutletId;
  outletName: string;
  categories: OutletMenuCategory[];
  menuItems: OutletMenuItem[];
  onCreateCategory: (input: {
    name: string;
    portionBehavior: CategoryPortionBehavior;
    description?: string;
  }) => void;
  onAddMenuItem: (item: Omit<OutletMenuItem, 'id' | 'outletId'>) => void;
  onToggleStock: (id: string) => void;
  onAdjustPrice: (id: string, delta: number) => void;
  onActionToast: (msg: string) => void;
  showOutletBadge?: boolean;
}

const PIZZA_CRUST_OPTIONS = [
  { id: 'Cheese Burst', label: 'Cheese Burst (+₹80)' },
  { id: 'Thin & Crispy Crust', label: 'Thin & Crispy Crust (+₹50)' },
  { id: 'Pan Base Hand Tossed', label: 'Pan Base Hand Tossed (+₹40)' },
];

export const MenuAddView: React.FC<MenuAddViewProps> = ({
  outletName,
  categories,
  menuItems,
  onCreateCategory,
  onAddMenuItem,
  onToggleStock,
  onAdjustPrice,
  onActionToast,
  showOutletBadge = false,
}) => {
  const [subTab, setSubTab] = useState<'catalog' | 'create'>('create');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCatFilter, setCatalogCatFilter] = useState('All');

  // Section 1: Create Category state
  const [catName, setCatName] = useState('');
  const [catBehavior, setCatBehavior] =
    useState<CategoryPortionBehavior>('standard');
  const [catDesc, setCatDesc] = useState('');

  // Section 2: Add Dish state
  const defaultCategory = categories[0];
  const [dishName, setDishName] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(
    defaultCategory?.name ?? 'Freshly made Pizzas'
  );
  const [veg, setVeg] = useState(true);
  const [portionMode, setPortionMode] = useState<CategoryPortionBehavior>(
    defaultCategory?.portionBehavior ?? 'pizza'
  );
  const [pizzaSmall, setPizzaSmall] = useState('199');
  const [pizzaMedium, setPizzaMedium] = useState('349');
  const [pizzaLarge, setPizzaLarge] = useState('549');
  const [selectedCrusts, setSelectedCrusts] = useState<string[]>([
    'Cheese Burst',
    'Thin & Crispy Crust',
    'Pan Base Hand Tossed',
  ]);
  const [halfPlatePrice, setHalfPlatePrice] = useState('180');
  const [fullPlatePrice, setFullPlatePrice] = useState('300');
  const [stdPrice, setStdPrice] = useState('220');
  const [gstPct, setGstPct] = useState('5');
  const [shortCode, setShortCode] = useState('');
  const [kitchenNotes, setKitchenNotes] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const dishInputRef = useRef<HTMLInputElement>(null);

  const handleSelectCategory = (name: string) => {
    setSelectedCategory(name);
    const found = categories.find((c) => c.name === name);
    if (found) {
      setPortionMode(found.portionBehavior);
    }
  };

  const handleSubmitCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) {
      onActionToast('Please enter a category name.');
      return;
    }
    if (
      categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())
    ) {
      onActionToast(`Category "${trimmed}" already exists for ${outletName}.`);
      return;
    }
    onCreateCategory({
      name: trimmed,
      portionBehavior: catBehavior,
      description: catDesc.trim() || undefined,
    });
    setSelectedCategory(trimmed);
    setPortionMode(catBehavior);
    setCatName('');
    setCatDesc('');
  };

  const handleGenerateShortCode = () => {
    const clean = dishName
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9\s]/g, '');
    const words = clean.split(/\s+/).filter(Boolean);
    const prefix =
      words.length >= 2
        ? `${words[0][0]}${words[1][0]}`
        : (clean.slice(0, 2) || 'JM');
    const suffix = String((menuItems.length % 90) + 10);
    setShortCode(`${prefix}${suffix}`);
  };

  const toggleCrust = (crustId: string) => {
    setSelectedCrusts((prev) =>
      prev.includes(crustId)
        ? prev.filter((c) => c !== crustId)
        : [...prev, crustId]
    );
  };

  const resetDishForm = () => {
    setDishName('');
    setShortCode('');
    setKitchenNotes('');
    setImageUrl('');
    setVeg(true);
    setPizzaSmall('199');
    setPizzaMedium('349');
    setPizzaLarge('549');
    setHalfPlatePrice('180');
    setFullPlatePrice('300');
    setStdPrice('220');
  };

  const handleAddDishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = dishName.trim();
    if (!trimmedName) {
      onActionToast('Please enter a Dish / Item Name.');
      dishInputRef.current?.focus();
      return;
    }

    const sPrice = Math.max(20, Number(pizzaSmall) || 199);
    const mPrice = Math.max(20, Number(pizzaMedium) || 349);
    const lPrice = Math.max(20, Number(pizzaLarge) || 549);
    const hPrice = Math.max(20, Number(halfPlatePrice) || 180);
    const fPrice = Math.max(20, Number(fullPlatePrice) || 300);
    const fixed = Math.max(20, Number(stdPrice) || 220);

    const primaryPrice =
      portionMode === 'pizza'
        ? sPrice
        : portionMode === 'plate'
        ? fPrice
        : fixed;

    const trimmedUrl = imageUrl.trim();
    onAddMenuItem({
      name: trimmedName,
      category: selectedCategory,
      veg,
      price: primaryPrice,
      gstPct: Number(gstPct) || 5,
      inStock: true,
      hasImage: Boolean(trimmedUrl),
      imageUrl: trimmedUrl || undefined,
      imageLabel: trimmedUrl ? trimmedName : undefined,
      shortCode: shortCode.trim().toUpperCase() || undefined,
      kitchenNotes: kitchenNotes.trim() || undefined,
      portionMode,
      pizzaPrices:
        portionMode === 'pizza'
          ? { small: sPrice, medium: mPrice, large: lPrice }
          : undefined,
      pizzaCrusts: portionMode === 'pizza' ? selectedCrusts : undefined,
      platePrices:
        portionMode === 'plate'
          ? { half: hPrice, full: fPrice }
          : undefined,
    });

    resetDishForm();
  };

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (catalogCatFilter !== 'All' && item.category !== catalogCatFilter)
        return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q) &&
        !(item.shortCode ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [menuItems, catalogSearch, catalogCatFilter]);

  const behaviorTag = (b: CategoryPortionBehavior) =>
    b === 'pizza' ? 'Pizza' : b === 'plate' ? 'Plate' : 'Std';

  const behaviorChipClass = (b: CategoryPortionBehavior) =>
    b === 'pizza'
      ? 'border-[#D97706]/35 bg-[#FEF3C7]/65 text-[#92400E]'
      : b === 'plate'
      ? 'border-[#3B82F6]/30 bg-[#EFF6FF] text-[#1D4ED8]'
      : 'border-[#681D1C]/15 bg-white text-[#5A4B46]';

  return (
    <div className="space-y-4">
      {/* Top Action & Sub-Tab Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('catalog')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
              subTab === 'catalog'
                ? 'jevan-btn-primary'
                : 'jevan-btn-glass text-[#5A4B46]'
            }`}
          >
            <UtensilsCrossed className="h-3.5 w-3.5" />
            1. Menu (POS Billing Catalog)
            <span className="ml-0.5 rounded-full bg-black/10 px-1.5 py-0.2 text-[10px]">
              {menuItems.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('create')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
              subTab === 'create'
                ? 'jevan-btn-primary'
                : 'jevan-btn-glass text-[#5A4B46]'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            2. Create Category &amp; Add Item
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {subTab === 'create' ? (
            <span className="text-xs text-[#5A4B46]">
              Add pizza sizes or plate-wise portions with auto price adjustment
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSubTab('create');
                setTimeout(() => dishInputRef.current?.focus(), 60);
              }}
              className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Dish
            </button>
          )}
        </div>
      </div>

      {subTab === 'create' ? (
        <div className="space-y-4">
          {/* Card 1: Create New Menu Category */}
          <form
            onSubmit={handleSubmitCategory}
            className="jevan-card p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#1F1210] flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#F7EAE0] text-[11px] font-bold text-[#681D1C]">
                  1
                </span>
                1. Create New Menu Category
              </h2>
              <span className="text-xs font-semibold text-[#7F6F69]">
                {categories.length} Categories Active
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs">
              <div className="md:col-span-4">
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Category Name <span className="text-[#DC4545]">*</span>
                </label>
                <input
                  type="text"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Gourmet Pizzas, Handi Specialties"
                  className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Category Portion Behavior{' '}
                  <span className="text-[#DC4545]">*</span>
                </label>
                <select
                  value={catBehavior}
                  onChange={(e) =>
                    setCatBehavior(e.target.value as CategoryPortionBehavior)
                  }
                  className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs font-semibold text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                >
                  <option value="standard">
                    Standard (Fixed Single Price)
                  </option>
                  <option value="pizza">
                    Pizza Sizes (Small / Med / Large)
                  </option>
                  <option value="plate">Plate-Wise (Half / Full Plate)</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Category Description
                </label>
                <input
                  type="text"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="e.g. Hand tossed crusts or rich curries"
                  className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="jevan-btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Category
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-[#681D1C]/10 pt-3">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#7F6F69]">
                CURRENT CATEGORIES:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat.name;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.name)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-all ${behaviorChipClass(
                        cat.portionBehavior
                      )} ${
                        isActive
                          ? 'ring-2 ring-[#681D1C]/45 shadow-xs'
                          : 'hover:opacity-90'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="opacity-75 text-[10px]">
                        ({behaviorTag(cat.portionBehavior)})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          {/* Card 2: Add Item / Dish in Category */}
          <form
            onSubmit={handleAddDishSubmit}
            className="jevan-card p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#1F1210] flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#681D1C]" />
                2. Add Item / Dish in Category
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#681D1C] px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider text-white">
                {portionMode === 'pizza' && <Pizza className="h-3 w-3" />}
                {portionMode === 'pizza'
                  ? 'PIZZA SIZES MODE'
                  : portionMode === 'plate'
                  ? 'PLATE-WISE MODE'
                  : 'STANDARD FIXED PRICE'}
              </span>
            </div>

            {/* Row 1: Name, Category, Dietary Type */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
              <div className="md:col-span-4">
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Dish / Item Name <span className="text-[#DC4545]">*</span>
                </label>
                <input
                  ref={dishInputRef}
                  type="text"
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  placeholder="e.g. Paneer Butter Handi, Peri Peri Pizza"
                  className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                />
              </div>

              <div className="md:col-span-4">
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-[#5A4B46]">
                    Choose Category <span className="text-[#DC4545]">*</span>
                  </label>
                  <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[#B45309]">
                    <Zap className="h-3 w-3" />
                    Auto-Detects Sizes
                  </span>
                </div>
                <select
                  value={selectedCategory}
                  onChange={(e) => handleSelectCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs font-semibold text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name} ({behaviorTag(cat.portionBehavior)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Dietary Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVeg(true)}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                      veg
                        ? 'border-[#15965B] bg-[#E6F6EE] text-[#15965B]'
                        : 'border-[#681D1C]/15 bg-white text-[#5A4B46]'
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#15965B]" />
                    Vegetarian
                  </button>
                  <button
                    type="button"
                    onClick={() => setVeg(false)}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                      !veg
                        ? 'border-[#DC4545] bg-[#FEE2E2] text-[#DC4545]'
                        : 'border-[#681D1C]/15 bg-white text-[#5A4B46]'
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#DC4545]" />
                    Non-Veg
                  </button>
                </div>
              </div>
            </div>

            {/* Portion & Pricing Configuration Box */}
            <div className="rounded-2xl border border-[#681D1C]/12 bg-[#FAF6F0]/80 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[#1F1210]">
                    Portion &amp; Pricing Configuration
                  </h3>
                  <p className="text-[11px] text-[#7F6F69]">
                    Automatically selected based on category, or switch manually
                    below:
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPortionMode('pizza')}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      portionMode === 'pizza'
                        ? 'jevan-btn-primary'
                        : 'jevan-btn-glass text-[#5A4B46]'
                    }`}
                  >
                    <Pizza className="h-3.5 w-3.5" />
                    Pizza Sizes (Small / Med / Large)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortionMode('plate')}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      portionMode === 'plate'
                        ? 'jevan-btn-primary'
                        : 'jevan-btn-glass text-[#5A4B46]'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Plate-Wise (Half / Full Plate)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortionMode('standard')}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      portionMode === 'standard'
                        ? 'jevan-btn-primary'
                        : 'jevan-btn-glass text-[#5A4B46]'
                    }`}
                  >
                    ₹ Standard Fixed Price
                  </button>
                </div>
              </div>

              {portionMode === 'pizza' && (
                <div className="rounded-xl border border-[#D97706]/25 bg-white/95 p-3.5 space-y-3.5 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-[#92400E]">
                    <Pizza className="h-3.5 w-3.5" />
                    Pizza Sizing: Prices automatically set for Small, Medium
                    &amp; Large
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-[#681D1C]/14 bg-[#FAF6F0]/60 p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#1F1210]">
                          Small (7 inch)
                        </span>
                        <span className="text-[11px] text-[#7F6F69]">
                          Personal
                        </span>
                      </div>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7F6F69]">
                          ₹
                        </span>
                        <input
                          type="number"
                          min={20}
                          value={pizzaSmall}
                          onChange={(e) => setPizzaSmall(e.target.value)}
                          className="w-full rounded-lg border border-[#681D1C]/18 bg-white pl-7 pr-3 py-1.5 text-xs font-bold text-[#1F1210] tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#681D1C]/14 bg-[#FAF6F0]/60 p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#1F1210]">
                          Medium (9 inch)
                        </span>
                        <span className="text-[11px] text-[#7F6F69]">
                          Standard
                        </span>
                      </div>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7F6F69]">
                          ₹
                        </span>
                        <input
                          type="number"
                          min={20}
                          value={pizzaMedium}
                          onChange={(e) => setPizzaMedium(e.target.value)}
                          className="w-full rounded-lg border border-[#681D1C]/18 bg-white pl-7 pr-3 py-1.5 text-xs font-bold text-[#1F1210] tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#D97706]/35 bg-[#FFFBEB]/60 p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#1F1210]">
                          Large (11 inch)
                        </span>
                        <span className="text-[11px] font-semibold text-[#92400E]">
                          Family Sharing
                        </span>
                      </div>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7F6F69]">
                          ₹
                        </span>
                        <input
                          type="number"
                          min={20}
                          value={pizzaLarge}
                          onChange={(e) => setPizzaLarge(e.target.value)}
                          className="w-full rounded-lg border border-[#D97706]/30 bg-white pl-7 pr-3 py-1.5 text-xs font-bold text-[#1F1210] tabular-nums"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#5A4B46]">
                      Available Pizza Crust Addon Options:
                    </p>
                    <div className="flex flex-wrap gap-4">
                      {PIZZA_CRUST_OPTIONS.map((opt) => (
                        <label
                          key={opt.id}
                          className="inline-flex items-center gap-2 text-xs text-[#1F1210] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedCrusts.includes(opt.id)}
                            onChange={() => toggleCrust(opt.id)}
                            className="h-3.5 w-3.5 accent-[#681D1C] rounded-xs cursor-pointer"
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {portionMode === 'plate' && (
                <div className="rounded-xl border border-[#3B82F6]/25 bg-white/95 p-3.5 space-y-3 text-xs">
                  <p className="font-bold text-[#1D4ED8] flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" />
                    Plate-Wise Sizing: Configure Half &amp; Full Plate Prices
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#681D1C]/14 bg-[#FAF6F0]/60 p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#1F1210]">
                          Half Plate
                        </span>
                        <span className="text-[11px] text-[#7F6F69]">
                          Single Serve
                        </span>
                      </div>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7F6F69]">
                          ₹
                        </span>
                        <input
                          type="number"
                          min={20}
                          value={halfPlatePrice}
                          onChange={(e) => setHalfPlatePrice(e.target.value)}
                          className="w-full rounded-lg border border-[#681D1C]/18 bg-white pl-7 pr-3 py-1.5 text-xs font-bold text-[#1F1210] tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#681D1C]/20 bg-[#FAF6F0]/80 p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#1F1210]">
                          Full Plate
                        </span>
                        <span className="text-[11px] font-semibold text-[#681D1C]">
                          Regular / Sharing
                        </span>
                      </div>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7F6F69]">
                          ₹
                        </span>
                        <input
                          type="number"
                          min={20}
                          value={fullPlatePrice}
                          onChange={(e) => setFullPlatePrice(e.target.value)}
                          className="w-full rounded-lg border border-[#681D1C]/25 bg-white pl-7 pr-3 py-1.5 text-xs font-bold text-[#1F1210] tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {portionMode === 'standard' && (
                <div className="rounded-xl border border-[#681D1C]/15 bg-white/95 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-[#1F1210] mb-1">
                      Selling Price (₹)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7F6F69]">
                        ₹
                      </span>
                      <input
                        type="number"
                        min={20}
                        value={stdPrice}
                        onChange={(e) => setStdPrice(e.target.value)}
                        className="w-full rounded-lg border border-[#681D1C]/18 bg-white pl-7 pr-3 py-1.5 text-xs font-bold text-[#1F1210] tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-[#1F1210] mb-1">
                      Applicable GST %
                    </label>
                    <select
                      value={gstPct}
                      onChange={(e) => setGstPct(e.target.value)}
                      className="w-full rounded-lg border border-[#681D1C]/18 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1210]"
                    >
                      <option value="5">5% GST (Standard Restaurant)</option>
                      <option value="12">12% GST</option>
                      <option value="18">18% GST</option>
                      <option value="0">0% Exempt</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Fields: Short Code, Kitchen Special Notes, Image URL */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-[#5A4B46]">
                    Dish Short Code
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateShortCode}
                    className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#681D1C] hover:underline cursor-pointer"
                  >
                    <Zap className="h-3 w-3 text-[#B45309]" />
                    Generate
                  </button>
                </div>
                <input
                  type="text"
                  value={shortCode}
                  onChange={(e) => setShortCode(e.target.value)}
                  placeholder="E.G. PB01, MFH02"
                  className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs uppercase text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Kitchen Special Notes
                </label>
                <input
                  type="text"
                  value={kitchenNotes}
                  onChange={(e) => setKitchenNotes(e.target.value)}
                  placeholder="e.g. Medium Spicy, Less oil"
                  className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Image URL (Optional)
                </label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Paste image URL or leave blank for default"
                  className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#681D1C]/10 pt-3">
              <p className="text-[11.5px] text-[#7F6F69]">
                New dish will be immediately active and usable in POS billing and
                live view.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetDishForm}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Dish to Menu
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : (
        /* Sub-Tab 1: POS Billing Catalog */
        <div className="jevan-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Search dish, short code or category..."
                className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
              />
            </div>

            <select
              value={catalogCatFilter}
              onChange={(e) => setCatalogCatFilter(e.target.value)}
              className="rounded-xl border border-[#681D1C]/18 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1210]"
            >
              <option value="All">All Categories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/70 text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                  <th className="px-4 py-3">Dish Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Portion Pricing</th>
                  <th className="px-4 py-3 text-right">Base Price</th>
                  <th className="px-4 py-3 text-center">POS Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#681D1C]/10">
                {filteredCatalog.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-[#7F6F69]"
                    >
                      No dishes match your filter for {outletName}.
                    </td>
                  </tr>
                ) : (
                  filteredCatalog.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FBF7F1]/80">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-xs border ${
                              item.veg
                                ? 'border-[#15965B]'
                                : 'border-[#DC4545]'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                item.veg ? 'bg-[#15965B]' : 'bg-[#DC4545]'
                              }`}
                            />
                          </span>
                          <div>
                            <p className="font-bold text-[#1F1210]">
                              {item.name}
                              {item.shortCode && (
                                <span className="ml-2 rounded bg-[#F7EAE0] px-1.5 py-0.5 text-[10px] font-bold text-[#681D1C]">
                                  {item.shortCode}
                                </span>
                              )}
                              {showOutletBadge && (
                                <span className="ml-1.5 rounded-full bg-[#EFE7DC] px-2 py-0.5 text-[10px] font-semibold text-[#5A4B46]">
                                  {OUTLETS.find((o) => o.id === item.outletId)?.name ??
                                    item.outletId}
                                </span>
                              )}
                            </p>
                            {item.kitchenNotes && (
                              <p className="text-[11px] text-[#7F6F69]">
                                {item.kitchenNotes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-[#5A4B46] font-medium">
                        {item.category}
                      </td>

                      <td className="px-4 py-3 text-[11px] text-[#5A4B46]">
                        {item.portionMode === 'pizza' && item.pizzaPrices ? (
                          <span className="font-semibold text-[#92400E]">
                            S ₹{item.pizzaPrices.small} • M ₹
                            {item.pizzaPrices.medium} • L ₹
                            {item.pizzaPrices.large}
                          </span>
                        ) : item.portionMode === 'plate' && item.platePrices ? (
                          <span className="font-semibold text-[#1D4ED8]">
                            Half ₹{item.platePrices.half} • Full ₹
                            {item.platePrices.full}
                          </span>
                        ) : (
                          <span>Standard Fixed • {item.gstPct}% GST</span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onAdjustPrice(item.id, -10)}
                            className="jevan-btn-glass h-6 w-6 rounded-md text-xs font-bold cursor-pointer"
                          >
                            -
                          </button>
                          <span className="min-w-[54px] text-center font-bold text-[#1F1210] tabular-nums">
                            {formatINR(item.price)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAdjustPrice(item.id, 10)}
                            className="jevan-btn-glass h-6 w-6 rounded-md text-xs font-bold cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => onToggleStock(item.id)}
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                            item.inStock
                              ? 'bg-[#E6F6EE] text-[#15965B]'
                              : 'bg-[#FEE2E2] text-[#DC4545]'
                          }`}
                        >
                          {item.inStock ? 'In Stock' : 'Out of Stock'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
