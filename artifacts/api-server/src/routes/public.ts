import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, quotesTable, quoteItemsTable } from "@workspace/db";
import { companySettingsTable } from "@workspace/db";
import { AcceptPublicQuoteBody } from "@workspace/api-zod";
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

  await db
    .update(quotesTable)
    .set({
      status: "accepted",
      acceptedAt: new Date(),
      acceptedByName: parsed.data.acceptedByName,
      signatureData: parsed.data.signatureData ?? null,
    })
    .where(eq(quotesTable.publicLinkId, publicLinkId));

  res.json({ success: true, selectedTier });
});

export default router;
