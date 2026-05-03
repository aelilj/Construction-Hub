import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, userProfilesTable } from "@workspace/db";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/requireAuth";
import type { Request } from "express";

const router: IRouter = Router();

async function getOrCreateProfile(clerkUserId: string) {
  const [existing] = await db
    .select()
    .from(userProfilesTable)
    .where(eq(userProfilesTable.clerkUserId, clerkUserId));
  if (existing) return existing;
  const [created] = await db
    .insert(userProfilesTable)
    .values({ clerkUserId })
    .returning();
  return created;
}

router.get("/user/profile", requireAuth, async (req: Request, res): Promise<void> => {
  const { clerkUserId } = req as AuthenticatedRequest;
  const profile = await getOrCreateProfile(clerkUserId);
  res.json({
    ...profile,
    createdAt: profile.createdAt instanceof Date ? profile.createdAt.toISOString() : profile.createdAt,
    updatedAt: profile.updatedAt instanceof Date ? profile.updatedAt.toISOString() : profile.updatedAt,
  });
});

router.patch("/user/profile", requireAuth, async (req: Request, res): Promise<void> => {
  const { clerkUserId } = req as AuthenticatedRequest;
  await getOrCreateProfile(clerkUserId);

  const { userType, registrationPurpose, language, onboardingCompleted, onboardingStep } = req.body;
  const updates: Partial<typeof userProfilesTable.$inferInsert> & { updatedAt?: Date } = {
    updatedAt: new Date(),
  };

  if (userType !== undefined) updates.userType = userType;
  if (registrationPurpose !== undefined) updates.registrationPurpose = registrationPurpose;
  if (language !== undefined) updates.language = language;
  if (onboardingCompleted !== undefined) updates.onboardingCompleted = onboardingCompleted;
  if (onboardingStep !== undefined) updates.onboardingStep = onboardingStep;

  const [updated] = await db
    .update(userProfilesTable)
    .set(updates)
    .where(eq(userProfilesTable.clerkUserId, clerkUserId))
    .returning();

  res.json({
    ...updated,
    createdAt: updated.createdAt instanceof Date ? updated.createdAt.toISOString() : updated.createdAt,
    updatedAt: updated.updatedAt instanceof Date ? updated.updatedAt.toISOString() : updated.updatedAt,
  });
});

export default router;
