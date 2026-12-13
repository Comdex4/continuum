import { route } from "@/lib/server/api";
import { reviewQueue } from "@/lib/server/progress";
import { dueFlashcards } from "@/lib/server/notes";
import { isAiAvailable } from "@/lib/ai/server";

/** Small, frequently polled state for the app shell. */
export const GET = route(async (_req, { userId }) => ({
  reviewDue: (await reviewQueue(userId)).length,
  flashcardsDue: (await dueFlashcards(userId, 500)).length,
  aiAvailable: await isAiAvailable(userId),
}));
