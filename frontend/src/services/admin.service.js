import api from './api.js';

const get = (url, params) => api.get(url, { params }).then((r) => r.data);

// Dashboard & Reports
export const getDashboard = () => get('/admin/dashboard');
export const getSales = (period) => get('/admin/dashboard/sales', { period });
export const getReport = (type, params) => get(`/admin/reports/${type}`, params);
export const downloadReportCsv = async (type, params = {}) => {
  const res = await api.get(`/admin/reports/${type}`, {
    params: { ...params, format: 'csv' },
    responseType: 'blob',
  });
  const cd = res.headers?.['content-disposition'] || '';
  const match = cd.match(/filename="?([^"]+)"?/i);
  const suffix = params?.period ? `-${params.period}` : '';
  const fallback = `apd-${type}${suffix}-${new Date().toISOString().slice(0, 10)}.csv`;
  const filename = match ? match[1] : fallback;
  const url = URL.createObjectURL(res.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Pharmacy accounts
export const listCustomers = (params) => get('/customers', params);
export const getCustomer = (id) => get(`/customers/${id}`);
export const createCustomer = (formData) => api.post('/customers', formData).then((r) => r.data);
export const updateCustomer = (id, body) => api.put(`/customers/${id}`, body).then((r) => r.data);
export const setCustomerStatus = (id, body) => api.patch(`/customers/${id}/status`, body).then((r) => r.data);
export const uploadPermit = (id, file) => {
  const fd = new FormData();
  fd.append('permit', file);
  return api.post(`/customers/${id}/document`, fd).then((r) => r.data);
};
/** Permits are private, so fetch with the auth header and open as a blob URL. */
export const openPermit = async (id) => {
  const res = await api.get(`/customers/${id}/document`, { responseType: 'blob' });
  window.open(URL.createObjectURL(res.data), '_blank', 'noopener');
};

// Inventory
export const listProducts = (params) => get('/products', params);
export const createProduct = (body) => api.post('/products', body).then((r) => r.data);
export const listBatches = (id) => get(`/products/${id}/batches`);
export const addBatch = (id, body) => api.post(`/products/${id}/batches`, body).then((r) => r.data);
export const getProduct = (id) => get(`/products/${id}`);
export const uploadProductImage = (id, file) => {
  const fd = new FormData();
  fd.append('image', file);
  return api.post(`/products/${id}/image`, fd).then((r) => r.data);
};
export const removeProductImage = (id) => api.delete(`/products/${id}/image`).then((r) => r.data);

// Orders & invoices
export const listOrders = (params) => get('/orders', params);
export const getOrder = (id) => get(`/orders/${id}`);
export const updateOrderStatus = (id, status, proofFile) => {
  if (!proofFile) return api.patch(`/orders/${id}/status`, { status }).then((r) => r.data);
  const form = new FormData();
  form.append('status', status);
  form.append('proof', proofFile);
  return api.patch(`/orders/${id}/status`, form).then((r) => r.data);
};
export const getOrderDeliveryProof = (id) => api.get(`/orders/${id}/delivery-proof`, { responseType: 'blob' }).then((r) => URL.createObjectURL(r.data));
export const listInvoices = (params) => get('/admin/invoices', params);
export const recordPayment = (invoiceId, body) => api.post(`/admin/invoices/${invoiceId}/payments`, body).then((r) => r.data);

// ---- Returns & Finance (added by the returns update)
export const listReturns = (params) => get('/returns', params);
export const getReturn = (id) => get(`/returns/${id}`);
export const listQuarantine = () => get('/returns/quarantine');
export const approveReturn = (id, body) => api.patch(`/returns/${id}/approve`, body).then((r) => r.data);
export const rejectReturn = (id, reason) => api.patch(`/returns/${id}/reject`, { reason }).then((r) => r.data);
export const receiveReturn = (id, items) => api.post(`/returns/${id}/receive`, { items }).then((r) => r.data);
export const resolveReturn = (id, decisions) => api.post(`/returns/${id}/resolve`, { decisions }).then((r) => r.data);
/** Photos are private evidence, so fetch them with the login token and show them from a blob URL */
export const returnPhotoUrl = async (returnId, photoId) => URL.createObjectURL((await api.get(`/returns/${returnId}/photos/${photoId}`, { responseType: 'blob' })).data);
export const listFinancePayments = (params) => get('/finance/payments', params);
export const listFinanceInvoices = (params) => get('/finance/invoices', params);
