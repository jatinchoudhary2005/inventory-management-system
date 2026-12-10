const mongoose = require('mongoose');

// Employee records only. There are NO passwords here because the app has no login.
const employeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Employee name is required'], trim: true },
    employeeId: { type: String, required: [true, 'Employee ID is required'], unique: true, uppercase: true, trim: true },
    email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true },
    department: { type: String, trim: true, default: '' },
    designation: { type: String, trim: true, default: '' },
    role: { type: String, enum: ['Admin', 'Store Manager', 'Staff'], default: 'Staff' },
    phone: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Employee', employeeSchema);
