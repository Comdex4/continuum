import { route, body } from "@/lib/server/api";
import { recordCodeAttempt, type CodeAttemptInput } from "@/lib/server/progress";

export const POST = route(async (req, { userId }) => recordCodeAttempt(userId, await body<CodeAttemptInput>(req)));
