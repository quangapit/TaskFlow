import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, requireUser, route } from "@/lib/api";
import { hashPassword, verifyPassword } from "@/lib/password";
import { changePasswordSchema } from "@/lib/validation";

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  const input = await parseBody(req, changePasswordSchema);
  const db = await getDb();

  const [row] = await db
    .select({ passwordHash: schema.users.passwordHash })
    .from(schema.users)
    .where(eq(schema.users.id, user.id))
    .limit(1);
  if (!row) throw new HttpError(404, "Không tìm thấy người dùng");

  if (!(await verifyPassword(input.currentPassword, row.passwordHash))) {
    throw new HttpError(400, "Mật khẩu hiện tại không đúng");
  }

  await db
    .update(schema.users)
    .set({ passwordHash: await hashPassword(input.newPassword) })
    .where(eq(schema.users.id, user.id));

  return ok({ message: "Đã đổi mật khẩu" });
});
