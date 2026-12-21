const Profile = require('../models/Profile');
const Service = require('../models/Service');

const DEFAULT_PROFILE = {
  singletonKey: 'primary-profile',
  name: 'Shankar Kashyap',
  profession: 'Professional Video Editor & Freelancer',
  tagline: 'Turning Ideas Into Visual Stories.',
  rotatingTaglines: [
    'Crafting Edits That Hold Attention.',
    'Bringing Raw Footage To Life.',
    'Cutting Stories With Clean Rhythm.',
    'Making Every Frame Feel Intentional.',
  ],
  intro:
    "Hi, I'm Shankar Kashyap, a professional video editor helping creators, brands, and businesses transform raw footage into engaging visual content.",
  bio: "I'm Shankar Kashyap, a dedicated freelance video editor passionate about visual storytelling. Using CapCut as my primary editing software, I focus on turning raw clips into clean, engaging, and purposeful videos tailored for modern audiences.\n\nWhether it is a fast-paced Instagram Reel, a YouTube video designed to keep viewers watching, or a polished promotional edit for a business, I bring creative thinking, careful pacing, and close attention to every cut. I believe strong communication and consistent quality are the foundation of every successful collaboration.",
  profileImage: '',
  profileImagePublicId: '',
  editingSoftware: 'CapCut',
  socialLinks: {
    instagram: '',
    whatsapp: '',
    email: '',
  },
};

const DEFAULT_SERVICES = [
  {
    title: 'Instagram Reels Editing',
    description:
      'Vertical short-form edits built with crisp pacing, clean transitions, readable captions, and rhythm suited for Instagram audiences.',
    icon: 'Smartphone',
    active: true,
    sortOrder: 1,
  },
  {
    title: 'YouTube Shorts Editing',
    description:
      'Snappy, retention-focused vertical edits that hook viewers early and deliver your message clearly within seconds.',
    icon: 'Zap',
    active: true,
    sortOrder: 2,
  },
  {
    title: 'YouTube Long-form Editing',
    description:
      'Structured storytelling for vlogs, tutorials, and creator videos with smooth cuts, audio balance, B-roll pacing, and clean motion text.',
    icon: 'Youtube',
    active: true,
    sortOrder: 3,
  },
  {
    title: 'Promotional Video Editing',
    description:
      'Purpose-driven promo edits crafted to highlight products, launches, events, or offers with strong visual clarity.',
    icon: 'Megaphone',
    active: true,
    sortOrder: 4,
  },
  {
    title: 'Business Advertisement Editing',
    description:
      'Polished ad creatives tailored for social campaigns and brand messaging that communicate value professionally.',
    icon: 'Briefcase',
    active: true,
    sortOrder: 5,
  },
  {
    title: 'Cinematic Video Editing',
    description:
      'Atmospheric edits featuring intentional pacing, color grading, sound layering, and cohesive visual storytelling.',
    icon: 'Film',
    active: true,
    sortOrder: 6,
  },
];

const ensureDefaultProfile = async () => {
  const existing = await Profile.findOne({ singletonKey: 'primary-profile' });
  if (existing) return existing;
  return Profile.create(DEFAULT_PROFILE);
};

const seedDefaultServicesIfEmpty = async () => {
  const count = await Service.countDocuments();
  if (count > 0) return { seeded: false, count };
  await Service.insertMany(DEFAULT_SERVICES);
  return { seeded: true, count: DEFAULT_SERVICES.length };
};

module.exports = {
  DEFAULT_PROFILE,
  DEFAULT_SERVICES,
  ensureDefaultProfile,
  seedDefaultServicesIfEmpty,
};
