import React, { useMemo, useState } from 'react';
import { Search, Filter, Eye, Edit, Package, DollarSign, Clock, PlusCircle, CheckCircle, XCircle } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { OrderModal } from './OrderModal';

interface OrdersProps {
  openNewOrder?: boolean;
  onCloseNew?: () => void;
}

export const Orders: React.FC<OrdersProps> = ({ openNewOrder = false, onCloseNew }) => {
  const { orders, updateOrderStatus, loading, error } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [viewOrderId, setViewOrderId] = useState<string | null>(null);
  const [editOrderId, setEditOrderId] = useState<string | null>(null);

  const markCompleted = async (id: string) => {
    setLocalError(null);
    setSuccessMsg(null);
    setCompletingId(id);
    try {
      await updateOrderStatus(id, 'completed' as any);
      setSuccessMsg('Order marked as completed.');
      setTimeout(() => setSuccessMsg(null), 2500);
    } catch (e: any) {
      setLocalError(e?.message || 'Failed to complete order');
      setTimeout(() => setLocalError(null), 3500);
    } finally {
      setCompletingId(null);
    }
  };

  // Effect: open OrderModal when parent requests a new order
  React.useEffect(() => {
    if (openNewOrder) {
      setIsOrderModalOpen(true);
      // notify parent to reset the flag if provided
      if (onCloseNew) onCloseNew();
    }
  }, [openNewOrder, onCloseNew]);

  const cancelOrder = async (id: string) => {
    setLocalError(null);
    setSuccessMsg(null);
    if (!window.confirm('Cancel this order? Product stock will be returned.')) return;
    setCancellingId(id);
    try {
      await updateOrderStatus(id, 'cancelled' as any);
      setSuccessMsg('Order cancelled and stock restocked.');
      setTimeout(() => setSuccessMsg(null), 2500);
    } catch (e: any) {
      setLocalError(e?.message || 'Failed to cancel order');
      setTimeout(() => setLocalError(null), 3500);
    } finally {
      setCancellingId(null);
    }
  };

  const filteredOrders = orders.filter(order => {
    const term = searchTerm.toLowerCase();
    const idStr = String((order as any).order_number || order.id || '');
    const matchesSearch = (order.customer_name?.toLowerCase().includes(term) ?? false) ||
                          idStr.toLowerCase().includes(term) ||
                          (order.customer_email?.toLowerCase().includes(term) ?? false);
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'processing':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'shipped':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'delivered':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'completed':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  const getPaymentStatusColor = (paymentStatus: string) => {
    switch (paymentStatus) {
      case 'paid':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const orderStats = {
    total: orders.length,
    pending: orders.filter(o => o.status === 'pending').length,
    processing: orders.filter(o => o.status === 'processing').length,
    completed: orders.filter(o => o.status === 'completed').length,
    revenue: orders.reduce((sum, order) => sum + (order.payment_status === 'paid' ? Number(order.total_amount) : 0), 0)
  };

  const orderById = useMemo(() => new Map(orders.map(o => [o.id, o])), [orders]);

  return (
    <div className="p-6 space-y-6 bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Orders</h1>
          <p className="text-gray-600 mt-1 dark:text-gray-300">Track and manage customer orders</p>
        </div>
        <button
          onClick={() => setIsOrderModalOpen(true)}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Order</span>
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 dark:bg-red-900 dark:border-red-700">
          <div className="flex items-center">
            <span className="text-red-800 dark:text-red-200">{error}</span>
          </div>
        </div>
      )}

      {/* Local Alerts */}
      {localError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-800 dark:bg-red-900 dark:border-red-700 dark:text-red-200">
          {localError}
        </div>
      )}
      {successMsg && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-green-800 dark:bg-green-900 dark:border-green-700 dark:text-green-200">
          {successMsg}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600 dark:text-gray-300">Loading orders...</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Total Orders</p>
              <p className="text-2xl font-bold text-gray-900 mt-1 dark:text-white">{orderStats.total}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center dark:bg-blue-900">
              <Package className="w-6 h-6 text-blue-600 dark:text-blue-200" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Pending</p>
              <p className="text-2xl font-bold text-gray-900 mt-1 dark:text-white">{orderStats.pending}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center dark:bg-yellow-900">
              <Clock className="w-6 h-6 text-yellow-600 dark:text-yellow-200" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Processing</p>
              <p className="text-2xl font-bold text-gray-900 mt-1 dark:text-white">{orderStats.processing}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center dark:bg-blue-900">
              <Package className="w-6 h-6 text-blue-600 dark:text-blue-200" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Revenue</p>
              <p className="text-2xl font-bold text-gray-900 mt-1 dark:text-white">${orderStats.revenue.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center dark:bg-green-900">
              <DollarSign className="w-6 h-6 text-green-600 dark:text-green-200" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 dark:bg-gray-800 dark:border-gray-700">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-4 h-4" />
            <input
              type="text"
              placeholder="Search orders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-400 dark:text-gray-500" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 dark:bg-gray-800 dark:border-gray-700">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200 dark:bg-gray-700 dark:border-gray-600">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-300">
                  Order
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-300">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-300">
                  Items
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-300">
                  Total
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-300">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-300">
                  Payment
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-300">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-300">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">#{order.id}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{order.customer_name}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{order.customer_email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">
                      {(order.items?.length ?? 0)} item{(order.items?.length ?? 0) !== 1 ? 's' : ''}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    ${Number(order.total_amount).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <select
                      value={order.status}
                      onChange={(e) => updateOrderStatus(order.id, e.target.value as any)}
                      className={`text-xs font-medium rounded-full px-2 py-1 border-0 ${getStatusColor(order.status)}`}
                    >
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getPaymentStatusColor(order.payment_status)}`}>
                      {order.payment_status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {new Date(order.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button onClick={() => setViewOrderId(order.id)} className="text-blue-600 hover:text-blue-900 p-1 hover:bg-blue-50 rounded dark:text-blue-400 dark:hover:text-blue-300 dark:hover:bg-gray-700" title="View">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={() => setEditOrderId(order.id)} className="text-gray-600 hover:text-gray-900 p-1 hover:bg-gray-50 rounded dark:text-gray-400 dark:hover:text-gray-300 dark:hover:bg-gray-700" title="Edit">
                        <Edit className="w-4 h-4" />
                      </button>
                      {order.status !== 'completed' && order.status !== 'cancelled' && (
                        <button
                          onClick={() => markCompleted(order.id)}
                          disabled={completingId === order.id}
                          className={`inline-flex items-center space-x-1 p-1 rounded ${completingId === order.id ? 'opacity-50 cursor-not-allowed' : 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-gray-700'}`}
                          title="Mark as Completed"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                      {order.status !== 'completed' && order.status !== 'cancelled' && (
                        <button
                          onClick={() => cancelOrder(order.id)}
                          disabled={cancellingId === order.id}
                          className={`inline-flex items-center space-x-1 p-1 rounded ${cancellingId === order.id ? 'opacity-50 cursor-not-allowed' : 'text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-gray-700'}`}
                          title="Cancel Order"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {isOrderModalOpen && (
        <OrderModal isOpen={isOrderModalOpen} onClose={() => setIsOrderModalOpen(false)} />
      )}

      {/* View Order Modal */}
      {viewOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Order Details</h3>
              <button onClick={() => setViewOrderId(null)} className="text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200">✕</button>
            </div>
            {orderById.get(viewOrderId) ? (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">Order #</div>
                    <div className="font-medium text-gray-900 dark:text-white">{orderById.get(viewOrderId)!.order_number || orderById.get(viewOrderId)!.id}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">Date</div>
                    <div className="font-medium text-gray-900 dark:text-white">{new Date(orderById.get(viewOrderId)!.created_at).toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">Customer</div>
                    <div className="font-medium text-gray-900 dark:text-white">{orderById.get(viewOrderId)!.customer_name}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">Email</div>
                    <div className="font-medium text-gray-900 dark:text-white">{orderById.get(viewOrderId)!.customer_email}</div>
                  </div>
                </div>
                <div>
                  <div className="text-gray-500 dark:text-gray-400 mb-1">Items</div>
                  <div className="border rounded-lg dark:border-gray-700">
                    <table className="w-full text-left">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-3 py-2">Product</th>
                          <th className="px-3 py-2">Qty</th>
                          <th className="px-3 py-2">Unit</th>
                          <th className="px-3 py-2">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(orderById.get(viewOrderId)!.items || []).map((it, idx) => (
                          <tr key={idx} className="border-t dark:border-gray-700">
                            <td className="px-3 py-2">{it.product_name}</td>
                            <td className="px-3 py-2">{it.quantity}</td>
                            <td className="px-3 py-2">${Number(it.unit_price).toFixed(2)}</td>
                            <td className="px-3 py-2">${Number(it.total_price).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="text-gray-500 dark:text-gray-400">Status: <span className="font-medium text-gray-900 dark:text-white">{orderById.get(viewOrderId)!.status}</span></div>
                  <div className="text-gray-900 dark:text-white font-semibold">Total: ${Number(orderById.get(viewOrderId)!.total_amount).toFixed(2)}</div>
                </div>
            </div>
          ) : (
            <div className="text-gray-500 dark:text-gray-400">Order not found</div>
          )}
          </div>
        </div>
      )}

      {/* Edit Order Modal */}
      {editOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Edit Order</h3>
              <button onClick={() => setEditOrderId(null)} className="text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200">✕</button>
            </div>
            {orderById.get(editOrderId) ? (
              <EditOrderForm
                order={orderById.get(editOrderId)!}
                onClose={() => setEditOrderId(null)}
              />
            ) : (
              <div className="text-gray-500 dark:text-gray-400">Order not found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Inline form component to edit a subset of order fields
const EditOrderForm: React.FC<{ order: any; onClose: () => void }> = ({ order, onClose }) => {
  const { updateOrderStatus, updateOrder } = useData();
  const [status, setStatus] = useState(order.status);
  const [name, setName] = useState(order.customer_name || '');
  const [email, setEmail] = useState(order.customer_email || '');
  const [phone, setPhone] = useState(order.customer_phone || '');
  const [address, setAddress] = useState(order.shipping_address || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      // Save status via orders endpoint
      await updateOrderStatus(order.id, status);
      // Save editable fields
      await updateOrder(order.id, {
        customer_name: name,
        customer_email: email,
        customer_phone: phone,
        shipping_address: address,
      });
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <div className="text-red-600 text-sm">{error}</div>}
      <div className="grid grid-cols-1 gap-4">
        <div>
          <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Customer Name</label>
          <input value={name} onChange={e => setName(e.target.value)} className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
        </div>
        <div>
          <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Customer Email</label>
          <input value={email} onChange={e => setEmail(e.target.value)} className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
        </div>
        <div>
          <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Phone</label>
          <input value={phone} onChange={e => setPhone(e.target.value)} className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
        </div>
        <div>
          <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Shipping Address</label>
          <textarea value={address} onChange={e => setAddress(e.target.value)} className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
        </div>
        <div>
          <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Status</label>
          <select value={status} onChange={e => setStatus(e.target.value)} className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>
      <div className="flex justify-end space-x-2">
        <button onClick={onClose} className="px-4 py-2 rounded border dark:border-gray-600">Close</button>
        <button onClick={save} disabled={saving} className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50">Save</button>
      </div>
    </div>
  );
};