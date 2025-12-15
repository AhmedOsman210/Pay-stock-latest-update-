import React, { useEffect, useMemo, useState } from 'react';
import { 
  User, 
  Bell, 
  Shield, 
  CreditCard, 
  Store, 
  Database,
  Save
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

export const Settings: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    address: '',
    role: user?.role || 'admin'
  });

  const [businessData, setBusinessData] = useState({
    businessName: 'PoyStock Store',
    businessAddress: '123 Commerce St, Business City, BC 12345',
    businessPhone: '+1 (555) 123-4567',
    businessEmail: 'info@poystock.com',
    taxId: '12-3456789',
    currency: 'USD'
  });

  // Load stored business settings on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem('settings.business');
      if (raw) {
        const parsed = JSON.parse(raw);
        setBusinessData(prev => ({ ...prev, ...parsed }));
      }
    } catch {}
  }, []);

  const initialNotif = useMemo(() => {
    try {
      const raw = localStorage.getItem('settings.notifications');
      return raw ? JSON.parse(raw) : null;
    } catch {}
    return null;
  }, []);
  type NotifState = {
    emailNotifications: boolean;
    lowStockAlerts: boolean;
    orderUpdates: boolean;
    dailyReports: boolean;
    marketingEmails: boolean;
  };
  const [notifications, setNotifications] = useState<NotifState>(
    initialNotif || {
      emailNotifications: true,
      lowStockAlerts: true,
      orderUpdates: true,
      dailyReports: false,
      marketingEmails: false,
    }
  );

  useEffect(() => {
    localStorage.setItem('settings.notifications', JSON.stringify(notifications));
  }, [notifications]);

  // Keep profile form in sync when user changes
  useEffect(() => {
    setProfileData(prev => ({
      ...prev,
      name: user?.name || '',
      email: user?.email || '',
      role: user?.role || 'admin',
    }));
  }, [user]);

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'business', label: 'Business', icon: Store },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'backup', label: 'Backup', icon: Database }
  ];

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      if (activeTab === 'profile') {
        await api.updateProfile({
          name: profileData.name,
          email: profileData.email,
          phone: profileData.phone,
          address: profileData.address,
        });
        await refreshProfile();
        setSuccess('Profile updated successfully');
      } else if (activeTab === 'business') {
        localStorage.setItem('settings.business', JSON.stringify(businessData));
        setSuccess('Business settings saved locally');
      } else if (activeTab === 'notifications') {
        // Already persisted via effect
        setSuccess('Notification preferences saved');
      } else if (activeTab === 'security') {
        // Security actions have their own buttons below
        setSuccess('Nothing to save here. Use the action buttons above.');
      } else if (activeTab === 'payments') {
        // Respect: no updates in payments
        setSuccess('Payments settings are view-only.');
      } else if (activeTab === 'backup') {
        setSuccess('Use backup/export buttons to proceed.');
      }
    } catch (e: any) {
      setError(e.message || 'Failed to save settings');
    } finally {
      setSaving(false);
      setTimeout(() => setSuccess(null), 2500);
    }
  };

  // Security helpers
  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' });
  const changePassword = async () => {
    setError(null);
    setSuccess(null);
    if (!pwd.current || !pwd.next || !pwd.confirm) {
      return setError('Fill all password fields');
    }
    if (pwd.next !== pwd.confirm) return setError('New passwords do not match');
    try {
      await api.changePassword(pwd.current, pwd.next);
      setSuccess('Password updated successfully');
      setPwd({ current: '', next: '', confirm: '' });
    } catch (e: any) {
      setError(e.message || 'Failed to update password');
    }
  };

  // Backup/Export helpers (client-side)
  // simple restore preview state handled inline
  const createBackup = async () => {
    setError(null); setSuccess(null);
    try {
      const [productsResp, ordersResp] = await Promise.all([
        api.getProducts({}),
        api.getOrders({}),
      ]);
      const payload = {
        exportedAt: new Date().toISOString(),
        business: businessData,
        notifications,
        products: productsResp?.products ?? productsResp,
        orders: ordersResp?.orders ?? ordersResp,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const ts = new Date().toISOString().replace(/[:.]/g, '-');
      a.href = url; a.download = `paystock-backup-${ts}.json`; a.click();
      URL.revokeObjectURL(url);
      setSuccess('Backup created and downloaded');
    } catch (e: any) {
      setError(e.message || 'Failed to create backup');
    }
  };

  const fileInputId = 'restore-file-input';
  const triggerRestore = () => {
    const el = document.getElementById(fileInputId) as HTMLInputElement | null;
    el?.click();
  };

  const handleRestoreFile: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
  setError(null); setSuccess(null);
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const prodCount = Array.isArray(json.products) ? json.products.length : 0;
      const orderCount = Array.isArray(json.orders) ? json.orders.length : 0;
      setSuccess(`Backup loaded (products: ${prodCount}, orders: ${orderCount}). Import coming soon.`);
    } catch (e: any) {
      setError('Invalid backup file');
  } finally {
      e.target.value = '';
    }
  };
  const exportJSON = () => {
    const blob = new Blob([
      JSON.stringify({
        business: businessData,
        notifications,
      }, null, 2),
    ], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'paystock-settings.json'; a.click();
    URL.revokeObjectURL(url);
  };

  const exportCSV = () => {
    const rows = [
      ['Section', 'Key', 'Value'],
      ...Object.entries(businessData).map(([k, v]) => ['business', k, String(v)]),
      ...Object.entries(notifications).map(([k, v]) => ['notifications', k, String(v)]),
    ];
    const csv = rows.map(r => r.map(x => '"' + x.replace(/"/g, '""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'paystock-settings.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'profile':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Profile Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                  <input
                    type="text"
                    value={profileData.name}
                    onChange={(e) => setProfileData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                  <input
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                  <input
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) => setProfileData(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
                  <select
                    value={profileData.role}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                  >
                    <option value="admin">Administrator</option>
                    <option value="staff">Staff Member</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                  <input
                    type="text"
                    value={profileData.address}
                    onChange={(e) => setProfileData(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="123 Main St, City, State 12345"
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 'business':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Business Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Business Name</label>
                  <input
                    type="text"
                    value={businessData.businessName}
                    onChange={(e) => setBusinessData(prev => ({ ...prev, businessName: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tax ID</label>
                  <input
                    type="text"
                    value={businessData.taxId}
                    onChange={(e) => setBusinessData(prev => ({ ...prev, taxId: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Business Phone</label>
                  <input
                    type="tel"
                    value={businessData.businessPhone}
                    onChange={(e) => setBusinessData(prev => ({ ...prev, businessPhone: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Business Email</label>
                  <input
                    type="email"
                    value={businessData.businessEmail}
                    onChange={(e) => setBusinessData(prev => ({ ...prev, businessEmail: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Default Currency</label>
                  <select
                    value={businessData.currency}
                    onChange={(e) => setBusinessData(prev => ({ ...prev, currency: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="USD">USD - US Dollar</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="GBP">GBP - British Pound</option>
                    <option value="CAD">CAD - Canadian Dollar</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Business Address</label>
                  <textarea
                    value={businessData.businessAddress}
                    onChange={(e) => setBusinessData(prev => ({ ...prev, businessAddress: e.target.value }))}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 'notifications':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Notification Preferences</h3>
              <div className="space-y-4">
                {Object.entries(notifications).map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900 capitalize">
                        {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                      </p>
                      <p className="text-sm text-gray-600">
                        {key === 'emailNotifications' && 'Receive notifications via email'}
                        {key === 'lowStockAlerts' && 'Get alerts when products are running low'}
                        {key === 'orderUpdates' && 'Notifications for new orders and updates'}
                        {key === 'dailyReports' && 'Daily summary reports'}
                        {key === 'marketingEmails' && 'Marketing and promotional emails'}
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(value)}
                        onChange={(e) => setNotifications((prev: NotifState) => ({ ...prev, [key]: e.target.checked }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'security':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Security Settings</h3>
              <div className="space-y-6">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Change Password</h4>
                  <div className="space-y-4">
                    <input
                      type="password"
                      value={pwd.current}
                      onChange={(e) => setPwd(p => ({ ...p, current: e.target.value }))}
                      placeholder="Current Password"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <input
                      type="password"
                      value={pwd.next}
                      onChange={(e) => setPwd(p => ({ ...p, next: e.target.value }))}
                      placeholder="New Password"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <input
                      type="password"
                      value={pwd.confirm}
                      onChange={(e) => setPwd(p => ({ ...p, confirm: e.target.value }))}
                      placeholder="Confirm New Password"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button onClick={changePassword} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                      Update Password
                    </button>
                  </div>
                </div>
                <div className="border-t border-gray-200 pt-6">
                  <h4 className="font-medium text-gray-900 mb-2">Two-Factor Authentication</h4>
                  <p className="text-sm text-gray-600 mb-4">Add an extra layer of security to your account</p>
                  <button disabled className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors opacity-60 cursor-not-allowed" title="Coming soon">
                    Enable 2FA
                  </button>
                </div>
              </div>
            </div>
          </div>
        );

      case 'payments':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Payment Settings</h3>
              <div className="space-y-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-medium text-blue-900 mb-2">Payment Integration Setup</h4>
                  <p className="text-sm text-blue-800 mb-4">
                    Connect your payment processors to start accepting payments securely.
                  </p>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-white rounded-lg border">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center">
                          <CreditCard className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Stripe</p>
                          <p className="text-sm text-gray-600">Credit cards, digital wallets</p>
                        </div>
                      </div>
                      <button disabled title="Payments are managed elsewhere" className="px-3 py-1 text-sm bg-blue-300 text-white rounded cursor-not-allowed">
                        Connect
                      </button>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-white rounded-lg border">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-500 rounded flex items-center justify-center">
                          <CreditCard className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">PayPal</p>
                          <p className="text-sm text-gray-600">PayPal payments</p>
                        </div>
                      </div>
                      <button disabled title="Payments are managed elsewhere" className="px-3 py-1 text-sm border border-gray-200 text-gray-400 rounded cursor-not-allowed">
                        Connect
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'backup':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Data Management</h3>
              <div className="space-y-6">
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-2">Backup & Restore</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    Keep your data safe with regular backups
                  </p>
                  <div className="space-y-3">
                    <button onClick={createBackup} className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                      <Database className="w-4 h-4" />
                      <span>Create Backup</span>
                    </button>
                    <button onClick={triggerRestore} className="w-full flex items-center justify-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                      <span>Restore from Backup</span>
                    </button>
                    <input id={fileInputId} type="file" accept="application/json" className="hidden" onChange={handleRestoreFile} />
                  </div>
                </div>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h4 className="font-medium text-yellow-800 mb-2">Export Data</h4>
                  <p className="text-sm text-yellow-700 mb-4">
                    Export your data in various formats
                  </p>
                  <div className="space-y-2">
                    <button onClick={exportCSV} className="px-3 py-1 text-sm bg-yellow-600 text-white rounded hover:bg-yellow-700 transition-colors mr-2">
                      Export as CSV
                    </button>
                    <button onClick={exportJSON} className="px-3 py-1 text-sm bg-yellow-600 text-white rounded hover:bg-yellow-700 transition-colors">
                      Export as JSON
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-600 mt-1">Manage your account and application preferences</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="flex">
          {/* Sidebar */}
          <div className="w-64 border-r border-gray-200">
            <nav className="p-4 space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                      activeTab === tab.id
                        ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-blue-700' : 'text-gray-500'}`} />
                    <span className="font-medium">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1 p-6">
            {error && (
              <div className="mb-4 p-3 rounded bg-red-50 text-red-700 border border-red-200">{error}</div>
            )}
            {success && (
              <div className="mb-4 p-3 rounded bg-green-50 text-green-700 border border-green-200">{success}</div>
            )}
            {renderTabContent()}
            
            <div className="flex justify-end pt-6 border-t border-gray-200 mt-6">
              <button
                onClick={handleSave}
                disabled={saving}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${saving ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'} text-white`}
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};