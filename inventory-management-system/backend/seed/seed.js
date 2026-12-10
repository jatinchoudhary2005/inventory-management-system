/**
 * Demo data seeder.   Run with:  npm run seed
 *
 * SAFE TO RE-RUN: it first clears the inventory collections, then inserts fresh data,
 * so you never get duplicate records.
 *
 * HOW DATA STAYS CONSISTENT:
 * Instead of typing random stock numbers, we SIMULATE six months of real activity
 * (purchases, stock in, issues, returns, write-offs) in date order. Every event changes
 * a running stock counter and writes a history record with previousStock / newStock.
 * At the end, each product's quantity = the result of that simulation, so
 * Product.quantity always matches the Inventory History.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const Category = require('../models/Category');
const Vendor = require('../models/Vendor');
const Product = require('../models/Product');
const Purchase = require('../models/Purchase');
const IssueItem = require('../models/IssueItem');
const Return = require('../models/Return');
const StockHistory = require('../models/StockHistory');
const Notification = require('../models/Notification');
const Employee = require('../models/Employee');
const Setting = require('../models/Setting');

// ---------- tiny deterministic random generator (same data on every run) ----------
let seedValue = 20260101;
const rand = () => {
  seedValue = (seedValue * 1664525 + 1013904223) % 4294967296;
  return seedValue / 4294967296;
};
const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const NOW = new Date();
const daysAgo = (n, hour = 11) => {
  const d = new Date(NOW);
  d.setDate(d.getDate() - n);
  d.setHours(hour, randInt(0, 59), 0, 0);
  return d;
};

// ---------- static data ----------
const categoriesData = [
  { name: 'Laptops & Computers', description: 'Laptops, desktops and accessories' },
  { name: 'Keyboards & Mouse', description: 'Input devices and peripherals' },
  { name: 'Monitors & Displays', description: 'LED monitors and display units' },
  { name: 'Printers & Scanners', description: 'Printers, scanners and consumables' },
  { name: 'Office Furniture', description: 'Chairs, desks and storage' },
  { name: 'Networking Equipment', description: 'Routers, switches and cables' },
  { name: 'Stationery', description: 'Paper, pens and daily office supplies' },
  { name: 'Projectors & AV', description: 'Projectors, screens and audio-visual gear' },
];

const vendorsData = [
  { name: 'Sharma Computers', contactPerson: 'Rohan Sharma', email: 'sales@sharmacomputers.in', phone: '9810012345', address: 'Nehru Place, New Delhi 110019', companyName: 'Sharma Computers Pvt. Ltd.', gstNumber: '07AABCS1234F1Z5' },
  { name: 'Mumbai Tech Distributors', contactPerson: 'Neha Kulkarni', email: 'orders@mumbaitech.in', phone: '9820023456', address: 'Lamington Road, Mumbai 400007', companyName: 'Mumbai Tech Distributors LLP', gstNumber: '27AAECM5678K1Z2' },
  { name: 'Bengaluru IT Hub', contactPerson: 'Karthik Reddy', email: 'karthik@bengaluruithub.in', phone: '9845034567', address: 'SP Road, Bengaluru 560002', companyName: 'Bengaluru IT Hub Pvt. Ltd.', gstNumber: '29AAFCB9012L1Z8' },
  { name: 'Chennai Peripherals', contactPerson: 'Suresh Iyer', email: 'suresh@chennaiperipherals.in', phone: '9840045678', address: 'Ritchie Street, Chennai 600002', companyName: 'Chennai Peripherals Co.', gstNumber: '33AAGCC3456M1Z4' },
  { name: 'Delhi Display House', contactPerson: 'Amit Kumar', email: 'amit@delhidisplay.in', phone: '9811056789', address: 'Karol Bagh, New Delhi 110005', companyName: 'Delhi Display House', gstNumber: '07AAHCD7890N1Z6' },
  { name: 'Pune Print Solutions', contactPerson: 'Priya Deshmukh', email: 'priya@puneprint.in', phone: '9822067890', address: 'FC Road, Pune 411004', companyName: 'Pune Print Solutions Pvt. Ltd.', gstNumber: '27AAICP2345P1Z1' },
  { name: 'Hyderabad Office Interiors', contactPerson: 'Venkat Rao', email: 'venkat@hydoffice.in', phone: '9848078901', address: 'Begumpet, Hyderabad 500016', companyName: 'Hyderabad Office Interiors', gstNumber: '36AAJCH6789Q1Z3' },
  { name: 'Kolkata Network Systems', contactPerson: 'Sourav Banerjee', email: 'sourav@kolkatanet.in', phone: '9830089012', address: 'Salt Lake Sector V, Kolkata 700091', companyName: 'Kolkata Network Systems Pvt. Ltd.', gstNumber: '19AAKCK1234R1Z7' },
  { name: 'Ahmedabad Stationers', contactPerson: 'Jignesh Patel', email: 'jignesh@ahmstationers.in', phone: '9825090123', address: 'Ashram Road, Ahmedabad 380009', companyName: 'Ahmedabad Stationers', gstNumber: '24AALCA5678S1Z9' },
  { name: 'Jaipur AV Traders', contactPerson: 'Manish Agarwal', email: 'manish@jaipurav.in', phone: '9829001234', address: 'MI Road, Jaipur 302001', companyName: 'Jaipur AV Traders', gstNumber: '08AAMCJ9012T1Z0' },
];

// cat = index in categoriesData, ven = index in vendorsData
const productsData = [
  // Laptops & Computers
  { name: 'Dell Inspiron 15 Laptop', sku: 'LAP-DEL-001', cat: 0, brand: 'Dell', unit: 'Piece', pp: 48000, sp: 55000, min: 5, ven: 0, loc: 'Rack A1' },
  { name: 'HP Pavilion 14 Laptop', sku: 'LAP-HP-002', cat: 0, brand: 'HP', unit: 'Piece', pp: 52000, sp: 59000, min: 5, ven: 1, loc: 'Rack A1' },
  { name: 'Lenovo ThinkPad E14', sku: 'LAP-LEN-003', cat: 0, brand: 'Lenovo', unit: 'Piece', pp: 62000, sp: 70000, min: 4, ven: 2, loc: 'Rack A2' },
  { name: 'Acer Aspire 5 Laptop', sku: 'LAP-ACE-004', cat: 0, brand: 'Acer', unit: 'Piece', pp: 38000, sp: 44000, min: 5, ven: 0, loc: 'Rack A2' },
  // Keyboards & Mouse
  { name: 'Logitech K380 Bluetooth Keyboard', sku: 'KEY-LOG-005', cat: 1, brand: 'Logitech', unit: 'Piece', pp: 2200, sp: 2799, min: 10, ven: 3, loc: 'Rack B1' },
  { name: 'Dell KB216 Wired Keyboard', sku: 'KEY-DEL-006', cat: 1, brand: 'Dell', unit: 'Piece', pp: 650, sp: 899, min: 15, ven: 3, loc: 'Rack B1' },
  { name: 'Logitech M221 Wireless Mouse', sku: 'MOU-LOG-007', cat: 1, brand: 'Logitech', unit: 'Piece', pp: 550, sp: 795, min: 15, ven: 3, loc: 'Rack B2' },
  { name: 'HP X1000 Wired Mouse', sku: 'MOU-HP-008', cat: 1, brand: 'HP', unit: 'Piece', pp: 320, sp: 499, min: 20, ven: 0, loc: 'Rack B2' },
  { name: 'Logitech C270 HD Webcam', sku: 'WEB-LOG-009', cat: 1, brand: 'Logitech', unit: 'Piece', pp: 1800, sp: 2495, min: 8, ven: 3, loc: 'Rack B3' },
  // Monitors
  { name: 'Dell 24" P2422H Monitor', sku: 'MON-DEL-010', cat: 2, brand: 'Dell', unit: 'Piece', pp: 13500, sp: 16500, min: 6, ven: 4, loc: 'Rack C1' },
  { name: 'LG 22" 22MP48 Monitor', sku: 'MON-LG-011', cat: 2, brand: 'LG', unit: 'Piece', pp: 8200, sp: 9990, min: 6, ven: 4, loc: 'Rack C1' },
  { name: 'Samsung 27" Curved Monitor', sku: 'MON-SAM-012', cat: 2, brand: 'Samsung', unit: 'Piece', pp: 15500, sp: 18999, min: 4, ven: 4, loc: 'Rack C2' },
  { name: 'HP 24mh Full HD Monitor', sku: 'MON-HP-013', cat: 2, brand: 'HP', unit: 'Piece', pp: 11000, sp: 13500, min: 5, ven: 1, loc: 'Rack C2' },
  // Printers & Scanners
  { name: 'HP LaserJet Pro M126nw', sku: 'PRN-HP-014', cat: 3, brand: 'HP', unit: 'Piece', pp: 17500, sp: 21000, min: 3, ven: 5, loc: 'Rack D1' },
  { name: 'Canon PIXMA G3000 Ink Tank', sku: 'PRN-CAN-015', cat: 3, brand: 'Canon', unit: 'Piece', pp: 13200, sp: 15999, min: 3, ven: 5, loc: 'Rack D1' },
  { name: 'Epson L3250 Ink Tank Printer', sku: 'PRN-EPS-016', cat: 3, brand: 'Epson', unit: 'Piece', pp: 12800, sp: 15499, min: 3, ven: 5, loc: 'Rack D2' },
  { name: 'HP 88A Toner Cartridge', sku: 'TON-HP-017', cat: 3, brand: 'HP', unit: 'Piece', pp: 3200, sp: 3999, min: 8, ven: 5, loc: 'Rack D3' },
  // Office Furniture
  { name: 'Ergonomic Mesh Office Chair', sku: 'CHR-ERG-018', cat: 4, brand: 'Featherlite', unit: 'Piece', pp: 6800, sp: 8999, min: 6, ven: 6, loc: 'Warehouse F1' },
  { name: 'Executive High-Back Chair', sku: 'CHR-EXE-019', cat: 4, brand: 'Godrej Interio', unit: 'Piece', pp: 11500, sp: 14500, min: 4, ven: 6, loc: 'Warehouse F1' },
  { name: 'Office Desk 4 ft', sku: 'DSK-OFF-020', cat: 4, brand: 'Godrej Interio', unit: 'Piece', pp: 7200, sp: 9500, min: 5, ven: 6, loc: 'Warehouse F2' },
  { name: 'Height Adjustable Standing Desk', sku: 'DSK-STD-021', cat: 4, brand: 'Featherlite', unit: 'Piece', pp: 18500, sp: 23999, min: 3, ven: 6, loc: 'Warehouse F2' },
  { name: '4-Drawer Steel Filing Cabinet', sku: 'CAB-FIL-022', cat: 4, brand: 'Godrej', unit: 'Piece', pp: 9800, sp: 12500, min: 3, ven: 6, loc: 'Warehouse F3' },
  // Networking
  { name: 'TP-Link TL-SG108 8-Port Switch', sku: 'NET-TPL-023', cat: 5, brand: 'TP-Link', unit: 'Piece', pp: 1450, sp: 1899, min: 8, ven: 7, loc: 'Rack E1' },
  { name: 'D-Link DIR-615 Wi-Fi Router', sku: 'NET-DLK-024', cat: 5, brand: 'D-Link', unit: 'Piece', pp: 1100, sp: 1499, min: 10, ven: 7, loc: 'Rack E1' },
  { name: 'Cisco SG110-24 24-Port Switch', sku: 'NET-CIS-025', cat: 5, brand: 'Cisco', unit: 'Piece', pp: 14500, sp: 17999, min: 3, ven: 7, loc: 'Rack E2' },
  { name: 'CAT6 LAN Cable Box (305 m)', sku: 'NET-CAT-026', cat: 5, brand: 'D-Link', unit: 'Box', pp: 7800, sp: 9500, min: 4, ven: 7, loc: 'Rack E3' },
  // Stationery
  { name: 'JK Copier A4 Paper (500 sheets)', sku: 'STA-PAP-027', cat: 6, brand: 'JK Paper', unit: 'Ream', pp: 215, sp: 275, min: 100, ven: 8, loc: 'Store S1' },
  { name: 'Reynolds Ball Pen (Box of 50)', sku: 'STA-PEN-028', cat: 6, brand: 'Reynolds', unit: 'Box', pp: 180, sp: 250, min: 20, ven: 8, loc: 'Store S1' },
  { name: 'Kangaro Heavy Duty Stapler', sku: 'STA-STP-029', cat: 6, brand: 'Kangaro', unit: 'Piece', pp: 220, sp: 320, min: 20, ven: 8, loc: 'Store S2' },
  { name: 'Classmate A4 Notebook', sku: 'STA-NOT-030', cat: 6, brand: 'Classmate', unit: 'Piece', pp: 65, sp: 90, min: 80, ven: 8, loc: 'Store S2' },
  // Projectors & AV
  { name: 'Epson EB-X06 Projector', sku: 'PRJ-EPS-031', cat: 7, brand: 'Epson', unit: 'Piece', pp: 32000, sp: 38500, min: 2, ven: 9, loc: 'Rack G1' },
  { name: 'BenQ MS550 SVGA Projector', sku: 'PRJ-BEN-032', cat: 7, brand: 'BenQ', unit: 'Piece', pp: 27500, sp: 33000, min: 2, ven: 9, loc: 'Rack G1' },
];

const employeesData = [
  { name: 'Aarav Mehta', employeeId: 'EMP001', email: 'aarav.mehta@abctech.in', department: 'Administration', designation: 'Operations Head', role: 'Admin', phone: '9876500001' },
  { name: 'Priya Nair', employeeId: 'EMP002', email: 'priya.nair@abctech.in', department: 'Stores', designation: 'Store Manager', role: 'Store Manager', phone: '9876500002' },
  { name: 'Rohan Sharma', employeeId: 'EMP003', email: 'rohan.sharma@abctech.in', department: 'IT', designation: 'Systems Engineer', role: 'Staff', phone: '9876500003' },
  { name: 'Sneha Iyer', employeeId: 'EMP004', email: 'sneha.iyer@abctech.in', department: 'HR', designation: 'HR Executive', role: 'Staff', phone: '9876500004' },
  { name: 'Vikram Singh', employeeId: 'EMP005', email: 'vikram.singh@abctech.in', department: 'Finance', designation: 'Accounts Manager', role: 'Store Manager', phone: '9876500005' },
  { name: 'Ananya Gupta', employeeId: 'EMP006', email: 'ananya.gupta@abctech.in', department: 'Marketing', designation: 'Marketing Associate', role: 'Staff', phone: '9876500006' },
  { name: 'Karan Malhotra', employeeId: 'EMP007', email: 'karan.malhotra@abctech.in', department: 'Sales', designation: 'Sales Executive', role: 'Staff', phone: '9876500007' },
  { name: 'Divya Reddy', employeeId: 'EMP008', email: 'divya.reddy@abctech.in', department: 'IT', designation: 'Network Administrator', role: 'Staff', phone: '9876500008' },
  { name: 'Manoj Pillai', employeeId: 'EMP009', email: 'manoj.pillai@abctech.in', department: 'Operations', designation: 'Warehouse Supervisor', role: 'Store Manager', phone: '9876500009' },
  { name: 'Ishita Joshi', employeeId: 'EMP010', email: 'ishita.joshi@abctech.in', department: 'Administration', designation: 'Office Administrator', role: 'Admin', phone: '9876500010', status: 'Inactive' },
];

const departments = ['IT Department', 'HR', 'Finance', 'Marketing', 'Sales', 'Operations', 'Administration'];
const purposes = ['New joinee setup', 'Project work', 'Replacement of old item', 'Client meeting', 'Training session', 'Work from home', 'Department requirement'];
const paymentStatuses = ['Paid', 'Paid', 'Paid', 'Pending', 'Partial'];

// ---------- main ----------
const run = async () => {
  await connectDB();

  console.log('Clearing old demo data...');
  await Promise.all([
    Category.deleteMany({}), Vendor.deleteMany({}), Product.deleteMany({}), Purchase.deleteMany({}),
    IssueItem.deleteMany({}), Return.deleteMany({}), StockHistory.deleteMany({}), Notification.deleteMany({}),
    Employee.deleteMany({}),
  ]);

  const categories = await Category.insertMany(categoriesData);
  const vendors = await Vendor.insertMany(vendorsData);
  const employees = await Employee.insertMany(employeesData);

  // Products start with quantity 0. The simulation below fills the stock.
  const products = await Product.insertMany(
    productsData.map((p) => ({
      name: p.name, sku: p.sku, category: categories[p.cat]._id, brand: p.brand, unit: p.unit,
      description: `${p.brand} ${p.name} - quality item for office and IT use`,
      purchasePrice: p.pp, sellingPrice: p.sp, quantity: 0, minStock: p.min,
      vendor: vendors[p.ven]._id, location: p.loc, status: 'Active',
    }))
  );

  // running state
  const stock = new Map(products.map((p) => [String(p._id), 0]));
  const productInfo = new Map(products.map((p, i) => [String(p._id), { doc: p, data: productsData[i] }]));
  const historyDocs = [];
  const purchaseDocs = [];
  const issueDocs = [];
  const returnDocs = [];
  const notificationDocs = [];
  let txnCounter = 0;
  let purchaseCounter = 0;
  let issueCounter = 0;
  let returnCounter = 0;
  const pad = (n, w = 4) => String(n).padStart(w, '0');

  // One function changes stock and writes the history record (same idea as utils/stock.js)
  const applyChange = ({ productId, delta, type, reference, reason = '', notes = '', date }) => {
    const key = String(productId);
    const previousStock = stock.get(key);
    const newStock = previousStock + delta;
    if (newStock < 0) throw new Error('Seed bug: negative stock for ' + productInfo.get(key).data.name);
    stock.set(key, newStock);
    txnCounter += 1;
    historyDocs.push({
      transactionId: `TXN-${pad(txnCounter, 6)}`, product: productId, type, quantity: Math.abs(delta) || 0,
      previousStock, newStock, reference, reason, notes, date, createdAt: date, updatedAt: date,
    });
  };

  // typical purchase quantity by product type
  const purchaseQty = (data) => {
    if (data.pp > 30000) return randInt(4, 8);
    if (data.pp > 9000) return randInt(6, 12);
    if (data.pp > 1000) return randInt(12, 25);
    if (data.pp > 300) return randInt(25, 50);
    if (data.pp > 100) return randInt(60, 120);
    return randInt(150, 300);
  };

  // ---------- build the list of events ----------
  const events = [];

  // Round 1: first purchase from every vendor (stocks every product), 175-150 days ago
  vendors.forEach((v, vi) => {
    events.push({ kind: 'purchase', date: daysAgo(178 - vi * 3), vendor: v, productIdxs: productsData.map((p, i) => (p.ven === vi ? i : -1)).filter((i) => i >= 0), qtyMultiplier: 1.6 });
  });
  // Round 2: 9 more purchases spread over the months
  for (let i = 0; i < 9; i++) {
    const vi = randInt(0, vendors.length - 1);
    const vendorProducts = productsData.map((p, idx) => (p.ven === vi ? idx : -1)).filter((x) => x >= 0);
    const chosen = vendorProducts.sort(() => rand() - 0.5).slice(0, Math.min(vendorProducts.length, randInt(2, 4)));
    events.push({ kind: 'purchase', date: daysAgo(140 - i * 14 - randInt(0, 5)), vendor: vendors[vi], productIdxs: chosen, qtyMultiplier: 1 });
  }
  // Manual Stock In records
  for (let i = 0; i < 6; i++) {
    events.push({
      kind: 'stockin', date: daysAgo(130 - i * 20), productIdx: randInt(4, 29), qty: randInt(5, 20),
      reason: pick(['Found during audit', 'Transfer from branch office', 'Supplier replacement', 'Stock correction']),
    });
  }
  // Issues
  for (let i = 0; i < 20; i++) {
    events.push({ kind: 'issue', key: i, date: daysAgo(150 - i * 7 - randInt(0, 3)), productIdx: randInt(0, productsData.length - 1) });
  }
  // Returns for 14 of the issues (some partial), a few days after issue
  for (let n = 0; n < 14; n++) {
    const issueKey = n;
    events.push({ kind: 'return', issueKey, daysAfter: randInt(5, 20), n });
  }
  // Write-offs (Stock Out)
  for (let i = 0; i < 4; i++) {
    events.push({ kind: 'stockout', date: daysAgo(100 - i * 18), productIdx: randInt(4, 29), reason: pick(['Damaged in storage', 'Expired / obsolete', 'Lost item written off']) });
  }

  const issueByKey = new Map();

  // Returns depend on issue dates, so give them a date after the issue is created.
  // We process in two passes: first everything except returns, then place returns in order.
  const baseEvents = events.filter((e) => e.kind !== 'return').sort((a, b) => a.date - b.date);
  const returnEvents = events.filter((e) => e.kind === 'return');

  const processPurchase = (e) => {
    purchaseCounter += 1;
    const purchaseNumber = `PUR-${NOW.getFullYear()}-${pad(purchaseCounter)}`;
    const items = e.productIdxs.map((idx) => {
      const quantity = Math.max(1, Math.round(purchaseQty(productsData[idx]) * e.qtyMultiplier));
      const unitPrice = productsData[idx].pp;
      return { product: products[idx]._id, quantity, unitPrice, total: quantity * unitPrice };
    });
    const subtotal = items.reduce((s, i) => s + i.total, 0);
    purchaseDocs.push({
      purchaseNumber, vendor: e.vendor._id, purchaseDate: e.date, items, subtotal, totalAmount: subtotal,
      paymentStatus: pick(paymentStatuses), notes: 'Regular stock replenishment', createdAt: e.date, updatedAt: e.date,
    });
    items.forEach((it) => applyChange({ productId: it.product, delta: it.quantity, type: 'Purchase', reference: purchaseNumber, notes: `Purchase ${purchaseNumber}`, date: e.date }));
    return purchaseNumber;
  };

  const processIssue = (e) => {
    const product = products[e.productIdx];
    const available = stock.get(String(product._id));
    const qty = Math.min(randInt(1, productsData[e.productIdx].pp > 9000 ? 3 : 10), Math.floor(available / 2));
    if (qty < 1) return;
    issueCounter += 1;
    const issueId = `ISS-${pad(issueCounter)}`;
    const emp = pick(employees.filter((x) => x.status === 'Active'));
    const dept = emp.department;
    const expected = new Date(e.date);
    expected.setDate(expected.getDate() + randInt(15, 45));
    const doc = {
      issueId, product: product._id, quantity: qty, returnedQuantity: 0, issuedTo: emp.name, department: dept,
      issueDate: e.date, expectedReturnDate: expected, purpose: pick(purposes), notes: '', status: 'Issued',
      createdAt: e.date, updatedAt: e.date,
    };
    issueDocs.push(doc);
    issueByKey.set(e.key, doc);
    applyChange({ productId: product._id, delta: -qty, type: 'Issue', reference: issueId, notes: `Issued to ${emp.name} (${dept})`, date: e.date });
  };

  const processReturn = (e) => {
    const issue = issueByKey.get(e.issueKey);
    if (!issue) return;
    const date = new Date(issue.issueDate);
    date.setDate(date.getDate() + e.daysAfter);
    if (date > NOW) return;
    // some returns are partial (when more than 1 item was issued)
    const qty = issue.quantity > 1 && e.n % 3 === 1 ? Math.ceil(issue.quantity / 2) : issue.quantity;
    const condition = e.n % 5 === 3 ? 'Damaged' : e.n % 5 === 4 ? 'Needs Repair' : 'Good';
    returnCounter += 1;
    const returnId = `RET-${pad(returnCounter)}`;
    issue.returnedQuantity += qty;
    issue.status = issue.returnedQuantity >= issue.quantity ? 'Returned' : 'Partially Returned';
    returnDocs.push({
      returnId, product: issue.product, issue: null, _issueKey: e.issueKey, returnedBy: issue.issuedTo, returnDate: date,
      quantity: qty, condition, status: condition === 'Good' ? 'Restocked' : 'Not Restocked',
      notes: condition === 'Good' ? 'Returned in working condition' : condition === 'Damaged' ? 'Physical damage found on inspection' : 'Needs service before reuse',
      createdAt: date, updatedAt: date,
    });
    const key = String(issue.product);
    if (condition === 'Good') {
      applyChange({ productId: issue.product, delta: qty, type: 'Return', reference: returnId, notes: `Returned against ${issue.issueId} (Good condition)`, date });
    } else {
      // history only; usable stock does NOT change
      const prev = stock.get(key);
      txnCounter += 1;
      historyDocs.push({
        transactionId: `TXN-${pad(txnCounter, 6)}`, product: issue.product, type: 'Return', quantity: qty, previousStock: prev, newStock: prev,
        reference: returnId, reason: '', notes: `Returned against ${issue.issueId} (${condition}) - NOT added to usable stock`, date, createdAt: date, updatedAt: date,
      });
    }
  };

  // Walk through everything in time order. Returns are merged in at their computed dates.
  // Run base events in date order; when an issue is created, schedule its return for later.
  const queue = [...baseEvents];
  const pendingReturns = [];

  const flushReturnsUntil = (limit) => {
    pendingReturns.sort((a, b) => a.date - b.date);
    while (pendingReturns.length && pendingReturns[0].date <= limit) {
      const r = pendingReturns.shift();
      processReturn(r.event);
    }
  };

  for (const e of queue) {
    flushReturnsUntil(e.date);
    if (e.kind === 'purchase') processPurchase(e);
    else if (e.kind === 'stockin') {
      const p = products[e.productIdx];
      applyChange({ productId: p._id, delta: e.qty, type: 'Stock In', reference: `SIN-${pad(txnCounter + 1)}`, reason: e.reason, notes: e.reason, date: e.date });
    } else if (e.kind === 'stockout') {
      const p = products[e.productIdx];
      const available = stock.get(String(p._id));
      const qty = Math.min(randInt(1, 4), Math.floor(available / 3));
      if (qty >= 1) applyChange({ productId: p._id, delta: -qty, type: 'Stock Out', reference: `SOUT-${pad(txnCounter + 1)}`, reason: e.reason, notes: e.reason, date: e.date });
    } else if (e.kind === 'issue') {
      processIssue(e);
      const rEvent = returnEvents.find((r) => r.issueKey === e.key);
      if (rEvent && issueByKey.get(e.key)) {
        const d = new Date(e.date);
        d.setDate(d.getDate() + rEvent.daysAfter);
        pendingReturns.push({ date: d, event: rEvent });
      }
    }
  }
  flushReturnsUntil(NOW);

  // ---------- final adjustments: decide which products end up Low / Out of Stock ----------
  const adjDate = (d) => daysAgo(d, 15);
  const idxBySku = (sku) => productsData.findIndex((p) => p.sku === sku);
  const lowTargets = { 'MOU-LOG-007': 6, 'STA-PEN-028': 14, 'NET-DLK-024': 7 }; // become Low Stock
  const outTargets = ['WEB-LOG-009']; // becomes Out of Stock

  products.forEach((p, i) => {
    const data = productsData[i];
    const key = String(p._id);
    const current = stock.get(key);
    if (lowTargets[data.sku] !== undefined) {
      const target = lowTargets[data.sku];
      if (current > target) applyChange({ productId: p._id, delta: target - current, type: 'Stock Out', reference: `SOUT-${pad(txnCounter + 1)}`, reason: 'Consumed in daily operations', notes: 'Regular consumption', date: adjDate(2) });
      else if (current < target) applyChange({ productId: p._id, delta: target - current, type: 'Stock In', reference: `SIN-${pad(txnCounter + 1)}`, reason: 'Stock adjustment', notes: '', date: adjDate(3) });
    } else if (outTargets.includes(data.sku)) {
      if (current > 0) applyChange({ productId: p._id, delta: -current, type: 'Stock Out', reference: `SOUT-${pad(txnCounter + 1)}`, reason: 'Issued out for office event', notes: 'Last units used', date: adjDate(1) });
    } else if (current <= data.min * 1.5) {
      // make sure every other product is comfortably In Stock
      const topUp = Math.ceil(data.min * 3 - current);
      applyChange({ productId: p._id, delta: topUp, type: 'Stock In', reference: `SIN-${pad(txnCounter + 1)}`, reason: 'Safety stock top-up', notes: 'Stock replenished', date: adjDate(4) });
    }
  });

  // ---------- insert into MongoDB ----------
  const savedIssues = await IssueItem.insertMany(issueDocs);
  const issueIdMap = new Map(savedIssues.map((d) => [d.issueId, d._id]));
  const issueKeyToDbId = new Map();
  issueByKey.forEach((doc, key) => issueKeyToDbId.set(key, issueIdMap.get(doc.issueId)));
  returnDocs.forEach((r) => {
    r.issue = issueKeyToDbId.get(r._issueKey);
    delete r._issueKey;
  });

  await Purchase.insertMany(purchaseDocs);
  await Return.insertMany(returnDocs);
  await StockHistory.insertMany(historyDocs);

  // set final product quantities
  await Promise.all(products.map((p) => Product.updateOne({ _id: p._id }, { quantity: stock.get(String(p._id)) })));

  // ---------- notifications ----------
  const addNote = (type, message, product, date, isRead) => notificationDocs.push({ type, message, product: product || null, isRead, createdAt: date, updatedAt: date });
  purchaseDocs.slice(-5).forEach((p, i) => {
    const v = vendors.find((x) => String(x._id) === String(p.vendor));
    addNote('purchase', `New purchase ${p.purchaseNumber} created for ${v.name} (₹${p.totalAmount.toLocaleString('en-IN')})`, null, p.purchaseDate, i < 3);
  });
  issueDocs.slice(-4).forEach((i, n) => {
    const p = productInfo.get(String(i.product));
    addNote('issue', `${i.quantity} x "${p.data.name}" issued to ${i.issuedTo} (${i.issueId})`, i.product, i.issueDate, n < 3);
  });
  returnDocs.slice(-3).forEach((r, n) => {
    const p = productInfo.get(String(r.product));
    addNote('return', `${r.quantity} x "${p.data.name}" returned by ${r.returnedBy} (${r.condition}) - ${r.returnId}`, r.product, r.returnDate, n < 2);
  });
  products.forEach((p, i) => {
    const q = stock.get(String(p._id));
    const data = productsData[i];
    if (q <= 0) addNote('out_of_stock', `Product "${data.name}" is out of stock`, p._id, daysAgo(1, 16), false);
    else if (q <= data.min) addNote('low_stock', `Product "${data.name}" is low in stock (${q} ${data.unit} remaining, minimum ${data.min})`, p._id, daysAgo(2, 16), false);
  });
  await Notification.insertMany(notificationDocs);

  // settings (one document)
  await Setting.findOneAndUpdate({ key: 'default' }, { $setOnInsert: { key: 'default' } }, { upsert: true, new: true });

  // ---------- consistency self-check ----------
  const db = await Product.find().lean();
  const bad = db.filter((p) => {
    const last = historyDocs.filter((h) => String(h.product) === String(p._id)).pop();
    return last && last.newStock !== p.quantity;
  });
  if (bad.length) throw new Error('Consistency check failed for: ' + bad.map((b) => b.name).join(', '));

  const lowCount = db.filter((p) => p.quantity > 0 && p.quantity <= p.minStock).length;
  const outCount = db.filter((p) => p.quantity <= 0).length;
  console.log('\nSeed completed successfully:');
  console.log(`  Categories:    ${categories.length}`);
  console.log(`  Vendors:       ${vendors.length}`);
  console.log(`  Products:      ${products.length}  (low stock: ${lowCount}, out of stock: ${outCount})`);
  console.log(`  Purchases:     ${purchaseDocs.length}`);
  console.log(`  Issues:        ${issueDocs.length}`);
  console.log(`  Returns:       ${returnDocs.length}`);
  console.log(`  Stock history: ${historyDocs.length}`);
  console.log(`  Employees:     ${employees.length}`);
  console.log(`  Notifications: ${notificationDocs.length}`);
  console.log('  Consistency check: every product quantity matches its history\n');
};

run()
  .then(() => mongoose.disconnect())
  .catch(async (err) => {
    console.error('Seed failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  });
