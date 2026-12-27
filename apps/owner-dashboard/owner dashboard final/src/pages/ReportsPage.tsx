import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  Download,
  FileBarChart2,
  Pencil,
  Search,
  Star,
  Store,
  Utensils,
  X,
} from 'lucide-react';
import { OUTLETS, OutletId, getSalesSnapshot } from '../data/dashboardData';
import {
  AuthRole,
  OutletNavRoute,
  SpecificOutletId,
} from '../data/outletOperationsData';
import { SalesOverviewDashboard } from '../components/sales-overview/SalesOverviewDashboard';
import { ItemWiseSalesDashboard } from '../components/item-wise-sales/ItemWiseSalesDashboard';
import { formatINR } from '../utils/format';

interface ReportsPageProps {
  selectedOutlet: OutletId;
  onActionToast: (msg: string) => void;
  mode?: 'directory' | 'sales-overview' | 'item-wise';
  onNavigateOutlet?: (route: OutletNavRoute) => void;
  authRole?: AuthRole;
  assignedOutletId?: SpecificOutletId;
}

interface ReportDefinition {
  id: string;
  title: string;
  description: string;
  tag: string;
  buildRows: (outletId: OutletId) => { col1: string; col2: string; col3: string }[];
  headers: [string, string, string];
}

const RESTAURANT_REPORTS: ReportDefinition[] = [
  {
    id: 'item-wise-sales',
    title: 'Item Wise Sales Report',
    description: 'Dish-by-dish quantity sold, gross value & top-selling menu items',
    tag: 'Sales',
    headers: ['Item Name', 'Qty Sold', 'Revenue'],
    buildRows: (outletId) => {
      const scale = outletId === 'all' ? 1 : 0.35;
      return [
        { col1: 'Jevan Special Malwa Thali', col2: String(Math.round(142 * scale)), col3: formatINR(45440 * scale) },
        { col1: 'Paneer Lababdar', col2: String(Math.round(98 * scale)), col3: formatINR(29400 * scale) },
        { col1: 'Butter Naan', col2: String(Math.round(310 * scale)), col3: formatINR(18600 * scale) },
        { col1: 'Dal Tadka Fry', col2: String(Math.round(124 * scale)), col3: formatINR(22320 * scale) },
      ];
    },
  },
  {
    id: 'category-summary',
    title: 'Category Summary Report',
    description: 'Category-wise contribution across Thalis, Curries, Breads & Beverages',
    tag: 'Menu',
    headers: ['Category', 'Orders', 'Net Sales'],
    buildRows: (outletId) => {
      const sales = getSalesSnapshot(outletId, 'today');
      return [
        { col1: 'Special Thalis & Combos', col2: '38%', col3: formatINR(sales.netSell * 0.38) },
        { col1: 'Main Course Curries', col2: '31%', col3: formatINR(sales.netSell * 0.31) },
        { col1: 'Tandoor & Breads', col2: '18%', col3: formatINR(sales.netSell * 0.18) },
        { col1: 'Beverages & Desserts', col2: '13%', col3: formatINR(sales.netSell * 0.13) },
      ];
    },
  },
  {
    id: 'tax-gst-summary',
    title: 'Tax & GST Summary Report',
    description: 'CGST, SGST slab totals and taxable value summary for GST filing',
    tag: 'Taxation',
    headers: ['Tax Slab', 'Taxable Value', 'Total Tax'],
    buildRows: (outletId) => {
      const sales = getSalesSnapshot(outletId, 'today');
      return [
        { col1: 'CGST @ 2.5%', col2: formatINR(sales.netSell), col3: formatINR(sales.tax * 0.45) },
        { col1: 'SGST @ 2.5%', col2: formatINR(sales.netSell), col3: formatINR(sales.tax * 0.45) },
        { col1: 'Beverage GST @ 18%', col2: formatINR(sales.netSell * 0.06), col3: formatINR(sales.tax * 0.1) },
      ];
    },
  },
  {
    id: 'channel-order-type',
    title: 'Order Type & Channel Report',
    description: 'Split between Dine In, Pick Up, Zomato, Swiggy & Direct Online',
    tag: 'Channels',
    headers: ['Channel', 'Share', 'Sales'],
    buildRows: (outletId) => {
      const sales = getSalesSnapshot(outletId, 'today');
      return [
        { col1: 'Dine In (POS)', col2: '45%', col3: formatINR(sales.offlineSell * 0.78) },
        { col1: 'Pick Up / Takeaway', col2: '13%', col3: formatINR(sales.offlineSell * 0.22) },
        { col1: 'Swiggy', col2: '23%', col3: formatINR(sales.onlineBreakdown.swiggy) },
        { col1: 'Zomato', col2: '15%', col3: formatINR(sales.onlineBreakdown.zomato) },
      ];
    },
  },
  {
    id: 'discount-waived-audit',
    title: 'Discount & Waived-Off Audit',
    description: 'Staff-applied discounts, promo coupons & bill round-off tracking',
    tag: 'Audit',
    headers: ['Discount Type', 'Bills', 'Amount'],
    buildRows: (outletId) => {
      const sales = getSalesSnapshot(outletId, 'today');
      return [
        { col1: 'Coupon / Promo Offers', col2: '19', col3: formatINR(sales.discount * 0.58) },
        { col1: 'Manager Loyalty Discount', col2: '11', col3: formatINR(sales.discount * 0.42) },
        { col1: 'Waived Off', col2: '3', col3: formatINR(sales.grossBreakdown.waivedOff) },
      ];
    },
  },
  {
    id: 'payment-settlement',
    title: 'Payment Mode Settlement',
    description: 'Cash drawer, UPI QR, Card POS & online aggregator settlement summary',
    tag: 'Settlement',
    headers: ['Payment Mode', 'Status', 'Settled Amount'],
    buildRows: (outletId) => {
      const sales = getSalesSnapshot(outletId, 'today');
      return [
        { col1: 'UPI & QR Payments', col2: 'Reconciled', col3: formatINR(sales.offlineSell * 0.54) },
        { col1: 'Cash Register', col2: 'Tallied', col3: formatINR(sales.offlineSell * 0.31) },
        { col1: 'Credit / Debit Card', col2: 'Settled', col3: formatINR(sales.offlineSell * 0.15) },
        { col1: 'Aggregator Online Paid', col2: 'Scheduled', col3: formatINR(sales.onlineSell) },
      ];
    },
  },
  {
    id: 'daily-z-report',
    title: 'Daily Sales Summary (Z-Report)',
    description: 'End-of-day consolidated register close across selected outlets',
    tag: 'EOD',
    headers: ['Line Item', 'Reference', 'Amount'],
    buildRows: (outletId) => {
      const sales = getSalesSnapshot(outletId, 'today');
      return [
        { col1: 'Core Item Sales', col2: 'Before Tax', col3: formatINR(sales.grossBreakdown.coreAmount) },
        { col1: 'Less: Discounts', col2: 'All Channels', col3: `-${formatINR(sales.discount)}` },
        { col1: 'Net Sales', col2: 'Post Discount', col3: formatINR(sales.netSell) },
        { col1: 'Gross Sales', col2: 'Incl. Tax & Charges', col3: formatINR(sales.grossSell) },
      ];
    },
  },
  {
    id: 'stock-wastage-report',
    title: 'Stock Consumption & Wastage',
    description: 'Recipe auto-deductions, kitchen wastage & closing variance summary',
    tag: 'Inventory',
    headers: ['Raw Material', 'Consumed', 'Wastage'],
    buildRows: () => [
      { col1: 'Fresh Malai Paneer [kg]', col2: '26.200 kg', col3: '0.300 kg' },
      { col1: 'Aged Basmati Rice [kg]', col2: '41.500 kg', col3: '0.500 kg' },
      { col1: 'MP Sharbati Atta [kg]', col2: '37.500 kg', col3: '0.500 kg' },
      { col1: 'Adrak (Ginger) [kg]', col2: '4.800 kg', col3: '0.250 kg' },
    ],
  },
];

export const ReportsPage: React.FC<ReportsPageProps> = ({
  selectedOutlet,
  onActionToast,
  mode = 'directory',
  onNavigateOutlet,
  authRole = 'owner',
  assignedOutletId = 'indore',
}) => {
  if (
    mode === 'sales-overview' &&
    selectedOutlet !== 'all' &&
    selectedOutlet !== 'jevan-store'
  ) {
    return (
      <SalesOverviewDashboard
        outletId={selectedOutlet as SpecificOutletId}
        onActionToast={onActionToast}
        onNavigateOutlet={onNavigateOutlet}
      />
    );
  }

  if (mode === 'item-wise') {
    return (
      <ItemWiseSalesDashboard
        selectedOutlet={selectedOutlet}
        authRole={authRole}
        assignedOutletId={assignedOutletId}
        onActionToast={onActionToast}
      />
    );
  }

  return (
    <ReportsDirectoryView
      selectedOutlet={selectedOutlet}
      onActionToast={onActionToast}
    />
  );
};

const ReportsDirectoryView: React.FC<
  Pick<ReportsPageProps, 'selectedOutlet' | 'onActionToast'>
> = ({ selectedOutlet, onActionToast }) => {
  const [outletFilter, setOutletFilter] = useState<OutletId>(selectedOutlet);
  React.useEffect(() => {
    setOutletFilter(selectedOutlet);
  }, [selectedOutlet]);
  const [activeNav, setActiveNav] = useState<'favourite' | 'all'>('favourite');
  const [searchQuery, setSearchQuery] = useState('');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [editFavoritesMode, setEditFavoritesMode] = useState(false);
  const [previewReport, setPreviewReport] = useState<ReportDefinition | null>(null);

  const favSectionRef = useRef<HTMLElement>(null);
  const allSectionRef = useRef<HTMLElement>(null);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return RESTAURANT_REPORTS;
    return RESTAURANT_REPORTS.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.tag.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const favoriteReports = useMemo(
    () => filteredReports.filter((r) => favoriteIds.includes(r.id)),
    [filteredReports, favoriteIds]
  );

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleJump = (section: 'favourite' | 'all') => {
    setActiveNav(section);
    const el = section === 'favourite' ? favSectionRef.current : allSectionRef.current;
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleExportReport = (report: ReportDefinition) => {
    const rows = report.buildRows(outletFilter);
    const csv = [
      report.headers,
      ...rows.map((r) => [r.col1, r.col2, r.col3]),
    ]
      .map((row) => row.map((c) => `"${c}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.id}-${outletFilter}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onActionToast(`Downloaded ${report.title} (${report.id}-${outletFilter}.csv)`);
  };

  const outletLabel =
    outletFilter === 'all'
      ? 'All Outlets'
      : OUTLETS.find((o) => o.id === outletFilter)?.name ?? 'All Outlets';

  return (
    <div className="space-y-4">
      {/* Page Title + Individual Outlet Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-lg font-bold text-[#1F1210]">Reports</h1>

        {selectedOutlet === 'all' && (
          <div className="relative min-w-[180px]">
            <Store className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#681D1C]" />
            <select
              aria-label="Filter reports by outlet"
              value={outletFilter}
              onChange={(e) => setOutletFilter(e.target.value as OutletId)}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT CATEGORY RAIL */}
        <aside className="lg:col-span-3">
          <div className="jevan-card overflow-hidden divide-y divide-[#681D1C]/10">
            <button
              type="button"
              onClick={() => handleJump('favourite')}
              className={`flex w-full items-center gap-2.5 px-4 py-3 text-left text-xs sm:text-[13px] transition-colors cursor-pointer ${
                activeNav === 'favourite'
                  ? 'border-l-[3px] border-l-[#681D1C] bg-[#F7EAE0]/55 font-bold text-[#1F1210]'
                  : 'border-l-[3px] border-l-transparent font-medium text-[#5A4B46] hover:bg-[#F8F3EB]/70'
              }`}
            >
              <Star
                className={`h-4 w-4 ${
                  activeNav === 'favourite' ? 'text-[#681D1C]' : 'text-[#5A4B46]'
                }`}
              />
              <span>Favourite</span>
              {favoriteIds.length > 0 && (
                <span className="ml-auto rounded-full bg-[#681D1C] px-2 py-0.5 text-[10px] font-bold text-white">
                  {favoriteIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleJump('all')}
              className={`flex w-full items-center gap-2.5 px-4 py-3 text-left text-xs sm:text-[13px] transition-colors cursor-pointer ${
                activeNav === 'all'
                  ? 'border-l-[3px] border-l-[#681D1C] bg-[#F7EAE0]/55 font-bold text-[#1F1210]'
                  : 'border-l-[3px] border-l-transparent font-medium text-[#5A4B46] hover:bg-[#F8F3EB]/70'
              }`}
            >
              <Utensils
                className={`h-4 w-4 ${
                  activeNav === 'all' ? 'text-[#681D1C]' : 'text-[#5A4B46]'
                }`}
              />
              <span>All Restaurant Report</span>
            </button>
          </div>
        </aside>

        {/* RIGHT CONTENT COLUMN */}
        <div className="lg:col-span-9 space-y-4">
          {/* Top Search & Edit Bar */}
          <div className="jevan-card flex items-center justify-between gap-3 px-3.5 py-2.5">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F6F69]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for reports here..."
                className="jevan-glass-subtle h-9 w-full rounded-xl pl-9 pr-3 text-xs sm:text-[13px] text-[#1F1210] placeholder:text-[#7F6F69] focus:border-[#681D1C] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setEditFavoritesMode((prev) => !prev)}
              title={
                editFavoritesMode
                  ? 'Done organizing favourites'
                  : 'Mark or edit favourite reports'
              }
              aria-pressed={editFavoritesMode}
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl cursor-pointer ${
                editFavoritesMode ? 'jevan-btn-primary' : 'jevan-btn-glass text-[#681D1C]'
              }`}
            >
              <Pencil className="h-4 w-4" />
            </button>
          </div>

          {/* SECTION 1: FAVOURITE */}
          <section ref={favSectionRef} className="jevan-card p-5">
            <div>
              <h2 className="font-display text-sm sm:text-[15px] font-bold text-[#1F1210]">
                Favourite
              </h2>
              <p className="mt-0.5 text-xs text-[#5A4B46]">
                All reports which are marked as favorites to refer frequently
              </p>
            </div>

            {favoriteReports.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                {/* Warm Folder + Star Illustration */}
                <svg
                  viewBox="0 0 120 92"
                  className="h-24 w-28"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M16 26C16 21.5817 19.5817 18 24 18H45L53 26H96C100.418 26 104 29.5817 104 34V70C104 74.4183 100.418 78 96 78H24C19.5817 78 16 74.4183 16 70V26Z"
                    fill="#E8D2C3"
                  />
                  <rect
                    x="30"
                    y="10"
                    width="48"
                    height="36"
                    rx="4"
                    transform="rotate(-8 30 10)"
                    fill="#FFFDF9"
                    stroke="#D6BFB0"
                  />
                  <rect
                    x="44"
                    y="12"
                    width="44"
                    height="34"
                    rx="4"
                    transform="rotate(6 44 12)"
                    fill="#F7EAE0"
                    stroke="#D6BFB0"
                  />
                  <path
                    d="M22 36C22 32.6863 24.6863 30 28 30H98C101.314 30 104 32.6863 104 36V70C104 74.4183 100.418 78 96 78H24C22.8954 78 22 77.1046 22 76V36Z"
                    fill="#D94B38"
                    fillOpacity="0.82"
                  />
                  <path
                    d="M63 44L66.09 50.26L73 51.27L68 56.14L69.18 63.02L63 59.77L56.82 63.02L58 56.14L53 51.27L59.91 50.26L63 44Z"
                    fill="#FFFDF9"
                  />
                </svg>

                <h3 className="mt-2 font-display text-sm font-bold text-[#1F1210]">
                  There Are No Favorite Report
                </h3>
                <p className="mt-1 text-xs text-[#5A4B46]">
                  Add Reports to Favorite by selecting the star mark
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {favoriteReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="jevan-glass-warm flex items-start justify-between gap-3 rounded-xl p-4"
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewReport(rep)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <FileBarChart2 className="h-4 w-4 shrink-0 text-[#681D1C]" />
                        <span className="truncate font-display text-[13.5px] font-bold text-[#1F1210] hover:text-[#681D1C]">
                          {rep.title}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#5A4B46]">
                        {rep.description}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(rep.id)}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/80 text-[#D94B38] hover:bg-white cursor-pointer"
                      aria-label={`Remove ${rep.title} from favourites`}
                      title="Remove from Favourite"
                    >
                      <Star className="h-4 w-4 fill-current" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* SECTION 2: ALL RESTAURANT REPORT */}
          <section ref={allSectionRef} className="jevan-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#681D1C]/10">
              <div>
                <h2 className="font-display text-sm sm:text-[15px] font-bold text-[#1F1210]">
                  All Restaurant Report
                </h2>
                <p className="mt-0.5 text-xs text-[#5A4B46]">
                  Get insights to all your restaurant &amp; sales related activities
                </p>
              </div>
              <span className="rounded-full bg-[#F7EAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#681D1C]">
                {filteredReports.length} Reports • {outletLabel}
              </span>
            </div>

            {filteredReports.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#5A4B46]">
                No reports match &ldquo;{searchQuery}&rdquo;.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredReports.map((rep) => {
                  const isFav = favoriteIds.includes(rep.id);
                  return (
                    <div
                      key={rep.id}
                      className={`jevan-glass-subtle flex flex-col justify-between gap-3 rounded-xl p-4 transition-all ${
                        editFavoritesMode
                          ? 'ring-1 ring-[#681D1C]/35'
                          : 'hover:border-[#681D1C]/28 hover:bg-white/90'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setPreviewReport(rep)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#681D1C]">
                              {rep.tag}
                            </span>
                          </div>
                          <h3 className="mt-2 font-display text-[13.5px] font-bold text-[#1F1210] hover:text-[#681D1C]">
                            {rep.title}
                          </h3>
                          <p className="mt-1 text-xs text-[#5A4B46] leading-relaxed">
                            {rep.description}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleFavorite(rep.id)}
                          aria-label={
                            isFav
                              ? `Remove ${rep.title} from favourites`
                              : `Add ${rep.title} to favourites`
                          }
                          title={isFav ? 'Remove from Favourite' : 'Add to Favourite'}
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                            isFav
                              ? 'border-[#D94B38]/30 bg-[#F7EAE0] text-[#D94B38]'
                              : 'border-[#681D1C]/15 bg-white/80 text-[#7F6F69] hover:text-[#681D1C]'
                          }`}
                        >
                          <Star
                            className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`}
                          />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#681D1C]/10">
                        <button
                          type="button"
                          onClick={() => setPreviewReport(rep)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#681D1C] hover:underline cursor-pointer"
                        >
                          <span>View Report</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportReport(rep)}
                          className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                        >
                          <Download className="h-3 w-3 text-[#681D1C]" />
                          <span>CSV</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Report Preview Modal */}
      {previewReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setPreviewReport(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="jevan-glass-popover w-full max-w-xl rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/65 px-5 py-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  {previewReport.title}
                </h3>
                <p className="text-xs text-[#5A4B46]">
                  {outletLabel} • {previewReport.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewReport(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5">
              <div className="overflow-hidden rounded-xl border border-[#681D1C]/14">
                <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
                  <thead>
                    <tr className="bg-[#F7EAE0]/80 border-b border-[#681D1C]/12 font-bold text-[#1F1210]">
                      <th className="px-4 py-2.5">{previewReport.headers[0]}</th>
                      <th className="px-4 py-2.5">{previewReport.headers[1]}</th>
                      <th className="px-4 py-2.5 text-right">
                        {previewReport.headers[2]}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#681D1C]/10 bg-white/75">
                    {previewReport.buildRows(outletFilter).map((row) => (
                      <tr key={row.col1}>
                        <td className="px-4 py-2.5 font-medium text-[#1F1210]">
                          {row.col1}
                        </td>
                        <td className="px-4 py-2.5 text-[#5A4B46]">{row.col2}</td>
                        <td className="px-4 py-2.5 text-right font-bold tabular-nums text-[#681D1C]">
                          {row.col3}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleExportReport(previewReport)}
                  className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#681D1C]" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewReport(null)}
                  className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
