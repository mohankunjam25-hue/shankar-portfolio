const { z } = require('zod');
const {
  PROJECT_CATEGORIES,
  INQUIRY_STATUSES,
  BRIEF_REVIEW_STATUSES,
  SERVICE_ICONS,
  ALLOWED_UPLOAD_FOLDERS,
} = require('./constants');
const { isSafeUrl } = require('./sanitize');

const safeUrlSchema = z
  .string()
  .trim()
  .refine((val) => isSafeUrl(val), { message: 'URL must use http:// or https://' });

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required').max(128, 'Password is too long'),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  profession: z.string().trim().min(2, 'Profession is required').max(120),
  tagline: z.string().trim().min(2, 'Tagline is required').max(160),
  rotatingTaglines: z
    .array(
      z
        .string()
        .trim()
        .min(2, 'Each rotating tagline must be at least 2 characters')
        .max(90, 'Each rotating tagline cannot exceed 90 characters')
    )
    .max(8, 'You can add up to 8 rotating taglines')
    .optional(),
  intro: z.string().trim().max(400).optional(),
  bio: z.string().trim().min(10, 'Biography must be at least 10 characters').max(2000),
  profileImage: safeUrlSchema.optional().or(z.literal('')),
  profileImagePublicId: z.string().trim().max(260).optional().or(z.literal('')),
  heroBgVideoUrl: safeUrlSchema.optional().or(z.literal('')),
  heroBgVideoPublicId: z.string().trim().max(260).optional().or(z.literal('')),
  editingSoftware: z.string().trim().max(120).optional().or(z.literal('')),
  socialLinks: z
    .object({
      instagram: safeUrlSchema.optional().or(z.literal('')),
      whatsapp: z
        .string()
        .trim()
        .max(30)
        .refine(
          (val) => !val || /^\+?[\d\s\-()]{7,20}$/.test(val),
          'Please enter a valid WhatsApp number with country code'
        )
        .optional()
        .or(z.literal('')),
      email: z.string().trim().toLowerCase().email('Invalid contact email').optional().or(z.literal('')),
    })
    .optional(),
});

const projectFields = {
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(140),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1500),
  category: z.enum(PROJECT_CATEGORIES, { message: 'Please select a valid category' }),
  videoUrl: safeUrlSchema.min(1, 'Video URL is required'),
  videoPublicId: z.string().trim().max(260).optional().or(z.literal('')),
  thumbnailUrl: safeUrlSchema.min(1, 'Thumbnail URL is required'),
  thumbnailPublicId: z.string().trim().max(260).optional().or(z.literal('')),
  featured: z.boolean().optional(),
  published: z.boolean().optional(),
};

const projectCreateSchema = z.object({
  ...projectFields,
  featured: z.boolean().optional().default(false),
  published: z.boolean().optional().default(false),
});

const projectUpdateSchema = z.object(projectFields).partial();

const serviceFields = {
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(100),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(600),
  icon: z.enum(SERVICE_ICONS).optional(),
  videoUrl: safeUrlSchema.optional().or(z.literal('')),
  videoPublicId: z.string().trim().max(260).optional().or(z.literal('')),
  active: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
};

const serviceCreateSchema = z.object({
  ...serviceFields,
  icon: z.enum(SERVICE_ICONS).optional().default('Film'),
  active: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
});

const serviceUpdateSchema = z.object(serviceFields).partial();

const inquiryCreateSchema = z
  .object({
    inquiryKind: z.enum(['general', 'project_brief']).optional().default('project_brief'),
    clientName: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
    phone: z
      .string()
      .trim()
      .max(30)
      .refine(
        (val) => !val || /^\+?[\d\s\-()]{7,20}$/.test(val),
        'Please enter a valid phone or WhatsApp number'
      )
      .optional()
      .or(z.literal('')),
    brandLink: safeUrlSchema.optional().or(z.literal('')),
    projectType: z.string().trim().min(2, 'Please select a topic or project type').max(100),
    platforms: z.array(z.string().trim().max(50)).max(6).optional().default([]),
    duration: z.string().trim().max(60).optional().or(z.literal('')),
    videoCount: z.string().trim().max(60).optional().or(z.literal('')),
    footageStatus: z.string().trim().max(80).optional().or(z.literal('')),
    footageUrl: safeUrlSchema.optional().or(z.literal('')),
    extras: z.array(z.string().trim().max(60)).max(10).optional().default([]),
    referenceUrl: safeUrlSchema.optional().or(z.literal('')),
    deadline: z.string().trim().max(80).optional().or(z.literal('')),
    budget: z.string().trim().max(80).optional().or(z.literal('')),
    message: z
      .string()
      .trim()
      .min(10, 'Please share at least 10 characters about your inquiry')
      .max(2500),
    // Single-use OTP proof token for Quick Connect real email verification
    emailVerificationToken: z.string().trim().max(128).optional().or(z.literal('')),
    // Honeypot field for spam protection (must stay empty)
    website: z.string().max(0, 'Invalid submission').optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.inquiryKind !== 'project_brief') return;

    if (!data.platforms || data.platforms.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['platforms'],
        message: 'Please select at least one target format / aspect ratio.',
      });
    }
    if (!data.duration) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['duration'],
        message: 'Please select the expected final video length.',
      });
    }
    if (!data.videoCount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['videoCount'],
        message: 'Please select how many videos you need edited.',
      });
    }
    if (!data.footageStatus) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['footageStatus'],
        message: 'Please let the editor know your raw footage status.',
      });
    }
    if (data.footageStatus === 'Ready to share' && !data.footageUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['footageUrl'],
        message: 'Please share your raw footage link (Google Drive / WeTransfer / etc.).',
      });
    }
    if (!data.deadline) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['deadline'],
        message: 'Please select your preferred turnaround timeline.',
      });
    }
    if (!data.budget) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['budget'],
        message: 'Please select an estimated budget range.',
      });
    }
    if (!data.phone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['phone'],
        message: 'Please provide your WhatsApp or phone number for project coordination.',
      });
    }
  });

const inquiryStatusSchema = z.object({
  status: z.enum(INQUIRY_STATUSES, { message: 'Invalid inquiry status' }),
});

const inquiryReviewUpdateSchema = z
  .object({
    briefReviewStatus: z
      .enum(BRIEF_REVIEW_STATUSES, { message: 'Invalid brief review status' })
      .optional(),
    adminReviewNotes: z.string().trim().max(2000).optional(),
    projectType: z.string().trim().min(2).max(100).optional(),
    platforms: z.array(z.string().trim().max(50)).max(6).optional(),
    duration: z.string().trim().max(60).optional().or(z.literal('')),
    videoCount: z.string().trim().max(60).optional().or(z.literal('')),
    footageStatus: z.string().trim().max(80).optional().or(z.literal('')),
    footageUrl: safeUrlSchema.optional().or(z.literal('')),
    referenceUrl: safeUrlSchema.optional().or(z.literal('')),
    extras: z.array(z.string().trim().max(60)).max(10).optional(),
    deadline: z.string().trim().max(80).optional().or(z.literal('')),
    budget: z.string().trim().max(80).optional().or(z.literal('')),
  })
  .strict();

const uploadSignatureSchema = z.object({
  uploadType: z.enum(Object.keys(ALLOWED_UPLOAD_FOLDERS), {
    message: 'uploadType must be one of: profile, thumbnail, video',
  }),
  fileFormat: z.string().trim().toLowerCase().min(2).max(10).optional(),
  fileSize: z.number().positive().max(200 * 1024 * 1024).optional(),
});

module.exports = {
  loginSchema,
  profileUpdateSchema,
  projectCreateSchema,
  projectUpdateSchema,
  serviceCreateSchema,
  serviceUpdateSchema,
  inquiryCreateSchema,
  inquiryStatusSchema,
  inquiryReviewUpdateSchema,
  uploadSignatureSchema,
};
