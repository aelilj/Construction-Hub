import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, quotesTable, quoteItemsTable, packageItemsTable, itemsTable } from "@workspace/db";
import {
  CreateQuoteBody,
  GetQuoteParams,
  UpdateQuoteParams,
  UpdateQuoteBody,
  DeleteQuoteParams,
  DuplicateQuoteParams,
  ListQuoteItemsParams,
  AddQuoteItemParams,
  AddQuoteItemBody,
  UpdateQuoteItemParams,
  UpdateQuoteItemBody,
  DeleteQuoteItemParams,
  GetQuoteResponse,
  UpdateQuoteResponse,
  ListQuotesResponse,
} from "@workspace/api-zod";
import { calcItemCosts, calcQuoteSummary } from "../lib/quoteCalculator";
import { serializeQuote, serializeQuoteDetail } from "../lib/coerce";

const router: IRouter = Router();

async function buildQuoteDetail(quoteId: number) {
  const [quote] = await db.select().from(quotesTable).where(eq(quotesTable.id, quoteId));
  if (!quote) return null;
  const items = await db.select().from(quoteItemsTable).where(eq(quoteItemsTable.quoteId, quoteId)).orderBy(quoteItemsTable.sortOrder);
  return serializeQuoteDetail({ ...quote, items } as never);
}

async function recalcAndSaveQuote(quoteId: number, discountPercent: number, difficultyFactor: number, profitMargin: number) {
  const items = await db.select().from(quoteItemsTable).where(eq(quoteItemsTable.quoteId, quoteId));
  const calcItems = items.map(i => ({
    materialCost: parseFloat(i.materialCost),
    laborCost: parseFloat(i.laborCost),
    durationDays: parseFloat(i.durationDays),
  }));
  const summary = calcQuoteSummary({ items: calcItems, discountPercent, difficultyFactor, profitMargin });
  await db.update(quotesTable).set({
    totalMaterialCost: String(summary.totalMaterialCost),
    totalLaborCost: String(summary.totalLaborCost),
    subtotal: String(summary.subtotal),
    vatAmount: String(summary.vatAmount),
    finalPrice: String(summary.finalPrice),
    estimatedDays: String(summary.estimatedDays),
  }).where(eq(quotesTable.id, quoteId));
}

router.get("/quotes", async (_req, res): Promise<void> => {
  const quotes = await db.select().from(quotesTable).orderBy(desc(quotesTable.createdAt));
  res.json(ListQuotesResponse.parse(quotes.map(q => serializeQuote(q as never))));
});

router.post("/quotes", async (req, res): Promise<void> => {
  const parsed = CreateQuoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const count = await db.select().from(quotesTable);
  const quoteNumber = `QUO-${String(count.length + 1).padStart(4, "0")}`;

  const [quote] = await db.insert(quotesTable).values({
    quoteNumber,
    clientName: parsed.data.clientName,
    zone: parsed.data.zone,
    areaSqm: String(parsed.data.areaSqm),
    packageId: parsed.data.packageId ?? null,
    discountPercent: String(parsed.data.discountPercent ?? 0),
    difficultyFactor: String(parsed.data.difficultyFactor ?? 1),
    profitMargin: String(parsed.data.profitMargin ?? 0),
    notes: parsed.data.notes ?? null,
  }).returning();

  // Auto-expand package items if packageId provided
  if (parsed.data.packageId) {
    const pkgItems = await db
      .select({ id: packageItemsTable.id, packageId: packageItemsTable.packageId, itemId: packageItemsTable.itemId, sortOrder: packageItemsTable.sortOrder, item: itemsTable })
      .from(packageItemsTable)
      .innerJoin(itemsTable, eq(packageItemsTable.itemId, itemsTable.id))
      .where(eq(packageItemsTable.packageId, parsed.data.packageId))
      .orderBy(packageItemsTable.sortOrder);

    const areaSqm = parsed.data.areaSqm;
    for (const pi of pkgItems) {
      const qty = pi.item.unitType === "per_m2" ? areaSqm : 1;
      const costs = calcItemCosts({
        unitType: pi.item.unitType as "per_m2" | "fixed",
        itemType: pi.item.itemType,
        quantity: qty,
        materialRate: parseFloat(pi.item.materialRate),
        laborRate: parseFloat(pi.item.laborRate),
        productivityRate: parseFloat(pi.item.productivityRate),
      });
      await db.insert(quoteItemsTable).values({
        quoteId: quote.id,
        itemId: pi.itemId,
        description: pi.item.description,
        unitType: pi.item.unitType as "per_m2" | "fixed",
        itemType: pi.item.itemType,
        quantity: String(qty),
        materialRate: pi.item.materialRate,
        laborRate: pi.item.laborRate,
        productivityRate: pi.item.productivityRate,
        materialCost: String(costs.materialCost),
        laborCost: String(costs.laborCost),
        totalCost: String(costs.totalCost),
        durationDays: String(costs.durationDays),
        sortOrder: pi.sortOrder,
      });
    }
    await recalcAndSaveQuote(quote.id, parsed.data.discountPercent ?? 0, parsed.data.difficultyFactor ?? 1, parsed.data.profitMargin ?? 0);
  }

  const detail = await buildQuoteDetail(quote.id);
  res.status(201).json(GetQuoteResponse.parse(detail));
});

router.get("/quotes/:id", async (req, res): Promise<void> => {
  const params = GetQuoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const detail = await buildQuoteDetail(params.data.id);
  if (!detail) {
    res.status(404).json({ error: "Quote not found" });
    return;
  }
  res.json(GetQuoteResponse.parse(detail));
});

router.patch("/quotes/:id", async (req, res): Promise<void> => {
  const params = UpdateQuoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateQuoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.clientName !== undefined) updates.clientName = parsed.data.clientName;
  if (parsed.data.zone !== undefined) updates.zone = parsed.data.zone;
  if (parsed.data.areaSqm !== undefined) updates.areaSqm = String(parsed.data.areaSqm);
  if (parsed.data.packageId !== undefined) updates.packageId = parsed.data.packageId;
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.discountPercent !== undefined) updates.discountPercent = String(parsed.data.discountPercent);
  if (parsed.data.difficultyFactor !== undefined) updates.difficultyFactor = String(parsed.data.difficultyFactor);
  if (parsed.data.profitMargin !== undefined) updates.profitMargin = String(parsed.data.profitMargin);
  if (parsed.data.notes !== undefined) updates.notes = parsed.data.notes;

  const [quote] = await db.update(quotesTable).set(updates).where(eq(quotesTable.id, params.data.id)).returning();
  if (!quote) {
    res.status(404).json({ error: "Quote not found" });
    return;
  }

  if (parsed.data.discountPercent !== undefined || parsed.data.difficultyFactor !== undefined || parsed.data.profitMargin !== undefined) {
    await recalcAndSaveQuote(
      params.data.id,
      parseFloat(quote.discountPercent),
      parseFloat(quote.difficultyFactor),
      parseFloat(quote.profitMargin),
    );
  }

  const detail = await buildQuoteDetail(params.data.id);
  res.json(UpdateQuoteResponse.parse(detail));
});

router.delete("/quotes/:id", async (req, res): Promise<void> => {
  const params = DeleteQuoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [quote] = await db.delete(quotesTable).where(eq(quotesTable.id, params.data.id)).returning();
  if (!quote) {
    res.status(404).json({ error: "Quote not found" });
    return;
  }
  res.sendStatus(204);
});

router.post("/quotes/:id/duplicate", async (req, res): Promise<void> => {
  const params = DuplicateQuoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const original = await buildQuoteDetail(params.data.id);
  if (!original) {
    res.status(404).json({ error: "Quote not found" });
    return;
  }
  const count = await db.select().from(quotesTable);
  const quoteNumber = `QUO-${String(count.length + 1).padStart(4, "0")}`;

  const [newQuote] = await db.insert(quotesTable).values({
    quoteNumber,
    clientName: original.clientName + " (Copy)",
    zone: original.zone,
    areaSqm: String(original.areaSqm),
    packageId: original.packageId,
    discountPercent: String(original.discountPercent),
    difficultyFactor: String(original.difficultyFactor),
    profitMargin: String(original.profitMargin),
    notes: original.notes,
    totalMaterialCost: String(original.totalMaterialCost),
    totalLaborCost: String(original.totalLaborCost),
    subtotal: String(original.subtotal),
    vatAmount: String(original.vatAmount),
    finalPrice: String(original.finalPrice),
    estimatedDays: String(original.estimatedDays),
  }).returning();

  for (const item of original.items) {
    await db.insert(quoteItemsTable).values({
      quoteId: newQuote.id,
      itemId: item.itemId,
      description: item.description,
      unitType: item.unitType,
      itemType: item.itemType,
      quantity: String(item.quantity),
      materialRate: String(item.materialRate),
      laborRate: String(item.laborRate),
      productivityRate: String(item.productivityRate),
      materialCost: String(item.materialCost),
      laborCost: String(item.laborCost),
      totalCost: String(item.totalCost),
      durationDays: String(item.durationDays),
      sortOrder: item.sortOrder,
    });
  }

  const detail = await buildQuoteDetail(newQuote.id);
  res.status(201).json(GetQuoteResponse.parse(detail));
});

// Quote Items
router.get("/quotes/:quoteId/items", async (req, res): Promise<void> => {
  const params = ListQuoteItemsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db.select().from(quoteItemsTable).where(eq(quoteItemsTable.quoteId, params.data.quoteId)).orderBy(quoteItemsTable.sortOrder);
  res.json(items);
});

router.post("/quotes/:quoteId/items", async (req, res): Promise<void> => {
  const params = AddQuoteItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = AddQuoteItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [item] = await db.select().from(itemsTable).where(eq(itemsTable.id, parsed.data.itemId));
  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }

  const [quote] = await db.select().from(quotesTable).where(eq(quotesTable.id, params.data.quoteId));
  if (!quote) {
    res.status(404).json({ error: "Quote not found" });
    return;
  }

  const qty = parsed.data.quantity;
  const matRate = parsed.data.materialRate ?? parseFloat(item.materialRate);
  const labRate = parsed.data.laborRate ?? parseFloat(item.laborRate);
  const prodRate = parsed.data.productivityRate ?? parseFloat(item.productivityRate);

  const costs = calcItemCosts({
    unitType: item.unitType as "per_m2" | "fixed",
    itemType: item.itemType,
    quantity: qty,
    materialRate: matRate,
    laborRate: labRate,
    productivityRate: prodRate,
  });

  await db.insert(quoteItemsTable).values({
    quoteId: params.data.quoteId,
    itemId: parsed.data.itemId,
    description: item.description,
    unitType: item.unitType,
    itemType: item.itemType,
    quantity: String(qty),
    materialRate: String(matRate),
    laborRate: String(labRate),
    productivityRate: String(prodRate),
    materialCost: String(costs.materialCost),
    laborCost: String(costs.laborCost),
    totalCost: String(costs.totalCost),
    durationDays: String(costs.durationDays),
    sortOrder: parsed.data.sortOrder ?? 0,
  });

  await recalcAndSaveQuote(params.data.quoteId, parseFloat(quote.discountPercent), parseFloat(quote.difficultyFactor), parseFloat(quote.profitMargin));
  const detail = await buildQuoteDetail(params.data.quoteId);
  res.status(201).json(GetQuoteResponse.parse(detail));
});

router.patch("/quotes/:quoteId/items/:quoteItemId", async (req, res): Promise<void> => {
  const params = UpdateQuoteItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateQuoteItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(quoteItemsTable).where(eq(quoteItemsTable.id, params.data.quoteItemId));
  if (!existing) {
    res.status(404).json({ error: "Quote item not found" });
    return;
  }

  const qty = parsed.data.quantity ?? parseFloat(existing.quantity);
  const matRate = parsed.data.materialRate ?? parseFloat(existing.materialRate);
  const labRate = parsed.data.laborRate ?? parseFloat(existing.laborRate);
  const prodRate = parsed.data.productivityRate ?? parseFloat(existing.productivityRate);

  const costs = calcItemCosts({
    unitType: existing.unitType as "per_m2" | "fixed",
    itemType: existing.itemType,
    quantity: qty,
    materialRate: matRate,
    laborRate: labRate,
    productivityRate: prodRate,
  });

  const updates: Record<string, unknown> = {
    quantity: String(qty),
    materialRate: String(matRate),
    laborRate: String(labRate),
    productivityRate: String(prodRate),
    materialCost: String(costs.materialCost),
    laborCost: String(costs.laborCost),
    totalCost: String(costs.totalCost),
    durationDays: String(costs.durationDays),
  };
  if (parsed.data.sortOrder !== undefined) updates.sortOrder = parsed.data.sortOrder;

  await db.update(quoteItemsTable).set(updates).where(eq(quoteItemsTable.id, params.data.quoteItemId));

  const [quote] = await db.select().from(quotesTable).where(eq(quotesTable.id, params.data.quoteId));
  if (quote) {
    await recalcAndSaveQuote(params.data.quoteId, parseFloat(quote.discountPercent), parseFloat(quote.difficultyFactor), parseFloat(quote.profitMargin));
  }

  const detail = await buildQuoteDetail(params.data.quoteId);
  res.json(detail);
});

router.delete("/quotes/:quoteId/items/:quoteItemId", async (req, res): Promise<void> => {
  const params = DeleteQuoteItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [qi] = await db.delete(quoteItemsTable).where(eq(quoteItemsTable.id, params.data.quoteItemId)).returning();
  if (!qi) {
    res.status(404).json({ error: "Quote item not found" });
    return;
  }

  const [quote] = await db.select().from(quotesTable).where(eq(quotesTable.id, params.data.quoteId));
  if (quote) {
    await recalcAndSaveQuote(params.data.quoteId, parseFloat(quote.discountPercent), parseFloat(quote.difficultyFactor), parseFloat(quote.profitMargin));
  }

  const detail = await buildQuoteDetail(params.data.quoteId);
  res.json(detail);
});

export default router;
