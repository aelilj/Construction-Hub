import { pgTable, text, boolean, integer, timestamp } from "drizzle-orm/pg-core";

export const userProfilesTable = pgTable("user_profiles", {
  clerkUserId: text("clerk_user_id").primaryKey(),
  userType: text("user_type").$type<"company" | "individual">(),
  registrationPurpose: text("registration_purpose"),
  language: text("language").$type<"en" | "ar">().notNull().default("en"),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  onboardingStep: integer("onboarding_step").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
