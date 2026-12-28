import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Package,
  Plus,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Store,
  Trash2,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { API_BASE, apiRequest, getToken } from '../services/api';

type PanelTab = 'analytics' | 'staff' | 'menu' | 'inventory' | 'purchases' | 'expenses' | 'gst' | 'audit' | 'settings';

export const LiveManagementPanel: React.FC = () => {
  const [tab, setTab] = useState<PanelTab>('analytics');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [overview, setOverview] = useState<any>(null);
  const [staff, setStaff] = useState<any[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [invItems, setInvItems] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [gstReport, setGstReport] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);

  // Forms
  const [newUser, setNewUser] = useState({ username: '', email: '', displayName: '', role: 'captain', password: '' });
  const [newDish, setNewDish] = useState({ code: '', name: '', category: 'Main Course', price: '', veg: true });
  const [newInv, setNewInv] = useState({ sku: '', name: '', category: 'Ingredients', availableQty: '', minStockLevel: '5', unit: 'kg', unitCost: '' });
  const [newSup, setNewSup] = useState({ name: '', phone: '', category: 'Ingredients' });
  const [newExp, setNewExp] = useState({ title: '', category: 'Ingredients', amount: '', paymentMode: 'Cash' });

  const flash = (type: 'ok' | 'err', text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const load = useCallback(async () => {
    if (!getToken()) return;
    try {
      if (tab === 'analytics') setOverview(await apiRequest('/api/reports/overview?range=month'));
      else if (tab === 'staff') setStaff((await apiRequest('/api/auth/users')).users || []);
      else if (tab === 'menu') setMenuItems((await apiRequest('/api/menu')).items || []);
      else if (tab === 'inventory') setInvItems((await apiRequest('/api/inventory/items')).items || []);
      else if (tab === 'purchases') {
        const [s, p] = await Promise.all([apiRequest('/api/inventory/suppliers'), apiRequest('/api/inventory/purchases')]);
        setSuppliers(s.suppliers || []);
        setPurchases(p.purchases || []);
      } else if (tab === 'expenses') setExpenses((await apiRequest('/api/inventory/expenses')).expenses || []);
      else if (tab === 'gst') setGstReport(await apiRequest('/api/reports/gst?range=month'));
      else if (tab === 'audit') setAuditLogs((await apiRequest('/api/audit-logs?limit=80')).logs || []);
      else if (tab === 'settings') setSettings((await apiRequest('/api/settings')).settings);
    } catch (err: any) {
      flash('err', err.message);
    }
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  const handleBackupExport = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/backup/export`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error('Backup export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jevan-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      flash('ok', 'Database backup downloaded.');
    } catch (err: any) {
      flash('err', err.message);
    }
  };

  const tabs: { id: PanelTab; label: string; icon: any }[] = [
    { id: 'analytics', label: 'Top Items & Payments', icon: Store },
    { id: 'staff', label: 'Staff & Roles', icon: Users },
    { id: 'menu', label: 'Live Menu', icon: UtensilsCrossed },
    { id: 'inventory', label: 'Inventory & Wastage', icon: Package },
    { id: 'purchases', label: 'Suppliers & POs', icon: Package },
    { id: 'expenses', label: 'Expenses', icon: Receipt },
    { id: 'gst', label: 'GST Invoices', icon: Receipt },
    { id: 'audit', label: 'Audit Logs', icon: ShieldCheck },
    { id: 'settings', label: 'Restaurant Profile', icon: Store },
  ];

  return (
    <section className="jevan-card rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#1F1210]">Live Operations Command Center (MongoDB)</h2>
          <p className="text-xs text-[#7F6F69]">Every action below reads and writes directly to your real restaurant database.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={load} className="jevan-btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button type="button" onClick={handleBackupExport} className="jevan-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer">
            <Download className="h-3.5 w-3.5" /> Export Backup JSON
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-[#681D1C]/10 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                tab === t.id ? 'bg-[#681D1C] text-white' : 'bg-[#F4ECE0] text-[#5A4B46] hover:bg-[#EBDDCC]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {msg && (
        <div className={`rounded-xl px-3 py-2 text-xs font-semibold ${msg.type === 'ok' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {msg.text}
        </div>
      )}

      {tab === 'analytics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-[#681D1C]/10 p-3 bg-white/70">
            <h3 className="font-bold text-[#1F1210] mb-2">Best-Selling Items (Last 30 Days)</h3>
            {!overview?.topItems?.length ? (
              <p className="text-[#7F6F69]">No completed sales yet.</p>
            ) : (
              <table className="w-full text-left">
                <thead><tr className="border-b text-[#7F6F69]"><th className="py-1">Dish</th><th>Qty</th><th className="text-right">Revenue</th></tr></thead>
                <tbody>
                  {overview.topItems.slice(0, 8).map((it: any) => (
                    <tr key={it.name} className="border-b border-[#681D1C]/5">
                      <td className="py-1.5 font-semibold">{it.name}</td><td>{it.qty}</td><td className="text-right font-bold">₹{it.revenue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="rounded-xl border border-[#681D1C]/10 p-3 bg-white/70">
            <h3 className="font-bold text-[#1F1210] mb-2">Sales by Payment Method (Last 30 Days)</h3>
            {!overview?.paymentBreakdown?.length ? (
              <p className="text-[#7F6F69]">No payments recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {overview.paymentBreakdown.map((p: any) => (
                  <li key={p.method} className="flex justify-between border-b border-[#681D1C]/5 pb-1">
                    <span className="font-semibold">{p.method}</span><span className="font-bold">₹{p.amount}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === 'staff' && (
        <div className="space-y-3 text-xs">
          <form
            className="grid grid-cols-1 sm:grid-cols-6 gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const portals = newUser.role === 'owner' ? ['outlets', 'jevan-store', 'pos', 'captain', 'kitchen']
                  : newUser.role === 'kitchen' ? ['kitchen']
                  : newUser.role === 'captain' ? ['captain', 'pos']
                  : newUser.role === 'cashier' ? ['pos']
                  : ['jevan-store', 'pos', 'kitchen'];
                await apiRequest('/api/auth/users', { method: 'POST', body: JSON.stringify({ ...newUser, allowedPortals: portals }) });
                setNewUser({ username: '', email: '', displayName: '', role: 'captain', password: '' });
                flash('ok', 'Staff account created.');
                load();
              } catch (err: any) { flash('err', err.message); }
            }}
          >
            <input required placeholder="Full Name" className="rounded-lg border px-2 py-1.5" value={newUser.displayName} onChange={(e) => setNewUser({ ...newUser, displayName: e.target.value })} />
            <input required placeholder="Username" className="rounded-lg border px-2 py-1.5" value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} />
            <input required type="email" placeholder="Email" className="rounded-lg border px-2 py-1.5" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
            <select className="rounded-lg border px-2 py-1.5" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
              <option value="manager">Manager</option><option value="cashier">Cashier</option>
              <option value="captain">Captain</option><option value="kitchen">Kitchen Staff</option><option value="admin">Admin</option>
            </select>
            <input required minLength={8} type="password" placeholder="Password (8+ chars)" className="rounded-lg border px-2 py-1.5" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
            <button type="submit" className="jevan-btn-primary rounded-lg px-3 py-1.5 font-bold cursor-pointer inline-flex items-center justify-center gap-1"><Plus className="h-3.5 w-3.5" /> Add</button>
          </form>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead><tr className="border-b text-[#7F6F69]"><th className="py-1.5">Name</th><th>Username</th><th>Role</th><th>Status</th><th className="text-right">Action</th></tr></thead>
              <tbody>
                {staff.map((u) => (
                  <tr key={u._id} className="border-b border-[#681D1C]/5">
                    <td className="py-2 font-semibold">{u.displayName}</td><td>{u.username}</td><td className="uppercase">{u.role}</td><td>{u.status}</td>
                    <td className="text-right space-x-2">
                      {u.role !== 'owner' && (
                        <>
                          <button type="button" className="text-[#681D1C] font-semibold cursor-pointer" onClick={async () => {
                            await apiRequest(`/api/auth/users/${u._id}`, { method: 'PATCH', body: JSON.stringify({ status: u.status === 'Suspended' ? 'Active' : 'Suspended' }) });
                            load();
                          }}>{u.status === 'Suspended' ? 'Activate' : 'Suspend'}</button>
                          <button type="button" className="text-red-600 cursor-pointer" onClick={async () => {
                            if (!confirm(`Delete ${u.username}?`)) return;
                            await apiRequest(`/api/auth/users/${u._id}`, { method: 'DELETE' });
                            load();
                          }}><Trash2 className="h-3.5 w-3.5 inline" /></button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'menu' && (
        <div className="space-y-3 text-xs">
          <form className="grid grid-cols-1 sm:grid-cols-6 gap-2" onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiRequest('/api/menu', { method: 'POST', body: JSON.stringify({ ...newDish, price: Number(newDish.price) }) });
              setNewDish({ code: '', name: '', category: 'Main Course', price: '', veg: true });
              flash('ok', 'Menu item saved.'); load();
            } catch (err: any) { flash('err', err.message); }
          }}>
            <input required placeholder="Code (e.g. MC-10)" className="rounded-lg border px-2 py-1.5" value={newDish.code} onChange={(e) => setNewDish({ ...newDish, code: e.target.value })} />
            <input required placeholder="Dish Name" className="rounded-lg border px-2 py-1.5" value={newDish.name} onChange={(e) => setNewDish({ ...newDish, name: e.target.value })} />
            <input required placeholder="Category" className="rounded-lg border px-2 py-1.5" value={newDish.category} onChange={(e) => setNewDish({ ...newDish, category: e.target.value })} />
            <input required type="number" min="0" placeholder="Price ₹" className="rounded-lg border px-2 py-1.5" value={newDish.price} onChange={(e) => setNewDish({ ...newDish, price: e.target.value })} />
            <select className="rounded-lg border px-2 py-1.5" value={String(newDish.veg)} onChange={(e) => setNewDish({ ...newDish, veg: e.target.value === 'true' })}>
              <option value="true">Veg</option><option value="false">Non-Veg</option>
            </select>
            <button type="submit" className="jevan-btn-primary rounded-lg px-3 py-1.5 font-bold cursor-pointer">Add Dish</button>
          </form>
          <div className="overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-left">
              <thead><tr className="border-b text-[#7F6F69]"><th className="py-1.5">Dish</th><th>Category</th><th>Price</th><th>Status</th><th className="text-right">Action</th></tr></thead>
              <tbody>
                {menuItems.length === 0 ? <tr><td colSpan={5} className="py-4 text-[#7F6F69]">No menu items yet. Add your first dish above.</td></tr> : menuItems.map((m) => (
                  <tr key={m._id} className="border-b border-[#681D1C]/5">
                    <td className="py-1.5 font-semibold">{m.name}</td><td>{m.category}</td><td>₹{m.price}</td><td>{m.available ? 'Available' : 'Sold Out'}</td>
                    <td className="text-right space-x-2">
                      <button type="button" className="text-[#681D1C] font-semibold cursor-pointer" onClick={async () => { await apiRequest(`/api/menu/${m._id}/toggle`, { method: 'PATCH', body: JSON.stringify({}) }); load(); }}>Toggle</button>
                      <button type="button" className="text-red-600 cursor-pointer" onClick={async () => { if (!confirm(`Delete ${m.name}?`)) return; await apiRequest(`/api/menu/${m._id}`, { method: 'DELETE' }); load(); }}><Trash2 className="h-3.5 w-3.5 inline" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="space-y-3 text-xs">
          <form className="grid grid-cols-2 sm:grid-cols-6 gap-2" onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiRequest('/api/inventory/items', { method: 'POST', body: JSON.stringify({ ...newInv, availableQty: Number(newInv.availableQty), minStockLevel: Number(newInv.minStockLevel), unitCost: Number(newInv.unitCost) }) });
              setNewInv({ sku: '', name: '', category: 'Ingredients', availableQty: '', minStockLevel: '5', unit: 'kg', unitCost: '' });
              flash('ok', 'Inventory item created.'); load();
            } catch (err: any) { flash('err', err.message); }
          }}>
            <input required placeholder="SKU" className="rounded-lg border px-2 py-1.5" value={newInv.sku} onChange={(e) => setNewInv({ ...newInv, sku: e.target.value })} />
            <input required placeholder="Item Name" className="rounded-lg border px-2 py-1.5" value={newInv.name} onChange={(e) => setNewInv({ ...newInv, name: e.target.value })} />
            <input required type="number" step="0.01" placeholder="Opening Qty" className="rounded-lg border px-2 py-1.5" value={newInv.availableQty} onChange={(e) => setNewInv({ ...newInv, availableQty: e.target.value })} />
            <input placeholder="Unit (kg/L/pcs)" className="rounded-lg border px-2 py-1.5" value={newInv.unit} onChange={(e) => setNewInv({ ...newInv, unit: e.target.value })} />
            <input type="number" placeholder="Cost ₹/unit" className="rounded-lg border px-2 py-1.5" value={newInv.unitCost} onChange={(e) => setNewInv({ ...newInv, unitCost: e.target.value })} />
            <button type="submit" className="jevan-btn-primary rounded-lg px-3 py-1.5 font-bold cursor-pointer">Add Item</button>
          </form>
          <table className="w-full text-left">
            <thead><tr className="border-b text-[#7F6F69]"><th className="py-1.5">SKU</th><th>Item</th><th>On Hand</th><th>Min</th><th className="text-right">Record Movement</th></tr></thead>
            <tbody>
              {invItems.length === 0 ? <tr><td colSpan={5} className="py-4 text-[#7F6F69]">No inventory items yet.</td></tr> : invItems.map((it) => (
                <tr key={it._id} className="border-b border-[#681D1C]/5">
                  <td className="py-1.5">{it.sku}</td><td className="font-semibold">{it.name}</td>
                  <td className={it.availableQty <= it.minStockLevel ? 'text-red-600 font-bold' : ''}>{it.availableQty} {it.unit}</td>
                  <td>{it.minStockLevel}</td>
                  <td className="text-right space-x-2">
                    <button type="button" className="text-emerald-700 font-semibold cursor-pointer" onClick={async () => {
                      const q = Number(prompt(`Stock IN quantity (${it.unit}) for ${it.name}:`));
                      if (q > 0) { await apiRequest(`/api/inventory/items/${it._id}/move`, { method: 'POST', body: JSON.stringify({ type: 'in', quantity: q, reason: 'Manual restock' }) }); load(); }
                    }}>+ In</button>
                    <button type="button" className="text-amber-700 font-semibold cursor-pointer" onClick={async () => {
                      const q = Number(prompt(`WASTAGE quantity (${it.unit}) for ${it.name}:`));
                      if (q > 0) { await apiRequest(`/api/inventory/items/${it._id}/move`, { method: 'POST', body: JSON.stringify({ type: 'wastage', quantity: q, reason: 'Kitchen wastage' }) }); load(); }
                    }}>- Wastage</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'purchases' && (
        <div className="space-y-3 text-xs">
          <form className="flex flex-wrap gap-2" onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiRequest('/api/inventory/suppliers', { method: 'POST', body: JSON.stringify(newSup) });
              setNewSup({ name: '', phone: '', category: 'Ingredients' });
              flash('ok', 'Supplier added.'); load();
            } catch (err: any) { flash('err', err.message); }
          }}>
            <input required placeholder="Supplier Name" className="rounded-lg border px-2 py-1.5" value={newSup.name} onChange={(e) => setNewSup({ ...newSup, name: e.target.value })} />
            <input placeholder="Phone" className="rounded-lg border px-2 py-1.5" value={newSup.phone} onChange={(e) => setNewSup({ ...newSup, phone: e.target.value })} />
            <input placeholder="Category" className="rounded-lg border px-2 py-1.5" value={newSup.category} onChange={(e) => setNewSup({ ...newSup, category: e.target.value })} />
            <button type="submit" className="jevan-btn-primary rounded-lg px-3 py-1.5 font-bold cursor-pointer">Add Supplier</button>
          </form>
          <p className="font-semibold">Suppliers: {suppliers.length ? suppliers.map((s) => s.name).join(', ') : 'None added yet'}</p>
          <p className="font-semibold">Purchase Orders: {purchases.length}</p>
          {purchases.map((po) => (
            <div key={po._id} className="flex items-center justify-between border-b py-1.5">
              <span><strong>{po.poNumber}</strong> · {po.supplierName} · ₹{po.totalAmount} ({po.status})</span>
              {po.status === 'ordered' && (
                <button type="button" className="text-emerald-700 font-bold cursor-pointer" onClick={async () => {
                  await apiRequest(`/api/inventory/purchases/${po._id}/receive`, { method: 'POST' }); flash('ok', `${po.poNumber} received & stock updated.`); load();
                }}>Mark Received</button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'expenses' && (
        <div className="space-y-3 text-xs">
          <form className="grid grid-cols-1 sm:grid-cols-5 gap-2" onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiRequest('/api/inventory/expenses', { method: 'POST', body: JSON.stringify({ ...newExp, amount: Number(newExp.amount) }) });
              setNewExp({ title: '', category: 'Ingredients', amount: '', paymentMode: 'Cash' });
              flash('ok', 'Expense recorded.'); load();
            } catch (err: any) { flash('err', err.message); }
          }}>
            <input required placeholder="Expense Title" className="rounded-lg border px-2 py-1.5" value={newExp.title} onChange={(e) => setNewExp({ ...newExp, title: e.target.value })} />
            <select className="rounded-lg border px-2 py-1.5" value={newExp.category} onChange={(e) => setNewExp({ ...newExp, category: e.target.value })}>
              <option>Ingredients</option><option>Utilities</option><option>Rent</option><option>Salary</option><option>Maintenance</option><option>Packaging</option><option>Other</option>
            </select>
            <input required type="number" min="1" placeholder="Amount ₹" className="rounded-lg border px-2 py-1.5" value={newExp.amount} onChange={(e) => setNewExp({ ...newExp, amount: e.target.value })} />
            <select className="rounded-lg border px-2 py-1.5" value={newExp.paymentMode} onChange={(e) => setNewExp({ ...newExp, paymentMode: e.target.value })}>
              <option>Cash</option><option>UPI</option><option>Card</option><option>Bank Transfer</option>
            </select>
            <button type="submit" className="jevan-btn-primary rounded-lg px-3 py-1.5 font-bold cursor-pointer">Log Expense</button>
          </form>
          {expenses.length === 0 ? <p className="text-[#7F6F69]">No expenses recorded yet.</p> : expenses.map((ex) => (
            <div key={ex._id} className="flex justify-between border-b py-1.5">
              <span><strong>{ex.title}</strong> ({ex.category}) · {ex.date}</span><span className="font-bold">₹{ex.amount} · {ex.paymentMode}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'gst' && (
        <div className="space-y-2 text-xs">
          {gstReport && (
            <div className="flex flex-wrap gap-4 rounded-xl bg-[#F6EBDA] p-3 font-semibold">
              <span>Taxable: ₹{gstReport.totals.taxableAmount}</span>
              <span>CGST: ₹{gstReport.totals.cgst}</span>
              <span>SGST: ₹{gstReport.totals.sgst}</span>
              <span>Total GST: ₹{gstReport.totals.totalGst}</span>
              <span>Gross Invoices: ₹{gstReport.totals.grandTotal}</span>
            </div>
          )}
          <div className="overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-left">
              <thead><tr className="border-b text-[#7F6F69]"><th className="py-1.5">Bill</th><th>Date</th><th>Taxable</th><th>CGST</th><th>SGST</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {!gstReport?.invoices?.length ? <tr><td colSpan={6} className="py-4 text-[#7F6F69]">No completed GST invoices yet.</td></tr> : gstReport.invoices.map((inv: any) => (
                  <tr key={inv.billNo} className="border-b border-[#681D1C]/5">
                    <td className="py-1.5 font-semibold">{inv.billNo}</td><td>{inv.date}</td><td>₹{inv.taxableAmount}</td><td>₹{inv.cgst}</td><td>₹{inv.sgst}</td><td className="text-right font-bold">₹{inv.grandTotal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="overflow-x-auto max-h-64 overflow-y-auto text-xs">
          <table className="w-full text-left">
            <thead><tr className="border-b text-[#7F6F69]"><th className="py-1.5">Time</th><th>User</th><th>Role</th><th>Action</th><th>Entity</th></tr></thead>
            <tbody>
              {auditLogs.length === 0 ? <tr><td colSpan={5} className="py-4 text-[#7F6F69]">No audit events yet.</td></tr> : auditLogs.map((l) => (
                <tr key={l._id} className="border-b border-[#681D1C]/5">
                  <td className="py-1.5">{new Date(l.createdAt).toLocaleString('en-IN')}</td><td>{l.username}</td><td>{l.role}</td><td className="font-semibold">{l.action}</td><td>{l.entity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'settings' && settings && (
        <form className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs" onSubmit={async (e) => {
          e.preventDefault();
          try {
            await apiRequest('/api/settings', { method: 'PUT', body: JSON.stringify(settings) });
            flash('ok', 'Restaurant profile & GST/geofence settings saved.');
          } catch (err: any) { flash('err', err.message); }
        }}>
          <label>English Name<input className="mt-1 w-full rounded-lg border px-2 py-1.5" value={settings.restaurantEnglishName || ''} onChange={(e) => setSettings({ ...settings, restaurantEnglishName: e.target.value })} /></label>
          <label>Phone<input className="mt-1 w-full rounded-lg border px-2 py-1.5" value={settings.phone || ''} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} /></label>
          <label>GSTIN<input className="mt-1 w-full rounded-lg border px-2 py-1.5" value={settings.gstin || ''} onChange={(e) => setSettings({ ...settings, gstin: e.target.value })} /></label>
          <label>FSSAI<input className="mt-1 w-full rounded-lg border px-2 py-1.5" value={settings.fssai || ''} onChange={(e) => setSettings({ ...settings, fssai: e.target.value })} /></label>
          <label>CGST %<input type="number" step="0.1" className="mt-1 w-full rounded-lg border px-2 py-1.5" value={settings.cgstRate ?? 2.5} onChange={(e) => setSettings({ ...settings, cgstRate: Number(e.target.value) })} /></label>
          <label>SGST %<input type="number" step="0.1" className="mt-1 w-full rounded-lg border px-2 py-1.5" value={settings.sgstRate ?? 2.5} onChange={(e) => setSettings({ ...settings, sgstRate: Number(e.target.value) })} /></label>
          <label>Geofence Radius (m)<input type="number" min="20" className="mt-1 w-full rounded-lg border px-2 py-1.5" value={settings.geofence?.radiusMeters ?? 150} onChange={(e) => setSettings({ ...settings, geofence: { ...settings.geofence, radiusMeters: Number(e.target.value) } })} /></label>
          <label>UPI ID<input className="mt-1 w-full rounded-lg border px-2 py-1.5" value={settings.printing?.upiId || ''} onChange={(e) => setSettings({ ...settings, printing: { ...settings.printing, upiId: e.target.value } })} /></label>
          <div className="flex items-end"><button type="submit" className="jevan-btn-primary rounded-lg px-4 py-2 font-bold cursor-pointer w-full">Save Live Settings</button></div>
        </form>
      )}
    </section>
  );
};
