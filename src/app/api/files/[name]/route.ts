import { readFile } from "node:fs/promises";
import { eq, like } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, schema } from "@/db";
import { HttpError, requireUser, route } from "@/lib/api";
import { getProjectAccess } from "@/lib/data";
import { mimeForName, storedPath } from "@/lib/uploads";

export const GET = route(
  async (_req: Request, ctx: { params: Promise<{ name: string }> }) => {
    const user = await requireUser();
    const { name } = await ctx.params;
    const filePath = storedPath(name);
    if (!filePath) throw new HttpError(404, "Không tìm thấy tệp");

    const db = await getDb();
    const [attachment] = await db
      .select({ projectId: schema.tasks.projectId })
      .from(schema.attachments)
      .innerJoin(schema.tasks, eq(schema.tasks.id, schema.attachments.taskId))
      .where(eq(schema.attachments.storedName, name))
      .limit(1);

    let mimeType = mimeForName(name);
    if (attachment) {
      const access = await getProjectAccess(attachment.projectId, user);
      if (!access) throw new HttpError(404, "Không tìm thấy tệp");
    } else {
      const [avatarUser] = await db
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(like(schema.users.avatarUrl, `%/api/files/${name}`))
        .limit(1);
      if (!avatarUser) throw new HttpError(404, "Không tìm thấy tệp");
    }

    let file: Buffer;
    try {
      file = await readFile(filePath);
    } catch {
      throw new HttpError(404, "Không tìm thấy tệp");
    }

    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `inline; filename="${name}"`,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
);
