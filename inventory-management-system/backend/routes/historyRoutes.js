const router = require('express').Router();
const c = require('../controllers/historyController');

router.get('/', c.getStockHistory);

module.exports = router;
