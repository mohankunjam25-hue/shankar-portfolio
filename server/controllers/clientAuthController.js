const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const {
  CLIENT_COOKIE_NAME,
  signClientToken,
  getClientCookieOptions,
} = require('../middleware/clientAuth');

const getGoogleClientId = () => (process.env.GOOGLE_CLIENT_ID || '').trim();

const getGoogleAuthConfig = async (_req, res) => {
  const clientId = getGoogleClientId();
  return sendSuccess(
    res,
    {
      configured: Boolean(clientId),
      googleClientId: clientId || '',
    },
    'Google authentication configuration retrieved.'
  );
};

const loginWithGoogle = async (req, res, next) => {
  try {
    const clientId = getGoogleClientId();
    if (!clientId) {
      return next(
        new AppError(
          'Google Sign-In is not configured yet. Please add GOOGLE_CLIENT_ID on the server.',
          503
        )
      );
    }

    const credential = (req.body?.credential || '').trim();
    if (!credential) {
      return next(new AppError('Google ID token is required.', 400));
    }

    const oauthClient = new OAuth2Client(clientId);
    let payload;
    try {
      const ticket = await oauthClient.verifyIdToken({
        idToken: credential,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch {
      return next(new AppError('Invalid or expired Google credential. Please try again.', 401));
    }

    if (!payload?.sub || !payload?.email || payload.email_verified !== true) {
      return next(new AppError('Your Google email must be verified to continue.', 401));
    }

    const email = payload.email.trim().toLowerCase();
    const name = (payload.name || email.split('@')[0] || 'Client').trim().slice(0, 100);
    const avatar = (payload.picture || '').trim();

    let user = await User.findOne({ googleId: payload.sub });
    if (!user) {
      user = await User.findOne({ email });
    }

    if (user) {
      user.googleId = payload.sub;
      user.name = name;
      user.email = email;
      user.avatar = avatar;
      await user.save();
    } else {
      user = await User.create({
        googleId: payload.sub,
        name,
        email,
        avatar,
        role: 'client',
      });
    }

    const token = signClientToken(user);
    res.cookie(CLIENT_COOKIE_NAME, token, getClientCookieOptions());

    return sendSuccess(
      res,
      { user },
      'Signed in with Google successfully.'
    );
  } catch (err) {
    next(err);
  }
};

const getClientMe = async (req, res) => {
  return sendSuccess(res, { user: req.clientUser }, 'Authenticated client session.');
};

const logoutClient = async (_req, res) => {
  const options = getClientCookieOptions();
  delete options.maxAge;
  res.clearCookie(CLIENT_COOKIE_NAME, options);
  return sendSuccess(res, null, 'Signed out successfully.');
};

module.exports = {
  getGoogleAuthConfig,
  loginWithGoogle,
  getClientMe,
  logoutClient,
};
