import nodemailer from "nodemailer";

function createTransport() {
  const host = process.env["SMTP_HOST"];
  const port = parseInt(process.env["SMTP_PORT"] ?? "587", 10);
  const user = process.env["SMTP_USER"];
  const pass = process.env["SMTP_PASS"];

  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<boolean> {
  const transport = createTransport();
  if (!transport) return false;

  const from = process.env["SMTP_FROM"] ?? process.env["SMTP_USER"];

  await transport.sendMail({
    from,
    to,
    subject: "CryptoArtkive — Reset your password",
    text: `You requested a password reset.\n\nClick the link below to set a new password. This link expires in 1 hour.\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px;background:#0a0a0a;color:#e5e5e5;border-radius:12px">
        <h2 style="color:#d4af37;margin-bottom:8px">Reset your password</h2>
        <p style="color:#a0a0a0;margin-bottom:24px">Click the button below to set a new password. This link expires in <strong style="color:#e5e5e5">1 hour</strong>.</p>
        <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#d4af37;color:#000;font-weight:700;border-radius:8px;text-decoration:none">
          Reset Password
        </a>
        <p style="color:#555;font-size:12px;margin-top:32px">If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  return true;
}
