import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Bike,
  CheckCircle2,
  ChevronDown,
  Download,
  FileBarChart2,
  Image as ImageIcon,
  LayoutTemplate,
  PlusCircle,
  Printer,
  Send,
  Store,
  Upload,
  UtensilsCrossed,
} from 'lucide-react';
import { OUTLETS, getSalesSnapshot } from '../data/dashboardData';
import {
  CategoryPortionBehavior,
  DeliveryRider,
  DeliveryZoneTask,
  INITIAL_DELIVERY_RIDERS,
  INITIAL_DELIVERY_TASKS,
  INITIAL_OUTLET_MENU_CATEGORIES,
  INITIAL_OUTLET_MENU_ITEMS,
  INITIAL_REPORT_NOTIFICATIONS,
  OutletMenuCategory,
  OutletMenuItem,
  ReportNotificationRule,
  SpecificOutletId,
} from '../data/outletOperationsData';
import { formatINR } from '../utils/format';
import { MenuAddView } from '../components/outlet-menu/MenuAddView';
import { MenuImageUploadView } from '../components/outlet-menu/MenuImageUploadView';
import { MenuTemplateView } from '../components/outlet-menu/MenuTemplateView';

interface OutletScopedProps {
  outletId: SpecificOutletId;
  outletName: string;
  onActionToast: (msg: string) => void;
}

export type MenuTab = 'add' | 'images' | 'template';

interface MenuDiscountsPageProps extends OutletScopedProps {
  initialTab?: MenuTab;
  allowOutletFilter?: boolean;
  onTabChange?: (tab: MenuTab) => void;
}

const ALL_SPECIFIC_OUTLETS: SpecificOutletId[] = [
  'indore',
  'bhopal',
  'ujjain',
  'dewas',
];

export const MenuDiscountsPage: React.FC<MenuDiscountsPageProps> = ({
  outletId,
  outletName,
  onActionToast,
  initialTab = 'add',
  allowOutletFilter = false,
  onTabChange,
}) => {
  const [localTab, setLocalTab] = useState<MenuTab>(initialTab);
  React.useEffect(() => {
    setLocalTab(initialTab);
  }, [initialTab]);
  const activeTab = onTabChange ? initialTab : localTab;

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

  const [categories, setCategories] = useState<OutletMenuCategory[]>(
    INITIAL_OUTLET_MENU_CATEGORIES
  );
  const [menuItems, setMenuItems] = useState<OutletMenuItem[]>(
    INITIAL_OUTLET_MENU_ITEMS
  );

  const outletCategories = useMemo(() => {
    if (outletFilter !== 'all') {
      return categories.filter((c) => c.outletId === outletFilter);
    }
    const unique = new Map<string, OutletMenuCategory>();
    for (const c of categories) {
      if (!unique.has(c.name)) unique.set(c.name, c);
    }
    return Array.from(unique.values());
  }, [categories, outletFilter]);

  const outletMenu = useMemo(() => {
    if (outletFilter !== 'all') {
      return menuItems.filter((m) => m.outletId === outletFilter);
    }
    return menuItems;
  }, [menuItems, outletFilter]);

  const deduplicatedMenu = useMemo(() => {
    if (outletFilter !== 'all') return outletMenu;
    const unique = new Map<string, OutletMenuItem>();
    for (const m of menuItems) {
      if (!unique.has(m.name)) unique.set(m.name, m);
    }
    return Array.from(unique.values());
  }, [menuItems, outletMenu, outletFilter]);

  const handleCreateCategory = (input: {
    name: string;
    portionBehavior: CategoryPortionBehavior;
    description?: string;
  }) => {
    if (outletFilter === 'all') {
      const createdList: OutletMenuCategory[] = ALL_SPECIFIC_OUTLETS.map((oid) => ({
        id: `${oid}-cat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        outletId: oid,
        name: input.name,
        portionBehavior: input.portionBehavior,
        description: input.description,
      }));
      setCategories((prev) => [...prev, ...createdList]);
      onActionToast(`Created category "${input.name}" across All Outlets.`);
      return;
    }

    const created: OutletMenuCategory = {
      id: `${effectiveOutletId}-cat-${Date.now()}`,
      outletId: effectiveOutletId,
      name: input.name,
      portionBehavior: input.portionBehavior,
      description: input.description,
    };
    setCategories((prev) => [...prev, created]);
    onActionToast(
      `Created category "${input.name}" for ${effectiveOutletName}.`
    );
  };

  const handleAddMenuItem = (
    item: Omit<OutletMenuItem, 'id' | 'outletId'>
  ) => {
    if (outletFilter === 'all') {
      const createdList: OutletMenuItem[] = ALL_SPECIFIC_OUTLETS.map((oid) => ({
        ...item,
        id: `${oid}-menu-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        outletId: oid,
      }));
      setMenuItems((prev) => [...createdList, ...prev]);
      onActionToast(
        `Added "${item.name}" (${item.category}) to All Outlets menu.`
      );
      return;
    }

    const created: OutletMenuItem = {
      ...item,
      id: `${effectiveOutletId}-menu-${Date.now()}`,
      outletId: effectiveOutletId,
    };
    setMenuItems((prev) => [created, ...prev]);
    onActionToast(
      `Added "${created.name}" (${created.category}) to ${effectiveOutletName} menu.`
    );
  };

  const toggleItemStock = (id: string) => {
    setMenuItems((prev) =>
      prev.map((m) => (m.id === id ? { ...m, inStock: !m.inStock } : m))
    );
    const item = menuItems.find((m) => m.id === id);
    if (item) {
      const itemOutletName =
        OUTLETS.find((o) => o.id === item.outletId)?.name ?? effectiveOutletName;
      onActionToast(
        `${item.name} marked ${
          !item.inStock ? 'In Stock' : 'Out of Stock'
        } at ${itemOutletName}.`
      );
    }
  };

  const adjustPrice = (id: string, delta: number) => {
    setMenuItems((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, price: Math.max(20, m.price + delta) } : m
      )
    );
    const item = menuItems.find((m) => m.id === id);
    const itemOutletName = item
      ? OUTLETS.find((o) => o.id === item.outletId)?.name ?? effectiveOutletName
      : effectiveOutletName;
    onActionToast(`Updated menu price for ${itemOutletName}.`);
  };

  const handleSaveDishCoverImage = (
    dishId: string,
    imageUrl: string | undefined,
    imageLabel?: string
  ) => {
    const target = menuItems.find((m) => m.id === dishId);
    setMenuItems((prev) =>
      prev.map((m) => {
        const isMatch =
          outletFilter === 'all' && target
            ? m.name === target.name
            : m.id === dishId;
        return isMatch
          ? {
              ...m,
              hasImage: Boolean(imageUrl),
              imageUrl,
              imageLabel,
            }
          : m;
      })
    );
    onActionToast(
      imageUrl
        ? `Updated cover image for "${target?.name ?? 'dish'}" (${effectiveOutletName}).`
        : `Removed cover image for "${target?.name ?? 'dish'}".`
    );
  };

  const switchTab = (next: MenuTab) => {
    setLocalTab(next);
    onTabChange?.(next);
  };

  const meta =
    activeTab === 'images'
      ? {
          icon: <ImageIcon className="h-5 w-5 text-[#681D1C]" />,
          title: `Image Upload — ${effectiveOutletName}`,
          subtitle:
            'Step 1: Select Category • Step 2: Select Dish • Step 3: Upload Cover Image',
        }
      : activeTab === 'template'
      ? {
          icon: <LayoutTemplate className="h-5 w-5 text-[#681D1C]" />,
          title: `Menu Template Studio — ${effectiveOutletName}`,
          subtitle:
            'Choose and customize digital Menu Card templates & interactive Menu Cart layout',
        }
      : {
          icon: <UtensilsCrossed className="h-5 w-5 text-[#681D1C]" />,
          title: `Menu Management — ${effectiveOutletName}`,
          subtitle:
            'Manage POS billing catalog, categories, pizza sizes, plate-wise portions & pricing',
        };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            {meta.icon}
            {meta.title}
          </h1>
          <p className="text-xs text-[#5A4B46]">{meta.subtitle}</p>
        </div>

        {allowOutletFilter && (
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Quick Sub-module Switcher */}
            <div className="jevan-glass-subtle flex flex-wrap rounded-xl p-1 gap-1">
              {(
                [
                  ['add', 'Menu Add', PlusCircle],
                  ['images', 'Image Upload', ImageIcon],
                  ['template', 'Menu Template', LayoutTemplate],
                ] as const
              ).map(([tabKey, lbl, TabIcon]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => switchTab(tabKey)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    activeTab === tabKey
                      ? 'jevan-btn-primary'
                      : 'text-[#5A4B46] hover:text-[#1F1210]'
                  }`}
                >
                  <TabIcon className="h-3.5 w-3.5" />
                  <span>{lbl}</span>
                </button>
              ))}
            </div>

            {/* Individual Outlet Filter */}
            <div className="relative min-w-[175px]">
              <Store className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#681D1C]" />
              <select
                aria-label="Filter menu by outlet"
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
          </div>
        )}
      </div>

      {activeTab === 'add' && (
        <MenuAddView
          outletId={effectiveOutletId}
          outletName={effectiveOutletName}
          categories={outletCategories}
          menuItems={outletMenu}
          onCreateCategory={handleCreateCategory}
          onAddMenuItem={handleAddMenuItem}
          onToggleStock={toggleItemStock}
          onAdjustPrice={adjustPrice}
          onActionToast={onActionToast}
          showOutletBadge={allowOutletFilter && outletFilter === 'all'}
        />
      )}

      {activeTab === 'images' && (
        <MenuImageUploadView
          outletName={effectiveOutletName}
          categories={outletCategories}
          menuItems={deduplicatedMenu}
          onSaveDishCoverImage={handleSaveDishCoverImage}
          onActionToast={onActionToast}
        />
      )}

      {activeTab === 'template' && (
        <MenuTemplateView
          outletName={effectiveOutletName}
          categories={outletCategories}
          menuItems={deduplicatedMenu}
          onActionToast={onActionToast}
        />
      )}
    </div>
  );
};

export const MultiItemImagesPage: React.FC<OutletScopedProps> = ({
  outletId,
  outletName,
  onActionToast,
}) => {
  const [items, setItems] = useState<OutletMenuItem[]>(INITIAL_OUTLET_MENU_ITEMS);
  const [filterMode, setFilterMode] = useState<'all' | 'missing' | 'uploaded'>('all');

  const outletItems = useMemo(() => {
    return items.filter((item) => {
      if (item.outletId !== outletId) return false;
      if (filterMode === 'missing' && item.hasImage) return false;
      if (filterMode === 'uploaded' && !item.hasImage) return false;
      return true;
    });
  }, [items, outletId, filterMode]);

  const handleFileSelected = (id: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const previewUrl = URL.createObjectURL(file);
    setItems((prev) =>
      prev.map((m) =>
        m.id === id
          ? { ...m, hasImage: true, imageUrl: previewUrl, imageLabel: file.name }
          : m
      )
    );
    onActionToast(`Attached photo "${file.name}" for ${outletName}.`);
  };

  const handleBulkUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileList = Array.from(files);
    setItems((prev) => {
      let fileIdx = 0;
      return prev.map((m) => {
        if (m.outletId === outletId && !m.hasImage && fileIdx < fileList.length) {
          const f = fileList[fileIdx++];
          return {
            ...m,
            hasImage: true,
            imageUrl: URL.createObjectURL(f),
            imageLabel: f.name,
          };
        }
        return m;
      });
    });
    onActionToast(`Matched ${fileList.length} image(s) to missing menu items.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <Upload className="h-5 w-5 text-[#681D1C]" />
            Multi-Item Images Upload — {outletName}
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Upload dish photography for QR Self-Order, Home Website, Zomato &amp; Swiggy
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onActionToast(`Synced all uploaded menu photos for ${outletName}.`)
          }
          className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          Save &amp; Sync Images
        </button>
      </div>

      {/* Bulk Drop Zone */}
      <label className="jevan-card flex flex-col items-center justify-center gap-2 border-2 border-dashed border-[#681D1C]/25 p-6 text-center cursor-pointer hover:border-[#681D1C]/50">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F7EAE0] text-[#681D1C]">
          <Upload className="h-5 w-5" />
        </div>
        <p className="text-sm font-bold text-[#1F1210]">
          Select multiple dish images to auto-fill missing items
        </p>
        <p className="text-xs text-[#5A4B46]">
          PNG, JPG or WEBP • Recommended 800x600px (Max 5 MB each)
        </p>
        <input
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleBulkUpload(e.target.files)}
        />
      </label>

      <div className="flex items-center gap-2">
        {(['all', 'missing', 'uploaded'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => setFilterMode(mode)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
              filterMode === mode ? 'jevan-btn-primary' : 'jevan-btn-glass'
            }`}
          >
            {mode === 'all'
              ? 'All Items'
              : mode === 'missing'
              ? 'Missing Photos'
              : 'Uploaded'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {outletItems.map((item) => (
          <div key={item.id} className="jevan-card p-3.5 flex flex-col justify-between gap-3">
            <div>
              <div className="relative flex h-32 items-center justify-center overflow-hidden rounded-xl border border-[#681D1C]/12 bg-[#F8F3EB]">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                ) : item.hasImage ? (
                  <div className="flex flex-col items-center gap-1 text-[#681D1C]">
                    <ImageIcon className="h-7 w-7" />
                    <span className="text-[11px] font-semibold">
                      {item.imageLabel ?? 'Catalog Image Ready'}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1 text-[#7F6F69]">
                    <ImageIcon className="h-6 w-6" />
                    <span className="text-[11px]">No Image Uploaded</span>
                  </div>
                )}
              </div>
              <p className="mt-2.5 text-xs font-bold text-[#1F1210] truncate">
                {item.name}
              </p>
              <p className="text-[11px] text-[#5A4B46]">
                {item.category} • {formatINR(item.price)}
              </p>
            </div>

            <label className="jevan-btn-glass inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              {item.hasImage ? 'Replace Photo' : 'Upload Photo'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileSelected(item.id, e.target.files)}
              />
            </label>
          </div>
        ))}
      </div>
    </div>
  );
};

interface DayEndSummaryPageProps extends OutletScopedProps {
  mode?: 'day-closing' | 'cash' | 'reconciliation';
}

export const DayEndSummaryPage: React.FC<DayEndSummaryPageProps> = ({
  outletId,
  outletName,
  onActionToast,
  mode = 'day-closing',
}) => {
  const [selectedDate, setSelectedDate] = useState('2026-12-11');
  const [dayClosed, setDayClosed] = useState(false);

  const heading =
    mode === 'cash'
      ? 'Cash Management'
      : mode === 'reconciliation'
      ? 'Cash Reconciliation'
      : 'Day Closing Report (Z-Report)';

  const sales = getSalesSnapshot(outletId, 'today');
  const openingFloat = outletId === 'indore' ? 5000 : outletId === 'bhopal' ? 4000 : 3500;
  const cashSales = Math.round(sales.offlineSell * 0.31);
  const upiSales = Math.round(sales.offlineSell * 0.54);
  const cardSales = Math.max(0, sales.offlineSell - cashSales - upiSales);
  const pettyCashOut = outletId === 'indore' ? 1450 : 620;
  const expectedDrawerCash = openingFloat + cashSales - pettyCashOut;

  const handleExportZReport = () => {
    const rows = [
      ['Field', 'Amount (INR)'],
      ['Outlet', outletName],
      ['Business Date', selectedDate],
      ['Gross Sales', String(sales.grossSell)],
      ['Net Sales', String(sales.netSell)],
      ['Taxes (GST)', String(sales.tax)],
      ['Discounts', String(sales.discount)],
      ['Cash Sales', String(cashSales)],
      ['UPI / QR Sales', String(upiSales)],
      ['Card Sales', String(cardSales)],
      ['Online Aggregators', String(sales.onlineSell)],
      ['Opening Cash Float', String(openingFloat)],
      ['Petty Cash Paid Out', String(pettyCashOut)],
      ['Expected Closing Drawer Cash', String(expectedDrawerCash)],
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${outletId}-day-end-${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onActionToast(`Downloaded Day End Summary for ${outletName}.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <FileBarChart2 className="h-5 w-5 text-[#681D1C]" />
            {heading} — {outletName}
          </h1>
          <p className="text-xs text-[#5A4B46]">
            Shift cash reconciliation, tender breakdown &amp; daily register closing
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-[#681D1C]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1210]"
          />
          <button
            type="button"
            onClick={handleExportZReport}
            className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setDayClosed(true);
              onActionToast(`Day End closed & Z-Report printed for ${outletName}.`);
            }}
            className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            {dayClosed ? 'Day Closed ✓' : 'Close Day & Print'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="jevan-card p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#1F1210]">
            Sales &amp; Tax Register
          </h2>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#5A4B46]">Gross Sales</span>
              <strong className="tabular-nums">{formatINR(sales.grossSell)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A4B46]">Net Sales</span>
              <strong className="tabular-nums">{formatINR(sales.netSell)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A4B46]">Total GST Collected</span>
              <strong className="tabular-nums">{formatINR(sales.tax)}</strong>
            </div>
            <div className="flex justify-between text-[#15965B]">
              <span>Discounts Given</span>
              <strong className="tabular-nums">-{formatINR(sales.discount)}</strong>
            </div>
            <div className="flex justify-between border-t border-[#681D1C]/12 pt-2">
              <span className="font-semibold text-[#1F1210]">Online Aggregators</span>
              <strong className="text-[#681D1C] tabular-nums">
                {formatINR(sales.onlineSell)}
              </strong>
            </div>
          </div>
        </div>

        <div className="jevan-card p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#1F1210]">
            Cash Drawer &amp; Payment Modes
          </h2>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#5A4B46]">Opening Cash Float</span>
              <strong className="tabular-nums">{formatINR(openingFloat)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A4B46]">Cash Sales</span>
              <strong className="tabular-nums">{formatINR(cashSales)}</strong>
            </div>
            <div className="flex justify-between text-[#DC4545]">
              <span>Petty Cash Expenses</span>
              <strong className="tabular-nums">-{formatINR(pettyCashOut)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A4B46]">UPI / QR Settled</span>
              <strong className="tabular-nums">{formatINR(upiSales)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A4B46]">Card POS Settled</span>
              <strong className="tabular-nums">{formatINR(cardSales)}</strong>
            </div>
            <div className="flex justify-between border-t border-[#681D1C]/12 pt-2 text-sm font-bold text-[#681D1C]">
              <span>Expected Cash in Drawer</span>
              <span className="tabular-nums">{formatINR(expectedDrawerCash)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ReportNotificationPage: React.FC<OutletScopedProps> = ({
  outletId,
  outletName,
  onActionToast,
}) => {
  const [rules, setRules] = useState<ReportNotificationRule[]>(
    INITIAL_REPORT_NOTIFICATIONS
  );

  const outletRules = useMemo(
    () => rules.filter((r) => r.outletId === outletId),
    [rules, outletId]
  );

  const toggleRule = (id: string) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
          <BellRing className="h-5 w-5 text-[#681D1C]" />
          Report Notification — {outletName}
        </h1>
        <p className="text-xs text-[#5A4B46]">
          Automated WhatsApp, Email &amp; POS summary schedules for this outlet
        </p>
      </div>

      <div className="space-y-3">
        {outletRules.map((rule) => (
          <div
            key={rule.id}
            className="jevan-card p-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-sm font-bold text-[#1F1210]">
                  {rule.reportName}
                </h3>
                <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[10.5px] font-semibold text-[#681D1C]">
                  {rule.frequency} • {rule.scheduleTime}
                </span>
              </div>
              <p className="text-xs text-[#5A4B46]">
                Recipients: <strong>{rule.recipients}</strong>
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {rule.channels.map((ch) => (
                  <span
                    key={ch}
                    className="rounded-full border border-[#681D1C]/15 bg-white px-2.5 py-0.5 text-[10.5px] font-semibold text-[#1F1210]"
                  >
                    {ch}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onActionToast(`Sent test "${rule.reportName}" for ${outletName}.`)
                }
                className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                Send Test
              </button>
              <button
                type="button"
                onClick={() => toggleRule(rule.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  rule.enabled
                    ? 'bg-[#E6F6EE] text-[#15965B]'
                    : 'bg-gray-200 text-gray-600'
                }`}
              >
                {rule.enabled ? 'Enabled' : 'Paused'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const DeliveryManagementPage: React.FC<OutletScopedProps> = ({
  outletId,
  outletName,
  onActionToast,
}) => {
  const [riders, setRiders] = useState<DeliveryRider[]>(INITIAL_DELIVERY_RIDERS);
  const [tasks, setTasks] = useState<DeliveryZoneTask[]>(INITIAL_DELIVERY_TASKS);

  const outletRiders = useMemo(
    () => riders.filter((r) => r.outletId === outletId),
    [riders, outletId]
  );

  const outletTasks = useMemo(
    () => tasks.filter((t) => t.outletId === outletId),
    [tasks, outletId]
  );

  const assignRider = (taskId: string, riderName: string) => {
    if (!riderName) return;
    const task = tasks.find((t) => t.id === taskId);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, riderName, status: 'Dispatched' } : t
      )
    );
    setRiders((prev) =>
      prev.map((r) =>
        r.outletId === outletId && r.name === riderName
          ? { ...r, status: 'Out for Delivery', activeOrderNo: task?.orderNo }
          : r
      )
    );
    onActionToast(`Assigned ${riderName} to ${task?.orderNo ?? 'delivery'}.`);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
          <Bike className="h-5 w-5 text-[#681D1C]" />
          Delivery Management — {outletName}
        </h1>
        <p className="text-xs text-[#5A4B46]">
          Outlet delivery riders, live dispatch queue &amp; ETA monitoring
        </p>
      </div>

      {/* Riders Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {outletRiders.map((rider) => (
          <div key={rider.id} className="jevan-card p-4 space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-sm font-bold text-[#1F1210]">
                  {rider.name}
                </h3>
                <p className="text-[11px] text-[#5A4B46]">
                  {rider.vehicleNo} • {rider.phone}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                  rider.status === 'Available'
                    ? 'bg-[#E6F6EE] text-[#15965B]'
                    : 'bg-[#FEF3C7] text-[#B45309]'
                }`}
              >
                {rider.status}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[#681D1C]/10 pt-2 text-xs text-[#5A4B46]">
              <span>Delivered Today: <strong>{rider.completedToday}</strong></span>
              <span>Avg Time: <strong>{rider.avgMinutes} min</strong></span>
            </div>
          </div>
        ))}
      </div>

      {/* Dispatch Queue */}
      <div className="jevan-card overflow-hidden">
        <div className="border-b border-[#681D1C]/12 px-4 py-3">
          <h2 className="font-display text-sm font-bold text-[#1F1210]">
            Active Delivery Orders
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer &amp; Locality</th>
                <th className="px-4 py-3">Distance / ETA</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Rider / Dispatch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {outletTasks.map((task) => (
                <tr key={task.id} className="hover:bg-[#FBF7F1]/80">
                  <td className="px-4 py-3 font-bold text-[#681D1C]">{task.orderNo}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#1F1210]">{task.customerName}</p>
                    <p className="text-[11px] text-[#7F6F69]">{task.locality}</p>
                  </td>
                  <td className="px-4 py-3 text-[#5A4B46]">
                    {task.distanceKm} km • {task.etaMinutes} min
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums">
                    {formatINR(task.amount)}
                  </td>
                  <td className="px-4 py-3">
                    {task.riderName ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6EE] px-2.5 py-1 text-[11px] font-semibold text-[#15965B]">
                        {task.riderName} ({task.status})
                      </span>
                    ) : (
                      <select
                        defaultValue=""
                        onChange={(e) => assignRider(task.id, e.target.value)}
                        className="rounded-lg border border-[#681D1C]/25 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#681D1C]"
                      >
                        <option value="" disabled>
                          Assign Rider...
                        </option>
                        {outletRiders.map((r) => (
                          <option key={r.id} value={r.name}>
                            {r.name} ({r.status})
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
