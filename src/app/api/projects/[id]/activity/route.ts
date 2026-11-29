import { HttpError, ok, requireUser, route } from "@/lib/api";
import { getProjectAccess, getProjectActivities } from "@/lib/data";

export const GET = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const access = await getProjectAccess(id, user);
  if (!access) throw new HttpError(404, "Không tìm thấy dự án");
  return ok(await getProjectActivities(id, 30));
});
