import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import apiService from '../services/api';
import { useAuth } from './AuthContext';

export interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  low_stock_threshold: number;
  category_id?: number;
  category_name?: string;
  description: string;
  image_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id?: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  shipping_address?: string;
  items: OrderItem[];
  total_amount: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'completed';
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_method?: string;
  created_at: string;
  updated_at: string;
}

interface OrderItem {
  id?: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface DataContextType {
  products: Product[];
  orders: Order[];
  loading: boolean;
  error: string | null;
  addProduct: (product: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateProduct: (id: string, product: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  addOrder: (order: Omit<Order, 'id' | 'order_number' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateOrder: (id: string, fields: Partial<Order>) => Promise<void>;
  updateOrderStatus: (id: string, status: Order['status']) => Promise<void>;
  getLowStockProducts: () => Product[];
  refreshProducts: () => Promise<void>;
  refreshOrders: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();

  // Fetch products from API
  const refreshProducts = async () => {
    try {
      if (!isAuthenticated) return;
      setLoading(true);
      setError(null);
      const response = await apiService.getProducts();
      setProducts(response.products || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch products');
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch orders from API
  const refreshOrders = async () => {
    try {
      if (!isAuthenticated) return;
      setLoading(true);
      setError(null);
      const response = await apiService.getOrders();
      setOrders(response.orders || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch orders');
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  };

  // Add product via API
  const addProduct = async (productData: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Adding product with data:', productData);
      console.log('Current token:', localStorage.getItem('token'));
      await apiService.createProduct(productData);
      await refreshProducts(); // Refresh the list
    } catch (err: any) {
      console.error('Error adding product:', err);
      console.error('Full error object:', JSON.stringify(err, Object.getOwnPropertyNames(err)));
      
      // Provide specific error messages based on the error
      let errorMessage = 'Failed to add product';
      
      if (err.message.includes('Authentication required')) {
        errorMessage = 'Please log in to add products';
      } else if (err.message.includes('Insufficient permissions')) {
        errorMessage = 'You need admin permissions to add products';
      } else if (err.message.includes('Server error')) {
        errorMessage = 'Database connection error. Please ensure the backend server is running and database is set up';
      } else if (err.message.includes('Unable to connect')) {
        errorMessage = 'Cannot connect to backend server. Please check if it\'s running on the correct port';
      } else {
        errorMessage = err.message || 'Failed to add product';
      }
      
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Update product via API
  const updateProduct = async (id: string, productData: Partial<Product>) => {
    try {
      setLoading(true);
      setError(null);
      await apiService.updateProduct(id, productData);
      await refreshProducts(); // Refresh the list
    } catch (err: any) {
      setError(err.message || 'Failed to update product');
      console.error('Error updating product:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Delete product via API
  const deleteProduct = async (id: string) => {
    try {
      setLoading(true);
      setError(null);
      await apiService.deleteProduct(id);
      await refreshProducts(); // Refresh the list
    } catch (err: any) {
      setError(err.message || 'Failed to delete product');
      console.error('Error deleting product:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Add order via API
  const addOrder = async (orderData: Omit<Order, 'id' | 'order_number' | 'created_at' | 'updated_at'>) => {
    try {
      setLoading(true);
      setError(null);
      await apiService.createOrder(orderData);
      await refreshOrders(); // Refresh the list
      await refreshProducts(); // Also refresh products so stock changes are reflected
    } catch (err: any) {
      setError(err.message || 'Failed to add order');
      console.error('Error adding order:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Update order status via API
  const updateOrderStatus = async (id: string, status: Order['status']) => {
    try {
      setLoading(true);
      setError(null);
      await apiService.updateOrderStatus(id, status);
      await refreshOrders(); // Refresh the list
      await refreshProducts(); // product stock may change (restock on cancel, etc.)
    } catch (err: any) {
      setError(err.message || 'Failed to update order status');
      console.error('Error updating order status:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Update order details via API
  const updateOrder = async (id: string, fields: Partial<Order>) => {
    try {
      setLoading(true);
      setError(null);
      await apiService.updateOrder(id, fields);
      await refreshOrders();
      await refreshProducts();
    } catch (err: any) {
      setError(err.message || 'Failed to update order');
      console.error('Error updating order:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Get low stock products
  const getLowStockProducts = () => {
    return products.filter(product => product.stock <= product.low_stock_threshold);
  };

  // Load initial data only when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      refreshProducts();
      refreshOrders();
    } else {
      // Clear stale data on logout
      setProducts([]);
      setOrders([]);
      setError(null);
      setLoading(false);
    }
  }, [isAuthenticated]);

  return (
    <DataContext.Provider value={{
      products,
      orders,
      loading,
      error,
      addProduct,
      updateProduct,
      deleteProduct,
      addOrder,
  updateOrder,
      updateOrderStatus,
      getLowStockProducts,
      refreshProducts,
      refreshOrders
    }}>
      {children}
    </DataContext.Provider>
  );
};