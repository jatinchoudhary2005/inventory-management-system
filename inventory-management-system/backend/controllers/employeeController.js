const Employee = require('../models/Employee');
const ApiError = require('../utils/ApiError');
const { asyncHandler, escapeRegex, sendSuccess } = require('../utils/helpers');

// GET /api/employees?search=&role=&status=
exports.getEmployees = asyncHandler(async (req, res) => {
  const { search, role, status } = req.query;
  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { employeeId: rx }, { email: rx }, { department: rx }];
  }
  if (role) filter.role = role;
  if (status) filter.status = status;
  const employees = await Employee.find(filter).sort({ name: 1 });
  sendSuccess(res, employees);
});

// POST /api/employees
exports.createEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.create(req.body);
  sendSuccess(res, employee, 'Employee added successfully', 201);
});

// PUT /api/employees/:id
exports.updateEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findById(req.params.id);
  if (!employee) throw new ApiError(404, 'Employee not found');
  employee.set(req.body);
  await employee.save();
  sendSuccess(res, employee, 'Employee updated successfully');
});

// DELETE /api/employees/:id
exports.deleteEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findByIdAndDelete(req.params.id);
  if (!employee) throw new ApiError(404, 'Employee not found');
  sendSuccess(res, null, 'Employee deleted successfully');
});
