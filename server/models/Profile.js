const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'primary-profile',
      unique: true,
      immutable: true,
      select: false,
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    profession: {
      type: String,
      required: [true, 'Profession is required'],
      trim: true,
      maxlength: [120, 'Profession cannot exceed 120 characters'],
    },
    tagline: {
      type: String,
      required: [true, 'Tagline is required'],
      trim: true,
      maxlength: [160, 'Tagline cannot exceed 160 characters'],
    },
    rotatingTaglines: {
      type: [String],
      default: [
        'Crafting Edits That Hold Attention.',
        'Bringing Raw Footage To Life.',
        'Cutting Stories With Clean Rhythm.',
        'Making Every Frame Feel Intentional.',
      ],
    },
    intro: {
      type: String,
      trim: true,
      maxlength: [400, 'Intro cannot exceed 400 characters'],
      default:
        "Hi, I'm Shankar Kashyap, a professional video editor helping creators, brands, and businesses transform raw footage into engaging visual content.",
    },
    bio: {
      type: String,
      required: [true, 'Biography is required'],
      trim: true,
      maxlength: [2000, 'Biography cannot exceed 2000 characters'],
    },
    profileImage: {
      type: String,
      trim: true,
      default: '',
    },
    profileImagePublicId: {
      type: String,
      trim: true,
      default: '',
    },
    heroBgVideoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    heroBgVideoPublicId: {
      type: String,
      trim: true,
      default: '',
    },
    editingSoftware: {
      type: String,
      trim: true,
      maxlength: [120, 'Editing software cannot exceed 120 characters'],
      default: 'CapCut',
    },
    socialLinks: {
      instagram: {
        type: String,
        trim: true,
        default: '',
      },
      whatsapp: {
        type: String,
        trim: true,
        default: '',
      },
      email: {
        type: String,
        trim: true,
        lowercase: true,
        default: '',
      },
    },
  },
  {
    timestamps: true,
  }
);

profileSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    delete ret.singletonKey;
    return ret;
  },
});

module.exports = mongoose.model('Profile', profileSchema);
