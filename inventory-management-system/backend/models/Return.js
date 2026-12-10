const mongoose = require('mongoose');

const returnSchema = new mongoose.Schema(
  {
    returnId: { type: String, required: true, unique: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    issue: { type: mongoose.Schema.Types.ObjectId, ref: 'IssueItem', required: [true, 'Related issue is required'] },
    returnedBy: { type: String, required: [true, 'Returned By is required'], trim: true },
    returnDate: { type: Date, required: true, default: Date.now },
    quantity: { type: Number, required: true, min: [1, 'Quantity must be at least 1'] },
    condition: { type: String, enum: ['Good', 'Damaged', 'Needs Repair'], required: true, default: 'Good' },
    // Restocked = added back to usable stock (Good only). Not Restocked = damaged / needs repair.
    status: { type: String, enum: ['Restocked', 'Not Restocked'], required: true },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

returnSchema.index({ issue: 1 });
returnSchema.index({ returnDate: -1 });

module.exports = mongoose.model('Return', returnSchema);
