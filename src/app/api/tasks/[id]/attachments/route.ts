import { getDb, schema } from "@/db";
import { HttpError, ok, requireUser, route } from "@/lib/api";
import { logActivity } from "@/lib/activity";
import { getTaskForUser, projectMemberIds } from "@/lib/data";
import { emitToUsers } from "@/lib/notifications";
import { saveUpload } from "@/lib/uploads";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const task = await getTaskForUser(id, user);
  if (!task) throw new HttpError(404, "Không tìm thấy công việc");
  if (Number(req.headers.get("content-length") ?? 0) > 6 * 1024 * 1024) {
    throw new HttpError(413, "Tệp vượt quá giới hạn 5MB");
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Vui lòng chọn tệp để tải lên");

  let saved;
  try {
    saved = await saveUpload(file, { maxSize: 5 * 1024 * 1024 });
  } catch (err) {
    throw new HttpError(400, err instanceof Error ? err.message : "Không thể tải tệp");
  }

  const db = await getDb();
  const [attachment] = await db
    .insert(schema.attachments)
    .values({
      taskId: id,
      userId: user.id,
      filename: saved.filename,
      storedName: saved.storedName,
      mimeType: saved.mimeType,
      size: saved.size,
    })
    .returning();

  await logActivity(
    task.projectId,
    user.id,
    "attachment",
    `đã đính kèm tệp vào công việc “${task.title}”`,
  );
  emitToUsers(await projectMemberIds(task.projectId), "task:changed", {
    projectId: task.projectId,
    taskId: id,
  });

  return ok(
    {
      id: attachment.id,
      filename: attachment.filename,
      mimeType: attachment.mimeType,
      size: attachment.size,
      url: `/api/files/${attachment.storedName}`,
      createdAt: attachment.createdAt.toISOString(),
      user: { id: user.id, name: user.name, avatarUrl: user.avatarUrl },
    },
    201,
  );
});
