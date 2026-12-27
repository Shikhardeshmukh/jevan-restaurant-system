const { diffItems, applyRemovals, allocateBill, resolvePayment, lineKey } = require('../../src/services/tableBillingLogic');
const { calculateOrderTotals } = require('../../src/services/billingService');
const { validateBooking, overlaps, localDate } = require('../../src/services/bookingRules');

describe('table ordering logic', () => {
  test('"(Half)" in a name matches a Half portion line', () => {
    expect(lineKey({ name: 'Jeera Rice (Half)' })).toBe(lineKey({ name: 'Jeera Rice', portion: 'Half' }));
    expect(lineKey({ name: 'Jeera Rice', portion: 'Full' })).toBe(lineKey({ name: 'Jeera Rice' }));
  });

  test('only the change since the screen loaded is applied', () => {
    const d = diffItems([{ name: 'Naan', quantity: 2 }, { name: 'Lassi', quantity: 1 }], [{ name: 'Naan', quantity: 5 }]);
    expect(d.added.map((i) => [i.name, i.quantity])).toEqual([['Naan', 3]]);
    expect(d.removed.map((i) => i.quantity)).toEqual([1]);
  });

  test('cancellations come off the newest KOT first', () => {
    const line = (quantity) => ({ name: 'Naan', unitPrice: 40, quantity, lineTotal: 40 * quantity });
    const orders = [{ items: [line(2)] }, { items: [line(1)] }];
    applyRemovals(orders, [{ key: lineKey({ name: 'Naan' }), quantity: 2 }]);
    expect(orders[1].items[0].status).toBe('cancelled');
    expect(orders[0].items[0].quantity).toBe(1);
  });

  test('a bill split across KOTs adds up to exactly the printed total', () => {
    const totals = calculateOrderTotals([{ price: 333, quantity: 1 }], { discount: 10 });
    const shares = allocateBill([111, 111, 111], totals);
    for (const field of ['grandTotal', 'cgst', 'discount']) {
      const sum = shares.reduce((a, s) => a + s[field], 0);
      expect(Math.round(sum * 100)).toBe(Math.round(totals[field] * 100));
    }
  });

  test('payment types map to stored fields', () => {
    expect(resolvePayment({ paymentType: 'Cash' }, 500).paymentStatus).toBe('Paid');
    expect(resolvePayment({ paymentType: 'Due', paidAmount: 100 }, 500).dueAmount).toBe(400);
    expect(resolvePayment({ paymentType: 'Other', otherMethod: 'GPay' }, 500).paymentMode).toBe('UPI');
  });
});

describe('booking rules', () => {
  const now = new Date(2026, 11, 26, 19, 10);
  const ok = { date: '2026-12-27', time: '20:00', partySize: 4, guestPhone: '9822011111' };

  test('accepts a normal request', () => expect(validateBooking(ok, now)).toBe(null));
  test('rejects past date, past slot today, odd time, far future and short phone', () => {
    for (const bad of [{ date: '2026-12-25' }, { date: localDate(now), time: '19:00' }, { time: '03:15' },
      { date: '2027-06-01' }, { date: '2027-02-30' }, { guestPhone: '123' }]) {
      expect(validateBooking({ ...ok, ...bad }, now)).toBeTruthy();
    }
  });
  test('sittings within 90 minutes overlap', () => {
    expect(overlaps('19:00', '20:00')).toBeTruthy();
    expect(overlaps('19:00', '20:30')).toBeFalsy();
  });
});
