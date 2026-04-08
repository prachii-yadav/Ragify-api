const { Router } = require('express');
const { listDocs } = require('../controllers/docs.controller');

const router = Router();

router.get('/', listDocs);

module.exports = router;
