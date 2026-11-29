import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, requireUser, route } from "@/lib/api";
import { getProjectAccess, projectMemberIds } from "@/lib/data";
import { emitToUsers } from "@/lib/notifications";
import { deleteUpload } from "@/lib/uploads";

export const DELETE = route(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const db = await getDb();

    const [attachment] = await db
      .select({
        taskId: schema.attachments.taskId,
        storedName: schema.attachments.storedName,
        projectId: schema.tasks.projectId,
      })
      .from(schema.attachments)
      .innerJoin(schema.tasks, eq(schema.tasks.id, schema.attachments.taskId))
      .where(eq(schema.attachments.id, id))
      .limit(1);
    if (!attachment) throw new HttpError(404, "Không tìm thấy tệp đính kèm");

    const access = await getProjectAccess(attachment.projectId, user);
    if (!access) throw new HttpError(404, "Không tìm thấy tệp đính kèm");

    await db.delete(schema.attachments).where(eq(schema.attachments.id, id));
    await deleteUpload(attachment.storedName);

    emitToUsers(await projectMemberIds(attachment.projectId), "task:changed", {
      projectId: attachment.projectId,
      taskId: attachment.taskId,
    });

    return ok({ ok: true });
  },
);
