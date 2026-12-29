export const SUPPORTED_CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'USD ($)', rate: 1 },
  { code: 'GBP', symbol: '£', label: 'GBP (£)', rate: 0.79 },
  { code: 'EUR', symbol: '€', label: 'EUR (€)', rate: 0.92 },
  { code: 'INR', symbol: '₹', label: 'INR (₹)', rate: 84.5 },
  { code: 'AED', symbol: 'AED ', label: 'AED', rate: 3.67 },
];

export function formatMoney(usdAmount, currencyCode = 'USD') {
  const num = Number(usdAmount) || 0;
  const entry =
    SUPPORTED_CURRENCIES.find((c) => c.code === currencyCode) ||
    SUPPORTED_CURRENCIES[0];
  const converted = Math.round(num * entry.rate);
  return `${entry.symbol}${converted.toLocaleString()}`;
}
