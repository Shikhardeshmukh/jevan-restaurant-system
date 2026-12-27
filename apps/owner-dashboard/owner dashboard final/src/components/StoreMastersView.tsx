import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Download,
  Eye,
  FileSpreadsheet,
  Plus,
  Printer,
  QrCode,
  X,
} from 'lucide-react';

export type StoreMastersRoute =
  | 'store-master-raw-materials'
  | 'store-master-invoice-templates'
  | 'store-master-units';

interface StoreMastersViewProps {
  route: StoreMastersRoute;
  onActionToast: (msg: string) => void;
}

interface RawMaterialMasterRow {
  id: string;
  name: string;
  category: string;
  isFavourite: boolean;
  isActive: boolean;
  unit: string;
  parLevel: number;
  unitCost: number;
}

interface StoreUnitRow {
  id: string;
  name: string;
  created: string;
  modified: string;
}

type InvoiceCategoryTab = 'Purchase' | 'Purchase Order' | 'Sales' | 'Transfer';

interface InvoiceTemplateDef {
  id: string;
  label: string;
  accentHex: string;
  headerNote: string;
  hasQr?: boolean;
  hasBankBlock?: boolean;
  hasPinkBanner?: boolean;
}

const RAW_MATERIAL_CATEGORIES = [
  'Select Category',
  'Spices & Condiments',
  'Grains & Flours',
  'Dairy & Paneer',
  'Vegetables & Produce',
  'Beverages & Consumables',
];

const INITIAL_MASTER_RAW_MATERIALS: RawMaterialMasterRow[] = [
  {
    id: 'rm-1',
    name: 'Kalonji',
    category: 'Select Category',
    isFavourite: false,
    isActive: true,
    unit: 'Kg',
    parLevel: 2,
    unitCost: 340,
  },
  {
    id: 'rm-2',
    name: 'Black Salt',
    category: 'Select Category',
    isFavourite: false,
    isActive: true,
    unit: 'Kg',
    parLevel: 5,
    unitCost: 48,
  },
  {
    id: 'rm-3',
    name: 'Lemon Yellow Colour',
    category: 'Select Category',
    isFavourite: false,
    isActive: true,
    unit: 'Pkts',
    parLevel: 10,
    unitCost: 35,
  },
  {
    id: 'rm-4',
    name: 'Agarbatti',
    category: 'Select Category',
    isFavourite: false,
    isActive: true,
    unit: 'Pkts',
    parLevel: 12,
    unitCost: 25,
  },
  {
    id: 'rm-5',
    name: 'Poha',
    category: 'Select Category',
    isFavourite: false,
    isActive: true,
    unit: 'Kg',
    parLevel: 25,
    unitCost: 62,
  },
  {
    id: 'rm-6',
    name: 'Fresh Malai Paneer',
    category: 'Dairy & Paneer',
    isFavourite: true,
    isActive: true,
    unit: 'Kg',
    parLevel: 20,
    unitCost: 360,
  },
  {
    id: 'rm-7',
    name: 'Aged Basmati Rice',
    category: 'Grains & Flours',
    isFavourite: true,
    isActive: true,
    unit: 'Kg',
    parLevel: 80,
    unitCost: 112,
  },
  {
    id: 'rm-8',
    name: 'MP Sharbati Atta',
    category: 'Grains & Flours',
    isFavourite: false,
    isActive: true,
    unit: 'Kg',
    parLevel: 100,
    unitCost: 44,
  },
  {
    id: 'rm-9',
    name: 'Amul Butter (500g)',
    category: 'Dairy & Paneer',
    isFavourite: true,
    isActive: true,
    unit: 'Pkts',
    parLevel: 24,
    unitCost: 265,
  },
  {
    id: 'rm-10',
    name: 'Adrak (ginger)',
    category: 'Vegetables & Produce',
    isFavourite: false,
    isActive: true,
    unit: 'Kg',
    parLevel: 8,
    unitCost: 120,
  },
];

const INITIAL_STORE_UNITS: StoreUnitRow[] = [
  { id: 'u-1', name: 'pakt', created: '10 Sep 2022 15:14:44', modified: '10 Sep 2022 15:14:44' },
  { id: 'u-2', name: 'ltr', created: '10 Sep 2022 15:14:44', modified: '10 Sep 2022 15:14:44' },
  { id: 'u-3', name: 'Units', created: '10 Sep 2022 15:14:44', modified: '10 Sep 2022 15:14:44' },
  { id: 'u-4', name: '25 kg bag', created: '12 Aug 2022 17:42:34', modified: '12 Aug 2022 17:42:34' },
  { id: 'u-5', name: 'Qty', created: '12 Aug 2022 17:42:34', modified: '12 Aug 2022 17:42:34' },
  { id: 'u-6', name: 'Bag', created: '12 Aug 2022 17:42:34', modified: '12 Aug 2022 17:42:34' },
  { id: 'u-7', name: 'Kg', created: '12 Aug 2022 17:42:34', modified: '12 Aug 2022 17:42:34' },
  { id: 'u-8', name: 'Gram', created: '12 Aug 2022 17:42:34', modified: '12 Aug 2022 17:42:34' },
  { id: 'u-9', name: 'Bottel', created: '12 Aug 2022 17:42:34', modified: '12 Aug 2022 17:42:34' },
  { id: 'u-10', name: 'Box', created: '12 Aug 2022 17:42:34', modified: '12 Aug 2022 17:42:34' },
  { id: 'u-11', name: 'ml', created: '14 Sep 2022 11:20:10', modified: '14 Sep 2022 11:20:10' },
  { id: 'u-12', name: 'Pcs', created: '14 Sep 2022 11:20:10', modified: '14 Sep 2022 11:20:10' },
];

const TEMPLATE_LIST: InvoiceTemplateDef[] = [
  {
    id: 'standard',
    label: 'Standard Template',
    accentHex: '#C2592B',
    headerNote: 'GST Tax Invoice Layout',
    hasQr: false,
  },
  {
    id: 'template-1',
    label: 'Template 1',
    accentHex: '#681D1C',
    headerNote: 'Modern Maroon Ribbon',
    hasPinkBanner: true,
  },
  {
    id: 'template-2',
    label: 'Template 2',
    accentHex: '#15965B',
    headerNote: 'GST + QR & Bank Details',
    hasQr: true,
    hasBankBlock: true,
  },
  {
    id: 'template-3',
    label: 'Template 3',
    accentHex: '#3B2E2A',
    headerNote: 'Clean Minimal Boxed',
  },
  {
    id: 'template-4',
    label: 'Template 4',
    accentHex: '#9E3834',
    headerNote: 'Compact Commissary Challan',
    hasPinkBanner: true,
  },
  {
    id: 'template-5',
    label: 'Template 5',
    accentHex: '#1F1210',
    headerNote: 'Detailed HSN Summary Slip',
    hasQr: true,
    hasBankBlock: true,
  },
];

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

export const StoreMastersView: React.FC<StoreMastersViewProps> = ({
  route,
  onActionToast,
}) => {
  // ===== 1. Raw Materials Management state (Screenshot 1) =====
  const [materials, setMaterials] = useState<RawMaterialMasterRow[]>(
    INITIAL_MASTER_RAW_MATERIALS
  );
  const [rmNameQuery, setRmNameQuery] = useState('');
  const [rmCatFilter, setRmCatFilter] = useState('Select Category');
  const [appliedRmFilter, setAppliedRmFilter] = useState({
    name: '',
    category: 'Select Category',
  });
  const [rmPage, setRmPage] = useState(1);
  const [rmFilesOpen, setRmFilesOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<RawMaterialMasterRow | null>(
    null
  );
  const [addMaterialOpen, setAddMaterialOpen] = useState(false);
  const [newRmName, setNewRmName] = useState('');
  const [newRmCat, setNewRmCat] = useState('Select Category');
  const [newRmUnit, setNewRmUnit] = useState('Kg');
  const [newRmCost, setNewRmCost] = useState('120');

  // ===== 2. Invoice Management state (Screenshots 2-5) =====
  const [invoiceTab, setInvoiceTab] = useState<InvoiceCategoryTab>('Purchase');
  const [selectedTemplates, setSelectedTemplates] = useState<
    Record<InvoiceCategoryTab, string>
  >({
    Purchase: 'standard',
    'Purchase Order': 'template-1',
    Sales: 'template-2',
    Transfer: 'standard',
  });
  const [previewTemplate, setPreviewTemplate] = useState<InvoiceTemplateDef | null>(
    null
  );

  // ===== 3. Unit Management state =====
  const [units, setUnits] = useState<StoreUnitRow[]>(INITIAL_STORE_UNITS);
  const [unitNameQuery, setUnitNameQuery] = useState('');
  const [appliedUnitQuery, setAppliedUnitQuery] = useState('');
  const [unitPage, setUnitPage] = useState(1);
  const [addUnitOpen, setAddUnitOpen] = useState(false);
  const [newUnitName, setNewUnitName] = useState('');
  const [editingUnit, setEditingUnit] = useState<StoreUnitRow | null>(null);

  const filteredMaterials = useMemo(() => {
    return materials.filter((m) => {
      if (
        appliedRmFilter.category !== 'Select Category' &&
        m.category !== appliedRmFilter.category
      ) {
        return false;
      }
      if (
        appliedRmFilter.name.trim() &&
        !m.name.toLowerCase().includes(appliedRmFilter.name.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [materials, appliedRmFilter]);

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filteredMaterials.length / pageSize));
  const currentMaterials = useMemo(() => {
    const safePage = Math.min(rmPage, totalPages);
    const start = (safePage - 1) * pageSize;
    return filteredMaterials.slice(start, start + pageSize);
  }, [filteredMaterials, rmPage, totalPages]);

  // ==================== 1. RAW MATERIALS MANAGEMENT (Screenshot 1) ====================
  if (route === 'store-master-raw-materials') {
    const handleAddMaterial = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newRmName.trim()) return;
      const created: RawMaterialMasterRow = {
        id: `rm-${Date.now()}`,
        name: newRmName.trim(),
        category: newRmCat,
        isFavourite: false,
        isActive: true,
        unit: newRmUnit,
        parLevel: 10,
        unitCost: Number(newRmCost) || 0,
      };
      setMaterials((prev) => [created, ...prev]);
      setNewRmName('');
      setAddMaterialOpen(false);
      onActionToast(`Added raw material "${created.name}".`);
    };

    return (
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-lg font-bold text-[#1F1210]">
            Raw Materials Management
          </h1>

          <div className="relative">
            <button
              type="button"
              onClick={() => setRmFilesOpen((v) => !v)}
              className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#5A4B46]" />
              <span>Files</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
            </button>

            {rmFilesOpen && (
              <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-52 rounded-xl p-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setRmFilesOpen(false);
                    setAddMaterialOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#681D1C] hover:bg-[#F7EAE0]/70 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Raw Material</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRmFilesOpen(false);
                    downloadCsv(
                      'jevan-raw-materials-master.csv',
                      ['Name', 'Category', 'Favourite', 'Active', 'Unit', 'Unit Cost'],
                      materials.map((m) => [
                        m.name,
                        m.category,
                        m.isFavourite ? 'Yes' : 'No',
                        m.isActive ? 'Yes' : 'No',
                        m.unit,
                        String(m.unitCost),
                      ])
                    );
                    onActionToast('Exported Raw Materials CSV.');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#15965B]" />
                  <span>Export Excel (CSV)</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="jevan-card overflow-hidden">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-end gap-3 border-b border-[#681D1C]/10 px-4 py-4">
            <div className="w-44">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Name
              </label>
              <input
                type="text"
                value={rmNameQuery}
                onChange={(e) => setRmNameQuery(e.target.value)}
                className="jevan-glass-subtle h-9 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none"
              />
            </div>

            <div className="w-52">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Category
              </label>
              <select
                value={rmCatFilter}
                onChange={(e) => setRmCatFilter(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                {RAW_MATERIAL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setAppliedRmFilter({ name: rmNameQuery, category: rmCatFilter });
                setRmPage(1);
              }}
              className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => {
                setRmNameQuery('');
                setRmCatFilter('Select Category');
                setAppliedRmFilter({ name: '', category: 'Select Category' });
                setRmPage(1);
              }}
              className="jevan-btn-glass h-9 rounded-lg px-5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              Clear
            </button>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-[13px]">
              <thead>
                <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/75 font-bold text-[#1F1210]">
                  <th className="px-4 py-3 w-[32%]">Name</th>
                  <th className="px-4 py-3 w-[28%]">Category</th>
                  <th className="px-4 py-3 text-center w-[15%]">
                    Set As
                    <br />
                    Favourite
                  </th>
                  <th className="px-4 py-3 text-center w-[12%]">Active</th>
                  <th className="px-4 py-3 text-center w-[13%]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#681D1C]/8">
                {currentMaterials.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF7F2]/75">
                    <td className="px-4 py-3">
                      <div className="flex h-9 w-full max-w-[230px] items-center rounded-lg border border-[#681D1C]/15 bg-white px-3 text-xs font-medium text-[#1F1210]">
                        {row.name}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <select
                        value={row.category}
                        onChange={(e) => {
                          const nextCat = e.target.value;
                          setMaterials((prev) =>
                            prev.map((m) =>
                              m.id === row.id ? { ...m, category: nextCat } : m
                            )
                          );
                          onActionToast(`Updated category for ${row.name}.`);
                        }}
                        className="jevan-btn-glass h-9 w-full max-w-[210px] rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                      >
                        {RAW_MATERIAL_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={row.isFavourite}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setMaterials((prev) =>
                            prev.map((m) =>
                              m.id === row.id ? { ...m, isFavourite: checked } : m
                            )
                          );
                        }}
                        className="h-4 w-4 rounded border-[#681D1C]/30 accent-[#681D1C] cursor-pointer"
                      />
                    </td>

                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={row.isActive}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setMaterials((prev) =>
                            prev.map((m) =>
                              m.id === row.id ? { ...m, isActive: checked } : m
                            )
                          );
                        }}
                        className="h-4 w-4 rounded border-[#681D1C]/30 accent-[#681D1C] cursor-pointer"
                      />
                    </td>

                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setEditingMaterial(row)}
                        title={`Edit ${row.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#681D1C]/12 bg-[#FAF7F2] text-[#5A4B46] hover:bg-[#F7EAE0] hover:text-[#681D1C] cursor-pointer"
                      >
                        <ClipboardList className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#681D1C]/10 bg-[#F4F0EA]/65 px-4 py-3 text-xs">
            <span className="font-semibold text-[#1F1210]">
              Showing {(Math.min(rmPage, totalPages) - 1) * pageSize + 1} to{' '}
              {Math.min(Math.min(rmPage, totalPages) * pageSize, filteredMaterials.length)}{' '}
              of {filteredMaterials.length} records
            </span>

            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                <button
                  key={pg}
                  type="button"
                  onClick={() => setRmPage(pg)}
                  className={`h-8 w-8 rounded-lg border text-xs font-semibold cursor-pointer ${
                    rmPage === pg
                      ? 'border-[#1F1210] bg-white text-[#1F1210]'
                      : 'jevan-btn-glass text-[#5A4B46]'
                  }`}
                >
                  {pg}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setRmPage((p) => Math.min(totalPages, p + 1))}
                className="jevan-btn-glass h-8 rounded-lg px-3 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                Next
              </button>
              <button
                type="button"
                onClick={() => setRmPage(totalPages)}
                className="jevan-btn-glass h-8 rounded-lg px-3 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                Last
              </button>
            </div>
          </div>
        </div>

        {/* Add Raw Material Modal */}
        {addMaterialOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
            onClick={() => setAddMaterialOpen(false)}
          >
            <div
              className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Add Raw Material
                </h3>
                <button
                  type="button"
                  onClick={() => setAddMaterialOpen(false)}
                  className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleAddMaterial} className="p-5 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Material Name
                  </label>
                  <input
                    required
                    type="text"
                    value={newRmName}
                    onChange={(e) => setNewRmName(e.target.value)}
                    placeholder="e.g. Kashmiri Lal Mirch"
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                      Category
                    </label>
                    <select
                      value={newRmCat}
                      onChange={(e) => setNewRmCat(e.target.value)}
                      className="jevan-btn-glass h-9.5 w-full rounded-xl px-2.5 text-xs font-medium"
                    >
                      {RAW_MATERIAL_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                      Base Unit
                    </label>
                    <select
                      value={newRmUnit}
                      onChange={(e) => setNewRmUnit(e.target.value)}
                      className="jevan-btn-glass h-9.5 w-full rounded-xl px-2.5 text-xs font-medium"
                    >
                      <option value="Kg">Kg</option>
                      <option value="Pkts">Pkts</option>
                      <option value="Ltr">Ltr</option>
                      <option value="Box">Box</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Average Purchase Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newRmCost}
                    onChange={(e) => setNewRmCost(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddMaterialOpen(false)}
                    className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Save Raw Material
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Material Details Modal */}
        {editingMaterial && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
            onClick={() => setEditingMaterial(null)}
          >
            <div
              className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Edit Raw Material: {editingMaterial.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingMaterial(null)}
                  className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setMaterials((prev) =>
                    prev.map((m) =>
                      m.id === editingMaterial.id ? editingMaterial : m
                    )
                  );
                  setEditingMaterial(null);
                  onActionToast(`Saved changes for ${editingMaterial.name}.`);
                }}
                className="p-5 space-y-3.5"
              >
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                      Par Level ({editingMaterial.unit})
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editingMaterial.parLevel}
                      onChange={(e) =>
                        setEditingMaterial({
                          ...editingMaterial,
                          parLevel: Number(e.target.value) || 0,
                        })
                      }
                      className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                      Unit Cost (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editingMaterial.unitCost}
                      onChange={(e) =>
                        setEditingMaterial({
                          ...editingMaterial,
                          unitCost: Number(e.target.value) || 0,
                        })
                      }
                      className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingMaterial(null)}
                    className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Update Material
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== 2. INVOICE TEMPLATES ("Invoice Management" Screenshots 2-5) ====================
  if (route === 'store-master-invoice-templates') {
    const activeTplId = selectedTemplates[invoiceTab];
    const TABS: InvoiceCategoryTab[] = [
      'Purchase',
      'Purchase Order',
      'Sales',
      'Transfer',
    ];

    return (
      <div className="jevan-card p-5 space-y-5">
        <h1 className="font-display text-lg font-bold text-[#1F1210]">
          Invoice Management
        </h1>

        {/* Tabs: Purchase | Purchase Order | Sales | Transfer */}
        <div className="flex flex-wrap items-center gap-6 border-b border-[#681D1C]/12">
          {TABS.map((tab) => {
            const active = invoiceTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setInvoiceTab(tab)}
                className={`pb-2.5 text-xs sm:text-[13px] font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
                  active
                    ? 'border-[#681D1C] text-[#1F1210]'
                    : 'border-transparent text-[#5A4B46] hover:text-[#1F1210]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* 6 Template Thumbnail Cards in a Row matching Screenshot 2 */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {TEMPLATE_LIST.map((tpl) => {
            const isSelected = activeTplId === tpl.id;
            return (
              <div key={tpl.id} className="flex flex-col items-center gap-2">
                <div
                  onClick={() => {
                    setSelectedTemplates((prev) => ({
                      ...prev,
                      [invoiceTab]: tpl.id,
                    }));
                    onActionToast(
                      `Applied ${tpl.label} for ${invoiceTab} documents.`
                    );
                  }}
                  className={`group relative w-full aspect-[3/4.6] rounded-xl border bg-white p-2.5 overflow-hidden shadow-xs transition-all cursor-pointer ${
                    isSelected
                      ? 'border-2 border-[#15965B] ring-2 ring-[#15965B]/15'
                      : 'border-[#681D1C]/15 hover:border-[#681D1C]/45 hover:shadow-md'
                  }`}
                >
                  {/* Miniature Invoice Wireframe reflecting Screenshots 3, 4, 5 */}
                  <div className="flex h-full flex-col justify-between text-[7px] leading-tight text-[#3B2E2A] select-none">
                    <div>
                      <div className="flex items-start justify-between border-b border-[#681D1C]/10 pb-1.5">
                        <div>
                          <p
                            className="font-bold text-[8px]"
                            style={{ color: tpl.accentHex }}
                          >
                            {invoiceTab === 'Purchase Order'
                              ? 'Request for Purchase'
                              : invoiceTab === 'Sales'
                              ? 'Sale Invoice 1'
                              : invoiceTab === 'Transfer'
                              ? 'Transfer Challan'
                              : 'Invoice'}
                          </p>
                          <p className="text-[6px] text-[#7F6F69]">
                            Jevan Store (#87029)
                          </p>
                        </div>
                        {tpl.hasQr && (
                          <div className="flex h-5 w-5 items-center justify-center rounded border border-[#1F1210]/20 bg-[#FAF7F2]">
                            <QrCode className="h-3.5 w-3.5 text-[#1F1210]" />
                          </div>
                        )}
                      </div>

                      {tpl.hasPinkBanner && (
                        <div className="mt-1.5 rounded bg-[#F7EAE0] px-1.5 py-1 text-[6px] font-semibold text-[#681D1C]">
                          Deliver To: Jevan Family Restaurant
                        </div>
                      )}

                      <div className="mt-1.5 grid grid-cols-2 gap-1 border border-[#681D1C]/10 p-1 rounded">
                        <div>
                          <p className="font-bold">From:</p>
                          <p className="truncate text-[#7F6F69]">Malwa Dairy</p>
                        </div>
                        <div>
                          <p className="font-bold">To:</p>
                          <p className="truncate text-[#7F6F69]">Jevan Store</p>
                        </div>
                      </div>

                      <div className="mt-2 space-y-1">
                        <div className="grid grid-cols-4 gap-1 bg-[#F4F0EA] p-1 font-bold">
                          <span>Item</span>
                          <span>Qty</span>
                          <span>Tax</span>
                          <span className="text-right">Amt</span>
                        </div>
                        {[1, 2, 3, 4].map((n) => (
                          <div
                            key={n}
                            className="grid grid-cols-4 gap-1 border-b border-[#681D1C]/8 px-1 py-0.5 text-[#5A4B46]"
                          >
                            <span className="truncate">Item #{n}</span>
                            <span>10 Kg</span>
                            <span>5%</span>
                            <span className="text-right">₹{(n * 420).toFixed(0)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1 border-t border-[#681D1C]/10 pt-1">
                      {tpl.hasBankBlock && (
                        <div className="rounded border border-[#681D1C]/12 bg-[#FAF7F2] px-1 py-0.5 text-[6px]">
                          Bank: HDFC · HSN Summary Included
                        </div>
                      )}
                      <div className="flex justify-between font-bold text-[#1F1210]">
                        <span>Grand Total</span>
                        <span>₹ 4,410.00</span>
                      </div>
                    </div>
                  </div>

                  {/* Selected Active Overlay Badge */}
                  {isSelected && (
                    <div className="absolute inset-x-2 top-2.5 flex items-center justify-between rounded-lg bg-[#1F1210]/80 px-2.5 py-1.5 text-white shadow-md backdrop-blur-xs">
                      <span className="text-[10px] font-bold leading-tight truncate">
                        {tpl.label}
                      </span>
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#15965B] text-white">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  )}

                  {/* Quick Preview Action Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewTemplate(tpl);
                    }}
                    className="jevan-btn-glass absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold text-[#1F1210] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Eye className="h-3 w-3" />
                    <span>Preview</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewTemplate(tpl)}
                  className={`text-xs font-medium cursor-pointer hover:underline ${
                    isSelected ? 'font-bold text-[#15965B]' : 'text-[#5A4B46]'
                  }`}
                >
                  {tpl.label}
                </button>
              </div>
            );
          })}
        </div>

        {/* Enlarged Full Document Preview Modal matching Screenshots 3, 4 & 5 */}
        {previewTemplate && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
            onClick={() => setPreviewTemplate(null)}
          >
            <div
              className="jevan-glass-popover w-full max-w-3xl max-h-[90vh] rounded-2xl overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/70 px-5 py-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#1F1210]">
                    {invoiceTab} — {previewTemplate.label} ({previewTemplate.headerNote})
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTemplates((prev) => ({
                        ...prev,
                        [invoiceTab]: previewTemplate.id,
                      }));
                      onActionToast(
                        `Set ${previewTemplate.label} as default ${invoiceTab} template.`
                      );
                    }}
                    className="jevan-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Set Active</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="jevan-btn-glass inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(null)}
                    className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* A4 Printable Invoice Document Preview */}
              <div className="overflow-y-auto bg-[#F4F0EA] p-6">
                <div className="mx-auto max-w-2xl rounded-xl border border-[#681D1C]/15 bg-white p-6 shadow-sm text-xs text-[#1F1210] space-y-4">
                  {/* Document Header */}
                  {invoiceTab === 'Purchase Order' || previewTemplate.hasPinkBanner ? (
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-bold">Vendor : Malwa Dairy &amp; Paneer Farms</p>
                          <p className="text-[11px] text-[#5A4B46]">
                            AB Road, Vijay Nagar, Indore, Madhya Pradesh
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] text-[#5A4B46]">
                            Request for purchase:
                          </p>
                          <p className="font-display text-sm font-bold text-[#DC4545]">
                            PO-JVN-2041
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-[#F9E8EB] px-3 py-2">
                        <div>
                          <p className="font-bold text-[#1F1210]">
                            Deliver To : Jevan Family Restaurant
                          </p>
                          <p className="text-[11px] text-[#5A4B46]">
                            Store #87029, Scheme No. 54, Indore, MP
                          </p>
                        </div>
                        <p className="text-[11px] font-medium text-[#5A4B46]">
                          Mobile : +91 98260 33210
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-[#681D1C]">
                          JEVAN STORE POS
                        </span>
                        <div className="text-center">
                          <p
                            className="font-display text-base font-bold"
                            style={{ color: previewTemplate.accentHex }}
                          >
                            {invoiceTab === 'Sales'
                              ? 'Sale Invoice 1'
                              : invoiceTab === 'Transfer'
                              ? 'Transfer'
                              : 'Invoice'}
                          </p>
                          <p className="font-semibold">
                            {invoiceTab === 'Transfer'
                              ? 'Jevan Family Restaurant (Store)'
                              : 'Jevan Central Commissary (Indore)'}
                          </p>
                        </div>
                        {previewTemplate.hasQr || invoiceTab === 'Transfer' ? (
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#1F1210]/20">
                            <QrCode className="h-9 w-9 text-[#1F1210]" />
                          </div>
                        ) : (
                          <span className="w-16" />
                        )}
                      </div>

                      <div className="grid grid-cols-2 border border-[#681D1C]/20 divide-x divide-[#681D1C]/20">
                        <div className="p-3">
                          <p className="font-bold">
                            {invoiceTab === 'Transfer' ? 'Dmk traders' : 'From:'}
                          </p>
                          <p className="mt-1 text-[11px] text-[#5A4B46]">
                            {invoiceTab === 'Transfer' ? (
                              'Indore Central Kitchen'
                            ) : (
                              <>
                                Malwa Dairy &amp; Agro Supply
                                <br />
                                AB Road, Indore, Madhya Pradesh
                              </>
                            )}
                          </p>
                        </div>
                        <div className="p-3">
                          <p className="font-bold">
                            {invoiceTab === 'Transfer'
                              ? 'Challan No.: Acx001'
                              : 'To:'}
                          </p>
                          <p className="mt-1 text-[11px] text-[#5A4B46]">
                            {invoiceTab === 'Transfer'
                              ? 'Date: 11 Dec 2026 · Order No.: INV201120182 · Place of Supply: Indore'
                              : 'Jevan Store (#87029) · Invoice No.: INV-JVN-2041 · 11 Dec 2026'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Line Items Table */}
                  <table className="w-full border-collapse border border-[#681D1C]/20 text-[11px]">
                    <thead>
                      <tr className="bg-[#FAF7F2] font-bold">
                        <th className="border border-[#681D1C]/15 px-2 py-1.5 text-left">
                          Sr No
                        </th>
                        <th className="border border-[#681D1C]/15 px-2 py-1.5 text-left">
                          Raw Material
                        </th>
                        <th className="border border-[#681D1C]/15 px-2 py-1.5 text-left">
                          Unit
                        </th>
                        <th className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          Qty
                        </th>
                        <th className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          Rate (₹)
                        </th>
                        <th className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          Amount (₹)
                        </th>
                        <th className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          CGST
                        </th>
                        <th className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          SGST
                        </th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      <tr>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5">1</td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5 font-medium">
                          Fresh Malai Paneer
                        </td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5">Kg</td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          20
                        </td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          360.00
                        </td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          7,200.00
                        </td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          180.00
                        </td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          180.00
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5">2</td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5 font-medium">
                          Aged Basmati Rice
                        </td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5">Kg</td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          100
                        </td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          112.00
                        </td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          11,200.00
                        </td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          280.00
                        </td>
                        <td className="border border-[#681D1C]/15 px-2 py-1.5 text-right">
                          280.00
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Totals & Tax Summary */}
                  <div className="flex flex-col items-end space-y-1 text-[11px] tabular-nums">
                    <div className="flex w-56 justify-between">
                      <span className="font-semibold">Core Total:</span>
                      <span>18,400.000</span>
                    </div>
                    <div className="flex w-56 justify-between">
                      <span className="font-semibold">Total CGST (2.5%):</span>
                      <span>460.000</span>
                    </div>
                    <div className="flex w-56 justify-between">
                      <span className="font-semibold">Total SGST (2.5%):</span>
                      <span>460.000</span>
                    </div>
                    <div className="flex w-56 justify-between border-t border-[#681D1C]/20 pt-1 text-xs font-bold">
                      <span>Grand Total:</span>
                      <span>₹ 19,320.000</span>
                    </div>
                  </div>

                  {previewTemplate.hasBankBlock && (
                    <div className="grid grid-cols-2 border border-[#681D1C]/20 divide-x divide-[#681D1C]/20 text-[10px]">
                      <div className="p-2">
                        <p className="font-bold">Bank Name: HDFC Bank Ltd.</p>
                        <p>Branch: Vijay Nagar, Indore</p>
                      </div>
                      <div className="p-2">
                        <p className="font-bold">IFSC Code: HDFC0001204</p>
                        <p>A/c No.: 50200044819201</p>
                      </div>
                    </div>
                  )}

                  <div className="border-t border-[#681D1C]/12 pt-2 text-[10px] text-[#7F6F69] flex justify-between">
                    <span>Terms: Net 15 Days · Subject to Indore Jurisdiction</span>
                    <span>This is a computer generated copy.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== 3. UNIT MANAGEMENT ("Masters -> Units" Screenshot 2) ====================
  const filteredUnits = units.filter((u) => {
    if (!appliedUnitQuery.trim()) return true;
    return u.name.toLowerCase().includes(appliedUnitQuery.trim().toLowerCase());
  });
  const unitPageSize = 10;
  const totalUnitPages = Math.max(1, Math.ceil(filteredUnits.length / unitPageSize));
  const safeUnitPage = Math.min(unitPage, totalUnitPages);
  const currentUnits = filteredUnits.slice(
    (safeUnitPage - 1) * unitPageSize,
    safeUnitPage * unitPageSize
  );

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-lg font-bold text-[#1F1210]">
          Unit Management
        </h1>

        <button
          type="button"
          onClick={() => setAddUnitOpen(true)}
          className="jevan-btn-glass inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 text-[#681D1C]" />
          <span>Add Unit</span>
        </button>
      </div>

      <div className="jevan-card overflow-hidden">
        {/* Filter Bar matching Screenshot 2 */}
        <div className="flex flex-wrap items-end gap-3 border-b border-[#681D1C]/10 px-4 py-4">
          <div className="w-52">
            <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
              Name
            </label>
            <input
              type="text"
              value={unitNameQuery}
              onChange={(e) => setUnitNameQuery(e.target.value)}
              className="jevan-glass-subtle h-9 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none focus:ring-1 focus:ring-[#681D1C]/40"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setAppliedUnitQuery(unitNameQuery);
              setUnitPage(1);
            }}
            className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
          >
            Search
          </button>

          <button
            type="button"
            onClick={() => {
              setUnitNameQuery('');
              setAppliedUnitQuery('');
              setUnitPage(1);
            }}
            className="jevan-btn-glass h-9 rounded-lg px-5 text-xs font-semibold text-[#1F1210] cursor-pointer"
          >
            Clear
          </button>
        </div>

        {/* Units Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-[13px]">
            <thead>
              <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/75 font-bold text-[#1F1210]">
                <th className="px-4 py-3 w-[22%]">Name</th>
                <th className="px-4 py-3 w-[32%]">Created</th>
                <th className="px-4 py-3 w-[32%]">Modified</th>
                <th className="px-4 py-3 text-center w-[14%]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/8">
              {currentUnits.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-[#7F6F69]">
                    No unit records found.
                  </td>
                </tr>
              ) : (
                currentUnits.map((unit) => (
                  <tr key={unit.id} className="hover:bg-[#FAF7F2]/80">
                    <td className="px-4 py-3.5 font-medium text-[#1F1210]">
                      {unit.name}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-[#3B2E2A]">
                      {unit.created}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-[#3B2E2A]">
                      {unit.modified}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => setEditingUnit(unit)}
                        title={`Edit ${unit.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#681D1C]/12 bg-[#FAF7F2] text-[#5A4B46] hover:bg-[#F7EAE0] hover:text-[#681D1C] cursor-pointer"
                      >
                        <ClipboardList className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer matching Screenshot 2 */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#681D1C]/10 bg-[#F4F0EA]/65 px-4 py-3 text-xs">
          <span className="font-semibold text-[#1F1210]">
            Showing {filteredUnits.length === 0 ? 0 : (safeUnitPage - 1) * unitPageSize + 1}{' '}
            to {Math.min(safeUnitPage * unitPageSize, filteredUnits.length)} of{' '}
            {filteredUnits.length} records
          </span>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalUnitPages }, (_, i) => i + 1).map((pg) => (
              <button
                key={pg}
                type="button"
                onClick={() => setUnitPage(pg)}
                className={`h-8 w-8 rounded-lg border text-xs font-semibold cursor-pointer ${
                  safeUnitPage === pg
                    ? 'border-[#1F1210] bg-white text-[#1F1210]'
                    : 'jevan-btn-glass text-[#5A4B46]'
                }`}
              >
                {pg}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setUnitPage((p) => Math.min(totalUnitPages, p + 1))}
              className="jevan-btn-glass h-8 rounded-lg px-3 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              Next
            </button>
            <button
              type="button"
              onClick={() => setUnitPage(totalUnitPages)}
              className="jevan-btn-glass h-8 rounded-lg px-3 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              Last
            </button>
          </div>
        </div>
      </div>

      {/* Add Unit Modal */}
      {addUnitOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setAddUnitOpen(false)}
        >
          <div
            className="jevan-glass-popover w-full max-w-sm rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
              <h3 className="font-display text-base font-bold text-[#1F1210]">
                Add Measurement Unit
              </h3>
              <button
                type="button"
                onClick={() => setAddUnitOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newUnitName.trim()) return;
                const nowStr = '11 Dec 2026 02:04:00';
                setUnits((prev) => [
                  {
                    id: `u-${Date.now()}`,
                    name: newUnitName.trim(),
                    created: nowStr,
                    modified: nowStr,
                  },
                  ...prev,
                ]);
                setNewUnitName('');
                setAddUnitOpen(false);
                onActionToast('Added unit to Unit Management.');
              }}
              className="p-5 space-y-3.5"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  Unit Name
                </label>
                <input
                  required
                  type="text"
                  value={newUnitName}
                  onChange={(e) => setNewUnitName(e.target.value)}
                  placeholder="e.g. Crate (12 pcs)"
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddUnitOpen(false)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Save Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Unit Modal */}
      {editingUnit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setEditingUnit(null)}
        >
          <div
            className="jevan-glass-popover w-full max-w-sm rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
              <h3 className="font-display text-base font-bold text-[#1F1210]">
                Edit Unit
              </h3>
              <button
                type="button"
                onClick={() => setEditingUnit(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setUnits((prev) =>
                  prev.map((u) =>
                    u.id === editingUnit.id
                      ? { ...editingUnit, modified: '11 Dec 2026 02:05:00' }
                      : u
                  )
                );
                setEditingUnit(null);
                onActionToast(`Updated unit "${editingUnit.name}".`);
              }}
              className="p-5 space-y-3.5"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  Unit Name
                </label>
                <input
                  required
                  type="text"
                  value={editingUnit.name}
                  onChange={(e) =>
                    setEditingUnit({ ...editingUnit, name: e.target.value })
                  }
                  className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUnit(null)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Update Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
