import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, companySettingsTable } from "@workspace/db";
import { GetCompanySettingsResponse, UpdateCompanySettingsBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function getOrCreateSettings() {
  const [existing] = await db.select().from(companySettingsTable).where(eq(companySettingsTable.id, 1));
  if (existing) return existing;
  const [created] = await db.insert(companySettingsTable).values({ id: 1 }).returning();
  return created;
}

function serializeSettings(s: typeof companySettingsTable.$inferSelect) {
  return {
    ...s,
    phone: s.phone ?? null,
    email: s.email ?? null,
    address: s.address ?? null,
    vatNumber: s.vatNumber ?? null,
    logoUrl: s.logoUrl ?? null,
    updatedAt: s.updatedAt instanceof Date ? s.updatedAt.toISOString() : String(s.updatedAt),
  };
}

router.get("/settings/company", async (_req, res): Promise<void> => {
  const settings = await getOrCreateSettings();
  res.json(GetCompanySettingsResponse.parse(serializeSettings(settings)));
});

router.patch("/settings/company", async (req, res): Promise<void> => {
  const parsed = UpdateCompanySettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const settings = await getOrCreateSettings();
  const updates: Partial<typeof companySettingsTable.$inferInsert> = {};
  const d = parsed.data;

  if (d.companyName !== undefined) updates.companyName = d.companyName;
  if (d.tagline !== undefined) updates.tagline = d.tagline;
  if (d.phone !== undefined) updates.phone = d.phone;
  if (d.email !== undefined) updates.email = d.email;
  if (d.address !== undefined) updates.address = d.address;
  if (d.vatNumber !== undefined) updates.vatNumber = d.vatNumber;
  if (d.logoUrl !== undefined) updates.logoUrl = d.logoUrl;
  if (d.quoteValidityDays !== undefined) updates.quoteValidityDays = d.quoteValidityDays;
  if (d.whyChooseUs !== undefined) updates.whyChooseUs = d.whyChooseUs;
  if (d.paymentTerms !== undefined) updates.paymentTerms = d.paymentTerms;
  if (d.termsAndConditions !== undefined) updates.termsAndConditions = d.termsAndConditions;
  if (d.quoteDesign !== undefined) updates.quoteDesign = d.quoteDesign ?? null;

  const [updated] = await db
    .update(companySettingsTable)
    .set(updates)
    .where(eq(companySettingsTable.id, settings.id))
    .returning();

  res.json(GetCompanySettingsResponse.parse(serializeSettings(updated)));
});

export default router;
