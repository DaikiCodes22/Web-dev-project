const Report = require('../models/report.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { toCsv } = require('../utils/csv');
const { can } = require('../utils/permissions');

const REPORTS = {
  sales: { perm: 'dashboard.view', build: (q) => Report.salesReport(q) },
  'product-sales': { perm: 'dashboard.view', build: (q) => Report.productSalesReport(q) },
  orders: { perm: 'orders.view', build: (q) => Report.ordersReport(q) },
  pharmacies: { perm: 'customers.view', build: (q) => Report.pharmaciesReport(q) },
  inventory: { perm: 'inventory.view', build: (q) => Report.inventoryReport(q) },
  'low-stock': { perm: 'inventory.view', build: (q) => Report.lowStockReport(q) },
  expiring: { perm: 'inventory.view', build: (q) => Report.expiringReport(q) },
  invoices: { perm: 'finance.view', build: (q) => Report.invoicesReport(q) },
  payments: { perm: 'finance.view', build: (q) => Report.paymentsReport(q) },
  returns: { perm: 'returns.manage', build: (q) => Report.returnsReport(q) },
};

exports.generate = asyncHandler(async (req, res) => {
  const entry = REPORTS[req.params.type];
  if (!entry) throw new ApiError(404, `Unknown report type: ${req.params.type}`);
  if (!can(req.user.role, entry.perm)) {
    throw new ApiError(403, `Your ${req.user.role} role doesn't have permission to export this report (${entry.perm}).`);
  }

  const report = await entry.build(req.query);
  if (req.query.format === 'csv') {
    const today = new Date().toISOString().slice(0, 10);
    const suffix = report.period ? `-${report.period}` : '';
    const filename = `apd-${report.id}${suffix}-${today}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(toCsv(report.columns, report.rows));
  }

  return res.json(report);
});
