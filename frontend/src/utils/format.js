export const peso = (n, d = 0) => '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: d, maximumFractionDigits: d });
export const pesoCompact = (n) => {
  const v = Number(n || 0);
  if (v >= 1e6) return '₱' + (v / 1e6).toFixed(v >= 1e7 ? 1 : 2) + 'M';
  if (v >= 1e3) return '₱' + (v / 1e3).toFixed(v >= 1e5 ? 0 : 1) + 'K';
  return '₱' + Math.round(v);
};
export const num = (n) => Number(n || 0).toLocaleString('en-PH');
export const fmtDate = (s) => {
  if (!s) return '—';
  const str = String(s);
  const d = new Date(str.length === 10 ? `${str}T00:00:00` : str.replace(' ', 'T'));
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
};
export const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export const TERMS = { COD: 'Cash on delivery', BANK: 'Online / bank transfer', EWALLET: 'E-wallet (GCash, Maya)' };
export const CUSTOMER_STATUS = {
  active: { label: 'Active', tone: 'green' },
  pending: { label: 'Pending', tone: 'blue' },
  frozen: { label: 'Frozen', tone: 'red' },
  rejected: { label: 'Rejected', tone: 'black' },
};
export const ORDER_STATUS = {
  pending_approval: { label: 'Pending approval', tone: 'black' },
  batching: { label: 'Batching', tone: 'sky' },
  in_transit: { label: 'In transit', tone: 'blue' },
  delivered: { label: 'Delivered', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};
export const STOCK_STATUS = {
  healthy: { label: 'Healthy', tone: 'green' },
  expiring: { label: 'Expiring soon', tone: 'black' },
  low: { label: 'Low stock', tone: 'red' },
  out: { label: 'Out of stock', tone: 'red' },
};

/**
 * Payment status badge for an order row, from the invoice fields the API returns.
 * Orders get an invoice when they are approved, so before that there is nothing to pay yet.
 */
export function paymentBadge(o) {
  if (o.status === 'cancelled') return { tone: 'neutral', label: 'Cancelled' };
  if (o.paymentStatus === 'void') return { tone: 'neutral', label: 'Fully refunded' };
  const days = (n) => `${n} day${n === 1 ? '' : 's'}`;
  const left = o.amountPaid > 0 ? ` · ${peso(o.amountDue)} left` : '';   // show what is still owed after a part payment
  switch (o.paymentStatus) {
    case 'paid': return { tone: 'green', label: o.refundedAmount > 0 ? `Paid · ${peso(o.refundedAmount)} refunded` : 'Paid' };
    case 'unbilled': return { tone: 'neutral', label: 'Not invoiced yet' };
    case 'overdue': return { tone: 'red', label: `Overdue ${days(o.daysOverdue)}${left}` };
    case 'partial': return { tone: 'blue', label: `Partly paid${left}` };
    default: // unpaid
      if (o.paymentMethod === 'COD' && o.status !== 'delivered') return { tone: 'neutral', label: 'Pay on delivery' };
      if (o.daysUntilDue != null && o.daysUntilDue <= 0) return { tone: 'red', label: 'Due today' };
      if (o.daysUntilDue != null && o.daysUntilDue <= 3) return { tone: 'blue', label: `Due in ${days(o.daysUntilDue)}` };
      return { tone: 'neutral', label: 'Unpaid' };
  }
}
