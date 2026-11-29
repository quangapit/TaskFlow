import { createHash } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, route } from "@/lib/api";
import { hashPassword } from "@/lib/password";
import { resetPasswordSchema } from "@/lib/validation";

export const POST = route(async (req: Request) => {
  const input = await parseBody(req, resetPasswordSchema);
  const db = await getDb();
  const tokenHash = createHash("sha256").update(input.token).digest("hex");

  const [reset] = await db
    .select()
    .from(schema.passwordResets)
    .where(
      and(
        eq(schema.passwordResets.tokenHash, tokenHash),
        isNull(schema.passwordResets.usedAt),
        gt(schema.passwordResets.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!reset) throw new HttpError(400, "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn");

  await db
    .update(schema.users)
    .set({ passwordHash: await hashPassword(input.password) })
    .where(eq(schema.users.id, reset.userId));

  await db
    .update(schema.passwordResets)
    .set({ usedAt: new Date() })
    .where(eq(schema.passwordResets.id, reset.id));

  return ok({ message: "Mật khẩu đã được cập nhật. Bạn có thể đăng nhập." });
});
