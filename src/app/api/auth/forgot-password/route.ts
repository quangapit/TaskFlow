import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ok, parseBody, route } from "@/lib/api";
import { emailConfigured, resetEmail, sendEmail } from "@/lib/email";
import { forgotPasswordSchema } from "@/lib/validation";

const exposeResetLink =
  process.env.NODE_ENV !== "production" || process.env.SHOW_RESET_LINK === "true";

export const POST = route(async (req: Request) => {
  const { email } = await parseBody(req, forgotPasswordSchema);
  const db = await getDb();

  const [user] = await db
    .select({ id: schema.users.id, name: schema.users.name })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  // Always answer the same way so the endpoint cannot be used to enumerate accounts.
  let resetUrl: string | undefined;
  let emailSent = false;
  if (user) {
    const token = randomBytes(32).toString("hex");
    await db.insert(schema.passwordResets).values({
      userId: user.id,
      tokenHash: createHash("sha256").update(token).digest("hex"),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });
    resetUrl = `${process.env.APP_URL ?? "http://localhost:3000"}/reset-password?token=${token}`;

    if (emailConfigured()) {
      emailSent = await sendEmail({
        to: email,
        ...resetEmail(user.name, resetUrl),
      });
    }
  }

  return ok({
    message: "Nếu email tồn tại, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu.",
    emailSent,
    resetUrl: exposeResetLink ? resetUrl : undefined,
  });
});
