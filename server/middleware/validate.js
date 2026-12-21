const AppError = require('../utils/AppError');

const validateBody = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    return next(new AppError(details[0]?.message || 'Validation failed', 400, details));
  }
  req.validatedBody = result.data;
  next();
};

module.exports = {
  validateBody,
};
