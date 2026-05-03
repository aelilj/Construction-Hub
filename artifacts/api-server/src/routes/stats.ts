import { Router, type IRouter } from "express";
import { count, sum, eq, desc } from "drizzle-orm";
import { db, quotesTable, packagesTable, itemsTable } from "@workspace/db";
import { GetDashboardStatsResponse, GetRecentQuotesResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/stats/dashboard", async (_req, res): Promise<void> => {
  const [totalQuotesRow] = await db.select({ c: count() }).from(quotesTable);
  const [draftRow] = await db.select({ c: count() }).from(quotesTable).where(eq(quotesTable.status, "draft"));
  const [sentRow] = await db.select({ c: count() }).from(quotesTable).where(eq(quotesTable.status, "sent"));
  const [acceptedRow] = await db.select({ c: count() }).from(quotesTable).where(eq(quotesTable.status, "accepted"));
  const [pipelineRow] = await db.select({ s: sum(quotesTable.finalPrice) }).from(quotesTable);
  const [acceptedRevenueRow] = await db.select({ s: sum(quotesTable.finalPrice) }).from(quotesTable).where(eq(quotesTable.status, "accepted"));
  const [totalPackagesRow] = await db.select({ c: count() }).from(packagesTable);
  const [totalItemsRow] = await db.select({ c: count() }).from(itemsTable);

  res.json(GetDashboardStatsResponse.parse({
    totalQuotes: totalQuotesRow.c,
    draftQuotes: draftRow.c,
    sentQuotes: sentRow.c,
    acceptedQuotes: acceptedRow.c,
    totalRevenuePipeline: parseFloat(pipelineRow.s ?? "0"),
    totalAcceptedRevenue: parseFloat(acceptedRevenueRow.s ?? "0"),
    totalPackages: totalPackagesRow.c,
    totalItems: totalItemsRow.c,
  }));
});

router.get("/stats/recent-quotes", async (_req, res): Promise<void> => {
  const quotes = await db
    .select({
      id: quotesTable.id,
      quoteNumber: quotesTable.quoteNumber,
      clientName: quotesTable.clientName,
      zone: quotesTable.zone,
      finalPrice: quotesTable.finalPrice,
      status: quotesTable.status,
      createdAt: quotesTable.createdAt,
    })
    .from(quotesTable)
    .orderBy(desc(quotesTable.createdAt))
    .limit(5);

  res.json(GetRecentQuotesResponse.parse(quotes.map(q => ({
    ...q,
    finalPrice: parseFloat(String(q.finalPrice)),
    createdAt: q.createdAt instanceof Date ? q.createdAt.toISOString() : String(q.createdAt),
  }))));
});

export default router;
