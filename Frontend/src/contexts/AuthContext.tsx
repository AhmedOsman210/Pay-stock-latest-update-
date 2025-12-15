import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import apiService from '../services/api';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'staff' | 'customer';
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const login = async (email: string, password: string) => {
    try {
      const response = await apiService.login(email, password);
      const { token, user } = response;
      
      if (!token || !user) {
        throw new Error('Invalid response from server');
      }
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));

      setUser(user);
      setIsAuthenticated(true);
    } catch (error: any) {
      console.error('Login failed:', error);
      // You might want to get a more specific error message from the backend
      throw new Error(error.message || 'Failed to log in');
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setIsAuthenticated(false);
  };

  const refreshProfile = async () => {
    try {
      const resp = await apiService.getProfile();
      if (resp?.user) {
        localStorage.setItem('user', JSON.stringify(resp.user));
        setUser(resp.user);
        setIsAuthenticated(true);
      }
    } catch (e) {
      // If unauthorized, ensure logout cascade occurs via apiService logic
      console.error('Failed to refresh profile', e);
    }
  };

  // Add an effect to check for existing token on component mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (token && storedUser) {
      try {
        const user = JSON.parse(storedUser);
        // Set token in API service
        apiService.setToken(token);
        setUser(user);
        setIsAuthenticated(true);
        // Optionally, validate token with backend here if needed
      } catch (e) {
        console.error("Failed to parse stored user data", e);
        logout(); // Clear invalid data
      }
    }
    const onUnauthorized = () => {
      // Avoid infinite loops: only logout if currently authenticated
      if (isAuthenticated) {
        logout();
      }
    };
    window.addEventListener('auth:unauthorized' as any, onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized' as any, onUnauthorized);
  }, [isAuthenticated]);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};