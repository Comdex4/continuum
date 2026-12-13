import { route, body } from "@/lib/server/api";
import { testProvider } from "@/lib/ai/server";
import { PROVIDER_BY_ID, type ProviderId } from "@/lib/ai/providers";

export const POST = route(async (req, { userId }) => {
  const { provider, model } = await body<{ provider: ProviderId; model: string }>(req);
  if (!PROVIDER_BY_ID[provider]) throw new Error("Unknown provider");
  if (!model?.trim()) throw new Error("Enter a model id to test.");
  return testProvider(userId, provider, model.trim());
});
