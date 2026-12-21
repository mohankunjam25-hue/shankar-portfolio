const dns = require('node:dns').promises;

const EMAIL_TYPO_SUGGESTIONS = {
  'gmial.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmali.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.om': 'gmail.com',
  'goglemail.com': 'googlemail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'hotmial.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
};

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'temp-mail.io',
  '10minutemail.com',
  '10minutemail.net',
  'guerrillamail.com',
  'guerrillamailblock.com',
  'yopmail.com',
  'yopmail.fr',
  'sharklasers.com',
  'trashmail.com',
  'trashmail.net',
  'fakeinbox.com',
  'dispostable.com',
  'getnada.com',
  'nada.email',
  'maildrop.cc',
  'mohmal.com',
  'throwawaymail.com',
  'emailondeck.com',
  'tempinbox.com',
  'mintemail.com',
]);

const RESERVED_FAKE_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'invalid.com',
  'fake.com',
  'abc.com',
  'xyz.com',
  'domain.com',
  'email.com',
  'mail.com.invalid',
]);

// Lightweight in-memory MX cache (10 minutes) to avoid redundant DNS lookups
const mxCache = new Map();
const MX_CACHE_TTL_MS = 10 * 60 * 1000;

const resolveMxWithTimeout = async (domain, timeoutMs = 4500) => {
  const cached = mxCache.get(domain);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  let timer;
  try {
    const lookupPromise = dns.resolveMx(domain);
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => {
        const err = new Error('DNS lookup timed out');
        err.code = 'ETIMEOUT';
        reject(err);
      }, timeoutMs);
    });

    const records = await Promise.race([lookupPromise, timeoutPromise]);
    const validRecords = Array.isArray(records)
      ? records.filter((r) => r && r.exchange && String(r.exchange).trim() !== '')
      : [];

    const isGoogleHosted = validRecords.some((r) => {
      const ex = String(r.exchange).toLowerCase();
      return ex.includes('google.com') || ex.includes('googlemail.com');
    });

    const value = {
      hasMx: validRecords.length > 0,
      isGoogleHosted,
    };
    mxCache.set(domain, { value, expiresAt: Date.now() + MX_CACHE_TTL_MS });
    return value;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Validates whether a user-supplied email looks real and belongs to an active
 * mail-receiving domain.
 *
 * NOTE: Email providers like Google block unauthenticated SMTP mailbox probing,
 * so verifying that a *specific* inbox exists requires either Google Sign-In
 * or an email OTP/link confirmation. This function catches invalid syntax,
 * common typos, disposable/fake domains, and non-existent DNS MX records.
 */
const verifyEmailAddress = async (rawEmail, { skipDns = process.env.NODE_ENV === 'test' } = {}) => {
  const email = String(rawEmail || '').trim().toLowerCase();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return {
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Please enter a valid email address.',
    };
  }

  const [localPart, domain] = email.split('@');
  if (!localPart || !domain || localPart.length > 64 || domain.length > 255) {
    return {
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Please enter a valid email address.',
    };
  }

  // Catch obvious typos like gmial.com, gamil.com, gmail.con
  const suggestedDomain = EMAIL_TYPO_SUGGESTIONS[domain];
  if (suggestedDomain) {
    return {
      valid: false,
      code: 'EMAIL_TYPO',
      suggestion: `${localPart}@${suggestedDomain}`,
      message: `This email does not seem to exist. Did you mean ${localPart}@${suggestedDomain}?`,
    };
  }

  // Reject disposable / temporary email services
  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      code: 'DISPOSABLE_EMAIL',
      message: 'Temporary or disposable email addresses are not allowed. Please enter a real email.',
    };
  }

  // Reject obvious fake/placeholder domains outside test environment
  if (!skipDns && RESERVED_FAKE_DOMAINS.has(domain)) {
    return {
      valid: false,
      code: 'EMAIL_NOT_EXIST',
      message: 'This email does not exist. Please enter a real email address (e.g., your Gmail account).',
    };
  }

  // Basic Gmail local-part rules (6-30 chars, allowed characters only)
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    const cleanLocal = localPart.split('+')[0].replace(/\./g, '');
    if (cleanLocal.length < 6 || cleanLocal.length > 30 || !/^[a-z0-9._+-]+$/.test(localPart)) {
      return {
        valid: false,
        code: 'EMAIL_NOT_EXIST',
        message: 'This Gmail address does not exist. Gmail usernames must be 6–30 characters long.',
      };
    }
  }

  if (skipDns) {
    return {
      valid: true,
      email,
      domain,
      isGoogleHosted: domain === 'gmail.com' || domain === 'googlemail.com',
      dnsChecked: false,
    };
  }

  try {
    const mxResult = await resolveMxWithTimeout(domain);
    if (!mxResult.hasMx) {
      return {
        valid: false,
        code: 'EMAIL_NOT_EXIST',
        message: 'This email does not exist (no active mail server found for this domain).',
      };
    }
    return {
      valid: true,
      email,
      domain,
      isGoogleHosted: mxResult.isGoogleHosted,
      dnsChecked: true,
    };
  } catch (err) {
    // Definite non-existent domain codes
    if (
      err?.code === 'ENOTFOUND' ||
      err?.code === 'ENODATA' ||
      err?.code === 'ESERVFAIL' ||
      err?.code === 'EBADNAME'
    ) {
      return {
        valid: false,
        code: 'EMAIL_NOT_EXIST',
        message: 'This email does not exist. Please enter a real email address.',
      };
    }
    // Transient network timeout: don't break real users on slow DNS
    return {
      valid: true,
      email,
      domain,
      isGoogleHosted: domain === 'gmail.com' || domain === 'googlemail.com',
      dnsChecked: false,
    };
  }
};

module.exports = {
  verifyEmailAddress,
  DISPOSABLE_DOMAINS,
  EMAIL_TYPO_SUGGESTIONS,
};
