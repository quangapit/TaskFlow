import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { HttpError, ok, requireUser, route } from "@/lib/api";
import { deleteUpload, saveUpload, storedPath } from "@/lib/uploads";

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  if (Number(req.headers.get("content-length") ?? 0) > 3 * 1024 * 1024) {
    throw new HttpError(413, "Ảnh vượt quá giới hạn 2MB");
  }
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Vui lòng chọn ảnh đại diện");

  let saved;
  try {
    saved = await saveUpload(file, { imagesOnly: true, maxSize: 2 * 1024 * 1024 });
  } catch (err) {
    throw new HttpError(400, err instanceof Error ? err.message : "Không thể tải ảnh");
  }

  const avatarUrl = `/api/files/${saved.storedName}`;
  const db = await getDb();
  await db.update(schema.users).set({ avatarUrl }).where(eq(schema.users.id, user.id));

  if (user.avatarUrl?.startsWith("/api/files/")) {
    await deleteUpload(user.avatarUrl.replace("/api/files/", ""));
  }

  const path = storedPath(saved.storedName);
  return ok({ avatarUrl, stored: Boolean(path) });
});
