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
  Info,
  Link2,
  MoreVertical,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  INITIAL_STORE_CUSTOMERS,
  StoreCustomer,
  StorePaymentRecord,
  StoreSalesDocRecord,
  StoreWastageRecord,
} from '../data/jevanStoreData';
import { formatINR } from '../utils/format';

export type SalesReceivablesRoute =
  | 'store-sales-invoices'
  | 'store-transfer-challan'
  | 'store-wastage'
  | 'store-credit-notes'
  | 'store-customers'
  | 'store-payment-received';

interface SalesReceivablesViewProps {
  route: SalesReceivablesRoute;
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
    ...rows.map((r) =>
      r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const SalesReceivablesView: React.FC<SalesReceivablesViewProps> = ({
  route,
  onActionToast,
}) => {
  // Common filters
  const [startDate, setStartDate] = useState('2026-12-04');
  const [endDate, setEndDate] = useState('2026-12-11');
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [openActionRowId, setOpenActionRowId] = useState<string | null>(null);

  // Customers state (matches Screenshot 4)
  const [customers, setCustomers] = useState<StoreCustomer[]>(INITIAL_STORE_CUSTOMERS);
  const [custFromFilter, setCustFromFilter] = useState('Customer');
  const [custNameQuery, setCustNameQuery] = useState('');
  const [custCompanyQuery, setCustCompanyQuery] = useState('');
  const [appliedCustFilter, setAppliedCustFilter] = useState({
    from: 'Customer',
    name: '',
    company: '',
  });
  const [custModalOpen, setCustModalOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustCompany, setNewCustCompany] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');

  // Shared Sales Invoices / Transfer Challan / Credit Notes state
  const [salesDocs, setSalesDocs] = useState<
    Record<'store-sales-invoices' | 'store-transfer-challan' | 'store-credit-notes', StoreSalesDocRecord[]>
  >({
    'store-sales-invoices': [],
    'store-transfer-challan': [],
    'store-credit-notes': [],
  });
  const [docToFilter, setDocToFilter] = useState('All');
  const [docNumberQuery, setDocNumberQuery] = useState('');
  const [docStatusFilter, setDocStatusFilter] = useState('All');
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [newDocNo, setNewDocNo] = useState('');
  const [newDocCustomer, setNewDocCustomer] = useState('Ashirwad Traders');
  const [newDocItems, setNewDocItems] = useState('Kitchen Stock Supply');
  const [newDocAmount, setNewDocAmount] = useState('4500');

  // Wastage state (matches Screenshot 3 - starts empty like reference, with Record Wastage modal)
  const [wastageRecords, setWastageRecords] = useState<StoreWastageRecord[]>([]);
  const [wasteStatusFilter, setWasteStatusFilter] = useState('All');
  const [wasteCategoryFilter, setWasteCategoryFilter] = useState('All');
  const [wasteViewMode, setWasteViewMode] = useState('Date wise');
  const [wasteModalOpen, setWasteModalOpen] = useState(false);
  const [wasteItem, setWasteItem] = useState('Fresh Malai Paneer');
  const [wasteQty, setWasteQty] = useState('0.50 kg');
  const [wasteReason, setWasteReason] =
    useState<StoreWastageRecord['reason']>('Prep Waste');
  const [wasteLoss, setWasteLoss] = useState('180');

  // Payment Received state (matches Screenshot 5 + Customer Payment Received form)
  const [receivedPayments, setReceivedPayments] = useState<StorePaymentRecord[]>([]);
  const [recCustType, setRecCustType] = useState('All');
  const [recPayType, setRecPayType] = useState('All');
  const [recFormOpen, setRecFormOpen] = useState(false);
  const [recFormTab, setRecFormTab] = useState<'bulk' | 'advance'>('bulk');
  const [prCustomerType, setPrCustomerType] = useState<'Customer' | 'Outlet Kitchen'>('Customer');
  const [prCustomer, setPrCustomer] = useState('Ashirwad Traders');
  const [prNextNo, setPrNextNo] = useState(1);
  const [prDate, setPrDate] = useState('2026-12-11');
  const [prMode, setPrMode] = useState<StorePaymentRecord['paymentType']>('Cash');
  const [prAmount, setPrAmount] = useState('');
  const [prFullAmount, setPrFullAmount] = useState(false);
  const [prAdvanceNote, setPrAdvanceNote] = useState('');
  const [prRefFile, setPrRefFile] = useState<{ name: string; sizeLabel: string } | null>(
    null
  );

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (appliedCustFilter.from !== 'All' && c.customerType !== appliedCustFilter.from) {
        return false;
      }
      if (
        appliedCustFilter.name.trim() &&
        !c.name.toLowerCase().includes(appliedCustFilter.name.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        appliedCustFilter.company.trim() &&
        !c.company.toLowerCase().includes(appliedCustFilter.company.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [customers, appliedCustFilter]);

  const filteredReceivedPayments = useMemo(() => {
    return receivedPayments.filter((p) => {
      if (recCustType !== 'All' && p.vendorType !== recCustType) return false;
      if (recPayType !== 'All' && p.paymentType !== recPayType) return false;
      return true;
    });
  }, [receivedPayments, recCustType, recPayType]);

  const selectedCustomerObj = useMemo(
    () => customers.find((c) => c.name === prCustomer) || customers[0],
    [customers, prCustomer]
  );

  // ==================== 1. CUSTOMERS MANAGEMENT (Screenshot 4) ====================
  if (route === 'store-customers') {
    const handleAddCustomer = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newCustName.trim()) return;
      const created: StoreCustomer = {
        id: `cust-${Date.now()}`,
        name: newCustName.trim(),
        company: newCustCompany.trim() || newCustName.trim(),
        customerType: 'Customer',
        phone: newCustPhone.trim(),
        mappingStatus: 'Unmapped',
        hasLinkBadge: true,
        receivables: 0,
        unusedCredits: 0,
      };
      setCustomers((prev) => [created, ...prev]);
      setNewCustName('');
      setNewCustCompany('');
      setNewCustPhone('');
      setCustModalOpen(false);
      onActionToast(`Added customer ${created.name}.`);
    };

    return (
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-lg font-bold text-[#1F1210]">
            Customers Management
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
                    setCustModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#681D1C] hover:bg-[#F7EAE0]/70 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add New Customer</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilesOpen(false);
                    downloadCsv(
                      'jevan-store-customers.csv',
                      ['Name', 'Company', 'Phone', 'Mapping Status', 'Receivables', 'Unused Credits'],
                      filteredCustomers.map((c) => [
                        c.name,
                        c.company,
                        c.phone || '-',
                        c.mappingStatus,
                        c.receivables.toFixed(3),
                        c.unusedCredits.toFixed(3),
                      ])
                    );
                    onActionToast('Exported Customers CSV.');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#15965B]" />
                  <span>Export Customers CSV</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="jevan-card overflow-visible">
          <div className="flex flex-wrap items-end gap-3 border-b border-[#681D1C]/10 px-4 py-4">
            <div className="w-40">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                From
              </label>
              <select
                value={custFromFilter}
                onChange={(e) => setCustFromFilter(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="Customer">Customer</option>
                <option value="Outlet Kitchen">Outlet Kitchen</option>
                <option value="All">All</option>
              </select>
            </div>

            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Name
              </label>
              <input
                type="text"
                value={custNameQuery}
                onChange={(e) => setCustNameQuery(e.target.value)}
                className="jevan-glass-subtle h-9 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none focus:ring-1 focus:ring-[#681D1C]/40"
              />
            </div>

            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Company
              </label>
              <input
                type="text"
                value={custCompanyQuery}
                onChange={(e) => setCustCompanyQuery(e.target.value)}
                className="jevan-glass-subtle h-9 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none focus:ring-1 focus:ring-[#681D1C]/40"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setAppliedCustFilter({
                  from: custFromFilter,
                  name: custNameQuery,
                  company: custCompanyQuery,
                })
              }
              className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => {
                setCustFromFilter('Customer');
                setCustNameQuery('');
                setCustCompanyQuery('');
                setAppliedCustFilter({ from: 'Customer', name: '', company: '' });
              }}
              className="jevan-btn-glass h-9 rounded-lg px-5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              Clear
            </button>
          </div>

          {filteredCustomers.length === 0 ? (
            <EmptyDocumentIllustration label="No Customers Found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/70 font-bold text-[#1F1210]">
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Mapping Status</th>
                    <th className="px-4 py-3">Receivables</th>
                    <th className="px-4 py-3">Unused Credits</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/8">
                  {filteredCustomers.map((cust) => (
                    <tr key={cust.id} className="hover:bg-[#FAF7F2]/80">
                      <td className="px-4 py-3.5 font-medium text-[#1F1210]">
                        {cust.name}
                      </td>
                      <td className="px-4 py-3.5 text-[#3B2E2A]">
                        <span className="inline-flex items-center gap-1.5">
                          <span>{cust.company}</span>
                          {cust.hasLinkBadge && (
                            <Link2 className="h-3.5 w-3.5 text-[#DC4545]" />
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-[#3B2E2A]">
                        {cust.phone}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`text-xs font-medium ${
                            cust.mappingStatus === 'Mapped'
                              ? 'text-[#15965B]'
                              : 'text-[#3B2E2A]'
                          }`}
                        >
                          {cust.mappingStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">
                        <button
                          type="button"
                          onClick={() =>
                            onActionToast(
                              `${cust.name} receivables: ₹${cust.receivables.toFixed(2)}`
                            )
                          }
                          className="font-medium text-[#681D1C] underline decoration-[#681D1C]/50 underline-offset-2 cursor-pointer"
                        >
                          {cust.receivables.toFixed(3)}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">
                        <button
                          type="button"
                          onClick={() =>
                            onActionToast(
                              `${cust.name} unused credits: ₹${cust.unusedCredits.toFixed(2)}`
                            )
                          }
                          className="font-medium text-[#681D1C] underline decoration-[#681D1C]/50 underline-offset-2 cursor-pointer"
                        >
                          {cust.unusedCredits.toFixed(3)}
                        </button>
                      </td>
                      <td className="relative px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenActionRowId((cur) =>
                              cur === cust.id ? null : cust.id
                            )
                          }
                          className="jevan-btn-glass inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5A4B46] cursor-pointer"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                        {openActionRowId === cust.id && (
                          <div className="jevan-glass-popover absolute right-4 top-11 z-30 w-40 rounded-xl p-1.5 text-left shadow-lg">
                            <button
                              type="button"
                              onClick={() => {
                                setCustomers((prev) =>
                                  prev.map((row) =>
                                    row.id === cust.id
                                      ? {
                                          ...row,
                                          mappingStatus:
                                            row.mappingStatus === 'Mapped'
                                              ? 'Unmapped'
                                              : 'Mapped',
                                        }
                                      : row
                                  )
                                );
                                setOpenActionRowId(null);
                                onActionToast('Updated customer mapping status.');
                              }}
                              className="w-full rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                            >
                              {cust.mappingStatus === 'Mapped'
                                ? 'Unmap Customer'
                                : 'Map Customer'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenActionRowId(null);
                                onActionToast(`Opened statement for ${cust.name}.`);
                              }}
                              className="w-full rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                            >
                              View Statement
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="border-t border-[#681D1C]/10 bg-[#F4F0EA]/60 px-4 py-3 text-xs font-semibold text-[#1F1210]">
                Showing 1 to {filteredCustomers.length} of {filteredCustomers.length}{' '}
                records
              </div>
            </div>
          )}
        </div>

        {/* Add Customer Modal */}
        {custModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
            onClick={() => setCustModalOpen(false)}
          >
            <div
              className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Add New Customer
                </h3>
                <button
                  type="button"
                  onClick={() => setCustModalOpen(false)}
                  className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleAddCustomer} className="p-5 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Customer Name
                  </label>
                  <input
                    required
                    type="text"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    placeholder="e.g. Indore Central Kitchen"
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Company Name
                  </label>
                  <input
                    type="text"
                    value={newCustCompany}
                    onChange={(e) => setNewCustCompany(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCustModalOpen(false)}
                    className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Save Customer
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== 2. WASTAGE LIST (Screenshot 3) ====================
  if (route === 'store-wastage') {
    const handleAddWastage = (e: React.FormEvent) => {
      e.preventDefault();
      const entry: StoreWastageRecord = {
        id: `wst-${Date.now()}`,
        date: '11 Dec 2026',
        ingredient: wasteItem,
        quantity: wasteQty,
        reason: wasteReason,
        staff: 'Riya Sharma',
        lossAmount: Number(wasteLoss) || 0,
      };
      setWastageRecords((prev) => [entry, ...prev]);
      setWasteModalOpen(false);
      onActionToast(`Recorded wastage for ${wasteItem}.`);
    };

    return (
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-lg font-bold text-[#1F1210]">
            Wastage List
          </h1>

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
                <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-44 rounded-xl p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setExportOpen(false);
                      downloadCsv(
                        'jevan-store-wastage.csv',
                        ['Date', 'Ingredient', 'Quantity', 'Reason', 'Staff', 'Loss'],
                        wastageRecords.map((w) => [
                          w.date,
                          w.ingredient,
                          w.quantity,
                          w.reason,
                          w.staff,
                          String(w.lossAmount),
                        ])
                      );
                      onActionToast('Exported Wastage CSV.');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-[#15965B]" />
                    <span>Export Excel (CSV)</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setWasteModalOpen(true)}
              title="Record Wastage"
              className="jevan-btn-glass inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#1F1210] cursor-pointer"
            >
              <FileCog className="h-4 w-4" />
            </button>
          </div>
        </div>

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

              <div className="w-40">
                <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                  Status
                </label>
                <select
                  value={wasteStatusFilter}
                  onChange={(e) => setWasteStatusFilter(e.target.value)}
                  className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                >
                  <option value="All">All</option>
                  <option value="Approved">Approved</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

              <div className="w-40">
                <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                  Category
                </label>
                <select
                  value={wasteCategoryFilter}
                  onChange={(e) => setWasteCategoryFilter(e.target.value)}
                  className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                >
                  <option value="All">All</option>
                  <option value="Dairy & Paneer">Dairy &amp; Paneer</option>
                  <option value="Vegetables & Produce">Vegetables &amp; Produce</option>
                  <option value="Grains & Flours">Grains &amp; Flours</option>
                </select>
              </div>

              <div className="w-40">
                <label className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#1F1210]">
                  <span>View</span>
                  <Info className="h-3.5 w-3.5 text-[#5A4B46]" />
                </label>
                <select
                  value={wasteViewMode}
                  onChange={(e) => setWasteViewMode(e.target.value)}
                  className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                >
                  <option value="Date wise">Date wise</option>
                  <option value="Item wise">Item wise</option>
                  <option value="Reason wise">Reason wise</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onActionToast(`Filtered Wastage List (${wasteViewMode}).`)}
                className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => {
                  setStartDate('2026-12-04');
                  setEndDate('2026-12-11');
                  setWasteStatusFilter('All');
                  setWasteCategoryFilter('All');
                  setWasteViewMode('Date wise');
                }}
                className="jevan-btn-glass h-9 rounded-lg px-5 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setWasteModalOpen(true)}
                className="jevan-btn-primary ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Record Wastage</span>
              </button>
            </div>
          </div>

          {wastageRecords.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EFECE6] text-[#3B2E2A]">
                <Search className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#1F1210]">
                No Record Found
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#7F6F69]">
                We could not find what you searched for Try searching again
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/70 font-bold text-[#1F1210]">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Ingredient</th>
                    <th className="px-4 py-3">Quantity</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Recorded By</th>
                    <th className="px-4 py-3 text-right">Financial Loss</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/8">
                  {wastageRecords.map((w) => (
                    <tr key={w.id} className="hover:bg-[#FAF7F2]/80">
                      <td className="px-4 py-3.5 text-[#5A4B46]">{w.date}</td>
                      <td className="px-4 py-3.5 font-semibold text-[#1F1210]">
                        {w.ingredient}
                      </td>
                      <td className="px-4 py-3.5">{w.quantity}</td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-[11px] font-semibold text-[#DC4545]">
                          {w.reason}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">{w.staff}</td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-[#DC4545]">
                        {formatINR(w.lossAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Record Wastage Modal */}
        {wasteModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
            onClick={() => setWasteModalOpen(false)}
          >
            <div
              className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Record Stock Wastage
                </h3>
                <button
                  type="button"
                  onClick={() => setWasteModalOpen(false)}
                  className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleAddWastage} className="p-5 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Ingredient
                  </label>
                  <input
                    required
                    type="text"
                    value={wasteItem}
                    onChange={(e) => setWasteItem(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                      Quantity Wasted
                    </label>
                    <input
                      required
                      type="text"
                      value={wasteQty}
                      onChange={(e) => setWasteQty(e.target.value)}
                      className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                      Reason
                    </label>
                    <select
                      value={wasteReason}
                      onChange={(e) =>
                        setWasteReason(e.target.value as StoreWastageRecord['reason'])
                      }
                      className="jevan-btn-glass h-9.5 w-full rounded-xl px-2.5 text-xs font-medium"
                    >
                      <option value="Prep Waste">Prep Waste</option>
                      <option value="Spoiled">Spoiled</option>
                      <option value="Expired">Expired</option>
                      <option value="Damaged">Damaged</option>
                      <option value="Overproduction">Overproduction</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Estimated Loss (₹)
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={wasteLoss}
                    onChange={(e) => setWasteLoss(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setWasteModalOpen(false)}
                    className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Save Wastage
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== 3. PAYMENT RECEIVED (Screenshot 5 + Form) ====================
  if (route === 'store-payment-received') {
    const handleSavePaymentReceived = (e: React.FormEvent) => {
      e.preventDefault();
      const numericAmount = parseFloat(prAmount || '0');
      if (Number.isNaN(numericAmount) || numericAmount <= 0) {
        onActionToast('Please enter a valid payment amount greater than 0.');
        return;
      }

      const receivable = selectedCustomerObj?.receivables ?? 0;
      const usedForInvoices =
        recFormTab === 'bulk' ? Math.min(numericAmount, receivable) : 0;
      const excessAmount =
        recFormTab === 'bulk'
          ? Math.max(0, numericAmount - receivable)
          : numericAmount;

      const created: StorePaymentRecord = {
        id: `prec-${Date.now()}`,
        voucherNo: `REC-${prNextNo}`,
        vendor: prCustomer,
        vendorType: prCustomerType,
        paymentType:
          recFormTab === 'advance' ? 'Advance Payment' : prMode,
        date: prDate,
        refInvoice:
          recFormTab === 'advance'
            ? prAdvanceNote.trim() || 'Customer Advance'
            : prRefFile?.name || 'Invoice Settlement',
        amount: numericAmount,
      };

      setReceivedPayments((prev) => [created, ...prev]);
      setCustomers((prev) =>
        prev.map((c) =>
          c.name === prCustomer
            ? {
                ...c,
                receivables: Math.max(0, c.receivables - usedForInvoices),
                unusedCredits: c.unusedCredits + excessAmount,
              }
            : c
        )
      );
      setPrNextNo((n) => n + 1);
      setPrAmount('');
      setPrFullAmount(false);
      setPrAdvanceNote('');
      setPrRefFile(null);
      setRecFormOpen(false);
      onActionToast(
        `Recorded ${
          recFormTab === 'advance' ? 'Customer Advance' : 'Payment Received'
        } #${prNextNo} (${formatINR(numericAmount)}).`
      );
    };

    if (recFormOpen) {
      const totalReceivable = selectedCustomerObj?.receivables ?? 0;
      const enteredAmt = Math.max(0, parseFloat(prAmount || '0') || 0);
      const amountUsed =
        recFormTab === 'bulk' ? Math.min(enteredAmt, totalReceivable) : 0;
      const excessAmt =
        recFormTab === 'bulk'
          ? Math.max(0, enteredAmt - totalReceivable)
          : enteredAmt;
      const balanceAfter = Math.max(0, totalReceivable - amountUsed);

      return (
        <form onSubmit={handleSavePaymentReceived} className="space-y-4 pb-14">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setRecFormOpen(false)}
              className="jevan-btn-glass inline-flex h-8.5 w-8.5 items-center justify-center rounded-xl text-[#1F1210] cursor-pointer"
              title="Back to All Payments"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <h1 className="font-display text-lg font-bold text-[#1F1210]">
              Payment Received
            </h1>
          </div>

          <div className="flex items-center gap-6 border-b border-[#681D1C]/12">
            <button
              type="button"
              onClick={() => setRecFormTab('bulk')}
              className={`pb-2.5 text-xs sm:text-[13px] font-semibold border-b-2 -mb-px cursor-pointer ${
                recFormTab === 'bulk'
                  ? 'border-[#681D1C] text-[#1F1210]'
                  : 'border-transparent text-[#7F6F69] hover:text-[#1F1210]'
              }`}
            >
              Bulk Invoice Payment
            </button>
            <button
              type="button"
              onClick={() => {
                setRecFormTab('advance');
                setPrFullAmount(false);
              }}
              className={`pb-2.5 text-xs sm:text-[13px] font-semibold border-b-2 -mb-px cursor-pointer ${
                recFormTab === 'advance'
                  ? 'border-[#681D1C] text-[#1F1210]'
                  : 'border-transparent text-[#7F6F69] hover:text-[#1F1210]'
              }`}
            >
              Record Customer Advance
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-8 xl:col-span-9 jevan-card p-5 space-y-5">
              <h2 className="font-display text-sm font-bold text-[#1F1210]">
                Payment Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                    Customer Type <span className="text-[#DC4545]">*</span>
                  </label>
                  <select
                    value={prCustomerType}
                    onChange={(e) =>
                      setPrCustomerType(e.target.value as 'Customer' | 'Outlet Kitchen')
                    }
                    className="jevan-btn-glass h-9.5 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                  >
                    <option value="Customer">Customer</option>
                    <option value="Outlet Kitchen">Outlet Kitchen</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                    Customer <span className="text-[#DC4545]">*</span>
                  </label>
                  <select
                    value={prCustomer}
                    onChange={(e) => setPrCustomer(e.target.value)}
                    className="jevan-btn-glass h-9.5 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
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
                    value={prNextNo}
                    className="h-9.5 w-full rounded-lg border border-[#681D1C]/12 bg-[#EFECE6] px-3 text-xs font-semibold text-[#5A4B46]"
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
                      value={prDate}
                      onChange={(e) => setPrDate(e.target.value)}
                      className="jevan-glass-subtle h-9.5 w-full rounded-lg pl-8 pr-2 text-xs text-[#1F1210] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                    Payment Mode <span className="text-[#DC4545]">*</span>
                  </label>
                  <select
                    value={prMode}
                    onChange={(e) =>
                      setPrMode(e.target.value as StorePaymentRecord['paymentType'])
                    }
                    className="jevan-btn-glass h-9.5 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI / NEFT">UPI / NEFT</option>
                    <option value="Bill Payment">Bank Transfer</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                    {recFormTab === 'advance'
                      ? 'Advance Amount (₹)'
                      : 'Enter Amount (₹)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={prAmount}
                    onChange={(e) => {
                      setPrAmount(e.target.value);
                      setPrFullAmount(false);
                    }}
                    placeholder="Enter amount..."
                    className="jevan-glass-subtle h-9.5 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none"
                  />
                  {recFormTab === 'bulk' && (
                    <label className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-[#1F1210] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prFullAmount}
                        onChange={(e) => {
                          setPrFullAmount(e.target.checked);
                          if (e.target.checked) setPrAmount(String(totalReceivable));
                        }}
                        className="h-4 w-4 rounded accent-[#681D1C]"
                      />
                      <span>Receive full Amount</span>
                    </label>
                  )}
                </div>

                {recFormTab === 'advance' && (
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                      Advance Reference / Notes
                    </label>
                    <input
                      type="text"
                      value={prAdvanceNote}
                      onChange={(e) => setPrAdvanceNote(e.target.value)}
                      placeholder="e.g. Monthly dispatch retainer"
                      className="jevan-glass-subtle h-9.5 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                  Reference File
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#681D1C]/12 bg-[#FAF7F2] px-4 py-3.5">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#681D1C]/15 bg-white text-[#5A4B46]">
                      <FileUp className="h-4 w-4" />
                    </div>
                    <p className="text-xs text-[#5A4B46] truncate">
                      {prRefFile
                        ? `${prRefFile.name} (${prRefFile.sizeLabel})`
                        : 'Attach the invoice or payment receipt. Upload only png, jpeg, jpg, gif or pdf file and File size should be less than 2MB.'}
                    </p>
                  </div>
                  <label className="jevan-btn-glass inline-flex h-8.5 items-center rounded-lg px-4 text-xs font-semibold text-[#1F1210] cursor-pointer">
                    <span>Browse</span>
                    <input
                      type="file"
                      accept=".png,.jpeg,.jpg,.gif,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setPrRefFile({
                            name: f.name,
                            sizeLabel: `${Math.max(1, Math.round(f.size / 1024))} KB`,
                          });
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            <aside className="lg:col-span-4 xl:col-span-3 jevan-card p-5 space-y-4">
              <div>
                <p className="text-[11px] font-medium text-[#7F6F69]">Customer</p>
                <h3 className="mt-0.5 font-display text-sm font-bold text-[#1F1210]">
                  {prCustomer}
                </h3>
              </div>
              <div>
                <p className="text-xs font-medium text-[#5A4B46]">Total Receivable</p>
                <p className="mt-1 font-display text-lg font-bold tabular-nums text-[#1F1210]">
                  ₹ {totalReceivable.toFixed(3)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F4F0EA]/90 p-3.5 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#5A4B46]">Amount Received:</span>
                  <span className="font-semibold tabular-nums">
                    {enteredAmt.toFixed(3)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A4B46]">Amount used for Invoices:</span>
                  <span className="font-semibold tabular-nums">
                    {amountUsed.toFixed(3)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A4B46]">Amount in Excess:</span>
                  <span className="font-semibold tabular-nums">
                    {excessAmt.toFixed(3)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#681D1C]/10">
                  <span className="font-medium text-[#3B2E2A]">Balance After Payment:</span>
                  <span className="font-bold tabular-nums">{balanceAfter.toFixed(3)}</span>
                </div>
              </div>
            </aside>
          </div>

          <div className="sticky bottom-3 z-20 flex items-center justify-end gap-2.5 rounded-2xl border border-[#681D1C]/12 bg-[#FAF7F2]/95 px-5 py-3 shadow-md backdrop-blur-md">
            <button
              type="button"
              onClick={() => setRecFormOpen(false)}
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

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setRecFormTab('bulk');
                setRecFormOpen(true);
              }}
              className="jevan-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRecFormTab('advance');
                setRecFormOpen(true);
              }}
              className="jevan-btn-glass inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              <span>Record Customer Advance</span>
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
                        'jevan-payments-received.csv',
                        ['Voucher No', 'Customer', 'Type', 'Date', 'Ref', 'Amount'],
                        filteredReceivedPayments.map((p) => [
                          p.voucherNo,
                          p.vendor,
                          p.paymentType,
                          p.date,
                          p.refInvoice,
                          String(p.amount),
                        ])
                      );
                      onActionToast('Exported Payments Received CSV.');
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
                Customer Type
              </label>
              <select
                value={recCustType}
                onChange={(e) => setRecCustType(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="All">All</option>
                <option value="Customer">Customer</option>
                <option value="Outlet Kitchen">Outlet Kitchen</option>
              </select>
            </div>

            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Type
              </label>
              <select
                value={recPayType}
                onChange={(e) => setRecPayType(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="All">All</option>
                <option value="Cash">Cash</option>
                <option value="UPI / NEFT">UPI / NEFT</option>
                <option value="Advance Payment">Advance Payment</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => onActionToast('Filtered Payments Received.')}
              className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => {
                setStartDate('2026-12-04');
                setEndDate('2026-12-11');
                setRecCustType('All');
                setRecPayType('All');
              }}
              className="jevan-btn-glass h-9 rounded-lg px-5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              Clear
            </button>
          </div>

          {filteredReceivedPayments.length === 0 ? (
            <EmptyDocumentIllustration label="Record Not Found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/70 font-bold text-[#1F1210]">
                    <th className="px-4 py-3">Voucher No.</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Payment Type</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3 text-right">Amount Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/8">
                  {filteredReceivedPayments.map((pay) => (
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

  // ==================== 4. SALES INVOICES LIST / TRANSFER CHALLAN / CREDIT NOTES LIST ====================
  // Shared layout matching Screenshots 1, 2 & User requirement ("the sales invoice and credit notes ui is same")
  const docRoute = route as
    | 'store-sales-invoices'
    | 'store-transfer-challan'
    | 'store-credit-notes';

  const docMeta: Record<
    typeof docRoute,
    { heading: string; numberLabel: string; prefix: string; createLabel: string }
  > = {
    'store-sales-invoices': {
      heading: 'Sales Invoices List',
      numberLabel: 'Invoice No.',
      prefix: 'SINV',
      createLabel: 'New Sales Invoice',
    },
    'store-transfer-challan': {
      heading: 'Transfer Challan',
      numberLabel: 'Challan No.',
      prefix: 'TRN',
      createLabel: 'New Transfer Challan',
    },
    'store-credit-notes': {
      heading: 'Credit Notes List',
      numberLabel: 'Credit Note No.',
      prefix: 'CN',
      createLabel: 'New Credit Note',
    },
  };

  const activeMeta = docMeta[docRoute];
  const currentDocs = salesDocs[docRoute].filter((d) => {
    if (docToFilter !== 'All' && d.customer !== docToFilter) return false;
    if (docStatusFilter !== 'All' && d.status !== docStatusFilter) return false;
    if (
      docNumberQuery.trim() &&
      !d.docNo.toLowerCase().includes(docNumberQuery.trim().toLowerCase()) &&
      !d.customer.toLowerCase().includes(docNumberQuery.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handleCreateSalesDoc = (e: React.FormEvent) => {
    e.preventDefault();
    const created: StoreSalesDocRecord = {
      id: `${docRoute}-${Date.now()}`,
      docNo:
        newDocNo.trim() ||
        `${activeMeta.prefix}-${Math.floor(1000 + Math.random() * 9000)}`,
      customer: newDocCustomer,
      date: '11 Dec 2026',
      itemsSummary: newDocItems.trim() || 'Raw Material Dispatch',
      amount: Number(newDocAmount) || 0,
      status: docRoute === 'store-transfer-challan' ? 'Dispatched' : 'Pending',
    };
    setSalesDocs((prev) => ({
      ...prev,
      [docRoute]: [created, ...prev[docRoute]],
    }));
    setNewDocNo('');
    setDocModalOpen(false);
    onActionToast(`Created ${created.docNo} for ${created.customer}.`);
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-lg font-bold text-[#1F1210]">
          {activeMeta.heading}
        </h1>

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
                    downloadCsv(
                      `jevan-${docRoute}.csv`,
                      [activeMeta.numberLabel, 'To', 'Date', 'Items', 'Amount', 'Status'],
                      currentDocs.map((d) => [
                        d.docNo,
                        d.customer,
                        d.date,
                        d.itemsSummary,
                        String(d.amount),
                        d.status,
                      ])
                    );
                    onActionToast(`Exported ${activeMeta.heading} CSV.`);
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
                    setDocModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#681D1C] hover:bg-[#F7EAE0]/70 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{activeMeta.createLabel}</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDocModalOpen(true)}
            title={activeMeta.createLabel}
            className="jevan-btn-glass inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#1F1210] cursor-pointer"
          >
            <FileCog className="h-4 w-4" />
          </button>
        </div>
      </div>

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
                To
              </label>
              <select
                value={docToFilter}
                onChange={(e) => setDocToFilter(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="All">All</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                {activeMeta.numberLabel}
              </label>
              <input
                type="text"
                value={docNumberQuery}
                onChange={(e) => setDocNumberQuery(e.target.value)}
                className="jevan-glass-subtle h-9 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none"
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
              onClick={() => onActionToast(`Filtered ${activeMeta.heading}.`)}
              className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => {
                setStartDate('2026-12-04');
                setEndDate('2026-12-11');
                setDocToFilter('All');
                setDocNumberQuery('');
                setDocStatusFilter('All');
              }}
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
                  value={docStatusFilter}
                  onChange={(e) => setDocStatusFilter(e.target.value)}
                  className="jevan-btn-glass h-8.5 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="Adjusted">Adjusted</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => setDocModalOpen(true)}
                className="jevan-btn-primary mt-4 inline-flex h-8.5 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{activeMeta.createLabel}</span>
              </button>
            </div>
          )}
        </div>

        {currentDocs.length === 0 ? (
          <EmptyDocumentIllustration label="Record Not Found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-[13px]">
              <thead>
                <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/70 font-bold text-[#1F1210]">
                  <th className="px-4 py-3">{activeMeta.numberLabel}</th>
                  <th className="px-4 py-3">To</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#681D1C]/8">
                {currentDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[#FAF7F2]/80">
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#681D1C]">
                      {doc.docNo}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#1F1210]">
                      {doc.customer}
                    </td>
                    <td className="px-4 py-3.5 text-[#5A4B46]">{doc.date}</td>
                    <td className="px-4 py-3.5 text-[#5A4B46]">{doc.itemsSummary}</td>
                    <td className="px-4 py-3.5 text-right font-bold tabular-nums text-[#1F1210]">
                      {formatINR(doc.amount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-[#F7EAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#681D1C]">
                        {doc.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Sales Invoice / Transfer Challan / Credit Note Modal */}
      {docModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setDocModalOpen(false)}
        >
          <div
            className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
              <h3 className="font-display text-base font-bold text-[#1F1210]">
                {activeMeta.createLabel}
              </h3>
              <button
                type="button"
                onClick={() => setDocModalOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSalesDoc} className="p-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    {activeMeta.numberLabel}
                  </label>
                  <input
                    type="text"
                    value={newDocNo}
                    onChange={(e) => setNewDocNo(e.target.value)}
                    placeholder={`Auto (${activeMeta.prefix}-...)`}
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
                    value={newDocAmount}
                    onChange={(e) => setNewDocAmount(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  To
                </label>
                <select
                  value={newDocCustomer}
                  onChange={(e) => setNewDocCustomer(e.target.value)}
                  className="jevan-btn-glass h-9.5 w-full rounded-xl px-2.5 text-xs font-medium"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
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
                  value={newDocItems}
                  onChange={(e) => setNewDocItems(e.target.value)}
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDocModalOpen(false)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
