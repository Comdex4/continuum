import { and, eq } from "drizzle-orm";
import { route, body } from "@/lib/server/api";
import { getDb, schema } from "@/lib/db/client";
import { encrypt } from "@/lib/server/secret";
import { PROVIDER_BY_ID, type ProviderId } from "@/lib/ai/providers";
import { providerStatus } from "@/lib/ai/server";

/** Store a BYOK credential, encrypted at rest. The key is never returned to the client. */
export const POST = route(async (req, { userId }) => {
  const { provider, apiKey, baseUrl } = await body<{ provider: ProviderId; apiKey?: string; baseUrl?: string }>(req);
  const info = PROVIDER_BY_ID[provider];
  if (!info) throw new Error("Unknown provider");
  const key = apiKey?.trim() ?? "";
  if (info.needsKey && key.length < 8) throw new Error("That doesn't look like an API key");
  if (baseUrl && !/^https?:\/\//.test(baseUrl)) throw new Error("Base URL must start with http:// or https://");
  const db = await getDb();
  await db.delete(schema.aiCredentials).where(and(eq(schema.aiCredentials.userId, userId), eq(schema.aiCredentials.provider, provider)));
  await db.insert(schema.aiCredentials).values({
    userId,
    provider,
    encryptedKey: key ? encrypt(key) : "",
    hint: key ? key.slice(-4) : "",
    baseUrl: baseUrl?.trim() || info.defaultBaseUrl || null,
  });
  return providerStatus(userId);
});

export const DELETE = route(async (req, { userId }) => {
  const provider = new URL(req.url).searchParams.get("provider") ?? "";
  const db = await getDb();
  await db.delete(schema.aiCredentials).where(and(eq(schema.aiCredentials.userId, userId), eq(schema.aiCredentials.provider, provider)));
  return providerStatus(userId);
});
