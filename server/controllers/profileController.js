const Profile = require('../models/Profile');
const { ensureDefaultProfile } = require('../services/defaultDataService');
const { deleteAssetByPublicId } = require('../services/cloudinaryService');
const { sendSuccess } = require('../utils/response');

const getProfile = async (_req, res, next) => {
  try {
    const profile = await ensureDefaultProfile();
    return sendSuccess(res, profile, 'Profile retrieved successfully.');
  } catch (err) {
    next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const profile = await ensureDefaultProfile();

    const oldImagePublicId = profile.profileImagePublicId;
    const newImagePublicId =
      data.profileImagePublicId !== undefined ? data.profileImagePublicId : profile.profileImagePublicId;

    const oldHeroVideoPublicId = profile.heroBgVideoPublicId;
    const newHeroVideoPublicId =
      data.heroBgVideoPublicId !== undefined
        ? data.heroBgVideoPublicId
        : profile.heroBgVideoPublicId;

    profile.name = data.name;
    profile.profession = data.profession;
    profile.tagline = data.tagline;
    if (data.rotatingTaglines !== undefined) {
      const primaryLower = data.tagline.trim().toLowerCase();
      const seen = new Set([primaryLower]);
      profile.rotatingTaglines = data.rotatingTaglines
        .map((line) => line.trim())
        .filter((line) => {
          const key = line.toLowerCase();
          if (!line || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
    }
    if (data.intro !== undefined) profile.intro = data.intro;
    profile.bio = data.bio;
    if (data.profileImage !== undefined) profile.profileImage = data.profileImage;
    if (data.profileImagePublicId !== undefined) profile.profileImagePublicId = data.profileImagePublicId;
    if (data.heroBgVideoUrl !== undefined) profile.heroBgVideoUrl = data.heroBgVideoUrl;
    if (data.heroBgVideoPublicId !== undefined) {
      profile.heroBgVideoPublicId = data.heroBgVideoPublicId;
    }
    if (data.editingSoftware !== undefined) profile.editingSoftware = data.editingSoftware;

    if (data.socialLinks) {
      profile.socialLinks = {
        instagram:
          data.socialLinks.instagram !== undefined
            ? data.socialLinks.instagram
            : profile.socialLinks?.instagram || '',
        whatsapp:
          data.socialLinks.whatsapp !== undefined
            ? data.socialLinks.whatsapp
            : profile.socialLinks?.whatsapp || '',
        email:
          data.socialLinks.email !== undefined
            ? data.socialLinks.email
            : profile.socialLinks?.email || '',
      };
    }

    await profile.save();

    if (oldImagePublicId && oldImagePublicId !== newImagePublicId) {
      await deleteAssetByPublicId(oldImagePublicId, 'image');
    }

    if (oldHeroVideoPublicId && oldHeroVideoPublicId !== newHeroVideoPublicId) {
      await deleteAssetByPublicId(oldHeroVideoPublicId, 'video');
    }

    return sendSuccess(res, profile, 'Profile updated successfully.');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProfile,
  updateProfile,
};
