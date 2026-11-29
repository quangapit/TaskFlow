import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { getSessionUser } from "@/lib/auth";
import type { SafeUser } from "@/lib/types";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function requireUser(): Promise<SafeUser> {
  const user = await getSessionUser();
  if (!user) throw new HttpError(401, "Bạn cần đăng nhập để tiếp tục");
  return user;
}

export async function requireAdmin(): Promise<SafeUser> {
  const user = await requireUser();
  if (user.role !== "admin") throw new HttpError(403, "Chỉ quản trị viên mới có quyền này");
  return user;
}

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Dữ liệu gửi lên không hợp lệ");
  }
  return schema.parse(raw);
}

export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function route<TArgs extends unknown[]>(
  handler: (...args: TArgs) => Promise<Response>,
) {
  return async (...args: TArgs): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (err) {
      if (err instanceof HttpError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      if (err instanceof ZodError) {
        return NextResponse.json(
          { error: err.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
          { status: 400 },
        );
      }
      console.error("[api]", err);
      return NextResponse.json(
        { error: "Đã có lỗi xảy ra, vui lòng thử lại sau" },
        { status: 500 },
      );
    }
  };
}
