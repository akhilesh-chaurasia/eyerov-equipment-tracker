const logger = require('../config/logger');

module.exports = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => logger.info(
    { method: req.method, url: req.originalUrl, status: res.statusCode, ms: Date.now() - start },
  ));
  next();
};
