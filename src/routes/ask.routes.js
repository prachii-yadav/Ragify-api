const { Router } = require('express');
const { ask, history } = require('../controllers/ask.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { getAskRateLimiter } = require('../middleware/rateLimiter.middleware');

const router = Router();

router.use(authMiddleware);
router.post('/', getAskRateLimiter(), ask);
router.get('/history', history);

module.exports = router;
