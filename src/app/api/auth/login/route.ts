import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, route } from "@/lib/api";
import { setSessionCookie, signToken } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { loginSchema } from "@/lib/validation";

export const POST = route(async (req: Request) => {
  const input = await parseBody(req, loginSchema);
  const db = await getDb();

  const [user] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, input.email))
    .limit(1);

  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    throw new HttpError(401, "Email hoặc mật khẩu không đúng");
  }

  await setSessionCookie(await signToken(user.id));

  return ok({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt.toISOString(),
  });
});
