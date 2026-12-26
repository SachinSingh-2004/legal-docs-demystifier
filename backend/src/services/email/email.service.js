/**
 * Transactional Email Service (zero extra dependencies — uses native HTTPS fetch).
 * Works reliably on Render Free Tier (unlike SMTP ports 25/465/587 which are often blocked).
 *
 * Supported providers (set ONE in Render Environment Variables):
 *  - Brevo (recommended for free tier — no custom domain required, verify your own Gmail as sender):
 *      BREVO_API_KEY=...
 *      EMAIL_FROM=your_verified_email@gmail.com
 *  - Resend:
 *      RESEND_API_KEY=...
 *      EMAIL_FROM=Legal Docs Demystifier <onboarding@resend.dev>
 */

const getEmailConfig = () => {
  const brevoKey = (process.env.BREVO_API_KEY || '').trim().replace(/^["']|["']$/g, '');
  const resendKey = (process.env.RESEND_API_KEY || '').trim().replace(/^["']|["']$/g, '');
  const fromEmail = (process.env.EMAIL_FROM || '').trim().replace(/^["']|["']$/g, '');
  const fromName = (process.env.EMAIL_FROM_NAME || 'Legal Docs Demystifier').trim();

  if (brevoKey) return { provider: 'brevo', apiKey: brevoKey, fromEmail, fromName };
  if (resendKey) return { provider: 'resend', apiKey: resendKey, fromEmail, fromName };
  return { provider: null, apiKey: null, fromEmail, fromName };
};

const isEmailConfigured = () => {
  return !!getEmailConfig().provider;
};

const buildResetEmailHtml = ({ name, otp }) => {
  const safeName = (name || 'there').replace(/[<>&"']/g, '');
  return `
  <!DOCTYPE html>
  <html>
    <body style="margin:0;padding:0;background-color:#f3f7f6;font-family:Inter,Arial,sans-serif;color:#09201e;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
        <tr>
          <td align="center">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #d3e2de;box-shadow:0 10px 30px rgba(4,47,46,0.08);">
              <tr>
                <td style="background:linear-gradient(135deg,#042f2e 0%,#0f766e 100%);padding:28px 32px;text-align:center;border-bottom:3px solid #f59e0b;">
                  <h1 style="margin:0;color:#ffffff;font-size:20px;letter-spacing:-0.3px;">⚖️ Legal Docs Demystifier</h1>
                  <p style="margin:6px 0 0;color:#ccfbf1;font-size:12px;">Password Reset Verification</p>
                </td>
              </tr>
              <tr>
                <td style="padding:32px;">
                  <p style="margin:0 0 12px;font-size:15px;">Hi <strong>${safeName}</strong>,</p>
                  <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#365652;">
                    We received a request to reset your password. Enter the 6-digit verification code below to set a new password:
                  </p>
                  <div style="background:#f0fdfa;border:2px dashed #0f766e;border-radius:12px;padding:18px;text-align:center;margin:0 0 24px;">
                    <span style="font-family:'Courier New',monospace;font-size:32px;font-weight:800;letter-spacing:10px;color:#042f2e;">${otp}</span>
                  </div>
                  <p style="margin:0 0 12px;font-size:12px;color:#658480;line-height:1.6;">
                    ⏳ This code expires in <strong>15 minutes</strong>.
                  </p>
                  <p style="margin:0;font-size:12px;color:#658480;line-height:1.6;">
                    If you did not request a password reset, you can safely ignore this email — your account remains secure.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="background:#f3f7f6;padding:16px 32px;text-align:center;font-size:11px;color:#658480;border-top:1px solid #d3e2de;">
                  © ${new Date().getFullYear()} Legal Docs Demystifier • Automated security email
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;
};

const sendPasswordResetOTP = async (toEmail, otp, userName = '') => {
  const cfg = getEmailConfig();
  if (!cfg.provider) {
    const err = new Error('Email service is not configured on the server yet. Please add BREVO_API_KEY (or RESEND_API_KEY) and EMAIL_FROM in Render Environment Variables.');
    err.code = 'EMAIL_NOT_CONFIGURED';
    throw err;
  }

  const subject = `${otp} is your Legal Docs Demystifier password reset code`;
  const html = buildResetEmailHtml({ name: userName, otp });
  const text = `Hi ${userName || 'there'},\n\nYour 6-digit password reset code for Legal Docs Demystifier is: ${otp}\n\nThis code expires in 15 minutes.\nIf you did not request this, you can safely ignore this email.`;

  if (cfg.provider === 'brevo') {
    if (!cfg.fromEmail) {
      const err = new Error('EMAIL_FROM must be set to your verified sender email in Brevo.');
      err.code = 'EMAIL_NOT_CONFIGURED';
      throw err;
    }

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': cfg.apiKey
      },
      body: JSON.stringify({
        sender: { name: cfg.fromName, email: cfg.fromEmail },
        to: [{ email: toEmail, name: userName || undefined }],
        subject,
        htmlContent: html,
        textContent: text
      })
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(`Brevo email error (${res.status}): ${data?.message || res.statusText}`);
    }
    return { sent: true, provider: 'brevo' };
  }

  // Resend
  const fromField = cfg.fromEmail
    ? (cfg.fromEmail.includes('<') ? cfg.fromEmail : `${cfg.fromName} <${cfg.fromEmail}>`)
    : `${cfg.fromName} <onboarding@resend.dev>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${cfg.apiKey}`
    },
    body: JSON.stringify({
      from: fromField,
      to: [toEmail],
      subject,
      html,
      text
    })
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(`Resend email error (${res.status}): ${data?.message || res.statusText}`);
  }
  return { sent: true, provider: 'resend' };
};

module.exports = {
  isEmailConfigured,
  sendPasswordResetOTP
};
