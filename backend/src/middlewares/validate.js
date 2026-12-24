const AppError = require('../utils/AppError');

// validate({ body, params, query }) puts the parsed values on req.valid
module.exports = (schemas) => (req, res, next) => {
  req.valid = {};
  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      // A malformed id cannot match a record, so it is a 404.
      if (part === 'params') return next(new AppError(404, 'NOT_FOUND', 'Resource not found.'));
      return next(new AppError(400, 'VALIDATION_ERROR', 'Please check the submitted data.',
        result.error.flatten().fieldErrors));
    }
    req.valid[part] = result.data;
  }
  next();
};
