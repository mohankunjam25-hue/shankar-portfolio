const crypto = require('node:crypto');
const mongoose = require('mongoose');
const Inquiry = require('../models/Inquiry');
const Profile = require('../models/Profile');
const EmailOtp = require('../models/EmailOtp');
const AppError = require('../utils/AppError');
const { INQUIRY_STATUSES } = require('../utils/constants');
const {
  sendInquiryNotificationEmail,
  sendClientBriefConfirmationEmail,
  sendVerificationOtpEmail,
} = require('../services/emailService');
const {
  generateProjectBriefPdf,
  getBriefReferenceId,
  getPdfFilename,
} = require('../services/pdfService');
const { checkBriefConsistency } = require('../services/briefConsistencyService');
const { verifyEmailAddress } = require('../services/emailVerifyService');
const { sendSuccess } = require('../utils/response');

const loadStudioMeta = async () => {
  const profile = await Profile.findOne({ singletonKey: 'primary-profile' })
    .select('name profession editingSoftware socialLinks.email socialLinks.whatsapp')
    .lean();

  return {
    name: profile?.name || 'Shankar Kashyap',
    profession: profile?.profession || 'Video Editor & Freelancer',
    editingSoftware: profile?.editingSoftware || 'CapCut',
    email: profile?.socialLinks?.email || '',
    whatsapp: profile?.socialLinks?.whatsapp || '',
  };
};

const MAX_QUICK_CONNECT_PER_DAY = 5;

const countRecentQuickConnects = async (email) => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return Inquiry.countDocuments({
    inquiryKind: 'general',
    email,
    createdAt: { $gte: since },
  });
};

const checkQuickConnectEmail = async (req, res, next) => {
  try {
    const rawEmail = String(req.body?.email || '').trim().toLowerCase();
    const check = await verifyEmailAddress(rawEmail);

    if (!check.valid) {
      return sendSuccess(
        res,
        {
          valid: false,
          limitReached: false,
          remainingToday: 0,
          code: check.code,
          suggestion: check.suggestion || '',
          isGoogleHosted: false,
          message: check.message,
        },
        check.message
      );
    }

    const usedToday = await countRecentQuickConnects(check.email);
    const remainingToday = Math.max(0, MAX_QUICK_CONNECT_PER_DAY - usedToday);

    if (usedToday >= MAX_QUICK_CONNECT_PER_DAY) {
      const msg =
        'You have reached the daily limit of 5 Quick Connect requests for this email. Please try again tomorrow or message directly on WhatsApp.';
      return sendSuccess(
        res,
        {
          valid: false,
          limitReached: true,
          remainingToday: 0,
          code: 'DAILY_LIMIT_REACHED',
          suggestion: '',
          isGoogleHosted: Boolean(check.isGoogleHosted),
          message: msg,
        },
        msg
      );
    }

    return sendSuccess(
      res,
      {
        valid: true,
        limitReached: false,
        remainingToday,
        code: 'OK',
        suggestion: '',
        isGoogleHosted: Boolean(check.isGoogleHosted),
        dnsChecked: Boolean(check.dnsChecked),
        message: check.isGoogleHosted
          ? 'Valid Google mail domain detected.'
          : 'Valid mail domain detected.',
      },
      'Email domain verified.'
    );
  } catch (err) {
    next(err);
  }
};

const hashOtpValue = (email, value) => {
  const secret = process.env.JWT_SECRET || 'fallback-dev-otp-salt';
  return crypto
    .createHmac('sha256', secret)
    .update(`${String(email).trim().toLowerCase()}:${String(value).trim()}`)
    .digest('hex');
};

const safeHashEqual = (a, b) => {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
};

const sendQuickConnectOtp = async (req, res, next) => {
  try {
    const rawEmail = String(req.body?.email || '').trim().toLowerCase();
    const emailCheck = await verifyEmailAddress(rawEmail);
    if (!emailCheck.valid) {
      return next(new AppError(emailCheck.message, 400));
    }

    const usedToday = await countRecentQuickConnects(emailCheck.email);
    if (usedToday >= MAX_QUICK_CONNECT_PER_DAY) {
      return next(
        new AppError(
          'You have reached the daily limit of 5 Quick Connect requests for this email. Please try again tomorrow or message directly on WhatsApp.',
          429
        )
      );
    }

    const otpCode = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashOtpValue(emailCheck.email, otpCode);
    const linkToken = crypto.randomBytes(24).toString('hex');
    const linkTokenHash = hashOtpValue(emailCheck.email, linkToken);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await EmailOtp.findOneAndUpdate(
      { email: emailCheck.email },
      {
        $set: {
          email: emailCheck.email,
          otpHash,
          linkTokenHash,
          attempts: 0,
          verified: false,
          verificationTokenHash: '',
          expiresAt,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    const clientBaseUrl = (process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')[0]
      .trim()
      .replace(/\/$/, '');
    const verifyUrl = `${clientBaseUrl}/verify-email?email=${encodeURIComponent(
      emailCheck.email
    )}&token=${encodeURIComponent(linkToken)}`;

    const studioMeta = await loadStudioMeta();
    const mailResult = await sendVerificationOtpEmail(
      emailCheck.email,
      otpCode,
      studioMeta.name,
      verifyUrl
    );

    if (!mailResult?.sent && process.env.NODE_ENV !== 'test') {
      return next(
        new AppError(
          'Could not send verification code to this email address. Please verify the address or configure SMTP.',
          503
        )
      );
    }

    return sendSuccess(
      res,
      {
        email: emailCheck.email,
        sent: Boolean(mailResult?.sent),
        expiresInSeconds: 600,
      },
      'A 6-digit verification code has been sent to your email. Check your inbox (or spam folder).'
    );
  } catch (err) {
    next(err);
  }
};

const verifyQuickConnectOtp = async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const code = String(req.body?.code || '').trim();

    if (!email || !/^\d{6}$/.test(code)) {
      return next(new AppError('Please enter your email and the 6-digit verification code.', 400));
    }

    const record = await EmailOtp.findOne({ email });
    if (!record || record.expiresAt.getTime() < Date.now()) {
      return next(
        new AppError('Verification code has expired or was not requested. Please request a new code.', 400)
      );
    }

    if (record.attempts >= 5) {
      return next(
        new AppError('Too many incorrect attempts. Please request a new verification code.', 429)
      );
    }

    const expectedHash = hashOtpValue(email, code);
    if (!safeHashEqual(record.otpHash, expectedHash)) {
      record.attempts += 1;
      await record.save();
      const left = Math.max(0, 5 - record.attempts);
      return next(
        new AppError(
          left > 0
            ? `Incorrect verification code. ${left} attempt(s) remaining.`
            : 'Too many incorrect attempts. Please request a new verification code.',
          400
        )
      );
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    record.verified = true;
    record.verificationTokenHash = hashOtpValue(email, rawToken);
    record.expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min to finish submitting
    await record.save();

    return sendSuccess(
      res,
      {
        verified: true,
        email,
        verificationToken: rawToken,
      },
      'Email ownership verified! You can now send your message.'
    );
  } catch (err) {
    next(err);
  }
};

const verifyQuickConnectLink = async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const token = String(req.body?.token || '').trim();

    if (!email || !token) {
      return next(new AppError('Verification link is invalid or incomplete.', 400));
    }

    const record = await EmailOtp.findOne({ email });
    if (!record || record.expiresAt.getTime() < Date.now() || !record.linkTokenHash) {
      return next(
        new AppError('This verification link has expired. Please request a new one.', 400)
      );
    }

    const expectedLinkHash = hashOtpValue(email, token);
    if (!safeHashEqual(record.linkTokenHash, expectedLinkHash)) {
      return next(new AppError('Invalid verification link. Please request a new one.', 400));
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    record.verified = true;
    record.linkTokenHash = ''; // Single-use link token
    record.verificationTokenHash = hashOtpValue(email, rawToken);
    record.expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await record.save();

    return sendSuccess(
      res,
      {
        verified: true,
        email,
        verificationToken: rawToken,
      },
      'Email verified successfully! You can return to the Quick Connect form.'
    );
  } catch (err) {
    next(err);
  }
};

const createInquiry = async (req, res, next) => {
  try {
    const {
      inquiryKind,
      clientName,
      email,
      phone,
      brandLink,
      projectType,
      platforms,
      duration,
      videoCount,
      footageStatus,
      footageUrl,
      extras,
      referenceUrl,
      deadline,
      budget,
      message,
      emailVerificationToken,
    } = req.validatedBody;

    const isBrief = (inquiryKind || 'project_brief') === 'project_brief';

    // Strict backend security: Video Editing Brief submissions require verified Google Sign-In
    if (isBrief && !req.clientUser) {
      return next(
        new AppError(
          'Please sign in with Google to submit a video editing project brief.',
          401
        )
      );
    }

    const verifiedEmail = req.clientUser ? req.clientUser.email : email;
    const verifiedName =
      req.clientUser ? (clientName || req.clientUser.name) : clientName;

    // Quick Connect (public): require real email ownership via Google Sign-In OR 6-digit Email OTP
    let consumedOtpId = null;
    if (!isBrief) {
      const emailCheck = await verifyEmailAddress(verifiedEmail);
      if (!emailCheck.valid) {
        return next(new AppError(emailCheck.message, 400));
      }

      if (!req.clientUser) {
        const token = String(emailVerificationToken || '').trim();
        if (!token) {
          return next(
            new AppError(
              'Please verify your email address with the 6-digit code sent to your inbox (or sign in with Google) before sending.',
              400
            )
          );
        }

        const otpRecord = await EmailOtp.findOne({
          email: emailCheck.email,
          verified: true,
        });
        const expectedTokenHash = hashOtpValue(emailCheck.email, token);
        if (
          !otpRecord ||
          otpRecord.expiresAt.getTime() < Date.now() ||
          !safeHashEqual(otpRecord.verificationTokenHash, expectedTokenHash)
        ) {
          return next(
            new AppError(
              'Email verification expired or invalid. Please verify your email address again.',
              400
            )
          );
        }
        consumedOtpId = otpRecord._id;
      }

      const usedToday = await countRecentQuickConnects(emailCheck.email);
      if (usedToday >= MAX_QUICK_CONNECT_PER_DAY) {
        return next(
          new AppError(
            'You have reached the daily limit of 5 Quick Connect requests for this email. Please try again tomorrow or message directly on WhatsApp.',
            429
          )
        );
      }
    }

    const consistencyFlags = isBrief
      ? checkBriefConsistency({
          projectType,
          platforms,
          duration,
          videoCount,
          footageStatus,
          footageUrl,
          deadline,
        }).map((f) => f.message)
      : [];

    const inquiry = await Inquiry.create({
      inquiryKind: isBrief ? 'project_brief' : 'general',
      userId: isBrief && req.clientUser ? req.clientUser._id : null,
      clientName: verifiedName,
      email: verifiedEmail,
      phone: phone || '',
      brandLink: brandLink || '',
      projectType,
      platforms: Array.isArray(platforms) ? platforms : [],
      duration: duration || '',
      videoCount: videoCount || '',
      footageStatus: footageStatus || '',
      footageUrl: footageUrl || '',
      extras: Array.isArray(extras) ? extras : [],
      referenceUrl: referenceUrl || '',
      deadline: deadline || '',
      budget: budget || '',
      message,
      status: 'new',
      briefReviewStatus: isBrief && consistencyFlags.length > 0 ? 'clarification_required' : 'received',
      consistencyFlags,
    });

    if (consumedOtpId) {
      await EmailOtp.findByIdAndDelete(consumedOtpId).catch(() => {});
    }

    // Notify admin & send PDF confirmation copy to client for project briefs
    const studioMeta = await loadStudioMeta();

    const referenceId = getBriefReferenceId(inquiry);
    const pdfFilename = getPdfFilename(inquiry);

    let pdfBuffer = null;
    if (isBrief) {
      try {
        pdfBuffer = await generateProjectBriefPdf(inquiry, studioMeta);
      } catch (pdfErr) {
        if (process.env.NODE_ENV !== 'test') {
          console.error('[PDF Generation Error]', pdfErr.message);
        }
      }
    }

    const emailTasks = [
      sendInquiryNotificationEmail(inquiry, {
        profileEmail: studioMeta.email,
        pdfBuffer,
        pdfFilename,
      }),
    ];

    if (isBrief) {
      emailTasks.push(
        sendClientBriefConfirmationEmail(inquiry, pdfBuffer, {
          referenceId,
          pdfFilename,
          studioName: studioMeta.name,
          studioEmail: studioMeta.email,
          studioWhatsapp: studioMeta.whatsapp,
        })
      );
    }

    const [adminEmailResult, clientEmailResult] = await Promise.all(emailTasks);

    return sendSuccess(
      res,
      {
        _id: inquiry._id,
        referenceId,
        inquiryKind: inquiry.inquiryKind,
        briefReviewStatus: inquiry.briefReviewStatus,
        consistencyFlags: inquiry.consistencyFlags,
        createdAt: inquiry.createdAt,
        emailNotified: Boolean(adminEmailResult?.sent),
        clientConfirmationSent: Boolean(clientEmailResult?.sent),
      },
      isBrief
        ? 'Project brief received! A PDF summary has been prepared and emailed to you.'
        : 'Message sent! Thanks for reaching out — Shankar will reply soon.',
      201
    );
  } catch (err) {
    next(err);
  }
};

const getInquiries = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      if (INQUIRY_STATUSES.includes(req.query.status)) {
        filter.status = req.query.status;
      } else {
        return next(new AppError('Invalid inquiry status filter.', 400));
      }
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const [inquiries, total] = await Promise.all([
      Inquiry.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Inquiry.countDocuments(filter),
    ]);

    return sendSuccess(res, inquiries, 'Inquiries retrieved successfully.', 200, {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    next(err);
  }
};

const updateInquiryStatus = async (req, res, next) => {
  try {
    const inquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { $set: { status: req.validatedBody.status } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!inquiry) {
      return next(new AppError('Inquiry not found.', 404));
    }
    return sendSuccess(res, inquiry, 'Inquiry status updated.');
  } catch (err) {
    next(err);
  }
};

const deleteInquiry = async (req, res, next) => {
  try {
    const inquiry = await Inquiry.findByIdAndDelete(req.params.id);
    if (!inquiry) {
      return next(new AppError('Inquiry not found.', 404));
    }
    return sendSuccess(res, { id: inquiry._id }, 'Inquiry deleted successfully.');
  } catch (err) {
    next(err);
  }
};

const getMyInquiries = async (req, res, next) => {
  try {
    const inquiries = await Inquiry.find({
      userId: req.clientUser._id,
      inquiryKind: 'project_brief',
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .select(
        'clientName email phone brandLink projectType platforms duration videoCount footageStatus footageUrl extras referenceUrl deadline budget message status briefReviewStatus consistencyFlags adminReviewNotes briefSharedAt briefUpdatedAt userId createdAt'
      );

    const data = inquiries.map((inq) => ({
      ...inq.toJSON(),
      referenceId: getBriefReferenceId(inq),
      pdfFilename: getPdfFilename(inq),
    }));

    return sendSuccess(res, data, 'Your submitted briefs retrieved.');
  } catch (err) {
    next(err);
  }
};

const streamInquiryPdf = async (inquiry, req, res) => {
  const studioMeta = await loadStudioMeta();
  const pdfBuffer = await generateProjectBriefPdf(inquiry, studioMeta);

  const filename = getPdfFilename(inquiry);
  const disposition = req.query.download === '1' ? 'attachment' : 'inline';

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Length', pdfBuffer.length);
  return res.status(200).send(pdfBuffer);
};

const updateInquiryReview = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid inquiry ID.', 400));
    }

    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) {
      return next(new AppError('Inquiry not found.', 404));
    }

    const allowedFields = [
      'briefReviewStatus',
      'adminReviewNotes',
      'projectType',
      'platforms',
      'duration',
      'videoCount',
      'footageStatus',
      'footageUrl',
      'referenceUrl',
      'extras',
      'deadline',
      'budget',
    ];

    for (const key of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.validatedBody, key)) {
        inquiry[key] = req.validatedBody[key];
      }
    }

    if (inquiry.inquiryKind === 'project_brief') {
      inquiry.consistencyFlags = checkBriefConsistency(inquiry).map((f) => f.message);
    }
    inquiry.briefUpdatedAt = new Date();
    await inquiry.save();

    return sendSuccess(res, inquiry, 'Project brief review updated.');
  } catch (err) {
    next(err);
  }
};

const shareReviewedBrief = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid inquiry ID.', 400));
    }

    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry || inquiry.inquiryKind !== 'project_brief') {
      return next(new AppError('Project brief not found.', 404));
    }

    const studioMeta = await loadStudioMeta();
    const referenceId = getBriefReferenceId(inquiry);
    const pdfFilename = getPdfFilename(inquiry);
    const pdfBuffer = await generateProjectBriefPdf(inquiry, studioMeta);

    const emailResult = await sendClientBriefConfirmationEmail(inquiry, pdfBuffer, {
      referenceId,
      pdfFilename,
      studioName: studioMeta.name,
      studioEmail: studioMeta.email,
      studioWhatsapp: studioMeta.whatsapp,
    });

    if (emailResult?.sent) {
      inquiry.briefReviewStatus = 'shared';
      inquiry.briefSharedAt = new Date();
      inquiry.briefUpdatedAt = new Date();
      await inquiry.save();
    }

    return sendSuccess(
      res,
      {
        inquiry,
        emailSent: Boolean(emailResult?.sent),
        reason: emailResult?.reason || emailResult?.error || '',
      },
      emailResult?.sent
        ? 'Updated project brief PDF emailed to the client.'
        : 'Brief PDF generated, but email could not be sent (check email provider configuration).'
    );
  } catch (err) {
    next(err);
  }
};

const getMyInquiryPdf = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid project brief ID.', 400));
    }

    const inquiry = await Inquiry.findOne({
      _id: req.params.id,
      userId: req.clientUser._id,
      inquiryKind: 'project_brief',
    });

    if (!inquiry) {
      return next(new AppError('Project brief not found.', 404));
    }

    return await streamInquiryPdf(inquiry, req, res);
  } catch (err) {
    next(err);
  }
};

const getAdminInquiryPdf = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid inquiry ID.', 400));
    }

    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry || inquiry.inquiryKind !== 'project_brief') {
      return next(new AppError('Project brief not found.', 404));
    }

    return await streamInquiryPdf(inquiry, req, res);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  checkQuickConnectEmail,
  sendQuickConnectOtp,
  verifyQuickConnectOtp,
  verifyQuickConnectLink,
  createInquiry,
  getMyInquiries,
  getMyInquiryPdf,
  getAdminInquiryPdf,
  getInquiries,
  updateInquiryStatus,
  updateInquiryReview,
  shareReviewedBrief,
  deleteInquiry,
};
