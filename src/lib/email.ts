import nodemailer from "nodemailer";

export function emailConfigured() {
  return Boolean(process.env.SMTP_HOST && (process.env.SMTP_FROM || process.env.SMTP_USER));
}

let transporter: nodemailer.Transporter | null = null;

function getTransport() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT ?? 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }
  return transporter;
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}) {
  if (!emailConfigured()) return false;
  try {
    await getTransport().sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      ...input,
    });
    return true;
  } catch (err) {
    console.error("[email]", err);
    return false;
  }
}

function layout(title: string, body: string, url: string) {
  return `<!doctype html>
<html lang="vi"><body style="margin:0;background:#f1f5f9;font-family:Inter,Arial,sans-serif;color:#0f172a">
  <div style="max-width:520px;margin:40px auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">
    <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:22px 28px;color:#fff;font-size:18px;font-weight:700">TaskFlow</div>
    <div style="padding:28px">
      <h1 style="margin:0 0 12px;font-size:20px">${title}</h1>
      <div style="font-size:14px;line-height:1.7;color:#475569">${body}</div>
      <a href="${url}" style="display:inline-block;margin-top:20px;background:#4f46e5;color:#fff;text-decoration:none;padding:11px 18px;border-radius:10px;font-size:14px;font-weight:600">Mở TaskFlow</a>
      <p style="margin-top:24px;font-size:12px;color:#94a3b8">Nếu bạn không yêu cầu email này, hãy bỏ qua.</p>
    </div>
  </div>
</body></html>`;
}

export function resetEmail(name: string, url: string) {
  return {
    subject: "Đặt lại mật khẩu TaskFlow",
    text: `Xin chào ${name}, mở liên kết sau để đặt lại mật khẩu (hết hạn sau 30 phút): ${url}`,
    html: layout(
      "Đặt lại mật khẩu",
      `<p>Xin chào <strong>${name}</strong>,</p><p>Bấm nút bên dưới để đặt lại mật khẩu. Liên kết hết hạn sau 30 phút.</p>`,
      url,
    ),
  };
}

export function inviteEmail(
  name: string,
  inviter: string,
  projectName: string,
  url: string,
) {
  return {
    subject: `Bạn được mời vào dự án ${projectName}`,
    text: `${inviter} đã thêm bạn vào dự án "${projectName}" trên TaskFlow: ${url}`,
    html: layout(
      "Bạn có một dự án mới",
      `<p>Xin chào <strong>${name}</strong>,</p><p><strong>${inviter}</strong> đã thêm bạn vào dự án <strong>${projectName}</strong>. Mở TaskFlow để xem công việc được giao.</p>`,
      url,
    ),
  };
}
