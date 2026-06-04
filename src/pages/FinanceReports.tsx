import { useState, useEffect } from 'react';
import { Download, TrendingUp, TrendingDown, DollarSign, BarChart3 } from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area
} from 'recharts';
import Layout from '@/components/Layout';
import { api } from '@/utils/api';
import { formatMoney } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { MonthlyReport } from '../../shared/types';

const monthlyData = [
  { name: '1月', 收入: 125000, 支出: 45000, 订单数: 45 },
  { name: '2月', 收入: 118000, 支出: 42000, 订单数: 42 },
  { name: '3月', 收入: 142000, 支出: 48000, 订单数: 52 },
  { name: '4月', 收入: 158000, 支出: 52000, 订单数: 58 },
  { name: '5月', 收入: 172000, 支出: 55000, 订单数: 63 },
  { name: '6月', 收入: 185000, 支出: 58000, 订单数: 68 },
];

const qualityData = [
  { name: '1月', 准时率: 94.2, 超温率: 2.1 },
  { name: '2月', 准时率: 93.5, 超温率: 2.8 },
  { name: '3月', 准时率: 95.1, 超温率: 1.9 },
  { name: '4月', 准时率: 96.0, 超温率: 1.5 },
  { name: '5月', 准时率: 95.5, 超温率: 2.3 },
  { name: '6月', 准时率: 96.8, 超温率: 1.2 },
];

const routeData = [
  { name: '上海-北京', 订单数: 125, 收入: 285000, 准时率: 96.2 },
  { name: '上海-广州', 订单数: 98, 收入: 215600, 准时率: 94.8 },
  { name: '上海-深圳', 订单数: 86, 收入: 189200, 准时率: 95.5 },
  { name: '上海-成都', 订单数: 72, 收入: 172800, 准时率: 93.5 },
  { name: '上海-武汉', 订单数: 65, 收入: 123500, 准时率: 97.0 },
];

export default function FinanceReports() {
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<MonthlyReport[]>([]);

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);
      try {
        const res = await api.get<MonthlyReport[]>('/api/finance/reports');
        setReports(await res.json());
      } catch (error) {
        console.error('Failed to fetch reports:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const handleExport = () => {
    alert('导出报表功能');
  };

  const totalRevenue = monthlyData.reduce((sum, d) => sum + d.收入, 0);
  const totalExpense = monthlyData.reduce((sum, d) => sum + d.支出, 0);

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">财务报表</h1>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors"
          >
            <Download className="w-4 h-4" />
            导出报表
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <span className="flex items-center gap-1 text-green-600 text-sm">
                <TrendingUp className="w-4 h-4" />
                +12.5%
              </span>
            </div>
            <p className="text-sm text-gray-500 mb-1">累计收入</p>
            <p className="text-2xl font-bold text-gray-800">{formatMoney(totalRevenue)}</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
                <TrendingDown className="w-5 h-5 text-red-600" />
              </div>
              <span className="flex items-center gap-1 text-red-600 text-sm">
                <TrendingDown className="w-4 h-4" />
                -3.2%
              </span>
            </div>
            <p className="text-sm text-gray-500 mb-1">累计支出</p>
            <p className="text-2xl font-bold text-gray-800">{formatMoney(totalExpense)}</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-cyan-50 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-cyan-600" />
              </div>
              <span className="flex items-center gap-1 text-cyan-600 text-sm">
                <TrendingUp className="w-4 h-4" />
                +18.7%
              </span>
            </div>
            <p className="text-sm text-gray-500 mb-1">净利润</p>
            <p className="text-2xl font-bold text-gray-800">{formatMoney(totalRevenue - totalExpense)}</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-purple-600" />
              </div>
              <span className="flex items-center gap-1 text-purple-600 text-sm">
                <TrendingUp className="w-4 h-4" />
                +8.3%
              </span>
            </div>
            <p className="text-sm text-gray-500 mb-1">总订单数</p>
            <p className="text-2xl font-bold text-gray-800">{monthlyData.reduce((sum, d) => sum + d.订单数, 0)}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">月度收入支出对比</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <Tooltip
                    formatter={(value: number) => formatMoney(value)}
                    contentStyle={{
                      backgroundColor: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="收入" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="支出" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">准时率与超温率趋势</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={qualityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <Tooltip
                    formatter={(value: number) => `${value}%`}
                    contentStyle={{
                      backgroundColor: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="准时率" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="超温率" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">各线路对比分析</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">线路</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">订单数</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">总收入</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">准时率</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">收入占比</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {routeData.map((route) => (
                  <tr key={route.name} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-800">{route.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600">{route.订单数}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-800 font-medium">{formatMoney(route.收入)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={cn(
                        'px-2 py-1 text-xs font-medium rounded-full',
                        route.准时率 >= 95 ? 'bg-green-100 text-green-800' :
                        route.准时率 >= 90 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      )}>
                        {route.准时率}%
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-cyan-500 rounded-full"
                            style={{ width: `${(route.收入 / 986100) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-500">
                          {((route.收入 / 986100) * 100).toFixed(1)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
