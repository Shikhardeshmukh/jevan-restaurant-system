import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Clock,
  Pencil,
  Percent,
  Plus,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  DiscountApplicabilityScope,
  DiscountRuleRecord,
  INITIAL_DISCOUNT_RULES,
  INITIAL_TAX_RULES,
  SpecificOutletId,
  TaxApplicabilityScope,
  TaxRuleRecord,
} from '../../data/outletOperationsData';

// ============================================================================
// 1. TAXATION & GST SETUP PAGE (Matches uploaded Tax screenshots)
// ============================================================================

type TaxFilterOption =
  | 'All'
  | 'Active'
  | 'Inactive'
  | 'GST Slabs'
  | 'Specific Applicability'
  | 'Food Only'
  | 'Alcohol Only'
  | 'Dine In Only'
  | 'Delivery Only';

const TAX_FILTER_OPTIONS: TaxFilterOption[] = [
  'All',
  'Active',
  'Inactive',
  'GST Slabs',
  'Specific Applicability',
  'Food Only',
  'Alcohol Only',
  'Dine In Only',
  'Delivery Only',
];

const TAX_APPLICABILITY_OPTIONS: {
  value: TaxApplicabilityScope;
  label: string;
}[] = [
  { value: 'All', label: 'All Items & Orders (Standard GST)' },
  { value: 'Food Only', label: 'Food Only' },
  {
    value: 'Alcohol (Cocktails & Spirits)',
    label: 'Alcohol (Cocktails & Spirits)',
  },
  { value: 'Dine In', label: 'Dine In' },
  { value: 'Delivery', label: 'Delivery' },
  { value: 'Takeaway', label: 'Takeaway' },
];

function getTaxApplicabilityBadgeClass(scope: TaxApplicabilityScope): string {
  if (scope === 'All') {
    return 'bg-[#E6F6EE] text-[#15803D] border-[#BBF7D0]';
  }
  return 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';
}

interface TaxationGstSetupPageProps {
  outletId: SpecificOutletId;
  outletGstin: string;
  onActionToast: (msg: string) => void;
  onBack?: () => void;
}

export const TaxationGstSetupPage: React.FC<TaxationGstSetupPageProps> = ({
  outletId,
  outletGstin,
  onActionToast,
  onBack,
}) => {
  const [rules, setRules] = useState<TaxRuleRecord[]>(INITIAL_TAX_RULES);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<TaxFilterOption>('All');
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);

  // Add / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formRate, setFormRate] = useState('2.5');
  const [formRateUnit, setFormRateUnit] = useState<'%' | '₹'>('%');
  const [formApplicability, setFormApplicability] =
    useState<TaxApplicabilityScope>('All');
  const [formGstin, setFormGstin] = useState(outletGstin);
  const [formDesc, setFormDesc] = useState('');
  const [formActive, setFormActive] = useState(true);

  const visibleRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rules.filter((r) => {
      if (r.outletId !== outletId) return false;
      if (q) {
        const hit =
          r.name.toLowerCase().includes(q) ||
          r.taxCode.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.applicability.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (activeFilter === 'Active') return r.active;
      if (activeFilter === 'Inactive') return !r.active;
      if (activeFilter === 'GST Slabs') {
        return (
          r.taxCode.toUpperCase().includes('GST') ||
          r.name.toUpperCase().includes('GST')
        );
      }
      if (activeFilter === 'Specific Applicability') return r.applicability !== 'All';
      if (activeFilter === 'Food Only') return r.applicability === 'Food Only';
      if (activeFilter === 'Alcohol Only') {
        return r.applicability === 'Alcohol (Cocktails & Spirits)';
      }
      if (activeFilter === 'Dine In Only') return r.applicability === 'Dine In';
      if (activeFilter === 'Delivery Only') return r.applicability === 'Delivery';
      return true;
    });
  }, [rules, outletId, search, activeFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setFormName('');
    setFormCode('');
    setFormRate('2.5');
    setFormRateUnit('%');
    setFormApplicability('All');
    setFormGstin(outletGstin);
    setFormDesc('');
    setFormActive(true);
    setModalOpen(true);
  };

  const openEditModal = (rec: TaxRuleRecord) => {
    setEditingId(rec.id);
    setFormName(rec.name);
    setFormCode(rec.taxCode);
    setFormRate(String(rec.rateValue));
    setFormRateUnit(rec.rateUnit);
    setFormApplicability(rec.applicability);
    setFormGstin(rec.gstinNumber || outletGstin);
    setFormDesc(rec.description);
    setFormActive(rec.active);
    setModalOpen(true);
  };

  const handleSaveTax = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    const rateNum = Math.max(0, Number(formRate) || 0);
    if (!cleanName) return;

    const cleanCode =
      formCode.trim().toUpperCase() ||
      `${cleanName.slice(0, 4).toUpperCase()}-${rateNum}`;

    if (editingId) {
      setRules((prev) =>
        prev.map((r) =>
          r.id === editingId
            ? {
                ...r,
                name: cleanName,
                taxCode: cleanCode,
                rateValue: rateNum,
                rateUnit: formRateUnit,
                applicability: formApplicability,
                gstinNumber: formGstin.trim(),
                description: formDesc.trim(),
                active: formActive,
              }
            : r
        )
      );
      onActionToast(`Updated tax rule "${cleanName}".`);
    } else {
      const nextRule: TaxRuleRecord = {
        id: `${outletId}-tax-${Date.now()}`,
        outletId,
        name: cleanName,
        description:
          formDesc.trim() ||
          `Configured tax rule for ${formApplicability} supplies`,
        taxCode: cleanCode,
        rateValue: rateNum,
        rateUnit: formRateUnit,
        applicability: formApplicability,
        gstinNumber: formGstin.trim(),
        active: formActive,
      };
      setRules((prev) => [...prev, nextRule]);
      onActionToast(`Added new tax rule "${cleanName}".`);
    }
    setModalOpen(false);
  };

  const handleDeleteRule = (rec: TaxRuleRecord) => {
    setRules((prev) => prev.filter((r) => r.id !== rec.id));
    onActionToast(`Deleted tax rule "${rec.name}".`);
  };

  const handleToggleStatus = (rec: TaxRuleRecord) => {
    setRules((prev) =>
      prev.map((r) => (r.id === rec.id ? { ...r, active: !r.active } : r))
    );
    onActionToast(
      `${rec.name} marked ${!rec.active ? 'Active' : 'Inactive'}.`
    );
  };

  return (
    <div className="space-y-4">
      <div className="jevan-card p-4 sm:p-5 space-y-4">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EFE7DE]">
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210]">
            Taxation &amp; GST Setup
          </h1>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openAddModal}
              className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Tax
            </button>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-3.5 py-2 text-xs font-semibold text-[#1F1210] hover:bg-[#F6F0E8] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
          </div>
        </div>

        {/* Search + Filter Dropdown */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8D7D77]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tax rule..."
              className="w-full rounded-xl border border-[#E6D8CA] bg-white pl-9 pr-3 py-2 text-xs text-[#1F1210] placeholder:text-[#8D7D77] focus:border-[#681D1C] focus:outline-none"
            />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setFilterMenuOpen((o) => !o)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2 text-xs font-semibold text-[#1F1210] hover:bg-[#F6F0E8] cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#5A4B46]" />
              <span>{activeFilter === 'All' ? 'Filter' : activeFilter}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
            </button>

            {filterMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setFilterMenuOpen(false)}
                />
                <div className="absolute right-0 z-40 mt-2 w-56 rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] py-2 shadow-xl">
                  <p className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8D7D77]">
                    FILTER BY STATUS &amp; TYPE
                  </p>
                  {TAX_FILTER_OPTIONS.map((opt) => {
                    const selected = activeFilter === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setActiveFilter(opt);
                          setFilterMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-4 py-2 text-left text-xs transition cursor-pointer ${
                          selected
                            ? 'bg-[#681D1C]/8 font-bold text-[#681D1C]'
                            : 'text-[#1F1210] hover:bg-[#F6F0E8]'
                        }`}
                      >
                        <span>{opt}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-[#681D1C]" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Tax Rules Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-y border-[#E6D8CA] bg-[#F8F3EB] text-[10px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">TAX RULE NAME</th>
                <th className="px-4 py-3">TAX CODE</th>
                <th className="px-4 py-3">TAX RATE</th>
                <th className="px-4 py-3">SPECIFIC APPLICABILITY</th>
                <th className="px-4 py-3">TAX / GSTIN NUMBER</th>
                <th className="px-4 py-3">STATUS</th>
                <th className="px-4 py-3 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE7DE]">
              {visibleRules.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#5A4B46]">
                    No tax rules match the current search or filter.
                  </td>
                </tr>
              ) : (
                visibleRules.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#FFFDF9]">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#1F1210]">{rec.name}</p>
                      <p className="text-[11px] text-[#786A65] mt-0.5">
                        {rec.description}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-[#1F1210] whitespace-nowrap">
                      {rec.taxCode}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-flex rounded-lg border border-[#681D1C]/15 bg-[#681D1C]/8 px-2.5 py-1 font-mono text-xs font-bold text-[#681D1C]">
                        {rec.rateUnit === '%'
                          ? `${rec.rateValue}%`
                          : `₹${rec.rateValue}`}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getTaxApplicabilityBadgeClass(
                          rec.applicability
                        )}`}
                      >
                        {rec.applicability}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-[#5A4B46] whitespace-nowrap">
                      {rec.gstinNumber ? `GSTIN: ${rec.gstinNumber}` : '—'}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(rec)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
                          rec.active
                            ? 'bg-[#E6F6EE] text-[#15803D]'
                            : 'bg-[#F3EAE0] text-[#5A4B46]'
                        }`}
                        title="Click to toggle rule status"
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            rec.active ? 'bg-[#15803D]' : 'bg-[#786A65]'
                          }`}
                        />
                        {rec.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(rec)}
                          className="rounded-lg border border-[#E6D8CA] bg-white p-1.5 text-[#5A4B46] hover:text-[#681D1C] hover:bg-[#F6F0E8] cursor-pointer"
                          title="Edit tax rule"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(rec)}
                          className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-1.5 text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                          title="Delete tax rule"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Tax Rule Modal (Matches uploaded Image 4) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveTax}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#EFE7DE] bg-[#F8F3EB] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Percent className="h-4 w-4 text-[#681D1C]" />
                <h2 className="font-display text-base font-bold text-[#1F1210]">
                  {editingId ? 'Edit Tax Rule' : 'Add New Tax Rule'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[#786A65] hover:bg-[#E6D8CA]/50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#1F1210] mb-1.5">
                  Tax Rule Name <span className="text-[#681D1C]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. CGST, SGST, Alcohol VAT, Service Charge"
                  className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 text-xs text-[#1F1210] placeholder:text-[#8D7D77] focus:border-[#681D1C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1F1210] mb-1.5">
                    Tax Code
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="E.G. CGST-2.5, VAT-10"
                    className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 font-mono text-xs text-[#1F1210] placeholder:text-[#8D7D77] focus:border-[#681D1C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1F1210] mb-1.5">
                    Tax Rate (%) <span className="text-[#681D1C]">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      required
                      value={formRate}
                      onChange={(e) => setFormRate(e.target.value)}
                      className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 font-mono text-xs font-semibold text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                    />
                    <select
                      value={formRateUnit}
                      onChange={(e) =>
                        setFormRateUnit(e.target.value as '%' | '₹')
                      }
                      className="rounded-xl border border-[#E6D8CA] bg-white px-3 py-2 text-xs font-semibold text-[#1F1210]"
                    >
                      <option value="%">%</option>
                      <option value="₹">₹</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1F1210] mb-1.5">
                  Set Tax for Specific (Applicability){' '}
                  <span className="text-[#681D1C]">*</span>
                </label>
                <select
                  value={formApplicability}
                  onChange={(e) =>
                    setFormApplicability(e.target.value as TaxApplicabilityScope)
                  }
                  className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 text-xs font-medium text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                >
                  {TAX_APPLICABILITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#1F1210] mb-1.5">
                  Tax Number / GSTIN (Print on Invoices)
                </label>
                <input
                  type="text"
                  value={formGstin}
                  onChange={(e) => setFormGstin(e.target.value)}
                  placeholder="23AABCT8192K1Z9"
                  className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 font-mono text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-[#1F1210] mb-1.5">
                  Description / Legal Citation
                </label>
                <input
                  type="text"
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="e.g. Central GST applicable under restaurant category"
                  className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 text-xs text-[#1F1210] placeholder:text-[#8D7D77] focus:border-[#681D1C] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#EFE7DE]">
                <span className="font-bold text-[#1F1210]">Tax Rule Active</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={formActive}
                  onClick={() => setFormActive((a) => !a)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition cursor-pointer ${
                    formActive ? 'bg-[#681D1C]' : 'bg-[#D6C8BC]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      formActive ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#EFE7DE] px-5 py-3.5 bg-[#FFFDF9]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[#E6D8CA] bg-white px-4 py-2 text-xs font-semibold text-[#1F1210] hover:bg-[#F6F0E8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Save Tax
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. DISCOUNT & COUPON RULES PAGE (Matches uploaded Discount screenshots)
// ============================================================================

type DiscountFilterOption =
  | 'All Discounts'
  | 'Active Only'
  | 'Inactive Only'
  | 'Percentage (%)'
  | 'Flat (₹)'
  | 'Dine In Only'
  | 'Delivery Only'
  | 'Takeaway Only';

const DISCOUNT_FILTER_OPTIONS: DiscountFilterOption[] = [
  'All Discounts',
  'Active Only',
  'Inactive Only',
  'Percentage (%)',
  'Flat (₹)',
  'Dine In Only',
  'Delivery Only',
  'Takeaway Only',
];

const DISCOUNT_APPLICABILITY_OPTIONS: {
  value: DiscountApplicabilityScope;
  label: string;
}[] = [
  { value: 'All', label: 'All Orders & Channels' },
  { value: 'Dine In', label: 'Dine In' },
  { value: 'Delivery', label: 'Delivery' },
  { value: 'Takeaway', label: 'Takeaway' },
  { value: 'Food Only', label: 'Food Only' },
];

interface DiscountCouponRulesPageProps {
  outletId: SpecificOutletId;
  onActionToast: (msg: string) => void;
  onBack?: () => void;
}

export const DiscountCouponRulesPage: React.FC<DiscountCouponRulesPageProps> = ({
  outletId,
  onActionToast,
  onBack,
}) => {
  const [rules, setRules] = useState<DiscountRuleRecord[]>(INITIAL_DISCOUNT_RULES);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] =
    useState<DiscountFilterOption>('All Discounts');
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);

  // Add / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formValue, setFormValue] = useState('10');
  const [formUnit, setFormUnit] = useState<'% OFF' | '₹ FLAT'>('% OFF');
  const [formApplicability, setFormApplicability] =
    useState<DiscountApplicabilityScope>('All');
  const [formMinBill, setFormMinBill] = useState('300');
  const [formMaxCap, setFormMaxCap] = useState('200');
  const [formSchedule, setFormSchedule] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formActive, setFormActive] = useState(true);

  const visibleRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rules.filter((r) => {
      if (r.outletId !== outletId) return false;
      if (q) {
        const hit =
          r.offerName.toLowerCase().includes(q) ||
          r.couponCode.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.applicability.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (activeFilter === 'Active Only') return r.active;
      if (activeFilter === 'Inactive Only') return !r.active;
      if (activeFilter === 'Percentage (%)') return r.discountUnit === '% OFF';
      if (activeFilter === 'Flat (₹)') return r.discountUnit === '₹ FLAT';
      if (activeFilter === 'Dine In Only') return r.applicability === 'Dine In';
      if (activeFilter === 'Delivery Only') return r.applicability === 'Delivery';
      if (activeFilter === 'Takeaway Only') return r.applicability === 'Takeaway';
      return true;
    });
  }, [rules, outletId, search, activeFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setFormName('');
    setFormCode('');
    setFormValue('10');
    setFormUnit('% OFF');
    setFormApplicability('All');
    setFormMinBill('300');
    setFormMaxCap('200');
    setFormSchedule('');
    setFormDesc('');
    setFormActive(true);
    setModalOpen(true);
  };

  const openEditModal = (rec: DiscountRuleRecord) => {
    setEditingId(rec.id);
    setFormName(rec.offerName);
    setFormCode(rec.couponCode);
    setFormValue(String(rec.discountValue));
    setFormUnit(rec.discountUnit);
    setFormApplicability(rec.applicability);
    setFormMinBill(String(rec.minBill));
    setFormMaxCap(rec.maxCap !== null ? String(rec.maxCap) : '');
    setFormSchedule(rec.scheduleSlot ?? '');
    setFormDesc(rec.description);
    setFormActive(rec.active);
    setModalOpen(true);
  };

  const handleSaveDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    const valNum = Math.max(0, Number(formValue) || 0);
    if (!cleanName) return;

    const cleanCode =
      formCode.trim().toUpperCase() ||
      `${cleanName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}${valNum}`;
    const minBillNum = Math.max(0, Number(formMinBill) || 0);
    const maxCapTrimmed = formMaxCap.trim();
    const maxCapNum =
      maxCapTrimmed === '' || Number(maxCapTrimmed) <= 0
        ? null
        : Number(maxCapTrimmed);

    if (editingId) {
      setRules((prev) =>
        prev.map((r) =>
          r.id === editingId
            ? {
                ...r,
                offerName: cleanName,
                couponCode: cleanCode,
                discountValue: valNum,
                discountUnit: formUnit,
                applicability: formApplicability,
                minBill: minBillNum,
                maxCap: maxCapNum,
                scheduleSlot: formSchedule.trim() || undefined,
                description: formDesc.trim(),
                active: formActive,
              }
            : r
        )
      );
      onActionToast(`Updated discount rule "${cleanName}".`);
    } else {
      const nextRule: DiscountRuleRecord = {
        id: `${outletId}-disc-${Date.now()}`,
        outletId,
        offerName: cleanName,
        description:
          formDesc.trim() ||
          `Applicable on ${formApplicability} orders (Min bill ₹${minBillNum})`,
        scheduleSlot: formSchedule.trim() || undefined,
        couponCode: cleanCode,
        discountValue: valNum,
        discountUnit: formUnit,
        applicability: formApplicability,
        minBill: minBillNum,
        maxCap: maxCapNum,
        active: formActive,
      };
      setRules((prev) => [nextRule, ...prev]);
      onActionToast(`Created discount rule "${cleanName}".`);
    }
    setModalOpen(false);
  };

  const handleDeleteRule = (rec: DiscountRuleRecord) => {
    setRules((prev) => prev.filter((r) => r.id !== rec.id));
    onActionToast(`Deleted discount rule "${rec.offerName}".`);
  };

  const handleToggleStatus = (rec: DiscountRuleRecord) => {
    setRules((prev) =>
      prev.map((r) => (r.id === rec.id ? { ...r, active: !r.active } : r))
    );
    onActionToast(
      `${rec.offerName} marked ${!rec.active ? 'Active' : 'Inactive'}.`
    );
  };

  return (
    <div className="space-y-4">
      <div className="jevan-card p-4 sm:p-5 space-y-4">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EFE7DE]">
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210]">
            Discount &amp; Coupon Rules
          </h1>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openAddModal}
              className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Discount
            </button>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6D8CA] bg-[#FFFDF9] px-3.5 py-2 text-xs font-semibold text-[#1F1210] hover:bg-[#F6F0E8] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
          </div>
        </div>

        {/* Search + Filter Dropdown */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8D7D77]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search discount..."
              className="w-full rounded-xl border border-[#E6D8CA] bg-white pl-9 pr-3 py-2 text-xs text-[#1F1210] placeholder:text-[#8D7D77] focus:border-[#681D1C] focus:outline-none"
            />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setFilterMenuOpen((o) => !o)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2 text-xs font-semibold text-[#1F1210] hover:bg-[#F6F0E8] cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#5A4B46]" />
              <span>
                {activeFilter === 'All Discounts' ? 'Filter' : activeFilter}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
            </button>

            {filterMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setFilterMenuOpen(false)}
                />
                <div className="absolute right-0 z-40 mt-2 w-56 rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] py-2 shadow-xl">
                  <p className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8D7D77]">
                    FILTER BY STATUS &amp; TYPE
                  </p>
                  {DISCOUNT_FILTER_OPTIONS.map((opt) => {
                    const selected = activeFilter === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setActiveFilter(opt);
                          setFilterMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-4 py-2 text-left text-xs transition cursor-pointer ${
                          selected
                            ? 'bg-[#681D1C]/8 font-bold text-[#681D1C]'
                            : 'text-[#1F1210] hover:bg-[#F6F0E8]'
                        }`}
                      >
                        <span>{opt}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-[#681D1C]" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Discount Rules Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-y border-[#E6D8CA] bg-[#F8F3EB] text-[10px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">OFFER NAME</th>
                <th className="px-4 py-3">COUPON CODE</th>
                <th className="px-4 py-3">DISCOUNT VALUE</th>
                <th className="px-4 py-3">SPECIFIC APPLICABILITY</th>
                <th className="px-4 py-3">MIN BILL / MAX CAP</th>
                <th className="px-4 py-3">STATUS</th>
                <th className="px-4 py-3 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE7DE]">
              {visibleRules.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#5A4B46]">
                    No discount rules match the current search or filter.
                  </td>
                </tr>
              ) : (
                visibleRules.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#FFFDF9]">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#1F1210]">{rec.offerName}</p>
                      <p className="text-[11px] text-[#786A65] mt-0.5">
                        {rec.description}
                      </p>
                      {rec.scheduleSlot && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#681D1C]">
                          <Clock className="h-3 w-3" />
                          {rec.scheduleSlot}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-flex rounded-lg border border-[#681D1C]/15 bg-[#681D1C]/8 px-2.5 py-1 font-mono text-[11px] font-bold text-[#681D1C]">
                        {rec.couponCode}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-flex rounded-lg border border-[#BBF7D0] bg-[#E6F6EE] px-2.5 py-1 font-mono text-[11px] font-bold text-[#15803D]">
                        {rec.discountUnit === '₹ FLAT'
                          ? `₹${rec.discountValue} FLAT`
                          : `${rec.discountValue}% OFF`}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          rec.applicability === 'All'
                            ? 'bg-[#F3EAE0] text-[#5A4B46] border-[#E6D8CA]'
                            : 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
                        }`}
                      >
                        {rec.applicability}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] whitespace-nowrap">
                      <p className="font-semibold text-[#1F1210]">
                        Min: ₹{rec.minBill}
                      </p>
                      <p className="text-[#786A65]">
                        {rec.maxCap !== null ? `Cap: ₹${rec.maxCap}` : 'No Max Cap'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(rec)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
                          rec.active
                            ? 'bg-[#E6F6EE] text-[#15803D]'
                            : 'bg-[#F3EAE0] text-[#5A4B46]'
                        }`}
                        title="Click to toggle discount status"
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            rec.active ? 'bg-[#15803D]' : 'bg-[#786A65]'
                          }`}
                        />
                        {rec.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(rec)}
                          className="rounded-lg border border-[#E6D8CA] bg-white p-1.5 text-[#5A4B46] hover:text-[#681D1C] hover:bg-[#F6F0E8] cursor-pointer"
                          title="Edit discount rule"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(rec)}
                          className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-1.5 text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                          title="Delete discount rule"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Discount Rule Modal (Matches uploaded Image 3) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveDiscount}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#E6D8CA] bg-[#FFFDF9] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#EFE7DE] bg-[#F8F3EB] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-[#681D1C]" />
                <h2 className="font-display text-base font-bold text-[#1F1210]">
                  {editingId ? 'Edit Discount Rule' : 'Create New Discount Rule'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[#786A65] hover:bg-[#E6D8CA]/50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#1F1210] mb-1.5">
                  Discount Offer Name <span className="text-[#681D1C]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. 10% Happy Hours, Weekend Special, Flat 100 Off"
                  className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 text-xs text-[#1F1210] placeholder:text-[#8D7D77] focus:border-[#681D1C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1F1210] mb-1.5">
                    Coupon Code
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="E.G. HAPPY10, FLAT100"
                    className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 font-mono text-xs text-[#1F1210] placeholder:text-[#8D7D77] focus:border-[#681D1C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1F1210] mb-1.5">
                    Discount Value (%) <span className="text-[#681D1C]">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      required
                      value={formValue}
                      onChange={(e) => setFormValue(e.target.value)}
                      className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 font-mono text-xs font-semibold text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                    />
                    <select
                      value={formUnit}
                      onChange={(e) =>
                        setFormUnit(e.target.value as '% OFF' | '₹ FLAT')
                      }
                      className="rounded-xl border border-[#E6D8CA] bg-white px-2.5 py-2 text-xs font-semibold text-[#1F1210] whitespace-nowrap"
                    >
                      <option value="% OFF">% OFF</option>
                      <option value="₹ FLAT">₹ FLAT</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1F1210] mb-1.5">
                  Set Discount for Specific (Applicability){' '}
                  <span className="text-[#681D1C]">*</span>
                </label>
                <select
                  value={formApplicability}
                  onChange={(e) =>
                    setFormApplicability(
                      e.target.value as DiscountApplicabilityScope
                    )
                  }
                  className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 text-xs font-medium text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                >
                  {DISCOUNT_APPLICABILITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1F1210] mb-1.5">
                    Min Order Bill (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formMinBill}
                    onChange={(e) => setFormMinBill(e.target.value)}
                    className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 font-mono text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1F1210] mb-1.5">
                    Max Discount Cap (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formMaxCap}
                    onChange={(e) => setFormMaxCap(e.target.value)}
                    placeholder="No Max Cap"
                    className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 font-mono text-xs text-[#1F1210] placeholder:text-[#8D7D77] focus:border-[#681D1C] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1F1210] mb-1.5">
                  Happy Hours / Day Validity Slot
                </label>
                <input
                  type="text"
                  value={formSchedule}
                  onChange={(e) => setFormSchedule(e.target.value)}
                  placeholder="e.g. 04:00 PM - 07:00 PM (Mon-Fri) or All Day"
                  className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 text-xs text-[#1F1210] placeholder:text-[#8D7D77] focus:border-[#681D1C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-[#1F1210] mb-1.5">
                  Terms &amp; Description
                </label>
                <input
                  type="text"
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="e.g. Applicable on food bill before taxes"
                  className="w-full rounded-xl border border-[#E6D8CA] bg-white px-3.5 py-2.5 text-xs text-[#1F1210] placeholder:text-[#8D7D77] focus:border-[#681D1C] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#EFE7DE]">
                <span className="font-bold text-[#1F1210]">
                  Discount Offer Active
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={formActive}
                  onClick={() => setFormActive((a) => !a)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition cursor-pointer ${
                    formActive ? 'bg-[#681D1C]' : 'bg-[#D6C8BC]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      formActive ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#EFE7DE] px-5 py-3.5 bg-[#FFFDF9]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[#E6D8CA] bg-white px-4 py-2 text-xs font-semibold text-[#1F1210] hover:bg-[#F6F0E8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Save Discount
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
