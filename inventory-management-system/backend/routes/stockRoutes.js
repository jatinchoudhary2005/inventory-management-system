const router = require('express').Router();
const c = require('../controllers/stockController');

router.post('/in', c.stockIn);
router.post('/out', c.stockOut);

module.exports = router;
