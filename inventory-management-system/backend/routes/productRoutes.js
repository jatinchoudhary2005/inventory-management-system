const router = require('express').Router();
const c = require('../controllers/productController');
const validateObjectId = require('../middleware/validateId');

router.param('id', validateObjectId);
router.route('/').get(c.getProducts).post(c.createProduct);
router.route('/:id').get(c.getProduct).put(c.updateProduct).delete(c.deleteProduct);

module.exports = router;
