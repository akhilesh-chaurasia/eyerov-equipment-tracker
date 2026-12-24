const logger = require('../config/logger');

module.exports = (err, req, res, next) => {
  const error = err || {};
  let status = error.status || 500;
  let code = error.code && error.status ? error.code : status === 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST';
  let message = status === 500 ? 'Something went wrong.' : error.message;

  if (error.name === 'CastError') {
    status = 404;
    code = 'NOT_FOUND';
    message = 'Resource not found.';
  } else if (error.name === 'ValidationError') {
    status = 400;
    code = 'VALIDATION_ERROR';
    message = 'Please check the submitted data.';
  } else if (error.code === 11000) {
    status = 409;
    code = 'CONFLICT';
    message = 'A record with that value already exists.';
  }

  if (status >= 500) logger.error({ err: error }, 'Request failed');
  res.status(status).json({
    success: false,
    error: {
      code,
      message,
      details: error.details,
    },
  });
};
