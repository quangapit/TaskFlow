import { z } from "zod";
import { HttpError, ok, requireUser, route } from "@/lib/api";
import { getReports } from "@/lib/reports";

const querySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  projectId: z.string().uuid().optional(),
});

export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const params = Object.fromEntries(
    Object.entries(Object.fromEntries(new URL(req.url).searchParams)).filter(
      ([, value]) => value !== "",
    ),
  );
  const filters = querySchema.parse(params);
  try {
    return ok(await getReports(user, filters));
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw err;
  }
});
