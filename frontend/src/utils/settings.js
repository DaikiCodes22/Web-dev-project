// Labels shown in the Settings pages. Keep PERMISSION_LABELS in sync with backend/src/utils/permissions.js.
export const PERMISSION_LABELS = {
  'dashboard.view': 'View the dashboard',
  'customers.view': 'View pharmacy accounts',
  'customers.manage': 'Add, edit, verify, reject and freeze pharmacies',
  'orders.view': 'View orders and invoices',
  'orders.process': 'Approve, ship, deliver and cancel orders',
  'inventory.view': 'View products and batches',
  'inventory.manage': 'Add products and receive batches',
  'payments.record': 'Record invoice payments',
  'users.manage': 'Manage staff accounts and roles',
  'logs.view': 'View activity logs',
  'returns.manage': 'Review returns and issue refunds',
  'finance.view': 'View payments and invoices',
};

export const ROLE_LABEL = { admin: 'Admin', manager: 'Manager', staff: 'Staff', pharmacy_owner: 'Pharmacy' };
export const ROLE_TONE = { admin: 'blue', manager: 'green', staff: 'neutral', pharmacy_owner: 'black' };

export const ACTION_LABEL = {
  'auth.login': 'Signed in', 'auth.login_failed': 'Failed sign-in', 'auth.register': 'Registered',
  'order.create': 'Order placed', 'order.batching': 'Order approved', 'order.in_transit': 'Order shipped', 'order.delivered': 'Order delivered', 'order.cancelled': 'Order cancelled', 'order.return_request': 'Return requested', 'order.return_approve': 'Return approved', 'order.return_reject': 'Return rejected', 'order.return_receive': 'Return received', 'order.return_resolve': 'Quarantine resolved',
  'customer.create': 'Pharmacy added', 'customer.update': 'Pharmacy edited', 'customer.verify': 'Pharmacy verified', 'customer.reject': 'Pharmacy rejected',
  'customer.freeze': 'Pharmacy frozen', 'customer.unfreeze': 'Pharmacy unfrozen', 'customer.terms': 'Terms changed', 'customer.permit_upload': 'Permit uploaded', 'customer.permit_view': 'Permit viewed',
  'product.create': 'Product added', 'product.update': 'Product edited', 'product.delete': 'Product deleted', 'product.image': 'Product photo changed', 'batch.receive': 'Batch received', 'payment.record': 'Payment recorded',
  'user.create': 'Staff added', 'user.update': 'Staff updated', 'user.reset_password': 'Password reset', 'profile.update': 'Profile updated', 'profile.password': 'Password changed',
};
export const CATEGORY_LABEL = { auth: 'Sign-ins', order: 'Orders', customer: 'Pharmacies', product: 'Products', batch: 'Batches', payment: 'Payments', user: 'Staff accounts', profile: 'Profile changes' };

export const actionTone = (a = '') => {
  if (a === 'auth.login_failed') return 'red';
  if (a.startsWith('auth')) return 'blue';
  if (/reject|freeze|delete|cancel|reset_password/.test(a)) return 'black';
  if (/verify|batching|delivered|create|receive|payment|password/.test(a)) return 'green';
  return 'neutral';
};

export const fmtDateTime = (s) => (s ? new Date(String(s).replace(' ', 'T')).toLocaleString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—');
