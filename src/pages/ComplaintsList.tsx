import { useState, useEffect, useMemo } from 'react';
import { Search, Filter, MessageSquare, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { api } from '@/utils/api';
import { formatDateTime } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Complaint } from '../../shared/types';

type StatusFilter = 'all' | 'pending' | 'processing' | 'resolved';

export default function ComplaintsList() {
  const [loading, setLoading] = useState(true);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const res = await api.get<Complaint[]>('/api/complaints');
      const data = await res.json() || [];
      setComplaints(data);
    } catch (error) {
      console.error('Failed to fetch complaints:', error);
      alert('加载投诉数据失败，请稍后重试');
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const filteredComplaints = useMemo(() => {
    return complaints.filter((c) => {
      const matchesSearch =
        !searchQuery ||
        (c.orderNo || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [complaints, searchQuery, statusFilter]);

  const stats = {
    total: complaints.length,
    pending: complaints.filter((c) => c.status === 'pending').length,
    processing: complaints.filter((c) => c.status === 'processing').length,
    resolved: complaints.filter((c) => c.status === 'resolved').length,
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'pending':
        return { label: '待处理', className: 'bg-orange-100 text-orange-800', icon: Clock };
      case 'processing':
        return { label: '处理中', className: 'bg-blue-100 text-blue-800', icon: AlertCircle };
      case 'resolved':
        return { label: '已解决', className: 'bg-green-100 text-green-800', icon: CheckCircle };
      default:
        return { label: '未知', className: 'bg-gray-100 text-gray-800', icon: MessageSquare };
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'temperature':
        return '温控异常';
      case 'delay':
        return '运输延迟';
      case 'damage':
        return '货物损坏';
      case 'service':
        return '服务态度';
      case 'other':
        return '其他';
      default:
        return type;
    }
  };

  const statusFilters: { id: StatusFilter; label: string; count: number }[] = [
    { id: 'all', label: '全部', count: stats.total },
    { id: 'pending', label: '待处理', count: stats.pending },
    { id: 'processing', label: '处理中', count: stats.processing },
    { id: 'resolved', label: '已解决', count: stats.resolved },
  ];

  return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">投诉列表</h1>
          <button
            onClick={fetchComplaints}
            className="px-4 py-2 text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
          >
            刷新
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">总投诉</p>
                <p className="text-xl font-bold text-gray-800">{stats.total}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                <Clock className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">待处理</p>
                <p className="text-xl font-bold text-gray-800">{stats.pending}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">处理中</p>
                <p className="text-xl font-bold text-gray-800">{stats.processing}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">已解决</p>
                <p className="text-xl font-bold text-gray-800">{stats.resolved}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm">
          <div className="p-4 border-b border-gray-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex overflow-x-auto gap-2">
                {statusFilters.map((filter) => (
                  <button
                    key={filter.id}
                    onClick={() => setStatusFilter(filter.id)}
                    className={cn(
                      'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap',
                      statusFilter === filter.id
                        ? 'bg-cyan-500 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    )}
                  >
                    {filter.label}
                    <span
                      className={cn(
                        'px-2 py-0.5 text-xs rounded-full',
                        statusFilter === filter.id ? 'bg-white/20' : 'bg-gray-200'
                      )}
                    >
                      {filter.count}
                    </span>
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索订单号/标题..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 w-full sm:w-64"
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
            <div className="divide-y divide-gray-100">
              {filteredComplaints.length === 0 ? (
                <div className="p-8 text-center text-gray-500">暂无投诉数据</div>
              ) : (
                filteredComplaints.map((complaint) => {
                  const statusInfo = getStatusInfo(complaint.status);
                  const StatusIcon = statusInfo.icon;
                  const complaintType = complaint.type || 'other';
                  return (
                    <div key={complaint.id} className="p-4 hover:bg-gray-50">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              'w-10 h-10 rounded-lg flex items-center justify-center',
                              complaintType === 'temperature'
                                ? 'bg-red-100'
                                : complaintType === 'delay'
                                ? 'bg-orange-100'
                                : complaintType === 'damage'
                                ? 'bg-yellow-100'
                                : 'bg-gray-100'
                            )}
                          >
                            <MessageSquare
                              className={cn(
                                'w-5 h-5',
                                complaintType === 'temperature'
                                  ? 'text-red-600'
                                  : complaintType === 'delay'
                                  ? 'text-orange-600'
                                  : complaintType === 'damage'
                                  ? 'text-yellow-600'
                                  : 'text-gray-600'
                              )}
                            />
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-800">{complaint.title || '投诉'}</h4>
                            <p className="text-sm text-gray-500">
                              订单号: {complaint.orderNo || '-'} · {getTypeLabel(complaintType)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={cn(
                            'flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full',
                            statusInfo.className
                          )}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {statusInfo.label}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">{complaint.description}</p>
                      {complaint.response && (
                        <div className="bg-cyan-50 rounded-lg p-3">
                          <p className="text-xs text-cyan-600 font-medium mb-1">处理回复:</p>
                          <p className="text-sm text-cyan-800">{complaint.response}</p>
                        </div>
                      )}
                      <div className="flex items-center justify-between mt-3 text-xs text-gray-400">
                        <span>提交时间: {formatDateTime(complaint.createdAt)}</span>
                        {complaint.respondedAt && (
                          <span>回复时间: {formatDateTime(complaint.respondedAt)}</span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
  );
}
