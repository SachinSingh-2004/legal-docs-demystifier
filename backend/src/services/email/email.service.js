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

const buildWelcomeEmailHtml = ({ name, appUrl, otp = '' }) => {
  const safeName = (name || 'there').replace(/[<>&"']/g, '');
  const safeUrl = (appUrl || 'https://legal-docs-demystifier.vercel.app').replace(/\/$/, '');
  const otpBlock = otp
    ? `
                  <div style="background:#fffbeb;border:2px dashed #f59e0b;border-radius:12px;padding:18px;text-align:center;margin:0 0 22px;">
                    <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#92400e;">Your Email Verification Code</p>
                    <span style="font-family:'Courier New',monospace;font-size:32px;font-weight:800;letter-spacing:10px;color:#042f2e;">${otp}</span>
                    <p style="margin:8px 0 0;font-size:11px;color:#78350f;">Enter this 6-digit OTP on the registration screen to verify your email.</p>
                  </div>`
    : '';
  return `
  <!DOCTYPE html>
  <html>
    <body style="margin:0;padding:0;background-color:#f3f7f6;font-family:Inter,Arial,sans-serif;color:#09201e;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
        <tr>
          <td align="center">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #d3e2de;box-shadow:0 10px 30px rgba(4,47,46,0.08);">
              <tr>
                <td style="background:linear-gradient(135deg,#042f2e 0%,#0f766e 100%);padding:32px;text-align:center;border-bottom:3px solid #f59e0b;">
                  <h1 style="margin:0;color:#ffffff;font-size:22px;letter-spacing:-0.3px;">⚖️ Welcome to Legal Docs Demystifier</h1>
                  <p style="margin:8px 0 0;color:#fde68a;font-size:13px;font-weight:600;">${otp ? 'Verify Your Email & Get Started' : 'Your AI Legal & Contract Assistant is Ready'}</p>
                </td>
              </tr>
              <tr>
                <td style="padding:32px;">
                  <p style="margin:0 0 12px;font-size:15px;">Hi <strong>${safeName}</strong>,</p>
                  <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#365652;">
                    Thank you for creating your account! ${otp ? 'Please verify your email address using the 6-digit OTP below.' : ''} You can now upload contracts, offer letters, rental deeds, NDAs, or resumes and understand every clause in plain language within seconds.
                  </p>
                  ${otpBlock}
                  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:12px;margin:0 0 24px;">
                    <tr>
                      <td style="padding:18px 20px;font-size:13px;line-height:1.8;color:#0f4c4a;">
                        <div>✅ <strong>Risk &amp; Red-Flag Audits</strong> — spot hidden penalties &amp; deadlines</div>
                        <div>✅ <strong>AI Document Chat</strong> — ask follow-up questions with citations</div>
                        <div>✅ <strong>What-If Simulator &amp; Hindi Translation</strong> — review with confidence</div>
                      </td>
                    </tr>
                  </table>
                  <div style="text-align:center;margin:0 0 20px;">
                    <a href="${safeUrl}/login" style="display:inline-block;background:linear-gradient(135deg,#0f766e 0%,#059669 100%);color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 28px;border-radius:10px;">
                      Open Your Dashboard →
                    </a>
                  </div>
                  <p style="margin:0;font-size:12px;color:#658480;line-height:1.6;text-align:center;">
                    Questions? Just reply to this email or visit our Help &amp; FAQ page anytime.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="background:#f3f7f6;padding:16px 32px;text-align:center;font-size:11px;color:#658480;border-top:1px solid #d3e2de;">
                  © ${new Date().getFullYear()} Legal Docs Demystifier • You received this because you registered an account
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;
};

const sendEmail = async ({ toEmail, toName = '', subject, html, text, replyToEmail = '', replyToName = '' }) => {
  const cfg = getEmailConfig();
  if (!cfg.provider) {
    const err = new Error('Email service is not configured on the server yet. Please add BREVO_API_KEY (or RESEND_API_KEY) and EMAIL_FROM in Render Environment Variables.');
    err.code = 'EMAIL_NOT_CONFIGURED';
    throw err;
  }

  if (cfg.provider === 'brevo') {
    if (!cfg.fromEmail) {
      const err = new Error('EMAIL_FROM must be set to your verified sender email in Brevo.');
      err.code = 'EMAIL_NOT_CONFIGURED';
      throw err;
    }

    const payload = {
      sender: { name: cfg.fromName, email: cfg.fromEmail },
      to: [{ email: toEmail, name: toName || undefined }],
      subject,
      htmlContent: html,
      textContent: text
    };
    if (replyToEmail) {
      payload.replyTo = { email: replyToEmail, name: replyToName || undefined };
    }

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': cfg.apiKey
      },
      body: JSON.stringify(payload)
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

  const resendPayload = {
    from: fromField,
    to: [toEmail],
    subject,
    html,
    text
  };
  if (replyToEmail) {
    resendPayload.reply_to = replyToEmail;
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${cfg.apiKey}`
    },
    body: JSON.stringify(resendPayload)
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(`Resend email error (${res.status}): ${data?.message || res.statusText}`);
  }
  return { sent: true, provider: 'resend' };
};

const sendPasswordResetOTP = async (toEmail, otp, userName = '') => {
  const subject = `${otp} is your Legal Docs Demystifier password reset code`;
  const html = buildResetEmailHtml({ name: userName, otp });
  const text = `Hi ${userName || 'there'},\n\nYour 6-digit password reset code for Legal Docs Demystifier is: ${otp}\n\nThis code expires in 15 minutes.\nIf you did not request this, you can safely ignore this email.`;
  return sendEmail({ toEmail, toName: userName, subject, html, text });
};

const sendWelcomeEmail = async (toEmail, userName = '', otp = '') => {
  const appUrl = (process.env.FRONTEND_URL || 'https://legal-docs-demystifier.vercel.app').trim();
  const subject = otp
    ? `Welcome to Legal Docs Demystifier — Your verification OTP is ${otp}`
    : 'Welcome to Legal Docs Demystifier ⚖️';
  const html = buildWelcomeEmailHtml({ name: userName, appUrl, otp });
  const text = `Hi ${userName || 'there'},\n\nWelcome to Legal Docs Demystifier!${otp ? `\n\nYour 6-digit email verification OTP is: ${otp}\nEnter this code on the registration screen to verify your email.` : ''}\n\nUpload contracts, offer letters, rental deeds, or resumes to get instant risk audits, plain-language summaries, AI chat, and Hindi translations.\n\nGet started: ${appUrl}/login`;
  return sendEmail({ toEmail, toName: userName, subject, html, text });
};

const sendSupportQuery = async ({ name, email, topic = 'General Question', message }) => {
  const supportInbox = (process.env.SUPPORT_EMAIL || 'legaldocsdemystifier@gmail.com').trim();
  const esc = (s) => String(s || '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));

  const subject = `[Support: ${topic}] New query from ${name || email}`;
  const html = `
  <!DOCTYPE html>
  <html>
    <body style="margin:0;padding:0;background-color:#f3f7f6;font-family:Inter,Arial,sans-serif;color:#09201e;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 16px;">
        <tr>
          <td align="center">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #d3e2de;">
              <tr>
                <td style="background:linear-gradient(135deg,#042f2e 0%,#0f766e 100%);padding:22px 28px;border-bottom:3px solid #f59e0b;">
                  <h2 style="margin:0;color:#ffffff;font-size:18px;">💬 New Help Desk Query</h2>
                  <p style="margin:4px 0 0;color:#ccfbf1;font-size:12px;">Topic: ${esc(topic)}</p>
                </td>
              </tr>
              <tr>
                <td style="padding:24px 28px;font-size:14px;line-height:1.6;">
                  <p style="margin:0 0 8px;"><strong>From:</strong> ${esc(name)} (&lt;${esc(email)}&gt;)</p>
                  <p style="margin:0 0 16px;"><strong>Topic:</strong> ${esc(topic)}</p>
                  <div style="background:#f0fdfa;border-left:4px solid #0f766e;padding:14px 16px;border-radius:6px;white-space:pre-wrap;color:#09201e;">${esc(message)}</div>
                  <p style="margin:18px 0 0;font-size:12px;color:#658480;">Hit <strong>Reply</strong> in your inbox to respond directly to ${esc(email)}.</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;

  const text = `New Help Desk Query\nTopic: ${topic}\nFrom: ${name} <${email}>\n\n${message}`;
  return sendEmail({
    toEmail: supportInbox,
    toName: 'Legal Docs Demystifier Support',
    subject,
    html,
    text,
    replyToEmail: email,
    replyToName: name
  });
};

module.exports = {
  isEmailConfigured,
  sendPasswordResetOTP,
  sendWelcomeEmail,
  sendSupportQuery
};
