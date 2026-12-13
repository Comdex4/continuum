import { route } from "@/lib/server/api";
import { generateLesson, getGeneratedLesson } from "@/lib/server/ai-features";

export const GET = route(async (_req, { userId, params }) => (await getGeneratedLesson(userId, params.id)) ?? { none: true });
export const POST = route(async (_req, { userId, params }) => generateLesson(userId, params.id));
