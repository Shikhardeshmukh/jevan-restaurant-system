// Pure functions (no database) behind table ordering and settlement.
const { round2 } = require('./billingService');

/** "Jeera Rice (Half)" and { name: "Jeera Rice", portion: "Half" } are the same line. */
function normalizeLine(item = {}) {
  let name = String(item.name || '').trim();
  let portion = item.portion || null;
  const m = name.match(/^(.*?)\s*\((Half|Full)\)$/i);
  if (m) { name = m[1]; portion = portion || (m[2].toLowerCase() === 'half' ? 'Half' : 'Full'); }
  if (portion === 'Full' || portion === 'Regular') portion = null;
  return { name, portion };
}

function lineKey(item) {
  const { name, portion } = normalizeLine(item);
  return [name.toLowerCase(), portion || '', item.selectedVariation || '', [...(item.selectedAddons || [])].sort().join('+')].join('|');
}

function totalByKey(items = []) {
  const map = new Map();
  for (const item of items) {
    const key = lineKey(item);
    const prev = map.get(key);
    const quantity = Number(item.quantity) || 0;
    if (prev) prev.quantity += quantity;
    else map.set(key, { key, item, quantity });
  }
  return map;
}

/**
 * What changed between what a screen loaded (base) and what it is saving (desired).
 * Only the change is applied, so a QR order that arrived meanwhile is never wiped.
 */
function diffItems(base = [], desired = []) {
  const before = totalByKey(base);
  const after = totalByKey(desired);
  const added = [];
  const removed = [];
  for (const { key, item, quantity } of after.values()) {
    const delta = quantity - (before.get(key)?.quantity || 0);
    if (delta > 0) added.push({ ...item, quantity: delta });
  }
  for (const { key, quantity } of before.values()) {
    const delta = quantity - (after.get(key)?.quantity || 0);
    if (delta > 0) removed.push({ key, quantity: delta });
  }
  return { added, removed };
}

/** Cancel quantities from a list of orders, newest first. Mutates the lines; returns changed orders. */
function applyRemovals(orders, removed, reason = 'Removed at POS') {
  const changed = new Set();
  for (const { key, quantity } of removed) {
    let left = quantity;
    for (let o = orders.length - 1; o >= 0 && left > 0; o--) {
      const lines = orders[o].items;
      for (let i = lines.length - 1; i >= 0 && left > 0; i--) {
        const line = lines[i];
        if (line.status === 'cancelled' || lineKey(line) !== key) continue;
        const take = Math.min(left, line.quantity);
        left -= take;
        changed.add(orders[o]);
        if (take === line.quantity) {
          line.status = 'cancelled';
          line.cancelReason = reason;
        } else {
          line.quantity -= take;
          line.lineTotal = round2(line.unitPrice * line.quantity);
        }
      }
    }
  }
  return [...changed];
}

/**
 * Split one table bill across its KOT orders so that reports add up to exactly the printed bill.
 * Returns one object of money fields per subtotal.
 */
function allocateBill(subtotals, totals) {
  const fields = ['discount', 'taxableAmount', 'serviceCharge', 'cgst', 'sgst', 'grandTotal'];
  const sum = subtotals.reduce((a, b) => a + b, 0);
  const used = Object.fromEntries(fields.map((f) => [f, 0]));
  return subtotals.map((subtotal, i) => {
    const last = i === subtotals.length - 1;
    const share = { subtotal };
    for (const f of fields) {
      const value = last ? round2(totals[f] - used[f]) : round2(sum ? (totals[f] * subtotal) / sum : 0);
      share[f] = value;
      used[f] = round2(used[f] + value);
    }
    share.roundOff = round2(share.grandTotal - share.taxableAmount - share.serviceCharge - share.cgst - share.sgst);
    return share;
  });
}

/** Translate the POS settle dialog into stored payment fields. */
function resolvePayment({ paymentType = 'Cash', otherMethod = '', paidAmount } = {}, grandTotal) {
  let mode = 'Cash';
  if (paymentType === 'Card') mode = 'Card';
  else if (paymentType === 'Due') mode = 'Credit / Due';
  else if (paymentType === 'Part') mode = 'Mixed';
  else if (paymentType === 'UPI') mode = 'UPI';
  else if (paymentType === 'Other') mode = /upi|paytm|gpay|phonepe/i.test(otherMethod) ? 'UPI' : 'Online Paid';
  const paid = paymentType === 'Due'
    ? Math.min(grandTotal, Math.max(0, Number(paidAmount) || 0))
    : grandTotal;
  const due = round2(grandTotal - paid);
  return { paymentMode: mode, paidAmount: paid, dueAmount: due, paymentStatus: due === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Due' };
}

module.exports = { normalizeLine, lineKey, diffItems, applyRemovals, allocateBill, resolvePayment };
