const Admin = require('../models/Admin');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const {
  COOKIE_NAME,
  signAdminToken,
  getCookieOptions,
} = require('../middleware/auth');

const login = async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;

    const admin = await Admin.findOne({ email }).select('+passwordHash');
    if (!admin) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const token = signAdminToken(admin);
    res.cookie(COOKIE_NAME, token, getCookieOptions());

    return sendSuccess(
      res,
      {
        admin: {
          _id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          createdAt: admin.createdAt,
        },
      },
      'Logged in successfully.'
    );
  } catch (err) {
    next(err);
  }
};

const logout = async (_req, res) => {
  const options = getCookieOptions();
  delete options.maxAge;
  res.clearCookie(COOKIE_NAME, options);
  return sendSuccess(res, null, 'Logged out successfully.');
};

const getMe = async (req, res) => {
  return sendSuccess(
    res,
    {
      admin: {
        _id: req.admin._id,
        name: req.admin.name,
        email: req.admin.email,
        role: req.admin.role,
        createdAt: req.admin.createdAt,
      },
    },
    'Authenticated admin session.'
  );
};

module.exports = {
  login,
  logout,
  getMe,
};
