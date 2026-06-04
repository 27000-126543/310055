import { useState, useEffect } from 'react';
import { Scan, Package, Truck, Printer, QrCode, CheckCircle } from 'lucide-react';
import Layout from '@/components/Layout';
import { api } from '@/utils/api';
import { formatDateTime, formatMoney, formatOrderStatus, getStatusColor } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Order } from '../../shared/types';

export default function WarehouseOutbound() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [scanningOrder, setScanningOrder] = useState<number | null>(null);
  const [showPrintModal, setShowPrintModal] = useState<Order | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get<Order[]>('/api/orders?status=outbound');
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

  const handleScanOutbound = async (orderId: number) => {
    setScanningOrder(orderId);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      const order = orders.find((o) => o.id === orderId);
      if (order) {
        setShowPrintModal(order);
      }
    } catch (error) {
      console.error('Scan failed:', error);
      alert('扫码失败，请稍后重试');
    } finally {
      setScanningOrder(null);
    }
  };

  const handleConfirmOutbound = async () => {
    if (!showPrintModal) return;
    try {
      await api.put(`/api/orders/${showPrintModal.id}/status`, { status: 'assigned' });
      setOrders((prev) => prev.filter((o) => o.id !== showPrintModal.id));
      setShowPrintModal(null);
      alert('出库确认成功，订单已进入待分配环节');
    } catch (error) {
      console.error('Failed to confirm outbound:', error);
      alert('出库确认失败，请稍后重试');
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">出库操作</h1>
          <button
            onClick={fetchOrders}
            className="px-4 py-2 text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
          >
            刷新
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm">
          <div className="p-4 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">待出库订单</h3>
              <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                {orders.length} 个订单
              </span>
            </div>
          </div>
          <div className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="p-4 animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-24" />
                </div>
              ))
            ) : orders.length === 0 ? (
              <div className="p-8 text-center text-gray-500">暂无待出库订单</div>
            ) : (
              orders.map((order) => (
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
                  <div className="grid grid-cols-3 gap-4 mb-4 text-sm">
                    <div>
                      <p className="text-gray-500">重量/体积</p>
                      <p className="font-medium text-gray-800">{order.weight}kg / {order.volume}m³</p>
                    </div>
                    <div>
                      <p className="text-gray-500">运输路线</p>
                      <p className="font-medium text-gray-800">{order.origin} → {order.destination}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">创建时间</p>
                      <p className="font-medium text-gray-800">{formatDateTime(order.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleScanOutbound(order.id)}
                      disabled={scanningOrder === order.id}
                      className={cn(
                        'flex-1 py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2',
                        scanningOrder === order.id
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-cyan-500 text-white hover:bg-cyan-600'
                      )}
                    >
                      <Scan className={cn('w-4 h-4', scanningOrder === order.id && 'animate-spin')} />
                      {scanningOrder === order.id ? '扫码中...' : '扫码出库'}
                    </button>
                    <button
                      onClick={() => setShowPrintModal(order)}
                      className="px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors flex items-center gap-2"
                    >
                      <Printer className="w-4 h-4" />
                      打印标签
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {showPrintModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl w-full max-w-md mx-4 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-800">温控标签</h3>
              </div>
              <div className="p-6">
                <div className="bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl p-6 text-white mb-4">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-cyan-100 text-sm">订单号</p>
                      <p className="font-bold text-lg">{showPrintModal.orderNo}</p>
                    </div>
                    <QrCode className="w-12 h-12" />
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-cyan-100">货物</p>
                      <p className="font-medium">{showPrintModal.productName}</p>
                    </div>
                    <div>
                      <p className="text-cyan-100">温区</p>
                      <p className="font-medium">
                        {showPrintModal.temperatureRequirement.minTemp}°C ~ {showPrintModal.temperatureRequirement.maxTemp}°C
                      </p>
                    </div>
                    <div>
                      <p className="text-cyan-100">重量</p>
                      <p className="font-medium">{showPrintModal.weight}kg</p>
                    </div>
                    <div>
                      <p className="text-cyan-100">目的地</p>
                      <p className="font-medium">{showPrintModal.destination}</p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowPrintModal(null)}
                    className="flex-1 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleConfirmOutbound}
                    className="flex-1 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    确认出库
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
