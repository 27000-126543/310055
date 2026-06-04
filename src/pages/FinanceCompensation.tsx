import { useState, useEffect } from 'react';
import { Search, Filter, CheckCircle, XCircle, AlertTriangle, DollarSign, Eye, FileText } from 'lucide-react';
import Layout from '@/components/Layout';
import { api } from '@/utils/api';
import { formatDateTime, formatMoney } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Complaint } from '../../shared/types';

export default function FinanceCompensation() {
  const [loading, setLoading] = useState(true);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'pending' | 'processing' | 'resolved' | 'rejected'>('all');

  useEffect(() => {
    const fetchComplaints = async () => {
      setLoading(true);
      try {
        const res = await api.get<Complaint[]>('/api/complaints');
        setComplaints(await res.json());
      } catch (error) {
        console.error('Failed to fetch complaints:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, []);

  const filteredComplaints = complaints.filter((c) => {
    const matchesSearch = c.orderNo?.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase()) || '';
    const matchesStatus = status === 'all' || c.status === status;
    return matchesSearch && matchesStatus;
  });

  const pendingCount = complaints.filter((c) => c.status === 'pending').length;
  const totalCompensation = complaints.filter((c) => c.status === 'resolved').reduce((sum, c) => sum + c.compensationAmount, 0);

  const handleApprove = async (id: number) => {
    try {
      await api.patch(`/api/complaints/${id}/resolve`, {
        responsibility: 'transport',
        compensationAmount: 500,
        judgmentReason: '运输过程中温度异常，符合赔付条件',
      });
      setComplaints((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: 'resolved' as const } : c))
      );
    } catch (error) {
      console.error('Failed to approve:', error);
    }
  };

  const handleReject = async (id: number) => {
    try {
      await api.patch(`/api/complaints/${id}/resolve`, {
        responsibility: 'none',
        compensationAmount: 0,
        judgmentReason: '温度在正常范围内波动，不符合赔付条件',
      });
      setComplaints((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: 'rejected' as const } : c))
      );
    } catch (error) {
      console.error('Failed to reject:', error);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">赔付管理</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">待处理</p>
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
                <p className="text-sm text-gray-500">累计赔付</p>
                <p className="text-2xl font-bold text-gray-800">{formatMoney(totalCompensation)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">投诉总数</p>
                <p className="text-2xl font-bold text-gray-800">{complaints.length}</p>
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
                  placeholder="搜索订单号、投诉内容..."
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
                <option value="pending">待处理</option>
                <option value="processing">处理中</option>
                <option value="resolved">已赔付</option>
                <option value="rejected">已拒绝</option>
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">投诉描述</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">赔付金额</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">责任方</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">提交时间</th>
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
                ) : filteredComplaints.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">暂无赔付数据</td>
                  </tr>
                ) : (
                  filteredComplaints.map((complaint) => (
                    <tr key={complaint.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-medium text-gray-800">{complaint.orderNo}</span>
                      </td>
                      <td className="px-6 py-4 max-w-xs">
                        <p className="text-gray-600 truncate">{complaint.description}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={cn(
                          'font-medium',
                          complaint.status === 'resolved' ? 'text-green-600' : 'text-gray-800'
                        )}>
                          {formatMoney(complaint.compensationAmount)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={cn(
                          'px-2 py-1 text-xs font-medium rounded-full',
                          complaint.status === 'pending' ? 'bg-orange-100 text-orange-800' :
                          complaint.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                          complaint.status === 'resolved' ? 'bg-green-100 text-green-800' :
                          'bg-gray-100 text-gray-800'
                        )}>
                          {complaint.status === 'pending' ? '待处理' :
                           complaint.status === 'processing' ? '处理中' :
                           complaint.status === 'resolved' ? '已赔付' : '已拒绝'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                        {complaint.responsibility === 'transport' ? '运输方' :
                         complaint.responsibility === 'warehouse' ? '仓库' :
                         complaint.responsibility === 'customer' ? '客户' : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDateTime(complaint.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button className="p-1 text-gray-400 hover:text-cyan-600 transition-colors" title="查看详情">
                            <Eye className="w-4 h-4" />
                          </button>
                          {complaint.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleApprove(complaint.id)}
                                className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                                title="同意赔付"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleReject(complaint.id)}
                                className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                                title="拒绝赔付"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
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
