const { calculateOrderTotals } = require('../../src/services/billingService');
const {
  buildBillEscPos,
  buildKotEscPos,
  buildTestSlipEscPos,
} = require('../../src/services/escposPrinterService');

describe('billingService', () => {
  test('computes subtotal, CGST 2.5%, SGST 2.5%, and rounded grand total', () => {
    const totals = calculateOrderTotals(
      [
        { unitPrice: 280, quantity: 1 },
        { unitPrice: 80, quantity: 2 },
      ],
      { cgstRate: 2.5, sgstRate: 2.5 }
    );
    expect(totals.subtotal).toBe(440);
    expect(totals.cgst).toBe(11);
    expect(totals.sgst).toBe(11);
    expect(totals.grandTotal).toBe(462);
  });

  test('applies discount before tax and ignores cancelled items', () => {
    const totals = calculateOrderTotals(
      [
        { unitPrice: 500, quantity: 1 },
        { unitPrice: 200, quantity: 1, status: 'cancelled' },
      ],
      { discount: 100, cgstRate: 2.5, sgstRate: 2.5 }
    );
    expect(totals.subtotal).toBe(500);
    expect(totals.taxableAmount).toBe(400);
    expect(totals.cgst).toBe(10);
    expect(totals.sgst).toBe(10);
    expect(totals.grandTotal).toBe(420);
  });
});

describe('escposPrinterService (80mm thermal printer)', () => {
  const settings = {
    restaurantEnglishName: 'Jevan Family Restaurant',
    address: 'FC Road, Pune',
    phone: '07969 223344',
    gstin: '27AABCT8192K1Z9',
    fssai: '11521034000412',
    printing: { upiId: 'jevan@upi', footerMessage: 'Visit Again!' },
  };
  const order = {
    billNo: 'B-1099',
    kotNo: 'KOT-1099',
    tableId: 'T02',
    floorZone: 'AC',
    orderType: 'Dine In',
    source: 'QR',
    serverName: 'Captain Amit',
    items: [
      { name: 'Paneer Butter Masala', portion: 'Full', quantity: 1, unitPrice: 280, lineTotal: 280, notes: 'Less spicy' },
      { name: 'Butter Naan', portion: 'Full', quantity: 2, unitPrice: 80, lineTotal: 160 },
    ],
    subtotal: 440,
    cgstRate: 2.5,
    sgstRate: 2.5,
    cgst: 11,
    sgst: 11,
    roundOff: 0,
    grandTotal: 462,
    paymentMode: 'UPI',
    paymentStatus: 'Paid',
  };

  test('formats 80mm (48-col) customer GST bill with ESC/POS init & cut bytes', () => {
    const out = buildBillEscPos(order, settings, { paperWidth: '80mm', charsPerLine: 48, autoCut: true });
    expect(out.charsPerLine).toBe(48);
    expect(out.buffer[0]).toBe(0x1b); // ESC
    expect(out.buffer[1]).toBe(0x40); // @ init
    expect(out.buffer.includes(Buffer.from([0x1d, 0x56, 0x42, 0x00]))).toBe(true); // partial cut
    expect(out.previewText).toContain('B-1099');
    expect(out.previewText).toContain('GRAND TOTAL');
    expect(out.previewText).toContain('Rs.462.00');
  });

  test('formats 80mm KOT ticket with buzzer, notes & dish qty', () => {
    const out = buildKotEscPos(order, settings, { paperWidth: '80mm', buzzer: true, autoCut: true });
    expect(out.buffer.includes(Buffer.from([0x1b, 0x42, 0x03, 0x02]))).toBe(true); // buzzer beep
    expect(out.previewText).toContain('KOT-1099');
    expect(out.previewText).toContain('TABLE: T02');
    expect(out.previewText).toContain('1x');
    expect(out.previewText).toContain('Less spicy');
  });

  test('formats connection test slip', () => {
    const out = buildTestSlipEscPos(
      { name: 'Kitchen KOT', role: 'kitchen', ip: '192.168.1.101', port: 9100, paperWidth: '80mm', autoCut: true },
      settings
    );
    expect(out.previewText).toContain('192.168.1.101:9100');
    expect(out.previewText).toContain('80mm');
  });
});
