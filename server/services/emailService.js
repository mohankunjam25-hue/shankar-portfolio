const nodemailer = require('nodemailer');

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const isResendConfigured = () => {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim());
};

const isSmtpConfigured = () => {
  return Boolean(
    process.env.SMTP_USER &&
      process.env.SMTP_USER.trim() &&
      process.env.SMTP_PASS &&
      process.env.SMTP_PASS.trim()
  );
};

const isEmailConfigured = () => {
  return isResendConfigured() || isSmtpConfigured();
};

const getActiveEmailProvider = () => {
  if (isResendConfigured()) return 'resend';
  if (isSmtpConfigured()) return 'smtp';
  return 'none';
};

let cachedTransporter = null;
let cachedConfigKey = '';

const getTransporter = () => {
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(process.env.SMTP_PORT) || 465;
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE.trim().toLowerCase() === 'true'
    : port === 465;
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');

  const configKey = `${host}:${port}:${secure}:${user}`;
  if (cachedTransporter && cachedConfigKey === configKey) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });
  cachedConfigKey = configKey;
  return cachedTransporter;
};

/**
 * Resolves which email address should receive new inquiry notifications.
 * Order: ADMIN_NOTIFICATION_EMAIL -> NOTIFY_EMAIL -> Profile socialLinks.email -> ADMIN_EMAIL -> SMTP_USER
 */
const resolveNotificationRecipient = (profileEmail = '') => {
  const candidates = [
    process.env.ADMIN_NOTIFICATION_EMAIL,
    process.env.NOTIFY_EMAIL,
    profileEmail,
    process.env.ADMIN_EMAIL,
    process.env.SMTP_USER,
  ];

  for (const raw of candidates) {
    const email = (raw || '').trim();
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return email;
    }
  }
  return '';
};

const buildInquiryEmailContent = (inquiry, adminPanelUrl = '') => {
  const isBrief = inquiry.inquiryKind !== 'general';
  const kindLabel = isBrief ? 'Video Editing Brief' : 'Quick Connection Message';

  const safeName = escapeHtml(inquiry.clientName);
  const safeEmail = escapeHtml(inquiry.email);
  const safePhone = escapeHtml(inquiry.phone || '');
  const safeType = escapeHtml(inquiry.projectType);
  const safeMessage = escapeHtml(inquiry.message).replace(/\r?\n/g, '<br />');
  const submittedAt = new Date(inquiry.createdAt || Date.now()).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
  const safeAdminUrl = adminPanelUrl ? escapeHtml(adminPanelUrl) : '';

  const detailRows = [
    { label: 'Client Name', value: safeName, raw: inquiry.clientName },
    { label: 'Email', value: `<a href="mailto:${safeEmail}" style="color:#1D4ED8;">${safeEmail}</a>`, raw: inquiry.email },
    inquiry.phone ? { label: 'WhatsApp / Phone', value: safePhone, raw: inquiry.phone } : null,
    inquiry.brandLink
      ? {
          label: 'Brand / Social',
          value: `<a href="${escapeHtml(inquiry.brandLink)}" style="color:#1D4ED8;">${escapeHtml(inquiry.brandLink)}</a>`,
          raw: inquiry.brandLink,
        }
      : null,
    { label: isBrief ? 'Service / Format' : 'Topic', value: safeType, raw: inquiry.projectType },
    Array.isArray(inquiry.platforms) && inquiry.platforms.length
      ? { label: 'Platforms / Ratio', value: escapeHtml(inquiry.platforms.join(', ')), raw: inquiry.platforms.join(', ') }
      : null,
    inquiry.duration ? { label: 'Target Length', value: escapeHtml(inquiry.duration), raw: inquiry.duration } : null,
    inquiry.videoCount ? { label: 'Quantity', value: escapeHtml(inquiry.videoCount), raw: inquiry.videoCount } : null,
    inquiry.footageStatus ? { label: 'Footage Status', value: escapeHtml(inquiry.footageStatus), raw: inquiry.footageStatus } : null,
    inquiry.footageUrl
      ? {
          label: 'Footage Link',
          value: `<a href="${escapeHtml(inquiry.footageUrl)}" style="color:#1D4ED8;">Open footage link</a>`,
          raw: inquiry.footageUrl,
        }
      : null,
    Array.isArray(inquiry.extras) && inquiry.extras.length
      ? { label: 'Editing Extras', value: escapeHtml(inquiry.extras.join(', ')), raw: inquiry.extras.join(', ') }
      : null,
    inquiry.referenceUrl
      ? {
          label: 'Reference Style',
          value: `<a href="${escapeHtml(inquiry.referenceUrl)}" style="color:#1D4ED8;">Open reference link</a>`,
          raw: inquiry.referenceUrl,
        }
      : null,
    inquiry.deadline ? { label: 'Timeline', value: escapeHtml(inquiry.deadline), raw: inquiry.deadline } : null,
    inquiry.budget ? { label: 'Budget Range', value: escapeHtml(inquiry.budget), raw: inquiry.budget } : null,
    { label: 'Received', value: `${escapeHtml(submittedAt)} IST`, raw: `${submittedAt} IST` },
  ].filter(Boolean);

  const subject = `${isBrief ? 'New Editing Brief' : 'New Message'}: ${inquiry.projectType} — ${inquiry.clientName}`;

  const text = [
    `${kindLabel} Received`,
    '----------------------------',
    ...detailRows.map((row) => `${row.label}: ${row.raw}`),
    '',
    'Message / Project Notes:',
    inquiry.message,
    '',
    adminPanelUrl ? `View in Admin Dashboard: ${adminPanelUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const rowsHtml = detailRows
    .map(
      (row) =>
        `<p style="margin:0 0 5px;"><strong>${escapeHtml(row.label)}:</strong> ${row.value}</p>`
    )
    .join('\n    ');

  const html = `
<!doctype html>
<html lang="en">
  <body style="margin:0;padding:12px;background:#FFFFFF;font-family:Arial,Helvetica,sans-serif;color:#111111;font-size:14px;line-height:1.55;">
    <p style="margin:0 0 12px;"><strong>${escapeHtml(kindLabel)}:</strong> ${safeType}</p>
    ${rowsHtml}
    <p style="margin:14px 0 4px;"><strong>${isBrief ? 'Project Details & Notes:' : 'Message:'}</strong></p>
    <p style="margin:0 0 14px;">${safeMessage}</p>
    <p style="margin:0 0 10px;">
      <a href="mailto:${safeEmail}?subject=${encodeURIComponent(`Re: ${inquiry.projectType}`)}" style="color:#1D4ED8;">Reply to ${safeName}</a>${
        safeAdminUrl ? ` | <a href="${safeAdminUrl}" style="color:#1D4ED8;">Open Admin Dashboard</a>` : ''
      }
    </p>
    <p style="margin:14px 0 0;font-size:12px;color:#555555;">
      Sent from Shankar Kashyap Portfolio. Reply directly to respond to the client.
    </p>
  </body>
</html>`.trim();

  return { subject, text, html };
};

const sendViaResend = async ({ recipient, replyTo, subject, text, html, attachments = [] }) => {
  const apiKey = process.env.RESEND_API_KEY.trim();
  const from = (
    process.env.RESEND_FROM_EMAIL || 'Shankar Kashyap Portfolio <onboarding@resend.dev>'
  ).trim();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const payload = {
      from,
      to: [recipient],
      reply_to: replyTo,
      subject,
      text,
      html,
    };

    if (attachments.length > 0) {
      payload.attachments = attachments.map((att) => ({
        filename: att.filename,
        content: Buffer.isBuffer(att.content) ? att.content.toString('base64') : att.content,
      }));
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        sent: false,
        provider: 'resend',
        status: res.status,
        error: body?.message || `Resend HTTP ${res.status}`,
      };
    }

    return {
      sent: true,
      provider: 'resend',
      messageId: body?.id,
    };
  } finally {
    clearTimeout(timer);
  }
};

const sendViaSmtp = async ({ recipient, replyTo, subject, text, html, attachments = [] }) => {
  const from = (
    process.env.SMTP_FROM || `"Shankar Kashyap Portfolio" <${process.env.SMTP_USER.trim()}>`
  ).trim();

  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from,
    to: recipient,
    replyTo,
    subject,
    text,
    html,
    attachments: attachments.map((att) => ({
      filename: att.filename,
      content: att.content,
      contentType: att.contentType || 'application/pdf',
    })),
  });

  return {
    sent: true,
    provider: 'smtp',
    messageId: info.messageId,
  };
};

const buildClientBriefEmailContent = (inquiry, { referenceId, studioName, studioEmail, studioWhatsapp }) => {
  const safeName = escapeHtml(inquiry.clientName);
  const safeService = escapeHtml(inquiry.projectType);
  const safeRef = escapeHtml(referenceId);
  const safeStudio = escapeHtml(studioName || 'Shankar Kashyap');
  const safeDeadline = escapeHtml(inquiry.deadline || 'Flexible / To be discussed');
  const safeBudget = escapeHtml(inquiry.budget || "Let's discuss");
  const safeStudioEmail = escapeHtml(studioEmail || '');
  const waDigits = String(studioWhatsapp || '').replace(/[^\d]/g, '');

  const subject = `Project Brief Received (${referenceId}) — ${inquiry.projectType}`;

  const text = [
    `Hi ${inquiry.clientName},`,
    '',
    `Thanks for submitting your video editing brief to ${studioName || 'Shankar Kashyap'}!`,
    `Your reference ID is: ${referenceId}`,
    '',
    'We have attached a PDF summary of your full project brief for your records.',
    '',
    `Service: ${inquiry.projectType}`,
    `Timeline: ${inquiry.deadline || 'Flexible / To be discussed'}`,
    `Budget: ${inquiry.budget || "Let's discuss"}`,
    '',
    'What happens next:',
    '1. I will review your submitted brief and any footage/reference links you shared.',
    '2. Before editing begins, I will connect with you on a short phone call to discuss your project expectations.',
    '3. Final pricing is shared based on the actual editing effort, footage complexity, and expected output (the brief budget is only an initial estimate).',
    '4. Editing starts once scope, price, and timeline are mutually confirmed.',
    '',
    studioEmail ? `Reply directly to this email or write to ${studioEmail}.` : 'Reply directly to this email if you need to add more details.',
  ].join('\n');

  const html = `
<!doctype html>
<html lang="en">
  <body style="margin:0;padding:12px;background:#FFFFFF;font-family:Arial,Helvetica,sans-serif;color:#111111;font-size:14px;line-height:1.6;">
    <p style="margin:0 0 12px;">Hi ${safeName},</p>
    <p style="margin:0 0 12px;">
      Thank you for sharing your video editing requirements with ${safeStudio}. I have attached a PDF summary of your project brief (Reference ID: <strong>${safeRef}</strong>) for your records.
    </p>
    <p style="margin:0 0 4px;"><strong>Service:</strong> ${safeService}</p>
    <p style="margin:0 0 4px;"><strong>Timeline:</strong> ${safeDeadline}</p>
    <p style="margin:0 0 14px;"><strong>Budget Range:</strong> ${safeBudget}</p>
    <p style="margin:0 0 6px;"><strong>Working Policy &amp; Next Steps:</strong></p>
    <p style="margin:0 0 14px;">
      1. I will review your brief and any footage/reference links you shared.<br />
      2. Before editing starts, we will have a short phone call to discuss your expectations.<br />
      3. Final pricing depends on the actual editing effort and expected output (your selected budget is an estimate).<br />
      4. Work begins once scope, price, and timeline are mutually confirmed.
    </p>
    <p style="margin:0 0 14px;">No upfront payment has been charged.</p>
    ${
      safeStudioEmail || waDigits
        ? `<p style="margin:0 0 14px;">${
            safeStudioEmail
              ? `Email: <a href="mailto:${safeStudioEmail}?subject=${encodeURIComponent(`Re: ${referenceId} - ${inquiry.projectType}`)}" style="color:#1D4ED8;">${safeStudioEmail}</a>`
              : ''
          }${safeStudioEmail && waDigits ? ' | ' : ''}${
            waDigits
              ? `WhatsApp: <a href="https://wa.me/${waDigits}?text=${encodeURIComponent(`Hi ${studioName || 'Shankar'}, my brief reference is ${referenceId} (${inquiry.projectType}).`)}" style="color:#1D4ED8;">Chat on WhatsApp</a>`
              : ''
          }</p>`
        : ''
    }
    <p style="margin:0;">
      Regards,<br />
      ${safeStudio}
    </p>
  </body>
</html>`.trim();

  return { subject, text, html };
};

/**
 * Sends an email notification to the admin when a new inquiry is submitted.
 * Supports Resend API (preferred) and SMTP/Nodemailer (fallback).
 * Never throws so inquiry creation always succeeds cleanly.
 */
const sendInquiryNotificationEmail = async (
  inquiry,
  { profileEmail = '', pdfBuffer = null, pdfFilename = '' } = {}
) => {
  if (!isEmailConfigured()) {
    return { sent: false, skipped: true, reason: 'Email provider credentials not configured' };
  }

  const recipient = resolveNotificationRecipient(profileEmail);
  if (!recipient) {
    return { sent: false, skipped: true, reason: 'No notification recipient email configured' };
  }

  const clientBaseUrl = (process.env.CLIENT_URL || '').split(',')[0].trim().replace(/\/$/, '');
  const adminPanelUrl = clientBaseUrl ? `${clientBaseUrl}/admin/inquiries` : '';
  const { subject, text, html } = buildInquiryEmailContent(inquiry, adminPanelUrl);

  const attachments = pdfBuffer
    ? [{ filename: pdfFilename || 'Project-Brief.pdf', content: pdfBuffer, contentType: 'application/pdf' }]
    : [];

  try {
    if (isResendConfigured()) {
      return await sendViaResend({
        recipient,
        replyTo: inquiry.email,
        subject,
        text,
        html,
        attachments,
      });
    }
    return await sendViaSmtp({
      recipient,
      replyTo: inquiry.email,
      subject,
      text,
      html,
      attachments,
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[Email Notification Error]', err.message);
    }
    return { sent: false, error: err.message };
  }
};

/**
 * Sends a confirmation email with the generated Project Brief PDF directly to the client.
 * Never throws so inquiry creation always succeeds cleanly.
 */
const sendClientBriefConfirmationEmail = async (
  inquiry,
  pdfBuffer,
  { referenceId, pdfFilename, studioName = 'Shankar Kashyap', studioEmail = '', studioWhatsapp = '' } = {}
) => {
  if (!isEmailConfigured()) {
    return { sent: false, skipped: true, reason: 'Email provider credentials not configured' };
  }

  const clientEmail = (inquiry?.email || '').trim();
  if (!clientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
    return { sent: false, skipped: true, reason: 'Invalid client email' };
  }

  const replyTo = resolveNotificationRecipient(studioEmail) || undefined;
  const { subject, text, html } = buildClientBriefEmailContent(inquiry, {
    referenceId,
    studioName,
    studioEmail: replyTo || studioEmail,
    studioWhatsapp,
  });

  const attachments = pdfBuffer
    ? [{ filename: pdfFilename || 'Project-Brief.pdf', content: pdfBuffer, contentType: 'application/pdf' }]
    : [];

  try {
    if (isResendConfigured()) {
      return await sendViaResend({
        recipient: clientEmail,
        replyTo,
        subject,
        text,
        html,
        attachments,
      });
    }
    return await sendViaSmtp({
      recipient: clientEmail,
      replyTo,
      subject,
      text,
      html,
      attachments,
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[Client Confirmation Email Error]', err.message);
    }
    return { sent: false, error: err.message };
  }
};

/**
 * Sends a clean confirmation-code email formatted for Gmail's built-in OTP
 * detection card (which renders Google's native "Copy code" pill automatically
 * for recognized confirmation emails from external senders).
 *
 * NOTE: Email clients like Gmail strip <script> and clipboard JS handlers, so
 * an HTML email cannot run JavaScript directly to copy text to the clipboard.
 */
const sendVerificationOtpEmail = async (
  email,
  otpCode,
  studioName = 'Shankar Kashyap'
) => {
  if (!isEmailConfigured()) {
    return { sent: false, skipped: true, reason: 'Email provider credentials not configured' };
  }

  const safeStudio = escapeHtml(studioName);
  const safeCode = escapeHtml(otpCode);

  const subject = `${studioName} - confirmation code`;

  const text = [
    `Code Requested`,
    ``,
    `Your confirmation code is: ${otpCode}`,
    ``,
    `Use this 6-digit code to verify your email address on ${studioName}.`,
    `This code expires in 10 minutes.`,
    ``,
    `If you did not request this code, you can ignore this email.`,
  ].join('\n');

  const html = `
<!doctype html>
<html lang="en">
  <body style="margin:0;padding:20px;background:#FFFFFF;font-family:Arial,Helvetica,sans-serif;color:#111827;font-size:14px;line-height:1.5;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:440px;">
      <tr>
        <td style="padding:18px 20px;background:#F1F5F9;border-radius:12px;">
          <p style="margin:0 0 10px;font-size:12px;font-weight:600;color:#475569;">Code Requested</p>
          <div style="display:inline-block;padding:10px 18px;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:8px;font-family:Consolas,'Courier New',monospace;font-size:26px;font-weight:700;letter-spacing:4px;color:#0F172A;user-select:all;-webkit-user-select:all;">${safeCode}</div>
        </td>
      </tr>
      <tr>
        <td style="padding:14px 0 0;font-size:13px;color:#334155;">
          Your confirmation code is <strong>${safeCode}</strong>. Enter it in the Quick Connect form to verify your email address.
        </td>
      </tr>
      <tr>
        <td style="padding:10px 0 0;font-size:12px;color:#64748B;">
          This code expires in 10 minutes. If you did not request this code, you can safely ignore this email.
        </td>
      </tr>
      <tr>
        <td style="padding:12px 0 0;font-size:13px;color:#1F2937;">
          Regards,<br />
          ${safeStudio}
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();

  try {
    if (isResendConfigured()) {
      return await sendViaResend({ recipient: email, subject, text, html });
    }
    return await sendViaSmtp({ recipient: email, subject, text, html });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[OTP Email Error]', err.message);
    }
    return { sent: false, error: err.message };
  }
};

module.exports = {
  escapeHtml,
  isResendConfigured,
  isSmtpConfigured,
  isEmailConfigured,
  getActiveEmailProvider,
  resolveNotificationRecipient,
  buildInquiryEmailContent,
  buildClientBriefEmailContent,
  sendInquiryNotificationEmail,
  sendClientBriefConfirmationEmail,
  sendVerificationOtpEmail,
};
