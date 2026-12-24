const AppError = require('../utils/AppError');
const { verifyToken } = require('../modules/auth/auth.service');

module.exports = (req, res, next) => {
  try {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer') throw new Error();
    req.userId = verifyToken(token).sub;
    next();
  } catch {
    next(new AppError(401, 'UNAUTHORIZED', 'Please sign in again.'));
  }
};
