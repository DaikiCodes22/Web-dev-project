const { pool } = require('../config/database');
const { MIN_SHELF_LIFE_DAYS, round2 } = require('../utils/pricing');

const queryRows = async (sql, params = []) => (await pool.query(sql, params))[0];
const num = (v) => Number(v || 0);
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => {
  if (!d) return '';
  if (typeof d === 'string') return d.slice(0, 10);
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? '' : `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
};
const ymdHm = (d) => {
  if (!d) return '';
  if (typeof d === 'string') return d.replace('T', ' ').slice(0, 16);
  const dt = new Date(d);
  return Number.isNaN(dt.getTime())
    ? ''
    : `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
};
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);

const SALES_STATUS = "o.status NOT IN ('cancelled','pending_approval')";

/* ------------------------------------------------------------------- Orders */
async function ordersReport({ status, q, from, to }) {
  const where = [];
  const params = [];
  if (status) { where.push('o.status = ?'); params.push(status); }
  if (q) { where.push('(o.order_no LIKE ? OR ph.name LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (from) { where.push('o.created_at >= ?'); params.push(`${from} 00:00:00`); }
  if (to) { where.push('o.created_at <= ?'); params.push(`${to} 23:59:59`); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = await queryRows(
    `SELECT o.order_no AS orderNo, o.created_at AS createdAt, ph.name AS pharmacyName,
            ph.store_type AS storeType, ph.city, o.status, o.payment_method AS paymentMethod,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS itemCount,
            (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS totalUnits,
            o.subtotal, GREATEST(o.subtotal - o.total, 0) AS discountTotal, o.total,
            i.invoice_no AS invoiceNo, i.amount_paid AS amountPaid,
            CASE WHEN i.id IS NULL THEN 'unbilled'
                 WHEN i.status = 'void' THEN 'void'
                 WHEN i.status = 'paid' THEN 'paid'
                 WHEN i.due_date < CURDATE() THEN 'overdue'
                 ELSE i.status END AS paymentStatus,
            COALESCE(i.amount - i.amount_paid, 0) AS balanceDue,
            o.approved_at AS approvedAt, o.delivered_at AS deliveredAt
     FROM orders o
     JOIN pharmacies ph ON ph.id = o.pharmacy_id
     LEFT JOIN invoices i ON i.order_id = o.id
     ${clause}
     ORDER BY o.created_at DESC, o.id DESC`,
    params
  );

  const shaped = rows.map((r) => ({
    orderNo: r.orderNo,
    createdAt: ymdHm(r.createdAt),
    pharmacyName: r.pharmacyName,
    storeType: r.storeType,
    city: r.city,
    itemCount: num(r.itemCount),
    totalUnits: num(r.totalUnits),
    status: r.status,
    paymentMethod: r.paymentMethod,
    paymentStatus: r.paymentStatus,
    subtotal: round2(num(r.subtotal)),
    discountTotal: round2(num(r.discountTotal)),
    total: round2(num(r.total)),
    invoiceNo: r.invoiceNo || '',
    amountPaid: round2(num(r.amountPaid)),
    balanceDue: Math.max(0, round2(num(r.balanceDue))),
    approvedAt: ymdHm(r.approvedAt),
    deliveredAt: ymdHm(r.deliveredAt),
  }));

  const gross = round2(shaped.reduce((s, r) => s + (r.status === 'cancelled' ? 0 : r.total), 0));
  return {
    id: 'orders',
    title: 'Orders Report',
    subtitle: 'Wholesale orders, fulfillment status, and invoice balances',
    generatedAt: new Date().toISOString(),
    columns: [
      { key: 'orderNo', label: 'Order No' },
      { key: 'createdAt', label: 'Order Date' },
      { key: 'pharmacyName', label: 'Pharmacy' },
      { key: 'storeType', label: 'Business Type' },
      { key: 'city', label: 'City' },
      { key: 'itemCount', label: 'Line Items', type: 'number' },
      { key: 'totalUnits', label: 'Total Units', type: 'number' },
      { key: 'status', label: 'Order Status' },
      { key: 'paymentMethod', label: 'Payment Method' },
      { key: 'paymentStatus', label: 'Payment Status' },
      { key: 'subtotal', label: 'Subtotal', type: 'currency' },
      { key: 'discountTotal', label: 'Discount', type: 'currency' },
      { key: 'total', label: 'Total', type: 'currency' },
      { key: 'invoiceNo', label: 'Invoice No' },
      { key: 'amountPaid', label: 'Amount Paid', type: 'currency' },
      { key: 'balanceDue', label: 'Balance Due', type: 'currency' },
      { key: 'approvedAt', label: 'Approved At' },
      { key: 'deliveredAt', label: 'Delivered At' },
    ],
    summary: [
      { label: 'Total Orders', value: shaped.length, type: 'number' },
      { label: 'Active Order Value', value: gross, type: 'currency' },
      { label: 'Delivered', value: shaped.filter((r) => r.status === 'delivered').length, type: 'number' },
      { label: 'Pending Approval', value: shaped.filter((r) => r.status === 'pending_approval').length, type: 'number' },
    ],
    rows: shaped,
  };
}

/* --------------------------------------------------------------- Pharmacies */
async function pharmaciesReport({ status, q }) {
  const where = [];
  const params = [];
  if (status) { where.push('p.status = ?'); params.push(status); }
  if (q) { where.push('(p.name LIKE ? OR p.tin LIKE ? OR p.license_number LIKE ? OR p.city LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = await queryRows(
    `SELECT p.name, p.store_type AS storeType, p.tin, p.street_address AS streetAddress, p.city, p.postal_code AS postalCode,
            p.contact_name AS contactName, p.contact_email AS contactEmail, p.contact_phone AS contactPhone,
            p.license_type AS licenseType, p.license_number AS licenseNumber, p.license_expiry AS licenseExpiry,
            DATEDIFF(p.license_expiry, CURDATE()) AS licenseDaysLeft,
            (p.license_document_path IS NOT NULL) AS hasDocument,
            p.status, p.current_balance AS currentBalance, p.verified_at AS verifiedAt, p.created_at AS createdAt,
            COUNT(CASE WHEN o.status <> 'cancelled' THEN o.id END) AS orderCount,
            COALESCE(SUM(CASE WHEN o.status NOT IN ('cancelled','pending_approval') THEN o.total ELSE 0 END), 0) AS totalSpent
     FROM pharmacies p
     LEFT JOIN orders o ON o.pharmacy_id = p.id
     ${clause}
     GROUP BY p.id
     ORDER BY p.name ASC`,
    params
  );

  const shaped = rows.map((r) => ({
    name: r.name,
    storeType: r.storeType,
    tin: r.tin,
    address: `${r.streetAddress}, ${r.city} ${r.postalCode}`,
    city: r.city,
    contactName: r.contactName,
    contactEmail: r.contactEmail,
    contactPhone: r.contactPhone,
    licenseType: r.licenseType,
    licenseNumber: r.licenseNumber,
    licenseExpiry: ymd(r.licenseExpiry),
    licenseDaysLeft: num(r.licenseDaysLeft),
    permitUploaded: r.hasDocument ? 'Yes' : 'No',
    status: r.status,
    orderCount: num(r.orderCount),
    totalSpent: round2(num(r.totalSpent)),
    currentBalance: round2(num(r.currentBalance)),
    verifiedAt: ymdHm(r.verifiedAt),
    createdAt: ymdHm(r.createdAt),
  }));

  return {
    id: 'pharmacies',
    title: 'Pharmacies Report',
    subtitle: 'Registered pharmacy accounts, license status, spend, and unpaid balances',
    generatedAt: new Date().toISOString(),
    columns: [
      { key: 'name', label: 'Pharmacy Name' },
      { key: 'storeType', label: 'Type' },
      { key: 'tin', label: 'TIN' },
      { key: 'city', label: 'City' },
      { key: 'contactName', label: 'Contact Person' },
      { key: 'contactEmail', label: 'Email' },
      { key: 'contactPhone', label: 'Phone' },
      { key: 'licenseType', label: 'License Type' },
      { key: 'licenseNumber', label: 'License No' },
      { key: 'licenseExpiry', label: 'License Expiry' },
      { key: 'licenseDaysLeft', label: 'Days Left', type: 'number' },
      { key: 'permitUploaded', label: 'Permit Uploaded' },
      { key: 'status', label: 'Status' },
      { key: 'orderCount', label: 'Orders', type: 'number' },
      { key: 'totalSpent', label: 'Total Purchased', type: 'currency' },
      { key: 'currentBalance', label: 'Unpaid Balance', type: 'currency' },
      { key: 'createdAt', label: 'Registered At' },
    ],
    summary: [
      { label: 'Total Accounts', value: shaped.length, type: 'number' },
      { label: 'Active Accounts', value: shaped.filter((r) => r.status === 'active').length, type: 'number' },
      { label: 'Pending Verification', value: shaped.filter((r) => r.status === 'pending').length, type: 'number' },
      { label: 'Total Receivables', value: round2(shaped.reduce((s, r) => s + r.currentBalance, 0)), type: 'currency' },
    ],
    rows: shaped,
  };
}

/* ---------------------------------------------------------------- Inventory */
async function inventoryReport({ category, q, stockStatus }) {
  const where = ['p.is_active = 1'];
  const params = [];
  if (category) { where.push('p.category = ?'); params.push(category); }
  if (q) { where.push('(p.name LIKE ? OR p.sku LIKE ? OR p.generic_name LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }

  const rows = await queryRows(
    `SELECT p.sku, p.name, p.generic_name AS genericName, p.strength, p.dosage_form AS dosageForm,
            p.pack_size AS packSize, p.category, p.manufacturer, p.requires_prescription AS requiresPrescription,
            p.unit_price AS unitPrice, COALESCE(p.unit_cost, 0) AS unitCost, p.reorder_point AS reorderPoint,
            COALESCE(s.sellable, 0) AS sellableStock, COALESCE(s.onHand, 0) AS onHand,
            s.nextExpiry, DATEDIFF(s.nextExpiry, CURDATE()) AS nextExpiryDays
     FROM products p
     LEFT JOIN (
       SELECT product_id,
              SUM(CASE WHEN expiry_date >= DATE_ADD(CURDATE(), INTERVAL ${Number(MIN_SHELF_LIFE_DAYS)} DAY) THEN qty_available ELSE 0 END) AS sellable,
              SUM(CASE WHEN expiry_date >= CURDATE() THEN qty_available ELSE 0 END) AS onHand,
              MIN(CASE WHEN qty_available > 0 AND expiry_date >= CURDATE() THEN expiry_date END) AS nextExpiry
       FROM batches GROUP BY product_id
     ) s ON s.product_id = p.id
     WHERE ${where.join(' AND ')}
     ORDER BY p.name ASC`,
    params
  );

  const computeStatus = (r) => {
    if (num(r.onHand) <= 0) return 'out';
    if (num(r.reorderPoint) > 0 && num(r.onHand) < num(r.reorderPoint)) return 'low';
    if (r.nextExpiryDays !== null && num(r.nextExpiryDays) <= 60) return 'expiring';
    return 'healthy';
  };

  let shaped = rows.map((r) => {
    const unitPrice = round2(num(r.unitPrice));
    const unitCost = round2(num(r.unitCost));
    const onHand = num(r.onHand);
    const marginPct = unitPrice > 0 && unitCost > 0 ? round2(((unitPrice - unitCost) / unitPrice) * 100) : 0;
    const status = computeStatus(r);
    return {
      sku: r.sku,
      name: r.name,
      genericName: r.genericName || '',
      strength: r.strength || '',
      dosageForm: r.dosageForm || '',
      packSize: r.packSize || '',
      category: r.category || '',
      manufacturer: r.manufacturer || '',
      requiresPrescription: r.requiresPrescription ? 'Yes' : 'No',
      unitPrice,
      unitCost,
      marginPct,
      onHand,
      sellableStock: num(r.sellableStock),
      reorderPoint: num(r.reorderPoint),
      stockStatus: status,
      nextExpiry: ymd(r.nextExpiry),
      nextExpiryDays: r.nextExpiryDays != null ? num(r.nextExpiryDays) : '',
      stockCostValue: round2(onHand * unitCost),
    };
  });

  if (stockStatus) shaped = shaped.filter((r) => r.stockStatus === stockStatus);

  return {
    id: 'inventory',
    title: 'Inventory Report',
    subtitle: 'Product catalog, batch stock levels, pricing margins, and expiry horizon',
    generatedAt: new Date().toISOString(),
    columns: [
      { key: 'sku', label: 'SKU' },
      { key: 'name', label: 'Product Name' },
      { key: 'genericName', label: 'Generic Name' },
      { key: 'strength', label: 'Strength' },
      { key: 'dosageForm', label: 'Form' },
      { key: 'packSize', label: 'Pack Size' },
      { key: 'category', label: 'Category' },
      { key: 'manufacturer', label: 'Manufacturer' },
      { key: 'requiresPrescription', label: 'Rx' },
      { key: 'unitPrice', label: 'List Price', type: 'currency' },
      { key: 'unitCost', label: 'Unit Cost', type: 'currency' },
      { key: 'marginPct', label: 'Margin %', type: 'percent' },
      { key: 'onHand', label: 'On Hand', type: 'number' },
      { key: 'sellableStock', label: 'Sellable Stock', type: 'number' },
      { key: 'reorderPoint', label: 'Reorder At', type: 'number' },
      { key: 'stockStatus', label: 'Stock Status' },
      { key: 'nextExpiry', label: 'Next Expiry' },
      { key: 'nextExpiryDays', label: 'Days Left', type: 'number' },
      { key: 'stockCostValue', label: 'Cost Value', type: 'currency' },
    ],
    summary: [
      { label: 'Active SKUs', value: shaped.length, type: 'number' },
      { label: 'Total On-Hand Units', value: shaped.reduce((s, r) => s + r.onHand, 0), type: 'number' },
      { label: 'Total Cost Value', value: round2(shaped.reduce((s, r) => s + r.stockCostValue, 0)), type: 'currency' },
      { label: 'Low / Out of Stock', value: shaped.filter((r) => r.stockStatus === 'low' || r.stockStatus === 'out').length, type: 'number' },
    ],
    rows: shaped,
  };
}

/* -------------------------------------------------------------------- Sales */
async function salesReport({ period = 'monthly', from, to }) {
  const safePeriod = ['weekly', 'monthly', 'yearly'].includes(period) ? period : 'monthly';
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  let groupExpr;
  let buckets = null;
  let minDate = from || null;

  if (safePeriod === 'weekly') {
    groupExpr = "DATE_FORMAT(DATE_SUB(DATE(o.created_at), INTERVAL WEEKDAY(o.created_at) DAY), '%Y-%m-%d')";
    if (!from && !to) {
      const monday = addDays(now, -((now.getDay() + 6) % 7));
      buckets = Array.from({ length: 12 }, (_, i) => addDays(monday, -7 * (11 - i))).map((d) => ({
        key: ymd(d),
        label: `Week of ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
      }));
      minDate = buckets[0].key;
    }
  } else if (safePeriod === 'yearly') {
    groupExpr = 'CAST(YEAR(o.created_at) AS CHAR)';
    if (!from && !to) {
      buckets = Array.from({ length: 5 }, (_, i) => new Date(now.getFullYear() - 4 + i, 0, 1)).map((d) => ({
        key: String(d.getFullYear()),
        label: String(d.getFullYear()),
      }));
      minDate = `${buckets[0].key}-01-01`;
    }
  } else {
    groupExpr = "DATE_FORMAT(o.created_at, '%Y-%m')";
    if (!from && !to) {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      buckets = Array.from({ length: 12 }, (_, i) => addMonths(first, -(11 - i))).map((d) => ({
        key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}`,
        label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      }));
      minDate = `${buckets[0].key}-01`;
    }
  }

  const where = [SALES_STATUS];
  const params = [];
  if (minDate) { where.push('o.created_at >= ?'); params.push(`${minDate} 00:00:00`); }
  if (to) { where.push('o.created_at <= ?'); params.push(`${to} 23:59:59`); }
  const clause = `WHERE ${where.join(' AND ')}`;

  const orderAgg = await queryRows(
    `SELECT ${groupExpr} AS k,
            COUNT(*) AS orders,
            COUNT(DISTINCT o.pharmacy_id) AS activePharmacies,
            COALESCE(SUM(o.subtotal), 0) AS subtotal,
            COALESCE(SUM(GREATEST(o.subtotal - o.total, 0)), 0) AS discounts,
            COALESCE(SUM(o.total), 0) AS sales
     FROM orders o
     ${clause}
     GROUP BY k
     ORDER BY k ASC`,
    params
  );

  const itemAgg = await queryRows(
    `SELECT ${groupExpr} AS k,
            COALESCE(SUM(oi.quantity), 0) AS unitsSold,
            COALESCE(SUM(oi.quantity * COALESCE(p.unit_cost, 0)), 0) AS costOfGoods
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     JOIN products p ON p.id = oi.product_id
     ${clause}
     GROUP BY k`,
    params
  );

  const ordMap = new Map(orderAgg.map((r) => [String(r.k), r]));
  const itemMap = new Map(itemAgg.map((r) => [String(r.k), r]));
  const keys = buckets ? buckets.map((b) => b) : orderAgg.map((r) => ({ key: String(r.k), label: String(r.k) }));

  const shaped = keys.map((b) => {
    const o = ordMap.get(b.key) || {};
    const it = itemMap.get(b.key) || {};
    const orders = num(o.orders);
    const sales = round2(num(o.sales));
    const cost = round2(num(it.costOfGoods));
    const profit = round2(sales - cost);
    return {
      periodKey: b.key,
      periodLabel: b.label,
      orders,
      activePharmacies: num(o.activePharmacies),
      unitsSold: num(it.unitsSold),
      subtotal: round2(num(o.subtotal)),
      discounts: round2(num(o.discounts)),
      sales,
      costOfGoods: cost,
      grossProfit: profit,
      marginPct: sales > 0 ? round2((profit / sales) * 100) : 0,
      avgOrderValue: orders > 0 ? round2(sales / orders) : 0,
    };
  });

  const totalSales = round2(shaped.reduce((s, r) => s + r.sales, 0));
  const totalOrders = shaped.reduce((s, r) => s + r.orders, 0);
  const totalProfit = round2(shaped.reduce((s, r) => s + r.grossProfit, 0));
  const periodWord = safePeriod === 'weekly' ? 'Weekly (Last 12 Weeks)' : safePeriod === 'yearly' ? 'Yearly (Last 5 Years)' : 'Monthly (Last 12 Months)';

  return {
    id: 'sales',
    title: 'Sales Report',
    subtitle: `${periodWord} approved wholesale sales, units, and estimated gross profit`,
    period: safePeriod,
    generatedAt: new Date().toISOString(),
    columns: [
      { key: 'periodLabel', label: safePeriod === 'weekly' ? 'Week' : safePeriod === 'yearly' ? 'Year' : 'Month' },
      { key: 'orders', label: 'Orders', type: 'number' },
      { key: 'activePharmacies', label: 'Active Pharmacies', type: 'number' },
      { key: 'unitsSold', label: 'Units Sold', type: 'number' },
      { key: 'subtotal', label: 'Subtotal', type: 'currency' },
      { key: 'discounts', label: 'Discounts', type: 'currency' },
      { key: 'sales', label: 'Total Sales', type: 'currency' },
      { key: 'costOfGoods', label: 'Cost of Goods', type: 'currency' },
      { key: 'grossProfit', label: 'Gross Profit', type: 'currency' },
      { key: 'marginPct', label: 'Margin %', type: 'percent' },
      { key: 'avgOrderValue', label: 'Avg Order Value', type: 'currency' },
    ],
    summary: [
      { label: 'Total Sales', value: totalSales, type: 'currency' },
      { label: 'Gross Profit', value: totalProfit, type: 'currency' },
      { label: 'Total Orders', value: totalOrders, type: 'number' },
      { label: 'Avg Order Value', value: totalOrders > 0 ? round2(totalSales / totalOrders) : 0, type: 'currency' },
    ],
    rows: shaped,
  };
}

/* --------------------------------------------------- Product Sales & Profit */
async function productSalesReport({ period = 'monthly', category }) {
  const safePeriod = ['weekly', 'monthly', 'yearly'].includes(period) ? period : 'monthly';
  const days = safePeriod === 'weekly' ? 7 : safePeriod === 'yearly' ? 365 : 30;
  const where = [SALES_STATUS, 'o.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)'];
  const params = [days];
  if (category) { where.push('p.category = ?'); params.push(category); }

  const rows = await queryRows(
    `SELECT p.sku, p.name, p.category, p.pack_size AS packSize,
            COUNT(DISTINCT o.id) AS orders,
            COALESCE(SUM(oi.quantity), 0) AS unitsSold,
            COALESCE(SUM(oi.line_total), 0) AS revenue,
            COALESCE(SUM(oi.quantity * COALESCE(p.unit_cost, 0)), 0) AS costOfGoods
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     JOIN products p ON p.id = oi.product_id
     WHERE ${where.join(' AND ')}
     GROUP BY p.id
     ORDER BY revenue DESC`,
    params
  );

  const shaped = rows.map((r) => {
    const revenue = round2(num(r.revenue));
    const cost = round2(num(r.costOfGoods));
    const profit = round2(revenue - cost);
    return {
      sku: r.sku,
      name: r.name,
      category: r.category || '',
      packSize: r.packSize || '',
      orders: num(r.orders),
      unitsSold: num(r.unitsSold),
      revenue,
      costOfGoods: cost,
      grossProfit: profit,
      marginPct: revenue > 0 ? round2((profit / revenue) * 100) : 0,
    };
  });

  const totalRev = round2(shaped.reduce((s, r) => s + r.revenue, 0));
  const totalProfit = round2(shaped.reduce((s, r) => s + r.grossProfit, 0));

  return {
    id: 'product-sales',
    title: 'Product Sales & Profit Report',
    subtitle: `SKU-level sales performance over the last ${days} days (${safePeriod})`,
    period: safePeriod,
    generatedAt: new Date().toISOString(),
    columns: [
      { key: 'sku', label: 'SKU' },
      { key: 'name', label: 'Product Name' },
      { key: 'category', label: 'Category' },
      { key: 'packSize', label: 'Pack Size' },
      { key: 'orders', label: 'Orders', type: 'number' },
      { key: 'unitsSold', label: 'Units Sold', type: 'number' },
      { key: 'revenue', label: 'Revenue', type: 'currency' },
      { key: 'costOfGoods', label: 'Cost of Goods', type: 'currency' },
      { key: 'grossProfit', label: 'Gross Profit', type: 'currency' },
      { key: 'marginPct', label: 'Margin %', type: 'percent' },
    ],
    summary: [
      { label: 'SKUs Sold', value: shaped.length, type: 'number' },
      { label: 'Units Sold', value: shaped.reduce((s, r) => s + r.unitsSold, 0), type: 'number' },
      { label: 'Total Revenue', value: totalRev, type: 'currency' },
      { label: 'Gross Profit', value: totalProfit, type: 'currency' },
    ],
    rows: shaped,
  };
}

/* -------------------------------------------------------- Low Stock Reorder */
async function lowStockReport() {
  const rows = await queryRows(
    `SELECT p.sku, p.name, p.category, p.pack_size AS packSize, p.manufacturer,
            COALESCE(p.unit_cost, 0) AS unitCost, p.reorder_point AS reorderPoint,
            COALESCE(s.onHand, 0) AS onHand, COALESCE(s.sellable, 0) AS sellableStock, s.nextExpiry
     FROM products p
     LEFT JOIN (
       SELECT product_id,
              SUM(CASE WHEN expiry_date >= DATE_ADD(CURDATE(), INTERVAL ${Number(MIN_SHELF_LIFE_DAYS)} DAY) THEN qty_available ELSE 0 END) AS sellable,
              SUM(CASE WHEN expiry_date >= CURDATE() THEN qty_available ELSE 0 END) AS onHand,
              MIN(CASE WHEN qty_available > 0 AND expiry_date >= CURDATE() THEN expiry_date END) AS nextExpiry
       FROM batches GROUP BY product_id
     ) s ON s.product_id = p.id
     WHERE p.is_active = 1 AND p.reorder_point > 0 AND COALESCE(s.onHand, 0) < p.reorder_point
     ORDER BY COALESCE(s.onHand, 0) / p.reorder_point ASC`
  );

  const shaped = rows.map((r) => {
    const onHand = num(r.onHand);
    const reorderPoint = num(r.reorderPoint);
    const shortfall = Math.max(0, reorderPoint - onHand);
    const unitCost = round2(num(r.unitCost));
    return {
      sku: r.sku,
      name: r.name,
      category: r.category || '',
      packSize: r.packSize || '',
      manufacturer: r.manufacturer || '',
      onHand,
      sellableStock: num(r.sellableStock),
      reorderPoint,
      shortfall,
      unitCost,
      estReorderCost: round2(shortfall * unitCost),
      nextExpiry: ymd(r.nextExpiry),
    };
  });

  return {
    id: 'low-stock',
    title: 'Low Stock Reorder Report',
    subtitle: 'Active products below reorder point with estimated replenishment quantities',
    generatedAt: new Date().toISOString(),
    columns: [
      { key: 'sku', label: 'SKU' },
      { key: 'name', label: 'Product Name' },
      { key: 'category', label: 'Category' },
      { key: 'packSize', label: 'Pack Size' },
      { key: 'manufacturer', label: 'Manufacturer' },
      { key: 'onHand', label: 'On Hand', type: 'number' },
      { key: 'sellableStock', label: 'Sellable Stock', type: 'number' },
      { key: 'reorderPoint', label: 'Reorder Point', type: 'number' },
      { key: 'shortfall', label: 'Shortfall Qty', type: 'number' },
      { key: 'unitCost', label: 'Unit Cost', type: 'currency' },
      { key: 'estReorderCost', label: 'Est. Reorder Cost', type: 'currency' },
      { key: 'nextExpiry', label: 'Next Expiry' },
    ],
    summary: [
      { label: 'SKUs Below Reorder', value: shaped.length, type: 'number' },
      { label: 'Out of Stock', value: shaped.filter((r) => r.onHand <= 0).length, type: 'number' },
      { label: 'Total Shortfall Units', value: shaped.reduce((s, r) => s + r.shortfall, 0), type: 'number' },
      { label: 'Est. Restock Cost', value: round2(shaped.reduce((s, r) => s + r.estReorderCost, 0)), type: 'currency' },
    ],
    rows: shaped,
  };
}

/* --------------------------------------------------- Expiring Batches FEFO */
async function expiringReport({ days = 90 }) {
  const windowDays = Math.min(365, Math.max(7, Number(days) || 90));
  const rows = await queryRows(
    `SELECT p.sku, p.name AS productName, p.category, b.batch_number AS batchNumber,
            b.expiry_date AS expiryDate, DATEDIFF(b.expiry_date, CURDATE()) AS daysLeft,
            b.qty_received AS qtyReceived, b.qty_available AS qtyAvailable,
            COALESCE(b.cost_price, p.unit_cost, 0) AS unitCost, b.received_at AS receivedAt
     FROM batches b
     JOIN products p ON p.id = b.product_id
     WHERE p.is_active = 1 AND b.qty_available > 0 AND b.expiry_date <= DATE_ADD(CURDATE(), INTERVAL ? DAY)
     ORDER BY b.expiry_date ASC`,
    [windowDays]
  );

  const shaped = rows.map((r) => {
    const daysLeft = num(r.daysLeft);
    const qtyAvailable = num(r.qtyAvailable);
    const unitCost = round2(num(r.unitCost));
    const tier = daysLeft < 0 ? 'Expired' : daysLeft <= 30 ? 'Critical (≤30d)' : daysLeft <= 60 ? 'Warning (31-60d)' : 'Watch (61+d)';
    return {
      sku: r.sku,
      productName: r.productName,
      category: r.category || '',
      batchNumber: r.batchNumber,
      expiryDate: ymd(r.expiryDate),
      daysLeft,
      riskTier: tier,
      qtyReceived: num(r.qtyReceived),
      qtyAvailable,
      unitCost,
      valueAtRisk: round2(qtyAvailable * unitCost),
      receivedAt: ymd(r.receivedAt),
    };
  });

  return {
    id: 'expiring',
    title: 'Expiring Batches (FEFO) Report',
    subtitle: `Expired batches and stock expiring within ${windowDays} days`,
    generatedAt: new Date().toISOString(),
    columns: [
      { key: 'sku', label: 'SKU' },
      { key: 'productName', label: 'Product Name' },
      { key: 'category', label: 'Category' },
      { key: 'batchNumber', label: 'Batch No' },
      { key: 'expiryDate', label: 'Expiry Date' },
      { key: 'daysLeft', label: 'Days Left', type: 'number' },
      { key: 'riskTier', label: 'Risk Tier' },
      { key: 'qtyAvailable', label: 'Available Units', type: 'number' },
      { key: 'unitCost', label: 'Unit Cost', type: 'currency' },
      { key: 'valueAtRisk', label: 'Value at Risk', type: 'currency' },
      { key: 'receivedAt', label: 'Received Date' },
    ],
    summary: [
      { label: 'At-Risk Batches', value: shaped.length, type: 'number' },
      { label: 'Expired Units', value: shaped.filter((r) => r.daysLeft < 0).reduce((s, r) => s + r.qtyAvailable, 0), type: 'number' },
      { label: 'Expiring ≤ 30d Units', value: shaped.filter((r) => r.daysLeft >= 0 && r.daysLeft <= 30).reduce((s, r) => s + r.qtyAvailable, 0), type: 'number' },
      { label: 'Total Cost at Risk', value: round2(shaped.reduce((s, r) => s + r.valueAtRisk, 0)), type: 'currency' },
    ],
    rows: shaped,
  };
}

/* ---------------------------------------------- Invoices & Receivables Aging */
async function invoicesReport({ status, q }) {
  const where = [];
  const params = [];
  if (status === 'overdue') where.push("i.status IN ('unpaid','partial') AND i.due_date < CURDATE()");
  else if (status) { where.push('i.status = ?'); params.push(status); }
  if (q) { where.push('(i.invoice_no LIKE ? OR o.order_no LIKE ? OR ph.name LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = await queryRows(
    `SELECT i.invoice_no AS invoiceNo, o.order_no AS orderNo, ph.name AS pharmacyName, o.payment_method AS paymentMethod,
            i.issue_date AS issueDate, i.due_date AS dueDate, i.status,
            i.amount + i.credited_amount AS originalAmount, i.credited_amount AS creditedAmount,
            i.amount, i.amount_paid AS amountPaid, GREATEST(i.amount - i.amount_paid, 0) AS balance,
            DATEDIFF(CURDATE(), i.due_date) AS daysOverdue
     FROM invoices i
     JOIN orders o ON o.id = i.order_id
     JOIN pharmacies ph ON ph.id = i.pharmacy_id
     ${clause}
     ORDER BY (i.status IN ('unpaid','partial') AND i.due_date < CURDATE()) DESC, i.due_date ASC`,
    params
  );

  const shaped = rows.map((r) => {
    const balance = round2(num(r.balance));
    const daysOverdue = num(r.daysOverdue);
    const isOverdue = ['unpaid', 'partial'].includes(r.status) && daysOverdue > 0;
    const agingBucket =
      r.status === 'paid' ? 'Settled'
      : r.status === 'void' ? 'Void'
      : !isOverdue ? 'Current'
      : daysOverdue <= 30 ? '1–30 Days Overdue'
      : daysOverdue <= 60 ? '31–60 Days Overdue'
      : '60+ Days Overdue';
    return {
      invoiceNo: r.invoiceNo,
      orderNo: r.orderNo,
      pharmacyName: r.pharmacyName,
      paymentMethod: r.paymentMethod,
      issueDate: ymd(r.issueDate),
      dueDate: ymd(r.dueDate),
      daysOverdue: isOverdue ? daysOverdue : 0,
      agingBucket,
      originalAmount: round2(num(r.originalAmount)),
      creditedAmount: round2(num(r.creditedAmount)),
      amount: round2(num(r.amount)),
      amountPaid: round2(num(r.amountPaid)),
      balance,
      status: isOverdue ? 'overdue' : r.status,
    };
  });

  return {
    id: 'invoices',
    title: 'Invoices & Receivables Aging Report',
    subtitle: 'Invoice balances, due dates, credits/refunds, and overdue aging buckets',
    generatedAt: new Date().toISOString(),
    columns: [
      { key: 'invoiceNo', label: 'Invoice No' },
      { key: 'orderNo', label: 'Order No' },
      { key: 'pharmacyName', label: 'Pharmacy' },
      { key: 'paymentMethod', label: 'Method' },
      { key: 'issueDate', label: 'Issued' },
      { key: 'dueDate', label: 'Due Date' },
      { key: 'daysOverdue', label: 'Days Overdue', type: 'number' },
      { key: 'agingBucket', label: 'Aging Bucket' },
      { key: 'originalAmount', label: 'Original Amount', type: 'currency' },
      { key: 'creditedAmount', label: 'Credited', type: 'currency' },
      { key: 'amount', label: 'Net Invoice', type: 'currency' },
      { key: 'amountPaid', label: 'Paid', type: 'currency' },
      { key: 'balance', label: 'Balance Due', type: 'currency' },
      { key: 'status', label: 'Status' },
    ],
    summary: [
      { label: 'Total Invoices', value: shaped.length, type: 'number' },
      { label: 'Total Receivable', value: round2(shaped.reduce((s, r) => s + (['unpaid', 'partial', 'overdue'].includes(r.status) ? r.balance : 0), 0)), type: 'currency' },
      { label: 'Overdue Balance', value: round2(shaped.reduce((s, r) => s + (r.status === 'overdue' ? r.balance : 0), 0)), type: 'currency' },
      { label: 'Total Credited', value: round2(shaped.reduce((s, r) => s + r.creditedAmount, 0)), type: 'currency' },
    ],
    rows: shaped,
  };
}

/* ------------------------------------------------------- Payments & Refunds */
async function paymentsReport({ direction, method, q, from, to }) {
  const LEDGER = `(
    SELECT p.id, p.invoice_id, p.amount, p.method, p.reference, p.paid_at, p.recorded_by, p.return_id FROM payments p
    UNION ALL
    SELECT NULL, i.id, i.amount_paid - COALESCE(s.total, 0), 'auto', CONCAT('AUTO-', i.invoice_no), i.issue_date, NULL, NULL
    FROM invoices i LEFT JOIN (SELECT invoice_id, SUM(amount) AS total FROM payments GROUP BY invoice_id) s ON s.invoice_id = i.id
    WHERE i.amount_paid - COALESCE(s.total, 0) > 0.005
  ) l
  JOIN invoices i ON i.id = l.invoice_id
  JOIN orders o ON o.id = i.order_id
  JOIN pharmacies ph ON ph.id = i.pharmacy_id
  LEFT JOIN users u ON u.id = l.recorded_by
  LEFT JOIN return_requests rr ON rr.id = l.return_id`;

  const where = [];
  const params = [];
  if (direction === 'in') where.push('l.amount > 0');
  if (direction === 'out') where.push('l.amount < 0');
  if (method) { where.push('l.method = ?'); params.push(method); }
  if (q) { where.push('(i.invoice_no LIKE ? OR o.order_no LIKE ? OR ph.name LIKE ? OR l.reference LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`); }
  if (from) { where.push('l.paid_at >= ?'); params.push(`${from} 00:00:00`); }
  if (to) { where.push('l.paid_at <= ?'); params.push(`${to} 23:59:59`); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = await queryRows(
    `SELECT l.paid_at AS paidAt, IF(l.amount < 0, 'Outgoing Refund', 'Incoming Payment') AS direction,
            i.invoice_no AS invoiceNo, o.order_no AS orderNo, ph.name AS pharmacyName,
            l.method, l.reference, rr.return_no AS returnNo, l.amount, u.full_name AS recordedBy
     FROM ${LEDGER} ${clause}
     ORDER BY l.paid_at DESC, l.invoice_id DESC, l.id DESC`,
    params
  );

  const shaped = rows.map((r) => ({
    paidAt: ymdHm(r.paidAt),
    direction: r.direction,
    invoiceNo: r.invoiceNo,
    orderNo: r.orderNo,
    pharmacyName: r.pharmacyName,
    method: r.method,
    reference: r.reference || '',
    returnNo: r.returnNo || '',
    amount: round2(num(r.amount)),
    recordedBy: r.recordedBy || (r.method === 'auto' ? 'Automatic' : ''),
  }));

  const moneyIn = round2(shaped.filter((r) => r.amount > 0).reduce((s, r) => s + r.amount, 0));
  const refundsOut = round2(shaped.filter((r) => r.amount < 0).reduce((s, r) => s + Math.abs(r.amount), 0));

  return {
    id: 'payments',
    title: 'Payments & Refunds Report',
    subtitle: 'Full cash-in payments and refund ledger across invoices',
    generatedAt: new Date().toISOString(),
    columns: [
      { key: 'paidAt', label: 'Paid At' },
      { key: 'direction', label: 'Type' },
      { key: 'invoiceNo', label: 'Invoice No' },
      { key: 'orderNo', label: 'Order No' },
      { key: 'pharmacyName', label: 'Pharmacy' },
      { key: 'method', label: 'Method' },
      { key: 'reference', label: 'Reference' },
      { key: 'returnNo', label: 'Return No' },
      { key: 'amount', label: 'Amount', type: 'currency' },
      { key: 'recordedBy', label: 'Recorded By' },
    ],
    summary: [
      { label: 'Transactions', value: shaped.length, type: 'number' },
      { label: 'Money In', value: moneyIn, type: 'currency' },
      { label: 'Refunds Out', value: refundsOut, type: 'currency' },
      { label: 'Net Received', value: round2(moneyIn - refundsOut), type: 'currency' },
    ],
    rows: shaped,
  };
}

/* ----------------------------------------------------- Returns & Quarantine */
async function returnsReport({ status, q, from, to }) {
  const where = [];
  const params = [];
  if (status) { where.push('r.status = ?'); params.push(status); }
  if (q) { where.push('(r.return_no LIKE ? OR o.order_no LIKE ? OR ph.name LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  if (from) { where.push('r.created_at >= ?'); params.push(`${from} 00:00:00`); }
  if (to) { where.push('r.created_at <= ?'); params.push(`${to} 23:59:59`); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const windowDays = Number(process.env.RETURN_WINDOW_DAYS || 30);

  const rows = await queryRows(
    `SELECT r.return_no AS returnNo, r.created_at AS createdAt, o.order_no AS orderNo, ph.name AS pharmacyName,
            r.reason_type AS reasonType, r.status, r.refund_amount AS refundAmount, r.decision_note AS decisionNote,
            DATEDIFF(r.created_at, o.delivered_at) AS daysAfterDelivery,
            (SELECT COALESCE(SUM(ri.quantity), 0) FROM return_items ri WHERE ri.return_id = r.id) AS unitCount,
            (SELECT COALESCE(SUM(ri.quantity * ri.unit_price), 0) FROM return_items ri WHERE ri.return_id = r.id) AS requestedValue,
            (SELECT COALESCE(SUM(ri.qty_restocked), 0) FROM return_items ri WHERE ri.return_id = r.id) AS restockedUnits,
            (SELECT COALESCE(SUM(ri.qty_disposed), 0) FROM return_items ri WHERE ri.return_id = r.id) AS disposedUnits,
            (SELECT COALESCE(SUM(GREATEST(CAST(ri.qty_received AS SIGNED) - ri.qty_restocked - ri.qty_disposed, 0)), 0) FROM return_items ri WHERE ri.return_id = r.id) AS quarantineUnits
     FROM return_requests r
     JOIN orders o ON o.id = r.order_id
     JOIN pharmacies ph ON ph.id = r.pharmacy_id
     ${clause}
     ORDER BY r.created_at DESC, r.id DESC`,
    params
  );

  const shaped = rows.map((r) => ({
    returnNo: r.returnNo,
    createdAt: ymdHm(r.createdAt),
    orderNo: r.orderNo,
    pharmacyName: r.pharmacyName,
    reasonType: r.reasonType,
    outsideWindow: r.reasonType !== 'damaged' && r.daysAfterDelivery != null && num(r.daysAfterDelivery) > windowDays ? 'Yes' : 'No',
    unitCount: num(r.unitCount),
    requestedValue: round2(num(r.requestedValue)),
    refundAmount: round2(num(r.refundAmount)),
    restockedUnits: num(r.restockedUnits),
    disposedUnits: num(r.disposedUnits),
    quarantineUnits: num(r.quarantineUnits),
    status: r.status,
    decisionNote: r.decisionNote || '',
  }));

  return {
    id: 'returns',
    title: 'Returns & Quarantine Report',
    subtitle: 'Return requests, refunds issued, and quarantine disposition tracking',
    generatedAt: new Date().toISOString(),
    columns: [
      { key: 'returnNo', label: 'Return No' },
      { key: 'createdAt', label: 'Requested At' },
      { key: 'orderNo', label: 'Order No' },
      { key: 'pharmacyName', label: 'Pharmacy' },
      { key: 'reasonType', label: 'Reason' },
      { key: 'outsideWindow', label: 'Outside Window' },
      { key: 'unitCount', label: 'Units Requested', type: 'number' },
      { key: 'requestedValue', label: 'Requested Value', type: 'currency' },
      { key: 'refundAmount', label: 'Refund Amount', type: 'currency' },
      { key: 'restockedUnits', label: 'Restocked', type: 'number' },
      { key: 'disposedUnits', label: 'Disposed', type: 'number' },
      { key: 'quarantineUnits', label: 'In Quarantine', type: 'number' },
      { key: 'status', label: 'Status' },
      { key: 'decisionNote', label: 'Decision Note' },
    ],
    summary: [
      { label: 'Total Returns', value: shaped.length, type: 'number' },
      { label: 'Total Refunded', value: round2(shaped.reduce((s, r) => s + r.refundAmount, 0)), type: 'currency' },
      { label: 'Units in Quarantine', value: shaped.reduce((s, r) => s + r.quarantineUnits, 0), type: 'number' },
      { label: 'Needs Review', value: shaped.filter((r) => r.status === 'requested').length, type: 'number' },
    ],
    rows: shaped,
  };
}

module.exports = {
  ordersReport,
  pharmaciesReport,
  inventoryReport,
  salesReport,
  productSalesReport,
  lowStockReport,
  expiringReport,
  invoicesReport,
  paymentsReport,
  returnsReport,
};
