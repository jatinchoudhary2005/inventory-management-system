const IssueItem = require('../models/IssueItem');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { asyncHandler, getPagination, paginationMeta, escapeRegex, isValidId, dateRangeFilter, sendSuccess } = require('../utils/helpers');
const { nextCode, changeStock, rollbackStock, createNotification, refreshStockAlerts } = require('../utils/stock');

// GET /api/issues?status=&search=&from=&to=&product=&page=&limit=
exports.getIssues = asyncHandler(async (req, res) => {
  const { status, search, from, to, product } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};
  if (status === 'Pending') filter.status = { $in: ['Issued', 'Partially Returned'] }; // not fully returned
  else if (status) filter.status = status;
  if (isValidId(product)) filter.product = product;
  const range = dateRangeFilter(from, to);
  if (range) filter.issueDate = range;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ issueId: rx }, { issuedTo: rx }, { department: rx }];
  }

  const [issues, total] = await Promise.all([
    IssueItem.find(filter).populate('product', 'name sku unit').sort({ issueDate: -1, createdAt: -1 }).skip(skip).limit(limit),
    IssueItem.countDocuments(filter),
  ]);
  sendSuccess(res, issues, 'Issues fetched', 200, { pagination: paginationMeta(page, limit, total) });
});

// POST /api/issues
exports.createIssue = asyncHandler(async (req, res) => {
  const { product, issuedTo, department, issueDate, expectedReturnDate, purpose, notes } = req.body;
  const quantity = Number(req.body.quantity);

  const productDoc = isValidId(product) ? await Product.findById(product) : null;
  if (!productDoc) throw new ApiError(400, 'Please select a valid product');
  if (!Number.isInteger(quantity) || quantity <= 0) throw new ApiError(400, 'Quantity must be a whole number greater than zero');
  if (!issuedTo || !String(issuedTo).trim()) throw new ApiError(400, 'Issued To is required');
  if (quantity > productDoc.quantity) {
    throw new ApiError(400, `Insufficient stock. Available: ${productDoc.quantity}, requested: ${quantity}`);
  }
  if (expectedReturnDate && issueDate && new Date(expectedReturnDate) < new Date(issueDate)) {
    throw new ApiError(400, 'Expected return date cannot be before the issue date');
  }

  const issueId = await nextCode(IssueItem, 'issueId', 'ISS-', 4);
  const issue = await IssueItem.create({
    issueId,
    product,
    quantity,
    issuedTo,
    department,
    issueDate: issueDate || new Date(),
    expectedReturnDate: expectedReturnDate || null,
    purpose,
    notes,
  });

  const applied = [];
  try {
    await changeStock({
      productId: product,
      delta: -quantity,
      type: 'Issue',
      reference: issueId,
      notes: `Issued to ${issuedTo}${department ? ` (${department})` : ''}`,
      date: issue.issueDate,
      applied,
    });
  } catch (err) {
    await rollbackStock(applied);
    await issue.deleteOne();
    throw err;
  }

  await createNotification('issue', `${quantity} x "${productDoc.name}" issued to ${issuedTo} (${issueId})`, product);
  await refreshStockAlerts([product]);

  const saved = await IssueItem.findById(issue._id).populate('product', 'name sku unit');
  sendSuccess(res, saved, `Items issued successfully (${issueId})`, 201);
});
