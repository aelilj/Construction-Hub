interface ItemForCalc {
  unitType: "per_m2" | "fixed";
  itemType?: string;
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
  const isTool = item.itemType === "Tool";
  let materialCost: number;
  let laborCost: number;
  let durationDays: number;

  if (item.unitType === "per_m2") {
    materialCost = isTool ? 0 : item.quantity * item.materialRate;
    laborCost = isTool ? 0 : item.quantity * item.laborRate;
    durationDays = item.productivityRate > 0 ? item.quantity / item.productivityRate : 0;
  } else {
    materialCost = isTool ? 0 : item.materialRate;
    laborCost = isTool ? 0 : item.laborRate;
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
  profitMargin?: number;
}

export function calcQuoteSummary(input: QuoteSummaryInput) {
  let totalMaterialCost = 0;
  let totalLaborCost = 0;
  let estimatedDays = 0;

  for (const item of input.items) {
    totalMaterialCost += item.materialCost;
    totalLaborCost += item.laborCost;
    // Duration = MAX of all items, not sum
    if (item.durationDays > estimatedDays) {
      estimatedDays = item.durationDays;
    }
  }

  // Apply difficulty factor
  totalMaterialCost *= input.difficultyFactor;
  totalLaborCost *= input.difficultyFactor;

  const totalCost = totalMaterialCost + totalLaborCost;
  const discountMultiplier = 1 - (input.discountPercent ?? 0) / 100;
  const profitMultiplier = 1 + (input.profitMargin ?? 0) / 100;

  // finalPrice = totalCost × difficulty × (1 - discount) × (1 + profitMargin)
  const subtotal = totalCost * discountMultiplier * profitMultiplier;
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
