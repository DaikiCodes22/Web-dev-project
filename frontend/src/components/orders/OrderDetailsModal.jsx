//import { useState } from 'react';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import { Spinner, ErrorBox } from '../ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getOrder } from '../../services/admin.service.js'; // Make sure this fetches findById(id)
import DeliveryProofPhoto from './DeliveryProofPhoto.jsx';
import Badge from '../ui/Badge.jsx';
import { fmtDate, ORDER_STATUS, peso, TERMS } from '../../utils/format.js';

export default function OrderDetailsModal({ orderId, onClose }) {
  const { data: order, error, loading } = useAsync(() => getOrder(orderId), [orderId]);

  const handleExportInvoice = () => {
    // You can trigger a print view or call an export endpoint here
    window.print();
  };

  return (
    <Modal title={order ? `Order ${order.orderNo}` : 'Order Details'} subtitle={order?.pharmacyName} onClose={onClose}>
      {loading && <Spinner />}
      {error && <ErrorBox message={error} />}
      {order && (
        <div className="grid gap-4">
          <div className="flex justify-between items-center text-sm border-b border-line pb-3">
            <div>
              <p className="text-mut">Placed on: {fmtDate(order.createdAt)}</p>
              <p className="text-mut">Payment: {TERMS[order.paymentMethod] || order.paymentMethod}</p>
            </div>
            <div className="flex items-center gap-2"><Badge tone={ORDER_STATUS[order.status]?.tone || 'neutral'}>{ORDER_STATUS[order.status]?.label || order.status}</Badge><Button size="sm" variant="secondary" onClick={handleExportInvoice}>Print</Button></div>
          </div>

          {order.status === 'delivered' && <section className="grid gap-2"><h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-mut">Proof of delivery</h3><DeliveryProofPhoto orderId={order.id} hasProof={Boolean(order.deliveryPhoto)} /></section>}

          <div>
            <p className="mb-2 text-[11px] uppercase tracking-[0.08em] text-mut">Order Items & Batch Allocations</p>
            <div className="border border-line rounded-lg overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-row border-b border-line text-mut text-xs uppercase">
                  <tr>
                    <th className="p-2.5">Product</th>
                    <th className="p-2.5 text-right">Qty</th>
                    <th className="p-2.5 text-right">Unit Price</th>
                    <th className="p-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="p-2.5">
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-mut">SKU: {item.sku} {item.packSize ? `· ${item.packSize}` : ''}</p>
                        {/* Display FIFO batch allocations if available */}
                        {item.batches && item.batches.length > 0 && (
                          <div className="mt-1 text-[11px] text-mut">
                            Batches: {item.batches.map(b => `Batch ${b.batchNumber} (${b.quantity} pcs)`).join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="p-2.5 text-right">{item.quantity}</td>
                      <td className="p-2.5 text-right">{peso(item.unitPrice)}</td>
                      <td className="p-2.5 text-right font-medium">{peso(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-line">
            <div className="text-right">
              <p className="text-sm text-mut">Grand Total</p>
              <p className="text-xl font-bold text-navy">{peso(order.total)}</p>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
