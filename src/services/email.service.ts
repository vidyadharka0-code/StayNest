import nodemailer, { Transporter } from "nodemailer";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
  category?: "ACTIVATION" | "PASSWORD_RESET" | "GENERAL";
}

export interface EmailDeliveryResult {
  success: boolean;
  delivered: boolean;
  mode: "smtp" | "captured" | "failed";
  messageId?: string;
  previewUrl?: string;
  error?: string;
}

export interface CapturedEmail extends EmailPayload {
  sentAt: Date;
  actionUrl?: string;
}

// In-memory test / dev capture mailbox
const capturedEmails: CapturedEmail[] = [];

export function getCapturedEmails(): CapturedEmail[] {
  return [...capturedEmails];
}

export function getLatestCapturedEmail(to?: string): CapturedEmail | undefined {
  if (!to) {
    return capturedEmails[capturedEmails.length - 1];
  }
  for (let i = capturedEmails.length - 1; i >= 0; i--) {
    if (capturedEmails[i].to.toLowerCase() === to.toLowerCase()) {
      return capturedEmails[i];
    }
  }
  return undefined;
}

export function clearCapturedEmails(): void {
  capturedEmails.length = 0;
}

/**
 * Extracts the primary action link (activation or reset URL) from email HTML for test validation
 */
function extractActionUrl(html: string): string | undefined {
  const match = html.match(/href="(http[^"]+)"/);
  return match ? match[1] : undefined;
}

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (transporter) return transporter;

  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    try {
      transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });
      return transporter;
    } catch (err: any) {
      logger.error("Failed to initialize SMTP transporter", { error: err.message });
      return null;
    }
  }

  return null;
}

export async function sendEmail(payload: EmailPayload): Promise<EmailDeliveryResult> {
  const actionUrl = extractActionUrl(payload.html);

  // If in test mode or SMTP is not configured, capture in memory
  if (env.NODE_ENV === "test" || !env.SMTP_HOST) {
    capturedEmails.push({
      ...payload,
      sentAt: new Date(),
      actionUrl,
    });

    if (env.NODE_ENV === "development") {
      logger.info(`[DEV EMAIL ADAPTER] Captured ${payload.category || "EMAIL"} for <${payload.to}>`, {
        subject: payload.subject,
        actionUrl,
      });
    }

    return {
      success: true,
      delivered: false, // Explicitly false per prompt: do not falsely claim delivery without SMTP
      mode: "captured",
      messageId: `dev-captured-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      previewUrl: actionUrl,
    };
  }

  // Attempt real SMTP delivery
  try {
    const smtp = getTransporter();
    if (!smtp) {
      throw new Error("SMTP transporter is not available");
    }

    const info = await smtp.sendMail({
      from: env.SMTP_FROM,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });

    logger.info(`Email successfully dispatched via SMTP to ${payload.to}`, {
      messageId: info.messageId,
      category: payload.category,
    });

    return {
      success: true,
      delivered: true,
      mode: "smtp",
      messageId: info.messageId,
    };
  } catch (error: any) {
    logger.error("SMTP delivery failure", {
      to: payload.to,
      subject: payload.subject,
      error: error.message,
    });

    // In non-fatal mode, also capture locally so administrators can see the failure
    capturedEmails.push({
      ...payload,
      sentAt: new Date(),
      actionUrl,
    });

    return {
      success: false,
      delivered: false,
      mode: "failed",
      error: error.message,
    };
  }
}

// ============================================================================
// HTML & TEXT EMAIL TEMPLATES
// ============================================================================

export function renderActivationEmail(params: {
  fullName: string;
  email: string;
  activationToken: string;
}): { subject: string; html: string; text: string } {
  const activationUrl = `${env.APP_BASE_URL}/member/activate?token=${params.activationToken}`;
  const firstName = params.fullName.split(" ")[0] || "Resident";

  const subject = "Activate Your StayNest Resident Portal Account";

  const text = `Hello ${firstName},

Welcome to StayNest! Your resident self-service account has been provisioned by PG management.

To activate your account and establish your secure password, please open the following link in your browser:
${activationUrl}

This activation link will expire in 24 hours.

If you did not request this invitation or are not a resident at StayNest, please disregard this email.

Best regards,
StayNest PG Operations Team
Koramangala, Bengaluru, Karnataka`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0f172a; margin: 0; padding: 0; color: #334155; }
    .container { max-width: 580px; margin: 30px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.2); }
    .header { background: #0284c7; padding: 32px 24px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { margin: 6px 0 0; font-size: 14px; opacity: 0.9; }
    .content { padding: 32px 28px; line-height: 1.6; }
    .greeting { font-size: 18px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
    .btn-container { text-align: center; margin: 32px 0; }
    .btn { display: inline-block; background: #0284c7; color: #ffffff !important; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 700; font-size: 15px; box-shadow: 0 4px 10px rgba(2,132,199,0.35); }
    .footer { background: #f8fafc; padding: 20px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
    .note { font-size: 13px; color: #64748b; background: #f1f5f9; padding: 12px 16px; border-radius: 8px; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>StayNest</h1>
      <p>Resident Self-Service Portal · Bengaluru</p>
    </div>
    <div class="content">
      <div class="greeting">Welcome, ${firstName}!</div>
      <p>Your resident self-service account has been created by StayNest PG management. With your account, you can view your accommodation details, review monthly rent invoices, download official receipts, and submit maintenance tickets.</p>
      <p>Please click the button below to set your account password and complete activation:</p>
      
      <div class="btn-container">
        <a href="${activationUrl}" class="btn" target="_blank">Activate My Account</a>
      </div>

      <div class="note">
        <strong>Security Notice:</strong> This activation link is single-use and will expire in <strong>24 hours</strong>. If you did not register for StayNest accommodation, you may safely ignore this message.
      </div>
    </div>
    <div class="footer">
      StayNest PG Operations · Koramangala, Bengaluru, Karnataka<br>
      Automated institutional notification — Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>`;

  return { subject, html, text };
}

export function renderPasswordResetEmail(params: {
  fullName: string;
  email: string;
  resetToken: string;
}): { subject: string; html: string; text: string } {
  const resetUrl = `${env.APP_BASE_URL}/member/reset-password?token=${params.resetToken}`;
  const firstName = params.fullName.split(" ")[0] || "Resident";

  const subject = "Reset Your StayNest Resident Portal Password";

  const text = `Hello ${firstName},

We received a request to reset the password for your StayNest resident account.

To establish a new password, please visit:
${resetUrl}

This link is single-use and will expire in 30 minutes.

If you did not request a password reset, your password has not been changed and you can safely ignore this email.

Best regards,
StayNest Security Team
Bengaluru, Karnataka`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0f172a; margin: 0; padding: 0; color: #334155; }
    .container { max-width: 580px; margin: 30px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.2); }
    .header { background: #0f172a; padding: 32px 24px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { margin: 6px 0 0; font-size: 14px; color: #38bdf8; }
    .content { padding: 32px 28px; line-height: 1.6; }
    .greeting { font-size: 18px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
    .btn-container { text-align: center; margin: 32px 0; }
    .btn { display: inline-block; background: #0284c7; color: #ffffff !important; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 700; font-size: 15px; box-shadow: 0 4px 10px rgba(2,132,199,0.35); }
    .footer { background: #f8fafc; padding: 20px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
    .note { font-size: 13px; color: #64748b; background: #f1f5f9; padding: 12px 16px; border-radius: 8px; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>StayNest</h1>
      <p>Account Security & Password Recovery</p>
    </div>
    <div class="content">
      <div class="greeting">Hello, ${firstName}</div>
      <p>We received a request to reset the password associated with your StayNest resident portal account.</p>
      <p>Click the button below to choose a new password:</p>
      
      <div class="btn-container">
        <a href="${resetUrl}" class="btn" target="_blank">Reset My Password</a>
      </div>

      <div class="note">
        <strong>Important:</strong> This password reset link is strictly valid for <strong>30 minutes</strong> and will be automatically invalidated once used. If you did not submit this request, your account remains secure and no action is required.
      </div>
    </div>
    <div class="footer">
      StayNest PG Operations · Koramangala, Bengaluru, Karnataka<br>
      Automated security alert — Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>`;

  return { subject, html, text };
}
