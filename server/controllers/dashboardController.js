const Project = require('../models/Project');
const Service = require('../models/Service');
const Inquiry = require('../models/Inquiry');
const User = require('../models/User');
const { isCloudinaryConfigured } = require('../config/cloudinary');
const { isEmailConfigured, getActiveEmailProvider } = require('../services/emailService');
const { sendSuccess } = require('../utils/response');

const getDashboardOverview = async (_req, res, next) => {
  try {
    const [
      totalProjects,
      publishedProjects,
      featuredProjects,
      totalServices,
      activeServices,
      totalInquiries,
      newInquiries,
      projectBriefs,
      needsClarification,
      readyToShare,
      sharedBriefs,
      googleClients,
      recentInquiries,
    ] = await Promise.all([
      Project.countDocuments(),
      Project.countDocuments({ published: true }),
      Project.countDocuments({ featured: true }),
      Service.countDocuments(),
      Service.countDocuments({ active: true }),
      Inquiry.countDocuments(),
      Inquiry.countDocuments({ status: 'new' }),
      Inquiry.countDocuments({ inquiryKind: 'project_brief' }),
      Inquiry.countDocuments({
        inquiryKind: 'project_brief',
        briefReviewStatus: 'clarification_required',
      }),
      Inquiry.countDocuments({
        inquiryKind: 'project_brief',
        briefReviewStatus: 'ready_to_share',
      }),
      Inquiry.countDocuments({
        inquiryKind: 'project_brief',
        briefReviewStatus: 'shared',
      }),
      User.countDocuments(),
      Inquiry.find().sort({ createdAt: -1 }).limit(6),
    ]);

    return sendSuccess(
      res,
      {
        stats: {
          totalProjects,
          publishedProjects,
          featuredProjects,
          totalServices,
          activeServices,
          totalInquiries,
          newInquiries,
          projectBriefs,
          needsClarification,
          readyToShare,
          sharedBriefs,
          googleClients,
        },
        recentInquiries,
        integrations: {
          cloudinaryConfigured: isCloudinaryConfigured(),
          emailConfigured: isEmailConfigured(),
          emailProvider: getActiveEmailProvider(),
          googleAuthConfigured: Boolean((process.env.GOOGLE_CLIENT_ID || '').trim()),
        },
        serverTime: new Date().toISOString(),
      },
      'Dashboard overview retrieved successfully.'
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboardOverview,
};
