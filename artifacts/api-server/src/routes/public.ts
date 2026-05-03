import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, quotesTable, quoteItemsTable } from "@workspace/db";
import { companySettingsTable } from "@workspace/db";
import { AcceptPublicQuoteBody } from "@workspace/api-zod";
import { sql } from "drizzle-orm";
import { serializeQuoteDetail } from "../lib/coerce";

const router: IRouter = Router();

async function getByPublicLink(publicLinkId: string) {
  const [quote] = await db
    .select()
    .from(quotesTable)
    .where(eq(quotesTable.publicLinkId, publicLinkId));
  if (!quote) return null;
  const items = await db
    .select()
    .from(quoteItemsTable)
    .where(eq(quoteItemsTable.quoteId, quote.id))
    .orderBy(quoteItemsTable.sortOrder);
  return serializeQuoteDetail({ ...quote, items } as never);
}

router.get("/public/quotes/:publicLinkId", async (req, res): Promise<void> => {
  const { publicLinkId } = req.params;
  const quote = await getByPublicLink(publicLinkId);
  if (!quote) {
    res.status(404).json({ error: "Quote not found" });
    return;
  }

  const settings = await db.select().from(companySettingsTable).limit(1);
  const company = settings[0] ?? {
    companyName: "Your Company",
    tagline: "",
    phone: null,
    email: null,
    address: null,
    vatNumber: null,
    logoUrl: null,
    quoteValidityDays: 30,
    paymentTerms: "",
    termsAndConditions: "",
    quoteDesign: null,
  };

  res.json({
    quote,
    company: {
      companyName: company.companyName,
      tagline: company.tagline,
      phone: company.phone ?? null,
      email: company.email ?? null,
      address: company.address ?? null,
      vatNumber: company.vatNumber ?? null,
      logoUrl: company.logoUrl ?? null,
      quoteValidityDays: company.quoteValidityDays,
      paymentTerms: company.paymentTerms,
      termsAndConditions: company.termsAndConditions,
      quoteDesign: company.quoteDesign ?? null,
    },
  });
});

router.post("/public/quotes/:publicLinkId/view", async (req, res): Promise<void> => {
  const { publicLinkId } = req.params;
  const [quote] = await db
    .select()
    .from(quotesTable)
    .where(eq(quotesTable.publicLinkId, publicLinkId));
  if (!quote) {
    res.status(404).json({ error: "Quote not found" });
    return;
  }
  if (!quote.viewedAt) {
    await db
      .update(quotesTable)
      .set({ viewedAt: new Date() })
      .where(eq(quotesTable.publicLinkId, publicLinkId));
  }
  res.json({ ok: true });
});

router.post("/public/quotes/:publicLinkId/accept", async (req, res): Promise<void> => {
  const { publicLinkId } = req.params;
  const parsed = AcceptPublicQuoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const body = req.body as { selectedTier?: string };
  const selectedTier = ["basic", "standard", "premium"].includes(body.selectedTier ?? "") ? body.selectedTier : "standard";

  const [quote] = await db
    .select()
    .from(quotesTable)
    .where(eq(quotesTable.publicLinkId, publicLinkId));
  if (!quote) {
    res.status(404).json({ error: "Quote not found" });
    return;
  }
  if (quote.status === "accepted") {
    res.json({ success: true });
    return;
  }

  const extBody = req.body as { selectedTierPrice?: number; finalAcceptedAmount?: number };

  await db.execute(sql`
    UPDATE quotes SET
      status = 'accepted',
      accepted_at = NOW(),
      accepted_by_name = ${parsed.data.acceptedByName},
      signature_data = ${parsed.data.signatureData ?? null},
      selected_tier_price = ${extBody.selectedTierPrice ?? null},
      final_accepted_amount = ${extBody.finalAcceptedAmount ?? null}
    WHERE public_link_id = ${publicLinkId}
  `);

  res.json({ success: true, selectedTier });
});

export default router;
