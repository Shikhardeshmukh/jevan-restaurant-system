import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  Download,
  FileCog,
  FileSearch,
  FileSpreadsheet,
  FileText,
  FileUp,
  Link2,
  MoreVertical,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  INITIAL_STORE_BILLS,
  INITIAL_STORE_DEBIT_NOTES,
  INITIAL_STORE_PAYMENTS,
  INITIAL_STORE_PURCHASE_ORDERS,
  INITIAL_STORE_VENDORS,
  StoreDebitNoteRecord,
  StorePaymentRecord,
  StorePurchaseBill,
  StorePurchaseOrderRecord,
  StoreVendor,
} from '../data/jevanStoreData';
import { formatINR } from '../utils/format';

export type PurchasePayablesRoute =
  | 'store-purchase-bills'
  | 'store-purchase-order'
  | 'store-debit-notes'
  | 'store-vendors'
  | 'store-payment-made';

interface PurchasePayablesViewProps {
  route: PurchasePayablesRoute;
  onActionToast: (msg: string) => void;
}

const EmptyDocumentIllustration: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <div className="relative flex h-24 w-24 items-center justify-center">
      <span className="absolute left-2 top-2 h-3.5 w-3.5 rounded-full bg-[#681D1C]/8" />
      <span className="absolute right-2 top-1 h-4 w-4 rounded-full bg-[#681D1C]/8" />
      <span className="absolute bottom-2 left-1 h-4 w-4 rounded-full bg-[#681D1C]/8" />
      <span className="absolute bottom-3 right-1 h-3 w-3 rounded-full bg-[#681D1C]/8" />
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-[#681D1C]/12 bg-[#FAF7F2] text-[#7F6F69] shadow-xs">
        <FileSearch className="h-9 w-9 stroke-[1.4]" />
      </div>
    </div>
    <p className="mt-2 text-sm font-medium text-[#5A4B46]">{label}</p>
  </div>
);

const downloadCsv = (filename: string, headers: string[], rows: string[][]) => {
  const csv = [
    headers.join(','),
    ...rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const PurchasePayablesView: React.FC<PurchasePayablesViewProps> = ({
  route,
  onActionToast,
}) => {
  // Common date filter controls
  const [startDate, setStartDate] = useState('2026-12-04');
  const [endDate, setEndDate] = useState('2026-12-11');
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  // Dropdown menus
  const [exportOpen, setExportOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [openActionRowId, setOpenActionRowId] = useState<string | null>(null);

  // 1. Purchase Bills state
  const [bills, setBills] = useState<StorePurchaseBill[]>(INITIAL_STORE_BILLS);
  const [billFromFilter, setBillFromFilter] = useState('All');
  const [billInvoiceQuery, setBillInvoiceQuery] = useState('');
  const [billStatusFilter, setBillStatusFilter] = useState('All');
  const [billSearchApplied, setBillSearchApplied] = useState(false);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [newBillNo, setNewBillNo] = useState('INV-JVN-8901');
  const [newBillVendor, setNewBillVendor] = useState('Rathore Enterprises');
  const [newBillAmount, setNewBillAmount] = useState('4850');
  const [newBillItems, setNewBillItems] = useState('Frozen Corn (15 kg), Paneer (10 kg)');

  // 2. Purchase Orders state
  const [purchaseOrders, setPurchaseOrders] = useState<StorePurchaseOrderRecord[]>(
    INITIAL_STORE_PURCHASE_ORDERS
  );
  const [poVendorFilter, setPoVendorFilter] = useState('All');
  const [poNumberQuery, setPoNumberQuery] = useState('');
  const [poStatusFilter, setPoStatusFilter] = useState('All');
  const [poModalOpen, setPoModalOpen] = useState(false);
  const [newPoVendor, setNewPoVendor] = useState('Malwa Dairy & Paneer Farms');
  const [newPoItems, setNewPoItems] = useState('Fresh Malai Paneer (15 kg)');
  const [newPoAmount, setNewPoAmount] = useState('6400');

  // 3. Debit Notes state
  const [debitNotes, setDebitNotes] = useState<StoreDebitNoteRecord[]>(
    INITIAL_STORE_DEBIT_NOTES
  );
  const [dnVendorFilter, setDnVendorFilter] = useState('All');
  const [dnQuery, setDnQuery] = useState('');
  const [dnStatusFilter, setDnStatusFilter] = useState('All');
  const [dnModalOpen, setDnModalOpen] = useState(false);
  const [newDnVendor, setNewDnVendor] = useState('Narmada Fresh Produce Co.');
  const [newDnBill, setNewDnBill] = useState('INV-NFP-3109');
  const [newDnReason, setNewDnReason] = useState('Damaged packaging returned');
  const [newDnAmount, setNewDnAmount] = useState('450');

  // 4. Vendors Management state
  const [vendors, setVendors] = useState<StoreVendor[]>(INITIAL_STORE_VENDORS);
  const [vendorFromFilter, setVendorFromFilter] = useState('Vendor');
  const [vendorNameQuery, setVendorNameQuery] = useState('');
  const [vendorCompanyQuery, setVendorCompanyQuery] = useState('');
  const [appliedVendorSearch, setAppliedVendorSearch] = useState({
    from: 'Vendor',
    name: '',
    company: '',
  });
  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [newVendorName, setNewVendorName] = useState('');
  const [newVendorCompany, setNewVendorCompany] = useState('');
  const [newVendorPhone, setNewVendorPhone] = useState('');

  // 5. All Payments & Payment Made (Bulk Bill Payment / Record Vendor Advance) state
  const [payments, setPayments] = useState<StorePaymentRecord[]>(INITIAL_STORE_PAYMENTS);
  const [payVendorType, setPayVendorType] = useState('All');
  const [payType, setPayType] = useState('All');
  const [paymentFormOpen, setPaymentFormOpen] = useState(false);
  const [paymentFormTab, setPaymentFormTab] = useState<'bulk' | 'advance'>('bulk');
  const [pmVendorType, setPmVendorType] = useState<'Vendor' | 'Supplier'>('Vendor');
  const [pmVendor, setPmVendor] = useState('Ayesha Departmental Store');
  const [pmNextNumber, setPmNextNumber] = useState(1);
  const [pmDate, setPmDate] = useState('2026-12-11');
  const [pmMode, setPmMode] =
    useState<StorePaymentRecord['paymentType']>('Cash');
  const [pmAmount, setPmAmount] = useState('');
  const [pmPayFull, setPmPayFull] = useState(false);
  const [pmAdvanceNote, setPmAdvanceNote] = useState('');
  const [pmRefFile, setPmRefFile] = useState<{ name: string; sizeLabel: string } | null>(
    null
  );

  // Filtered datasets
  const filteredBills = useMemo(() => {
    // Match reference empty state initially if user hasn't added a bill or searched, or allow viewing active records cleanly:
    // Show records matching filters; if invoice query doesn't match, show "No Purchase Found"
    return bills.filter((b) => {
      if (billFromFilter !== 'All' && b.vendor !== billFromFilter) return false;
      if (billStatusFilter !== 'All' && b.paymentStatus !== billStatusFilter) return false;
      if (
        billInvoiceQuery.trim() &&
        !b.billNo.toLowerCase().includes(billInvoiceQuery.trim().toLowerCase()) &&
        !b.vendor.toLowerCase().includes(billInvoiceQuery.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [bills, billFromFilter, billInvoiceQuery, billStatusFilter, billSearchApplied]);

  const filteredPOs = useMemo(() => {
    return purchaseOrders.filter((po) => {
      if (poVendorFilter !== 'All' && po.vendor !== poVendorFilter) return false;
      if (poStatusFilter !== 'All' && po.status !== poStatusFilter) return false;
      if (
        poNumberQuery.trim() &&
        !po.poNo.toLowerCase().includes(poNumberQuery.trim().toLowerCase()) &&
        !po.vendor.toLowerCase().includes(poNumberQuery.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [purchaseOrders, poVendorFilter, poNumberQuery, poStatusFilter]);

  const filteredDebitNotes = useMemo(() => {
    return debitNotes.filter((dn) => {
      if (dnVendorFilter !== 'All' && dn.vendor !== dnVendorFilter) return false;
      if (dnStatusFilter !== 'All' && dn.status !== dnStatusFilter) return false;
      if (
        dnQuery.trim() &&
        !dn.noteNo.toLowerCase().includes(dnQuery.trim().toLowerCase()) &&
        !dn.vendor.toLowerCase().includes(dnQuery.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [debitNotes, dnVendorFilter, dnQuery, dnStatusFilter]);

  const filteredVendors = useMemo(() => {
    return vendors.filter((v) => {
      if (appliedVendorSearch.from !== 'All' && v.vendorType !== appliedVendorSearch.from) {
        return false;
      }
      if (
        appliedVendorSearch.name.trim() &&
        !v.name.toLowerCase().includes(appliedVendorSearch.name.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        appliedVendorSearch.company.trim() &&
        !v.company.toLowerCase().includes(appliedVendorSearch.company.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [vendors, appliedVendorSearch]);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (payVendorType !== 'All' && p.vendorType !== payVendorType) return false;
      if (payType !== 'All' && p.paymentType !== payType) return false;
      return true;
    });
  }, [payments, payVendorType, payType]);

  // Handlers
  const handleCreateBill = (e: React.FormEvent) => {
    e.preventDefault();
    const created: StorePurchaseBill = {
      id: `bill-${Date.now()}`,
      billNo: newBillNo.trim() || `INV-JVN-${Math.floor(1000 + Math.random() * 9000)}`,
      vendor: newBillVendor,
      date: '11 Dec 2026',
      itemsSummary: newBillItems.trim() || 'Raw Material Supply',
      amount: Number(newBillAmount) || 0,
      paymentStatus: 'Pending',
    };
    setBills((prev) => [created, ...prev]);
    setBillModalOpen(false);
    onActionToast(`Purchase bill ${created.billNo} added.`);
  };

  const handleCreatePO = (e: React.FormEvent) => {
    e.preventDefault();
    const created: StorePurchaseOrderRecord = {
      id: `po-${Date.now()}`,
      poNo: `PO-JVN-${Math.floor(2050 + Math.random() * 900)}`,
      vendor: newPoVendor,
      date: '11 Dec 2026',
      expectedDate: '12 Dec 2026',
      itemsCount: 3,
      itemsSummary: newPoItems.trim() || 'Store Restock Items',
      amount: Number(newPoAmount) || 0,
      status: 'Pending Approval',
    };
    setPurchaseOrders((prev) => [created, ...prev]);
    setPoModalOpen(false);
    onActionToast(`Created Purchase Order ${created.poNo}.`);
  };

  const handleCreateDebitNote = (e: React.FormEvent) => {
    e.preventDefault();
    const created: StoreDebitNoteRecord = {
      id: `dn-${Date.now()}`,
      noteNo: `DN-JVN-${Math.floor(110 + Math.random() * 800)}`,
      vendor: newDnVendor,
      refBillNo: newDnBill.trim() || 'INV-REF-001',
      date: '11 Dec 2026',
      reason: newDnReason.trim() || 'Stock return',
      amount: Number(newDnAmount) || 0,
      status: 'Open',
    };
    setDebitNotes((prev) => [created, ...prev]);
    setDnModalOpen(false);
    onActionToast(`Created Debit Note ${created.noteNo}.`);
  };

  const handleCreateVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVendorName.trim()) return;
    const created: StoreVendor = {
      id: `ven-${Date.now()}`,
      name: newVendorName.trim(),
      company: newVendorCompany.trim() || newVendorName.trim(),
      vendorType: 'Vendor',
      contactPerson: newVendorName.trim(),
      phone: newVendorPhone.trim(),
      email: 'accounts@vendor.in',
      gstin: '23AAJVN0000A1Z5',
      paymentTerms: 'Net 15 Days',
      mappingStatus: 'Unmapped',
      payables: 0,
      unusedCredits: 0,
      totalSpend: 0,
      status: 'Active',
    };
    setVendors((prev) => [created, ...prev]);
    setNewVendorName('');
    setNewVendorCompany('');
    setNewVendorPhone('');
    setVendorModalOpen(false);
    onActionToast(`Added vendor ${created.name}.`);
  };

  const selectedPmVendorObj = useMemo(
    () => vendors.find((v) => v.name === pmVendor) || vendors[0],
    [vendors, pmVendor]
  );

  const handleSavePaymentMade = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(pmAmount || '0');
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      onActionToast('Please enter a valid payment amount greater than 0.');
      return;
    }

    const outstanding = selectedPmVendorObj?.payables ?? 0;
    const usedForPayments =
      paymentFormTab === 'bulk' ? Math.min(numericAmount, outstanding) : 0;
    const excessAmount =
      paymentFormTab === 'bulk'
        ? Math.max(0, numericAmount - outstanding)
        : numericAmount;

    const created: StorePaymentRecord = {
      id: `pay-${Date.now()}`,
      voucherNo: `PAY-${pmNextNumber}`,
      vendor: pmVendor,
      vendorType: pmVendorType,
      paymentType:
        paymentFormTab === 'advance' ? 'Advance Payment' : pmMode,
      date: pmDate,
      refInvoice:
        paymentFormTab === 'advance'
          ? pmAdvanceNote.trim() || 'Vendor Advance'
          : pmRefFile?.name || 'Bulk Bill Settlement',
      amount: numericAmount,
    };

    setPayments((prev) => [created, ...prev]);
    setVendors((prev) =>
      prev.map((v) =>
        v.name === pmVendor
          ? {
              ...v,
              payables: Math.max(0, v.payables - usedForPayments),
              unusedCredits: v.unusedCredits + excessAmount,
            }
          : v
      )
    );
    setPmNextNumber((n) => n + 1);
    setPmAmount('');
    setPmPayFull(false);
    setPmAdvanceNote('');
    setPmRefFile(null);
    setPaymentFormOpen(false);
    onActionToast(
      `Saved ${
        paymentFormTab === 'advance' ? 'Vendor Advance' : 'Payment'
      } #${pmNextNumber} (${formatINR(numericAmount)}) for ${pmVendor}.`
    );
  };

  const toggleVendorMapping = (id: string) => {
    setVendors((prev) =>
      prev.map((v) =>
        v.id === id
          ? {
              ...v,
              mappingStatus: v.mappingStatus === 'Mapped' ? 'Unmapped' : 'Mapped',
            }
          : v
      )
    );
    setOpenActionRowId(null);
    onActionToast('Updated vendor mapping status.');
  };

  // ==================== VENDORS MANAGEMENT (Screenshot 2) ====================
  if (route === 'store-vendors') {
    return (
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-lg font-bold text-[#1F1210]">
            Vendors Management
          </h1>

          <div className="relative">
            <button
              type="button"
              onClick={() => setFilesOpen((v) => !v)}
              className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-[#5A4B46]" />
              <span>Files</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
            </button>
            {filesOpen && (
              <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-48 rounded-xl p-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setFilesOpen(false);
                    setVendorModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-[#681D1C]" />
                  <span>Add New Vendor</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilesOpen(false);
                    downloadCsv(
                      'jevan-store-vendors.csv',
                      ['Name', 'Company', 'Phone', 'Mapping Status', 'Payables', 'Unused Credits'],
                      filteredVendors.map((v) => [
                        v.name,
                        v.company,
                        v.phone || '-',
                        v.mappingStatus,
                        v.payables.toFixed(3),
                        v.unusedCredits.toFixed(3),
                      ])
                    );
                    onActionToast('Exported Vendors list CSV.');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#15965B]" />
                  <span>Export Vendors CSV</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Main Card combining Filter Bar + Clean Vendors Table */}
        <div className="jevan-card overflow-visible">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-end gap-3 border-b border-[#681D1C]/10 px-4 py-4">
            <div className="w-40">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                From
              </label>
              <select
                value={vendorFromFilter}
                onChange={(e) => setVendorFromFilter(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="Vendor">Vendor</option>
                <option value="Supplier">Supplier</option>
                <option value="All">All</option>
              </select>
            </div>

            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Name
              </label>
              <input
                type="text"
                value={vendorNameQuery}
                onChange={(e) => setVendorNameQuery(e.target.value)}
                placeholder=""
                className="jevan-glass-subtle h-9 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none focus:ring-1 focus:ring-[#681D1C]/40"
              />
            </div>

            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Company
              </label>
              <input
                type="text"
                value={vendorCompanyQuery}
                onChange={(e) => setVendorCompanyQuery(e.target.value)}
                placeholder=""
                className="jevan-glass-subtle h-9 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none focus:ring-1 focus:ring-[#681D1C]/40"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setAppliedVendorSearch({
                  from: vendorFromFilter,
                  name: vendorNameQuery,
                  company: vendorCompanyQuery,
                })
              }
              className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => {
                setVendorFromFilter('Vendor');
                setVendorNameQuery('');
                setVendorCompanyQuery('');
                setAppliedVendorSearch({ from: 'Vendor', name: '', company: '' });
              }}
              className="jevan-btn-glass h-9 rounded-lg px-5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              Clear
            </button>
          </div>

          {/* Table */}
          {filteredVendors.length === 0 ? (
            <EmptyDocumentIllustration label="No Vendors Found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/70 font-bold text-[#1F1210]">
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Mapping Status</th>
                    <th className="px-4 py-3">Payables</th>
                    <th className="px-4 py-3">Unused Credits</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/8">
                  {filteredVendors.map((vendor) => (
                    <tr
                      key={vendor.id}
                      className="transition-colors hover:bg-[#FAF7F2]/80"
                    >
                      <td className="px-4 py-3.5 font-medium text-[#1F1210]">
                        {vendor.name}
                      </td>
                      <td className="px-4 py-3.5 text-[#3B2E2A]">
                        <span className="inline-flex items-center gap-1.5">
                          <span>{vendor.company}</span>
                          {vendor.hasLinkBadge && (
                            <Link2 className="h-3.5 w-3.5 text-[#DC4545]" />
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-[#3B2E2A]">
                        {vendor.phone}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`text-xs font-medium ${
                            vendor.mappingStatus === 'Mapped'
                              ? 'text-[#15965B]'
                              : 'text-[#3B2E2A]'
                          }`}
                        >
                          {vendor.mappingStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">
                        <button
                          type="button"
                          onClick={() =>
                            onActionToast(
                              `${vendor.name} payables balance: ₹${vendor.payables.toFixed(2)}`
                            )
                          }
                          className="font-medium text-[#681D1C] underline decoration-[#681D1C]/50 underline-offset-2 hover:text-[#4F1413] cursor-pointer"
                        >
                          {vendor.payables.toFixed(3)}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">
                        <button
                          type="button"
                          onClick={() =>
                            onActionToast(
                              `${vendor.name} unused credits: ₹${vendor.unusedCredits.toFixed(2)}`
                            )
                          }
                          className="font-medium text-[#681D1C] underline decoration-[#681D1C]/50 underline-offset-2 hover:text-[#4F1413] cursor-pointer"
                        >
                          {vendor.unusedCredits.toFixed(3)}
                        </button>
                      </td>
                      <td className="relative px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenActionRowId((cur) =>
                              cur === vendor.id ? null : vendor.id
                            )
                          }
                          className="jevan-btn-glass inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5A4B46] cursor-pointer"
                          aria-label={`Actions for ${vendor.name}`}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>

                        {openActionRowId === vendor.id && (
                          <div className="jevan-glass-popover absolute right-4 top-11 z-30 w-40 rounded-xl p-1.5 text-left shadow-lg">
                            <button
                              type="button"
                              onClick={() => toggleVendorMapping(vendor.id)}
                              className="w-full rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                            >
                              {vendor.mappingStatus === 'Mapped'
                                ? 'Unmap Vendor'
                                : 'Map Vendor'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenActionRowId(null);
                                onActionToast(`Opened ledger for ${vendor.name}.`);
                              }}
                              className="w-full rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                            >
                              View Ledger
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Add Vendor Modal */}
        {vendorModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
            onClick={() => setVendorModalOpen(false)}
          >
            <div
              className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Add New Vendor
                </h3>
                <button
                  type="button"
                  onClick={() => setVendorModalOpen(false)}
                  className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleCreateVendor} className="p-5 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Vendor Name
                  </label>
                  <input
                    required
                    type="text"
                    value={newVendorName}
                    onChange={(e) => setNewVendorName(e.target.value)}
                    placeholder="e.g. Narmada Spices Depot"
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Company Name
                  </label>
                  <input
                    type="text"
                    value={newVendorCompany}
                    onChange={(e) => setNewVendorCompany(e.target.value)}
                    placeholder="Optional"
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={newVendorPhone}
                    onChange={(e) => setNewVendorPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setVendorModalOpen(false)}
                    className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Save Vendor
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== ALL PAYMENTS & PAYMENT MADE (Screenshots 3 & Bulk/Advance) ====================
  if (route === 'store-payment-made') {
    if (paymentFormOpen) {
      const vendorsForType = vendors.filter(
        (v) => v.vendorType === pmVendorType || vendors.length > 0
      );
      const totalOutstanding = selectedPmVendorObj?.payables ?? 0;
      const enteredAmt = Math.max(0, parseFloat(pmAmount || '0') || 0);
      const amountUsedForPayments =
        paymentFormTab === 'bulk' ? Math.min(enteredAmt, totalOutstanding) : 0;
      const amountInExcess =
        paymentFormTab === 'bulk'
          ? Math.max(0, enteredAmt - totalOutstanding)
          : enteredAmt;
      const balanceAfterPayment = Math.max(
        0,
        totalOutstanding - amountUsedForPayments
      );

      return (
        <form onSubmit={handleSavePaymentMade} className="space-y-4 pb-14">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPaymentFormOpen(false)}
                className="jevan-btn-glass inline-flex h-8.5 w-8.5 items-center justify-center rounded-xl text-[#1F1210] cursor-pointer"
                title="Back to All Payments"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <h1 className="font-display text-lg font-bold text-[#1F1210]">
                Payment Made
              </h1>
            </div>
          </div>

          {/* Underline Tabs: Bulk Bill Payment | Record Vendor Advance */}
          <div className="flex items-center gap-6 border-b border-[#681D1C]/12">
            <button
              type="button"
              onClick={() => setPaymentFormTab('bulk')}
              className={`pb-2.5 text-xs sm:text-[13px] font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
                paymentFormTab === 'bulk'
                  ? 'border-[#681D1C] text-[#1F1210]'
                  : 'border-transparent text-[#7F6F69] hover:text-[#1F1210]'
              }`}
            >
              Bulk Bill Payment
            </button>
            <button
              type="button"
              onClick={() => {
                setPaymentFormTab('advance');
                setPmPayFull(false);
              }}
              className={`pb-2.5 text-xs sm:text-[13px] font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
                paymentFormTab === 'advance'
                  ? 'border-[#681D1C] text-[#1F1210]'
                  : 'border-transparent text-[#7F6F69] hover:text-[#1F1210]'
              }`}
            >
              Record Vendor Advance
            </button>
          </div>

          {/* Main 2-Column Content */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left Payment Details Card */}
            <div className="lg:col-span-8 xl:col-span-9 jevan-card p-5 space-y-5">
              <h2 className="font-display text-sm font-bold text-[#1F1210]">
                Payment Details
              </h2>

              {/* Row 1: Vendor Type, Vendor, Payment #, Payment Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                    Vendor Type <span className="text-[#DC4545]">*</span>
                  </label>
                  <select
                    value={pmVendorType}
                    onChange={(e) => {
                      const nextType = e.target.value as 'Vendor' | 'Supplier';
                      setPmVendorType(nextType);
                      const firstMatch = vendors.find((v) => v.vendorType === nextType);
                      if (firstMatch) setPmVendor(firstMatch.name);
                    }}
                    className="jevan-btn-glass h-9.5 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                  >
                    <option value="Vendor">Vendor</option>
                    <option value="Supplier">Supplier</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                    Vendor <span className="text-[#DC4545]">*</span>
                  </label>
                  <select
                    value={pmVendor}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setPmVendor(nextName);
                      const found = vendors.find((v) => v.name === nextName);
                      if (pmPayFull && found) {
                        setPmAmount(String(found.payables));
                      }
                    }}
                    className="jevan-btn-glass h-9.5 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                  >
                    {vendorsForType.map((v) => (
                      <option key={v.id} value={v.name}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                    Payment # <span className="text-[#DC4545]">*</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={pmNextNumber}
                    className="h-9.5 w-full rounded-lg border border-[#681D1C]/12 bg-[#EFECE6] px-3 text-xs font-semibold text-[#5A4B46] focus:outline-none"
                  />
                  <p className="mt-1 text-[10px] text-[#7F6F69]">
                    Generated automatically.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                    Payment Date
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#5A4B46]" />
                    <input
                      type="date"
                      value={pmDate}
                      onChange={(e) => setPmDate(e.target.value)}
                      className="jevan-glass-subtle h-9.5 w-full rounded-lg pl-8 pr-2 text-xs text-[#1F1210] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Payment Mode, Enter Amount, Pay full Amount / Advance Ref */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                    Payment Mode <span className="text-[#DC4545]">*</span>
                  </label>
                  <select
                    value={pmMode}
                    onChange={(e) =>
                      setPmMode(e.target.value as StorePaymentRecord['paymentType'])
                    }
                    className="jevan-btn-glass h-9.5 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI / NEFT">UPI / NEFT</option>
                    <option value="Bill Payment">Bank Transfer</option>
                    <option value="Advance Payment">Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                    {paymentFormTab === 'advance'
                      ? 'Advance Amount (₹)'
                      : 'Enter Amount (₹)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={pmAmount}
                    onChange={(e) => {
                      setPmAmount(e.target.value);
                      setPmPayFull(false);
                    }}
                    placeholder="Enter amount..."
                    className="jevan-glass-subtle h-9.5 w-full rounded-lg px-3 text-xs text-[#1F1210] placeholder:text-[#A5A0A2] focus:outline-none focus:ring-1 focus:ring-[#681D1C]/40"
                  />

                  {paymentFormTab === 'bulk' && (
                    <label className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-[#1F1210] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pmPayFull}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setPmPayFull(checked);
                          if (checked) {
                            setPmAmount(String(totalOutstanding));
                          }
                        }}
                        className="h-4 w-4 rounded border-[#681D1C]/30 accent-[#681D1C]"
                      />
                      <span>Pay full Amount</span>
                    </label>
                  )}
                </div>

                {paymentFormTab === 'advance' && (
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                      Advance Reference / Notes
                    </label>
                    <input
                      type="text"
                      value={pmAdvanceNote}
                      onChange={(e) => setPmAdvanceNote(e.target.value)}
                      placeholder="e.g. Monthly dairy security advance"
                      className="jevan-glass-subtle h-9.5 w-full rounded-lg px-3 text-xs text-[#1F1210] placeholder:text-[#A5A0A2] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Row 3: Reference File Dropzone */}
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                  Reference File
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#681D1C]/12 bg-[#FAF7F2] px-4 py-3.5">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#681D1C]/15 bg-white text-[#5A4B46]">
                      <FileUp className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      {pmRefFile ? (
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#15965B]">
                          <span className="truncate">{pmRefFile.name}</span>
                          <span className="text-[11px] text-[#7F6F69]">
                            ({pmRefFile.sizeLabel})
                          </span>
                          <button
                            type="button"
                            onClick={() => setPmRefFile(null)}
                            className="text-[#DC4545] hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-[#5A4B46]">
                          Attach the bill or payment receipt. Upload only png, jpeg, jpg,
                          gif or pdf file and File size should be less than 2MB.
                        </p>
                      )}
                    </div>
                  </div>

                  <label className="jevan-btn-glass inline-flex h-8.5 shrink-0 items-center rounded-lg px-4 text-xs font-semibold text-[#1F1210] cursor-pointer">
                    <span>Browse</span>
                    <input
                      type="file"
                      accept=".png,.jpeg,.jpg,.gif,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 2 * 1024 * 1024) {
                          onActionToast('File size must be less than 2MB.');
                          return;
                        }
                        setPmRefFile({
                          name: file.name,
                          sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                        });
                        onActionToast(`Attached receipt "${file.name}".`);
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Right Vendor Summary Card */}
            <aside className="lg:col-span-4 xl:col-span-3 jevan-card p-5 space-y-4">
              <div>
                <p className="text-[11px] font-medium text-[#7F6F69]">Vendor</p>
                <h3 className="mt-0.5 font-display text-sm font-bold text-[#1F1210]">
                  {pmVendor}
                </h3>
              </div>

              <div>
                <p className="text-xs font-medium text-[#5A4B46]">Total Outstanding</p>
                <p className="mt-1 font-display text-lg font-bold tabular-nums text-[#1F1210]">
                  ₹ {totalOutstanding.toFixed(3)}
                </p>
              </div>

              <div className="rounded-xl bg-[#F4F0EA]/90 p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5A4B46]">Amount Paid:</span>
                  <span className="font-semibold tabular-nums text-[#1F1210]">
                    {enteredAmt.toFixed(3)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5A4B46]">Amount used for Payments:</span>
                  <span className="font-semibold tabular-nums text-[#1F1210]">
                    {amountUsedForPayments.toFixed(3)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5A4B46]">Amount in Excess:</span>
                  <span className="font-semibold tabular-nums text-[#1F1210]">
                    {amountInExcess.toFixed(3)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#681D1C]/10">
                  <span className="font-medium text-[#3B2E2A]">
                    Balance After Payment:
                  </span>
                  <span className="font-bold tabular-nums text-[#1F1210]">
                    {balanceAfterPayment.toFixed(3)}
                  </span>
                </div>
              </div>
            </aside>
          </div>

          {/* Sticky Bottom Footer Bar */}
          <div className="sticky bottom-3 z-20 flex items-center justify-end gap-2.5 rounded-2xl border border-[#681D1C]/12 bg-[#FAF7F2]/95 px-5 py-3 shadow-md backdrop-blur-md">
            <button
              type="button"
              onClick={() => setPaymentFormOpen(false)}
              className="jevan-btn-glass h-9 rounded-xl px-5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="jevan-btn-primary h-9 rounded-xl px-5 text-xs font-semibold cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </form>
      );
    }

    return (
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-lg font-bold text-[#1F1210]">
            All Payments
          </h1>

          <div className="relative flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPaymentFormTab('bulk');
                setPaymentFormOpen(true);
              }}
              className="jevan-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentFormTab('advance');
                setPaymentFormOpen(true);
              }}
              className="jevan-btn-glass inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              <span>Record Vendor Advance</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setExportOpen((v) => !v)}
                className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#5A4B46]" />
                <span>Export</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
              </button>
              {exportOpen && (
                <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-44 rounded-xl p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setExportOpen(false);
                      downloadCsv(
                        'jevan-store-payments.csv',
                        ['Voucher No', 'Vendor', 'Type', 'Date', 'Ref Invoice', 'Amount'],
                        filteredPayments.map((p) => [
                          p.voucherNo,
                          p.vendor,
                          p.paymentType,
                          p.date,
                          p.refInvoice,
                          String(p.amount),
                        ])
                      );
                      onActionToast('Exported Payments CSV.');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-[#15965B]" />
                    <span>Export Excel (CSV)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="jevan-card overflow-hidden">
          <div className="flex flex-wrap items-end gap-3 border-b border-[#681D1C]/10 px-4 py-4">
            <div className="w-40">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Start Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#5A4B46]" />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="jevan-glass-subtle h-9 w-full rounded-lg pl-8 pr-2 text-xs text-[#1F1210] focus:outline-none"
                />
              </div>
            </div>

            <div className="w-40">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                End Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#5A4B46]" />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="jevan-glass-subtle h-9 w-full rounded-lg pl-8 pr-2 text-xs text-[#1F1210] focus:outline-none"
                />
              </div>
            </div>

            <div className="w-40">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Vendor Type
              </label>
              <select
                value={payVendorType}
                onChange={(e) => setPayVendorType(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="All">All</option>
                <option value="Vendor">Vendor</option>
                <option value="Supplier">Supplier</option>
              </select>
            </div>

            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Type
              </label>
              <select
                value={payType}
                onChange={(e) => setPayType(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="All">All</option>
                <option value="Bill Payment">Bill Payment</option>
                <option value="Advance Payment">Advance Payment</option>
                <option value="UPI / NEFT">UPI / NEFT</option>
                <option value="Cash">Cash</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => onActionToast('Applied payments filter.')}
              className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => {
                setStartDate('2026-12-04');
                setEndDate('2026-12-11');
                setPayVendorType('All');
                setPayType('All');
              }}
              className="jevan-btn-glass h-9 rounded-lg px-5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              Clear
            </button>
          </div>

          {filteredPayments.length === 0 ? (
            <EmptyDocumentIllustration label="Record Not Found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/70 font-bold text-[#1F1210]">
                    <th className="px-4 py-3">Voucher No.</th>
                    <th className="px-4 py-3">Vendor</th>
                    <th className="px-4 py-3">Payment Type</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Reference / Receipt</th>
                    <th className="px-4 py-3 text-right">Amount Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/8">
                  {filteredPayments.map((pay) => (
                    <tr key={pay.id} className="hover:bg-[#FAF7F2]/80">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#681D1C]">
                        {pay.voucherNo}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#1F1210]">
                        {pay.vendor}
                      </td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">{pay.paymentType}</td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">{pay.date}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#5A4B46]">
                        {pay.refInvoice}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-[#15965B]">
                        {formatINR(pay.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== PURCHASE BILLS / PO / DEBIT NOTES (Screenshot 1 Layout) ====================
  const isBills = route === 'store-purchase-bills';
  const isPO = route === 'store-purchase-order';
  const isDN = route === 'store-debit-notes';

  const heading = isBills
    ? 'Purchase Bills List'
    : isPO
    ? 'Purchase Order List'
    : 'Debit Notes List';

  const numberLabel = isBills
    ? 'Invoice No.'
    : isPO
    ? 'PO No.'
    : 'Debit Note No.';

  const activeNumberQuery = isBills
    ? billInvoiceQuery
    : isPO
    ? poNumberQuery
    : dnQuery;

  const setActiveNumberQuery = (val: string) => {
    if (isBills) setBillInvoiceQuery(val);
    else if (isPO) setPoNumberQuery(val);
    else setDnQuery(val);
  };

  const activeFromFilter = isBills
    ? billFromFilter
    : isPO
    ? poVendorFilter
    : dnVendorFilter;

  const setActiveFromFilter = (val: string) => {
    if (isBills) setBillFromFilter(val);
    else if (isPO) setPoVendorFilter(val);
    else setDnVendorFilter(val);
  };

  const activeStatusFilter = isBills
    ? billStatusFilter
    : isPO
    ? poStatusFilter
    : dnStatusFilter;

  const setActiveStatusFilter = (val: string) => {
    if (isBills) setBillStatusFilter(val);
    else if (isPO) setPoStatusFilter(val);
    else setDnStatusFilter(val);
  };

  const handleClearFilters = () => {
    setStartDate('2026-12-04');
    setEndDate('2026-12-11');
    setActiveFromFilter('All');
    setActiveNumberQuery('');
    setActiveStatusFilter('All');
    setBillSearchApplied(false);
  };

  return (
    <div className="space-y-3.5">
      {/* Header Row matching Screenshot 1 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-lg font-bold text-[#1F1210]">{heading}</h1>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#5A4B46]" />
              <span>Export</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
            </button>

            {exportOpen && (
              <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-48 rounded-xl p-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    if (isBills) {
                      downloadCsv(
                        'jevan-purchase-bills.csv',
                        ['Bill No', 'Vendor', 'Date', 'Items', 'Amount', 'Status'],
                        filteredBills.map((b) => [
                          b.billNo,
                          b.vendor,
                          b.date,
                          b.itemsSummary,
                          String(b.amount),
                          b.paymentStatus,
                        ])
                      );
                    } else if (isPO) {
                      downloadCsv(
                        'jevan-purchase-orders.csv',
                        ['PO No', 'Vendor', 'Date', 'Expected', 'Amount', 'Status'],
                        filteredPOs.map((po) => [
                          po.poNo,
                          po.vendor,
                          po.date,
                          po.expectedDate,
                          String(po.amount),
                          po.status,
                        ])
                      );
                    } else {
                      downloadCsv(
                        'jevan-debit-notes.csv',
                        ['Note No', 'Vendor', 'Ref Bill', 'Date', 'Reason', 'Amount', 'Status'],
                        filteredDebitNotes.map((dn) => [
                          dn.noteNo,
                          dn.vendor,
                          dn.refBillNo,
                          dn.date,
                          dn.reason,
                          String(dn.amount),
                          dn.status,
                        ])
                      );
                    }
                    onActionToast(`Exported ${heading} CSV.`);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#15965B]" />
                  <span>Export Excel (CSV)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    if (isBills) setBillModalOpen(true);
                    else if (isPO) setPoModalOpen(true);
                    else setDnModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#681D1C] hover:bg-[#F7EAE0]/70 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {isBills
                      ? 'Add Purchase Bill'
                      : isPO
                      ? 'Create Purchase Order'
                      : 'Create Debit Note'}
                  </span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (isBills) setBillModalOpen(true);
              else if (isPO) setPoModalOpen(true);
              else setDnModalOpen(true);
            }}
            title={
              isBills
                ? 'New Purchase Bill / Configure'
                : isPO
                ? 'New Purchase Order'
                : 'New Debit Note'
            }
            className="jevan-btn-glass inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#1F1210] cursor-pointer"
          >
            <FileCog className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Filter Bar + Table/Empty Container Card matching Screenshot 1 */}
      <div className="jevan-card overflow-hidden">
        <div className="border-b border-[#681D1C]/10 px-4 py-4 space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-40">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Start Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#5A4B46]" />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="jevan-glass-subtle h-9 w-full rounded-lg pl-8 pr-2 text-xs text-[#1F1210] focus:outline-none"
                />
              </div>
            </div>

            <div className="w-40">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                End Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#5A4B46]" />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="jevan-glass-subtle h-9 w-full rounded-lg pl-8 pr-2 text-xs text-[#1F1210] focus:outline-none"
                />
              </div>
            </div>

            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                From
              </label>
              <select
                value={activeFromFilter}
                onChange={(e) => setActiveFromFilter(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="All">All</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.name}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                {numberLabel}
              </label>
              <input
                type="text"
                value={activeNumberQuery}
                onChange={(e) => setActiveNumberQuery(e.target.value)}
                placeholder=""
                className="jevan-glass-subtle h-9 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none focus:ring-1 focus:ring-[#681D1C]/40"
              />
            </div>

            <button
              type="button"
              onClick={() => setMoreFiltersOpen((v) => !v)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold cursor-pointer ${
                moreFiltersOpen
                  ? 'bg-[#681D1C]/10 border border-[#681D1C]/30 text-[#681D1C]'
                  : 'jevan-btn-glass text-[#1F1210]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>More Filters</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setBillSearchApplied(true);
                onActionToast(`Filtered ${heading}.`);
              }}
              className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
            >
              Search
            </button>

            <button
              type="button"
              onClick={handleClearFilters}
              className="jevan-btn-glass h-9 rounded-lg px-5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              Clear
            </button>
          </div>

          {moreFiltersOpen && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#681D1C]/8">
              <div className="w-44">
                <label className="mb-1 block text-[11px] font-bold text-[#5A4B46]">
                  Status
                </label>
                <select
                  value={activeStatusFilter}
                  onChange={(e) => setActiveStatusFilter(e.target.value)}
                  className="jevan-btn-glass h-8.5 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                >
                  <option value="All">All Statuses</option>
                  {isBills && (
                    <>
                      <option value="Paid">Paid</option>
                      <option value="Pending">Pending</option>
                      <option value="Partial">Partial</option>
                    </>
                  )}
                  {isPO && (
                    <>
                      <option value="Pending Approval">Pending Approval</option>
                      <option value="Approved">Approved</option>
                      <option value="Partially Received">Partially Received</option>
                      <option value="Received">Received</option>
                    </>
                  )}
                  {isDN && (
                    <>
                      <option value="Open">Open</option>
                      <option value="Adjusted">Adjusted</option>
                      <option value="Settled">Settled</option>
                    </>
                  )}
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (isBills) setBillModalOpen(true);
                  else if (isPO) setPoModalOpen(true);
                  else setDnModalOpen(true);
                }}
                className="jevan-btn-primary mt-4 inline-flex h-8.5 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {isBills ? 'Add Bill' : isPO ? 'New PO' : 'New Debit Note'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Table / Empty State Body */}
        {isBills &&
          (filteredBills.length === 0 ? (
            <EmptyDocumentIllustration label="No Purchase Found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/70 font-bold text-[#1F1210]">
                    <th className="px-4 py-3">Invoice No.</th>
                    <th className="px-4 py-3">Vendor</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/8">
                  {filteredBills.map((b) => (
                    <tr key={b.id} className="hover:bg-[#FAF7F2]/80">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#681D1C]">
                        {b.billNo}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#1F1210]">
                        {b.vendor}
                      </td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">{b.date}</td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">{b.itemsSummary}</td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-[#1F1210]">
                        {formatINR(b.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            b.paymentStatus === 'Paid'
                              ? 'bg-[#E6F6EE] text-[#15965B]'
                              : b.paymentStatus === 'Pending'
                              ? 'bg-[#FEE2E2] text-[#DC4545]'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {b.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {isPO &&
          (filteredPOs.length === 0 ? (
            <EmptyDocumentIllustration label="No Purchase Order Found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/70 font-bold text-[#1F1210]">
                    <th className="px-4 py-3">PO No.</th>
                    <th className="px-4 py-3">Vendor</th>
                    <th className="px-4 py-3">Order Date</th>
                    <th className="px-4 py-3">Expected Delivery</th>
                    <th className="px-4 py-3">Items Summary</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/8">
                  {filteredPOs.map((po) => (
                    <tr key={po.id} className="hover:bg-[#FAF7F2]/80">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#681D1C]">
                        {po.poNo}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#1F1210]">
                        {po.vendor}
                      </td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">{po.date}</td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">{po.expectedDate}</td>
                      <td className="px-4 py-3.5 text-[#5A4B46] max-w-[240px] truncate">
                        {po.itemsSummary}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-[#1F1210]">
                        {formatINR(po.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            po.status === 'Approved' || po.status === 'Received'
                              ? 'bg-[#E6F6EE] text-[#15965B]'
                              : po.status === 'Pending Approval'
                              ? 'bg-[#FEF3C7] text-[#B45309]'
                              : 'bg-[#F7EAE0] text-[#681D1C]'
                          }`}
                        >
                          {po.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {po.status === 'Pending Approval' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setPurchaseOrders((prev) =>
                                prev.map((row) =>
                                  row.id === po.id ? { ...row, status: 'Approved' } : row
                                )
                              );
                              onActionToast(`Approved ${po.poNo}.`);
                            }}
                            className="rounded-lg border border-[#15965B]/40 bg-[#E6F6EE] px-2.5 py-1 text-[11px] font-semibold text-[#15965B] hover:bg-[#15965B] hover:text-white cursor-pointer"
                          >
                            Approve
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#7F6F69]">Verified</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {isDN &&
          (filteredDebitNotes.length === 0 ? (
            <EmptyDocumentIllustration label="No Debit Note Found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/70 font-bold text-[#1F1210]">
                    <th className="px-4 py-3">Debit Note No.</th>
                    <th className="px-4 py-3">Vendor</th>
                    <th className="px-4 py-3">Ref Bill No.</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3 text-right">Credit Amount</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/8">
                  {filteredDebitNotes.map((dn) => (
                    <tr key={dn.id} className="hover:bg-[#FAF7F2]/80">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#681D1C]">
                        {dn.noteNo}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#1F1210]">
                        {dn.vendor}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#5A4B46]">
                        {dn.refBillNo}
                      </td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">{dn.date}</td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">{dn.reason}</td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-[#1F1210]">
                        {formatINR(dn.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            dn.status === 'Adjusted' || dn.status === 'Settled'
                              ? 'bg-[#E6F6EE] text-[#15965B]'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {dn.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
      </div>

      {/* Add Purchase Bill Modal */}
      {billModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setBillModalOpen(false)}
        >
          <div
            className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
              <h3 className="font-display text-base font-bold text-[#1F1210]">
                New Purchase Bill
              </h3>
              <button
                type="button"
                onClick={() => setBillModalOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateBill} className="p-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Invoice No.
                  </label>
                  <input
                    required
                    type="text"
                    value={newBillNo}
                    onChange={(e) => setNewBillNo(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Amount (₹)
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={newBillAmount}
                    onChange={(e) => setNewBillAmount(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  Vendor
                </label>
                <select
                  value={newBillVendor}
                  onChange={(e) => setNewBillVendor(e.target.value)}
                  className="jevan-btn-glass h-9.5 w-full rounded-xl px-2.5 text-xs font-medium"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  Items Summary
                </label>
                <input
                  required
                  type="text"
                  value={newBillItems}
                  onChange={(e) => setNewBillItems(e.target.value)}
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBillModalOpen(false)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Save Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Purchase Order Modal */}
      {poModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setPoModalOpen(false)}
        >
          <div
            className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
              <h3 className="font-display text-base font-bold text-[#1F1210]">
                Create Purchase Order
              </h3>
              <button
                type="button"
                onClick={() => setPoModalOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePO} className="p-5 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  Vendor
                </label>
                <select
                  value={newPoVendor}
                  onChange={(e) => setNewPoVendor(e.target.value)}
                  className="jevan-btn-glass h-9.5 w-full rounded-xl px-2.5 text-xs font-medium"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  Items Summary
                </label>
                <input
                  required
                  type="text"
                  value={newPoItems}
                  onChange={(e) => setNewPoItems(e.target.value)}
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  Estimated Amount (₹)
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  value={newPoAmount}
                  onChange={(e) => setNewPoAmount(e.target.value)}
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPoModalOpen(false)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Create PO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Debit Note Modal */}
      {dnModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setDnModalOpen(false)}
        >
          <div
            className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
              <h3 className="font-display text-base font-bold text-[#1F1210]">
                Create Debit Note
              </h3>
              <button
                type="button"
                onClick={() => setDnModalOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateDebitNote} className="p-5 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  Vendor
                </label>
                <select
                  value={newDnVendor}
                  onChange={(e) => setNewDnVendor(e.target.value)}
                  className="jevan-btn-glass h-9.5 w-full rounded-xl px-2.5 text-xs font-medium"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Ref Invoice No.
                  </label>
                  <input
                    required
                    type="text"
                    value={newDnBill}
                    onChange={(e) => setNewDnBill(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Amount (₹)
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={newDnAmount}
                    onChange={(e) => setNewDnAmount(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  Reason
                </label>
                <input
                  required
                  type="text"
                  value={newDnReason}
                  onChange={(e) => setNewDnReason(e.target.value)}
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDnModalOpen(false)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Save Debit Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
