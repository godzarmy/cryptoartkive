import nodemailer from "nodemailer";
import { logger } from "./logger";

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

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

export async function sendEmail(opts: EmailOptions): Promise<boolean> {
  const transport = createTransport();
  const from = process.env["SMTP_FROM"] ?? process.env["SMTP_USER"] ?? "noreply@cryptoartkive.com";
  if (!transport) {
    logger.warn({ to: opts.to, subject: opts.subject }, "SMTP not configured — email not sent");
    return false;
  }
  try {
    await transport.sendMail({ from, ...opts });
    logger.info({ to: opts.to, subject: opts.subject }, "Email sent");
    return true;
  } catch (err) {
    logger.error({ err, to: opts.to }, "Failed to send email");
    return false;
  }
}

export function buildApplicationReceivedEmail(opts: {
  contactName: string;
  orgName: string;
  email: string;
}): EmailOptions {
  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: sans-serif; background:#0a0a0a; color:#e5e5e5; margin:0; padding:0; }
  .wrap { max-width:540px; margin:40px auto; background:#141414; border:1px solid #2a2a2a; border-radius:12px; padding:36px; }
  h1 { color:#d4af37; font-size:22px; margin:0 0 8px; }
  p { color:#a0a0a0; font-size:14px; line-height:1.6; }
  .footer { margin-top:28px; padding-top:20px; border-top:1px solid #2a2a2a; font-size:11px; color:#555; text-align:center; }
</style></head>
<body>
<div class="wrap">
  <h1>Application Received</h1>
  <p>Hi ${opts.contactName},</p>
  <p>Thank you for your interest in partnering with <strong style="color:#e5e5e5">CryptoArtkive</strong>. We have received your application for <strong style="color:#e5e5e5">${opts.orgName}</strong> and our team will review it shortly.</p>
  <p>We typically respond within 2–3 business days. If you have any questions in the meantime, feel free to reply to this email.</p>
  <div class="footer">
    CryptoArtkive — Blockchain Provenance for Cultural Heritage<br>
    Concept, Code &amp; Design — Property of Erie Art Company &amp; Brad Ford © 2026
  </div>
</div>
</body>
</html>
  `.trim();

  const text = `
Application Received

Hi ${opts.contactName},

Thank you for your interest in partnering with CryptoArtkive. We have received your application for "${opts.orgName}" and our team will review it shortly.

We typically respond within 2-3 business days.

CryptoArtkive — Blockchain Provenance for Cultural Heritage
  `.trim();

  return { to: opts.email, subject: `CryptoArtkive — Partnership Application Received`, html, text };
}

export function buildPartnerApprovalEmail(opts: {
  contactName: string;
  orgName: string;
  email: string;
  appUrl: string;
}): EmailOptions {
  const onboardUrl = `${opts.appUrl}/onboard`;
  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: sans-serif; background:#0a0a0a; color:#e5e5e5; margin:0; padding:0; }
  .wrap { max-width:540px; margin:40px auto; background:#141414; border:1px solid #2a2a2a; border-radius:12px; padding:36px; }
  h1 { color:#d4af37; font-size:22px; margin:0 0 8px; }
  p { color:#a0a0a0; font-size:14px; line-height:1.6; }
  .btn { display:inline-block; background:#d4af37; color:#000; font-weight:600; font-size:14px;
         padding:12px 24px; border-radius:8px; text-decoration:none; margin-top:20px; }
  .footer { margin-top:28px; padding-top:20px; border-top:1px solid #2a2a2a; font-size:11px; color:#555; text-align:center; }
</style></head>
<body>
<div class="wrap">
  <h1>Welcome to CryptoArtkive</h1>
  <p>Hi ${opts.contactName},</p>
  <p>We're delighted to let you know that your partnership application for <strong style="color:#e5e5e5">${opts.orgName}</strong> has been <strong style="color:#d4af37">approved</strong>.</p>
  <p>You're now ready to set up your organisation's account on CryptoArtkive and start registering your collection on the blockchain. Click the button below to get started — it only takes a few minutes.</p>
  <a class="btn" href="${onboardUrl}">Create Your Account →</a>
  <p style="margin-top:24px;">If you have any questions during setup, don't hesitate to reach out by replying to this email.</p>
  <div class="footer">
    CryptoArtkive — Blockchain Provenance for Cultural Heritage<br>
    Concept, Code &amp; Design — Property of Erie Art Company &amp; Brad Ford © 2026
  </div>
</div>
</body>
</html>
  `.trim();

  const text = `
Welcome to CryptoArtkive

Hi ${opts.contactName},

Your partnership application for "${opts.orgName}" has been approved!

You're ready to set up your organisation's account. Visit the link below to create your account:

${onboardUrl}

CryptoArtkive — Blockchain Provenance for Cultural Heritage
  `.trim();

  return { to: opts.email, subject: `Your CryptoArtkive partnership has been approved — create your account`, html, text };
}

export function buildWelcomeEmail(opts: {
  orgName: string;
  orgSlug: string;
  contactName: string;
  email: string;
  tempPassword: string;
  appUrl: string;
}): EmailOptions {
  const loginUrl = `${opts.appUrl}/onboard/login?org=${opts.orgSlug}`;
  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: sans-serif; background:#0a0a0a; color:#e5e5e5; margin:0; padding:0; }
  .wrap { max-width:540px; margin:40px auto; background:#141414; border:1px solid #2a2a2a; border-radius:12px; padding:36px; }
  h1 { color:#d4af37; font-size:22px; margin:0 0 8px; }
  p { color:#a0a0a0; font-size:14px; line-height:1.6; }
  .box { background:#1e1e1e; border:1px solid #333; border-radius:8px; padding:16px 20px; margin:20px 0; }
  .label { font-size:11px; color:#666; text-transform:uppercase; letter-spacing:.08em; margin-bottom:4px; }
  .value { font-family:monospace; font-size:16px; color:#d4af37; word-break:break-all; }
  .btn { display:inline-block; background:#d4af37; color:#000; font-weight:600; font-size:14px;
         padding:12px 24px; border-radius:8px; text-decoration:none; margin-top:20px; }
  .footer { margin-top:28px; padding-top:20px; border-top:1px solid #2a2a2a;
            font-size:11px; color:#555; text-align:center; }
</style></head>
<body>
<div class="wrap">
  <h1>Welcome to CryptoArtkive</h1>
  <p>Hi ${opts.contactName},</p>
  <p>Your organisation <strong style="color:#e5e5e5">${opts.orgName}</strong> has been provisioned on CryptoArtkive. Below are your login credentials.</p>
  <div class="box">
    <div class="label">Email</div>
    <div class="value">${opts.email}</div>
  </div>
  <div class="box">
    <div class="label">Temporary Password</div>
    <div class="value">${opts.tempPassword}</div>
  </div>
  <p style="color:#f87171;font-size:13px;">⚠ You will be required to change this password on first login.</p>
  <a class="btn" href="${loginUrl}">Log in to your account →</a>
  <div class="footer">
    CryptoArtkive — Blockchain Provenance for Cultural Heritage<br>
    Concept, Code &amp; Design — Property of Erie Art Company &amp; Brad Ford © 2026
  </div>
</div>
</body>
</html>
  `.trim();

  const text = `
Welcome to CryptoArtkive

Hi ${opts.contactName},

Your organisation "${opts.orgName}" has been provisioned.

Email: ${opts.email}
Temporary Password: ${opts.tempPassword}

You must change this password on first login.

Login at: ${loginUrl}

CryptoArtkive — Blockchain Provenance for Cultural Heritage
  `.trim();

  return { to: opts.email, subject: `Your CryptoArtkive account for ${opts.orgName}`, html, text };
}
