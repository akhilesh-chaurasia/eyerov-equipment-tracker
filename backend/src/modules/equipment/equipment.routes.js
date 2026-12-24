const router = require('express').Router();
const c = require('./equipment.controller');
const s = require('./equipment.schema');
const validate = require('../../middlewares/validate');
const authenticate = require('../../middlewares/authenticate');
const h = require('../../utils/asyncHandler');

router.use(authenticate);
router.get('/', validate({ query: s.list }), h(c.list));
router.get('/stats', h(c.stats));
router.get('/:id', validate({ params: s.params }), h(c.get));
router.post('/', validate({ body: s.create }), h(c.create));
router.patch('/:id', validate({ params: s.params, body: s.update }), h(c.update));
router.delete('/:id', validate({ params: s.params }), h(c.remove));
module.exports = router;
