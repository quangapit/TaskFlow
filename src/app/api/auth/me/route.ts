import { HttpError, ok, route } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";

export const GET = route(async () => {
  const user = await getSessionUser();
  if (!user) throw new HttpError(401, "Chưa đăng nhập");
  return ok(user);
});
