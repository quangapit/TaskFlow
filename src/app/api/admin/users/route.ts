import { ok, requireAdmin, route } from "@/lib/api";
import { getAdminOverview } from "@/lib/data";

export const GET = route(async () => {
  await requireAdmin();
  return ok(await getAdminOverview());
});
