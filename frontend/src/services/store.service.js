import api from './api.js';

export const getCatalog = (params) => api.get('/products', { params }).then((r) => r.data);
export const placeOrder = (items, notes, paymentMethod) =>
  api.post('/orders', { items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })), notes, paymentMethod }).then((r) => r.data);
export const myOrders = (params) => api.get('/orders', { params }).then((r) => r.data);
export const getMyOrder = (id) => api.get(`/orders/${id}`).then((r) => r.data);
export const getOrderDeliveryProof = (id) => api.get(`/orders/${id}/delivery-proof`, { responseType: 'blob' }).then((r) => URL.createObjectURL(r.data));

// ---- Returns (added by the returns update)
export const getReturnable = (orderId) => api.get(`/returns/returnable/${orderId}`).then((r) => r.data);
export const createReturn = (formData) => api.post('/returns', formData).then((r) => r.data);
export const myReturns = (params) => api.get('/returns/mine', { params }).then((r) => r.data);
