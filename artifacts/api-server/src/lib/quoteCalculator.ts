interface ItemForCalc {
  unitType: "per_m2" | "fixed";
  itemType?: string;
  phase?: string | null;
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

/**
 * Phase-aware duration: sum of MAX(duration) per phase.
 * Items with no phase assigned contribute their individual duration
 * (treated as a shared "no-phase" bucket where we also take the MAX).
 */
function calcPhaseDuration(items: Array<{ durationDays: number; phase?: string | null }>): number {
  const phaseMax = new Map<string, number>();
  let noPhaseMax = 0;
  let hasPhase = false;

  for (const item of items) {
    if (item.phase) {
      hasPhase = true;
      const prev = phaseMax.get(item.phase) ?? 0;
      phaseMax.set(item.phase, Math.max(prev, item.durationDays));
    } else {
      noPhaseMax = Math.max(noPhaseMax, item.durationDays);
    }
  }

  if (!hasPhase) {
    // Legacy: no phases assigned — use MAX of all items
    return noPhaseMax;
  }

  // Sum MAX per phase + no-phase bucket
  let total = noPhaseMax;
  for (const d of phaseMax.values()) total += d;
  return total;
}

interface QuoteSummaryInput {
  items: Array<{ materialCost: number; laborCost: number; durationDays: number; phase?: string | null }>;
  discountPercent: number;
  difficultyFactor: number;
  profitMargin?: number;
}

export function calcQuoteSummary(input: QuoteSummaryInput) {
  let totalMaterialCost = 0;
  let totalLaborCost = 0;

  for (const item of input.items) {
    totalMaterialCost += item.materialCost;
    totalLaborCost += item.laborCost;
  }

  const estimatedDays = calcPhaseDuration(input.items);

  // Step 1: apply difficulty
  const matAfterDiff = totalMaterialCost * input.difficultyFactor;
  const labAfterDiff = totalLaborCost * input.difficultyFactor;
  const costAfterDifficulty = matAfterDiff + labAfterDiff;

  // Step 2: apply profit margin
  const profitMultiplier = 1 + (input.profitMargin ?? 0) / 100;
  const priceBeforeDiscount = costAfterDifficulty * profitMultiplier;

  // Step 3: apply discount
  const discountMultiplier = 1 - (input.discountPercent ?? 0) / 100;
  const priceAfterDiscount = priceBeforeDiscount * discountMultiplier;

  // Step 4: VAT
  const vatAmount = priceAfterDiscount * 0.15;
  const finalPrice = priceAfterDiscount + vatAmount;

  return {
    totalMaterialCost: matAfterDiff,
    totalLaborCost: labAfterDiff,
    subtotal: priceAfterDiscount,
    vatAmount,
    finalPrice,
    estimatedDays,
  };
}
