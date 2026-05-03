import { pgTable, text, serial, timestamp, numeric, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { packagesTable } from "./packages";
import { itemsTable, unitTypeEnum } from "./items";

export const quoteStatusEnum = pgEnum("quote_status", ["draft", "sent", "accepted", "rejected"]);

export const quotesTable = pgTable("quotes", {
  id: serial("id").primaryKey(),
  quoteNumber: text("quote_number").notNull().unique(),
  clientName: text("client_name").notNull(),
  zone: text("zone").notNull(),
  areaSqm: numeric("area_sqm", { precision: 12, scale: 4 }).notNull().default("0"),
  packageId: integer("package_id").references(() => packagesTable.id, { onDelete: "set null" }),
  status: quoteStatusEnum("status").notNull().default("draft"),
  discountPercent: numeric("discount_percent", { precision: 5, scale: 2 }).notNull().default("0"),
  difficultyFactor: numeric("difficulty_factor", { precision: 5, scale: 3 }).notNull().default("1"),
  profitMargin: numeric("profit_margin", { precision: 5, scale: 2 }).notNull().default("0"),
  notes: text("notes"),
  totalMaterialCost: numeric("total_material_cost", { precision: 14, scale: 4 }).notNull().default("0"),
  totalLaborCost: numeric("total_labor_cost", { precision: 14, scale: 4 }).notNull().default("0"),
  subtotal: numeric("subtotal", { precision: 14, scale: 4 }).notNull().default("0"),
  vatAmount: numeric("vat_amount", { precision: 14, scale: 4 }).notNull().default("0"),
  finalPrice: numeric("final_price", { precision: 14, scale: 4 }).notNull().default("0"),
  estimatedDays: numeric("estimated_days", { precision: 10, scale: 2 }).notNull().default("0"),
  publicLinkId: text("public_link_id").unique(),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  viewedAt: timestamp("viewed_at", { withTimezone: true }),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  acceptedByName: text("accepted_by_name"),
  signatureData: text("signature_data"),
  invoiceNumber: text("invoice_number"),
  dueDate: timestamp("due_date", { withTimezone: true }),
  // Payment tracking
  paymentStatus: text("payment_status").default("none"),
  paymentAmountRequested: numeric("payment_amount_requested", { precision: 14, scale: 4 }),
  paymentRequestedAt: timestamp("payment_requested_at", { withTimezone: true }),
  // Tier pricing (stored on acceptance)
  selectedTierPrice: numeric("selected_tier_price", { precision: 14, scale: 4 }),
  finalAcceptedAmount: numeric("final_accepted_amount", { precision: 14, scale: 4 }),
  // Follow-up tracking
  followUpSentAt: timestamp("follow_up_sent_at", { withTimezone: true }),
  lastMessageType: text("last_message_type"),
  viewCount: integer("view_count").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const quoteItemsTable = pgTable("quote_items", {
  id: serial("id").primaryKey(),
  quoteId: integer("quote_id").notNull().references(() => quotesTable.id, { onDelete: "cascade" }),
  itemId: integer("item_id").notNull().references(() => itemsTable.id, { onDelete: "restrict" }),
  description: text("description").notNull(),
  unitType: unitTypeEnum("unit_type").notNull(),
  itemType: text("item_type").notNull().default("Material"),
  phase: text("phase"),
  quantity: numeric("quantity", { precision: 12, scale: 4 }).notNull().default("0"),
  materialRate: numeric("material_rate", { precision: 12, scale: 4 }).notNull().default("0"),
  laborRate: numeric("labor_rate", { precision: 12, scale: 4 }).notNull().default("0"),
  productivityRate: numeric("productivity_rate", { precision: 12, scale: 4 }).notNull().default("1"),
  materialCost: numeric("material_cost", { precision: 14, scale: 4 }).notNull().default("0"),
  laborCost: numeric("labor_cost", { precision: 14, scale: 4 }).notNull().default("0"),
  totalCost: numeric("total_cost", { precision: 14, scale: 4 }).notNull().default("0"),
  durationDays: numeric("duration_days", { precision: 10, scale: 2 }).notNull().default("0"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const insertQuoteSchema = createInsertSchema(quotesTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertQuoteItemSchema = createInsertSchema(quoteItemsTable).omit({ id: true });

export type InsertQuote = z.infer<typeof insertQuoteSchema>;
export type Quote = typeof quotesTable.$inferSelect;
export type QuoteItem = typeof quoteItemsTable.$inferSelect;
