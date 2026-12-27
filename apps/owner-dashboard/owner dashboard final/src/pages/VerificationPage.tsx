import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Eye,
  FileCheck2,
  Filter,
  History,
  Layers,
  Package,
  Receipt,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  X,
  XCircle,
} from 'lucide-react';
import {
  OUTLETS,
  OutletId,
  PurchaseOrderRecord,
  PurchaseOrderStatus,
} from '../data/dashboardData';
import { SpecificOutletId } from '../data/outletOperationsData';
import {
  APPROVAL_CATEGORY_META,
  ApprovalCategory,
  ApprovalRecord,
  ApprovalStatus,
} from '../data/verificationData';
import { formatINR } from '../utils/format';

interface VerificationPageProps {
  selectedOutlet: OutletId;
  approvals: ApprovalRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  onApproveOrRejectRecord: (
    id: string,
    decision: 'Approved' | 'Rejected',
    note?: string
  ) => void;
  onUpdatePoStatus: (poId: string, status: PurchaseOrderStatus) => void;
  onActionToast: (msg: string) => void;
}

type StatusScope = 'all' | 'current' | 'past' | 'Approved' | 'Rejected';

const CATEGORY_ICON: Record<
  ApprovalCategory,
  React.ComponentType<{ className?: string }>
> = {
  Stock: Package,
  Expense: Receipt,
  Order: ShoppingBag,
  Compliance: ShieldCheck,
};

export const VerificationPage: React.FC<VerificationPageProps> = ({
  selectedOutlet,
  approvals,
  purchaseOrders,
  onApproveOrRejectRecord,
  onUpdatePoStatus,
  onActionToast,
}) => {
  const [outletFilter, setOutletFilter] = useState<OutletId>(
    selectedOutlet === 'jevan-store' ? 'all' : selectedOutlet
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | ApprovalCategory>(
    'all'
  );
  const [statusScope, setStatusScope] = useState<StatusScope>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectRecord, setInspectRecord] = useState<ApprovalRecord | null>(
    null
  );
  const [reviewNoteInput, setReviewNoteInput] = useState('');

  useEffect(() => {
    if (selectedOutlet !== 'jevan-store') {
      setOutletFilter(selectedOutlet);
    }
  }, [selectedOutlet]);

  // Combine standalone approval items + live Purchase Orders (so Stock approvals stay synced)
  const unifiedApprovals = useMemo<ApprovalRecord[]>(() => {
    const poRecords: ApprovalRecord[] = purchaseOrders.map((po) => {
      const mappedStatus: ApprovalStatus =
        po.status === 'Pending Approval'
          ? 'Pending'
          : po.status === 'Approved'
          ? 'Approved'
          : 'Rejected';
      return {
        id: `po-link-${po.id}`,
        linkedPoId: po.id,
        refCode: po.poNumber,
        outletId: po.outletId as SpecificOutletId,
        category: 'Stock',
        subType: 'Purchase Order Approval',
        title: `${po.vendorName} — ${po.itemsSummary}`,
        description: `Expected delivery: ${po.expectedDelivery} • ${po.itemCount} item group(s)`,
        requestedBy: po.requestedBy,
        requestedRole: 'Inventory / Store',
        requestedAt: po.requestedDate,
        isoDate: po.isoDate,
        amount: po.totalAmount,
        qtySummary: `${po.itemCount} item line(s)`,
        priority: po.totalAmount >= 10000 ? 'High' : 'Normal',
        status: mappedStatus,
        reviewedBy: mappedStatus !== 'Pending' ? 'Riya Sharma' : undefined,
        reviewedAt: mappedStatus !== 'Pending' ? po.requestedDate : undefined,
        reviewNote:
          mappedStatus === 'Approved'
            ? 'PO verified and cleared for vendor dispatch.'
            : mappedStatus === 'Rejected'
            ? 'PO declined during owner verification.'
            : undefined,
      };
    });

    return [...poRecords, ...approvals].sort((a, b) =>
      b.isoDate.localeCompare(a.isoDate)
    );
  }, [purchaseOrders, approvals]);

  // Apply Outlet + Category + Search filters (used for KPI counts and lists)
  const outletAndCategoryFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedApprovals.filter((rec) => {
      if (outletFilter !== 'all' && rec.outletId !== outletFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && rec.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const outletName =
          OUTLETS.find((o) => o.id === rec.outletId)?.name.toLowerCase() ?? '';
        const matches =
          rec.refCode.toLowerCase().includes(q) ||
          rec.title.toLowerCase().includes(q) ||
          rec.subType.toLowerCase().includes(q) ||
          rec.requestedBy.toLowerCase().includes(q) ||
          rec.description.toLowerCase().includes(q) ||
          outletName.includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [unifiedApprovals, outletFilter, categoryFilter, searchQuery]);

  const currentApprovals = useMemo(
    () => outletAndCategoryFiltered.filter((r) => r.status === 'Pending'),
    [outletAndCategoryFiltered]
  );

  const pastApprovals = useMemo(
    () =>
      outletAndCategoryFiltered.filter((r) => {
        if (r.status === 'Pending') return false;
        if (statusScope === 'Approved' && r.status !== 'Approved') return false;
        if (statusScope === 'Rejected' && r.status !== 'Rejected') return false;
        return true;
      }),
    [outletAndCategoryFiltered, statusScope]
  );

  const summaryCounts = useMemo(() => {
    const total = outletAndCategoryFiltered.length;
    const pending = outletAndCategoryFiltered.filter(
      (r) => r.status === 'Pending'
    ).length;
    const approved = outletAndCategoryFiltered.filter(
      (r) => r.status === 'Approved'
    ).length;
    const rejected = outletAndCategoryFiltered.filter(
      (r) => r.status === 'Rejected'
    ).length;
    return { total, pending, approved, rejected };
  }, [outletAndCategoryFiltered]);

  const handleDecision = (
    rec: ApprovalRecord,
    decision: 'Approved' | 'Rejected',
    note?: string
  ) => {
    if (rec.linkedPoId) {
      onUpdatePoStatus(rec.linkedPoId, decision);
    } else {
      onApproveOrRejectRecord(rec.id, decision, note);
    }
    if (inspectRecord?.id === rec.id) {
      setInspectRecord(null);
      setReviewNoteInput('');
    }
  };

  const handleExportCsv = () => {
    const rowsToExport = [
      ...(statusScope === 'Approved' || statusScope === 'Rejected' || statusScope === 'past'
        ? []
        : currentApprovals),
      ...(statusScope === 'current' ? [] : pastApprovals),
    ];

    const headers = [
      'Ref Code',
      'Outlet',
      'Category',
      'Type',
      'Title',
      'Requested By',
      'Requested At',
      'Amount (INR)',
      'Status',
      'Reviewed By',
      'Reviewed At',
      'Review Note',
    ];
    const csvRows = rowsToExport.map((r) => [
      r.refCode,
      OUTLETS.find((o) => o.id === r.outletId)?.name ?? r.outletId,
      APPROVAL_CATEGORY_META[r.category].label,
      r.subType,
      r.title,
      `${r.requestedBy} (${r.requestedRole})`,
      r.requestedAt,
      r.amount !== undefined ? String(r.amount) : '',
      r.status,
      r.reviewedBy ?? '',
      r.reviewedAt ?? '',
      r.reviewNote ?? '',
    ]);

    const csv = [headers, ...csvRows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jevan-verification-approvals-${outletFilter}-${categoryFilter}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onActionToast('Exported Verification & Approvals log as CSV.');
  };

  const showCurrentSection =
    statusScope === 'all' || statusScope === 'current';
  const showPastSection =
    statusScope === 'all' ||
    statusScope === 'past' ||
    statusScope === 'Approved' ||
    statusScope === 'Rejected';

  const getOutletName = (id: SpecificOutletId) =>
    OUTLETS.find((o) => o.id === id)?.name ?? id;

  const hasActiveFilters =
    outletFilter !== 'all' ||
    categoryFilter !== 'all' ||
    statusScope !== 'all' ||
    searchQuery.trim() !== '';

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#1F1210] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#681D1C]" />
            Verification &amp; Approvals
            {summaryCounts.pending > 0 && (
              <span className="rounded-full bg-[#FEF3C7] border border-[#D97706]/30 px-2.5 py-0.5 text-[11px] font-bold text-[#B45309]">
                {summaryCounts.pending} Current Pending
              </span>
            )}
          </h1>
          <p className="mt-0.5 text-xs text-[#5A4B46]">
            Review all current pending approvals and past approval history across
            outlets, stock, expenses, orders &amp; compliance
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="jevan-btn-glass inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-[#681D1C]" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setStatusScope('all')}
          className={`jevan-card p-4 text-left transition-all cursor-pointer ${
            statusScope === 'all' ? 'ring-2 ring-[#681D1C]/35' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#5A4B46]">
            <span>All Approvals</span>
            <Layers className="h-4 w-4 text-[#681D1C]" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[#1F1210]">
            {summaryCounts.total}
          </p>
          <p className="mt-0.5 text-[11px] text-[#7F6F69]">
            Current &amp; past combined
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusScope('current')}
          className={`jevan-card p-4 text-left transition-all cursor-pointer ${
            statusScope === 'current' ? 'ring-2 ring-[#D97706]/50' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#B45309]">
            <span>Current (Pending)</span>
            <Clock className="h-4 w-4 text-[#D97706]" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[#B45309]">
            {summaryCounts.pending}
          </p>
          <p className="mt-0.5 text-[11px] text-[#7F6F69]">
            Awaiting owner action
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusScope('Approved')}
          className={`jevan-card p-4 text-left transition-all cursor-pointer ${
            statusScope === 'Approved' ? 'ring-2 ring-[#15965B]/45' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#15965B]">
            <span>Past Approved</span>
            <CheckCircle2 className="h-4 w-4 text-[#15965B]" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[#15965B]">
            {summaryCounts.approved}
          </p>
          <p className="mt-0.5 text-[11px] text-[#7F6F69]">
            Verified &amp; cleared
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusScope('Rejected')}
          className={`jevan-card p-4 text-left transition-all cursor-pointer ${
            statusScope === 'Rejected' ? 'ring-2 ring-[#DC4545]/45' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#DC4545]">
            <span>Past Rejected</span>
            <XCircle className="h-4 w-4 text-[#DC4545]" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[#DC4545]">
            {summaryCounts.rejected}
          </p>
          <p className="mt-0.5 text-[11px] text-[#7F6F69]">
            Declined with remarks
          </p>
        </button>
      </div>

      {/* Single-Line Filter Bar: Outlet Filter + Category Filter + Timeline + Search */}
      <section className="jevan-card p-3.5 sm:p-4">
        <div className="flex flex-col lg:flex-row lg:items-end gap-3">
          {/* Filter 1: Outlet Filter */}
          <div className="flex-1 min-w-0">
            <label
              htmlFor="verification-outlet-filter"
              className="flex items-center gap-1.5 text-xs font-bold text-[#1F1210] mb-1"
            >
              <Store className="h-3.5 w-3.5 text-[#681D1C]" />
              <span>Filter by Outlet</span>
            </label>
            <div className="relative">
              <select
                id="verification-outlet-filter"
                value={outletFilter}
                onChange={(e) => setOutletFilter(e.target.value as OutletId)}
                className="jevan-btn-glass h-9.5 w-full appearance-none rounded-xl px-3 pr-8 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                <option value="all">All Outlets</option>
                {OUTLETS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.outletCode})
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
            </div>
          </div>

          {/* Filter 2: Category Filter */}
          <div className="flex-1 min-w-0">
            <label
              htmlFor="verification-category-filter"
              className="flex items-center gap-1.5 text-xs font-bold text-[#1F1210] mb-1"
            >
              <Filter className="h-3.5 w-3.5 text-[#681D1C]" />
              <span>Filter by Category</span>
            </label>
            <div className="relative">
              <select
                id="verification-category-filter"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(
                    e.target.value as 'all' | ApprovalCategory
                  )
                }
                className="jevan-btn-glass h-9.5 w-full appearance-none rounded-xl px-3 pr-8 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                <option value="all">All Categories</option>
                <option value="Stock">Stock &amp; Purchase</option>
                <option value="Expense">Expense &amp; Vouchers</option>
                <option value="Order">Order &amp; Refunds</option>
                <option value="Compliance">Outlet &amp; Compliance</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
            </div>
          </div>

          {/* Timeline Scope Filter */}
          <div className="flex-1 min-w-0">
            <label
              htmlFor="verification-status-filter"
              className="flex items-center gap-1.5 text-xs font-bold text-[#1F1210] mb-1"
            >
              <History className="h-3.5 w-3.5 text-[#681D1C]" />
              <span>Approval Timeline</span>
            </label>
            <div className="relative">
              <select
                id="verification-status-filter"
                value={statusScope}
                onChange={(e) => setStatusScope(e.target.value as StatusScope)}
                className="jevan-btn-glass h-9.5 w-full appearance-none rounded-xl px-3 pr-8 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                <option value="all">All (Current &amp; Past)</option>
                <option value="current">Current Only (Pending)</option>
                <option value="past">Past Only (Approved &amp; Rejected)</option>
                <option value="Approved">Past Approved Only</option>
                <option value="Rejected">Past Rejected Only</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A4B46]" />
            </div>
          </div>

          {/* Search */}
          <div className="flex-1 min-w-0">
            <label
              htmlFor="verification-search"
              className="block text-xs font-bold text-[#1F1210] mb-1"
            >
              Search Ref / Requester
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
              <input
                id="verification-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ref code, title, staff..."
                className="jevan-glass-subtle h-9.5 w-full rounded-xl pl-8.5 pr-3 text-xs text-[#1F1210] placeholder:text-[#7F6F69] focus:border-[#681D1C] focus:outline-none"
              />
            </div>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setOutletFilter('all');
                setCategoryFilter('all');
                setStatusScope('all');
                setSearchQuery('');
              }}
              className="jevan-btn-glass h-9.5 shrink-0 rounded-xl px-3.5 text-xs font-semibold text-[#681D1C] cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </section>

      {/* SECTION 1: CURRENT APPROVALS (PENDING ACTION) */}
      {showCurrentSection && (
        <section className="jevan-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#681D1C]/12 bg-[#FEF3C7]/35 px-4 py-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#B45309]" />
              <h2 className="font-display text-sm font-bold text-[#1F1210]">
                Current Approvals (Pending Action)
              </h2>
              <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#B45309]">
                {currentApprovals.length}
              </span>
            </div>
            <p className="text-[11px] text-[#5A4B46]">
              Approve or reject pending outlet requests
            </p>
          </div>

          {currentApprovals.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-[#15965B]/70" />
              <p className="mt-2 text-sm font-semibold text-[#1F1210]">
                No pending approvals match your current filters
              </p>
              <p className="mt-0.5 text-xs text-[#7F6F69]">
                All filtered requests have already been reviewed or adjust your
                outlet/category filters.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#681D1C]/10">
              {currentApprovals.map((rec) => {
                const catMeta = APPROVAL_CATEGORY_META[rec.category];
                const CatIcon = CATEGORY_ICON[rec.category];
                return (
                  <div
                    key={rec.id}
                    className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 hover:bg-[#FBF7F1]/75 transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#681D1C]">
                          {rec.refCode}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F7EAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#681D1C]">
                          <Store className="h-3 w-3" />
                          {getOutletName(rec.outletId)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${catMeta.badgeClass}`}
                        >
                          <CatIcon className="h-3 w-3" />
                          {catMeta.label}
                        </span>
                        <span className="rounded-md bg-white/80 border border-[#681D1C]/12 px-2 py-0.5 text-[10.5px] font-medium text-[#5A4B46]">
                          {rec.subType}
                        </span>
                        {rec.priority === 'Urgent' && (
                          <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[10.5px] font-bold text-[#DC4545]">
                            Urgent
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-sm font-bold text-[#1F1210]">
                        {rec.title}
                      </h3>
                      <p className="text-xs text-[#5A4B46]">{rec.description}</p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[11px] text-[#7F6F69]">
                        <span>
                          Requested by{' '}
                          <strong className="text-[#1F1210]">
                            {rec.requestedBy}
                          </strong>{' '}
                          ({rec.requestedRole})
                        </span>
                        <span>• {rec.requestedAt}</span>
                        {rec.qtySummary && (
                          <span className="font-medium text-[#5A4B46]">
                            • {rec.qtySummary}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 shrink-0">
                      {rec.amount !== undefined && (
                        <div className="text-left lg:text-right mr-1">
                          <p className="text-[10.5px] uppercase tracking-wider text-[#7F6F69]">
                            Amount / Impact
                          </p>
                          <p className="font-display text-base font-extrabold tabular-nums text-[#1F1210]">
                            {formatINR(rec.amount)}
                          </p>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setInspectRecord(rec);
                            setReviewNoteInput('');
                          }}
                          className="jevan-btn-glass inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
                          title="Inspect full details"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(rec, 'Approved')}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#15965B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#117a49] transition-colors cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(rec, 'Rejected')}
                          className="jevan-btn-glass inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#DC4545] hover:bg-[#FEE2E2]/60 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: PAST APPROVALS (HISTORY) */}
      {showPastSection && (
        <section className="jevan-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#681D1C]/12 bg-[#F8F3EB]/80 px-4 py-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-[#681D1C]" />
              <h2 className="font-display text-sm font-bold text-[#1F1210]">
                Past Approvals (Approval History)
              </h2>
              <span className="rounded-full bg-[#F7EAE0] px-2 py-0.5 text-[11px] font-bold text-[#681D1C]">
                {pastApprovals.length}
              </span>
            </div>
            <p className="text-[11px] text-[#5A4B46]">
              Completed approval &amp; rejection audit trail
            </p>
          </div>

          {pastApprovals.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-[#5A4B46]">
              No past approvals match your selected outlet, category, or search
              filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB]/70 text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                    <th className="px-4 py-3">Ref Code</th>
                    <th className="px-4 py-3">Outlet</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Approval Item</th>
                    <th className="px-4 py-3">Requested By</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Decision</th>
                    <th className="px-4 py-3">Reviewed By &amp; Remarks</th>
                    <th className="px-4 py-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/10">
                  {pastApprovals.map((rec) => {
                    const catMeta = APPROVAL_CATEGORY_META[rec.category];
                    return (
                      <tr key={rec.id} className="hover:bg-[#FBF7F1]/80">
                        <td className="px-4 py-3 font-mono font-bold text-[#681D1C]">
                          {rec.refCode}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#1F1210]">
                          {getOutletName(rec.outletId)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${catMeta.badgeClass}`}
                          >
                            {catMeta.shortLabel}
                          </span>
                          <p className="mt-0.5 text-[10.5px] text-[#7F6F69]">
                            {rec.subType}
                          </p>
                        </td>
                        <td className="px-4 py-3 max-w-xs">
                          <p className="font-semibold text-[#1F1210]">
                            {rec.title}
                          </p>
                          <p className="text-[11px] text-[#5A4B46] truncate">
                            {rec.description}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#1F1210]">
                            {rec.requestedBy}
                          </p>
                          <p className="text-[10.5px] text-[#7F6F69]">
                            {rec.requestedAt}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums text-[#1F1210]">
                          {rec.amount !== undefined
                            ? formatINR(rec.amount)
                            : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              rec.status === 'Approved'
                                ? 'bg-[#E6F6EE] text-[#15965B]'
                                : 'bg-[#FEE2E2] text-[#DC4545]'
                            }`}
                          >
                            {rec.status === 'Approved' ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <XCircle className="h-3 w-3" />
                            )}
                            {rec.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 max-w-xs">
                          <p className="font-medium text-[#1F1210]">
                            {rec.reviewedBy ?? 'Riya Sharma'}{' '}
                            <span className="text-[10.5px] font-normal text-[#7F6F69]">
                              • {rec.reviewedAt ?? rec.requestedAt}
                            </span>
                          </p>
                          {rec.reviewNote && (
                            <p className="text-[11px] text-[#5A4B46] truncate">
                              {rec.reviewNote}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setInspectRecord(rec);
                              setReviewNoteInput(rec.reviewNote ?? '');
                            }}
                            className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            <Eye className="h-3 w-3" />
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Inspect & Decision Modal */}
      {inspectRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setInspectRecord(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Approval Details"
        >
          <div
            className="jevan-glass-popover w-full max-w-lg rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/65 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#681D1C]">
                    {inspectRecord.refCode}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                      inspectRecord.status === 'Pending'
                        ? 'bg-[#FEF3C7] text-[#B45309]'
                        : inspectRecord.status === 'Approved'
                        ? 'bg-[#E6F6EE] text-[#15965B]'
                        : 'bg-[#FEE2E2] text-[#DC4545]'
                    }`}
                  >
                    {inspectRecord.status}
                  </span>
                </div>
                <h3 className="mt-1 font-display text-base font-bold text-[#1F1210]">
                  {inspectRecord.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectRecord(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
                aria-label="Close approval details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="jevan-glass-subtle rounded-xl p-3">
                  <p className="text-[#7F6F69]">Outlet</p>
                  <p className="mt-0.5 font-bold text-[#1F1210]">
                    {getOutletName(inspectRecord.outletId)}
                  </p>
                </div>
                <div className="jevan-glass-subtle rounded-xl p-3">
                  <p className="text-[#7F6F69]">Category &amp; Type</p>
                  <p className="mt-0.5 font-bold text-[#1F1210]">
                    {APPROVAL_CATEGORY_META[inspectRecord.category].label} •{' '}
                    {inspectRecord.subType}
                  </p>
                </div>
                <div className="jevan-glass-subtle rounded-xl p-3">
                  <p className="text-[#7F6F69]">Requested By</p>
                  <p className="mt-0.5 font-bold text-[#1F1210]">
                    {inspectRecord.requestedBy} ({inspectRecord.requestedRole})
                  </p>
                  <p className="text-[11px] text-[#7F6F69]">
                    {inspectRecord.requestedAt}
                  </p>
                </div>
                <div className="jevan-glass-subtle rounded-xl p-3">
                  <p className="text-[#7F6F69]">Amount / Impact</p>
                  <p className="mt-0.5 font-display text-base font-extrabold text-[#681D1C]">
                    {inspectRecord.amount !== undefined
                      ? formatINR(inspectRecord.amount)
                      : 'Compliance / Non-monetary'}
                  </p>
                  {inspectRecord.qtySummary && (
                    <p className="text-[11px] text-[#5A4B46]">
                      {inspectRecord.qtySummary}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#681D1C]/12 bg-white/75 p-3.5">
                <p className="font-bold text-[#1F1210]">Request Notes</p>
                <p className="mt-1 text-[#5A4B46] leading-relaxed">
                  {inspectRecord.description}
                </p>
              </div>

              {inspectRecord.status === 'Pending' ? (
                <div>
                  <label
                    htmlFor="approval-review-note"
                    className="block font-bold text-[#1F1210] mb-1"
                  >
                    Owner Remarks (Optional)
                  </label>
                  <textarea
                    id="approval-review-note"
                    rows={2}
                    value={reviewNoteInput}
                    onChange={(e) => setReviewNoteInput(e.target.value)}
                    placeholder="Add approval note or rejection reason..."
                    className="jevan-glass-subtle w-full rounded-xl p-2.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-[#681D1C]/12 bg-[#F8F3EB] p-3.5">
                  <p className="font-bold text-[#1F1210]">
                    Reviewed by {inspectRecord.reviewedBy ?? 'Riya Sharma'} •{' '}
                    {inspectRecord.reviewedAt}
                  </p>
                  <p className="mt-1 text-[#5A4B46]">
                    {inspectRecord.reviewNote || 'No remarks recorded.'}
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-[#681D1C]/10">
                {inspectRecord.status === 'Pending' ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleDecision(
                          inspectRecord,
                          'Rejected',
                          reviewNoteInput.trim() || undefined
                        )
                      }
                      className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[#DC4545] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDecision(
                          inspectRecord,
                          'Approved',
                          reviewNoteInput.trim() || undefined
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#15965B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#117a49] cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve Request
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setInspectRecord(null)}
                    className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
