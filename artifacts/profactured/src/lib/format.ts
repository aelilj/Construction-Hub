export function formatCurrency(amount: number): string {
  const formatted = new Intl.NumberFormat("en-SA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `\u{FDFC}${formatted}`;
}

export function formatDate(dateString: string): string {
  return new Intl.DateTimeFormat("en-SA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(dateString));
}
