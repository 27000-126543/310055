import { useState, useEffect } from 'react';
import { Search, DollarSign, CheckCircle, Clock, FileText, RefreshCw, Download } from 'lucide-react';
import { api } from '@/utils/api';
import { formatDateTime, formatMoney } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Settlement } from '../../shared/types';

type Tab = 'pending' | 'completed';

export default function FinanceSettlement() {
  const [activeTab, setActiveTab] = useState<Tab>('pending');
  const [loading, setLoading] = useState(true);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [settlingId, setSettlingId] = useState<number | null>(null);

  const fetchSettlements = async () => {
    setLoading(true);
    try {
      const res = await api.get<Settlement[]>('/api/finance/settlements');
      const data = await res.json() || [];
      setSettlements(data);
    } catch (error) {
      console.error('Failed to fetch settlements:', error);
      alert('加载结算数据失败，请稍后重试');
      setSettlements([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettlements();
  }, []);

  const pendingSettlements = settlements.filter((s) => s.status === 'pending');
  const completedSettlements = settlements.filter((s) => s.status === 'completed' || s.status === 'paid');

  const filteredPending = pendingSettlements.filter(
    (s) =>
      !searchQuery ||
      (s.orderNo || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.driverName || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredCompleted = completedSettlements.filter(
    (s) =>
      !searchQuery ||
      (s.orderNo || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.driverName || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSettle = async (settlement: Settlement) => {
    if (!confirm(`确认结算订单 ${settlement.orderNo}？`)) return;
    setSettlingId(settlement.id);
    try {
      await api.put(`/api/orders/${settlement.orderId}/status`, { status: 'completed' });
      setSettlements((prev) =>
        prev.map((s) =>
          s.id === settlement.id ? { ...s, status: 'completed' as const, settledAt: new Date().toISOString() } : s
        )
      );
      alert('结算成功');
    } catch (error) {
      console.error('Failed to settle:', error);
      alert('结算失败，请稍后重试');
    } finally {
      setSettlingId(null);
    }
  };

  const stats = {
    totalAmount: pendingSettlements.reduce((sum, s) => sum + s.amount, 0),
    count: pendingSettlements.length,
    completedCount: completedSettlements.length,
    completedAmount: completedSettlements.reduce((sum, s) => sum + s.amount, 0),
  };

  const tabs = [
    { id: 'pending' as Tab, label: '待结算', count: pendingSettlements.length, icon: Clock },
    { id: 'completed' as Tab, label: '已结算', count: completedSettlements.length, icon: CheckCircle },
  ];

  const getDisplaySettlements = () => {
    return activeTab === 'pending' ? filteredPending : filteredCompleted;
  };

  return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">运费结算</h1>
          <button
            onClick={fetchSettlements}
            className="px-4 py-2 text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors flex items-center gap-2"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
            刷新
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                <Clock className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">待结算单数</p>
                <p className="text-xl font-bold text-gray-800">{stats.count}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">待结算金额</p>
                <p className="text-xl font-bold text-orange-600">{formatMoney(stats.totalAmount)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">已结算单数</p>
                <p className="text-xl font-bold text-gray-800">{stats.completedCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">已结算金额</p>
                <p className="text-xl font-bold text-green-600">{formatMoney(stats.completedAmount)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm">
          <div className="p-4 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors',
                      activeTab === tab.id
                        ? 'bg-cyan-500 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    )}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                    <span
                      className={cn(
                        'px-2 py-0.5 text-xs rounded-full',
                        activeTab === tab.id ? 'bg-white/20' : 'bg-gray-200'
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索订单号/司机..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="p-8">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="animate-pulse mb-4">
                  <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-48" />
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              {getDisplaySettlements().length === 0 ? (
                <div className="p-8 text-center text-gray-500">暂无{activeTab === 'pending' ? '待结算' : '已结算'}数据</div>
              ) : (
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">订单号</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">司机</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">运输路线</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">货物</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">结算金额</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        {activeTab === 'pending' ? '创建时间' : '结算时间'}
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {getDisplaySettlements().map((settlement) => (
                      <tr key={settlement.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <span className="font-medium text-gray-800">{settlement.orderNo || '-'}</span>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{settlement.driverName || '-'}</td>
                        <td className="px-4 py-3 text-gray-600">
                          {settlement.origin || '-'} → {settlement.destination || '-'}
                        </td>
                        <td className="px-4 py-3 text-gray-600">{settlement.productName || '-'}</td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-cyan-600">{formatMoney(settlement.amount)}</span>
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-sm">
                          {formatDateTime(activeTab === 'pending' ? (settlement.createdAt || '') : (settlement.settledAt || ''))}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              'px-2 py-1 text-xs font-medium rounded-full',
                              settlement.status === 'pending'
                                ? 'bg-orange-100 text-orange-800'
                                : 'bg-green-100 text-green-800'
                            )}
                          >
                            {settlement.status === 'pending' ? '待结算' : '已结算'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {activeTab === 'pending' ? (
                            <button
                              onClick={() => handleSettle(settlement)}
                              disabled={settlingId === settlement.id}
                              className={cn(
                                'px-3 py-1.5 text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-1',
                                settlingId === settlement.id
                                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                  : 'bg-cyan-500 text-white hover:bg-cyan-600'
                              )}
                            >
                              <DollarSign className="w-3 h-3" />
                              {settlingId === settlement.id ? '结算中...' : '结算'}
                            </button>
                          ) : (
                            <button
                              onClick={() => alert('导出功能开发中...')}
                              className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors inline-flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" />
                              凭证
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
  );
}
