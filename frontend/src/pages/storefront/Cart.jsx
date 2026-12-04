import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Banknote, Landmark, Smartphone, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Field.jsx';
import { Notice } from '../../components/ui/States.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { placeOrder } from '../../services/store.service.js';
import { errMsg } from '../../services/api.js';
import { TERMS, peso } from '../../utils/format.js';

// The pharmacy picks a payment method on every order. There are no fixed terms or credit limits.
const METHODS = [
  { value: 'COD', icon: Banknote, hint: 'Pay the rider when your order arrives.' },
  { value: 'BANK', icon: Landmark, hint: 'Online banking or bank transfer.' },
  { value: 'EWALLET', icon: Smartphone, hint: 'GCash, Maya or any other e-wallet.' },
];
const AFTER = {
  COD: 'Have the payment ready when it is delivered.',
  BANK: 'Our team will send the bank details once your order is approved.',
  EWALLET: 'Our team will send the e-wallet details once your order is approved.',
};

export default function Cart() {
  const { items, setQty, remove, clear, total } = useCart();
  const { pharmacy, refresh } = useAuth();
  const [method, setMethod] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState(null);

  const submit = async () => {
    setBusy(true); setError('');
    try { const order = await placeOrder(items, notes, method); clear(); setPlaced(order); refresh(); }
    catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  if (placed) return (
    <Card className="mx-auto max-w-lg p-8 text-center">
      <h1 className="font-cond text-2xl font-semibold">Order {placed.orderNo} received</h1>
      <p className="mt-2 text-mut">Total {peso(placed.total, 2)} · {TERMS[placed.paymentMethod]}.</p>
      <p className="mt-1 text-mut">{AFTER[placed.paymentMethod]} We'll confirm once it's approved and batched.</p>
      <div className="mt-6 flex justify-center gap-2"><Link to="/store/orders" className="rounded-lg bg-navy px-4 py-2 text-sm font-medium text-white">View my orders</Link><Link to="/store" className="rounded-lg border border-line px-4 py-2 text-sm font-medium">Keep shopping</Link></div>
    </Card>
  );

  if (!items.length) return <Card className="p-12 text-center text-mut">Your cart is empty. <Link to="/store" className="font-medium text-navy underline">Browse the catalog</Link></Card>;

  const active = pharmacy?.status === 'active';
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_360px]">
      <Card>
        <h1 className="px-6 py-5 text-[17px] font-semibold">Your cart</h1>
        <ul>
          {items.map((i) => (
            <li key={i.productId} className="flex flex-wrap items-center gap-4 border-t border-dashed border-line px-6 py-4">
              <div className="min-w-0 flex-1"><p className="font-medium">{i.name}</p><p className="text-xs text-mut">{i.packSize} · {peso(i.price, 2)} each</p></div>
              <Input type="number" min="1" max={i.max} value={i.quantity} onChange={(e) => setQty(i.productId, Number(e.target.value) || 1)} className="w-24" aria-label={`Quantity of ${i.name}`} />
              <span className="w-28 text-right font-medium">{peso(i.price * i.quantity, 2)}</span>
              <button onClick={() => remove(i.productId)} className="rounded-lg p-2 text-mut hover:bg-bad-bg hover:text-bad" aria-label={`Remove ${i.name}`}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="grid gap-4 p-6">
        <h2 className="text-[15px] font-semibold">Order summary</h2>
        <div className="flex justify-between text-lg font-semibold"><span>Total</span><span>{peso(total, 2)}</span></div>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-[13px] font-medium">How would you like to pay?</legend>
          {METHODS.map(({ value, icon: Icon, hint }) => (
            <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${method === value ? 'border-navy bg-navy/5' : 'border-line hover:bg-row'}`}>
              <input type="radio" name="paymentMethod" value={value} checked={method === value} onChange={() => setMethod(value)} className="sr-only" />
              <Icon size={20} strokeWidth={1.75} className={method === value ? 'text-navy' : 'text-mut'} />
              <span><span className="block text-sm font-medium">{TERMS[value]}</span><span className="block text-xs text-mut">{hint}</span></span>
            </label>
          ))}
        </fieldset>

        <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery notes (optional)" aria-label="Delivery notes" />
        {!active && <Notice>Ordering unlocks once your account is verified.</Notice>}
        {error && <Notice tone="red">{error}</Notice>}
        <Button variant="primary" disabled={busy || !active || !method} onClick={submit}>{busy ? 'Placing order…' : method ? 'Place order' : 'Choose a payment method'}</Button>
      </Card>
    </div>
  );
}
