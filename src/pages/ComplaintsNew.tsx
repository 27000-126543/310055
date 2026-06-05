import { useState, useEffect } from 'react';
import { Send, ArrowLeft, AlertTriangle, Package, Thermometer, Clock, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/utils/api';
import { cn } from '@/lib/utils';
import type { Order } from '../../shared/types';

const complaintTypes = [
  { id: 'temperature', label: '温控异常', icon: Thermometer },
  { id: 'delay', label: '运输延迟', icon: Clock },
  { id: 'damage', label: '货物损坏', icon: Package },
  { id: 'service', label: '服务态度', icon: User },
  { id: 'other', label: '其他问题', icon: AlertTriangle },
];

export default function ComplaintsNew() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [formData, setFormData] = useState({
    type: 'temperature',
    title: '',
    description: '',
  });

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get<Order[]>('/api/orders?status=signed');
      const data = await res.json() || [];
      setOrders(data);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
      alert('加载订单数据失败，请稍后重试');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) {
      alert('请选择订单');
      return;
    }
    if (!formData.title.trim()) {
      alert('请输入投诉标题');
      return;
    }
    if (!formData.description.trim()) {
      alert('请输入投诉详情');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/api/complaints', {
        orderId: selectedOrder.id,
        orderNo: selectedOrder.orderNo,
        type: formData.type,
        title: formData.title,
        description: formData.description,
      });
      alert('投诉提交成功，我们会尽快处理');
      navigate('/complaints');
    } catch (error) {
      console.error('Failed to submit complaint:', error);
      alert('提交失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/complaints')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <h1 className="text-2xl font-bold text-gray-800">提交投诉</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">选择订单</h3>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="animate-pulse h-16 bg-gray-100 rounded-lg" />
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div className="p-8 text-center text-gray-500">暂无已签收订单，无法提交投诉</div>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {orders.map((order) => (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    className={cn(
                      'w-full p-4 rounded-lg border-2 text-left transition-all',
                      selectedOrder?.id === order.id
                        ? 'border-cyan-500 bg-cyan-50'
                        : 'border-gray-200 hover:border-cyan-300'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-800">{order.orderNo}</p>
                        <p className="text-sm text-gray-500">
                          {order.productName} · {order.origin} → {order.destination}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500">签收时间</p>
                        <p className="font-medium text-gray-800">
                          {order.signedAt ? new Date(order.signedAt).toLocaleDateString('zh-CN') : '-'}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">投诉类型</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {complaintTypes.map((type) => {
                const TypeIcon = type.icon;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, type: type.id }))}
                    className={cn(
                      'p-4 rounded-lg border-2 text-center transition-all',
                      formData.type === type.id
                        ? 'border-cyan-500 bg-cyan-50'
                        : 'border-gray-200 hover:border-cyan-300'
                    )}
                  >
                    <TypeIcon
                      className={cn(
                        'w-8 h-8 mx-auto mb-2',
                        formData.type === type.id ? 'text-cyan-600' : 'text-gray-400'
                      )}
                    />
                    <p
                      className={cn(
                        'text-sm font-medium',
                        formData.type === type.id ? 'text-cyan-700' : 'text-gray-600'
                      )}
                    >
                      {type.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">投诉详情</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">投诉标题</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="请简要描述投诉问题"
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                  maxLength={50}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">详细描述</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="请详细描述问题情况，包括时间、地点、具体问题等..."
                  rows={5}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 resize-none"
                  maxLength={500}
                />
                <p className="text-xs text-gray-400 mt-1 text-right">
                  {formData.description.length}/500
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => navigate('/complaints')}
              className="flex-1 py-3 border border-gray-200 rounded-lg text-gray-600 font-medium hover:bg-gray-50 transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedOrder || !formData.title || !formData.description}
              className={cn(
                'flex-1 py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2',
                submitting || !selectedOrder || !formData.title || !formData.description
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-cyan-500 text-white hover:bg-cyan-600'
              )}
            >
              <Send className={cn('w-4 h-4', submitting && 'animate-spin')} />
              {submitting ? '提交中...' : '提交投诉'}
            </button>
          </div>
        </form>
      </div>
  );
}
