import React, { useState } from 'react';
import { 
  TrendingUp, 
  Package, 
  ShoppingCart, 
  DollarSign, 
  AlertTriangle,
  Users,
  ArrowUp,
  ArrowDown,
  Sun,
  Moon
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useTheme } from '../contexts/ThemeContext';
import { ProductModal } from './ProductModal';

interface DashboardProps {
  onViewChange?: (view: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onViewChange }) => {
  const { products, orders, getLowStockProducts, loading, error } = useData();
  const { theme, toggleTheme } = useTheme();
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  
  const lowStockProducts = getLowStockProducts();
  const totalRevenue = orders.reduce((sum, order) => sum + (order.payment_status === 'paid' ? Number(order.total_amount) : 0), 0);
  const openOrdersValue = orders.reduce((sum, order) => sum + ((order.status !== 'completed' && order.status !== 'cancelled') ? Number(order.total_amount) : 0), 0);
  const pendingOrders = orders.filter(order => order.status === 'pending').length;
  const totalProducts = products.length;

  // Quick Actions handlers
  const handleAddProduct = () => {
    setIsProductModalOpen(true);
  };

  const handleNewOrder = () => {
    // Prefer using the provided view-change callback so the app shell can control UI
    if (onViewChange) {
      // send a special view marker that the Orders component can interpret to open the "new order" modal
      onViewChange('orders:new');
      return;
    }
    // fallback
    window.location.hash = '#/orders';
  };

  const handleViewReports = () => {
    if (onViewChange) { onViewChange('analytics'); return; }
    window.location.hash = '#/analytics';
  };

  const handleManageUsers = () => {
    if (onViewChange) { onViewChange('settings'); return; }
    window.location.hash = '#/settings';
  };

  const stats = [
    {
      title: 'Total Revenue',
      value: `$${totalRevenue.toLocaleString()}`,
      change: '+12.5%',
      changeType: 'increase',
      icon: DollarSign,
      color: 'bg-green-500'
    },
    {
      title: 'Open Orders Value',
      value: `$${openOrdersValue.toLocaleString()}`,
      change: '-3.1%',
      changeType: 'decrease',
      icon: ShoppingCart,
      color: 'bg-emerald-500'
    },
    {
      title: 'Total Products',
      value: totalProducts.toString(),
      change: '+3.2%',
      changeType: 'increase',
      icon: Package,
      color: 'bg-blue-500'
    },
    {
      title: 'Pending Orders',
      value: pendingOrders.toString(),
      change: '-8.1%',
      changeType: 'decrease',
      icon: ShoppingCart,
      color: 'bg-orange-500'
    },
    {
      title: 'Low Stock Items',
      value: lowStockProducts.length.toString(),
      change: '+15.3%',
      changeType: 'increase',
      icon: AlertTriangle,
      color: 'bg-red-500'
    }
  ];

  return (
    <div className="p-6 space-y-6 bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-600 mt-1 dark:text-gray-300">Welcome back! Here's what's happening with your store.</p>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? (
              <Moon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            ) : (
              <Sun className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            )}
          </button>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Last updated: {new Date().toLocaleString()}
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 dark:bg-red-900 dark:border-red-700">
          <div className="flex items-center">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-300 mr-2" />
            <span className="text-red-800 dark:text-red-200">{error}</span>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600 dark:text-gray-300">Loading dashboard data...</span>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          const ChangeIcon = stat.changeType === 'increase' ? ArrowUp : ArrowDown;
          return (
            <div key={index} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">{stat.title}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-2 dark:text-white">{stat.value}</p>
                  <div className="flex items-center mt-2">
                    <ChangeIcon className={`w-4 h-4 ${
                      stat.changeType === 'increase' ? 'text-green-500' : 'text-red-500'
                    }`} />
                    <span className={`text-sm font-medium ml-1 ${
                      stat.changeType === 'increase' ? 'text-green-500' : 'text-red-500'
                    }`}>
                      {stat.change}
                    </span>
                    <span className="text-sm text-gray-600 ml-2 dark:text-gray-400">vs last month</span>
                  </div>
                </div>
                <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Alerts and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Alert */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center dark:text-white">
            <AlertTriangle className="w-5 h-5 text-red-500 mr-2" />
            Low Stock Alerts
          </h2>
          <div className="space-y-3">
            {lowStockProducts.length === 0 ? (
              <p className="text-gray-500 text-center py-4 dark:text-gray-400">No low stock items</p>
            ) : (
              lowStockProducts.slice(0, 5).map((product) => (
                <div key={product.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg dark:bg-red-900">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{product.name}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">SKU: {product.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-red-600 dark:text-red-300">{product.stock === 0 ? 'Not Available' : `${product.stock} left`}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Min: {product.low_stock_threshold}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center dark:text-white">
            <ShoppingCart className="w-5 h-5 text-blue-500 mr-2" />
            Recent Orders
          </h2>
          <div className="space-y-3">
    {orders.slice(0, 5).map((order) => (
              <div key={order.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg dark:bg-gray-900">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{order.customer_name}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">#{order.id}</p>
                </div>
                <div className="text-right">
      <p className="font-medium text-gray-900 dark:text-white">${Number(order.total_amount).toFixed(2)}</p>
                  <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                    order.status === 'completed' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-800 dark:text-emerald-100' :
                    order.status === 'delivered' ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100' :
                    order.status === 'shipped' ? 'bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100' :
                    order.status === 'processing' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100' :
                    'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                  }`}>
                    {order.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 dark:bg-gray-800 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 dark:text-white">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={handleAddProduct}
            className="p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors text-center dark:bg-blue-900 dark:hover:bg-blue-800"
          >
            <Package className="w-8 h-8 text-blue-600 mx-auto mb-2 dark:text-blue-200" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">Add Product</span>
          </button>
          <button
            onClick={handleNewOrder}
            className="p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors text-center dark:bg-green-900 dark:hover:bg-green-800"
          >
            <ShoppingCart className="w-8 h-8 text-green-600 mx-auto mb-2 dark:text-green-200" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">New Order</span>
          </button>
          <button
            onClick={handleViewReports}
            className="p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors text-center dark:bg-purple-900 dark:hover:bg-purple-800"
          >
            <TrendingUp className="w-8 h-8 text-purple-600 mx-auto mb-2 dark:text-purple-200" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">View Reports</span>
          </button>
          <button
            onClick={handleManageUsers}
            className="p-4 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors text-center dark:bg-orange-900 dark:hover:bg-orange-800"
          >
            <Users className="w-8 h-8 text-orange-600 mx-auto mb-2 dark:text-orange-200" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">Manage Users</span>
          </button>
        </div>
      </div>

      {isProductModalOpen && (
        <ProductModal isOpen={isProductModalOpen} onClose={() => setIsProductModalOpen(false)} />
      )}
    </div>
  );
};