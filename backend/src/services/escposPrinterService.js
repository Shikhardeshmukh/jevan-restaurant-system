const net = require('net');
const { PrintJob } = require('../models/Operations');

// Standard ESC/POS command bytes for 80mm thermal printers (Epson / Rugtek / Tvse / Xprinter / Rongta / Everycom)
const ESC = 0x1b;
const GS = 0x1d;

const CMD = {
  INIT: Buffer.from([ESC, 0x40]),
  ALIGN_LEFT: Buffer.from([ESC, 0x61, 0x00]),
  ALIGN_CENTER: Buffer.from([ESC, 0x61, 0x01]),
  ALIGN_RIGHT: Buffer.from([ESC, 0x61, 0x02]),
  BOLD_ON: Buffer.from([ESC, 0x45, 0x01]),
  BOLD_OFF: Buffer.from([ESC, 0x45, 0x00]),
  DOUBLE_SIZE_ON: Buffer.from([GS, 0x21, 0x11]), // Double width + height (great for KOT header & qty)
  DOUBLE_HEIGHT_ON: Buffer.from([GS, 0x21, 0x01]),
  NORMAL_SIZE: Buffer.from([GS, 0x21, 0x00]),
  FEED_3: Buffer.from([ESC, 0x64, 0x03]),
  FEED_5: Buffer.from([ESC, 0x64, 0x05]),
  CUT_PARTIAL: Buffer.from([GS, 0x56, 0x42, 0x00]),
  BEEP: Buffer.from([ESC, 0x42, 0x03, 0x02]), // 3 short beeps for kitchen KOT
};

function sanitizeAscii(text) {
  // Replace Rupee symbol with Rs. for standard thermal printer code pages
  return String(text ?? '')
    .replace(/₹/g, 'Rs.')
    .replace(/[^\x20-\x7E\n]/g, '')
    .trimEnd(); // keep leading spaces so indented and padded rows stay aligned
}

function centerText(text, width) {
  const clean = sanitizeAscii(text);
  if (clean.length >= width) return clean.slice(0, width);
  const pad = Math.floor((width - clean.length) / 2);
  return ' '.repeat(pad) + clean;
}

function twoCol(left, right, width) {
  const l = sanitizeAscii(left);
  const r = sanitizeAscii(right);
  const gap = Math.max(1, width - l.length - r.length);
  if (l.length + r.length + 1 > width) {
    return `${l.slice(0, Math.max(1, width - r.length - 1))} ${r}`;
  }
  return `${l}${' '.repeat(gap)}${r}`;
}

function divider(width, ch = '-') {
  return ch.repeat(width);
}

function wrapText(text, width) {
  const clean = sanitizeAscii(text);
  if (!clean) return [];
  const words = clean.trim().split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    if (!line) line = w;
    else if (line.length + 1 + w.length <= width) line += ` ${w}`;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function formatDateTime(dateValue) {
  const d = dateValue ? new Date(dateValue) : new Date();
  const dateStr = d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return { dateStr, timeStr };
}

/**
 * Format an 80mm (48-col) or 58mm (32-col) Customer GST Bill
 */
function buildBillEscPos(order, settings, printer = {}) {
  const width = printer.paperWidth === '58mm' ? 32 : printer.charsPerLine || 48;
  const { dateStr, timeStr } = formatDateTime(order.settledAt || order.createdAt || new Date());
  const chunks = [];
  const previewLines = [];

  const pushText = (line, { align = 'left', bold = false, double = false } = {}) => {
    if (align === 'center') chunks.push(CMD.ALIGN_CENTER);
    else if (align === 'right') chunks.push(CMD.ALIGN_RIGHT);
    else chunks.push(CMD.ALIGN_LEFT);

    if (double) chunks.push(CMD.DOUBLE_SIZE_ON);
    else chunks.push(CMD.NORMAL_SIZE);

    if (bold) chunks.push(CMD.BOLD_ON);
    else chunks.push(CMD.BOLD_OFF);

    const safe = sanitizeAscii(line);
    chunks.push(Buffer.from(`${safe}\n`, 'ascii'));
    previewLines.push(align === 'center' ? centerText(safe, width) : safe);
  };

  chunks.push(CMD.INIT);

  // Header
  pushText(settings?.restaurantEnglishName || 'JEVAN FAMILY RESTAURANT', {
    align: 'center',
    bold: true,
  });
  if (settings?.tagline) pushText(settings.tagline, { align: 'center' });
  if (settings?.address) {
    wrapText(settings.address, width).forEach((l) => pushText(l, { align: 'center' }));
  }
  pushText(`Tel: ${settings?.phone || '07969 223344'}`, { align: 'center' });
  if (settings?.gstin) pushText(`GSTIN: ${settings.gstin}`, { align: 'center' });
  if (settings?.fssai) pushText(`FSSAI: ${settings.fssai}`, { align: 'center' });

  pushText(divider(width, '='));
  pushText('TAX INVOICE / BILL', { align: 'center', bold: true });
  pushText(divider(width, '-'));

  pushText(twoCol(`Bill: ${order.billNo || 'DRAFT'}`, `Date: ${dateStr}`, width));
  pushText(twoCol(`Table: ${order.tableId || order.tableLabel || 'Takeaway'}`, `Time: ${timeStr}`, width));
  pushText(twoCol(`KOT: ${order.kotNo || '-'}`, `Type: ${order.orderType || 'Dine In'}`, width));
  if (order.serverName) pushText(`Captain: ${order.serverName}`);
  if (order.customerName && order.customerName !== 'Walk-in Guest') {
    pushText(`Guest: ${order.customerName} ${order.customerPhone || ''}`);
  }

  pushText(divider(width, '-'));
  const qtyCol = 5;
  const amtCol = 10;
  const rateCol = 8;
  const itemCol = Math.max(10, width - qtyCol - rateCol - amtCol);
  pushText(
    `${'Item'.padEnd(itemCol)}${'Qty'.padStart(qtyCol)}${'Rate'.padStart(rateCol)}${'Amount'.padStart(amtCol)}`,
    { bold: true }
  );
  pushText(divider(width, '-'));

  const items = (order.items || []).filter((i) => i.status !== 'cancelled');
  for (const item of items) {
    const label = sanitizeAscii(
      item.portion ? `${item.name} (${item.portion})` : item.name
    );
    const unit = Number(item.unitPrice ?? item.price ?? 0);
    const qty = Number(item.quantity) || 1;
    const lineAmt = Number(item.lineTotal ?? unit * qty);

    const namePart = label.slice(0, itemCol).padEnd(itemCol);
    const row = `${namePart}${String(qty).padStart(qtyCol)}${unit.toFixed(0).padStart(rateCol)}${lineAmt.toFixed(2).padStart(amtCol)}`;
    pushText(row);
    if (label.length > itemCol) {
      pushText(`  ${label.slice(itemCol, itemCol + width - 2)}`);
    }
  }

  pushText(divider(width, '-'));
  pushText(twoCol('Subtotal', `Rs.${Number(order.subtotal || 0).toFixed(2)}`, width));
  if (Number(order.discount || 0) > 0) {
    pushText(twoCol(`Discount${order.discountCode ? ` (${order.discountCode})` : ''}`, `-Rs.${Number(order.discount).toFixed(2)}`, width));
  }
  if (Number(order.serviceCharge || 0) > 0) {
    pushText(twoCol('Service Charge', `Rs.${Number(order.serviceCharge).toFixed(2)}`, width));
  }
  pushText(twoCol(`CGST (${order.cgstRate ?? 2.5}%)`, `Rs.${Number(order.cgst || 0).toFixed(2)}`, width));
  pushText(twoCol(`SGST (${order.sgstRate ?? 2.5}%)`, `Rs.${Number(order.sgst || 0).toFixed(2)}`, width));
  if (Number(order.roundOff || 0) !== 0) {
    pushText(twoCol('Round Off', `${order.roundOff > 0 ? '+' : ''}Rs.${Number(order.roundOff).toFixed(2)}`, width));
  }
  pushText(divider(width, '='));
  pushText(twoCol('GRAND TOTAL', `Rs.${Number(order.grandTotal || 0).toFixed(2)}`, width), {
    bold: true,
    double: false,
  });
  pushText(divider(width, '='));

  pushText(twoCol(`Payment: ${order.paymentMode || 'Pending'}`, `Status: ${order.paymentStatus || 'Pending'}`, width));
  if (settings?.printing?.upiId) {
    pushText(`UPI: ${settings.printing.upiId}`, { align: 'center' });
  }
  pushText('', { align: 'center' });
  wrapText(settings?.printing?.footerMessage || 'Thank you for dining with us!', width).forEach((l) =>
    pushText(l, { align: 'center', bold: true })
  );
  pushText('Powered by Jevan POS', { align: 'center' });

  chunks.push(CMD.FEED_5);
  if (printer.autoCut !== false) chunks.push(CMD.CUT_PARTIAL);

  return {
    buffer: Buffer.concat(chunks),
    previewText: previewLines.join('\n'),
    paperWidth: printer.paperWidth || '80mm',
    charsPerLine: width,
  };
}

/**
 * Format an 80mm (48-col) or 58mm (32-col) Kitchen Order Ticket (KOT)
 */
function buildKotEscPos(order, settings, printer = {}, options = {}) {
  const width = printer.paperWidth === '58mm' ? 32 : printer.charsPerLine || 48;
  const { dateStr, timeStr } = formatDateTime(new Date());
  const chunks = [];
  const previewLines = [];

  const pushText = (line, { align = 'left', bold = false, double = false } = {}) => {
    if (align === 'center') chunks.push(CMD.ALIGN_CENTER);
    else if (align === 'right') chunks.push(CMD.ALIGN_RIGHT);
    else chunks.push(CMD.ALIGN_LEFT);

    if (double) chunks.push(CMD.DOUBLE_SIZE_ON);
    else chunks.push(CMD.NORMAL_SIZE);

    if (bold) chunks.push(CMD.BOLD_ON);
    else chunks.push(CMD.BOLD_OFF);

    const safe = sanitizeAscii(line);
    chunks.push(Buffer.from(`${safe}\n`, 'ascii'));
    previewLines.push(align === 'center' ? centerText(safe, width) : safe);
  };

  chunks.push(CMD.INIT);
  if (printer.buzzer !== false) chunks.push(CMD.BEEP);

  pushText(options.reprint ? '*** KOT REPRINT ***' : '*** KITCHEN ORDER TICKET ***', {
    align: 'center',
    bold: true,
  });
  pushText(order.kotNo || 'KOT-NEW', { align: 'center', bold: true, double: true });
  pushText(
    `TABLE: ${order.tableId || order.tableLabel || 'TAKEAWAY'}`,
    { align: 'center', bold: true, double: true }
  );
  pushText(divider(width, '='));
  pushText(twoCol(`Type: ${order.orderType || 'Dine In'}`, `Source: ${order.source || 'POS'}`, width), { bold: true });
  pushText(twoCol(`Date: ${dateStr}`, `Time: ${timeStr}`, width));
  if (order.floorZone) pushText(`Zone: ${order.floorZone}`);
  if (order.serverName) pushText(`Captain: ${order.serverName}`);
  pushText(divider(width, '-'));
  pushText(twoCol('QTY  DISH / ITEM', 'PORTION', width), { bold: true });
  pushText(divider(width, '-'));

  const items = (order.items || []).filter((i) => i.status !== 'cancelled');
  for (const item of items) {
    const qtyStr = `${item.quantity}x`.padEnd(5);
    const portionStr = item.portion ? String(item.portion) : '';
    pushText(twoCol(`${qtyStr}${item.name}`, portionStr, width), { bold: true });
    if (item.selectedVariation) pushText(`     Var: ${item.selectedVariation}`);
    if (item.selectedAddons?.length) pushText(`     Add: ${item.selectedAddons.join(', ')}`);
    if (item.notes) pushText(`     >> NOTE: ${item.notes}`, { bold: true });
  }

  if (order.notes) {
    pushText(divider(width, '-'));
    pushText(`ORDER NOTE:`, { bold: true });
    wrapText(order.notes, width - 2).forEach((l) => pushText(`  ${l}`, { bold: true }));
  }

  pushText(divider(width, '='));
  pushText(`Total Items: ${items.reduce((s, i) => s + (Number(i.quantity) || 0), 0)}`, {
    align: 'center',
    bold: true,
  });

  chunks.push(CMD.FEED_5);
  if (printer.autoCut !== false) chunks.push(CMD.CUT_PARTIAL);

  return {
    buffer: Buffer.concat(chunks),
    previewText: previewLines.join('\n'),
    paperWidth: printer.paperWidth || '80mm',
    charsPerLine: width,
  };
}

function buildTestSlipEscPos(printer, settings) {
  const width = printer.paperWidth === '58mm' ? 32 : printer.charsPerLine || 48;
  const { dateStr, timeStr } = formatDateTime(new Date());
  const chunks = [CMD.INIT];
  if (printer.buzzer) chunks.push(CMD.BEEP);

  const lines = [
    divider(width, '='),
    centerText(settings?.restaurantEnglishName || 'JEVAN FAMILY RESTAURANT', width),
    centerText('PRINTER CONNECTION TEST OK', width),
    divider(width, '-'),
    twoCol('Printer:', printer.name, width),
    twoCol('Role:', printer.role.toUpperCase(), width),
    twoCol('IP Address:', `${printer.ip}:${printer.port}`, width),
    twoCol('Paper Width:', `${printer.paperWidth} (${width} chars)`, width),
    twoCol('Date / Time:', `${dateStr} ${timeStr}`, width),
    divider(width, '='),
    centerText('80mm ESC/POS TCP/9100 READY', width),
  ];

  chunks.push(CMD.ALIGN_LEFT, CMD.NORMAL_SIZE);
  chunks.push(Buffer.from(lines.join('\n') + '\n', 'ascii'));
  chunks.push(CMD.FEED_5);
  if (printer.autoCut !== false) chunks.push(CMD.CUT_PARTIAL);

  return {
    buffer: Buffer.concat(chunks),
    previewText: lines.join('\n'),
    paperWidth: printer.paperWidth || '80mm',
    charsPerLine: width,
  };
}

/**
 * Send raw ESC/POS buffer straight to a LAN thermal printer IP (default port 9100).
 */
function sendRawTcp(ip, port, buffer, timeoutMs = 4500) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (err, info) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      if (err) reject(err);
      else resolve(info);
    };

    socket.setTimeout(timeoutMs);
    socket.on('connect', () => {
      socket.write(buffer, (err) => {
        if (err) return finish(err);
        socket.end();
        finish(null, { bytesSent: buffer.length, ip, port });
      });
    });
    socket.on('timeout', () => finish(new Error(`Printer timeout connecting to ${ip}:${port}`)));
    socket.on('error', (err) => finish(new Error(`Printer unreachable at ${ip}:${port} — ${err.message}`)));
    socket.connect(Number(port) || 9100, ip);
  });
}

function resolvePrinter(settings, role, explicitPrinterId) {
  const printers = settings?.printing?.printers || [];
  if (explicitPrinterId) {
    const match = printers.find((p) => p.id === explicitPrinterId);
    if (match) return match;
  }
  return (
    printers.find((p) => p.enabled && (p.role === role || p.role === 'both')) ||
    printers[0] || {
      id: `${role}-default`,
      name: `${role.toUpperCase()} 80mm Printer`,
      role,
      ip: role === 'kitchen' ? '192.168.1.101' : '192.168.1.100',
      port: 9100,
      paperWidth: '80mm',
      charsPerLine: 48,
      enabled: true,
      buzzer: role === 'kitchen',
      autoCut: true,
    }
  );
}

async function dispatchPrintJob({
  jobType,
  printer,
  settings,
  payload,
  referenceNo = '',
  tableId = '',
  orderId = null,
}) {
  const mode = settings?.printing?.mode || 'preview-only';
  const rawBase64 = payload.buffer.toString('base64');

  const job = await PrintJob.create({
    jobType,
    printerId: printer.id,
    printerName: printer.name,
    printerIp: printer.ip,
    printerPort: printer.port || 9100,
    paperWidth: printer.paperWidth || '80mm',
    referenceNo,
    tableId,
    orderId,
    previewText: payload.previewText,
    rawBase64,
    mode,
    status: mode === 'preview-only' ? 'previewed' : 'queued',
  });

  if (mode === 'direct-tcp') {
    try {
      job.attempts += 1;
      await sendRawTcp(printer.ip, printer.port || 9100, payload.buffer);
      job.status = 'printed';
      job.printedAt = new Date();
      await job.save();
    } catch (err) {
      job.status = 'failed';
      job.errorMessage = err.message;
      await job.save();
    }
  }

  return job;
}

module.exports = {
  buildBillEscPos,
  buildKotEscPos,
  buildTestSlipEscPos,
  sendRawTcp,
  resolvePrinter,
  dispatchPrintJob,
  sanitizeAscii,
};
