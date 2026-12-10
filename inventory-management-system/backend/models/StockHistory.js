const mongoose = require('mongoose');

// Every change to a product's stock creates one StockHistory document (an audit trail).
const stockHistorySchema = new mongoose.Schema(
  {
    transactionId: { type: String, required: true, unique: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    type: { type: String, enum: ['Purchase', 'Stock In', 'Stock Out', 'Issue', 'Return'], required: true },
    quantity: { type: Number, required: true },
    previousStock: { type: Number, required: true },
    newStock: { type: Number, required: true },
    reference: { type: String, trim: true, default: '' },
    reason: { type: String, trim: true, default: '' },
    date: { type: Date, required: true, default: Date.now },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

stockHistorySchema.index({ product: 1, date: -1 });
stockHistorySchema.index({ type: 1 });
stockHistorySchema.index({ date: -1 });

module.exports = mongoose.model('StockHistory', stockHistorySchema);
