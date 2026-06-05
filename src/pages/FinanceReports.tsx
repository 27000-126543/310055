import { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { TrendingUp, DollarSign, Package, AlertTriangle, RefreshCw, Download, Calendar } from 'lucide-react';
import { api } from '@/utils/api';
import { formatMoney } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { MonthlyReport } from '../../shared/types';

const COLORS = ['#165DFF', '#4080FF', '#00B42A', '#F53F3F', '#FF7D00'];

interface MonthlyStats {
  year: number;
  month: number;
  totalOrders: number;
  completedOrders: number;
  totalRevenue: number;
  totalCompensation: number;
  totalPaid: number;
  totalPending: number;
  netProfit: number;
  onTimeRate: number;
  complaintCount: number;
  averageOrderValue: number;
}

export default function FinanceReports() {
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<MonthlyReport[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyStats | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [reportsRes, monthlyRes] = await Promise.all([
        api.get<MonthlyReport[]>('/api/finance/reports'),
        api.get<MonthlyStats>('/api/finance/monthly'),
      ]);
      const reportsData = await reportsRes.json() || [];
      const monthlyStats = await monthlyRes.json() || null;
      setReports(reportsData);
      setMonthlyData(monthlyStats);
    } catch (error) {
      console.error('Failed to fetch finance data:', error);
      setReports([]);
      setMonthlyData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const stats = {
    totalRevenue: reports.reduce((sum, r) => sum + r.totalRevenue, 0),
    totalOrders: reports.reduce((sum, r) => sum + r.totalOrders, 0),
    avgRevenue: reports.length > 0 ? Math.round(reports.reduce((sum, r) => sum + r.totalRevenue, 0) / reports.length) : 0,
    onTimeRate: reports.length > 0 ? (reports.reduce((sum, r) => sum + r.onTimeRate, 0) / reports.length) : monthlyData?.onTimeRate || 100,
    totalCompensation: reports.reduce((sum, r) => sum + r.totalCompensation, 0),
  };

  const monthlyTrendData = reports.length > 0 ? reports.slice(0, 6).reverse().map((r) => ({
    month: `${r.year}-${String(r.month).padStart(2, '0')}`,
    revenue: r.totalRevenue,
    orders: r.totalOrders,
    compensation: r.totalCompensation,
    profit: r.totalRevenue - r.totalCompensation,
  })) : monthlyData ? [{
    month: `${monthlyData.year}-${String(monthlyData.month).padStart(2, '0')}`,
    revenue: monthlyData.totalRevenue,
    orders: monthlyData.totalOrders,
    compensation: monthlyData.totalCompensation,
    profit: monthlyData.netProfit,
  }] : [];

  interface PieDataItem {
    name: string;
    value: number;
  }

  const routeData = reports.reduce((acc, r) => {
    const key = r.route;
    if (!acc[key]) {
      acc[key] = { name: key, value: 0 };
    }
    acc[key].value += r.totalRevenue;
    return acc;
  }, {} as Record<string, PieDataItem>);

  const pieData: PieDataItem[] = Object.values(routeData).sort((a, b) => b.value - a.value).slice(0, 5);

  const qualityData = monthlyData ? [
    { name: '温控达标', value: stats.onTimeRate, color: '#00B42A' },
    { name: '温控异常', value: Math.max(0, 100 - stats.onTimeRate), color: '#F53F3F' },
  ] : [
    { name: '温控达标', value: 95, color: '#00B42A' },
    { name: '温控异常', value: 5, color: '#F53F3F' },
  ];

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-neutral-800">财务报表</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className="btn-secondary flex items-center gap-2"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
            刷新
          </button>
          <button
            onClick={() => alert('导出功能开发中...')}
            className="btn-primary flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            导出报表
          </button>
        </div>
      </div>

      {monthlyData && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="card p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success-100 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-success-600" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">本月营收</p>
                <p className="text-xl font-bold text-neutral-800">{formatMoney(monthlyData.totalRevenue)}</p>
              </div>
            </div>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                <Package className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">本月订单</p>
                <p className="text-xl font-bold text-neutral-800">{monthlyData.totalOrders}</p>
              </div>
            </div>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">净利润</p>
                <p className="text-xl font-bold text-neutral-800">{formatMoney(monthlyData.netProfit)}</p>
              </div>
            </div>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning-100 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-warning-600" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">赔付支出</p>
                <p className="text-xl font-bold text-danger-600">{formatMoney(monthlyData.totalCompensation)}</p>
              </div>
            </div>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success-100 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-success-600" />
              </div>
              <div>
                <p className="text-sm text-neutral-500">准时率</p>
                <p className="text-xl font-bold text-success-600">{monthlyData.onTimeRate.toFixed(1)}%</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-5 bg-neutral-200 rounded w-32 mb-4" />
              <div className="h-64 bg-neutral-100 rounded-lg" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-neutral-800 mb-4">月度营收趋势</h3>
            {monthlyTrendData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-neutral-500">暂无数据</div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyTrendData}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#165DFF" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#165DFF" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
                    <YAxis stroke="#9ca3af" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      formatter={(value: number) => formatMoney(value)}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#165DFF"
                      strokeWidth={2}
                      fill="url(#colorRevenue)"
                      name="营收"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="card p-6">
            <h3 className="text-lg font-semibold text-neutral-800 mb-4">成本利润分析</h3>
            {monthlyTrendData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-neutral-500">暂无数据</div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
                    <YAxis stroke="#9ca3af" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      formatter={(value: number) => formatMoney(value)}
                    />
                    <Legend />
                    <Bar dataKey="revenue" name="营收" fill="#165DFF" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="compensation" name="赔付" fill="#F53F3F" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="profit" name="利润" fill="#00B42A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="card p-6">
            <h3 className="text-lg font-semibold text-neutral-800 mb-4">各路线营收占比</h3>
            {pieData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-neutral-500">暂无数据</div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => formatMoney(value)}
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="card p-6">
            <h3 className="text-lg font-semibold text-neutral-800 mb-4">温控质量分析</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={qualityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    dataKey="value"
                  >
                    {qualityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => `${value.toFixed(1)}%`}
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 mt-2">
              {qualityData.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-sm text-neutral-600">
                    {item.name}: {item.value.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="p-4 border-b border-neutral-100">
          <h3 className="text-lg font-semibold text-neutral-800">各线路月度统计</h3>
        </div>
        <div className="overflow-x-auto">
          {reports.length === 0 ? (
            <div className="p-8 text-center text-neutral-500">暂无数据</div>
          ) : (
            <table className="w-full">
              <thead className="bg-neutral-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">月份</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">线路</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">订单数</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">营收</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">赔付</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">准时率</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">超温率</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {reports.slice(0, 15).map((report) => (
                  <tr key={report.id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3 text-neutral-600">
                      {report.year}年{report.month}月
                    </td>
                    <td className="px-4 py-3 font-medium text-neutral-800">{report.route}</td>
                    <td className="px-4 py-3 text-neutral-600">{report.totalOrders}</td>
                    <td className="px-4 py-3 text-primary-600 font-medium">{formatMoney(report.totalRevenue)}</td>
                    <td className="px-4 py-3 text-danger-600 font-medium">{formatMoney(report.totalCompensation)}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        'px-2 py-1 text-xs font-medium rounded-full',
                        report.onTimeRate >= 95
                          ? 'bg-success-100 text-success-800'
                          : report.onTimeRate >= 85
                          ? 'bg-warning-100 text-warning-800'
                          : 'bg-danger-100 text-danger-800'
                      )}>
                        {report.onTimeRate.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        'px-2 py-1 text-xs font-medium rounded-full',
                        report.overTempRate <= 5
                          ? 'bg-success-100 text-success-800'
                          : report.overTempRate <= 15
                          ? 'bg-warning-100 text-warning-800'
                          : 'bg-danger-100 text-danger-800'
                      )}>
                        {report.overTempRate.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
