import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, MapPin, Calendar, User, Truck, Package, Thermometer, Clock, AlertCircle, CheckCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { MapContainer, TileLayer, Polyline, Marker, Popup } from 'react-leaflet';
import Layout from '@/components/Layout';
import { useAuthStore } from '@/store/auth';
import { api } from '@/utils/api';
import { formatDateTime, formatMoney, formatOrderStatus, formatTemperature, getStatusColor, formatTempType } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Order, TemperatureReading, Alert, UserRole } from '../../shared/types';
import { ORDER_STATUS_LABELS } from '../../shared/types';

const statusFlow = [
  'pending', 'confirmed', 'picking', 'precooling', 'outbound', 'assigned', 'in_transit', 'arrived', 'signed', 'completed'
];

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [temperatureData, setTemperatureData] = useState<TemperatureReading[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [orderRes, tempRes, alertsRes] = await Promise.all([
          api.get<Order>(`/api/orders/${id}`),
          api.get<TemperatureReading[]>(`/api/temperature?orderId=${id}`),
          api.get<Alert[]>(`/api/alerts?orderId=${id}`),
        ]);
        setOrder(await orderRes.json());
        setTemperatureData(await tempRes.json());
        setAlerts(await alertsRes.json());
      } catch (error) {
        console.error('Failed to fetch order detail:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full" />
        </div>
      </Layout>
    );
  }

  if (!order) {
    return (
      <Layout>
        <div className="text-center py-12 text-gray-500">订单不存在</div>
      </Layout>
    );
  }

  const currentStatusIndex = statusFlow.indexOf(order.status);
  const chartData = temperatureData.slice(-30).map((t) => ({
    time: new Date(t.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    温度: t.temperature,
    isNormal: t.isNormal,
  }));

  const pathPoints: [number, number][] = temperatureData.length > 0
    ? temperatureData.map((t) => [t.location.lat, t.location.lng] as [number, number])
    : [[31.2304, 121.4737], [30.5728, 104.0668]] as [number, number][];

  const canUpdateStatus: Record<UserRole, boolean> = {
    customer: order.status === 'pending',
    dispatcher: ['confirmed', 'outbound'].includes(order.status),
    warehouse: ['confirmed', 'picking', 'precooling'].includes(order.status),
    driver: ['assigned', 'in_transit', 'arrived'].includes(order.status),
    finance: false,
  };

  const getNextStatus = (): string | null => {
    if (currentStatusIndex < statusFlow.length - 1) {
      return ORDER_STATUS_LABELS[statusFlow[currentStatusIndex + 1] as keyof typeof ORDER_STATUS_LABELS];
    }
    return null;
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/orders')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">订单详情</h1>
            <p className="text-gray-500">{order.orderNo}</p>
          </div>
          <span className={cn('px-3 py-1 text-sm font-medium rounded-full ml-auto', getStatusColor(order.status))}>
            {formatOrderStatus(order.status)}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">订单基本信息</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <Package className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">货物名称</p>
                    <p className="font-medium text-gray-800">{order.productName}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Thermometer className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">温控要求</p>
                    <p className="font-medium text-gray-800">
                      {formatTempType(order.temperatureRequirement.type)} ({order.temperatureRequirement.minTemp}°C ~ {order.temperatureRequirement.maxTemp}°C)
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">运输路线</p>
                    <p className="font-medium text-gray-800">{order.origin} → {order.destination}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Truck className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">运输方式</p>
                    <p className="font-medium text-gray-800">{order.vehiclePlate || '-'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <User className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">司机</p>
                    <p className="font-medium text-gray-800">{order.driverName || '-'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">预计到达</p>
                    <p className="font-medium text-gray-800">{formatDateTime(order.estimatedArrival)}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">状态时间线</h3>
              <div className="relative">
                {statusFlow.slice(0, currentStatusIndex + 1).map((status, index) => (
                  <div key={status} className="flex gap-4 pb-6 last:pb-0">
                    <div className="relative flex flex-col items-center">
                      <div className={cn(
                        'w-8 h-8 rounded-full flex items-center justify-center z-10',
                        index === currentStatusIndex ? 'bg-cyan-500' : 'bg-green-500'
                      )}>
                        {index === currentStatusIndex ? (
                          <Clock className="w-4 h-4 text-white" />
                        ) : (
                          <CheckCircle className="w-4 h-4 text-white" />
                        )}
                      </div>
                      {index < currentStatusIndex && (
                        <div className="absolute top-8 w-0.5 h-full bg-green-500" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">{ORDER_STATUS_LABELS[status as keyof typeof ORDER_STATUS_LABELS]}</p>
                      <p className="text-sm text-gray-500">{formatDateTime(order.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">温度曲线</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="time" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                    <Tooltip
                      formatter={(value: number) => formatTemperature(value)}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                      }}
                    />
                    <ReferenceLine y={order.temperatureRequirement.minTemp} stroke="#3b82f6" strokeDasharray="5 5" />
                    <ReferenceLine y={order.temperatureRequirement.maxTemp} stroke="#ef4444" strokeDasharray="5 5" />
                    <Line
                      type="monotone"
                      dataKey="温度"
                      stroke="#06b6d4"
                      strokeWidth={2}
                      dot={(props) => {
                        const { cx, cy, payload } = props;
                        if (!payload.isNormal) {
                          return <circle cx={cx} cy={cy} r={4} fill="#ef4444" />;
                        }
                        return null;
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">运输轨迹</h3>
              <div className="h-64 rounded-lg overflow-hidden">
                <MapContainer
                  center={[31.2304, 121.4737]}
                  zoom={5}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Polyline positions={pathPoints} color="#06b6d4" weight={3} />
                  {pathPoints.length > 0 && (
                    <Marker position={pathPoints[pathPoints.length - 1]}>
                      <Popup>当前位置</Popup>
                    </Marker>
                  )}
                </MapContainer>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">费用信息</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500">运费</span>
                  <span className="font-medium text-gray-800">{formatMoney(order.freight)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">货物重量</span>
                  <span className="font-medium text-gray-800">{order.weight}kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">货物体积</span>
                  <span className="font-medium text-gray-800">{order.volume}m³</span>
                </div>
                <div className="pt-3 border-t border-gray-100">
                  <div className="flex justify-between">
                    <span className="text-gray-500">合计</span>
                    <span className="text-xl font-bold text-cyan-600">{formatMoney(order.freight)}</span>
                  </div>
                </div>
              </div>
            </div>

            {alerts.length > 0 && (
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">异常记录</h3>
                <div className="space-y-3">
                  {alerts.slice(0, 5).map((alert) => (
                    <div
                      key={alert.id}
                      className={cn(
                        'p-3 rounded-lg border-l-4',
                        alert.severity === 'danger'
                          ? 'border-red-500 bg-red-50'
                          : 'border-yellow-500 bg-yellow-50'
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className={cn(
                          'w-4 h-4 mt-0.5 flex-shrink-0',
                          alert.severity === 'danger' ? 'text-red-500' : 'text-yellow-500'
                        )} />
                        <div>
                          <p className="text-sm text-gray-700">{alert.message}</p>
                          <p className="text-xs text-gray-500 mt-1">{formatDateTime(alert.createdAt)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {user && canUpdateStatus[user.role] && getNextStatus() && (
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">操作</h3>
                <button
                  className="w-full py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors"
                >
                  更新为：{getNextStatus()}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
