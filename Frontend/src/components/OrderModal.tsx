import React, { useEffect, useMemo, useState } from 'react';
import { X, ShoppingCart, Plus, Trash2 } from 'lucide-react';
import { useData } from '../contexts/DataContext';

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type LineItem = {
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  total_price: number;
};

export const OrderModal: React.FC<OrderModalProps> = ({ isOpen, onClose }) => {
  const { products, addOrder, refreshProducts } = useData();

  const initialCustomer = {
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    shipping_address: ''
  };

  const [customer, setCustomer] = useState(initialCustomer);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [items, setItems] = useState<LineItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ensure products list is available
  useEffect(() => {
    if (isOpen && products.length === 0) {
      refreshProducts();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    // Reset form each time the modal opens
    setCustomer(initialCustomer);
    setPaymentMethod('cash');
    setItems([]);
    setError(null);
  }, [isOpen]);

  const productMap = useMemo(() => {
    const map: Record<string, { name: string; sku: string; price: number; stock: number }> = {};
    products.forEach(p => {
      map[p.id] = { name: p.name, sku: p.sku, price: p.price, stock: p.stock };
    });
    return map;
  }, [products]);

  const totalAmount = useMemo(
    () => items.reduce((sum, i) => sum + (i.unit_price * i.quantity), 0),
    [items]
  );

  const addEmptyItem = () => {
    setItems(prev => ([
      ...prev,
      { product_id: '', product_name: '', product_sku: '', quantity: 1, unit_price: 0, total_price: 0 }
    ]));
  };

  const removeItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleProductChange = (index: number, productId: string) => {
    const meta = productMap[productId];
    setItems(prev => prev.map((it, i) => i === index
      ? {
          ...it,
          product_id: productId,
          product_name: meta?.name || '',
          product_sku: meta?.sku || '',
          unit_price: meta?.price ?? 0,
          total_price: (meta?.price ?? 0) * (it.quantity || 0)
        }
      : it
    ));
  };

  const handleQuantityChange = (index: number, qtyRaw: string) => {
    const quantity = Math.max(1, parseInt(qtyRaw || '1'));
    const it = items[index];
    const available = it && it.product_id ? (productMap[it.product_id]?.stock ?? Infinity) : Infinity;
    if (available !== Infinity && quantity > available) {
      setError(`Only ${available} unit(s) available for the selected product.`);
      return;
    }
    if (error) setError(null);
    setItems(prev => prev.map((it, i) => i === index
      ? { ...it, quantity, total_price: (it.unit_price || 0) * quantity }
      : it
    ));
  };

  const handleUnitPriceChange = (index: number, priceRaw: string) => {
    const unit_price = Math.max(0, parseFloat(priceRaw || '0'));
    setItems(prev => prev.map((it, i) => i === index
      ? { ...it, unit_price, total_price: unit_price * (it.quantity || 0) }
      : it
    ));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError('Add at least one line item.');
      return;
    }

    // Validate each item
    for (const it of items) {
      if (!it.product_id) {
        setError('Each line item must have a product selected.');
        return;
      }
      if (it.quantity <= 0) {
        setError('Quantity must be at least 1.');
        return;
      }
    }

    setSubmitting(true);
    try {
      await addOrder({
        customer_name: customer.customer_name,
        customer_email: customer.customer_email,
        customer_phone: customer.customer_phone,
        shipping_address: customer.shipping_address,
        items: items.map(it => ({
          product_id: it.product_id,
          product_name: it.product_name,
          product_sku: it.product_sku,
          quantity: it.quantity,
          unit_price: it.unit_price,
          total_price: it.total_price,
        })),
        payment_method: paymentMethod,
        total_amount: totalAmount,
      } as any);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create order');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
              <ShoppingCart className="w-4 h-4 text-green-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">New Order</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Customer details */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-3">Customer Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Customer Name"
                required
                value={customer.customer_name}
                onChange={(e) => setCustomer({ ...customer, customer_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <input
                type="email"
                placeholder="Customer Email"
                required
                value={customer.customer_email}
                onChange={(e) => setCustomer({ ...customer, customer_email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <input
                type="tel"
                placeholder="Customer Phone"
                value={customer.customer_phone}
                onChange={(e) => setCustomer({ ...customer, customer_phone: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <input
                type="text"
                placeholder="Shipping Address"
                value={customer.shipping_address}
                onChange={(e) => setCustomer({ ...customer, shipping_address: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Line items */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-700">Items</h3>
              <button type="button" onClick={addEmptyItem} className="flex items-center space-x-1 px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                <Plus className="w-4 h-4" />
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-3">
              {items.length === 0 && (
                <div className="text-sm text-gray-500">No items. Click "Add Item" to start.</div>
              )}
              {items.map((it, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-5">
                    <select
                      value={it.product_id}
                      onChange={(e) => handleProductChange(index, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value="">Select product</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id} disabled={p.stock === 0}>
                          {p.name} (SKU: {p.sku}){p.stock === 0 ? ' - Not Available' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <input
                      type="number"
                      min={1}
                      value={it.quantity}
                      onChange={(e) => handleQuantityChange(index, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={it.unit_price}
                      onChange={(e) => handleUnitPriceChange(index, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div className="md:col-span-2 text-right font-medium">
                    ${it.total_price.toFixed(2)}
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    <button type="button" onClick={() => removeItem(index)} className="p-2 text-red-600 hover:bg-red-50 rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment and summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="bank">Bank Transfer</option>
              </select>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-gray-600">Total</span>
              <span className="text-2xl font-semibold">${totalAmount.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
