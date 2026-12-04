export const RETURN_REASON = {
  damaged: 'Damaged or defective',
  wrong_item: 'Wrong item delivered',
  not_as_described: 'Not as described',
  changed_mind: 'Changed my mind',
  other: 'Other',
};

// What staff see, and what the pharmacy sees
export const STAFF_RETURN_STATUS = {
  requested: { label: 'Needs review', tone: 'black' },
  approved: { label: 'Awaiting goods', tone: 'blue' },
  received: { label: 'In quarantine', tone: 'sky' },
  completed: { label: 'Completed', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};
export const PHARMACY_RETURN_STATUS = {
  requested: { label: 'Waiting for review', tone: 'black' },
  approved: { label: 'Approved', tone: 'blue' },
  received: { label: 'Goods received', tone: 'sky' },
  completed: { label: 'Completed', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};

export const PAYMENT_METHOD_LABEL = { bank_transfer: 'Bank transfer', ewallet: 'E-wallet', cash: 'Cash', cheque: 'Cheque', refund: 'Refund', auto: 'Auto-recorded' };
export const RECORD_METHODS = ['bank_transfer', 'ewallet', 'cash', 'cheque'];

export const invoiceTone = (inv) => {
  if (inv.status === 'void') return { tone: 'neutral', label: 'Void · fully refunded' };
  if (inv.status === 'paid') return { tone: 'green', label: 'Paid' };
  if (inv.isOverdue) return { tone: 'red', label: `Overdue ${inv.daysOverdue} day${inv.daysOverdue === 1 ? '' : 's'}` };
  if (inv.status === 'partial') return { tone: 'blue', label: 'Partly paid' };
  return { tone: 'neutral', label: 'Unpaid' };
};

export const dt = (s) => (s ? new Date(String(s).replace(' ', 'T')).toLocaleString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—');
