import { route, intParam, HttpError } from "@/lib/server/api";
import { getPath, planMarkdown } from "@/lib/server/paths";
import { slugify } from "@/lib/learning/project-tasks";

/** The plan as a Markdown file: lessons, project tasks, topics and a week-by-week schedule. */
export const GET = route(async (req, { userId, params }) => {
  const path = await getPath(userId, intParam(params.id));
  if (!path) throw new HttpError(404, "Path not found");
  const md = await planMarkdown(userId, path, new URL(req.url).origin);
  return new Response(md, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "content-disposition": `attachment; filename="plan-${slugify(path.goal).slice(0, 40)}.md"`,
    },
  });
});
