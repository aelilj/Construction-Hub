import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, packagesTable, packageItemsTable, itemsTable } from "@workspace/db";
import { serializeItem, serializePackage } from "../lib/coerce";
import {
  CreatePackageBody,
  GetPackageParams,
  UpdatePackageParams,
  UpdatePackageBody,
  DeletePackageParams,
  ListPackageItemsParams,
  AddPackageItemParams,
  AddPackageItemBody,
  RemovePackageItemParams,
  GetPackageResponse,
  UpdatePackageResponse,
  ListPackagesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializePkgItems(pkgItems: Record<string, unknown>[]) {
  return pkgItems.map(pi => ({ ...pi, item: serializeItem((pi.item ?? {}) as never) }));
}

router.get("/packages", async (_req, res): Promise<void> => {
  const packages = await db.select().from(packagesTable).orderBy(packagesTable.code);
  res.json(ListPackagesResponse.parse(packages.map(p => serializePackage(p as never))));
});

router.post("/packages", async (req, res): Promise<void> => {
  const parsed = CreatePackageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [pkg] = await db.insert(packagesTable).values(parsed.data).returning();
  res.status(201).json(GetPackageResponse.parse({ ...serializePackage(pkg as never), items: [] }));
});

router.get("/packages/:id", async (req, res): Promise<void> => {
  const params = GetPackageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [pkg] = await db.select().from(packagesTable).where(eq(packagesTable.id, params.data.id));
  if (!pkg) {
    res.status(404).json({ error: "Package not found" });
    return;
  }
  const pkgItems = await db
    .select({ id: packageItemsTable.id, packageId: packageItemsTable.packageId, itemId: packageItemsTable.itemId, sortOrder: packageItemsTable.sortOrder, item: itemsTable })
    .from(packageItemsTable)
    .innerJoin(itemsTable, eq(packageItemsTable.itemId, itemsTable.id))
    .where(eq(packageItemsTable.packageId, params.data.id))
    .orderBy(packageItemsTable.sortOrder);
  res.json(GetPackageResponse.parse({ ...serializePackage(pkg as never), items: serializePkgItems(pkgItems as never[]) }));
});

router.patch("/packages/:id", async (req, res): Promise<void> => {
  const params = UpdatePackageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdatePackageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [pkg] = await db.update(packagesTable).set(parsed.data).where(eq(packagesTable.id, params.data.id)).returning();
  if (!pkg) {
    res.status(404).json({ error: "Package not found" });
    return;
  }
  const pkgItems = await db
    .select({ id: packageItemsTable.id, packageId: packageItemsTable.packageId, itemId: packageItemsTable.itemId, sortOrder: packageItemsTable.sortOrder, item: itemsTable })
    .from(packageItemsTable)
    .innerJoin(itemsTable, eq(packageItemsTable.itemId, itemsTable.id))
    .where(eq(packageItemsTable.packageId, params.data.id))
    .orderBy(packageItemsTable.sortOrder);
  res.json(UpdatePackageResponse.parse({ ...serializePackage(pkg as never), items: serializePkgItems(pkgItems as never[]) }));
});

router.delete("/packages/:id", async (req, res): Promise<void> => {
  const params = DeletePackageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [pkg] = await db.delete(packagesTable).where(eq(packagesTable.id, params.data.id)).returning();
  if (!pkg) {
    res.status(404).json({ error: "Package not found" });
    return;
  }
  res.sendStatus(204);
});

// Package Items
router.get("/packages/:packageId/items", async (req, res): Promise<void> => {
  const params = ListPackageItemsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const pkgItems = await db
    .select({ id: packageItemsTable.id, packageId: packageItemsTable.packageId, itemId: packageItemsTable.itemId, sortOrder: packageItemsTable.sortOrder, item: itemsTable })
    .from(packageItemsTable)
    .innerJoin(itemsTable, eq(packageItemsTable.itemId, itemsTable.id))
    .where(eq(packageItemsTable.packageId, params.data.packageId))
    .orderBy(packageItemsTable.sortOrder);
  res.json(pkgItems);
});

router.post("/packages/:packageId/items", async (req, res): Promise<void> => {
  const params = AddPackageItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = AddPackageItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [pkgItem] = await db.insert(packageItemsTable).values({
    packageId: params.data.packageId,
    itemId: parsed.data.itemId,
    sortOrder: parsed.data.sortOrder ?? 0,
  }).returning();
  const [item] = await db.select().from(itemsTable).where(eq(itemsTable.id, pkgItem.itemId));
  res.status(201).json({ ...pkgItem, item });
});

router.delete("/packages/:packageId/items/:itemId", async (req, res): Promise<void> => {
  const params = RemovePackageItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db
    .delete(packageItemsTable)
    .where(
      eq(packageItemsTable.itemId, params.data.itemId)
    );
  res.sendStatus(204);
});

export default router;
