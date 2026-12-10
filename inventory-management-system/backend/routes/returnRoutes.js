const router = require('express').Router();
const c = require('../controllers/returnController');

router.route('/').get(c.getReturns).post(c.createReturn);

module.exports = router;
