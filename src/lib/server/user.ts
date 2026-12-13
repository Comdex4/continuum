import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db/client";
import type { UserSettings } from "@/lib/db/schema";

/**
 * Identity. The MVP runs in local single-user mode: every request acts as the
 * "local" user. All data is keyed by user_id, so adding real authentication
 * (Phase 4) means replacing this function, not migrating data.
 */
export const LOCAL_USER = "local";

let ensured = false;

export async function currentUserId(): Promise<string> {
  if (!ensured) {
    const db = await getDb();
    await db.insert(schema.users).values({ id: LOCAL_USER, name: "Learner", settings: {} }).onConflictDoNothing();
    ensured = true;
  }
  return LOCAL_USER;
}

export async function getSettings(userId: string): Promise<UserSettings> {
  const db = await getDb();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, userId));
  return u?.settings ?? {};
}

export async function updateSettings(userId: string, patch: Partial<UserSettings>): Promise<UserSettings> {
  const current = await getSettings(userId);
  const next: UserSettings = { ...current, ...patch, ai: { ...current.ai, ...patch.ai } };
  const db = await getDb();
  await db.update(schema.users).set({ settings: next }).where(eq(schema.users.id, userId));
  return next;
}
