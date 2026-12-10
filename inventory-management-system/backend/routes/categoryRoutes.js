const router = require('express').Router();
const c = require('../controllers/categoryController');
const validateObjectId = require('../middleware/validateId');

router.param('id', validateObjectId);
router.route('/').get(c.getCategories).post(c.createCategory);
router.route('/:id').put(c.updateCategory).delete(c.deleteCategory);

module.exports = router;
