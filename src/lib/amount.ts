/** Reads what someone typed ("1,062.50") as a whole number, or pesewas for money. Returns null if it isn't usable. */
export function parseAmount(text: string, isMoney: boolean) {
  const n = Number(text.replace(/[,\s]/g, ''));
  const value = isMoney ? Math.round(n * 100) : n;
  return text.trim() && Number.isInteger(value) && value >= 1 && value <= 1_000_000_000 ? value : null;
}
/** The reverse, for filling in a field. */
export const amountText = (value: number, isMoney: boolean) =>
  isMoney ? (value / 100).toLocaleString('en-GB', { minimumFractionDigits: value % 100 ? 2 : 0 }) : value.toLocaleString('en-GB');
