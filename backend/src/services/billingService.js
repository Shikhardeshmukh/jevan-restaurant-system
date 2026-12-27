const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/**
 * Compute authoritative bill totals server-side so frontends can never tamper with prices/taxes.
 */
function calculateOrderTotals(items = [], options = {}) {
  const cgstRate = options.cgstRate !== undefined ? Number(options.cgstRate) : 2.5;
  const sgstRate = options.sgstRate !== undefined ? Number(options.sgstRate) : 2.5;
  const serviceChargeRate = options.serviceChargeRate !== undefined ? Number(options.serviceChargeRate) : 0;
  const discountAmount = Math.max(0, Number(options.discount) || 0);

  const activeLines = items.filter((item) => item.status !== 'cancelled');
  const subtotal = round2(
    activeLines.reduce((sum, item) => {
      const unit = Number(item.unitPrice ?? item.price ?? 0);
      const qty = Math.max(0, Number(item.quantity) || 0);
      return sum + unit * qty;
    }, 0)
  );

  const appliedDiscount = Math.min(subtotal, round2(discountAmount));
  const taxableAmount = Math.max(0, round2(subtotal - appliedDiscount));
  const serviceCharge = round2((taxableAmount * serviceChargeRate) / 100);
  const cgst = round2((taxableAmount * cgstRate) / 100);
  const sgst = round2((taxableAmount * sgstRate) / 100);
  const rawTotal = taxableAmount + serviceCharge + cgst + sgst;
  const grandTotal = Math.round(rawTotal);
  const roundOff = round2(grandTotal - rawTotal);

  return {
    subtotal,
    discount: appliedDiscount,
    taxableAmount,
    serviceCharge,
    cgstRate,
    sgstRate,
    cgst,
    sgst,
    roundOff,
    grandTotal,
  };
}

/**
 * Atomically allocate the next sequential KOT or Bill number from Settings.
 */
async function allocateKotNumber(SettingsModel) {
  const doc = await SettingsModel.findOneAndUpdate(
    { key: 'default' },
    { $inc: { nextKotNumber: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  const prefix = doc.kotPrefix || 'KOT';
  return `${prefix}-${doc.nextKotNumber}`;
}

async function allocateBillNumber(SettingsModel) {
  const doc = await SettingsModel.findOneAndUpdate(
    { key: 'default' },
    { $inc: { nextBillNumber: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  const prefix = doc.invoicePrefix || 'B';
  return `${prefix}-${doc.nextBillNumber}`;
}

module.exports = {
  round2,
  calculateOrderTotals,
  allocateKotNumber,
  allocateBillNumber,
};
