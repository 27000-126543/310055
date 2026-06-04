import { useState, useEffect } from 'react';
import { Scan, Package, Thermometer, CheckCircle, Clock, MapPin } from 'lucide-react';
import Layout from '@/components/Layout';
import { api } from '@/utils/api';
import { formatDateTime, formatOrderStatus, getStatusColor } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Order } from '../../shared/types';

export default function WarehousePicking() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [scanningOrder, setScanningOrder] = useState<number | null>(null);
  const [precoolingProgress, setPrecoolingProgress] = useState<Record<number, number>>({});

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const [pickingRes, precoolingRes] = await Promise.all([
        api.get<Order[]>('/api/orders?status=picking'),
        api.get<Order[]>('/api/orders?status=precooling'),
      ]);
      const pickingData = await pickingRes.json() || [];
      const precoolingData = await precoolingRes.json() || [];
      const allOrders = [...pickingData, ...precoolingData];
      setOrders(allOrders);
      
      const initialProgress: Record<number, number> = {};
      precoolingData.forEach(order => {
        initialProgress[order.id] = Math.random() * 80 + 10;
      });
      setPrecoolingProgress(initialProgress);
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

    const interval = setInterval(() => {
      setPrecoolingProgress((prev) => {
        const next: Record<number, number> = {};
        orders.forEach((order) => {
          if (order.status === 'precooling') {
            next[order.id] = Math.min(100, (prev[order.id] || 0) + Math.random() * 5);
          }
        });
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const pickingOrders = orders.filter((o) => o.status === 'picking');
  const precoolingOrders = orders.filter((o) => o.status === 'precooling');

  const handleScan = async (orderId: number) => {
    setScanningOrder(orderId);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      await api.put(`/api/orders/${orderId}/status`, { status: 'precooling' });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'precooling' as const } : o))
      );
      setPrecoolingProgress((prev) => ({ ...prev, [orderId]: 0 }));
      alert('拣货完成，已进入预冷阶段');
    } catch (error) {
      console.error('Failed to update order status:', error);
      alert('操作失败，请稍后重试');
    } finally {
      setScanningOrder(null);
    }
  };

  const handlePrecoolingComplete = async (orderId: number) => {
    try {
      await api.put(`/api/orders/${orderId}/status`, { status: 'outbound' });
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      alert('预冷完成，订单已移至出库环节');
    } catch (error) {
      console.error('Failed to update order status:', error);
      alert('操作失败，请稍后重试');
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">拣货任务</h1>
          <button
            onClick={fetchOrders}
            className="px-4 py-2 text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
          >
            刷新
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm">
            <div className="p-4 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800">待拣货订单</h3>
                <span className="px-2 py-1 text-xs font-medium rounded-full bg-orange-100 text-orange-800">
                  {pickingOrders.length} 个任务
                </span>
              </div>
            </div>
            <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="p-4 animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
                    <div className="h-3 bg-gray-200 rounded w-24" />
                  </div>
                ))
              ) : pickingOrders.length === 0 ? (
                <div className="p-8 text-center text-gray-500">暂无待拣货订单</div>
              ) : (
                pickingOrders.map((order) => (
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
                    <div className="grid grid-cols-2 gap-2 mb-3 text-sm">
                      <div className="flex items-center gap-1 text-gray-500">
                        <Package className="w-4 h-4" />
                        <span>{order.weight}kg / {order.quantity}件</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-500">
                        <Thermometer className="w-4 h-4" />
                        <span>{order.temperatureRequirement.minTemp}°C ~ {order.temperatureRequirement.maxTemp}°C</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-500">
                        <MapPin className="w-4 h-4" />
                        <span>{order.origin} → {order.destination}</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-500">
                        <Clock className="w-4 h-4" />
                        <span>{formatDateTime(order.createdAt)}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleScan(order.id)}
                      disabled={scanningOrder === order.id}
                      className={cn(
                        'w-full py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2',
                        scanningOrder === order.id
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-cyan-500 text-white hover:bg-cyan-600'
                      )}
                    >
                      <Scan className={cn('w-4 h-4', scanningOrder === order.id && 'animate-spin')} />
                      {scanningOrder === order.id ? '扫码中...' : '扫码拣货'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm">
            <div className="p-4 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800">预冷中</h3>
                <span className="px-2 py-1 text-xs font-medium rounded-full bg-cyan-100 text-cyan-800">
                  {precoolingOrders.length} 个任务
                </span>
              </div>
            </div>
            <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
              {precoolingOrders.length === 0 ? (
                <div className="p-8 text-center text-gray-500">暂无预冷任务</div>
              ) : (
                precoolingOrders.map((order) => {
                  const progress = precoolingProgress[order.id] || 0;
                  return (
                    <div key={order.id} className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-medium text-gray-800">{order.orderNo}</p>
                          <p className="text-sm text-gray-500">{order.productName}</p>
                        </div>
                        <span className="px-2 py-1 text-xs font-medium rounded-full bg-cyan-100 text-cyan-800">
                          预冷中
                        </span>
                      </div>
                      <div className="mb-3">
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="text-gray-500">预冷进度</span>
                          <span className="font-medium text-cyan-600">{Math.round(progress)}%</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-cyan-500 rounded-full transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 mb-3 text-sm">
                        <div className="flex items-center gap-1 text-gray-500">
                          <Thermometer className="w-4 h-4" />
                          <span>目标: {order.temperatureRequirement.minTemp}°C</span>
                        </div>
                        <div className="flex items-center gap-1 text-gray-500">
                          <Thermometer className="w-4 h-4 text-cyan-500" />
                          <span>当前: {(order.temperatureRequirement.minTemp + (100 - progress) * 0.3).toFixed(1)}°C</span>
                        </div>
                      </div>
                      {progress >= 100 && (
                        <button
                          onClick={() => handlePrecoolingComplete(order.id)}
                          className="w-full py-2 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-colors flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" />
                          确认出库
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
