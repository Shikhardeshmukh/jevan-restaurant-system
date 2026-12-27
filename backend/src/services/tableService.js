// Database side of table ordering: the open orders of a table are the source of truth.
const Order = require('../models/Order');
const Table = require('../models/Table');
const Settings = require('../models/Settings');
const MenuItem = require('../models/MenuItem');
const { CashFlow } = require('../models/Operations');
const { getOrCreateSettings } = require('../routes/settings');
const { calculateOrderTotals, allocateKotNumber, allocateBillNumber } = require('./billingService');
const { buildKotEscPos, buildBillEscPos, resolvePrinter, dispatchPrintJob } = require('./escposPrinterService');
const logic = require('./tableBillingLogic');
const { emitEvent } = require('./socketService');

const httpError = (status, message) => Object.assign(new Error(message), { status });

const rates = (settings, discount = 0) => ({
  cgstRate: settings.cgstRate,
  sgstRate: settings.sgstRate,
  serviceChargeRate: settings.serviceChargeRate,
  discount,
});

async function findTable(tableId) {
  const table = await Table.findOne({ tableId: String(tableId).toUpperCase() });
  if (!table) throw httpError(404, `Table ${tableId} not found.`);
  return table;
}

function findOpenOrders(tableId) {
  return Order.find({
    tableId,
    orderType: 'Dine In',
    status: { $nin: ['completed', 'cancelled', 'hold'] },
  }).sort({ createdAt: 1 });
}

/** Tables filled before orders existed (e.g. seed data) get one order so nothing is lost. */
async function openOrdersFor(table, settings) {
  const orders = await findOpenOrders(table.tableId);
  if (orders.length || !table.items?.length) return orders;
  const items = table.items.map((i) => ({
    name: i.name, category: i.category, portion: i.portion, unitPrice: i.price,
    quantity: i.quantity, lineTotal: i.price * i.quantity, notes: i.notes, isVeg: i.isVeg,
  }));
  return [await Order.create({
    kotNo: table.kotNo || (await allocateKotNumber(Settings)),
    tableId: table.tableId, tableLabel: table.tableId, floorZone: table.zone,
    serverName: table.serverName, items, ...calculateOrderTotals(items, rates(settings)),
  })];
}

/** Rebuild what every screen sees for this table from its open orders. */
function applyOrdersToTable(table, orders, settings) {
  const lines = orders.flatMap((o) =>
    o.items.filter((i) => i.status !== 'cancelled').map((i) => ({
      menuItemId: i.menuItemId, name: i.name, marathiName: i.marathiName, price: i.unitPrice,
      quantity: i.quantity, portion: i.portion, category: i.category, notes: i.notes,
      isVeg: i.isVeg, selectedVariation: i.selectedVariation, selectedAddons: i.selectedAddons, kotNo: o.kotNo,
    }))
  );
  table.items = lines;
  if (!lines.length) {
    Object.assign(table, { status: 'blank', guests: 0, amount: 0, discount: 0, billNo: '', kotNo: '', seatedAt: null, activeOrderId: null, serverName: '', customerName: '', customerPhone: '' });
    return;
  }
  table.amount = calculateOrderTotals(lines, rates(settings, table.discount)).grandTotal;
  table.kotNo = orders[orders.length - 1].kotNo;
  table.activeOrderId = orders[orders.length - 1]._id;
  table.seatedAt = table.seatedAt || new Date();
}

/** Price from the menu in MongoDB; only customised or open items keep the screen's price. */
async function priceLine(raw) {
  const { name, portion } = logic.normalizeLine(raw);
  const custom = raw.selectedVariation || raw.selectedAddons?.length || raw.customization;
  const dbItem = await MenuItem.findOne({ name });
  let unitPrice = Number(raw.price ?? raw.unitPrice);
  if (dbItem && !custom) unitPrice = portion === 'Half' && dbItem.halfPrice ? dbItem.halfPrice : dbItem.price;
  if (!name || !Number.isFinite(unitPrice) || unitPrice < 0) throw httpError(400, `Invalid item: ${name || 'unnamed'}`);
  const quantity = Math.floor(Number(raw.quantity));
  return {
    menuItemId: dbItem?._id, name, portion, unitPrice, quantity, lineTotal: unitPrice * quantity,
    category: dbItem?.category || raw.category || 'Main Course', marathiName: dbItem?.marathiName || raw.marathiName || '',
    notes: String(raw.notes || '').slice(0, 200), isVeg: raw.isVeg !== false,
    selectedVariation: raw.selectedVariation || '', selectedAddons: raw.selectedAddons || [],
  };
}

async function printKot(order, settings) {
  const printer = resolvePrinter(settings, 'kitchen');
  if (printer.autoPrint === false) return null;
  const job = await dispatchPrintJob({
    jobType: 'kot', printer, settings, payload: buildKotEscPos(order, settings, printer),
    referenceNo: order.kotNo, tableId: order.tableId, orderId: order._id,
  });
  order.kotPrintedCount += 1;
  await order.save();
  return job;
}

async function saveTableItems(tableId, body, user) {
  const settings = await getOrCreateSettings();
  const table = await findTable(tableId);
  const orders = await openOrdersFor(table, settings);
  const { added, removed } = logic.diffItems(body.baseItems || table.items, body.items || []);

  const maySensitive = ['owner', 'manager', 'cashier'].includes(user.role);
  if (removed.length && !maySensitive) throw httpError(403, 'Only a cashier or manager can cancel items already ordered.');
  if (body.discount !== undefined && maySensitive) table.discount = Math.max(0, Number(body.discount) || 0);
  if (body.guests !== undefined) table.guests = Math.max(0, Number(body.guests) || 0);
  if (body.customerName !== undefined) table.customerName = String(body.customerName);
  if (body.customerPhone !== undefined) table.customerPhone = String(body.customerPhone);

  // Price everything before writing anything, so a bad line cannot leave a half-saved table.
  const newLines = await Promise.all(added.map(priceLine));

  for (const order of logic.applyRemovals(orders, removed)) {
    Object.assign(order, calculateOrderTotals(order.items, rates(settings)));
    if (order.items.every((i) => i.status === 'cancelled')) order.status = 'cancelled';
    order.markModified('items');
    await order.save();
  }

  let printJob = null;
  if (newLines.length) {
    const order = await Order.create({
      kotNo: await allocateKotNumber(Settings), source: user.role === 'captain' ? 'Captain' : 'POS',
      tableId: table.tableId, tableLabel: table.tableId, floorZone: table.zone,
      serverName: user.displayName || '', guests: table.guests || 1, items: newLines,
      ...calculateOrderTotals(newLines, rates(settings)),
    });
    orders.push(order);
    printJob = await printKot(order, settings);
    table.status = 'kot';
    table.serverName = table.serverName || user.displayName || '';
    emitEvent('order:new', { order, table });
  }

  applyOrdersToTable(table, orders.filter((o) => o.status !== 'cancelled'), settings);
  await table.save();
  emitEvent('table:updated', { action: 'items-saved', table });
  return { table, printJob };
}

/** One combined bill for everything open on the table, with a bill number allocated once. */
async function prepareBill(table, settings) {
  const orders = await openOrdersFor(table, settings);
  const items = orders.flatMap((o) => o.items.filter((i) => i.status !== 'cancelled'));
  if (!items.length) throw httpError(400, `Table ${table.tableId} has nothing to bill.`);
  table.billNo = table.billNo || (await allocateBillNumber(Settings));
  const totals = calculateOrderTotals(items, rates(settings, table.discount));
  const bill = {
    ...totals, items, billNo: table.billNo, tableId: table.tableId, orderType: 'Dine In',
    kotNo: orders.map((o) => o.kotNo).join(', '), serverName: table.serverName,
    customerName: table.customerName || 'Walk-in Guest', customerPhone: table.customerPhone,
  };
  return { orders, totals, bill };
}

async function printBill(bill, settings, printerId) {
  const printer = resolvePrinter(settings, 'billing', printerId);
  const copies = Math.min(5, printer.copies || 1);
  let job;
  for (let i = 0; i < copies; i++) {
    job = await dispatchPrintJob({
      jobType: 'bill', printer, settings, payload: buildBillEscPos(bill, settings, printer),
      referenceNo: bill.billNo, tableId: bill.tableId,
    });
  }
  return job;
}

async function printTable(tableId, { type = 'bill', printerId } = {}) {
  const settings = await getOrCreateSettings();
  const table = await findTable(tableId);
  if (type === 'kot') {
    const orders = await openOrdersFor(table, settings);
    if (!orders.length) throw httpError(400, 'No KOT to reprint.');
    const order = orders[orders.length - 1];
    const printer = resolvePrinter(settings, 'kitchen', printerId);
    const job = await dispatchPrintJob({
      jobType: 'kot', printer, settings, payload: buildKotEscPos(order, settings, printer, { reprint: true }),
      referenceNo: order.kotNo, tableId: table.tableId, orderId: order._id,
    });
    return { job };
  }
  const { orders, bill } = await prepareBill(table, settings);
  const job = await printBill(bill, settings, printerId);
  for (const order of orders) {
    order.billNo = bill.billNo;
    order.status = 'billing';
    order.billPrintedCount += 1;
    await order.save();
  }
  table.status = 'printed';
  table.amount = bill.grandTotal;
  await table.save();
  emitEvent('table:updated', { action: 'bill-printed', table });
  return { job, bill };
}

async function settleTable(tableId, body, user) {
  const settings = await getOrCreateSettings();
  const table = await findTable(tableId);
  if (body.discount !== undefined) table.discount = Math.max(0, Number(body.discount) || 0);
  const { orders, totals, bill } = await prepareBill(table, settings);
  const payment = logic.resolvePayment(body, totals.grandTotal);
  const subtotals = orders.map((o) => calculateOrderTotals(o.items, rates(settings)).subtotal);
  const shares = logic.allocateBill(subtotals, totals);

  let paidLeft = payment.paidAmount;
  for (let i = 0; i < orders.length; i++) {
    const order = orders[i];
    const paid = Math.min(paidLeft, shares[i].grandTotal);
    paidLeft -= paid;
    Object.assign(order, shares[i], {
      billNo: bill.billNo, status: 'completed', settledAt: new Date(),
      paymentMode: payment.paymentMode, paymentStatus: payment.paymentStatus,
      paidAmount: paid, dueAmount: Math.max(0, shares[i].grandTotal - paid),
      customerName: body.customerName || order.customerName, customerPhone: body.customerPhone || order.customerPhone,
    });
    await order.save();
  }

  if (payment.paidAmount > 0) {
    await CashFlow.create({
      voucherNo: bill.billNo, category: 'Dine In', flowDirection: 'in', channel: 'Dine In',
      paymentMode: payment.paymentMode, referenceNo: bill.kotNo,
      customerOrParty: body.customerName || bill.customerName, note: `Settlement for table ${table.tableId}`,
      handledBy: user.displayName || user.username, amount: payment.paidAmount,
    });
  }

  const printJob = body.printBill ? await printBill({ ...bill, ...payment }, settings, body.printerId) : null;
  applyOrdersToTable(table, [], settings);
  await table.save();
  emitEvent('table:updated', { action: 'settled', table });
  return { table, billNo: bill.billNo, grandTotal: totals.grandTotal, ...payment, printJob };
}

module.exports = { findTable, findOpenOrders, saveTableItems, printTable, settleTable };
