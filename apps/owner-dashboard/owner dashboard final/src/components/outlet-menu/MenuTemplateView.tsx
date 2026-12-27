import React, { useMemo, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  LayoutTemplate,
  Minus,
  Palette,
  Plus,
  Printer,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  OutletMenuCategory,
  OutletMenuItem,
} from '../../data/outletOperationsData';
import { formatINR } from '../../utils/format';

type MenuTemplateId = 'heritage' | 'dark-luxe' | 'photo-grid' | 'menu-cart';

interface TemplatePreset {
  id: MenuTemplateId;
  name: string;
  subtitle: string;
  previewBg: string;
  previewText: string;
}

const TEMPLATE_PRESETS: TemplatePreset[] = [
  {
    id: 'heritage',
    name: 'Royal Heritage Card',
    subtitle: 'Classic cream & maroon signature print menu',
    previewBg: 'bg-[#FAF5ED] border-[#681D1C]/30',
    previewText: 'text-[#681D1C]',
  },
  {
    id: 'dark-luxe',
    name: 'Dark Bistro Luxe',
    subtitle: 'Midnight espresso aesthetic with gold accents',
    previewBg: 'bg-[#1F1210] border-[#D97706]/45',
    previewText: 'text-[#F6C87A]',
  },
  {
    id: 'photo-grid',
    name: 'Visual Photo Cards',
    subtitle: 'Cover-image cards highlighting dish photography',
    previewBg: 'bg-white border-[#681D1C]/20',
    previewText: 'text-[#1F1210]',
  },
  {
    id: 'menu-cart',
    name: 'Interactive Menu Cart',
    subtitle: 'Digital QR menu card with live add-to-cart test',
    previewBg: 'bg-[#F8F3EB] border-[#15965B]/35',
    previewText: 'text-[#15965B]',
  },
];

const ACCENT_PALETTE = [
  { id: 'maroon', label: 'Royal Maroon', hex: '#681D1C' },
  { id: 'gold', label: 'Saffron Gold', hex: '#B45309' },
  { id: 'emerald', label: 'Emerald Leaf', hex: '#15965B' },
  { id: 'indigo', label: 'Classic Indigo', hex: '#3730A3' },
];

interface MenuTemplateViewProps {
  outletName: string;
  categories: OutletMenuCategory[];
  menuItems: OutletMenuItem[];
  onActionToast: (msg: string) => void;
}

interface CartEntry {
  key: string;
  name: string;
  portionLabel?: string;
  unitPrice: number;
  qty: number;
}

export const MenuTemplateView: React.FC<MenuTemplateViewProps> = ({
  outletName,
  categories,
  menuItems,
  onActionToast,
}) => {
  const [templateId, setTemplateId] = useState<MenuTemplateId>('heritage');
  const [accentHex, setAccentHex] = useState('#681D1C');
  const [columns, setColumns] = useState<1 | 2>(2);
  const [menuTitle, setMenuTitle] = useState(`${outletName} • Signature Menu`);
  const [menuSubtitle, setMenuSubtitle] = useState(
    'Freshly prepared daily with authentic regional spices & handpicked ingredients'
  );
  const [menuFooter, setMenuFooter] = useState(
    'Prices are exclusive of applicable GST • Please inform your server of any food allergies'
  );
  const [showImages, setShowImages] = useState(true);
  const [showPortions, setShowPortions] = useState(true);
  const [showVegBadges, setShowVegBadges] = useState(true);
  const [showNotes, setShowNotes] = useState(true);
  const [hiddenCategories, setHiddenCategories] = useState<string[]>([]);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [selectedPortions, setSelectedPortions] = useState<
    Record<string, string>
  >({});

  const visibleCategories = useMemo(() => {
    const map = new Map<string, OutletMenuItem[]>();
    for (const cat of categories) {
      map.set(cat.name, []);
    }
    for (const item of menuItems) {
      if (!item.inStock) continue;
      if (!map.has(item.category)) map.set(item.category, []);
      map.get(item.category)!.push(item);
    }
    return Array.from(map.entries())
      .filter(
        ([name, items]) =>
          items.length > 0 && !hiddenCategories.includes(name)
      )
      .map(([name, items]) => ({ name, items }));
  }, [categories, menuItems, hiddenCategories]);

  const allCategoriesWithItems = useMemo(() => {
    const names = new Set<string>();
    for (const item of menuItems) {
      if (item.inStock) names.add(item.category);
    }
    return Array.from(names);
  }, [menuItems]);

  const toggleCategoryVisibility = (catName: string) => {
    setHiddenCategories((prev) =>
      prev.includes(catName)
        ? prev.filter((c) => c !== catName)
        : [...prev, catName]
    );
  };

  const getPortionOptions = (item: OutletMenuItem) => {
    if (item.portionMode === 'pizza' && item.pizzaPrices) {
      return [
        { label: 'Small', price: item.pizzaPrices.small },
        { label: 'Med', price: item.pizzaPrices.medium },
        { label: 'Large', price: item.pizzaPrices.large },
      ];
    }
    if (item.portionMode === 'plate' && item.platePrices) {
      return [
        { label: 'Half', price: item.platePrices.half },
        { label: 'Full', price: item.platePrices.full },
      ];
    }
    return [{ label: 'Regular', price: item.price }];
  };

  const addToCart = (item: OutletMenuItem) => {
    const portions = getPortionOptions(item);
    const chosenLabel = selectedPortions[item.id] ?? portions[0].label;
    const matched =
      portions.find((p) => p.label === chosenLabel) ?? portions[0];
    const key = `${item.id}::${matched.label}`;
    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) =>
          c.key === key ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [
        ...prev,
        {
          key,
          name: item.name,
          portionLabel: portions.length > 1 ? matched.label : undefined,
          unitPrice: matched.price,
          qty: 1,
        },
      ];
    });
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cartTotal = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.unitPrice * entry.qty, 0),
    [cart]
  );

  const isDark = templateId === 'dark-luxe';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      {/* LEFT PANEL: Template Switcher & Customizer */}
      <div className="xl:col-span-4 space-y-4">
        {/* Select Template Style */}
        <div className="jevan-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#1F1210] flex items-center gap-2">
              <LayoutTemplate className="h-4 w-4 text-[#681D1C]" />
              Choose Menu Card Template
            </h2>
            <span className="text-[11px] font-semibold text-[#7F6F69]">
              4 Styles
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
            {TEMPLATE_PRESETS.map((tpl) => {
              const active = templateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setTemplateId(tpl.id);
                    if (tpl.id === 'dark-luxe' && accentHex === '#681D1C') {
                      setAccentHex('#B45309');
                    }
                  }}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left cursor-pointer transition-all ${
                    active
                      ? 'border-[#681D1C] bg-[#F7EAE0]/75 ring-2 ring-[#681D1C]/25'
                      : 'border-[#681D1C]/12 bg-white hover:bg-[#FAF6F0]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`h-9 w-9 shrink-0 rounded-lg border flex items-center justify-center text-xs font-bold ${tpl.previewBg} ${tpl.previewText}`}
                    >
                      Aa
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1F1210] truncate">
                        {tpl.name}
                      </p>
                      <p className="text-[10.5px] text-[#5A4B46] truncate">
                        {tpl.subtitle}
                      </p>
                    </div>
                  </div>
                  {active && (
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#681D1C] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Customize Layout & Branding */}
        <div className="jevan-card p-4 space-y-3.5 text-xs">
          <h3 className="font-display text-sm font-bold text-[#1F1210] flex items-center gap-2">
            <Palette className="h-4 w-4 text-[#681D1C]" />
            Customize Template
          </h3>

          {/* Accent Color */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-[#5A4B46]">
              Theme Accent Color
            </label>
            <div className="flex flex-wrap gap-2">
              {ACCENT_PALETTE.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setAccentHex(col.hex)}
                  title={col.label}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    accentHex === col.hex
                      ? 'border-[#1F1210] bg-[#FAF6F0] font-bold'
                      : 'border-[#681D1C]/14 bg-white text-[#5A4B46]'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: col.hex }}
                  />
                  {col.label.split(' ')[1]}
                </button>
              ))}
            </div>
          </div>

          {/* Menu Header & Tagline */}
          <div>
            <label className="block font-semibold text-[#5A4B46] mb-1">
              Menu Card Header Title
            </label>
            <input
              type="text"
              value={menuTitle}
              onChange={(e) => setMenuTitle(e.target.value)}
              className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1210]"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#5A4B46] mb-1">
              Subtitle / Tagline
            </label>
            <input
              type="text"
              value={menuSubtitle}
              onChange={(e) => setMenuSubtitle(e.target.value)}
              className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-1.5 text-xs text-[#1F1210]"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#5A4B46] mb-1">
              Footer Note
            </label>
            <input
              type="text"
              value={menuFooter}
              onChange={(e) => setMenuFooter(e.target.value)}
              className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-1.5 text-xs text-[#1F1210]"
            />
          </div>

          {/* Columns */}
          <div className="flex items-center justify-between pt-1">
            <span className="font-semibold text-[#5A4B46]">Card Columns</span>
            <div className="jevan-glass-subtle inline-flex rounded-xl p-0.5 gap-1">
              {([1, 2] as const).map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setColumns(col)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    columns === col
                      ? 'jevan-btn-primary'
                      : 'text-[#5A4B46]'
                  }`}
                >
                  {col} Col
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-2 border-t border-[#681D1C]/10 pt-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[#1F1210]">Show Dish Cover Images</span>
              <input
                type="checkbox"
                checked={showImages}
                onChange={(e) => setShowImages(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#681D1C] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[#1F1210]">
                Show Pizza / Plate Portions
              </span>
              <input
                type="checkbox"
                checked={showPortions}
                onChange={(e) => setShowPortions(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#681D1C] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[#1F1210]">Show Veg / Non-Veg Badges</span>
              <input
                type="checkbox"
                checked={showVegBadges}
                onChange={(e) => setShowVegBadges(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#681D1C] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[#1F1210]">Show Kitchen Notes</span>
              <input
                type="checkbox"
                checked={showNotes}
                onChange={(e) => setShowNotes(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#681D1C] cursor-pointer"
              />
            </label>
          </div>

          {/* Category Visibility */}
          <div className="space-y-1.5 border-t border-[#681D1C]/10 pt-2.5">
            <span className="block font-semibold text-[#5A4B46]">
              Included Menu Categories
            </span>
            <div className="flex flex-wrap gap-1.5">
              {allCategoriesWithItems.map((name) => {
                const included = !hiddenCategories.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => toggleCategoryVisibility(name)}
                    className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold cursor-pointer border ${
                      included
                        ? 'border-[#681D1C]/35 bg-[#F7EAE0] text-[#681D1C]'
                        : 'border-gray-200 bg-gray-100 text-gray-400 line-through'
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="jevan-btn-glass inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Card
            </button>
            <button
              type="button"
              onClick={() =>
                onActionToast(
                  `Applied "${
                    TEMPLATE_PRESETS.find((t) => t.id === templateId)?.name
                  }" to ${outletName} digital QR & table menu.`
                )
              }
              className="jevan-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Apply Template
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Live Menu Card Preview (+ Interactive Cart when active) */}
      <div className="xl:col-span-8 space-y-4">
        <div
          className={`rounded-3xl border shadow-lg overflow-hidden transition-colors ${
            isDark
              ? 'bg-[#1F1210] text-[#FAF5ED] border-[#D97706]/30'
              : templateId === 'heritage'
              ? 'bg-[#FAF5ED] text-[#1F1210] border-[#681D1C]/20'
              : 'bg-white text-[#1F1210] border-[#681D1C]/15'
          }`}
        >
          {/* Decorative Top Banner */}
          <div
            className="px-6 py-6 text-center space-y-1.5 border-b"
            style={{
              borderColor: isDark
                ? 'rgba(246, 200, 122, 0.22)'
                : `${accentHex}26`,
              background: isDark
                ? 'linear-gradient(135deg, rgba(217,119,6,0.14), rgba(104,29,28,0.2))'
                : `linear-gradient(135deg, ${accentHex}12, rgba(255,255,255,0))`,
            }}
          >
            <p
              className="text-[10.5px] font-bold uppercase tracking-[0.25em]"
              style={{ color: isDark ? '#F6C87A' : accentHex }}
            >
              CURATED RESTAURANT MENU CARD
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
              {menuTitle || outletName}
            </h2>
            {menuSubtitle && (
              <p
                className={`text-xs max-w-xl mx-auto ${
                  isDark ? 'text-[#E7D8C9]/80' : 'text-[#5A4B46]'
                }`}
              >
                {menuSubtitle}
              </p>
            )}
          </div>

          {/* Menu Body */}
          <div className="p-5 sm:p-6 space-y-6">
            {visibleCategories.length === 0 ? (
              <div className="py-12 text-center text-xs opacity-70">
                No active in-stock categories selected. Enable a category on the
                left panel to preview your menu card.
              </div>
            ) : (
              visibleCategories.map((group) => (
                <div key={group.name} className="space-y-3">
                  {/* Category Divider Header */}
                  <div className="flex items-center gap-3">
                    <h3
                      className="font-display text-base font-bold shrink-0"
                      style={{ color: isDark ? '#F6C87A' : accentHex }}
                    >
                      {group.name}
                    </h3>
                    <div
                      className="h-px flex-1"
                      style={{
                        backgroundColor: isDark
                          ? 'rgba(246,200,122,0.25)'
                          : `${accentHex}30`,
                      }}
                    />
                    <span className="text-[10.5px] font-semibold opacity-65">
                      {group.items.length} Dish
                      {group.items.length === 1 ? '' : 'es'}
                    </span>
                  </div>

                  {/* Dishes Layout */}
                  <div
                    className={`grid gap-3 ${
                      columns === 2
                        ? 'grid-cols-1 md:grid-cols-2'
                        : 'grid-cols-1'
                    }`}
                  >
                    {group.items.map((item) => {
                      const portions = getPortionOptions(item);
                      const chosenPortion =
                        selectedPortions[item.id] ?? portions[0].label;

                      return (
                        <div
                          key={item.id}
                          className={`rounded-2xl border p-3 flex gap-3 transition-shadow ${
                            isDark
                              ? 'border-[#F6C87A]/18 bg-white/5'
                              : 'border-[#681D1C]/12 bg-white/90 hover:shadow-sm'
                          }`}
                        >
                          {/* Optional Cover Image Thumbnail */}
                          {showImages && (
                            <div
                              className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border flex items-center justify-center ${
                                isDark
                                  ? 'border-[#F6C87A]/20 bg-black/25'
                                  : 'border-[#681D1C]/12 bg-[#FAF6F0]'
                              }`}
                            >
                              {item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex flex-col items-center gap-0.5 text-center px-1 opacity-70">
                                  <ImageIcon className="h-4 w-4" />
                                  <span className="text-[9px] leading-tight">
                                    {item.hasImage
                                      ? item.imageLabel ?? 'Dish Photo'
                                      : 'No Photo'}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Dish Details */}
                          <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {showVegBadges && (
                                    <span
                                      className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-xs border ${
                                        item.veg
                                          ? 'border-[#15965B]'
                                          : 'border-[#DC4545]'
                                      }`}
                                    >
                                      <span
                                        className={`h-1.5 w-1.5 rounded-full ${
                                          item.veg
                                            ? 'bg-[#15965B]'
                                            : 'bg-[#DC4545]'
                                        }`}
                                      />
                                    </span>
                                  )}
                                  <p className="text-xs font-bold truncate">
                                    {item.name}
                                  </p>
                                </div>

                                <span
                                  className="text-xs font-bold tabular-nums shrink-0"
                                  style={{
                                    color: isDark ? '#F6C87A' : accentHex,
                                  }}
                                >
                                  {formatINR(item.price)}
                                </span>
                              </div>

                              {showNotes && item.kitchenNotes && (
                                <p
                                  className={`mt-0.5 text-[11px] line-clamp-2 ${
                                    isDark
                                      ? 'text-[#E7D8C9]/70'
                                      : 'text-[#5A4B46]'
                                  }`}
                                >
                                  {item.kitchenNotes}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              {showPortions && portions.length > 1 ? (
                                <div className="flex flex-wrap gap-1">
                                  {portions.map((p) => {
                                    const activeP = chosenPortion === p.label;
                                    return (
                                      <button
                                        key={p.label}
                                        type="button"
                                        onClick={() =>
                                          setSelectedPortions((prev) => ({
                                            ...prev,
                                            [item.id]: p.label,
                                          }))
                                        }
                                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer border ${
                                          activeP
                                            ? 'text-white border-transparent'
                                            : isDark
                                            ? 'border-white/15 text-[#E7D8C9]'
                                            : 'border-[#681D1C]/20 text-[#5A4B46]'
                                        }`}
                                        style={
                                          activeP
                                            ? { backgroundColor: accentHex }
                                            : undefined
                                        }
                                      >
                                        {p.label} ₹{p.price}
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : (
                                <span
                                  className={`text-[10px] font-medium ${
                                    isDark
                                      ? 'text-[#E7D8C9]/60'
                                      : 'text-[#7F6F69]'
                                  }`}
                                >
                                  {item.shortCode ? `#${item.shortCode}` : 'Standard'}
                                </span>
                              )}

                              {templateId === 'menu-cart' && (
                                <button
                                  type="button"
                                  onClick={() => addToCart(item)}
                                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10.5px] font-bold text-white cursor-pointer"
                                  style={{ backgroundColor: accentHex }}
                                >
                                  <Plus className="h-3 w-3" />
                                  Add
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Menu Card Footer */}
          {menuFooter && (
            <div
              className={`border-t px-6 py-3 text-center text-[11px] ${
                isDark
                  ? 'border-[#F6C87A]/18 text-[#E7D8C9]/70'
                  : 'border-[#681D1C]/10 text-[#7F6F69]'
              }`}
            >
              {menuFooter}
            </div>
          )}
        </div>

        {/* Interactive Menu Cart Preview Drawer (visible when items added or menu-cart template selected) */}
        {(templateId === 'menu-cart' || cart.length > 0) && (
          <div className="jevan-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShoppingBag
                  className="h-4 w-4"
                  style={{ color: accentHex }}
                />
                <h3 className="font-display text-sm font-bold text-[#1F1210]">
                  Interactive Menu Cart Preview
                </h3>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC4545] hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear Cart
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="text-xs text-[#7F6F69]">
                Click <strong>+ Add</strong> on any dish above to preview how
                guests build an order from your digital Menu Card.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {cart.map((entry) => (
                  <div
                    key={entry.key}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#681D1C]/12 bg-white px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#1F1210] truncate">
                        {entry.name}
                        {entry.portionLabel && (
                          <span className="ml-1.5 text-[11px] font-semibold text-[#681D1C]">
                            ({entry.portionLabel})
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-[#7F6F69] tabular-nums">
                        {formatINR(entry.unitPrice)} each
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateCartQty(entry.key, -1)}
                        className="jevan-btn-glass h-6 w-6 rounded-md inline-flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-4 text-center font-bold tabular-nums">
                        {entry.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(entry.key, 1)}
                        className="jevan-btn-glass h-6 w-6 rounded-md inline-flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <span className="min-w-[64px] text-right font-bold text-[#1F1210] tabular-nums">
                        {formatINR(entry.unitPrice * entry.qty)}
                      </span>
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between border-t border-[#681D1C]/10 pt-2.5 font-bold text-sm">
                  <span>Menu Cart Subtotal</span>
                  <span className="tabular-nums" style={{ color: accentHex }}>
                    {formatINR(cartTotal)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
