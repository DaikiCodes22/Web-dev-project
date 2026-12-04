const { pool, withTransaction } = require('../config/database');
const ApiError = require('../utils/ApiError');
const { round2 } = require('../utils/pricing');

async function list({ status, pharmacyId, limit, offset }) {
  const where = [];
  const params = [];
  if (status === 'overdue') where.push("i.status IN ('unpaid','partial') AND i.due_date < CURDATE()");
  else if (status) { where.push('i.status = ?'); params.push(status); }
  if (pharmacyId) { where.push('i.pharmacy_id = ?'); params.push(pharmacyId); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM invoices i ${clause}`, params);
  const [rows] = await pool.query(
    `SELECT i.id, i.invoice_no AS invoiceNo, i.order_id AS orderId, ph.name AS pharmacyName, i.amount, i.amount_paid AS amountPaid,
            i.amount - i.amount_paid AS balance, i.issue_date AS issueDate, i.due_date AS dueDate, i.status,
            (i.status IN ('unpaid','partial') AND i.due_date < CURDATE()) AS isOverdue, DATEDIFF(CURDATE(), i.due_date) AS daysOverdue
     FROM invoices i JOIN pharmacies ph ON ph.id = i.pharmacy_id ${clause}
     ORDER BY isOverdue DESC, i.due_date ASC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  return { rows: rows.map((r) => ({ ...r, isOverdue: !!r.isOverdue })), total };
}

/** Record a (possibly partial) payment and reduce the customer's outstanding balance */
async function recordPayment(invoiceId, { amount, method, reference }, userId) {
  return withTransaction(async (conn) => {
    const [[inv]] = await conn.query('SELECT * FROM invoices WHERE id = ? FOR UPDATE', [invoiceId]);
    if (!inv) throw new ApiError(404, 'Invoice not found');
    const [[ord]] = await conn.query('SELECT payment_method AS method, status FROM orders WHERE id = ?', [inv.order_id]);
    if (ord && ord.method === 'COD' && ord.status !== 'delivered') throw new ApiError(409, 'Cash on delivery can only be marked as paid after the order is delivered');
    if (inv.status === 'paid' || inv.status === 'void') throw new ApiError(409, `Invoice is already ${inv.status}`);
    const remaining = round2(inv.amount - inv.amount_paid);
    const pay = round2(amount);
    if (!(pay > 0)) throw new ApiError(422, 'Payment amount must be greater than zero');
    if (pay > remaining) throw new ApiError(422, `Payment exceeds the outstanding balance of ${remaining}`);

    await conn.query('INSERT INTO payments (invoice_id, amount, method, reference, recorded_by) VALUES (?,?,?,?,?)',
      [invoiceId, pay, method || 'bank_transfer', reference || null, userId]);
    const paid = round2(inv.amount_paid + pay);
    await conn.query('UPDATE invoices SET amount_paid = ?, status = ? WHERE id = ?', [paid, paid >= inv.amount ? 'paid' : 'partial', invoiceId]);
    await conn.query('UPDATE pharmacies SET current_balance = GREATEST(0, current_balance - ?) WHERE id = ?', [pay, inv.pharmacy_id]);
    return { invoiceId, amountPaid: paid, balance: round2(inv.amount - paid) };
  });
}

module.exports = { list, recordPayment };
