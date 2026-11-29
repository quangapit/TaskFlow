import { ok, requireUser, route } from "@/lib/api";
import { getDashboard } from "@/lib/data";

export const GET = route(async () => {
  const user = await requireUser();
  return ok(await getDashboard(user));
});
