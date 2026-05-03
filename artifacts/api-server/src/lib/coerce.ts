export function coerceNum(v: unknown): number {
  if (typeof v === "number") return v;
  if (v === null || v === undefined) return 0;
  return parseFloat(String(v));
}

export function coerceDate(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

export function coerceDateOrNull(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

export function serializeItem(item: Record<string, unknown>) {
  return {
    ...item,
    materialRate: coerceNum(item.materialRate),
    laborRate: coerceNum(item.laborRate),
    productivityRate: coerceNum(item.productivityRate),
    phase: item.phase ?? null,
    createdAt: coerceDate(item.createdAt),
    updatedAt: coerceDate(item.updatedAt),
  };
}

export function serializePackage(pkg: Record<string, unknown>) {
  return {
    ...pkg,
    createdAt: coerceDate(pkg.createdAt),
    updatedAt: coerceDate(pkg.updatedAt),
  };
}

export function serializeQuote(quote: Record<string, unknown>) {
  return {
    ...quote,
    areaSqm: coerceNum(quote.areaSqm),
    discountPercent: coerceNum(quote.discountPercent),
    difficultyFactor: coerceNum(quote.difficultyFactor),
    profitMargin: coerceNum(quote.profitMargin),
    totalMaterialCost: coerceNum(quote.totalMaterialCost),
    totalLaborCost: coerceNum(quote.totalLaborCost),
    subtotal: coerceNum(quote.subtotal),
    vatAmount: coerceNum(quote.vatAmount),
    finalPrice: coerceNum(quote.finalPrice),
    estimatedDays: coerceNum(quote.estimatedDays),
    publicLinkId: (quote.publicLinkId as string | null) ?? null,
    sentAt: coerceDateOrNull(quote.sentAt),
    viewedAt: coerceDateOrNull(quote.viewedAt),
    acceptedAt: coerceDateOrNull(quote.acceptedAt),
    acceptedByName: (quote.acceptedByName as string | null) ?? null,
    signatureData: (quote.signatureData as string | null) ?? null,
    invoiceNumber: (quote.invoiceNumber as string | null) ?? null,
    dueDate: coerceDateOrNull(quote.dueDate),
    createdAt: coerceDate(quote.createdAt),
    updatedAt: coerceDate(quote.updatedAt),
  };
}

export function serializeQuoteItem(qi: Record<string, unknown>) {
  return {
    ...qi,
    quantity: coerceNum(qi.quantity),
    materialRate: coerceNum(qi.materialRate),
    laborRate: coerceNum(qi.laborRate),
    productivityRate: coerceNum(qi.productivityRate),
    materialCost: coerceNum(qi.materialCost),
    laborCost: coerceNum(qi.laborCost),
    totalCost: coerceNum(qi.totalCost),
    durationDays: coerceNum(qi.durationDays),
    sortOrder: coerceNum(qi.sortOrder),
    itemType: qi.itemType ?? "Material",
    phase: qi.phase ?? null,
    createdAt: qi.createdAt !== undefined ? coerceDate(qi.createdAt) : undefined,
    updatedAt: qi.updatedAt !== undefined ? coerceDate(qi.updatedAt) : undefined,
  };
}

export function serializeQuoteDetail(quote: Record<string, unknown> & { items?: Record<string, unknown>[] }) {
  return {
    ...serializeQuote(quote),
    items: (quote.items ?? []).map(serializeQuoteItem),
  };
}
