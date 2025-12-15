import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { Products } from './components/Products';
import { Orders } from './components/Orders';
import { Analytics } from './components/Analytics';
import { Settings } from './components/Settings';
import { Login } from './components/Login';
import LandingPage from './components/LandingPage';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';

interface ProtectedRouteProps {
  redirectPath: string;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ redirectPath }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to={redirectPath} replace />;
  }
  return <Outlet />;
};

function AppContent() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [ordersOpenNew, setOrdersOpenNew] = useState(false);
  
  const handleViewChange = (view: string) => {
    console.log('Switching to view:', view);
    // special marker: orders:new -> open Orders and trigger new-order modal
    if (view === 'orders:new') {
      setCurrentView('orders');
      setOrdersOpenNew(true);
      return;
    }
    setCurrentView(view);
  };
  
  const renderCurrentView = () => {
    console.log('Current view:', currentView);
    try {
      switch (currentView) {
        case 'dashboard':
          return <Dashboard />;
        case 'products':
          console.log('Rendering Products component');
          return <Products />;
        case 'orders':
          return <Orders openNewOrder={ordersOpenNew} onCloseNew={() => setOrdersOpenNew(false)} />;
        case 'analytics':
          return <Analytics />;
        case 'settings':
          return <Settings />;
        default:
          return <Dashboard />;
      }
    } catch (error: any) {
      console.error('Error rendering view:', error);
      return <div className="p-6 text-red-600">Error loading component: {error.message}</div>;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar currentView={currentView} onViewChange={handleViewChange} />
      <main className="flex-1 overflow-y-auto">
        {renderCurrentView()}
      </main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <DataProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute redirectPath="/login" />}>
              <Route path="/app" element={<AppContent />} />
              {/* Future authenticated routes can go here */}
            </Route>
            {/* Fallback for undefined routes, can be a 404 page */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </DataProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;