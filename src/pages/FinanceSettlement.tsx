import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Filter, CheckCircle, FileText, DollarSign, Calendar, Download, Eye
} from 'lucide-react';
import Layout from '@/components/Layout';
import { api } from '@/utils/api';
import { formatDateTime, formatMoney, formatOrderStatus } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Settlement } from '../../shared/types';

export default function FinanceSettlement() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'pending' | 'paid' | 'cancelled'>('all');

  useEffect(() => {
    const fetchSettlements = async () => {
      setLoading(true);
      try {
        const res = await api.get<Settlement[]>('/api/finance/settlements');
        setSettlements(await res.json());
      } catch (error) {
        console.error('Failed to fetch settlements:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSettlements();
  }, []);

  const filteredSettlements = settlements.filter((s) => {
    const matchesSearch = s.orderNo?.toLowerCase().includes(search.toLowerCase()) || '';
    const matchesStatus = status === 'all' || s.status === status;
    return matchesSearch && matchesStatus;
  });

  const pendingCount = settlements.filter((s) => s.status === 'pending').length;
  const totalAmount = settlements.filter((s) => s.status === 'paid').reduce((sum, s) => sum + s.amount, 0);

  const handleSettle = async (id: number) => {
    try {
      await api.patch(`/api/finance/settlements/${id}/settle`);
      setSettlements((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: 'paid' as const, settledAt: new Date().toISOString() } : s))
      );
    } catch (error) {
      console.error('Failed to settle:', error);
    }
  };

  const handleCreateInvoice = async (id: number) => {
    alert('生成发票功能');
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">运费结算</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center">
                <Calendar className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">待结算</p>
                <p className="text-2xl font-bold text-gray-800">{pendingCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">已结算金额</p>
                <p className="text-2xl font-bold text-gray-800">{formatMoney(totalAmount)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">结算单总数</p>
                <p className="text-2xl font-bold text-gray-800">{settlements.length}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索订单号..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as typeof status)}
                className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
              >
                <option value="all">全部状态</option>
                <option value="pending">待结算</option>
                <option value="paid">已结算</option>
                <option value="cancelled">已取消</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">订单号</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">金额</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">发票号</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">结算时间</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">创建时间</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 7 }).map((_, j) => (
                        <td key={j} className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded animate-pulse w-24" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : filteredSettlements.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">暂无结算数据</td>
                  </tr>
                ) : (
                  filteredSettlements.map((settlement) => (
                    <tr key={settlement.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-medium text-gray-800">{settlement.orderNo}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-medium text-gray-800">{formatMoney(settlement.amount)}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={cn(
                          'px-2 py-1 text-xs font-medium rounded-full',
                          settlement.status === 'pending' ? 'bg-orange-100 text-orange-800' :
                          settlement.status === 'paid' ? 'bg-green-100 text-green-800' :
                          'bg-gray-100 text-gray-800'
                        )}>
                          {settlement.status === 'pending' ? '待结算' : settlement.status === 'paid' ? '已结算' : '已取消'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                        {settlement.invoiceNo || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                        {settlement.settledAt ? formatDateTime(settlement.settledAt) : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDateTime(settlement.settledAt || '')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => navigate(`/orders/${settlement.orderId}`)}
                            className="p-1 text-gray-400 hover:text-cyan-600 transition-colors"
                            title="查看订单"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {settlement.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleSettle(settlement.id)}
                                className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                                title="确认结算"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleCreateInvoice(settlement.id)}
                                className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                                title="生成发票"
                              >
                                <FileText className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {settlement.status === 'paid' && (
                            <button
                              className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                              title="下载凭证"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
