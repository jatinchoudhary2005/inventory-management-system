const mongoose = require('mongoose');

const issueItemSchema = new mongoose.Schema(
  {
    issueId: { type: String, required: true, unique: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: [true, 'Product is required'] },
    quantity: { type: Number, required: true, min: [1, 'Quantity must be at least 1'] },
    returnedQuantity: { type: Number, default: 0, min: 0 },
    issuedTo: { type: String, required: [true, 'Issued To is required'], trim: true },
    department: { type: String, trim: true, default: '' },
    issueDate: { type: Date, required: true, default: Date.now },
    expectedReturnDate: { type: Date, default: null },
    purpose: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['Issued', 'Partially Returned', 'Returned'], default: 'Issued' },
  },
  { timestamps: true }
);

issueItemSchema.index({ product: 1 });
issueItemSchema.index({ status: 1 });
issueItemSchema.index({ issueDate: -1 });

module.exports = mongoose.model('IssueItem', issueItemSchema);
