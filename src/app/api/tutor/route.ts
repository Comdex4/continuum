import { route, body } from "@/lib/server/api";
import { tutorStream, type TutorMode } from "@/lib/server/ai-features";
import { ndjsonResponse } from "@/lib/ai/server";

/** Streams newline-delimited JSON events: {type:"thread"}, {type:"text"}, {type:"done"} or {type:"error"}. */
export const POST = route(async (req, { userId }) => {
  const input = await body<{ threadId?: number; mode: TutorMode; conceptId?: string; documentId?: number; message: string; selection?: string }>(req);
  if (!input.message?.trim()) throw new Error("Empty message");
  const { threadId, stream, save } = await tutorStream(userId, input);
  async function* withThread() {
    yield { type: "notice" as const, text: `thread:${threadId}` };
    yield* stream;
  }
  return ndjsonResponse(withThread(), save);
});
