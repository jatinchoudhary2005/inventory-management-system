const router = require('express').Router();
const c = require('../controllers/settingController');

router.route('/').get(c.getSettings).put(c.updateSettings);

module.exports = router;
