import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { sql } from "drizzle-orm";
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
  const paymentsResult = await db.execute(sql`
    SELECT id, amount, type, label, created_at FROM quote_payments
    WHERE quote_id = ${quoteId} ORDER BY created_at ASC
  `);
  const paymentRecords = (paymentsResult as any).rows.map((r: any) => ({
    id: r.id,
    amount: parseFloat(r.amount),
    type: r.type,
    label: r.label ?? null,
    createdAt: r.created_at,
  }));
  return { ...serializeQuoteDetail({ ...quote, items } as never), paymentRecords };
}

async function recalcAndSaveQuote(quoteId: number, discountPercent: number, difficultyFactor: number, profitMargin: number) {
  const items = await db.select().from(quoteItemsTable).where(eq(quoteItemsTable.quoteId, quoteId));
  const calcItems = items.map(i => ({
    materialCost: parseFloat(i.materialCost),
    laborCost: parseFloat(i.laborCost),
    durationDays: parseFloat(i.durationDays),
    phase: i.phase ?? null,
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
  res.json(quotes.map(q => serializeQuote(q as never)));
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
        phase: pi.item.phase,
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
        phase: pi.item.phase,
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
  res.json(detail);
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

  const [orig] = await db.select().from(quotesTable).where(eq(quotesTable.id, params.data.id));
  if (!orig) {
    res.status(404).json({ error: "Quote not found" });
    return;
  }
  const origItems = await db.select().from(quoteItemsTable).where(eq(quoteItemsTable.quoteId, params.data.id)).orderBy(quoteItemsTable.sortOrder);

  const count = await db.select().from(quotesTable);
  const quoteNumber = `QUO-${String(count.length + 1).padStart(4, "0")}`;

  const body = req.body as { clientName?: string; areaSqm?: number; discountPercent?: number };
  const clientName = body.clientName ?? (orig.clientName + " (Copy)");
  const areaSqm = body.areaSqm ?? parseFloat(orig.areaSqm);
  const discountPercent = body.discountPercent ?? parseFloat(orig.discountPercent);

  const [newQuote] = await db.insert(quotesTable).values({
    quoteNumber,
    clientName,
    zone: orig.zone,
    areaSqm: String(areaSqm),
    packageId: orig.packageId,
    discountPercent: String(discountPercent),
    difficultyFactor: orig.difficultyFactor,
    profitMargin: orig.profitMargin,
    notes: orig.notes,
    totalMaterialCost: orig.totalMaterialCost,
    totalLaborCost: orig.totalLaborCost,
    subtotal: orig.subtotal,
    vatAmount: orig.vatAmount,
    finalPrice: orig.finalPrice,
    estimatedDays: orig.estimatedDays,
  }).returning();

  for (const qi of origItems) {
    await db.insert(quoteItemsTable).values({
      quoteId: newQuote.id,
      itemId: qi.itemId,
      description: qi.description,
      unitType: qi.unitType,
      itemType: qi.itemType,
      phase: qi.phase,
      quantity: qi.quantity,
      materialRate: qi.materialRate,
      laborRate: qi.laborRate,
      productivityRate: qi.productivityRate,
      materialCost: qi.materialCost,
      laborCost: qi.laborCost,
      totalCost: qi.totalCost,
      durationDays: qi.durationDays,
      sortOrder: qi.sortOrder,
    });
  }

  if (body.areaSqm !== undefined || body.discountPercent !== undefined) {
    await recalcAndSaveQuote(newQuote.id, discountPercent, parseFloat(orig.difficultyFactor), parseFloat(orig.profitMargin));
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
    phase: item.phase,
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
    phase: item.phase,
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
    phase: existing.phase,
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

router.post("/quotes/:id/share", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [quote] = await db.select().from(quotesTable).where(eq(quotesTable.id, id));
  if (!quote) { res.status(404).json({ error: "Quote not found" }); return; }

  let publicLinkId = quote.publicLinkId;
  if (!publicLinkId) {
    const { randomUUID } = await import("node:crypto");
    publicLinkId = randomUUID();
    await db.update(quotesTable).set({ publicLinkId, status: "sent", sentAt: new Date() }).where(eq(quotesTable.id, id));
  } else if (!quote.sentAt) {
    await db.update(quotesTable).set({ status: "sent", sentAt: new Date() }).where(eq(quotesTable.id, id));
  }

  const host = req.headers.host ?? "";
  const protocol = req.headers["x-forwarded-proto"] ?? "https";
  const shareUrl = `${protocol}://${host}/q/${publicLinkId}`;

  res.json({ publicLinkId, shareUrl, sentAt: new Date().toISOString() });
});

router.post("/quotes/:id/convert-to-invoice", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [quote] = await db.select().from(quotesTable).where(eq(quotesTable.id, id));
  if (!quote) { res.status(404).json({ error: "Quote not found" }); return; }
  if (quote.invoiceNumber) { res.status(400).json({ error: "Already converted to invoice" }); return; }

  const allInvoices = await db.select({ inv: quotesTable.invoiceNumber }).from(quotesTable);
  const invoiceCount = allInvoices.filter(r => r.inv !== null).length;
  const invoiceNumber = `INV-${String(invoiceCount + 1).padStart(4, "0")}`;

  const body = req.body as { dueDate?: string };
  const dueDate = body.dueDate ? new Date(body.dueDate) : null;

  await db.update(quotesTable).set({
    invoiceNumber,
    dueDate: dueDate ?? undefined,
    status: "accepted",
  }).where(eq(quotesTable.id, id));

  // Auto-create project if none exists
  const existingProject = await db.execute(sql`SELECT id FROM projects WHERE quote_id = ${id} LIMIT 1`);
  if (!(existingProject as any).rows.length) {
    const pResult = await db.execute(sql`
      INSERT INTO projects (quote_id, client_name, zone, contract_value, status)
      VALUES (${id}, ${quote.clientName}, ${quote.zone}, ${parseFloat(String(quote.finalPrice))}, 'in_progress')
      RETURNING id
    `);
    const projectId = (pResult as any).rows[0].id;
    const milestones = ["Preparation", "Execution", "Finishing", "Handover"];
    for (let i = 0; i < milestones.length; i++) {
      await db.execute(sql`INSERT INTO project_milestones (project_id, name, sort_order) VALUES (${projectId}, ${milestones[i]}, ${i})`);
    }
  }

  const detail = await buildQuoteDetail(id);
  res.json(detail);
});

// POST /quotes/:id/payment — update payment status / amount
router.post("/quotes/:id/payment", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const body = req.body as {
    paymentStatus?: string;
    paymentAmountRequested?: number;
    label?: string;
  };

  // Requesting a new payment — record it and set status to pending
  if (body.paymentAmountRequested != null && body.paymentStatus === "pending") {
    await db.execute(sql`
      INSERT INTO quote_payments (quote_id, amount, type, label)
      VALUES (${id}, ${body.paymentAmountRequested}, 'requested', ${body.label ?? null})
    `);
    await db.execute(sql`
      UPDATE quotes SET
        payment_status = 'pending',
        payment_amount_requested = ${body.paymentAmountRequested},
        payment_requested_at = NOW(),
        updated_at = NOW()
      WHERE id = ${id}
    `);
  } else if (body.paymentStatus === "partial" || body.paymentStatus === "paid") {
    // Recording receipt of the currently pending amount
    const [quote] = await db.select().from(quotesTable).where(eq(quotesTable.id, id));
    const amount = quote?.paymentAmountRequested ? parseFloat(String(quote.paymentAmountRequested)) : null;
    if (amount != null) {
      await db.execute(sql`
        INSERT INTO quote_payments (quote_id, amount, type, label)
        VALUES (${id}, ${amount}, 'received', ${body.label ?? null})
      `);
      // Sync received amount into the linked project's amount_paid
      await db.execute(sql`
        UPDATE projects
        SET amount_paid = amount_paid + ${amount}, updated_at = NOW()
        WHERE quote_id = ${id}
      `);
    }
    await db.execute(sql`
      UPDATE quotes SET payment_status = ${body.paymentStatus}, updated_at = NOW()
      WHERE id = ${id}
    `);
    // Auto-advance linked project to in_progress
    await db.execute(sql`
      UPDATE projects SET status = 'in_progress', updated_at = NOW()
      WHERE quote_id = ${id} AND status = 'not_started'
    `);
  } else {
    // Plain status-only update (e.g. manual select dropdown)
    await db.execute(sql`
      UPDATE quotes SET
        payment_status = COALESCE(${body.paymentStatus ?? null}, payment_status),
        updated_at = NOW()
      WHERE id = ${id}
    `);
  }

  const detail = await buildQuoteDetail(id);
  res.json(detail);
});

// POST /quotes/:id/follow-up — return a WhatsApp message template + record follow-up
router.post("/quotes/:id/follow-up", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const body = req.body as { messageType: "24h" | "3day" | "final"; clientName?: string; quoteNumber?: string };

  const templates: Record<string, string> = {
    "24h": `Hello 👋 Just checking if you had a chance to review your quotation. Let me know if you need any changes.`,
    "3day": `Hi 👋 Following up on your quotation. I'm available if you'd like to adjust anything or proceed.`,
    "final": `Hello 👋 Just a final follow-up. If you would like to proceed, I can prioritize your project scheduling.`,
  };

  const message = templates[body.messageType] ?? templates["24h"];

  await db.execute(sql`
    UPDATE quotes SET follow_up_sent_at = NOW(), last_message_type = ${body.messageType}, updated_at = NOW()
    WHERE id = ${id}
  `);

  res.json({ message, messageType: body.messageType, sentAt: new Date().toISOString() });
});

export default router;
