const router = require('express').Router();
const c = require('../controllers/reportController');

router.get('/stock', c.stockReport);
router.get('/purchases', c.purchaseReport);
router.get('/stock-in', c.stockInReport);
router.get('/issues', c.issueReport);
router.get('/returns', c.returnReport);
router.get('/vendors', c.vendorReport);
router.get('/low-stock', c.lowStockReport);

module.exports = router;
