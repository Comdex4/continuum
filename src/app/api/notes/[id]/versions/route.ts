import { route, intParam } from "@/lib/server/api";
import { noteVersions } from "@/lib/server/notes";

export const GET = route(async (_req, { userId, params }) => noteVersions(userId, intParam(params.id)));
