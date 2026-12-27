import { Table, TableStatus } from './types/pos';

/** Server table -> screen table. `savedItems` is what the kitchen already has. */
export function toPosTable(t: any): Table {
  const items = (t.items || []).map((i: any, idx: number) => ({
    id: `${t.tableId}-${idx}`,
    name: i.portion === 'Half' ? `${i.name} (Half)` : i.name,
    marathiName: i.marathiName,
    price: i.price,
    quantity: i.quantity,
    category: i.category || 'Main Course',
    notes: i.notes,
    isVeg: i.isVeg,
    selectedVariation: i.selectedVariation || undefined,
    selectedAddons: i.selectedAddons?.length ? i.selectedAddons : undefined,
  }));
  return {
    id: t.tableId,
    zone: t.zone || 'AC',
    status: (['blank', 'running', 'printed', 'paid', 'kot'].includes(t.status) ? t.status : 'blank') as TableStatus,
    durationMinutes: t.seatedAt ? Math.max(1, Math.round((Date.now() - new Date(t.seatedAt).getTime()) / 60000)) : 0,
    amount: t.amount || 0,
    discount: t.discount || 0,
    guests: t.guests || t.seats || 4,
    serverName: t.serverName || '',
    billNo: t.billNo || undefined,
    kotNo: t.kotNo || undefined,
    seatedAt: t.seatedAt ? new Date(t.seatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
    customerName: t.customerName || undefined,
    customerPhone: t.customerPhone || undefined,
    items,
    savedItems: items,
  };
}
