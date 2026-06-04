import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Scan, Package, MapPin, Thermometer, CheckCircle, AlertCircle, Clock, Phone, User
} from 'lucide-react';
import Layout from '@/components/Layout';
import { useAuthStore } from '@/store/auth';
import { api } from '@/utils/api';
import { formatDateTime, formatOrderStatus, getStatusColor, formatTempType } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Order } from '../../shared/types';

export default function DriverTasks() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [scanningOrder, setScanningOrder] = useState<number | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportType, setReportType] = useState('');
  const [reportDescription, setReportDescription] = useState('');

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const res = await api.get<Order[]>(`/api/orders?driverId=${user.id}`);
        setOrders(await res.json());
      } catch (error) {
        console.error('Failed to fetch orders:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [user]);

  const activeOrders = orders.filter((o) => ['assigned', 'in_transit', 'arrived'].includes(o.status));
  const completedOrders = orders.filter((o) => ['signed', 'completed'].includes(o.status));

  const handleAcceptOrder = async (orderId: number) => {
    setScanningOrder(orderId);
    setTimeout(async () => {
      try {
        await api.patch(`/api/orders/${orderId}/status`, { status: 'in_transit' });
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: 'in_transit' as const } : o))
        );
      } catch (error) {
        console.error('Failed to accept order:', error);
      } finally {
        setScanningOrder(null);
      }
    }, 1500);
  };

  const handleArrived = async (orderId: number) => {
    try {
      await api.patch(`/api/orders/${orderId}/status`, { status: 'arrived' });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'arrived' as const } : o))
      );
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handleSigned = async (orderId: number) => {
    try {
      await api.patch(`/api/orders/${orderId}/status`, { status: 'signed' });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'signed' as const } : o))
      );
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handleSubmitReport = async () => {
    alert('异常已上报');
    setShowReportModal(false);
    setReportType('');
    setReportDescription('');
  };

  const getNextAction = (order: Order) => {
    switch (order.status) {
      case 'assigned':
        return { label: '扫码接单', action: () => handleAcceptOrder(order.id) };
      case 'in_transit':
        return { label: '确认到达', action: () => handleArrived(order.id) };
      case 'arrived':
        return { label: '确认签收', action: () => handleSigned(order.id) };
      default:
        return null;
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">司机工作台</h1>
          <button
            onClick={() => setShowReportModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            <AlertCircle className="w-4 h-4" />
            异常上报
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">待执行</p>
                <p className="text-2xl font-bold text-gray-800">{activeOrders.filter((o) => o.status === 'assigned').length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">运输中</p>
                <p className="text-2xl font-bold text-gray-800">{activeOrders.filter((o) => o.status === 'in_transit').length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">今日完成</p>
                <p className="text-2xl font-bold text-gray-800">{completedOrders.length}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm">
          <div className="p-4 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800">运输任务</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="p-4 animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-24" />
                </div>
              ))
            ) : activeOrders.length === 0 ? (
              <div className="p-8 text-center text-gray-500">暂无运输任务</div>
            ) : (
              activeOrders.map((order) => {
                const nextAction = getNextAction(order);
                return (
                  <div key={order.id} className="p-4 hover:bg-gray-50">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-medium text-gray-800">{order.orderNo}</p>
                        <p className="text-sm text-gray-500">{order.productName}</p>
                      </div>
                      <span className={cn('px-2 py-1 text-xs font-medium rounded-full', getStatusColor(order.status))}>
                        {formatOrderStatus(order.status)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                      <div className="flex items-center gap-1 text-gray-500">
                        <MapPin className="w-4 h-4" />
                        <span>{order.origin} → {order.destination}</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-500">
                        <Thermometer className="w-4 h-4" />
                        <span>{formatTempType(order.temperatureRequirement.type)}</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-500">
                        <Package className="w-4 h-4" />
                        <span>{order.weight}kg / {order.quantity}件</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-500">
                        <Clock className="w-4 h-4" />
                        <span>预计到达: {formatDateTime(order.estimatedArrival)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {nextAction && (
                        <button
                          onClick={nextAction.action}
                          disabled={scanningOrder === order.id}
                          className={cn(
                            'flex-1 py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2',
                            scanningOrder === order.id
                              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                              : 'bg-cyan-500 text-white hover:bg-cyan-600'
                          )}
                        >
                          <Scan className={cn('w-4 h-4', scanningOrder === order.id && 'animate-spin')} />
                          {scanningOrder === order.id ? '扫码中...' : nextAction.label}
                        </button>
                      )}
                      <button
                        onClick={() => navigate(`/orders/${order.id}`)}
                        className="px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                      >
                        查看详情
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {showReportModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl w-full max-w-md mx-4 overflow-hidden">
              <div className="p-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-800">异常上报</h3>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">异常类型</label>
                  <select
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
                  >
                    <option value="">请选择异常类型</option>
                    <option value="temperature">温度异常</option>
                    <option value="delay">运输延误</option>
                    <option value="vehicle">车辆故障</option>
                    <option value="other">其他</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">异常描述</label>
                  <textarea
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                    placeholder="请详细描述异常情况..."
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowReportModal(false)}
                    className="flex-1 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleSubmitReport}
                    className="flex-1 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                  >
                    提交上报
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
