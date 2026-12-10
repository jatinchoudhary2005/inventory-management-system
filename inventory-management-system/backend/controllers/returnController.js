const Return = require('../models/Return');
const IssueItem = require('../models/IssueItem');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { asyncHandler, getPagination, paginationMeta, escapeRegex, isValidId, dateRangeFilter, sendSuccess } = require('../utils/helpers');
const { nextCode, changeStock, rollbackStock, recordHistory, createNotification, refreshStockAlerts } = require('../utils/stock');

// GET /api/returns?search=&condition=&from=&to=&page=&limit=
exports.getReturns = asyncHandler(async (req, res) => {
  const { search, condition, from, to } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};
  if (condition) filter.condition = condition;
  const range = dateRangeFilter(from, to);
  if (range) filter.returnDate = range;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ returnId: rx }, { returnedBy: rx }];
  }

  const [returns, total] = await Promise.all([
    Return.find(filter)
      .populate('product', 'name sku unit')
      .populate('issue', 'issueId issuedTo quantity')
      .sort({ returnDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Return.countDocuments(filter),
  ]);
  sendSuccess(res, returns, 'Returns fetched', 200, { pagination: paginationMeta(page, limit, total) });
});

// POST /api/returns   body: { issue, quantity, condition, returnedBy, returnDate, notes }
exports.createReturn = asyncHandler(async (req, res) => {
  const { issue: issueId, condition = 'Good', returnedBy, returnDate, notes } = req.body;
  const quantity = Number(req.body.quantity);

  if (!['Good', 'Damaged', 'Needs Repair'].includes(condition)) throw new ApiError(400, 'Invalid condition');
  if (!Number.isInteger(quantity) || quantity <= 0) throw new ApiError(400, 'Quantity must be a whole number greater than zero');

  const issue = isValidId(issueId) ? await IssueItem.findById(issueId).populate('product', 'name') : null;
  if (!issue) throw new ApiError(400, 'Please select a valid issue record');

  const outstanding = issue.quantity - issue.returnedQuantity;
  if (quantity > outstanding) {
    throw new ApiError(400, `Cannot return ${quantity}. Only ${outstanding} item(s) are still outstanding for ${issue.issueId}`);
  }

  // Step 1: atomically reserve the quantity on the issue (blocks over-returning even with two clicks).
  const updatedIssue = await IssueItem.findOneAndUpdate(
    { _id: issue._id, $expr: { $lte: [{ $add: ['$returnedQuantity', quantity] }, '$quantity'] } },
    { $inc: { returnedQuantity: quantity } },
    { new: true }
  );
  if (!updatedIssue) throw new ApiError(400, 'Return quantity exceeds the outstanding quantity');

  const undoIssue = () => IssueItem.updateOne({ _id: issue._id }, { $inc: { returnedQuantity: -quantity } });

  const returnId = await nextCode(Return, 'returnId', 'RET-', 4);
  let returnDoc;
  const applied = [];
  try {
    // Step 2: save the return record
    returnDoc = await Return.create({
      returnId,
      product: issue.product._id,
      issue: issue._id,
      returnedBy: returnedBy || issue.issuedTo,
      returnDate: returnDate || new Date(),
      quantity,
      condition,
      status: condition === 'Good' ? 'Restocked' : 'Not Restocked',
      notes,
    });

    // Step 3: stock changes ONLY for Good items. Damaged / Needs Repair items are logged but not restocked.
    if (condition === 'Good') {
      await changeStock({
        productId: issue.product._id,
        delta: quantity,
        type: 'Return',
        reference: returnId,
        notes: `Returned against ${issue.issueId} (Good condition)`,
        date: returnDoc.returnDate,
        applied,
      });
    } else {
      const p = await Product.findById(issue.product._id).select('quantity');
      const h = await recordHistory({
        product: issue.product._id,
        type: 'Return',
        quantity,
        previousStock: p.quantity,
        newStock: p.quantity, // unchanged: item is not usable stock
        reference: returnId,
        notes: `Returned against ${issue.issueId} (${condition}) - NOT added to usable stock`,
        date: returnDoc.returnDate,
      });
      applied.push({ productId: issue.product._id, delta: 0, historyId: h._id });
    }
  } catch (err) {
    await rollbackStock(applied);
    if (returnDoc) await returnDoc.deleteOne();
    await undoIssue();
    throw err;
  }

  // Step 4: update issue status
  updatedIssue.status = updatedIssue.returnedQuantity >= updatedIssue.quantity ? 'Returned' : 'Partially Returned';
  await updatedIssue.save();

  await createNotification(
    'return',
    `${quantity} x "${issue.product.name}" returned by ${returnDoc.returnedBy} (${condition}) - ${returnId}`,
    issue.product._id
  );
  await refreshStockAlerts([issue.product._id]);

  const saved = await Return.findById(returnDoc._id).populate('product', 'name sku unit').populate('issue', 'issueId issuedTo quantity');
  sendSuccess(res, saved, condition === 'Good' ? 'Return recorded and stock updated' : 'Return recorded (not added to usable stock)', 201);
});
