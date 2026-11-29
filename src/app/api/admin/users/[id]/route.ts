import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, requireAdmin, route } from "@/lib/api";
import { adminUserUpdateSchema } from "@/lib/validation";

export const PATCH = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  if (id === admin.id) {
    throw new HttpError(400, "Bạn không thể thay đổi vai trò của chính mình");
  }

  const { role } = await parseBody(req, adminUserUpdateSchema);
  const db = await getDb();
  const [updated] = await db
    .update(schema.users)
    .set({ role })
    .where(eq(schema.users.id, id))
    .returning({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      role: schema.users.role,
    });

  if (!updated) throw new HttpError(404, "Không tìm thấy người dùng");
  return ok(updated);
});
