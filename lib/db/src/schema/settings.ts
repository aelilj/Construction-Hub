import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const companySettingsTable = pgTable("company_settings", {
  id: serial("id").primaryKey(),
  companyName: text("company_name").notNull().default("ProFactured"),
  tagline: text("tagline").notNull().default("Construction & Waterproofing Specialists"),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  vatNumber: text("vat_number"),
  logoUrl: text("logo_url"),
  quoteValidityDays: integer("quote_validity_days").notNull().default(7),
  whyChooseUs: text("why_choose_us").notNull().default(JSON.stringify([
    "Use of high-quality, certified waterproofing materials",
    "Proven systems with long-term durability guarantees",
    "Experienced and certified installation team",
    "All works backed by a written workmanship guarantee",
  ])),
  paymentTerms: text("payment_terms").notNull().default(JSON.stringify([
    "50% advance payment upon acceptance of this quotation",
    "50% upon successful completion and client sign-off",
  ])),
  termsAndConditions: text("terms_and_conditions").notNull().default(JSON.stringify([
    "This quotation is subject to site survey confirmation.",
    "Any variation works outside this scope will be quoted separately.",
    "Client to ensure site access during agreed working hours.",
    "Prices are inclusive of VAT at 15%.",
  ])),
  quoteDesign: text("quote_design"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type CompanySettings = typeof companySettingsTable.$inferSelect;
