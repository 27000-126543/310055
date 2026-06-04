import { useState, useEffect } from 'react';
import { Download, TrendingUp, Package, ArrowUpRight, ArrowDownRight, DollarSign, Calendar } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, AreaChart, Area, Legend
} from 'recharts';
import Layout from '@/components/Layout';
import { api } from '@/utils/api';
import { formatMoney, formatDate } from '@/utils/format';
import type { InventoryReport } from '../../shared/types';

const inventoryTrendData = [
  { name: '周一', 入库: 120, 出库: 95, 库存: 850 },
  { name: '周二', 入库: 150, 出库: 130, 库存: 870 },
  { name: '周三', 入库: 100, 出库: 110, 库存: 860 },
  { name: '周四', 入库: 180, 出库: 140, 库存: 900 },
  { name: '周五', 入库: 200, 出库: 170, 库存: 930 },
  { name: '周六', 入库: 80, 出库: 60, 库存: 950 },
  { name: '周日', 入库: 60, 出库: 50, 库存: 960 },
];

const valueAnalysisData = [
  { name: '冷冻区', value: 450000, quantity: 25000 },
  { name: '冷藏区', value: 320000, quantity: 18000 },
  { name: '常温区', value: 180000, quantity: 12000 },
];

export default function WarehouseReport() {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<InventoryReport | null>(null);

  useEffect(() => {
    const fetchReport = async () => {
      setLoading(true);
      try {
        const res = await api.get<InventoryReport>('/api/inventory/report');
        setReport(await res.json());
      } catch (error) {
        console.error('Failed to fetch report:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, []);

  const handleExport = () => {
    alert('报表导出功能');
  };

  const mockReport: InventoryReport = {
    date: new Date().toISOString(),
    turnoverRate: 85.6,
    inboundQuantity: 890,
    outboundQuantity: 755,
    totalValue: 950000,
    lowStockItems: 3,
  };

  const displayReport = report || mockReport;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">库存日报</h1>
            <p className="text-gray-500">{formatDate(displayReport.date)}</p>
          </div>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors"
          >
            <Download className="w-4 h-4" />
            导出报表
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <span className="flex items-center gap-1 text-green-600 text-sm">
                <ArrowUpRight className="w-4 h-4" />
                +5.2%
              </span>
            </div>
            <p className="text-sm text-gray-500 mb-1">库存周转率</p>
            <p className="text-2xl font-bold text-gray-800">{displayReport.turnoverRate}%</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
              <span className="flex items-center gap-1 text-blue-600 text-sm">
                <ArrowUpRight className="w-4 h-4" />
                +12.3%
              </span>
            </div>
            <p className="text-sm text-gray-500 mb-1">入库量</p>
            <p className="text-2xl font-bold text-gray-800">{displayReport.inboundQuantity}</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-orange-600" />
              </div>
              <span className="flex items-center gap-1 text-orange-600 text-sm">
                <ArrowDownRight className="w-4 h-4" />
                -3.1%
              </span>
            </div>
            <p className="text-sm text-gray-500 mb-1">出库量</p>
            <p className="text-2xl font-bold text-gray-800">{displayReport.outboundQuantity}</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-purple-600" />
              </div>
              <span className="flex items-center gap-1 text-purple-600 text-sm">
                <ArrowUpRight className="w-4 h-4" />
                +8.7%
              </span>
            </div>
            <p className="text-sm text-gray-500 mb-1">库存总价值</p>
            <p className="text-2xl font-bold text-gray-800">{formatMoney(displayReport.totalValue)}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">出入库量统计</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={inventoryTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="入库" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="出库" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">库存趋势</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={inventoryTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="库存"
                    stroke="#06b6d4"
                    fill="url(#colorInventory)"
                    strokeWidth={2}
                  />
                  <defs>
                    <linearGradient id="colorInventory" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">库存价值分析</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {valueAnalysisData.map((item) => (
              <div key={item.name} className="bg-gray-50 rounded-xl p-4">
                <p className="text-sm text-gray-500 mb-2">{item.name}</p>
                <p className="text-xl font-bold text-gray-800 mb-1">{formatMoney(item.value)}</p>
                <p className="text-sm text-gray-500">{item.quantity.toLocaleString()} 件</p>
                <div className="mt-3 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-cyan-500 rounded-full"
                    style={{ width: `${(item.value / 950000) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
