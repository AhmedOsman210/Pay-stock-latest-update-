// Prefer VITE_API_URL; otherwise, use the current host so phones on the LAN can reach your PC's backend.
const API_BASE_URL = (() => {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL as string;
  const { protocol, hostname } = window.location;
  // If running on localhost/127.0.0.1 in dev, still point to your machine's host for mobile
  const host = hostname || 'localhost';
  return `${protocol}//${host}:3001/api`;
})();

interface ApiResponse {
  token?: string;
  user?: { id: string; name: string; email: string; role: 'admin' | 'staff' | 'customer'; };
  // Add other common API response types here
}


class ApiService {
  baseURL: string;
  token: string | null;

  constructor() {
    this.baseURL = API_BASE_URL;
    this.token = localStorage.getItem('token');
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }

  getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    return headers;
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const config: RequestInit = {
      headers: this.getHeaders(),
      ...options,
    };

    try {
      console.log(`Making API request to: ${url}`, { method: config.method || 'GET', headers: config.headers });
      const response = await fetch(url, config);
      
      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      let data;
      
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        // If not JSON, try to get text response
        const text = await response.text();
        data = { error: text || `HTTP error! status: ${response.status}` };
      }

      if (!response.ok) {
        console.error(`API Error ${response.status}:`, data);
        console.error('Response headers:', Object.fromEntries(response.headers.entries()));
        console.error('Request details:', { url, method: config.method, body: config.body });
        
        // Handle specific error cases
        if (response.status === 401) {
          // Clear token and notify app to logout
          this.setToken(null);
          try { localStorage.removeItem('user'); } catch {}
          try { window.dispatchEvent(new CustomEvent('auth:unauthorized')); } catch {}
          throw new Error('Authentication required. Please log in again.');
        } else if (response.status === 403) {
          throw new Error('Access denied. Insufficient permissions.');
        } else if (response.status === 404) {
          throw new Error('Resource not found.');
        } else if (response.status >= 500) {
          throw new Error(`Server error (${response.status}): ${data.details || data.error || 'Please try again later.'}`);
        }
        throw new Error(data.error || `HTTP error! status: ${response.status}`);
      }

      return data as T;
    } catch (error: any) {
      console.error('API request failed:', error);

      // Broader network error detection (different browsers/runtime embed different messages)
      const networkErrorRegex = /failed to fetch|networkerror|network error|networkrequestfailed/i;
      const isNetworkError =
        error instanceof TypeError ||
        error?.name === 'TypeError' ||
        (typeof error?.message === 'string' && networkErrorRegex.test(error.message));

      if (isNetworkError) {
        throw new Error(`Unable to connect to server at ${url}. Ensure the backend is running and accessible. (${error.message || 'network error'})`);
      }

      throw new Error(error.message || 'An unknown API error occurred');
    }
  }

  // Auth endpoints
  async login(email: string, password: string): Promise<ApiResponse> {
    const data = await this.request<ApiResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    
    if (data.token) {
      this.setToken(data.token);
    }
    
    return data;
  }

  async register(userData: any): Promise<any> {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async logout(): Promise<void> {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } finally {
      this.setToken(null);
    }
  }

  async getProfile(): Promise<any> {
    return this.request('/auth/profile');
  }

  async updateProfile(userData: any): Promise<any> {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<any> {
    return this.request('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  // Product endpoints
  async getProducts(filters: any = {}): Promise<any> {
    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value as string);
      }
    });
    
    const queryString = queryParams.toString();
    return this.request(`/products${queryString ? `?${queryString}` : ''}`);
  }

  async getProduct(id: string): Promise<any> {
    return this.request(`/products/${id}`);
  }

  async createProduct(productData: any): Promise<any> {
    return this.request('/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  }

  async updateProduct(id: string, productData: any): Promise<any> {
    return this.request(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  }

  async deleteProduct(id: string): Promise<any> {
    return this.request(`/products/${id}`, {
      method: 'DELETE',
    });
  }

  async updateProductStock(id: string, stock: number, movementType: string = 'adjustment'): Promise<any> {
    return this.request(`/products/${id}/stock`, {
      method: 'PUT',
      body: JSON.stringify({ stock, movement_type: movementType }),
    });
  }

  async getLowStockProducts(): Promise<any> {
    return this.request('/products/alerts/low-stock');
  }

  async getStockMovements(productId: string, limit: number = 50): Promise<any> {
    return this.request(`/products/${productId}/movements?limit=${limit}`);
  }

  // Order endpoints
  async getOrders(filters: any = {}): Promise<any> {
    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value as string);
      }
    });
    
    const queryString = queryParams.toString();
    return this.request(`/orders${queryString ? `?${queryString}` : ''}`);
  }

  async getOrder(id: string): Promise<any> {
    return this.request(`/orders/${id}`);
  }

  async createOrder(orderData: any): Promise<any> {
    return this.request('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData),
    });
  }

  async updateOrderStatus(id: string, status: string): Promise<any> {
    return this.request(`/orders/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  }

  async updateOrder(id: string, fields: any): Promise<any> {
    return this.request(`/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(fields),
    });
  }

  async updatePaymentStatus(id: string, paymentStatus: string, paymentReference: string | null = null): Promise<any> {
    return this.request(`/orders/${id}/payment`, {
      method: 'PUT',
      body: JSON.stringify({ payment_status: paymentStatus, payment_reference: paymentReference }),
    });
  }

  async getOrderStats(dateFrom: string | null = null, dateTo: string | null = null): Promise<any> {
    const queryParams = new URLSearchParams();
    if (dateFrom) queryParams.append('date_from', dateFrom);
    if (dateTo) queryParams.append('date_to', dateTo);
    
    const queryString = queryParams.toString();
    return this.request(`/orders/stats/overview${queryString ? `?${queryString}` : ''}`);
  }

  // Health check
  async healthCheck(): Promise<any> {
    return this.request('/health');
  }
}

export default new ApiService();