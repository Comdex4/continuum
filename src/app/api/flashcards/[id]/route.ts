import { route, body, intParam } from "@/lib/server/api";
import { reviewFlashcard } from "@/lib/server/notes";
import type { Grade } from "@/lib/learning/fsrs";

export const POST = route(async (req, { userId, params }) => {
  const { rating } = await body<{ rating: number }>(req);
  if (![1, 2, 3, 4].includes(rating)) throw new Error("Rating must be 1–4");
  return reviewFlashcard(userId, intParam(params.id), rating as Grade);
});
