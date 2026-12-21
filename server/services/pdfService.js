const PDFDocument = require('pdfkit');
const {
  checkBriefConsistency,
  describeFootageStatus,
  describeEditingRequirement,
} = require('./briefConsistencyService');

/**
 * Normalizes characters not covered by PDFKit's built-in Helvetica WinAnsi font
 * (e.g., Indian Rupee sign ₹, en/em dashes, smart quotes) so every glyph prints cleanly.
 */
const sanitizePdfText = (value = '') =>
  String(value ?? '')
    .replace(/₹/g, 'Rs. ')
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '')
    .trim();

const isSafeHttpUrl = (value) => /^https?:\/\/.+/i.test(String(value || '').trim());

const cleanValue = (value) => {
  if (value === null || value === undefined) return '';
  const text = sanitizePdfText(value);
  if (!text || text === 'undefined' || text === 'null' || text === 'NaN') return '';
  return text;
};

const buildWhatsAppLink = (rawPhone) => {
  const digits = String(rawPhone || '').replace(/[^\d]/g, '');
  if (digits.length < 7) return '';
  return `https://wa.me/${digits}`;
};

const getBriefReferenceId = (inquiry) => {
  const raw = String(inquiry?._id || Date.now()).replace(/[^a-zA-Z0-9]/g, '');
  return `SK-${raw.slice(-6).toUpperCase()}`;
};

const getPdfFilename = (inquiry) => {
  const ref = getBriefReferenceId(inquiry);
  const safeName =
    String(inquiry?.clientName || 'Client')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 28) || 'Client';
  return `Project-Brief-${safeName}-${ref}.pdf`;
};

const formatReadableDate = (rawDate) => {
  const d = rawDate ? new Date(rawDate) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  return sanitizePdfText(
    d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    })
  );
};

// Minimal editorial palette — white page, dark navy headings, black text, muted grey labels
const COLORS = {
  navy: '#0F1E36',
  text: '#1A1A1A',
  muted: '#5F6B7A',
  subtle: '#7C8798',
  rule: '#CBD5E1',
  ruleLight: '#E5E9F0',
  softBg: '#F8FAFC',
  link: '#1E4E8C',
  warnBg: '#FFFBEB',
  warnBorder: '#D97706',
  warnHeading: '#92400E',
  warnText: '#78350F',
};

const MARGIN_X = 54;
const BOTTOM_LIMIT = 776; // Leave comfortable room for quiet footer (A4 height = 841.89)

const drawSectionHeading = (doc, title, x, y, width) => {
  doc
    .font('Helvetica-Bold')
    .fontSize(10.5)
    .fillColor(COLORS.navy)
    .text(title, x, y, { width });

  return y + 17;
};

const drawEditorialRow = (doc, label, value, x, y, width, { link = '' } = {}) => {
  const labelW = 160;
  const valX = x + labelW;
  const valW = width - labelW;

  const displayValue = cleanValue(value);
  if (!displayValue) return y;

  doc.font('Helvetica').fontSize(9.2);
  const valH = doc.heightOfString(displayValue, { width: valW, lineGap: 1.5 });
  const rowH = Math.max(13.5, valH + 2.5);

  doc
    .font('Helvetica')
    .fontSize(8.8)
    .fillColor(COLORS.muted)
    .text(label, x, y, { width: labelW - 10 });

  const useLink = Boolean(link);
  doc
    .font('Helvetica')
    .fontSize(9.2)
    .fillColor(useLink ? COLORS.link : COLORS.text)
    .text(displayValue, valX, y, {
      width: valW,
      lineGap: 1.5,
      link: useLink ? link : undefined,
      underline: useLink,
    });

  return y + rowH + 2;
};

/**
 * Generates a calm, minimal editorial, human-centred 2-page A4 Project Brief PDF.
 *
 * - Page 1: Client Project Brief (Client Information, Project Overview,
 *           Editing Requirements, Media Assets, plus conditional consistency note)
 * - Page 2: Creative Direction & Project Planning (Creative Direction,
 *           optional Additional Notes, Project Workflow, Commercial Terms, Next Steps)
 * - Automatically adds continuation pages if creative notes are unusually long.
 */
const generateProjectBriefPdf = (inquiry = {}, studio = {}) =>
  new Promise((resolve, reject) => {
    try {
      const studioName = cleanValue(studio.name) || 'Shankar Kashyap';
      const studioRole = cleanValue(studio.profession) || 'Video Editor & Freelancer';
      const studioEmail = cleanValue(studio.email);
      const studioWhatsapp = cleanValue(studio.whatsapp);
      const editingSoftware = cleanValue(studio.editingSoftware) || 'CapCut';
      const clientName = cleanValue(inquiry.clientName) || 'Client';
      const submittedDate = formatReadableDate(inquiry.createdAt);
      const consistencyFlags = checkBriefConsistency(inquiry);
      const safeRef = getBriefReferenceId(inquiry);

      const doc = new PDFDocument({
        size: 'A4',
        margin: 0,
        bufferPages: true,
        info: {
          Title: `Project Brief - ${clientName}`,
          Author: studioName,
          Subject: cleanValue(inquiry.projectType) || 'Video Editing Project Brief',
        },
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageW = doc.page.width; // 595.28
      const pageH = doc.page.height; // 841.89
      const contentW = pageW - MARGIN_X * 2;

      const drawContinuationHeader = () => {
        doc.rect(0, 0, pageW, 2.5).fill(COLORS.navy);
        doc
          .font('Helvetica-Bold')
          .fontSize(9.2)
          .fillColor(COLORS.navy)
          .text(`${studioName}  —  Project Brief`, MARGIN_X, 24);

        doc
          .font('Helvetica')
          .fontSize(8.8)
          .fillColor(COLORS.muted)
          .text(clientName, MARGIN_X, 24, { width: contentW, align: 'right' });

        return 48;
      };

      const startNewPage = () => {
        doc.addPage({ size: 'A4', margin: 0 });
        return drawContinuationHeader();
      };

      const ensureSpace = (currentY, needed) => {
        if (currentY + needed > BOTTOM_LIMIT) {
          return startNewPage();
        }
        return currentY;
      };

      // =========================================================================
      // PAGE 1 — CLIENT PROJECT BRIEF
      // =========================================================================
      // Quiet dark navy accent rule across very top
      doc.rect(0, 0, pageW, 3.5).fill(COLORS.navy);

      // Brand header (clean editorial, white background)
      doc
        .font('Helvetica-Bold')
        .fontSize(15)
        .fillColor(COLORS.navy)
        .text(studioName, MARGIN_X, 38);

      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor(COLORS.muted)
        .text(studioRole, MARGIN_X, 57);

      if (submittedDate) {
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor(COLORS.muted)
          .text(`Prepared on ${submittedDate}`, MARGIN_X, 41, {
            width: contentW,
            align: 'right',
          });
      }

      // Subtle divider under header
      doc
        .moveTo(MARGIN_X, 78)
        .lineTo(pageW - MARGIN_X, 78)
        .lineWidth(1)
        .strokeColor(COLORS.navy)
        .stroke();

      // Document Title & Natural Introduction
      let y = 92;
      doc
        .font('Helvetica-Bold')
        .fontSize(20)
        .fillColor(COLORS.navy)
        .text('Project Brief', MARGIN_X, y);

      y += 24;
      const introText =
        'This document summarizes the project requirements you submitted so we can review the scope together clearly before editing begins.';
      doc
        .font('Helvetica')
        .fontSize(9.2)
        .fillColor(COLORS.muted)
        .text(introText, MARGIN_X, y, { width: contentW, lineGap: 2 });
      y += doc.heightOfString(introText, { width: contentW, lineGap: 2 }) + 12;

      // Conditional Clarification Notice — ONLY shown if an actual inconsistency exists
      if (consistencyFlags.length > 0) {
        const noticeTitle = 'Some project specifications require confirmation before production begins.';
        doc.font('Helvetica').fontSize(8.8);
        const bulletHeights = consistencyFlags.map((flag) =>
          doc.heightOfString(`- ${sanitizePdfText(flag.message)}`, {
            width: contentW - 28,
            lineGap: 1.5,
          })
        );
        const boxH = 28 + bulletHeights.reduce((a, b) => a + b + 3, 0);

        doc.rect(MARGIN_X, y, contentW, boxH).fill(COLORS.warnBg);

        doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor(COLORS.warnHeading)
          .text(noticeTitle, MARGIN_X + 12, y + 9, { width: contentW - 24 });

        let by = y + 24;
        doc.font('Helvetica').fontSize(8.8).fillColor(COLORS.warnText);
        consistencyFlags.forEach((flag, idx) => {
          doc.text(`- ${sanitizePdfText(flag.message)}`, MARGIN_X + 14, by, {
            width: contentW - 28,
            lineGap: 1.5,
          });
          by += bulletHeights[idx] + 3;
        });

        y += boxH + 12;
      }

      // ----- Section 1: Client Information -----
      const clientRows = [
        { label: 'Full Name', value: cleanValue(inquiry.clientName) },
        {
          label: 'Email Address',
          value: cleanValue(inquiry.email),
          link: cleanValue(inquiry.email) ? `mailto:${cleanValue(inquiry.email)}` : '',
        },
        {
          label: 'WhatsApp Number',
          value: cleanValue(inquiry.phone),
          link: buildWhatsAppLink(inquiry.phone),
        },
      ].filter((row) => row.value);

      if (clientRows.length > 0) {
        y = drawSectionHeading(doc, '1. Client Information', MARGIN_X, y, contentW);
        clientRows.forEach((row) => {
          y = drawEditorialRow(doc, row.label, row.value, MARGIN_X, y, contentW, {
            link: row.link,
          });
        });
        y += 10;
      }

      // ----- Section 2: Project Overview -----
      const platformsText = Array.isArray(inquiry.platforms)
        ? inquiry.platforms.map(cleanValue).filter(Boolean).join(', ')
        : '';

      const overviewRows = [
        { label: 'Requested Editing Service', value: cleanValue(inquiry.projectType) },
        {
          label: 'Target Platform / Format',
          value: platformsText ? `Requested video format: ${platformsText}` : '',
        },
        { label: 'Video Duration', value: cleanValue(inquiry.duration) },
        { label: 'Number of Videos', value: cleanValue(inquiry.videoCount) },
        { label: 'Expected Delivery', value: cleanValue(inquiry.deadline) },
        { label: 'Estimated Budget', value: cleanValue(inquiry.budget) },
      ].filter((row) => row.value);

      if (overviewRows.length > 0) {
        y = ensureSpace(y, 50);
        y = drawSectionHeading(doc, '2. Project Overview', MARGIN_X, y, contentW);
        overviewRows.forEach((row) => {
          y = drawEditorialRow(doc, row.label, row.value, MARGIN_X, y, contentW);
        });
        y += 10;
      }

      // ----- Section 3: Editing Requirements -----
      const rawExtras = Array.isArray(inquiry.extras)
        ? inquiry.extras.map(cleanValue).filter(Boolean)
        : [];
      const requirementLines = rawExtras.map(describeEditingRequirement).filter(Boolean);

      y = ensureSpace(y, 55);
      y = drawSectionHeading(doc, '3. Editing Requirements', MARGIN_X, y, contentW);

      y = drawEditorialRow(doc, 'Preferred Editing Software', editingSoftware, MARGIN_X, y, contentW);

      if (requirementLines.length > 0) {
        doc
          .font('Helvetica')
          .fontSize(8.8)
          .fillColor(COLORS.muted)
          .text('Selected Requirements', MARGIN_X, y, { width: 150 });

        let reqY = y;
        const reqX = MARGIN_X + 160;
        const reqW = contentW - 160;
        doc.font('Helvetica').fontSize(9.2).fillColor(COLORS.text);
        requirementLines.forEach((item) => {
          const h = doc.heightOfString(`- ${item}`, { width: reqW, lineGap: 1.5 });
          reqY = ensureSpace(reqY, h + 3);
          doc.text(`- ${item}`, reqX, reqY, { width: reqW, lineGap: 1.5 });
          reqY += h + 1.5;
        });
        y = reqY + 10;
      } else {
        y += 10;
      }

      // ----- Section 4: Media Assets -----
      const footageAvailability = describeFootageStatus(inquiry.footageStatus);
      const mediaRows = [
        { label: 'Raw Footage Availability', value: footageAvailability },
        isSafeHttpUrl(inquiry.footageUrl)
          ? { label: 'Raw Footage Link', value: cleanValue(inquiry.footageUrl), link: cleanValue(inquiry.footageUrl) }
          : null,
        isSafeHttpUrl(inquiry.referenceUrl)
          ? { label: 'Reference Video Link', value: cleanValue(inquiry.referenceUrl), link: cleanValue(inquiry.referenceUrl) }
          : null,
        isSafeHttpUrl(inquiry.brandLink)
          ? { label: 'Channel / Brand Link', value: cleanValue(inquiry.brandLink), link: cleanValue(inquiry.brandLink) }
          : null,
      ].filter(Boolean);

      if (mediaRows.length > 0) {
        y = ensureSpace(y, 60);
        y = drawSectionHeading(doc, '4. Media Assets', MARGIN_X, y, contentW);
        mediaRows.forEach((row) => {
          y = ensureSpace(y, 24);
          y = drawEditorialRow(doc, row.label, row.value, MARGIN_X, y, contentW, {
            link: row.link || '',
          });
        });
      }

      // =========================================================================
      // PAGE 2 — CREATIVE DIRECTION & PROJECT PLANNING
      // =========================================================================
      if (doc.bufferedPageRange().count === 1) {
        y = startNewPage();
      } else {
        y += 16;
        y = ensureSpace(y, 90);
      }

      // ----- Section 5: Creative Direction (Exact Client Description) -----
      const clientDescription = cleanValue(inquiry.message);
      if (clientDescription) {
        y = drawSectionHeading(doc, '5. Creative Direction', MARGIN_X, y, contentW);
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor(COLORS.muted)
          .text('Requirements as described by the client:', MARGIN_X, y - 2, { width: contentW });
        y += 12;

        const paragraphs = clientDescription.split(/\r?\n/);
        doc.font('Helvetica').fontSize(9.4).fillColor(COLORS.text);
        for (const rawPara of paragraphs) {
          const para = rawPara.trim();
          if (!para) {
            y += 5;
            continue;
          }
          const ph = doc.heightOfString(para, { width: contentW, lineGap: 2.5 });
          y = ensureSpace(y, Math.min(ph + 8, BOTTOM_LIMIT - 80));

          doc
            .font('Helvetica')
            .fontSize(9.4)
            .fillColor(COLORS.text)
            .text(para, MARGIN_X, y, {
              width: contentW,
              lineGap: 2.5,
            });
          y += ph + 6;
        }
        y += 10;
      }

      // ----- Section 6: Additional Notes (Only shown if admin added review notes) -----
      const adminNotes = cleanValue(inquiry.adminReviewNotes);
      if (adminNotes) {
        y = ensureSpace(y, 55);
        y = drawSectionHeading(doc, '6. Additional Notes', MARGIN_X, y, contentW);
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor(COLORS.muted)
          .text('Notes added during brief review:', MARGIN_X, y - 2, { width: contentW });
        y += 12;

        const noteParagraphs = adminNotes.split(/\r?\n/);
        doc.font('Helvetica').fontSize(9.2).fillColor(COLORS.text);
        for (const rawPara of noteParagraphs) {
          const para = rawPara.trim();
          if (!para) {
            y += 5;
            continue;
          }
          const ph = doc.heightOfString(para, { width: contentW, lineGap: 2.2 });
          y = ensureSpace(y, ph + 8);
          doc.text(para, MARGIN_X, y, { width: contentW, lineGap: 2.2 });
          y += ph + 5;
        }
        y += 10;
      }

      // ----- Section numbering stays continuous even if Additional Notes is omitted -----
      const workflowNum = adminNotes ? 7 : 6;
      const commercialNum = workflowNum + 1;
      const nextStepsNum = workflowNum + 2;

      // ----- Project Workflow -----
      y = ensureSpace(y, 110);
      y = drawSectionHeading(doc, `${workflowNum}. Project Workflow`, MARGIN_X, y, contentW);

      const workflowSteps = [
        {
          title: 'Brief Review',
          desc: 'Review the submitted requirements, footage availability, and reference links.',
        },
        {
          title: 'Phone Discussion and Scope Confirmation',
          desc: 'Speak directly over a phone call to confirm project expectations, deliverables, and final pricing.',
        },
        {
          title: 'Editing and First Preview',
          desc: 'Start editing after confirmation and share the initial cut for your review and feedback.',
        },
        {
          title: 'Final Review and Delivery',
          desc: 'Complete agreed revisions and deliver the final export files.',
        },
      ];

      workflowSteps.forEach((step, idx) => {
        y = ensureSpace(y, 27);
        doc
          .font('Helvetica-Bold')
          .fontSize(9.2)
          .fillColor(COLORS.navy)
          .text(`${idx + 1}.`, MARGIN_X, y, { width: 16 });
        doc
          .font('Helvetica-Bold')
          .fontSize(9.2)
          .fillColor(COLORS.text)
          .text(step.title, MARGIN_X + 18, y, { width: contentW - 18 });
        doc
          .font('Helvetica')
          .fontSize(8.7)
          .fillColor(COLORS.muted)
          .text(step.desc, MARGIN_X + 18, y + 11.5, { width: contentW - 18, lineGap: 1.2 });
        y += 26;
      });

      y += 8;

      // ----- Commercial Terms & Working Policy -----
      const policyItems = [
        {
          heading: 'Pre-editing phone discussion:',
          body: 'Submitting this brief does not automatically start editing. A short phone call with the client is required first to discuss the video requirements, creative expectations, and final output.',
        },
        {
          heading: 'Effort and output-based pricing:',
          body: 'Any budget selected in the form is treated as an initial estimate only. Final pricing is determined after review based on the actual editing effort, footage length, complexity (cuts, captions, transitions, color, sound), and expected output quality.',
        },
        {
          heading: 'Delivery and revisions:',
          body: 'Exact delivery timelines and included revision rounds are mutually confirmed after the phone discussion and once usable footage is received.',
        },
        {
          heading: 'No upfront obligation:',
          body: 'No payment is charged when submitting this brief. Production begins only after both sides mutually agree on the scope, pricing, and schedule.',
        },
      ];

      y = ensureSpace(y, 125);
      y = drawSectionHeading(doc, `${commercialNum}. Commercial Terms & Working Policy`, MARGIN_X, y, contentW);
      doc.font('Helvetica').fontSize(9);
      policyItems.forEach((item) => {
        const line = `${item.heading} ${item.body}`;
        const lh = doc.heightOfString(line, { width: contentW - 12, lineGap: 1.6 });
        y = ensureSpace(y, lh + 6);

        doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor(COLORS.navy)
          .text('-', MARGIN_X, y);

        doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor(COLORS.text)
          .text(item.heading + ' ', MARGIN_X + 9, y, {
            width: contentW - 9,
            continued: true,
            lineGap: 1.6,
          })
          .font('Helvetica')
          .fillColor(COLORS.text)
          .text(item.body, { lineGap: 1.6 });

        y += lh + 3.5;
      });
      y += 9;

      // ----- Next Steps -----
      y = ensureSpace(y, 58);
      y = drawSectionHeading(doc, `${nextStepsNum}. Next Steps`, MARGIN_X, y, contentW);
      const nextStepsText =
        'Thank you for sharing your project requirements. I will review your submitted details and contact you on your provided phone or WhatsApp number to schedule a brief discussion before starting work.';
      doc
        .font('Helvetica')
        .fontSize(9.2)
        .fillColor(COLORS.text)
        .text(nextStepsText, MARGIN_X, y, { width: contentW, lineGap: 2 });
      y += doc.heightOfString(nextStepsText, { width: contentW, lineGap: 2 }) + 16;

      // Subtle sign-off
      if (y + 38 < BOTTOM_LIMIT) {
        doc.font('Helvetica').fontSize(9).fillColor(COLORS.muted).text('Warm regards,', MARGIN_X, y);
        doc
          .font('Helvetica-Bold')
          .fontSize(10.5)
          .fillColor(COLORS.navy)
          .text(studioName, MARGIN_X, y + 14);
        doc
          .font('Helvetica')
          .fontSize(8.8)
          .fillColor(COLORS.muted)
          .text(studioRole, MARGIN_X, y + 28);
      }

      // =========================================================================
      // QUIET FOOTER ON EVERY PAGE (WITH PAGE NUMBERING)
      // =========================================================================
      const range = doc.bufferedPageRange();
      const totalPages = range.count;
      const waLink = buildWhatsAppLink(studioWhatsapp);

      for (let i = 0; i < totalPages; i++) {
        doc.switchToPage(range.start + i);
        const fY = pageH - 46;

        doc
          .moveTo(MARGIN_X, fY)
          .lineTo(pageW - MARGIN_X, fY)
          .lineWidth(0.5)
          .strokeColor(COLORS.rule)
          .stroke();

        // Single clean contact line with clickable email & WhatsApp
        let cx = MARGIN_X;
        doc
          .font('Helvetica-Bold')
          .fontSize(7.8)
          .fillColor(COLORS.navy)
          .text(studioName, cx, fY + 10);
        cx += doc.widthOfString(studioName);

        doc.font('Helvetica').fontSize(7.8).fillColor(COLORS.subtle).text(`  ·  ${studioRole}`, cx, fY + 10);
        cx += doc.widthOfString(`  ·  ${studioRole}`);

        if (studioEmail) {
          doc.font('Helvetica').fontSize(7.8).fillColor(COLORS.subtle).text('  ·  ', cx, fY + 10);
          cx += doc.widthOfString('  ·  ');
          doc
            .font('Helvetica')
            .fontSize(7.8)
            .fillColor(COLORS.link)
            .text(studioEmail, cx, fY + 10, { link: `mailto:${studioEmail}` });
          cx += doc.widthOfString(studioEmail);
        }

        if (studioWhatsapp) {
          doc.font('Helvetica').fontSize(7.8).fillColor(COLORS.subtle).text('  ·  ', cx, fY + 10);
          cx += doc.widthOfString('  ·  ');
          doc
            .font('Helvetica')
            .fontSize(7.8)
            .fillColor(COLORS.link)
            .text(studioWhatsapp, cx, fY + 10, { link: waLink || undefined });
        }

        doc
          .font('Helvetica')
          .fontSize(7.8)
          .fillColor(COLORS.muted)
          .text(`Page ${i + 1} of ${totalPages}`, MARGIN_X, fY + 10, {
            width: contentW,
            align: 'right',
          });
      }

      // Silence unused reference warning if caller expects stable filename helper
      void safeRef;

      doc.end();
    } catch (err) {
      reject(err);
    }
  });

module.exports = {
  sanitizePdfText,
  getBriefReferenceId,
  getPdfFilename,
  generateProjectBriefPdf,
};
