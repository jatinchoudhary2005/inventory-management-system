const router = require('express').Router();
const c = require('../controllers/dashboardController');

router.get('/stats', c.getStats);
router.get('/charts', c.getCharts);
router.get('/recent-transactions', c.getRecent);
router.get('/alerts', c.getAlerts);

module.exports = router;
