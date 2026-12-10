const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { asyncHandler, isValidId, sendSuccess } = require('../utils/helpers');
const { changeStock, refreshStockAlerts } = require('../utils/stock');

// Shared validation for Stock In / Stock Out
const parseBody = async (body) => {
  const quantity = Number(body.quantity);
  if (!isValidId(body.product) || !(await Product.exists({ _id: body.product }))) throw new ApiError(400, 'Please select a valid product');
  if (!Number.isInteger(quantity) || quantity <= 0) throw new ApiError(400, 'Quantity must be a whole number greater than zero');
  return quantity;
};

const makeHandler = (type, direction, prefix) =>
  asyncHandler(async (req, res) => {
    const quantity = await parseBody(req.body);
    const { product, date, reference, reason, notes } = req.body;

    const { history, newStock } = await changeStock({
      productId: product,
      delta: direction * quantity,
      type,
      reference: reference || `${prefix}-${Date.now().toString().slice(-6)}`,
      reason,
      notes,
      date: date || new Date(),
    });
    await refreshStockAlerts([product]);

    const saved = await history.populate('product', 'name sku unit');
    sendSuccess(res, { history: saved, newStock }, `${type} recorded. New stock: ${newStock}`, 201);
  });

// POST /api/stock/in   (adds stock)
exports.stockIn = makeHandler('Stock In', 1, 'SIN');
// POST /api/stock/out  (removes stock, e.g. damaged / consumed items)
exports.stockOut = makeHandler('Stock Out', -1, 'SOUT');
