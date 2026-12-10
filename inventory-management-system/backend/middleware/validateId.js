const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

// Used with router.param('id', validateObjectId) to reject malformed MongoDB IDs early.
const validateObjectId = (req, res, next, id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError(400, 'Invalid record ID'));
  }
  next();
};

module.exports = validateObjectId;
