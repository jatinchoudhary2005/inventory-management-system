const router = require('express').Router();
const c = require('../controllers/vendorController');
const validateObjectId = require('../middleware/validateId');

router.param('id', validateObjectId);
router.route('/').get(c.getVendors).post(c.createVendor);
router.route('/:id').get(c.getVendor).put(c.updateVendor).delete(c.deleteVendor);

module.exports = router;
