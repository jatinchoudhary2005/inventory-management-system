const router = require('express').Router();
const c = require('../controllers/issueController');

router.route('/').get(c.getIssues).post(c.createIssue);

module.exports = router;
