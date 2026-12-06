export type Currency = "USD" | "KHR";
export function parseAmount(input: string, currency: Currency): number | null {
  const match = /^(-?)(\d{1,16})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match || (currency === "KHR" && match[3])) return null;
  const magnitude =
    currency === "USD"
      ? BigInt(match[2]) * 100n + BigInt((match[3] ?? "").padEnd(2, "0"))
      : BigInt(match[2]);
  if (magnitude > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(match[1] ? -magnitude : magnitude);
}
export function formatAmount(amount: bigint, currency: Currency) {
  const sign = amount < 0n ? "−" : "";
  const value = amount < 0n ? -amount : amount;
  return currency === "USD"
    ? `${sign}$${group(value / 100n)}.${String(value % 100n).padStart(2, "0")}`
    : `${sign}${group(value)} KHR`;
}

function group(amount: bigint) {
  return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
