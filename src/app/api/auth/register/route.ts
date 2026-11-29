import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, parseBody, route } from "@/lib/api";
import { setSessionCookie, signToken } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { registerSchema } from "@/lib/validation";

export const POST = route(async (req: Request) => {
  const input = await parseBody(req, registerSchema);
  const db = await getDb();

  const [existing] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, input.email))
    .limit(1);
  if (existing) throw new HttpError(409, "Email này đã được sử dụng");

  const [countRow] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.users);
  const isFirstUser = Number(countRow?.n ?? 0) === 0;

  const [user] = await db
    .insert(schema.users)
    .values({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: isFirstUser ? "admin" : "user",
    })
    .returning();

  await setSessionCookie(await signToken(user.id));

  return ok(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt.toISOString(),
    },
    201,
  );
});
