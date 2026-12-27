import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Eye,
  History,
  Minus,
  PackageCheck,
  Plus,
  Search,
  ShoppingCart,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import {
  INITIAL_INVENTORY_ITEMS,
  PurchaseOrderLineItem,
  PurchaseOrderRecord,
} from '../../data/dashboardData';
import {
  OutletGrnRecord,
  OutletSupplierRecord,
  SpecificOutletId,
  SupplierIngredientSpec,
  SupplierPaymentRecord,
} from '../../data/outletOperationsData';
import { formatINR } from '../../utils/format';

/* -------------------------------------------------------------------------- */
/* 1. SUPPLIERS VIEW (Vendor Creation + Specific Ingredient Assignment)       */
/* -------------------------------------------------------------------------- */

interface SuppliersViewProps {
  outletId: SpecificOutletId;
  outletName: string;
  suppliers: OutletSupplierRecord[];
  onAddSupplier: (
    supplier: Omit<OutletSupplierRecord, 'id' | 'outletId' | 'lastDelivery'>
  ) => void;
  onUpdateSupplierIngredients: (
    supplierId: string,
    ingredients: SupplierIngredientSpec[]
  ) => void;
  onActionToast: (msg: string) => void;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  outletId,
  outletName,
  suppliers,
  onAddSupplier,
  onUpdateSupplierIngredients,
  onActionToast,
}) => {
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<OutletSupplierRecord | null>(
    null
  );

  // New Vendor fields
  const [vendorName, setVendorName] = useState('');
  const [vendorCategory, setVendorCategory] = useState('Dairy & Paneer');
  const [vendorPhone, setVendorPhone] = useState('');
  const [vendorGstin, setVendorGstin] = useState('');
  const [vendorAddress, setVendorAddress] = useState('');
  const [vendorIngredients, setVendorIngredients] = useState<
    SupplierIngredientSpec[]
  >([]);

  // Ingredient picker inside vendor creation/edit modal
  const [pickCatalogId, setPickCatalogId] = useState('');
  const [customIngName, setCustomIngName] = useState('');
  const [customIngUnit, setCustomIngUnit] = useState('kg');
  const [customIngRate, setCustomIngRate] = useState('150');

  const outletCatalogIngredients = useMemo(
    () => INITIAL_INVENTORY_ITEMS.filter((i) => i.outletId === outletId),
    [outletId]
  );

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.suppliedIngredients.some((ing) => ing.name.toLowerCase().includes(q))
    );
  }, [suppliers, search]);

  const addCatalogIngredientToList = (
    list: SupplierIngredientSpec[],
    setter: (next: SupplierIngredientSpec[]) => void
  ) => {
    const item = outletCatalogIngredients.find((i) => i.id === pickCatalogId);
    if (!item) return;
    if (
      list.some(
        (existing) => existing.name.toLowerCase() === item.name.toLowerCase()
      )
    ) {
      onActionToast(`${item.name} is already attached to this vendor.`);
      return;
    }
    setter([
      ...list,
      {
        id: `ving-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: item.name,
        unit: item.unit,
        rate: item.unitPrice,
        category: item.category,
      },
    ]);
    setPickCatalogId('');
  };

  const addCustomIngredientToList = (
    list: SupplierIngredientSpec[],
    setter: (next: SupplierIngredientSpec[]) => void
  ) => {
    const trimmed = customIngName.trim();
    if (!trimmed) return;
    if (
      list.some(
        (existing) => existing.name.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      onActionToast(`${trimmed} is already listed for this vendor.`);
      return;
    }
    setter([
      ...list,
      {
        id: `ving-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        unit: customIngUnit.trim() || 'kg',
        rate: Math.max(1, Number(customIngRate) || 100),
      },
    ]);
    setCustomIngName('');
  };

  const handleSubmitNewVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorName.trim() || !vendorPhone.trim()) return;
    if (vendorIngredients.length === 0) {
      onActionToast(
        'Please attach at least one specific ingredient supplied by this vendor.'
      );
      return;
    }
    onAddSupplier({
      name: vendorName.trim(),
      category: vendorCategory.trim() || 'General Supplies',
      phone: vendorPhone.trim(),
      gstin: vendorGstin.trim().toUpperCase() || '23AABCU9603R1ZM',
      address: vendorAddress.trim() || undefined,
      suppliedIngredients: vendorIngredients,
      outstandingPayable: 0,
    });
    setVendorName('');
    setVendorPhone('');
    setVendorGstin('');
    setVendorAddress('');
    setVendorIngredients([]);
    setCreateOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="jevan-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search supplier or supplied ingredient..."
            className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Supplier
        </button>
      </div>

      <div className="jevan-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">Supplier</th>
                <th className="px-3 py-3">Category &amp; GSTIN</th>
                <th className="px-3 py-3">Supplied Ingredients</th>
                <th className="px-3 py-3">Last Delivery</th>
                <th className="px-3 py-3 text-right">Payable</th>
                <th className="px-4 py-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {filteredSuppliers.map((sup) => (
                <tr key={sup.id} className="hover:bg-[#FBF7F1]/80 align-top">
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#1F1210]">{sup.name}</p>
                    <p className="text-[11px] text-[#5A4B46]">{sup.phone}</p>
                    {sup.address && (
                      <p className="text-[10.5px] text-[#7F6F69]">
                        {sup.address}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-semibold text-[#5A4B46]">
                      {sup.category}
                    </p>
                    <p className="font-mono text-[10.5px] text-[#7F6F69]">
                      {sup.gstin}
                    </p>
                  </td>
                  <td className="px-3 py-3 max-w-xs">
                    <div className="flex flex-wrap gap-1">
                      {sup.suppliedIngredients.length === 0 ? (
                        <span className="text-[11px] text-[#7F6F69]">
                          No ingredients mapped
                        </span>
                      ) : (
                        sup.suppliedIngredients.map((ing) => (
                          <span
                            key={ing.id}
                            className="inline-flex items-center gap-1 rounded-md border border-[#681D1C]/15 bg-[#FAF6F0] px-2 py-0.5 text-[10.5px] font-semibold text-[#1F1210]"
                          >
                            <span>{ing.name}</span>
                            <span className="text-[#681D1C]">
                              ({formatINR(ing.rate)}/{ing.unit})
                            </span>
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-[#5A4B46]">
                    {sup.lastDelivery}
                  </td>
                  <td className="px-3 py-3 text-right font-bold tabular-nums text-[#1F1210]">
                    {formatINR(sup.outstandingPayable)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setEditTarget(sup)}
                      className="jevan-btn-glass rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[#681D1C] cursor-pointer"
                    >
                      Edit Ingredients
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Supplier Modal (with Specific Ingredient Assignment) */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleSubmitNewVendor}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-2xl overflow-hidden rounded-2xl shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#EFE7DC]/80 px-5 py-3.5">
              <h2 className="font-display text-base font-bold text-[#1F1210] flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#681D1C]" />
                Create New Supplier — {outletName}
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-[#5A4B46] hover:bg-[#681D1C]/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Supplier / Vendor Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                    placeholder="e.g. Shakti Dairy & Spices"
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Supply Category *
                  </label>
                  <select
                    value={vendorCategory}
                    onChange={(e) => setVendorCategory(e.target.value)}
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold"
                  >
                    <option value="Dairy & Paneer">Dairy &amp; Paneer</option>
                    <option value="Vegetables & Spices">
                      Vegetables &amp; Spices
                    </option>
                    <option value="Grains & Flours">Grains &amp; Flours</option>
                    <option value="Beverages & Packaging">
                      Beverages &amp; Packaging
                    </option>
                    <option value="Oils & Condiments">
                      Oils &amp; Condiments
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={vendorPhone}
                    onChange={(e) => setVendorPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    GSTIN
                  </label>
                  <input
                    type="text"
                    value={vendorGstin}
                    onChange={(e) => setVendorGstin(e.target.value)}
                    placeholder="23AABCM..."
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 uppercase"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Vendor Address (Optional)
                  </label>
                  <input
                    type="text"
                    value={vendorAddress}
                    onChange={(e) => setVendorAddress(e.target.value)}
                    placeholder="Market / Industrial Area"
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                  />
                </div>
              </div>

              {/* Assign Specific Ingredients to this Vendor */}
              <div className="rounded-2xl border border-[#681D1C]/15 bg-[#FAF6F0]/80 p-4 space-y-3">
                <div>
                  <h3 className="font-bold text-[#1F1210]">
                    Add Specific Ingredients Supplied by Vendor *
                  </h3>
                  <p className="text-[11px] text-[#5A4B46]">
                    When creating a Purchase Order and selecting this vendor,
                    only these ingredients will be shown for ordering.
                  </p>
                </div>

                {/* Pick from Outlet Stock Master */}
                <div className="flex flex-wrap gap-2 items-end">
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-[11px] font-semibold text-[#5A4B46] mb-1">
                      Pick from Outlet Ingredients
                    </label>
                    <select
                      value={pickCatalogId}
                      onChange={(e) => setPickCatalogId(e.target.value)}
                      className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-1.5 font-semibold"
                    >
                      <option value="">-- Select Stock Ingredient --</option>
                      {outletCatalogIngredients.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({item.unit} • ₹{item.unitPrice})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      addCatalogIngredientToList(
                        vendorIngredients,
                        setVendorIngredients
                      )
                    }
                    className="jevan-btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-semibold cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>

                {/* Or Add Custom Ingredient */}
                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-5">
                    <label className="block text-[11px] font-semibold text-[#5A4B46] mb-1">
                      Or Custom Ingredient Name
                    </label>
                    <input
                      type="text"
                      value={customIngName}
                      onChange={(e) => setCustomIngName(e.target.value)}
                      placeholder="e.g. Fresh Cream"
                      className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-1.5"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-[#5A4B46] mb-1">
                      Unit
                    </label>
                    <input
                      type="text"
                      value={customIngUnit}
                      onChange={(e) => setCustomIngUnit(e.target.value)}
                      placeholder="kg"
                      className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="block text-[11px] font-semibold text-[#5A4B46] mb-1">
                      Rate (₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={customIngRate}
                      onChange={(e) => setCustomIngRate(e.target.value)}
                      className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div className="col-span-2">
                    <button
                      type="button"
                      onClick={() =>
                        addCustomIngredientToList(
                          vendorIngredients,
                          setVendorIngredients
                        )
                      }
                      className="jevan-btn-glass w-full inline-flex items-center justify-center gap-1 rounded-xl py-1.5 font-semibold cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>

                {/* Selected Ingredients List */}
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-bold text-[#681D1C]">
                    Assigned Ingredients ({vendorIngredients.length})
                  </p>
                  {vendorIngredients.length === 0 ? (
                    <p className="text-[11px] text-[#7F6F69] italic">
                      No ingredients added yet.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {vendorIngredients.map((ing) => (
                        <span
                          key={ing.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#681D1C]/20 bg-white px-2.5 py-1 text-[11px] font-semibold"
                        >
                          {ing.name} ({formatINR(ing.rate)}/{ing.unit})
                          <button
                            type="button"
                            onClick={() =>
                              setVendorIngredients((prev) =>
                                prev.filter((x) => x.id !== ing.id)
                              )
                            }
                            className="text-[#DC4545] hover:opacity-75 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="border-t border-[#681D1C]/12 px-5 py-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="jevan-btn-glass rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Save Supplier
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Existing Vendor Ingredients Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setEditTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-lg rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Vendor Ingredients — {editTarget.name}
              </h2>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 items-end">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[11px] font-semibold text-[#5A4B46] mb-1">
                  Attach Stock Master Ingredient
                </label>
                <select
                  value={pickCatalogId}
                  onChange={(e) => setPickCatalogId(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-1.5 font-semibold"
                >
                  <option value="">-- Select Ingredient --</option>
                  {outletCatalogIngredients.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.unit} • ₹{item.unitPrice})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() =>
                  addCatalogIngredientToList(
                    editTarget.suppliedIngredients,
                    (next) =>
                      setEditTarget({ ...editTarget, suppliedIngredients: next })
                  )
                }
                className="jevan-btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            <div className="space-y-1.5 max-h-52 overflow-y-auto">
              {editTarget.suppliedIngredients.map((ing) => (
                <div
                  key={ing.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#681D1C]/12 bg-white px-3 py-2"
                >
                  <div>
                    <p className="font-bold text-[#1F1210]">{ing.name}</p>
                    <p className="text-[11px] text-[#7F6F69]">
                      {formatINR(ing.rate)} / {ing.unit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEditTarget({
                        ...editTarget,
                        suppliedIngredients: editTarget.suppliedIngredients.filter(
                          (x) => x.id !== ing.id
                        ),
                      })
                    }
                    className="text-[11px] font-semibold text-[#DC4545] hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="jevan-btn-glass rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateSupplierIngredients(
                    editTarget.id,
                    editTarget.suppliedIngredients
                  );
                  setEditTarget(null);
                }}
                className="jevan-btn-primary rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. PURCHASE ORDERS VIEW ("+ Order" -> Vendor -> Vendor Ingredients -> "+") */
/* -------------------------------------------------------------------------- */

interface PurchaseOrdersViewProps {
  outletName: string;
  suppliers: OutletSupplierRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  onCreatePurchaseOrder: (input: {
    vendorName: string;
    items: PurchaseOrderLineItem[];
    expectedDelivery: string;
    notes?: string;
  }) => void;
  onActionToast: (msg: string) => void;
}

export const PurchaseOrdersView: React.FC<PurchaseOrdersViewProps> = ({
  outletName,
  suppliers,
  purchaseOrders,
  onCreatePurchaseOrder,
  onActionToast,
}) => {
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Pending Approval' | 'Approved' | 'Rejected'
  >('All');
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  // Order form state
  const [selectedVendorId, setSelectedVendorId] = useState(
    () => suppliers[0]?.id ?? ''
  );
  const [selectedIngId, setSelectedIngId] = useState('');
  const [orderIngQty, setOrderIngQty] = useState('10');
  const [orderLines, setOrderLines] = useState<PurchaseOrderLineItem[]>([]);
  const [expectedDelivery, setExpectedDelivery] = useState(
    'Tomorrow, 08:00 AM'
  );
  const [orderNotes, setOrderNotes] = useState('');

  const selectedVendor = useMemo(
    () =>
      suppliers.find((s) => s.id === selectedVendorId) ?? suppliers[0] ?? null,
    [suppliers, selectedVendorId]
  );

  const vendorIngredients = selectedVendor?.suppliedIngredients ?? [];

  React.useEffect(() => {
    if (vendorIngredients.length > 0) {
      if (!vendorIngredients.some((v) => v.id === selectedIngId)) {
        setSelectedIngId(vendorIngredients[0].id);
      }
    } else {
      setSelectedIngId('');
    }
  }, [selectedVendorId, vendorIngredients, selectedIngId]);

  const handleVendorChange = (nextVendorId: string) => {
    setSelectedVendorId(nextVendorId);
    setOrderLines([]);
    const v = suppliers.find((s) => s.id === nextVendorId);
    setSelectedIngId(v?.suppliedIngredients[0]?.id ?? '');
  };

  const handleAddLineWithPlus = () => {
    const ing =
      vendorIngredients.find((v) => v.id === selectedIngId) ??
      vendorIngredients[0];
    if (!ing) {
      onActionToast(
        'Selected vendor has no ingredients configured. Add ingredients in Suppliers first.'
      );
      return;
    }
    const qtyToAdd = Math.max(0.5, Number(orderIngQty) || 1);
    setOrderLines((prev) => {
      const existing = prev.find(
        (l) => l.ingredientName.toLowerCase() === ing.name.toLowerCase()
      );
      if (existing) {
        const nextQty = Number((existing.qty + qtyToAdd).toFixed(3));
        return prev.map((l) =>
          l.ingredientName === existing.ingredientName
            ? {
                ...l,
                qty: nextQty,
                amount: Math.round(nextQty * l.rate),
              }
            : l
        );
      }
      return [
        ...prev,
        {
          ingredientName: ing.name,
          qty: qtyToAdd,
          unit: ing.unit,
          rate: ing.rate,
          amount: Math.round(qtyToAdd * ing.rate),
        },
      ];
    });
  };

  const updateLineQty = (ingredientName: string, delta: number) => {
    setOrderLines((prev) =>
      prev
        .map((l) => {
          if (l.ingredientName !== ingredientName) return l;
          const nextQty = Math.max(0, Number((l.qty + delta).toFixed(3)));
          return {
            ...l,
            qty: nextQty,
            amount: Math.round(nextQty * l.rate),
          };
        })
        .filter((l) => l.qty > 0)
    );
  };

  const orderGrandTotal = useMemo(
    () => orderLines.reduce((sum, l) => sum + l.amount, 0),
    [orderLines]
  );

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVendor) return;
    if (orderLines.length === 0) {
      onActionToast(
        'Click the + icon to add at least one ingredient & quantity to your order.'
      );
      return;
    }
    onCreatePurchaseOrder({
      vendorName: selectedVendor.name,
      items: orderLines,
      expectedDelivery: expectedDelivery.trim() || 'Next Day Morning',
      notes: orderNotes.trim() || undefined,
    });
    setOrderLines([]);
    setOrderNotes('');
    setOrderModalOpen(false);
  };

  const filteredPos = useMemo(
    () =>
      purchaseOrders.filter(
        (po) => statusFilter === 'All' || po.status === statusFilter
      ),
    [purchaseOrders, statusFilter]
  );

  return (
    <div className="space-y-4">
      <div className="jevan-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            ['All', 'Pending Approval', 'Approved', 'Rejected'] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                statusFilter === st
                  ? 'jevan-btn-primary'
                  : 'jevan-btn-glass text-[#5A4B46]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setOrderModalOpen(true)}
          className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          Order
        </button>
      </div>

      <div className="jevan-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">PO Number</th>
                <th className="px-3 py-3">Vendor</th>
                <th className="px-3 py-3">Ordered Ingredients &amp; Stock</th>
                <th className="px-3 py-3">Requested</th>
                <th className="px-3 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Owner Approval Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {filteredPos.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-[#7F6F69]"
                  >
                    No purchase orders match this filter. Click{' '}
                    <strong>Order</strong> to raise a new PO for Owner approval.
                  </td>
                </tr>
              ) : (
                filteredPos.map((po) => (
                  <tr key={po.id} className="hover:bg-[#FBF7F1]/80">
                    <td className="px-4 py-3 font-mono font-bold text-[#681D1C]">
                      {po.poNumber}
                    </td>
                    <td className="px-3 py-3 font-semibold text-[#1F1210]">
                      {po.vendorName}
                    </td>
                    <td className="px-3 py-3 text-[#5A4B46] max-w-xs">
                      {po.itemsSummary}
                    </td>
                    <td className="px-3 py-3 text-[#5A4B46]">
                      <p>{po.requestedDate}</p>
                      <p className="text-[10.5px] text-[#7F6F69]">
                        ETA: {po.expectedDelivery}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums">
                      {formatINR(po.totalAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            po.status === 'Approved'
                              ? 'bg-[#E6F6EE] text-[#15965B]'
                              : po.status === 'Rejected'
                              ? 'bg-[#FEE2E2] text-[#DC4545]'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {po.status}
                        </span>
                        {po.receivedAt && (
                          <span className="rounded-full bg-[#E0E7FF] px-2 py-0.5 text-[10px] font-bold text-[#3730A3]">
                            Delivered ({po.grnNo})
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Order Modal */}
      {orderModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setOrderModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitOrder}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-2xl overflow-hidden rounded-2xl shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#EFE7DC]/80 px-5 py-3.5">
              <h2 className="font-display text-base font-bold text-[#1F1210] flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-[#681D1C]" />
                Order Stock — {outletName}
              </h2>
              <button
                type="button"
                onClick={() => setOrderModalOpen(false)}
                className="rounded-lg p-1 text-[#5A4B46] hover:bg-[#681D1C]/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Step 1: Select Vendor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    1. Select Vendor *
                  </label>
                  <select
                    value={selectedVendor?.id ?? ''}
                    onChange={(e) => handleVendorChange(e.target.value)}
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.suppliedIngredients.length} ingredients)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Expected Delivery
                  </label>
                  <input
                    type="text"
                    value={expectedDelivery}
                    onChange={(e) => setExpectedDelivery(e.target.value)}
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                  />
                </div>
              </div>

              {/* Step 2: Select Vendor Ingredient & Click + Icon to Add Quantity */}
              <div className="rounded-2xl border border-[#681D1C]/15 bg-[#FAF6F0]/80 p-4 space-y-3">
                <p className="font-bold text-[#1F1210]">
                  2. Select {selectedVendor?.name ?? 'Vendor'}&apos;s Ingredient
                  &amp; Click + to Add Stock
                </p>

                {vendorIngredients.length === 0 ? (
                  <p className="text-[#DC4545] font-semibold">
                    This vendor has no ingredients assigned yet. Go to Suppliers
                    and attach ingredients to this vendor first.
                  </p>
                ) : (
                  <div className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-12 sm:col-span-6">
                      <label className="block text-[11px] font-semibold text-[#5A4B46] mb-1">
                        Vendor&apos;s Specific Ingredient
                      </label>
                      <select
                        value={selectedIngId}
                        onChange={(e) => setSelectedIngId(e.target.value)}
                        className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
                      >
                        {vendorIngredients.map((ing) => (
                          <option key={ing.id} value={ing.id}>
                            {ing.name} ({formatINR(ing.rate)} / {ing.unit})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-span-8 sm:col-span-4">
                      <label className="block text-[11px] font-semibold text-[#5A4B46] mb-1">
                        Stock Quantity Needed
                      </label>
                      <input
                        type="number"
                        min={0.5}
                        step="0.5"
                        value={orderIngQty}
                        onChange={(e) => setOrderIngQty(e.target.value)}
                        className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-bold text-[#1F1210]"
                      />
                    </div>

                    <div className="col-span-4 sm:col-span-2">
                      <button
                        type="button"
                        onClick={handleAddLineWithPlus}
                        title="Add ingredient stock to order"
                        aria-label="Add selected ingredient to purchase order"
                        className="jevan-btn-primary w-full inline-flex items-center justify-center gap-1 rounded-xl py-2 font-bold cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        Add
                      </button>
                    </div>
                  </div>
                )}

                {/* Added Order Items Table */}
                {orderLines.length > 0 && (
                  <div className="overflow-x-auto rounded-xl border border-[#681D1C]/12 bg-white">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#681D1C]/10 bg-[#EFE7DC]/60 text-[10.5px] font-bold uppercase text-[#5A4B46]">
                          <th className="px-3 py-2">Ingredient</th>
                          <th className="px-3 py-2 text-center">Quantity</th>
                          <th className="px-3 py-2 text-right">Rate</th>
                          <th className="px-3 py-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#681D1C]/10">
                        {orderLines.map((line) => (
                          <tr key={line.ingredientName}>
                            <td className="px-3 py-2 font-bold text-[#1F1210]">
                              {line.ingredientName}
                            </td>
                            <td className="px-3 py-2">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateLineQty(line.ingredientName, -1)
                                  }
                                  className="jevan-btn-glass h-6 w-6 rounded-md inline-flex items-center justify-center cursor-pointer"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="min-w-[56px] text-center font-bold tabular-nums">
                                  {line.qty} {line.unit}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateLineQty(line.ingredientName, 1)
                                  }
                                  className="jevan-btn-glass h-6 w-6 rounded-md inline-flex items-center justify-center cursor-pointer"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums text-[#5A4B46]">
                              {formatINR(line.rate)}
                            </td>
                            <td className="px-3 py-2 text-right font-bold tabular-nums text-[#681D1C]">
                              {formatINR(line.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Order Notes for Owner / Vendor (Optional)
                </label>
                <input
                  type="text"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Urgent morning kitchen replenishment..."
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
            </div>

            <div className="border-t border-[#681D1C]/12 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs">
                Order Total:{' '}
                <strong className="font-display text-sm text-[#681D1C] tabular-nums">
                  {formatINR(orderGrandTotal)}
                </strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOrderModalOpen(false)}
                  className="jevan-btn-glass rounded-xl px-4 py-2 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="jevan-btn-primary rounded-xl px-4 py-2 font-semibold cursor-pointer"
                >
                  Send to Owner for Approval
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. GOODS RECEIVED (GRN) VIEW (Owner-Approved POs + Confirmation Checkbox)  */
/* -------------------------------------------------------------------------- */

interface GoodsReceivedViewProps {
  outletName: string;
  approvedPendingDelivery: PurchaseOrderRecord[];
  grns: OutletGrnRecord[];
  onConfirmPoDelivered: (poId: string) => void;
}

export const GoodsReceivedView: React.FC<GoodsReceivedViewProps> = ({
  outletName,
  approvedPendingDelivery,
  grns,
  onConfirmPoDelivered,
}) => {
  return (
    <div className="space-y-4">
      {/* Owner-Approved Orders Waiting for Delivery Confirmation Checkbox */}
      <section className="jevan-card overflow-hidden">
        <div className="border-b border-[#681D1C]/12 bg-[#FAF6F0]/80 px-4 py-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-[#1F1210] flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[#15965B]" />
              Owner-Approved Orders — Confirm Goods Delivered (
              {approvedPendingDelivery.length})
            </h2>
            <p className="text-[11px] text-[#5A4B46]">
              Check the box once goods have been delivered to{' '}
              <strong>{outletName}</strong> successfully to confirm GRN receipt
              and move into Purchase History.
            </p>
          </div>
        </div>

        {approvedPendingDelivery.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#7F6F69]">
            No approved purchase orders pending delivery confirmation. Create an
            order in <strong>Purchase Orders</strong> and approve it on the{' '}
            <strong>Owner Dashboard</strong> to receive goods here.
          </div>
        ) : (
          <div className="divide-y divide-[#681D1C]/10">
            {approvedPendingDelivery.map((po) => (
              <div
                key={po.id}
                className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-4 hover:bg-[#FBF7F1]/80"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-[#681D1C]">
                      {po.poNumber}
                    </span>
                    <span className="rounded-full bg-[#E6F6EE] px-2 py-0.5 text-[10.5px] font-bold text-[#15965B]">
                      Approved by Owner
                    </span>
                    <span className="text-[#7F6F69]">
                      • ETA: {po.expectedDelivery}
                    </span>
                  </div>
                  <p className="font-bold text-[#1F1210]">{po.vendorName}</p>
                  <p className="text-[#5A4B46]">{po.itemsSummary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="text-right text-xs">
                    <p className="text-[10.5px] text-[#7F6F69]">Order Value</p>
                    <p className="font-display text-sm font-bold text-[#1F1210] tabular-nums">
                      {formatINR(po.totalAmount)}
                    </p>
                  </div>

                  <label className="inline-flex items-center gap-2.5 rounded-xl border border-[#15965B]/35 bg-[#E6F6EE]/70 px-3.5 py-2 text-xs font-bold text-[#15965B] cursor-pointer hover:bg-[#E6F6EE] transition-colors">
                    <input
                      type="checkbox"
                      checked={false}
                      onChange={() => onConfirmPoDelivered(po.id)}
                      className="h-4 w-4 accent-[#15965B] cursor-pointer"
                    />
                    <span>Goods Delivered — Confirm Received</span>
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Verified GRN Register */}
      <section className="jevan-card overflow-hidden">
        <div className="border-b border-[#681D1C]/12 px-4 py-3 sm:px-5">
          <h3 className="font-display text-sm font-bold text-[#1F1210]">
            Confirmed Goods Received Notes (GRN Log)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#F8F3EB] text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">GRN No</th>
                <th className="px-3 py-3">Against PO</th>
                <th className="px-3 py-3">Supplier</th>
                <th className="px-3 py-3">Items Received</th>
                <th className="px-3 py-3">Received</th>
                <th className="px-3 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {grns.map((grn) => (
                <tr key={grn.id} className="hover:bg-[#FBF7F1]/80">
                  <td className="px-4 py-3 font-bold text-[#681D1C]">
                    {grn.grnNo}
                  </td>
                  <td className="px-3 py-3 font-mono text-[#5A4B46]">
                    {grn.poNumber}
                  </td>
                  <td className="px-3 py-3 font-semibold text-[#1F1210]">
                    {grn.supplierName}
                  </td>
                  <td className="px-3 py-3 text-[#5A4B46] max-w-xs truncate">
                    {grn.itemsSummary ?? `${grn.itemsCount} item(s)`}
                  </td>
                  <td className="px-3 py-3 text-[#5A4B46]">
                    {grn.receivedDate}
                  </td>
                  <td className="px-3 py-3 text-right font-bold tabular-nums">
                    {formatINR(grn.totalAmount)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        grn.status === 'Verified'
                          ? 'bg-[#E6F6EE] text-[#15965B]'
                          : 'bg-[#FEF3C7] text-[#B45309]'
                      }`}
                    >
                      <PackageCheck className="h-3 w-3" />
                      {grn.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. PURCHASE HISTORY VIEW (Completed / Delivered Purchase Orders)           */
/* -------------------------------------------------------------------------- */

interface PurchaseHistoryViewProps {
  outletName: string;
  receivedOrders: PurchaseOrderRecord[];
}

export const PurchaseHistoryView: React.FC<PurchaseHistoryViewProps> = ({
  outletName,
  receivedOrders,
}) => {
  const [search, setSearch] = useState('');
  const [detailPo, setDetailPo] = useState<PurchaseOrderRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return receivedOrders;
    return receivedOrders.filter(
      (po) =>
        po.poNumber.toLowerCase().includes(q) ||
        (po.grnNo ?? '').toLowerCase().includes(q) ||
        po.vendorName.toLowerCase().includes(q) ||
        po.itemsSummary.toLowerCase().includes(q)
    );
  }, [receivedOrders, search]);

  return (
    <div className="space-y-4">
      <div className="jevan-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#1F1210]">
          <History className="h-4 w-4 text-[#681D1C]" />
          <span>
            Received Purchase History — {outletName} ({filtered.length} orders)
          </span>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F6F69]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PO, GRN, vendor, item..."
            className="w-full rounded-xl border border-[#681D1C]/18 bg-white pl-8.5 pr-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
          />
        </div>
      </div>

      <div className="jevan-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">PO / GRN No</th>
                <th className="px-3 py-3">Vendor</th>
                <th className="px-3 py-3">Ordered Stock Summary</th>
                <th className="px-3 py-3">Received At</th>
                <th className="px-3 py-3 text-right">Amount</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-[#7F6F69]"
                  >
                    No received purchase history yet. Confirm delivery on{' '}
                    <strong>Goods Received (GRN)</strong> to log completed
                    orders here.
                  </td>
                </tr>
              ) : (
                filtered.map((po) => (
                  <tr key={po.id} className="hover:bg-[#FBF7F1]/80">
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-[#681D1C]">
                        {po.poNumber}
                      </p>
                      {po.grnNo && (
                        <p className="text-[10.5px] font-semibold text-[#15965B]">
                          {po.grnNo}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3 font-semibold text-[#1F1210]">
                      {po.vendorName}
                    </td>
                    <td className="px-3 py-3 text-[#5A4B46] max-w-xs">
                      {po.itemsSummary}
                    </td>
                    <td className="px-3 py-3 text-[#5A4B46]">
                      {po.receivedAt ?? po.requestedDate}
                    </td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums">
                      {formatINR(po.totalAmount)}
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-[11px] font-bold text-[#15965B]">
                        <CheckCircle2 className="h-3 w-3" />
                        Received
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDetailPo(po)}
                        className="jevan-btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Purchase Order Detail Modal */}
      {detailPo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setDetailPo(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-lg rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono font-bold text-[#681D1C]">
                  {detailPo.poNumber} {detailPo.grnNo ? `• ${detailPo.grnNo}` : ''}
                </p>
                <h2 className="font-display text-base font-bold text-[#1F1210]">
                  {detailPo.vendorName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailPo(null)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {detailPo.items && detailPo.items.length > 0 ? (
              <div className="rounded-xl border border-[#681D1C]/12 bg-white overflow-hidden">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#681D1C]/10 bg-[#FAF6F0] text-[10.5px] font-bold uppercase text-[#5A4B46]">
                      <th className="px-3 py-2">Ingredient</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Rate</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#681D1C]/10">
                    {detailPo.items.map((it) => (
                      <tr key={it.ingredientName}>
                        <td className="px-3 py-2 font-semibold">
                          {it.ingredientName}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {it.qty} {it.unit}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatINR(it.rate)}
                        </td>
                        <td className="px-3 py-2 text-right font-bold tabular-nums">
                          {formatINR(it.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="jevan-glass-subtle rounded-xl p-3">
                <p className="font-semibold text-[#1F1210]">
                  {detailPo.itemsSummary}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[#681D1C]/10 pt-3 font-bold">
              <span>Received: {detailPo.receivedAt ?? detailPo.requestedDate}</span>
              <span className="font-display text-sm text-[#681D1C] tabular-nums">
                Total: {formatINR(detailPo.totalAmount)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. SUPPLIER PAYMENTS VIEW (Manual Payment Record Entry + History)          */
/* -------------------------------------------------------------------------- */

interface SupplierPaymentsViewProps {
  outletName: string;
  suppliers: OutletSupplierRecord[];
  payments: SupplierPaymentRecord[];
  onAddPaymentRecord: (
    payment: Omit<SupplierPaymentRecord, 'id' | 'outletId'>
  ) => void;
}

export const SupplierPaymentsView: React.FC<SupplierPaymentsViewProps> = ({
  outletName,
  suppliers,
  payments,
  onAddPaymentRecord,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [supplierId, setSupplierId] = useState(() => suppliers[0]?.id ?? '');
  const [amountPaid, setAmountPaid] = useState('');
  const [paymentMode, setPaymentMode] =
    useState<SupplierPaymentRecord['paymentMode']>('UPI');
  const [paymentDate, setPaymentDate] = useState('2026-12-14');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');

  const selectedSupplier = useMemo(
    () =>
      suppliers.find((s) => s.id === supplierId) ?? suppliers[0] ?? null,
    [suppliers, supplierId]
  );

  const openModalForSupplier = (sup?: OutletSupplierRecord) => {
    const target = sup ?? suppliers[0];
    if (target) {
      setSupplierId(target.id);
      setAmountPaid(
        target.outstandingPayable > 0
          ? String(target.outstandingPayable)
          : '1000'
      );
    }
    setReferenceNo(`PAY-${Math.floor(1000 + Math.random() * 8999)}`);
    setModalOpen(true);
  };

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;
    const amt = Math.max(1, Number(amountPaid) || 0);
    onAddPaymentRecord({
      supplierId: selectedSupplier.id,
      supplierName: selectedSupplier.name,
      amountPaid: amt,
      paymentMode,
      paymentDate,
      referenceNo: referenceNo.trim() || `UTR-${Date.now().toString().slice(-6)}`,
      notes: notes.trim() || undefined,
    });
    setAmountPaid('');
    setNotes('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="jevan-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm sm:text-base font-bold text-[#1F1210] flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#681D1C]" />
            Supplier Payments — {outletName}
          </h2>
          <p className="text-[11px] text-[#5A4B46]">
            Outstanding vendor payables &amp; manually recorded payment entries
          </p>
        </div>

        <button
          type="button"
          onClick={() => openModalForSupplier()}
          className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Payment Record
        </button>
      </div>

      {/* Outstanding Balances */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {suppliers.map((sup) => (
          <div
            key={sup.id}
            className="jevan-card p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#1F1210]">
                    {sup.name}
                  </h3>
                  <p className="text-[11px] text-[#7F6F69]">{sup.category}</p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                    sup.outstandingPayable > 0
                      ? 'bg-[#FEF3C7] text-[#B45309]'
                      : 'bg-[#E6F6EE] text-[#15965B]'
                  }`}
                >
                  {sup.outstandingPayable > 0 ? 'Payable Due' : 'Settled'}
                </span>
              </div>
              <p className="mt-2 font-display text-lg font-bold text-[#681D1C] tabular-nums">
                {formatINR(sup.outstandingPayable)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => openModalForSupplier(sup)}
              className="jevan-btn-glass w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold text-[#681D1C] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Record Manual Payment
            </button>
          </div>
        ))}
      </div>

      {/* Manual Payment Records Ledger */}
      <div className="jevan-card overflow-hidden">
        <div className="border-b border-[#681D1C]/12 px-4 py-3 sm:px-5">
          <h3 className="font-display text-sm font-bold text-[#1F1210]">
            Recorded Supplier Payments ({payments.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#681D1C]/12 bg-[#EFE7DC]/75 text-[11px] font-bold uppercase tracking-wider text-[#5A4B46]">
                <th className="px-4 py-3">Date</th>
                <th className="px-3 py-3">Supplier</th>
                <th className="px-3 py-3">Mode</th>
                <th className="px-3 py-3">Reference / UTR</th>
                <th className="px-3 py-3">Remarks</th>
                <th className="px-4 py-3 text-right">Amount Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/10">
              {payments.map((pay) => (
                <tr key={pay.id} className="hover:bg-[#FBF7F1]/80">
                  <td className="px-4 py-3 text-[#5A4B46]">
                    {pay.paymentDate}
                  </td>
                  <td className="px-3 py-3 font-bold text-[#1F1210]">
                    {pay.supplierName}
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded-md bg-[#F7EAE0] px-2 py-0.5 text-[10.5px] font-bold text-[#681D1C]">
                      {pay.paymentMode}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono text-[11px] text-[#5A4B46]">
                    {pay.referenceNo}
                  </td>
                  <td className="px-3 py-3 text-[#5A4B46]">
                    {pay.notes ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#15965B] tabular-nums">
                    {formatINR(pay.amountPaid)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Manual Payment Record Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/45 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitPayment}
            onClick={(e) => e.stopPropagation()}
            className="jevan-glass-popover w-full max-w-md rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1F1210]">
                Add Supplier Payment Record
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Select Supplier *
                </label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold text-[#1F1210]"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (Due: {formatINR(s.outstandingPayable)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Amount Paid (₹) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    placeholder="5000"
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Payment Mode *
                  </label>
                  <select
                    value={paymentMode}
                    onChange={(e) =>
                      setPaymentMode(
                        e.target.value as SupplierPaymentRecord['paymentMode']
                      )
                    }
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2 font-semibold"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5A4B46] mb-1">
                    Reference / UTR No.
                  </label>
                  <input
                    type="text"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="UTR / Cheque / Ref"
                    className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#5A4B46] mb-1">
                  Remarks / Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Bill no, partial settlement notes..."
                  className="w-full rounded-xl border border-[#681D1C]/20 bg-white px-3 py-2"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="jevan-btn-glass rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="jevan-btn-primary rounded-xl px-4 py-2 font-semibold cursor-pointer"
              >
                Save Payment Record
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
