const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('./auth.controller');
const schema = require('./auth.schema');
const validate = require('../../middlewares/validate');
const authenticate = require('../../middlewares/authenticate');
const h = require('../../utils/asyncHandler');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' } },
});

router.post('/login', limiter, validate({ body: schema.login }), h(c.login));
router.get('/me', authenticate, h(c.me));
router.post('/logout', authenticate, c.logout);
module.exports = router;
