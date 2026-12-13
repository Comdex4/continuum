import { route } from "@/lib/server/api";
import { isAiAvailable, providerStatus } from "@/lib/ai/server";

export const GET = route(async (_req, { userId }) => ({ available: await isAiAvailable(userId), providers: await providerStatus(userId) }));
