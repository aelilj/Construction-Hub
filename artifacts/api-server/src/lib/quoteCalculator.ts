interface ItemForCalc {
  unitType: "per_m2" | "fixed";
  quantity: number;
  materialRate: number;
  laborRate: number;
  productivityRate: number;
}

interface CalcResult {
  materialCost: number;
  laborCost: number;
  totalCost: number;
  durationDays: number;
}

export function calcItemCosts(item: ItemForCalc): CalcResult {
  let materialCost: number;
  let laborCost: number;
  let durationDays: number;

  if (item.unitType === "per_m2") {
    materialCost = item.quantity * item.materialRate;
    laborCost = item.quantity * item.laborRate;
    durationDays = item.productivityRate > 0 ? item.quantity / item.productivityRate : 0;
  } else {
    materialCost = item.materialRate;
    laborCost = item.laborRate;
    durationDays = item.productivityRate;
  }

  return {
    materialCost,
    laborCost,
    totalCost: materialCost + laborCost,
    durationDays,
  };
}

interface QuoteSummaryInput {
  items: Array<{ materialCost: number; laborCost: number; durationDays: number }>;
  discountPercent: number;
  difficultyFactor: number;
}

export function calcQuoteSummary(input: QuoteSummaryInput) {
  let totalMaterialCost = 0;
  let totalLaborCost = 0;
  let estimatedDays = 0;

  for (const item of input.items) {
    totalMaterialCost += item.materialCost;
    totalLaborCost += item.laborCost;
    estimatedDays += item.durationDays;
  }

  // Apply difficulty factor
  totalMaterialCost *= input.difficultyFactor;
  totalLaborCost *= input.difficultyFactor;

  const subtotalBeforeDiscount = totalMaterialCost + totalLaborCost;
  const discountMultiplier = 1 - input.discountPercent / 100;
  const subtotal = subtotalBeforeDiscount * discountMultiplier;
  const vatAmount = subtotal * 0.15;
  const finalPrice = subtotal + vatAmount;

  return {
    totalMaterialCost,
    totalLaborCost,
    subtotal,
    vatAmount,
    finalPrice,
    estimatedDays,
  };
}
