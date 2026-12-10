const router = require('express').Router();
const c = require('../controllers/notificationController');
const validateObjectId = require('../middleware/validateId');

router.param('id', validateObjectId);
router.get('/', c.getNotifications);
// "read-all" must be declared before "/:id/read"
router.put('/read-all', c.markAllRead);
router.put('/:id/read', c.markRead);

module.exports = router;
