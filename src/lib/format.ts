const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

/** Whole dollars for big numbers, cents below $100 so small figures do not read as $0. */
export function formatUsd(n: number): string {
  return Math.abs(n) < 100 ? usd2.format(n) : usd0.format(n);
}

export function formatPct(n: number): string {
  return `${Math.round(n * 100)}%`;
}
