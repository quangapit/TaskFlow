import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ok, parseBody, requireUser, route } from "@/lib/api";
import { profileSchema } from "@/lib/validation";

export const PATCH = route(async (req: Request) => {
  const user = await requireUser();
  const input = await parseBody(req, profileSchema);
  const db = await getDb();

  const [updated] = await db
    .update(schema.users)
    .set({
      name: input.name,
      ...(input.avatarUrl !== undefined
        ? { avatarUrl: input.avatarUrl?.trim() || null }
        : {}),
    })
    .where(eq(schema.users.id, user.id))
    .returning({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      role: schema.users.role,
      avatarUrl: schema.users.avatarUrl,
      createdAt: schema.users.createdAt,
    });

  return ok({ ...updated, createdAt: updated.createdAt.toISOString() });
});
