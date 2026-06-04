import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Plus, Search, Filter, Eye, CheckCircle, Clock, XCircle, AlertCircle } from 'lucide-react';
import Layout from '@/components/Layout';
import { useAuthStore } from '@/store/auth';
import { api } from '@/utils/api';
import { formatDateTime, formatMoney } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Complaint, ComplaintStatus } from '../../shared/types';

const COMPLAINT_STATUS_LABELS: Record<ComplaintStatus, string> = {
  pending: '待处理',
  processing: '处理中',
  resolved: '已解决',
  rejected: '已驳回',
};

const STATUS_ICONS: Record<ComplaintStatus, typeof Clock> = {
  pending: Clock,
  processing: AlertCircle,
  resolved: CheckCircle,
  rejected: XCircle,
};

const STATUS_COLORS: Record<ComplaintStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  processing: 'bg-blue-100 text-blue-800',
  resolved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

export default function ComplaintsList() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');

  useEffect(() => {
    const fetchComplaints = async () => {
      setLoading(true);
      try {
        const res = await api.get<Complaint[]>('/api/complaints');
        setComplaints(await res.json());
      } catch (error) {
        console.error('Failed to fetch complaints:', error);
        setComplaints([
          {
            id: 1,
            orderId: 1001,
            orderNo: 'ORD20240101001',
            customerId: 1,
            customerName: '张三',
            description: '运输途中温度超标，部分货物变质',
            status: 'pending',
            responsibility: null,
            compensationAmount: 0,
            createdAt: '2024-01-15T10:30:00Z',
          },
          {
            id: 2,
            orderId: 1002,
            orderNo: 'ORD20240101002',
            customerId: 2,
            customerName: '李四',
            description: '货物送达时间延迟24小时',
            temperatureScreenshot: '/screenshots/1002.png',
            status: 'processing',
            responsibility: 'transport',
            compensationAmount: 500,
            createdAt: '2024-01-14T14:20:00Z',
          },
          {
            id: 3,
            orderId: 1003,
            orderNo: 'ORD20240101003',
            customerId: 1,
            customerName: '张三',
            description: '包装破损，部分货物损坏',
            status: 'resolved',
            responsibility: 'warehouse',
            compensationAmount: 1200,
            judgmentReason: '仓库出库时包装不当',
            createdAt: '2024-01-13T09:15:00Z',
          },
          {
            id: 4,
            orderId: 1004,
            orderNo: 'ORD20240101004',
            customerId: 3,
            customerName: '王五',
            description: '温度正常，货物无异常',
            status: 'rejected',
            responsibility: 'none',
            compensationAmount: 0,
            judgmentReason: '经核查温度记录正常，无异常情况',
            createdAt: '2024-01-12T16:45:00Z',
          },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, []);

  const filteredComplaints = complaints.filter((c) => {
    const matchesSearch = !searchQuery || 
      c.orderNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: complaints.length,
    pending: complaints.filter(c => c.status === 'pending').length,
    processing: complaints.filter(c => c.status === 'processing').length,
    resolved: complaints.filter(c => c.status === 'resolved').length,
  };

  if (loading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-lg" />
            ))}
          </div>
          <div className="h-12 bg-gray-200 rounded-lg" />
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-200 rounded-lg" />
          ))}
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">投诉管理</h1>
          {user?.role === 'customer' && (
            <button
              onClick={() => navigate('/complaints/new')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              提交投诉
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">全部投诉</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-50 rounded-lg">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">待处理</p>
                <p className="text-2xl font-bold text-gray-900">{stats.pending}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg">
                <AlertCircle className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">处理中</p>
                <p className="text-2xl font-bold text-gray-900">{stats.processing}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-50 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">已解决</p>
                <p className="text-2xl font-bold text-gray-900">{stats.resolved}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-4 border-b border-gray-100">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索订单号或投诉描述..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as ComplaintStatus | 'all')}
                  className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">全部状态</option>
                  {Object.entries(COMPLAINT_STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">订单号</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">投诉人</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">投诉描述</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">赔付金额</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">提交时间</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredComplaints.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-gray-500">
                      暂无投诉记录
                    </td>
                  </tr>
                ) : (
                  filteredComplaints.map((complaint) => {
                    const StatusIcon = STATUS_ICONS[complaint.status];
                    return (
                      <tr key={complaint.id} className="hover:bg-gray-50">
                        <td className="px-4 py-4">
                          <span className="font-medium text-blue-600">{complaint.orderNo}</span>
                        </td>
                        <td className="px-4 py-4 text-gray-900">{complaint.customerName}</td>
                        <td className="px-4 py-4 max-w-xs">
                          <p className="text-gray-600 truncate">{complaint.description}</p>
                        </td>
                        <td className="px-4 py-4">
                          <span className={cn(
                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
                            STATUS_COLORS[complaint.status]
                          )}>
                            <StatusIcon className="w-3 h-3" />
                            {COMPLAINT_STATUS_LABELS[complaint.status]}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className={complaint.compensationAmount > 0 ? 'text-green-600 font-medium' : 'text-gray-500'}>
                            {complaint.compensationAmount > 0 ? formatMoney(complaint.compensationAmount) : '-'}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-gray-500 text-sm">{formatDateTime(complaint.createdAt)}</td>
                        <td className="px-4 py-4">
                          <button
                            onClick={() => navigate(`/complaints/${complaint.id}`)}
                            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm"
                          >
                            <Eye className="w-4 h-4" />
                            查看
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
