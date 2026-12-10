const router = require('express').Router();
const c = require('../controllers/employeeController');
const validateObjectId = require('../middleware/validateId');

router.param('id', validateObjectId);
router.route('/').get(c.getEmployees).post(c.createEmployee);
router.route('/:id').put(c.updateEmployee).delete(c.deleteEmployee);

module.exports = router;
