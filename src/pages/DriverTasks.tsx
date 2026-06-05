import { useState, useEffect } from 'react';
import { MapPin, Truck, Package, QrCode, Clock, AlertTriangle, CheckCircle, Phone, Bell } from 'lucide-react';
import { api } from '@/utils/api';
import { formatDateTime, formatMoney, formatOrderStatus, getStatusColor } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Order, Alert } from '../../shared/types';
import { useAuthStore } from '@/store/auth';

type Tab = 'pending' | 'in_progress' | 'completed' | 'alerts';

export default function DriverTasks() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<Tab>('pending');
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [acknowledgingAlertId, setAcknowledgingAlertId] = useState<number | null>(null);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [ordersRes, alertsRes] = await Promise.all([
        api.get<Order[]>('/api/orders'),
        api.get<Alert[]>('/api/alerts'),
      ]);
      const ordersData = await ordersRes.json() || [];
      const alertsData = await alertsRes.json() || [];
      const driverOrders = ordersData.filter((o: Order) => o.driverId === user.id);
      setOrders(driverOrders);
      setAlerts(alertsData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      alert('加载数据失败，请稍后重试');
      setOrders([]);
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const pendingOrders = orders.filter(
    (o) => o.status === 'assigned' || o.status === 'in_transit'
  );
  const inProgressOrders = orders.filter((o) => o.status === 'arrived');
  const completedOrders = orders.filter(
    (o) => o.status === 'signed' || o.status === 'completed'
  );
  const driverAlerts = alerts.filter(
    (a) => orders.some(o => o.id === a.orderId)
  );

  const handleAcceptOrder = async (orderId: number) => {
    setUpdatingOrderId(orderId);
    try {
      await api.put(`/api/orders/${orderId}/status`, { status: 'in_transit' });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'in_transit' as const } : o))
      );
      alert('接单成功');
    } catch (error) {
      console.error('Failed to accept order:', error);
      alert('操作失败，请稍后重试');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleArrive = async (orderId: number) => {
    setUpdatingOrderId(orderId);
    try {
      await api.put(`/api/orders/${orderId}/status`, { status: 'arrived' });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'arrived' as const } : o))
      );
      alert('已确认到达');
    } catch (error) {
      console.error('Failed to update status:', error);
      alert('操作失败，请稍后重试');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleSign = async (orderId: number) => {
    setUpdatingOrderId(orderId);
    try {
      await api.put(`/api/orders/${orderId}/status`, { status: 'signed' });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'signed' as const } : o))
      );
      alert('签收成功');
    } catch (error) {
      console.error('Failed to sign:', error);
      alert('操作失败，请稍后重试');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleAcknowledgeAlert = async (alertId: number) => {
    setAcknowledgingAlertId(alertId);
    try {
      await api.post(`/api/alerts/${alertId}/acknowledge`);
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a))
      );
      alert('告警已确认');
    } catch (error) {
      console.error('Failed to acknowledge alert:', error);
      alert('操作失败，请稍后重试');
    } finally {
      setAcknowledgingAlertId(null);
    }
  };

  const getAlertTypeInfo = (type: string) => {
    if (type.startsWith('temperature')) {
      return { label: '温度异常', className: 'bg-red-100 text-red-600', iconColor: 'text-red-600' };
    }
    if (type === 'delay') {
      return { label: '运输延迟', className: 'bg-orange-100 text-orange-600', iconColor: 'text-orange-600' };
    }
    return { label: '其他告警', className: 'bg-yellow-100 text-yellow-600', iconColor: 'text-yellow-600' };
  };

  const tabs = [
    { id: 'pending' as Tab, label: '待接单', count: pendingOrders.length, icon: Package },
    { id: 'in_progress' as Tab, label: '运输中', count: inProgressOrders.length, icon: Truck },
    { id: 'completed' as Tab, label: '已完成', count: completedOrders.length, icon: CheckCircle },
    { id: 'alerts' as Tab, label: '告警', count: driverAlerts.filter((a) => !a.acknowledged).length, icon: Bell },
  ];

  const getDisplayOrders = () => {
    switch (activeTab) {
      case 'pending':
        return pendingOrders;
      case 'in_progress':
        return inProgressOrders;
      case 'completed':
        return completedOrders;
      default:
        return [];
    }
  };

  return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">司机工作台</h1>
          <button
            onClick={fetchData}
            className="px-4 py-2 text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
          >
            刷新
          </button>
        </div>

        <div className="bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
              <span className="text-3xl font-bold">{user?.name?.charAt(0) || 'D'}</span>
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold">{user?.name || '司机'}</h3>
              <p className="text-cyan-100">{user?.phone || ''}</p>
            </div>
            <div className="text-right">
              <p className="text-cyan-100 text-sm">今日任务</p>
              <p className="text-2xl font-bold">{pendingOrders.length + inProgressOrders.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm">
          <div className="flex overflow-x-auto border-b border-gray-100">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex-1 min-w-[100px] flex items-center justify-center gap-2 px-4 py-3 font-medium transition-colors whitespace-nowrap',
                  activeTab === tab.id
                    ? 'text-cyan-600 border-b-2 border-cyan-600'
                    : 'text-gray-500 hover:text-gray-700'
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {tab.count > 0 && (
                  <span
                    className={cn(
                      'px-2 py-0.5 text-xs rounded-full',
                      activeTab === tab.id ? 'bg-cyan-100 text-cyan-800' : 'bg-gray-100 text-gray-600'
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="p-8">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="animate-pulse mb-4">
                  <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-48" />
                </div>
              ))}
            </div>
          ) : activeTab === 'alerts' ? (
            <div className="divide-y divide-gray-100">
              {driverAlerts.length === 0 ? (
                <div className="p-8 text-center text-gray-500">暂无告警信息</div>
              ) : (
                driverAlerts.map((alert) => {
                  const typeInfo = getAlertTypeInfo(alert.type);
                  return (
                    <div key={alert.id} className="p-4 hover:bg-gray-50">
                      <div className="flex items-start gap-3">
                        <div
                          className={cn(
                            'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                            typeInfo.className
                          )}
                        >
                          <AlertTriangle className={cn('w-5 h-5', typeInfo.iconColor)} />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium text-gray-800">
                              {alert.orderNo ? `${alert.orderNo} - ` : ''}{typeInfo.label}
                            </h4>
                            <span className="text-xs text-gray-400">{formatDateTime(alert.createdAt)}</span>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">{alert.message}</p>
                          {alert.temperature !== undefined && (
                            <p className="text-xs text-red-500 mt-1">
                              当前温度: {alert.temperature}°C / 阈值: {alert.threshold}°C
                            </p>
                          )}
                          {!alert.acknowledged && (
                            <button
                              onClick={() => handleAcknowledgeAlert(alert.id)}
                              disabled={acknowledgingAlertId === alert.id}
                              className={cn(
                                'mt-2 px-3 py-1 text-sm rounded-lg transition-colors',
                                acknowledgingAlertId === alert.id
                                  ? 'bg-gray-100 text-gray-400'
                                  : 'bg-cyan-100 text-cyan-700 hover:bg-cyan-200'
                              )}
                            >
                              {acknowledgingAlertId === alert.id ? '处理中...' : '确认告警'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {getDisplayOrders().length === 0 ? (
                <div className="p-8 text-center text-gray-500">暂无订单</div>
              ) : (
                getDisplayOrders().map((order) => (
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

                    <div className="bg-gray-50 rounded-lg p-3 mb-3">
                      <div className="flex items-center gap-2 text-sm mb-2">
                        <MapPin className="w-4 h-4 text-green-500" />
                        <span className="text-gray-600">装货: {order.origin}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="w-4 h-4 text-red-500" />
                        <span className="text-gray-600">卸货: {order.destination}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-4 text-sm">
                      <div>
                        <p className="text-gray-500">重量</p>
                        <p className="font-medium text-gray-800">{order.weight}kg</p>
                      </div>
                      <div>
                        <p className="text-gray-500">温控</p>
                        <p className="font-medium text-gray-800">
                          {order.temperatureRequirement.minTemp}°C ~ {order.temperatureRequirement.maxTemp}°C
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500">运费</p>
                        <p className="font-medium text-cyan-600">{formatMoney(order.freight)}</p>
                      </div>
                    </div>

                    {order.status === 'assigned' && (
                      <button
                        onClick={() => handleAcceptOrder(order.id)}
                        disabled={updatingOrderId === order.id}
                        className={cn(
                          'w-full py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2',
                          updatingOrderId === order.id
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'bg-cyan-500 text-white hover:bg-cyan-600'
                        )}
                      >
                        <QrCode className={cn('w-4 h-4', updatingOrderId === order.id && 'animate-spin')} />
                        {updatingOrderId === order.id ? '处理中...' : '扫码接单'}
                      </button>
                    )}
                    {order.status === 'in_transit' && (
                      <button
                        onClick={() => handleArrive(order.id)}
                        disabled={updatingOrderId === order.id}
                        className={cn(
                          'w-full py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2',
                          updatingOrderId === order.id
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'bg-orange-500 text-white hover:bg-orange-600'
                        )}
                      >
                        <MapPin className={cn('w-4 h-4', updatingOrderId === order.id && 'animate-spin')} />
                        {updatingOrderId === order.id ? '处理中...' : '确认到达'}
                      </button>
                    )}
                    {order.status === 'arrived' && (
                      <button
                        onClick={() => handleSign(order.id)}
                        disabled={updatingOrderId === order.id}
                        className={cn(
                          'w-full py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2',
                          updatingOrderId === order.id
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'bg-green-500 text-white hover:bg-green-600'
                        )}
                      >
                        <CheckCircle className={cn('w-4 h-4', updatingOrderId === order.id && 'animate-spin')} />
                        {updatingOrderId === order.id ? '处理中...' : '确认签收'}
                      </button>
                    )}
                    {order.status === 'signed' && (
                      <div className="text-center py-2 text-green-600 font-medium">
                        ✓ 已签收
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
  );
}
