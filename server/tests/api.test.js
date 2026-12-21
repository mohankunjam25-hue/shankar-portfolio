process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-chars-long';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/shankar-portfolio-test';
process.env.COOKIE_SECURE = 'false';
process.env.COOKIE_SAME_SITE = 'lax';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../app');
const connectDB = require('../config/db');
const Admin = require('../models/Admin');
const User = require('../models/User');
const EmailOtp = require('../models/EmailOtp');
const crypto = require('node:crypto');
const {
  CLIENT_COOKIE_NAME,
  signClientToken,
} = require('../middleware/clientAuth');
const {
  ensureDefaultProfile,
  seedDefaultServicesIfEmpty,
} = require('../services/defaultDataService');
const {
  buildInquiryEmailContent,
  buildClientBriefEmailContent,
  resolveNotificationRecipient,
} = require('../services/emailService');
const {
  generateProjectBriefPdf,
  getBriefReferenceId,
  getPdfFilename,
  sanitizePdfText,
} = require('../services/pdfService');
const { checkBriefConsistency } = require('../services/briefConsistencyService');

const TEST_ADMIN_EMAIL = 'testadmin@shankarportfolio.local';
const TEST_ADMIN_PASSWORD = 'StrongTestPassword123!';

describe('Shankar Portfolio API Integration Tests', () => {
  let agent;
  let createdProjectId;
  let draftProjectId;
  let createdServiceId;
  let createdInquiryId;

  before(async () => {
    await connectDB(process.env.MONGO_URI);
    await mongoose.connection.dropDatabase();
    await ensureDefaultProfile();
    await seedDefaultServicesIfEmpty();

    const passwordHash = await Admin.hashPassword(TEST_ADMIN_PASSWORD);
    await Admin.create({
      name: 'Shankar Test Admin',
      email: TEST_ADMIN_EMAIL,
      passwordHash,
      role: 'admin',
    });

    agent = request.agent(app);
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  it('GET /api/health returns ok status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
  });

  it('GET /api/profile returns default editable profile', async () => {
    const res = await request(app).get('/api/profile');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.name, 'Shankar Kashyap');
    assert.equal(res.body.data.editingSoftware, 'CapCut');
    assert.equal(res.body.data.tagline, 'Turning Ideas Into Visual Stories.');
  });

  it('GET /api/services returns 6 seeded default services', async () => {
    const res = await request(app).get('/api/services');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 6);
  });

  it('blocks unauthenticated requests to all protected admin endpoints', async () => {
    const checks = [
      request(app).get('/api/auth/me'),
      request(app).get('/api/admin/overview'),
      request(app).put('/api/profile').send({ name: 'Hack' }),
      request(app).post('/api/projects').send({ title: 'Hack' }),
      request(app).post('/api/services').send({ title: 'Hack' }),
      request(app).get('/api/inquiries'),
      request(app).post('/api/upload/signature').send({ uploadType: 'video' }),
    ];
    const results = await Promise.all(checks);
    for (const res of results) {
      assert.equal(res.status, 401, `Expected 401 but got ${res.status}`);
    }
  });

  it('rejects invalid login credentials and succeeds with valid credentials using HttpOnly cookie', async () => {
    const badRes = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: 'WrongPassword!' });
    assert.equal(badRes.status, 401);

    const goodRes = await agent
      .post('/api/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD });
    assert.equal(goodRes.status, 200);
    assert.equal(goodRes.body.data.admin.email, TEST_ADMIN_EMAIL);
    assert.equal(goodRes.body.data.admin.passwordHash, undefined);

    const setCookieHeader = goodRes.headers['set-cookie']?.join(';') || '';
    assert.match(setCookieHeader, /sk_admin_token=/);
    assert.match(setCookieHeader, /HttpOnly/i);

    const meRes = await agent.get('/api/auth/me');
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.admin.role, 'admin');
  });

  it('updates profile and rejects unsafe javascript: URLs', async () => {
    const badUrlRes = await agent.put('/api/profile').send({
      name: 'Shankar Kashyap',
      profession: 'Professional Video Editor & Freelancer',
      tagline: 'Turning Ideas Into Visual Stories.',
      bio: 'Updated bio text that is definitely long enough to pass validation.',
      profileImage: 'javascript:alert(1)',
    });
    assert.equal(badUrlRes.status, 400);

    const okRes = await agent.put('/api/profile').send({
      name: 'Shankar Kashyap',
      profession: 'Professional Video Editor & Freelancer',
      tagline: 'Turning Ideas Into Visual Stories.',
      rotatingTaglines: [
        'Crafting Edits That Hold Attention.',
        'Turning Ideas Into Visual Stories.', // duplicate of primary should be removed
        'Bringing Raw Footage To Life.',
      ],
      bio: 'Updated bio text that is definitely long enough to pass validation.',
      heroBgVideoUrl: 'https://res.cloudinary.com/demo/video/upload/sample.mp4',
      editingSoftware: 'CapCut',
      socialLinks: {
        instagram: 'https://instagram.com/example_placeholder',
        whatsapp: '+91 98765 43210',
        email: 'contact@example.com',
      },
    });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.data.socialLinks.whatsapp, '+91 98765 43210');
    assert.deepEqual(okRes.body.data.rotatingTaglines, [
      'Crafting Edits That Hold Attention.',
      'Bringing Raw Footage To Life.',
    ]);
  });

  it('manages project lifecycle and hides drafts from public visitors', async () => {
    // Create draft
    const draftRes = await agent.post('/api/projects').send({
      title: 'Draft Cinematic Edit',
      description: 'Draft project that should not be visible to public visitors.',
      category: 'Cinematic Videos',
      videoUrl: 'https://res.cloudinary.com/demo/video/upload/draft.mp4',
      thumbnailUrl: 'https://res.cloudinary.com/demo/image/upload/draft.jpg',
      featured: false,
      published: false,
    });
    assert.equal(draftRes.status, 201);
    draftProjectId = draftRes.body.data._id;

    // Create published featured project
    const pubRes = await agent.post('/api/projects').send({
      title: 'Sample Product Reel',
      description: 'Published reel edit for integration testing of filters and modal.',
      category: 'Instagram Reels',
      videoUrl: 'https://res.cloudinary.com/demo/video/upload/sample.mp4',
      thumbnailUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
      featured: true,
      published: true,
    });
    assert.equal(pubRes.status, 201);
    createdProjectId = pubRes.body.data._id;

    // Public list only shows published project
    const publicList = await request(app).get('/api/projects?includeAll=true');
    assert.equal(publicList.status, 200);
    assert.equal(publicList.body.data.length, 1);
    assert.equal(publicList.body.data[0]._id, createdProjectId);

    // Public detail hides draft with 404
    const draftPublicRes = await request(app).get(`/api/projects/${draftProjectId}`);
    assert.equal(draftPublicRes.status, 404);

    // Admin list with includeAll=true sees both
    const adminList = await agent.get('/api/projects?includeAll=true');
    assert.equal(adminList.status, 200);
    assert.equal(adminList.body.data.length, 2);

    // Filter by category and featured
    const catRes = await request(app).get('/api/projects?category=Instagram+Reels&featured=true');
    assert.equal(catRes.status, 200);
    assert.equal(catRes.body.data.length, 1);

    const invalidCatRes = await request(app).get('/api/projects?category=Unknown');
    assert.equal(invalidCatRes.status, 400);

    // Update project (partial update must preserve published/featured flags)
    const updateRes = await agent
      .put(`/api/projects/${createdProjectId}`)
      .send({ title: 'Updated Product Reel' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.title, 'Updated Product Reel');
    assert.equal(updateRes.body.data.published, true);
    assert.equal(updateRes.body.data.featured, true);
  });

  it('manages services CRUD and prevents duplicate titles', async () => {
    const createRes = await agent.post('/api/services').send({
      title: 'Event Highlight Editing',
      description: 'Dynamic highlight reels crafted from event footage and key moments.',
      icon: 'Clapperboard',
      videoUrl: 'https://res.cloudinary.com/demo/video/upload/sample.mp4',
      active: true,
      sortOrder: 7,
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.videoUrl, 'https://res.cloudinary.com/demo/video/upload/sample.mp4');
    createdServiceId = createRes.body.data._id;

    const dupRes = await agent.post('/api/services').send({
      title: 'Event Highlight Editing',
      description: 'Duplicate service description for conflict check.',
    });
    assert.equal(dupRes.status, 409);

    // Deactivate service -> hidden from public
    await agent.put(`/api/services/${createdServiceId}`).send({ active: false });
    const pubServices = await request(app).get('/api/services');
    assert.equal(pubServices.body.data.length, 6);

    const adminServices = await agent.get('/api/services?includeAll=true');
    assert.equal(adminServices.body.data.length, 7);

    // Delete service
    const delRes = await agent.delete(`/api/services/${createdServiceId}`);
    assert.equal(delRes.status, 200);
  });

  it('validates inquiries, enforces Google client auth on project briefs, and supports admin management', async () => {
    // Google Auth config endpoint is public and returns expected shape
    const cfgRes = await request(app).get('/api/client-auth/config');
    assert.equal(cfgRes.status, 200);
    assert.equal(typeof cfgRes.body.data.configured, 'boolean');
    assert.equal(typeof cfgRes.body.data.googleClientId, 'string');

    // Unauthenticated client cannot access /me or /inquiries/mine
    const unauthClientMe = await request(app).get('/api/client-auth/me');
    assert.equal(unauthClientMe.status, 401);
    const unauthMine = await request(app).get('/api/inquiries/mine');
    assert.equal(unauthMine.status, 401);

    // Unauthenticated Video Editing Brief submission MUST be blocked with 401
    const unauthBrief = await request(app).post('/api/inquiries').send({
      inquiryKind: 'project_brief',
      clientName: 'Unauth User',
      email: 'unauth@example.com',
      projectType: 'Instagram Reels Editing',
      message: 'Trying to submit a project brief without signing in.',
    });
    assert.equal(unauthBrief.status, 401);

    // Create verified Google client user and separate client cookie
    const clientUser = await User.create({
      googleId: 'google-test-sub-123456',
      name: 'Verified Client',
      email: 'verified.client@example.com',
      avatar: 'https://lh3.googleusercontent.com/example-avatar',
      role: 'client',
    });
    const clientToken = signClientToken(clientUser);
    const clientCookieHeader = `${CLIENT_COOKIE_NAME}=${clientToken}`;

    // Client session works on /api/client-auth/me
    const clientMe = await request(app)
      .get('/api/client-auth/me')
      .set('Cookie', clientCookieHeader);
    assert.equal(clientMe.status, 200);
    assert.equal(clientMe.body.data.user.email, 'verified.client@example.com');
    assert.equal(clientMe.body.data.user.role, 'client');

    // Client MUST NOT be allowed to access Admin endpoints
    const clientAdminAttempt = await request(app)
      .get('/api/admin/overview')
      .set('Cookie', clientCookieHeader);
    assert.equal(clientAdminAttempt.status, 401);

    // Honeypot spam blocked (Quick Connect)
    const spamRes = await request(app).post('/api/inquiries').send({
      inquiryKind: 'general',
      clientName: 'Spam Bot',
      email: 'bot@spam.example',
      projectType: 'Instagram Reels Editing',
      message: 'Buy cheap stuff right now on our website!',
      website: 'https://spam.example',
    });
    assert.equal(spamRes.status, 400);

    // Invalid email blocked (Quick Connect)
    const badEmailRes = await request(app).post('/api/inquiries').send({
      inquiryKind: 'general',
      clientName: 'Alex',
      email: 'not-an-email',
      projectType: 'Instagram Reels Editing',
      message: 'Need a clean edit for a short brand reel.',
    });
    assert.equal(badEmailRes.status, 400);

    // Authenticated client submitting incomplete project_brief MUST be rejected with 400
    const incompleteBriefRes = await request(app)
      .post('/api/inquiries')
      .set('Cookie', clientCookieHeader)
      .send({
        inquiryKind: 'project_brief',
        clientName: 'Incomplete Sender',
        email: 'verified.client@example.com',
        projectType: 'Instagram Reels Editing',
        footageStatus: 'Ready to share',
        message: 'Trying to submit without duration, format, footage link, deadline, budget, or phone.',
      });
    assert.equal(incompleteBriefRes.status, 400);
    assert.ok(Array.isArray(incompleteBriefRes.body.errors));
    const missingPaths = incompleteBriefRes.body.errors.map((e) => e.field || e.path);
    for (const reqField of ['platforms', 'duration', 'videoCount', 'footageUrl', 'deadline', 'budget', 'phone']) {
      assert.ok(
        missingPaths.some((p) => String(p).includes(reqField)),
        `Expected validation error for ${reqField}, got: ${JSON.stringify(incompleteBriefRes.body.errors)}`
      );
    }

    // Valid full Video Editing Brief saved under verified Google client (spoofed email ignored)
    const okRes = await request(app)
      .post('/api/inquiries')
      .set('Cookie', clientCookieHeader)
      .send({
        inquiryKind: 'project_brief',
        clientName: 'Test Inquiry Sender',
        email: 'spoofed@example.com',
        phone: '+91 98765 43210',
        brandLink: 'https://instagram.com/examplebrand',
        projectType: 'Instagram Reels Editing',
        platforms: ['9:16 Reels / Shorts'],
        duration: 'Under 60 sec',
        videoCount: '2–5 videos',
        footageStatus: 'Ready to share',
        footageUrl: 'https://drive.google.com/example',
        extras: ['Dynamic Captions', 'Color Grading'],
        referenceUrl: 'https://youtube.com/watch?v=example',
        deadline: '3–5 Days',
        budget: '₹1,000 – ₹3,000',
        message: 'Looking for a short-form edit for my upcoming product launch.',
      });
    assert.equal(okRes.status, 201);
    assert.equal(okRes.body.data.inquiryKind, 'project_brief');
    assert.match(okRes.body.data.referenceId, /^SK-[A-Z0-9]{6}$/);
    assert.equal(okRes.body.data.emailNotified, false);
    assert.equal(okRes.body.data.clientConfirmationSent, false);
    createdInquiryId = okRes.body.data._id;

    // Client can submit with Filming soon and no footageUrl yet (201)
    const filmingSoonRes = await request(app)
      .post('/api/inquiries')
      .set('Cookie', clientCookieHeader)
      .send({
        inquiryKind: 'project_brief',
        clientName: 'Filming Soon Client',
        email: 'verified.client@example.com',
        phone: '+91 98765 43210',
        projectType: 'YouTube Shorts Editing',
        platforms: ['9:16 Reels / Shorts'],
        duration: 'Under 60 sec',
        videoCount: '1 video',
        footageStatus: 'Filming soon',
        deadline: '1–2 Weeks',
        budget: '₹1,000 – ₹3,000',
        message: 'Will shoot footage next week and send the Google Drive link right after.',
      });
    assert.equal(filmingSoonRes.status, 201);
    await agent.delete(`/api/inquiries/${filmingSoonRes.body.data._id}`);

    // Client can view their own submitted brief in /api/inquiries/mine with full fields
    const mineRes = await request(app)
      .get('/api/inquiries/mine')
      .set('Cookie', clientCookieHeader);
    assert.equal(mineRes.status, 200);
    assert.equal(mineRes.body.data.length, 1);
    assert.equal(mineRes.body.data[0].referenceId, okRes.body.data.referenceId);
    assert.equal(mineRes.body.data[0].footageUrl, 'https://drive.google.com/example');
    assert.ok(Array.isArray(mineRes.body.data[0].extras));

    // Client can preview (inline) and download (attachment) their own PDF brief
    const pdfInlineRes = await request(app)
      .get(`/api/inquiries/mine/${createdInquiryId}/pdf`)
      .set('Cookie', clientCookieHeader)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    assert.equal(pdfInlineRes.status, 200);
    assert.match(pdfInlineRes.headers['content-type'], /application\/pdf/);
    assert.match(pdfInlineRes.headers['content-disposition'], /^inline;/);
    assert.equal(pdfInlineRes.body.subarray(0, 5).toString('utf8'), '%PDF-');

    const pdfDownloadRes = await request(app)
      .get(`/api/inquiries/mine/${createdInquiryId}/pdf?download=1`)
      .set('Cookie', clientCookieHeader)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    assert.equal(pdfDownloadRes.status, 200);
    assert.match(pdfDownloadRes.headers['content-disposition'], /^attachment;/);

    // Another Google user MUST NOT be able to access someone else's brief PDF (404)
    const otherUser = await User.create({
      googleId: 'google-other-sub-999999',
      name: 'Other Client',
      email: 'other.client@example.com',
      role: 'client',
    });
    const otherCookie = `${CLIENT_COOKIE_NAME}=${signClientToken(otherUser)}`;
    const crossAccessRes = await request(app)
      .get(`/api/inquiries/mine/${createdInquiryId}/pdf`)
      .set('Cookie', otherCookie);
    assert.equal(crossAccessRes.status, 404);
    await User.findByIdAndDelete(otherUser._id);

    // Admin can also preview the brief PDF
    const adminPdfRes = await agent
      .get(`/api/inquiries/${createdInquiryId}/pdf`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    assert.equal(adminPdfRes.status, 200);
    assert.match(adminPdfRes.headers['content-type'], /application\/pdf/);

    // Admin sees the verified Google email (not spoofed@example.com)
    const adminInqList = await agent.get('/api/inquiries');
    const savedBrief = adminInqList.body.data.find((i) => i._id === createdInquiryId);
    assert.equal(savedBrief.email, 'verified.client@example.com');

    // Verify real PDF generation produces valid PDF buffer and normalizes rupee symbol
    assert.equal(sanitizePdfText('₹1,000 – ₹3,000'), 'Rs. 1,000 - Rs. 3,000');
    const samplePdf = await generateProjectBriefPdf(
      {
        _id: createdInquiryId,
        inquiryKind: 'project_brief',
        clientName: 'Test Inquiry Sender',
        email: 'sender@example.com',
        phone: '+91 98765 43210',
        projectType: 'Instagram Reels Editing',
        platforms: ['9:16 Reels / Shorts'],
        duration: 'Under 60 sec',
        videoCount: '2–5 videos',
        footageStatus: 'Ready to share',
        footageUrl: 'https://drive.google.com/example',
        extras: ['Dynamic Captions', 'Color Grading'],
        referenceUrl: 'https://youtube.com/watch?v=example',
        deadline: '3–5 Days',
        budget: '₹1,000 – ₹3,000',
        message: 'Looking for a crisp short-form product launch edit.',
        createdAt: new Date().toISOString(),
      },
      { name: 'Shankar Kashyap', email: 'owner@example.com', whatsapp: '+91 98765 43210' }
    );
    assert.ok(Buffer.isBuffer(samplePdf));
    assert.ok(samplePdf.length > 1500, `Expected PDF > 1500 bytes, got ${samplePdf.length}`);
    assert.equal(samplePdf.subarray(0, 5).toString('utf8'), '%PDF-');
    assert.match(getPdfFilename({ _id: createdInquiryId, clientName: 'Test User' }), /^Project-Brief-Test-User-SK-/);

    // Verify long creative notes gracefully paginate without throwing or truncating
    const longNotePdf = await generateProjectBriefPdf(
      {
        _id: createdInquiryId,
        inquiryKind: 'project_brief',
        clientName: 'Long Brief Client',
        email: 'long@example.com',
        phone: '+91 98765 43210',
        brandLink: 'https://youtube.com/@example',
        projectType: 'YouTube Long-form Editing',
        platforms: ['16:9 YouTube', '9:16 Reels / Shorts'],
        duration: '10+ min',
        videoCount: '2–5 videos',
        footageStatus: 'Ready to share',
        footageUrl: 'https://drive.google.com/drive/folders/example-very-long-folder-link',
        extras: ['Dynamic Captions', 'Motion Text / Titles', 'Color Grading', 'Sound Design / SFX', 'Thumbnail'],
        referenceUrl: 'https://www.youtube.com/watch?v=example12345',
        deadline: '3–5 Days',
        budget: '₹3,000 – ₹8,000',
        userId: clientUser._id,
        message: Array.from(
          { length: 8 },
          (_, i) => `Paragraph ${i + 1}: Keep the intro hook punchy in the first 5 seconds, add subtle zoom-ins on key talking points, sync upbeat instrumental background music softly under dialogue, and color grade consistently across outdoor and studio camera clips.`
        ).join('\n\n'),
        createdAt: new Date().toISOString(),
      },
      { name: 'Shankar Kashyap', editingSoftware: 'CapCut', email: 'owner@example.com', whatsapp: '+91 98765 43210' }
    );
    assert.equal(longNotePdf.subarray(0, 5).toString('utf8'), '%PDF-');
    assert.ok(longNotePdf.length > samplePdf.length, 'Expected multi-page PDF to be larger');

    const clientEmail = buildClientBriefEmailContent(
      {
        clientName: '<img src=x onerror=alert(1)>',
        projectType: 'Instagram Reels Editing',
        deadline: '3–5 Days',
        budget: '₹1,000 – ₹3,000',
      },
      {
        referenceId: getBriefReferenceId({ _id: createdInquiryId }),
        studioName: 'Shankar Kashyap',
        studioEmail: 'owner@example.com',
        studioWhatsapp: '+91 98765 43210',
      }
    );
    assert.ok(!clientEmail.html.includes('<img src=x'));
    assert.ok(clientEmail.html.includes('&lt;img src=x'));

    // Also test Quick Connect mode + typo/disposable/duplicate email detection
    const typoCheck = await request(app)
      .post('/api/inquiries/check-email')
      .send({ email: 'user@gmial.com' });
    assert.equal(typoCheck.status, 200);
    assert.equal(typoCheck.body.data.valid, false);
    assert.equal(typoCheck.body.data.code, 'EMAIL_TYPO');
    assert.equal(typoCheck.body.data.suggestion, 'user@gmail.com');

    const dispRes = await request(app).post('/api/inquiries').send({
      inquiryKind: 'general',
      clientName: 'Fake Sender',
      email: 'fake@mailinator.com',
      projectType: 'General Question',
      message: 'Testing disposable email rejection on Quick Connect.',
    });
    assert.equal(dispRes.status, 400);

    const shortGmailRes = await request(app).post('/api/inquiries').send({
      inquiryKind: 'general',
      clientName: 'Short Gmail',
      email: 'ab@gmail.com',
      projectType: 'General Question',
      message: 'Testing invalid short Gmail username rejection.',
    });
    assert.equal(shortGmailRes.status, 400);

    // Unverified Quick Connect (no OTP token & no Google cookie) MUST be blocked with 400
    const unverifiedQuickRes = await request(app).post('/api/inquiries').send({
      inquiryKind: 'general',
      clientName: 'Unverified Sender',
      email: 'discorddsasdasdsa123@gmail.com',
      projectType: 'General Question',
      message: 'Trying to send a fake Gmail without verifying inbox ownership.',
    });
    assert.equal(unverifiedQuickRes.status, 400);

    // Quick Connect OTP request succeeds (email skipped in test env) & rejects bad OTP
    const sendOtpRes = await request(app)
      .post('/api/inquiries/send-otp')
      .send({ email: 'quick@example.com' });
    assert.equal(sendOtpRes.status, 200);
    assert.equal(sendOtpRes.body.data.otp, undefined);

    const badOtpRes = await request(app)
      .post('/api/inquiries/verify-otp')
      .send({ email: 'quick@example.com', code: '000000' });
    assert.equal(badOtpRes.status, 400);

    // 1-click Verify Email link works and is single-use
    const rawLinkToken = crypto.randomBytes(24).toString('hex');
    const hashedLinkToken = crypto
      .createHmac('sha256', process.env.JWT_SECRET)
      .update(`quick@example.com:${rawLinkToken}`)
      .digest('hex');
    await EmailOtp.findOneAndUpdate(
      { email: 'quick@example.com' },
      { $set: { linkTokenHash: hashedLinkToken, expiresAt: new Date(Date.now() + 10 * 60 * 1000) } }
    );
    const linkVerifyRes = await request(app)
      .post('/api/inquiries/verify-link')
      .send({ email: 'quick@example.com', token: rawLinkToken });
    assert.equal(linkVerifyRes.status, 200);
    assert.equal(linkVerifyRes.body.data.verified, true);
    assert.ok(linkVerifyRes.body.data.verificationToken);

    const linkReplayRes = await request(app)
      .post('/api/inquiries/verify-link')
      .send({ email: 'quick@example.com', token: rawLinkToken });
    assert.equal(linkReplayRes.status, 400);

    // Seed known verified OTP token to test single-use verification cleanly
    const rawOtpToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto
      .createHmac('sha256', process.env.JWT_SECRET)
      .update(`quick@example.com:${rawOtpToken}`)
      .digest('hex');
    await EmailOtp.findOneAndUpdate(
      { email: 'quick@example.com' },
      {
        $set: {
          verified: true,
          verificationTokenHash: hashedToken,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      }
    );

    const quickRes = await request(app).post('/api/inquiries').send({
      inquiryKind: 'general',
      clientName: 'Quick Connector',
      email: 'quick@example.com',
      projectType: 'General Question',
      emailVerificationToken: rawOtpToken,
      message: 'Hi! Just wanted to connect about potential future work.',
    });
    assert.equal(quickRes.status, 201);
    assert.equal(quickRes.body.data.inquiryKind, 'general');

    // Reusing the consumed token MUST be rejected
    const reuseTokenRes = await request(app).post('/api/inquiries').send({
      inquiryKind: 'general',
      clientName: 'Replay Sender',
      email: 'quick2@example.com',
      projectType: 'General Question',
      emailVerificationToken: rawOtpToken,
      message: 'Trying to replay a consumed OTP verification token.',
    });
    assert.equal(reuseTokenRes.status, 400);

    // Same email CAN submit up to 5 times in 24 hours; 6th MUST be blocked with 429
    const remainingCheck = await request(app)
      .post('/api/inquiries/check-email')
      .send({ email: 'quick@example.com' });
    assert.equal(remainingCheck.status, 200);
    assert.equal(remainingCheck.body.data.valid, true);
    assert.equal(remainingCheck.body.data.remainingToday, 4);

    // Seed 4 more Quick Connect docs for quick@example.com (total = 5 within 24h)
    const Inquiry = require('../models/Inquiry');
    const seededExtras = await Inquiry.insertMany(
      Array.from({ length: 4 }, (_, i) => ({
        inquiryKind: 'general',
        clientName: `Repeat Client ${i + 2}`,
        email: 'quick@example.com',
        projectType: 'General Question',
        message: 'Follow-up Quick Connect message within daily limit.',
      }))
    );

    const limitCheck = await request(app)
      .post('/api/inquiries/check-email')
      .send({ email: 'quick@example.com' });
    assert.equal(limitCheck.status, 200);
    assert.equal(limitCheck.body.data.valid, false);
    assert.equal(limitCheck.body.data.limitReached, true);
    assert.equal(limitCheck.body.data.code, 'DAILY_LIMIT_REACHED');

    const overLimitToken = crypto.randomBytes(32).toString('hex');
    const overLimitHash = crypto
      .createHmac('sha256', process.env.JWT_SECRET)
      .update(`quick@example.com:${overLimitToken}`)
      .digest('hex');
    await EmailOtp.findOneAndUpdate(
      { email: 'quick@example.com' },
      {
        $set: {
          otpHash: 'x',
          attempts: 0,
          verified: true,
          verificationTokenHash: overLimitHash,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      },
      { upsert: true }
    );
    const overLimitRes = await request(app).post('/api/inquiries').send({
      inquiryKind: 'general',
      clientName: 'Sixth Request Sender',
      email: 'quick@example.com',
      projectType: 'General Question',
      emailVerificationToken: overLimitToken,
      message: 'Attempting a 6th Quick Connect request in the same 24 hours.',
    });
    assert.equal(overLimitRes.status, 429);

    await Inquiry.deleteMany({ _id: { $in: seededExtras.map((d) => d._id) } });
    await EmailOtp.deleteMany({ email: 'quick@example.com' });

    await agent.delete(`/api/inquiries/${quickRes.body.data._id}`);

    // Verify email HTML escapes untrusted input and resolves recipient priority
    const emailContent = buildInquiryEmailContent(
      {
        inquiryKind: 'project_brief',
        clientName: '<script>alert(1)</script>',
        email: 'client@example.com',
        projectType: 'YouTube Shorts Editing',
        platforms: ['9:16 Reels / Shorts'],
        extras: ['Dynamic Captions'],
        budget: '₹1,000 – ₹3,000',
        deadline: '3–5 Days',
        message: 'Need <b>fast</b> cuts & captions',
        createdAt: new Date().toISOString(),
      },
      'http://localhost:5173/admin/inquiries'
    );
    assert.ok(!emailContent.html.includes('<script>'));
    assert.ok(emailContent.html.includes('&lt;script&gt;'));
    assert.ok(emailContent.html.includes('Dynamic Captions'));
    assert.ok(emailContent.html.includes('3–5 Days'));
    assert.equal(resolveNotificationRecipient('owner@example.com'), 'owner@example.com');

    // Overview reflects real DB counts
    const overviewRes = await agent.get('/api/admin/overview');
    assert.equal(overviewRes.status, 200);
    assert.equal(overviewRes.body.data.stats.totalProjects, 2);
    assert.equal(overviewRes.body.data.stats.publishedProjects, 1);
    assert.equal(overviewRes.body.data.stats.totalServices, 6);
    assert.equal(overviewRes.body.data.stats.newInquiries, 1);
    assert.equal(typeof overviewRes.body.data.integrations.emailConfigured, 'boolean');

    // Admin updates inquiry status
    const patchRes = await agent
      .patch(`/api/inquiries/${createdInquiryId}`)
      .send({ status: 'contacted' });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.status, 'contacted');

    // Delete inquiry and test Google client user
    const delRes = await agent.delete(`/api/inquiries/${createdInquiryId}`);
    assert.equal(delRes.status, 200);

    // Consistency checker detects genuine contradictions without auto-correcting
    const inconsistentRes = await request(app)
      .post('/api/inquiries')
      .set('Cookie', clientCookieHeader)
      .send({
        inquiryKind: 'project_brief',
        clientName: 'Consistency Check User',
        email: 'verified.client@example.com',
        phone: '+91 98765 43210',
        projectType: 'YouTube Shorts Editing',
        platforms: ['16:9 YouTube'],
        duration: '5–10 min',
        videoCount: '6–10 videos',
        footageStatus: 'Filming soon',
        deadline: 'Urgent (24–48 hrs)',
        budget: '₹3,000 – ₹8,000',
        message: 'Short vertical series test with contradictory format, duration, and urgent deadline.',
      });
    assert.equal(inconsistentRes.status, 201);
    assert.equal(inconsistentRes.body.data.briefReviewStatus, 'clarification_required');
    assert.ok(inconsistentRes.body.data.consistencyFlags.length >= 3);

    const incId = inconsistentRes.body.data._id;
    const directFlags = checkBriefConsistency({
      projectType: 'YouTube Shorts Editing',
      platforms: ['16:9 YouTube'],
      duration: '5–10 min',
    });
    assert.ok(directFlags.some((f) => f.code === 'SHORT_FORM_HORIZONTAL_FORMAT'));
    assert.ok(directFlags.some((f) => f.code === 'SHORT_FORM_LONG_DURATION'));

    // Admin resolves contradictions and adds review notes -> flags clear automatically
    const resolveRes = await agent.patch(`/api/inquiries/${incId}/review`).send({
      briefReviewStatus: 'ready_to_share',
      platforms: ['9:16 Reels / Shorts'],
      duration: 'Under 60 sec',
      deadline: '3–5 Days',
      footageStatus: 'Filming soon',
      adminReviewNotes: 'Confirmed with client on call: vertical 9:16 Shorts under 60 seconds.',
    });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.data.briefReviewStatus, 'ready_to_share');
    assert.equal(resolveRes.body.data.consistencyFlags.length, 0);
    assert.match(resolveRes.body.data.adminReviewNotes, /Confirmed with client/);

    // Admin share-brief endpoint generates PDF and returns honest email status (skipped in test env)
    const shareRes = await agent.post(`/api/inquiries/${incId}/share-brief`);
    assert.equal(shareRes.status, 200);
    assert.equal(shareRes.body.data.emailSent, false);

    // Non-admin CANNOT access review or share-brief endpoints
    const clientReviewBlock = await request(app)
      .patch(`/api/inquiries/${incId}/review`)
      .set('Cookie', clientCookieHeader)
      .send({ briefReviewStatus: 'shared' });
    assert.equal(clientReviewBlock.status, 401);

    await agent.delete(`/api/inquiries/${incId}`);

    const clientLogout = await request(app)
      .post('/api/client-auth/logout')
      .set('Cookie', clientCookieHeader);
    assert.equal(clientLogout.status, 200);
    assert.match(clientLogout.headers['set-cookie']?.join(';') || '', /sk_client_token=;/);

    await User.findByIdAndDelete(clientUser._id);
  });

  it('validates Cloudinary upload signature requests and returns signature when configured', async () => {
    const badFormat = await agent.post('/api/upload/signature').send({
      uploadType: 'profile',
      fileFormat: 'exe',
    });
    assert.equal(badFormat.status, 400);

    const tooLarge = await agent.post('/api/upload/signature').send({
      uploadType: 'profile',
      fileFormat: 'png',
      fileSize: 20 * 1024 * 1024,
    });
    assert.equal(tooLarge.status, 400);

    // Temporarily configure dummy Cloudinary credentials for signing test
    const prev = {
      name: process.env.CLOUDINARY_CLOUD_NAME,
      key: process.env.CLOUDINARY_API_KEY,
      secret: process.env.CLOUDINARY_API_SECRET,
    };
    process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
    process.env.CLOUDINARY_API_KEY = '123456789';
    process.env.CLOUDINARY_API_SECRET = 'test-secret-never-sent';

    const sigRes = await agent.post('/api/upload/signature').send({
      uploadType: 'thumbnail',
      fileFormat: 'webp',
      fileSize: 500000,
    });

    process.env.CLOUDINARY_CLOUD_NAME = prev.name;
    process.env.CLOUDINARY_API_KEY = prev.key;
    process.env.CLOUDINARY_API_SECRET = prev.secret;

    assert.equal(sigRes.status, 200);
    assert.equal(sigRes.body.data.cloudName, 'test-cloud');
    assert.equal(sigRes.body.data.folder, 'shankar-portfolio/thumbnails');
    assert.ok(sigRes.body.data.signature);
    assert.equal(sigRes.body.data.apiSecret, undefined);
  });

  it('handles invalid ObjectId, 404 routes, project deletion, and logout cleanly', async () => {
    const badId = await request(app).get('/api/projects/not-a-valid-id');
    assert.equal(badId.status, 400);

    const missing = await request(app).get('/api/does-not-exist');
    assert.equal(missing.status, 404);

    const del1 = await agent.delete(`/api/projects/${createdProjectId}`);
    assert.equal(del1.status, 200);

    const del2 = await agent.delete(`/api/projects/${draftProjectId}`);
    assert.equal(del2.status, 200);

    const logoutRes = await agent.post('/api/auth/logout');
    assert.equal(logoutRes.status, 200);

    const afterLogout = await agent.get('/api/auth/me');
    assert.equal(afterLogout.status, 401);
  });

  it('blocks all admin auth, upload, and write endpoints when ALLOW_ADMIN_AUTH=false', async () => {
    const prevAllow = process.env.ALLOW_ADMIN_AUTH;
    const prevNoindex = process.env.NOINDEX;
    process.env.ALLOW_ADMIN_AUTH = 'false';
    process.env.NOINDEX = 'true';

    // Fresh require so app.js picks up ALLOW_ADMIN_AUTH=false and NOINDEX=true
    const appPath = require.resolve('../app');
    delete require.cache[appPath];
    const publicOnlyApp = require('../app');

    try {
      const loginRes = await request(publicOnlyApp)
        .post('/api/auth/login')
        .send({ email: 'admin@test.local', password: 'StrongTestPassword123!' });
      assert.equal(loginRes.status, 404);

      const adminMeRes = await request(publicOnlyApp).get('/api/auth/me');
      assert.equal(adminMeRes.status, 404);

      const overviewRes = await request(publicOnlyApp).get('/api/admin/overview');
      assert.equal(overviewRes.status, 404);

      const uploadRes = await request(publicOnlyApp).post('/api/upload/signature').send({});
      assert.equal(uploadRes.status, 404);

      const putProfileRes = await request(publicOnlyApp).put('/api/profile').send({ name: 'Hacked' });
      assert.equal(putProfileRes.status, 404);

      // Public reads remain open and X-Robots-Tag header is set when NOINDEX=true
      const profileRes = await request(publicOnlyApp).get('/api/profile');
      assert.equal(profileRes.status, 200);
      assert.equal(profileRes.headers['x-robots-tag'], 'noindex, nofollow, noarchive');
    } finally {
      process.env.ALLOW_ADMIN_AUTH = prevAllow;
      if (prevNoindex === undefined) delete process.env.NOINDEX;
      else process.env.NOINDEX = prevNoindex;
      delete require.cache[appPath];
    }
  });
});
