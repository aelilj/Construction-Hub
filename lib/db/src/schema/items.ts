import { pgTable, text, serial, timestamp, numeric, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const unitTypeEnum = pgEnum("unit_type", ["per_m2", "fixed"]);
export const itemTypeEnum = pgEnum("item_type", ["Material", "Labor", "Tool"]);
export const itemPhaseEnum = pgEnum("item_phase", ["Preparation", "Waterproofing", "Finishing"]);

export const itemsTable = pgTable("items", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  description: text("description").notNull(),
  unitType: unitTypeEnum("unit_type").notNull(),
  itemType: itemTypeEnum("item_type").notNull().default("Material"),
  phase: itemPhaseEnum("phase"),
  category: text("category").notNull(),
  materialRate: numeric("material_rate", { precision: 12, scale: 4 }).notNull().default("0"),
  laborRate: numeric("labor_rate", { precision: 12, scale: 4 }).notNull().default("0"),
  productivityRate: numeric("productivity_rate", { precision: 12, scale: 4 }).notNull().default("1"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertItemSchema = createInsertSchema(itemsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertItem = z.infer<typeof insertItemSchema>;
export type Item = typeof itemsTable.$inferSelect;
