import "server-only";
import { AiUnavailableError, BudgetExceededError } from "@/lib/ai/server";
import { currentUserId } from "./user";

/** Route-handler wrapper: resolves the user, maps errors to JSON responses. */
export function route<C = unknown>(fn: (req: Request, ctx: { userId: string; params: Record<string, string> }) => Promise<Response | unknown>) {
  return async (req: Request, context: C) => {
    try {
      const userId = await currentUserId();
      const p = (context as { params?: Promise<Record<string, string>> } | undefined)?.params;
      const params = p ? await p : {};
      const out = await fn(req, { userId, params });
      return out instanceof Response ? out : Response.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof AiUnavailableError) return Response.json({ error: e.message, code: "ai_unavailable" }, { status: 409 });
      if (e instanceof BudgetExceededError) return Response.json({ error: e.message, code: "budget" }, { status: 402 });
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      console.error(e);
      return Response.json({ error: e instanceof Error ? e.message : "Unexpected error" }, { status: 400 });
    }
  };
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function body<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "Expected a JSON body");
  }
}

export function intParam(v: string | undefined): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, "Invalid id");
  return n;
}
