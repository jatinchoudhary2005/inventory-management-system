/**
 * Central place for ALL stock changes.
 *
 * Every module (purchase, stock in/out, issue, return) calls changeStock().
 * That guarantees: (1) stock never goes negative, (2) a history record is always
 * written, (3) notifications are generated in one consistent way.
 *
 * Consistency strategy (works on standalone MongoDB, no replica set needed):
 *   - Each stock change is an atomic MongoDB update (findOneAndUpdate with $inc).
 *   - A list of applied changes is kept; if a later step fails, rollbackStock()
 *     reverses them and removes their history records.
 */
const Product = require('../models/Product');
const StockHistory = require('../models/StockHistory');
const Notification = require('../models/Notification');
const ApiError = require('./ApiError');

// Generates the next sequential code, e.g. nextCode(Model, 'issueId', 'ISS-', 4) -> ISS-0007
const nextCode = async (Model, field, prefix, pad = 4) => {
  const last = await Model.findOne({ [field]: new RegExp(`^${prefix}`) })
    .sort({ [field]: -1 })
    .select(field)
    .lean();
  const lastNumber = last ? parseInt(String(last[field]).slice(prefix.length).replace(/\D/g, ''), 10) || 0 : 0;
  return `${prefix}${String(lastNumber + 1).padStart(pad, '0')}`;
};

// Writes one inventory history record.
const recordHistory = async ({ product, type, quantity, previousStock, newStock, reference = '', reason = '', notes = '', date }) => {
  const transactionId = await nextCode(StockHistory, 'transactionId', 'TXN-', 6);
  return StockHistory.create({
    transactionId,
    product,
    type,
    quantity,
    previousStock,
    newStock,
    reference,
    reason,
    notes,
    date: date || new Date(),
  });
};

/**
 * Changes a product's stock by `delta` (positive = add, negative = remove).
 * `applied` is an array the caller passes in so changes can be rolled back.
 */
const changeStock = async ({ productId, delta, type, reference, reason, notes, date, applied = [] }) => {
  if (!Number.isFinite(delta) || delta === 0) throw new ApiError(400, 'Quantity must be greater than zero');

  // For removals, the filter also checks there is enough stock (atomic check + update).
  const filter = { _id: productId };
  if (delta < 0) filter.quantity = { $gte: -delta };

  const before = await Product.findOneAndUpdate(filter, { $inc: { quantity: delta } }, { new: false });

  if (!before) {
    const exists = await Product.findById(productId).select('name quantity unit');
    if (!exists) throw new ApiError(404, 'Product not found');
    throw new ApiError(400, `Insufficient stock for "${exists.name}". Available: ${exists.quantity}, requested: ${-delta}`);
  }

  const previousStock = before.quantity;
  const newStock = previousStock + delta;

  try {
    const history = await recordHistory({
      product: productId,
      type,
      quantity: Math.abs(delta),
      previousStock,
      newStock,
      reference,
      reason,
      notes,
      date,
    });
    applied.push({ productId, delta, historyId: history._id });
    return { history, previousStock, newStock };
  } catch (err) {
    // History failed -> undo this single stock change
    await Product.updateOne({ _id: productId }, { $inc: { quantity: -delta } });
    throw err;
  }
};

// Reverses every change in `applied` (used when a multi-step operation fails halfway).
const rollbackStock = async (applied = []) => {
  for (const change of [...applied].reverse()) {
    try {
      await Product.updateOne({ _id: change.productId }, { $inc: { quantity: -change.delta } });
      await StockHistory.deleteOne({ _id: change.historyId });
    } catch (e) {
      console.error('Rollback failed for product', change.productId, e.message);
    }
  }
};

const createNotification = (type, message, product = null) => Notification.create({ type, message, product });

/**
 * After stock changes, make sure low-stock / out-of-stock notifications are correct.
 * - Only ONE unread low/out notification per product (no duplicates).
 * - When stock recovers, old unread low/out notifications are marked as read.
 */
const refreshStockAlerts = async (productIds = []) => {
  const ids = [...new Set(productIds.map(String))];
  for (const id of ids) {
    const p = await Product.findById(id).select('name quantity minStock unit');
    if (!p) continue;

    const markRead = (type) => Notification.updateMany({ product: id, type, isRead: false }, { isRead: true });
    const ensureUnread = async (type, message) => {
      const exists = await Notification.exists({ product: id, type, isRead: false });
      if (!exists) await createNotification(type, message, id);
    };

    if (p.quantity <= 0) {
      await markRead('low_stock');
      await ensureUnread('out_of_stock', `Product "${p.name}" is out of stock`);
    } else if (p.quantity <= p.minStock) {
      await markRead('out_of_stock');
      await ensureUnread('low_stock', `Product "${p.name}" is low in stock (${p.quantity} ${p.unit || 'left'} remaining, minimum ${p.minStock})`);
    } else {
      await markRead('low_stock');
      await markRead('out_of_stock');
    }
  }
};

module.exports = { nextCode, recordHistory, changeStock, rollbackStock, createNotification, refreshStockAlerts };
