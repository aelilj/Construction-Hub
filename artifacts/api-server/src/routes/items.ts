import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, itemsTable } from "@workspace/db";
import { serializeItem } from "../lib/coerce";
import {
  CreateItemBody,
  GetItemParams,
  UpdateItemParams,
  UpdateItemBody,
  DeleteItemParams,
  GetItemResponse,
  UpdateItemResponse,
  ListItemsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/items", async (req, res): Promise<void> => {
  const items = await db.select().from(itemsTable).orderBy(itemsTable.code);
  res.json(ListItemsResponse.parse(items.map(i => serializeItem(i as never))));
});

router.post("/items", async (req, res): Promise<void> => {
  const parsed = CreateItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(itemsTable).values({
    code: parsed.data.code,
    description: parsed.data.description,
    unitType: parsed.data.unitType as "per_m2" | "fixed",
    itemType: (parsed.data.itemType as "Material" | "Labor" | "Tool") ?? "Material",
    phase: (parsed.data.phase as "Preparation" | "Waterproofing" | "Finishing" | null | undefined) ?? null,
    category: parsed.data.category,
    materialRate: String(parsed.data.materialRate),
    laborRate: String(parsed.data.laborRate),
    productivityRate: String(parsed.data.productivityRate),
  }).returning();
  res.status(201).json(GetItemResponse.parse(serializeItem(item as never)));
});

router.get("/items/:id", async (req, res): Promise<void> => {
  const params = GetItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.select().from(itemsTable).where(eq(itemsTable.id, params.data.id));
  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }
  res.json(GetItemResponse.parse(serializeItem(item as never)));
});

router.patch("/items/:id", async (req, res): Promise<void> => {
  const params = UpdateItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updates: Record<string, unknown> = {};
  if (parsed.data.code !== undefined) updates.code = parsed.data.code;
  if (parsed.data.description !== undefined) updates.description = parsed.data.description;
  if (parsed.data.unitType !== undefined) updates.unitType = parsed.data.unitType;
  if (parsed.data.itemType !== undefined) updates.itemType = parsed.data.itemType;
  if (parsed.data.phase !== undefined) updates.phase = parsed.data.phase ?? null;
  if (parsed.data.category !== undefined) updates.category = parsed.data.category;
  if (parsed.data.materialRate !== undefined) updates.materialRate = String(parsed.data.materialRate);
  if (parsed.data.laborRate !== undefined) updates.laborRate = String(parsed.data.laborRate);
  if (parsed.data.productivityRate !== undefined) updates.productivityRate = String(parsed.data.productivityRate);

  const [item] = await db.update(itemsTable).set(updates).where(eq(itemsTable.id, params.data.id)).returning();
  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }
  res.json(UpdateItemResponse.parse(serializeItem(item as never)));
});

router.delete("/items/:id", async (req, res): Promise<void> => {
  const params = DeleteItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.delete(itemsTable).where(eq(itemsTable.id, params.data.id)).returning();
  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
