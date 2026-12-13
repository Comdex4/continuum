import { route } from "@/lib/server/api";
import { listThreads } from "@/lib/server/ai-features";

export const GET = route(async (req, { userId }) => listThreads(userId, new URL(req.url).searchParams.get("concept")));
