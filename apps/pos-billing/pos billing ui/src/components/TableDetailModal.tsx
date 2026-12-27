import React, { useState } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  Printer,
  CreditCard,
  Send,
  Receipt,
  Search,
  CheckCircle2,
  Users,
  UserCheck
} from 'lucide-react';
import { Table, OrderItem } from '../types/pos';
import { MENU_CATALOG } from '../data/mockData';

interface TableDetailModalProps {
  table: Table | null;
  onClose: () => void;
  onUpdateTable: (updated: Table) => void;
  onPrintBill: (table: Table) => void;
  onOpenSettle?: (table: Table) => void;
}

export const TableDetailModal: React.FC<TableDetailModalProps> = ({
  table,
  onClose,
  onUpdateTable,
  onPrintBill,
  onOpenSettle
}) => {
  if (!table) return null;

  const [activeTab, setActiveTab] = useState<'current' | 'add-items'>('current');
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [guestCount, setGuestCount] = useState<number>(table.guests || 2);
  const [serverName, setServerName] = useState<string>(table.serverName || 'Captain Ramesh');

  // Filter menu items
  const filteredCatalog = MENU_CATALOG.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      (item.marathiName && item.marathiName.includes(catalogSearch));
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  // Calculate totals
  const subtotal = table.items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const cgst = subtotal * 0.025;
  const sgst = subtotal * 0.025;
  const grandTotal = Math.round(subtotal + cgst + sgst);

  // Handlers for modifying items
  const handleAddItem = (catalogItem: OrderItem) => {
    const existingIndex = table.items.findIndex((i) => i.id === catalogItem.id);
    const updatedItems = [...table.items];

    if (existingIndex > -1) {
      updatedItems[existingIndex] = {
        ...updatedItems[existingIndex],
        quantity: updatedItems[existingIndex].quantity + 1
      };
    } else {
      updatedItems.push({
        ...catalogItem,
        quantity: 1,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    }

    const newSubtotal = updatedItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
    const newTotal = Math.round(newSubtotal * 1.05);

    onUpdateTable({
      ...table,
      status: table.status === 'blank' ? 'running' : table.status,
      durationMinutes: table.durationMinutes || 1,
      guests: guestCount,
      serverName: serverName,
      kotNo: table.kotNo || `KOT-${Math.floor(400 + Math.random() * 90)}`,
      items: updatedItems,
      amount: newTotal
    });
  };

  const handleUpdateQuantity = (itemId: string, delta: number) => {
    const updatedItems = table.items
      .map((it) => {
        if (it.id === itemId) {
          const newQty = it.quantity + delta;
          return newQty > 0 ? { ...it, quantity: newQty } : null;
        }
        return it;
      })
      .filter(Boolean) as OrderItem[];

    const newSubtotal = updatedItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
    const newTotal = Math.round(newSubtotal * 1.05);

    onUpdateTable({
      ...table,
      status: updatedItems.length === 0 ? 'blank' : table.status,
      items: updatedItems,
      amount: newTotal
    });
  };

  const handleClearTable = () => {
    if (window.confirm(`Vacate and reset Table ${table.id}?`)) {
      onUpdateTable({
        ...table,
        status: 'blank',
        durationMinutes: 0,
        amount: 0,
        guests: 0,
        billNo: undefined,
        kotNo: undefined,
        items: []
      });
      onClose();
    }
  };

  const handleSendKOT = () => {
    onUpdateTable({
      ...table,
      status: 'kot',
      kotNo: table.kotNo || `KOT-${Math.floor(400 + Math.random() * 90)}`
    });
    alert(`KOT for Table ${table.id} successfully sent to Kitchen Display System!`);
  };

  const handlePrintClick = () => {
    const updated: Table = {
      ...table,
      status: 'printed',
      billNo: table.billNo || `B-${Math.floor(1000 + Math.random() * 900)}`,
      amount: grandTotal
    };
    onUpdateTable(updated);
    onPrintBill(updated);
  };

  const handleSettlePay = () => {
    const updated: Table = {
      ...table,
      amount: grandTotal,
      guests: guestCount,
      serverName
    };
    if (onOpenSettle) {
      onOpenSettle(updated);
    } else {
      onUpdateTable({ ...updated, status: 'paid' });
      alert(`Payment of ₹${grandTotal} settled successfully for Table ${table.id}!`);
    }
  };

  const categories = ['All', 'Starter', 'Main Course', 'Thali', 'Breads', 'Dessert', 'Beverages'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-stone-900/60 backdrop-blur-xs select-none animate-fadeIn">
      <div className="bg-[#f7f4ed] w-full max-w-4xl max-h-[92vh] rounded-2xl shadow-2xl border border-[#ded5c2] flex flex-col overflow-hidden">
        {/* Modal Top Header (Warm Parchment & Maroon Software Theme) */}
        <div className="bg-[#ede8dd] px-5 py-3.5 flex items-center justify-between border-b border-[#ded5c2] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#731b21] border border-[#c59b27]/45 flex items-center justify-center font-roman font-bold text-lg text-amber-200 shadow-xs">
              {table.id}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-roman font-bold text-lg text-maroon-950 tracking-normal">
                  Table {table.id}
                </h3>
                <span className="text-[11px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-white text-maroon-900 border border-[#ded5c2]">
                  {table.zone} Zone
                </span>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 uppercase font-mono">
                  {table.status}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600 mt-0.5 font-mono">
                {table.kotNo && <span>KOT: <strong className="text-stone-800">{table.kotNo}</strong></span>}
                {table.billNo && <span>• Bill: <strong className="text-stone-800">{table.billNo}</strong></span>}
                {table.durationMinutes > 0 && <span>• Time: <strong className="text-stone-800">{table.durationMinutes} mins</strong></span>}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close table summary"
            className="p-1.5 rounded-xl bg-white hover:bg-stone-50 text-stone-600 hover:text-maroon-950 border border-[#ded5c2] transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Sub-bar: Navigation Tabs & Table Info Controls */}
        <div className="bg-[#fdfaf6] border-b border-[#ded5c2] px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs flex-shrink-0">
          <div className="inline-flex items-center gap-1 bg-[#ede8dd] p-1 rounded-xl border border-[#ded5c2]">
            <button
              onClick={() => setActiveTab('current')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                activeTab === 'current'
                  ? 'bg-[#731b21] text-[#fdfaf6] shadow-2xs'
                  : 'text-stone-700 hover:text-maroon-950'
              }`}
            >
              Current Order ({table.items.length})
            </button>
            <button
              onClick={() => setActiveTab('add-items')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all inline-flex items-center gap-1 cursor-pointer ${
                activeTab === 'add-items'
                  ? 'bg-[#731b21] text-[#fdfaf6] shadow-2xs'
                  : 'text-stone-700 hover:text-maroon-950'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Items from Menu</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-maroon-800" />
              <span className="text-stone-600 font-semibold">Guests:</span>
              <input
                type="number"
                min={1}
                max={20}
                value={guestCount}
                onChange={(e) => setGuestCount(parseInt(e.target.value) || 1)}
                className="w-12 py-1 px-1.5 text-center font-mono font-bold bg-white border border-[#ded5c2] rounded-lg focus:outline-none focus:border-[#731b21]"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-maroon-800" />
              <span className="text-stone-600 font-semibold">Captain:</span>
              <input
                type="text"
                value={serverName}
                onChange={(e) => setServerName(e.target.value)}
                className="w-28 py-1 px-2 font-semibold bg-white border border-[#ded5c2] rounded-lg focus:outline-none focus:border-[#731b21]"
              />
            </div>
          </div>
        </div>

        {/* Modal Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'current' ? (
            <div>
              {table.items.length === 0 ? (
                <div className="text-center py-12 px-4 bg-white rounded-2xl border border-[#ded5c2]">
                  <div className="w-14 h-14 rounded-full bg-[#fdfaf6] border border-[#ded5c2] text-[#731b21] flex items-center justify-center mx-auto mb-3">
                    <Receipt className="w-7 h-7" />
                  </div>
                  <h4 className="font-roman text-base font-bold text-maroon-950">
                    No active items on Table {table.id}
                  </h4>
                  <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1">
                    This table is currently available. Click &quot;Add Items from Menu&quot; below to seat guests and create an order.
                  </p>
                  <button
                    onClick={() => setActiveTab('add-items')}
                    className="mt-4 btn-premium-maroon px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-white" />
                    <span>Open Menu &amp; Add Items</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Itemized Table */}
                  <div className="border border-[#ded5c2] rounded-xl overflow-hidden bg-white shadow-2xs">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-[#faf7f0] text-stone-500 uppercase font-bold text-[11px] border-b border-[#ded5c2]">
                        <tr>
                          <th className="py-2.5 px-4">Item Details</th>
                          <th className="py-2.5 px-3 text-center">Category</th>
                          <th className="py-2.5 px-3 text-right">Price</th>
                          <th className="py-2.5 px-3 text-center">Qty</th>
                          <th className="py-2.5 px-4 text-right">Total</th>
                          <th className="py-2.5 px-2 text-center w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {table.items.map((item) => (
                          <tr key={item.id} className="hover:bg-[#fdfaf6] transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-bold text-stone-900">{item.name}</div>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#f7f4ed] border border-[#ded5c2] text-maroon-900">
                                {item.category}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-semibold text-stone-600">
                              ₹{item.price.toFixed(2)}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => handleUpdateQuantity(item.id, -1)}
                                  className="w-6 h-6 rounded-md bg-[#f7f4ed] hover:bg-[#ede8dd] border border-[#ded5c2] flex items-center justify-center text-stone-700 active:scale-90 cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="font-mono font-bold text-sm w-6 text-center text-maroon-950">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => handleUpdateQuantity(item.id, 1)}
                                  className="w-6 h-6 rounded-md bg-[#f7f4ed] hover:bg-[#ede8dd] border border-[#ded5c2] flex items-center justify-center text-stone-700 active:scale-90 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-stone-900">
                              ₹{(item.price * item.quantity).toFixed(2)}
                            </td>
                            <td className="py-3 px-2 text-center">
                              <button
                                onClick={() => handleUpdateQuantity(item.id, -item.quantity)}
                                title="Remove item"
                                className="text-stone-400 hover:text-rose-700 p-1 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Summary Totals Box */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-[#fdfaf6] border border-[#ded5c2] text-xs space-y-1.5 flex flex-col justify-center">
                      <div className="font-bold text-maroon-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-[#731b21]" />
                        <span>Kitchen Order Ticket (KOT)</span>
                      </div>
                      <p className="text-[11px] text-stone-600 leading-relaxed">
                        Kitchen orders are dispatched directly to prep stations. Click &quot;Send KOT&quot; to update cooks or proceed to &quot;Settle&quot; to close the bill.
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-[#ded5c2] space-y-1.5 text-xs sm:text-sm shadow-2xs">
                      <div className="flex justify-between text-stone-600">
                        <span>Items Subtotal:</span>
                        <span className="font-mono font-semibold text-stone-800">₹{subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-stone-600">
                        <span>GST (CGST 2.5% + SGST 2.5%):</span>
                        <span className="font-mono font-semibold text-stone-800">₹{(cgst + sgst).toFixed(2)}</span>
                      </div>
                      <div className="pt-2 border-t border-[#e5dccb] flex justify-between items-baseline font-bold text-base text-maroon-950">
                        <span className="font-roman">Grand Total:</span>
                        <span className="font-mono text-lg text-[#731b21]">
                          ₹{grandTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Add Items Catalog View */
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-stone-400" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search menu items..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm bg-white rounded-lg border border-[#ded5c2] focus:outline-none focus:border-[#731b21]"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto w-full pb-1">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                        selectedCategory === cat
                          ? 'bg-[#731b21] border-[#731b21] text-white shadow-2xs'
                          : 'bg-white text-stone-700 border-[#ded5c2] hover:bg-[#fdfaf6]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[50vh] overflow-y-auto pr-1">
                {filteredCatalog.map((catItem) => {
                  const existing = table.items.find((i) => i.id === catItem.id);
                  return (
                    <div
                      key={catItem.id}
                      onClick={() => handleAddItem(catItem)}
                      className="p-3 rounded-xl bg-white border border-[#ded5c2] hover:border-[#731b21] hover:shadow-xs cursor-pointer transition-all flex items-center justify-between group active:scale-98"
                    >
                      <div>
                        <div className="text-xs sm:text-sm font-bold text-stone-900 group-hover:text-[#731b21] transition-colors">
                          {catItem.name}
                        </div>
                        <div className="text-xs font-mono font-bold text-stone-600 mt-1">
                          ₹{catItem.price.toFixed(2)}
                        </div>
                      </div>

                      <div className="flex items-center">
                        {existing ? (
                          <span className="w-7 h-7 rounded-lg bg-[#731b21] text-white font-mono font-bold text-xs flex items-center justify-center shadow-2xs">
                            {existing.quantity}
                          </span>
                        ) : (
                          <div className="w-7 h-7 rounded-lg bg-[#f7f4ed] text-[#731b21] border border-[#ded5c2] flex items-center justify-center group-hover:bg-[#731b21] group-hover:text-white transition-all shadow-2xs">
                            <Plus className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Action Footer */}
        <div className="bg-[#ede8dd] border-t border-[#ded5c2] px-5 py-3 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-2">
            {table.items.length > 0 && (
              <button
                onClick={handleClearTable}
                className="px-3.5 py-2 rounded-lg text-xs font-bold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 hover:border-rose-300 transition-all cursor-pointer"
              >
                Vacate Table
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {table.items.length > 0 && (
              <button
                onClick={handleSendKOT}
                className="btn-premium-secondary px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#731b21]" />
                <span>Send KOT</span>
              </button>
            )}

            {table.items.length > 0 && (
              <button
                onClick={handlePrintClick}
                className="btn-premium-secondary px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[#731b21]" />
                <span>Print Bill</span>
              </button>
            )}

            {table.items.length > 0 && (
              <button
                onClick={handleSettlePay}
                className="btn-premium-maroon px-4 py-2 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CreditCard className="w-4 h-4 text-amber-200" />
                <span>Settle ₹{grandTotal}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
