const router = require('express').Router();
const c = require('../controllers/purchaseController');
const validateObjectId = require('../middleware/validateId');

router.param('id', validateObjectId);
router.route('/').get(c.getPurchases).post(c.createPurchase);
router.get('/:id', c.getPurchase);

module.exports = router;
