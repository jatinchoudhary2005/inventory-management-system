const mongoose = require('mongoose');

// Wraps async route handlers so errors go to the central error handler.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Reads ?page= and ?limit= from the query string.
const getPagination = (query, defaultLimit = 10) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), 1000);
  return { page, limit, skip: (page - 1) * limit };
};

const paginationMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.max(Math.ceil(total / limit), 1),
});

// Makes user text safe to use inside a MongoDB regex.
const escapeRegex = (text = '') => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidId = (id) => !!id && mongoose.Types.ObjectId.isValid(id);

// Builds { field: { $gte: from, $lte: end-of-to-day } } from ?from= and ?to=
const dateRangeFilter = (from, to) => {
  const range = {};
  if (from) {
    const d = new Date(from);
    if (!isNaN(d)) range.$gte = d;
  }
  if (to) {
    const d = new Date(to);
    if (!isNaN(d)) {
      d.setHours(23, 59, 59, 999);
      range.$lte = d;
    }
  }
  return Object.keys(range).length ? range : null;
};

// Consistent success response.
const sendSuccess = (res, data, message = 'Success', status = 200, extra = {}) =>
  res.status(status).json({ success: true, message, data, ...extra });

module.exports = {
  asyncHandler,
  getPagination,
  paginationMeta,
  escapeRegex,
  isValidId,
  dateRangeFilter,
  sendSuccess,
};
