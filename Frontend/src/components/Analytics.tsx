import React, { useEffect, useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Package, ShoppingCart, Users } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import apiService from '../services/api';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export const Analytics: React.FC = () => {
  const { products, orders } = useData();

  // Time range selection
  const [range, setRange] = useState<'30d' | '7d' | '90d' | 'year'>('30d');
  const [loading, setLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [stats, setStats] = useState<{ total_orders: number; total_revenue: number; avg_order_value: number; }>(
    { total_orders: 0, total_revenue: 0, avg_order_value: 0 }
  );

  const formatDateTime = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const yyyy = d.getFullYear();
    const mm = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    const hh = pad(d.getHours());
    const mi = pad(d.getMinutes());
    const ss = pad(d.getSeconds());
    return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
  };

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      setStatsError(null);
      try {
        const now = new Date();
        let from = new Date();
        if (range === '7d') from.setDate(now.getDate() - 7);
        else if (range === '30d') from.setDate(now.getDate() - 30);
        else if (range === '90d') from.setDate(now.getDate() - 90);
        else {
          // This year
          from = new Date(now.getFullYear(), 0, 1, 0, 0, 0);
        }
        const date_from = formatDateTime(from);
        const date_to = formatDateTime(now);
        const resp = await apiService.getOrderStats(date_from, date_to);
        const s = resp?.stats || {};
        setStats({
          total_orders: Number(s.total_orders || 0),
          total_revenue: Number(s.total_revenue || 0),
          avg_order_value: Number(s.avg_order_value || 0),
        });
      } catch (e: any) {
        setStatsError(e?.message || 'Failed to load stats');
        // Fallback to client computations
        const revenue = orders.reduce((sum, o) => sum + (o.payment_status === 'paid' ? Number(o.total_amount) : 0), 0);
        const count = orders.length;
        const aov = count > 0 ? orders.reduce((s, o) => s + Number(o.total_amount || 0), 0) / count : 0;
        setStats({ total_orders: count, total_revenue: revenue, avg_order_value: aov });
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [range, orders]);

  // Derive local fallbacks for other UI sections
  const totalRevenue = stats.total_revenue;
  const totalOrders = stats.total_orders;
  const averageOrderValue = stats.avg_order_value;

  // Build revenue-by-day chart data from orders for the selected range (paid only)
  const chartData = useMemo(() => {
    const now = new Date();
    let from = new Date();
    if (range === '7d') from.setDate(now.getDate() - 7);
    else if (range === '30d') from.setDate(now.getDate() - 30);
    else if (range === '90d') from.setDate(now.getDate() - 90);
    else from = new Date(now.getFullYear(), 0, 1, 0, 0, 0);

    const dayKey = (d: Date) => {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    };

    // Initialize map with zero values for continuity across the range
    const days: Record<string, number> = {};
    const cursor = new Date(from);
    while (cursor <= now) {
      days[dayKey(cursor)] = 0;
      cursor.setDate(cursor.getDate() + 1);
    }

    for (const o of orders) {
      if (o.payment_status !== 'paid') continue;
      const d = new Date(o.created_at);
      if (d < from || d > now) continue;
      const key = dayKey(d);
      days[key] = (days[key] || 0) + Number(o.total_amount || 0);
    }

    return Object.entries(days)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([date, revenue]) => ({ date, revenue }));
  }, [orders, range]);
  
  // Recent performance (mock data for demonstration)
  const revenueGrowth = 12.5;
  const orderGrowth = 8.3;
  const productViews = 1247;
  
  const topProducts = useMemo(() => [...products]
    .sort((a, b) => Number(b.stock) - Number(a.stock))
    .slice(0, 5), [products]);

  const recentSales = useMemo(() => [...orders]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 6), [orders]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-600 mt-1">Track your business performance and insights</p>
        </div>
        <div className="flex items-center space-x-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as any)}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="30d">Last 30 days</option>
            <option value="7d">Last 7 days</option>
            <option value="90d">Last 90 days</option>
            <option value="year">This year</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">${Number(totalRevenue).toLocaleString()}</p>
              <div className="flex items-center mt-2">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-sm text-green-500 font-medium ml-1">+{revenueGrowth}%</span>
                <span className="text-sm text-gray-600 ml-2">vs last month</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Orders</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{Number(totalOrders).toLocaleString()}</p>
              <div className="flex items-center mt-2">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-sm text-green-500 font-medium ml-1">+{orderGrowth}%</span>
                <span className="text-sm text-gray-600 ml-2">vs last month</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <ShoppingCart className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Avg Order Value</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">${Number(averageOrderValue || 0).toFixed(2)}</p>
              <div className="flex items-center mt-2">
                <TrendingDown className="w-4 h-4 text-red-500" />
                <span className="text-sm text-red-500 font-medium ml-1">-2.1%</span>
                <span className="text-sm text-gray-600 ml-2">vs last month</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <Package className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Product Views</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{productViews.toLocaleString()}</p>
              <div className="flex items-center mt-2">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-sm text-green-500 font-medium ml-1">+18.2%</span>
                <span className="text-sm text-gray-600 ml-2">vs last month</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts and Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Products by Stock</h2>
          <div className="space-y-4">
            {topProducts.map((product, index) => (
              <div key={product.id} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span className="text-sm font-medium text-blue-600">{index + 1}</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{product.name}</p>
                    <p className="text-sm text-gray-600">{(product as any).category_name || ''}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900">{Number(product.stock)} units</p>
                  <p className="text-sm text-gray-600">${Number(product.price).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Sales */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Recent Sales</h2>
          {(loading || statsError) && (
            <div className="text-sm text-gray-500 mb-2">
              {loading ? 'Loading stats...' : statsError}
            </div>
          )}
          <div className="space-y-4">
    {recentSales.map((order) => (
              <div key={order.id} className="flex items-center justify-between">
                <div>
      <p className="font-medium text-gray-900">#{order.id}</p>
      <p className="text-sm text-gray-600">{order.customer_name}</p>
                </div>
                <div className="text-right">
      <p className="font-medium text-gray-900">${Number(order.total_amount || 0).toFixed(2)}</p>
      <p className="text-sm text-gray-600">{new Date(order.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trend</h2>
        <div className="h-64">
          {chartData.length === 0 ? (
            <div className="h-full bg-gray-50 rounded-lg flex items-center justify-center text-gray-600">
              No revenue data in selected range
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `$${Number(v).toLocaleString()}`} width={70} />
                <Tooltip formatter={(v: any) => [`$${Number(v).toLocaleString()}`, 'Revenue']} labelFormatter={(l) => `Date: ${l}`} />
                <Area type="monotone" dataKey="revenue" stroke="#3b82f6" fillOpacity={1} fill="url(#revGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};