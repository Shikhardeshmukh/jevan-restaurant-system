/**
 * Format numbers using the Indian numbering system (Lakhs / Crores).
 * Example: 245800 -> "₹2,45,800"
 */
export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rounded);
}

/**
 * Format amounts with 2 decimal places in Indian grouping (no currency symbol
 * or signed for detailed breakdown popovers).
 * Example: 52135.25 -> "52,135.25", -139.99 -> "-139.99"
 */
export function formatIndianDecimal(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Compact Indian currency formatting for chart Y-axis ticks.
 * Example: 120000 -> "₹1.2L", 45000 -> "₹45k"
 */
export function formatINRCompact(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(0)}k`;
  }
  return `₹${amount}`;
}
