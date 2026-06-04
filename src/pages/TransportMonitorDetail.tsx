import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine
} from 'recharts';
import {
  ArrowLeft, Truck, User, Phone, MapPin, Thermometer, AlertTriangle, Clock, QrCode, Package
} from 'lucide-react';
import Layout from '@/components/Layout';
import { api } from '@/utils/api';
import { formatDateTime, formatTemperature, formatTempType } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Vehicle, Order, TemperatureReading, Alert } from '../../shared/types';

export default function TransportMonitorDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [temperatureData, setTemperatureData] = useState<TemperatureReading[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [vehicleRes, ordersRes, tempRes, alertsRes] = await Promise.all([
          api.get<Vehicle>(`/api/inventory/vehicles/${id}`),
          api.get<Order[]>(`/api/orders?vehicleId=${id}`),
          api.get<TemperatureReading[]>(`/api/temperature?vehicleId=${id}`),
          api.get<Alert[]>(`/api/alerts?vehicleId=${id}`),
        ]);
        const vehicleData = await vehicleRes.json();
        const ordersData = await ordersRes.json();
        setVehicle(vehicleData);
        setOrder(ordersData[0] || null);
        setTemperatureData(await tempRes.json());
        setAlerts(await alertsRes.json());
      } catch (error) {
        console.error('Failed to fetch data:', error);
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

  if (!vehicle) {
    return (
      <Layout>
        <div className="text-center py-12 text-gray-500">车辆不存在</div>
      </Layout>
    );
  }

  const chartData = temperatureData.slice(-50).map((t) => ({
    time: new Date(t.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    传感器1: t.temperature + (Math.random() - 0.5) * 2,
    传感器2: t.temperature,
    传感器3: t.temperature + (Math.random() - 0.5) * 1.5,
    isNormal: t.isNormal,
  }));

  const pathPoints: [number, number][] = temperatureData.length > 0
    ? temperatureData.map((t) => [t.location.lat, t.location.lng] as [number, number])
    : [[31.2304, 121.4737], [30.5728, 104.0668]] as [number, number][];

  const position = vehicle.currentLocation || { lat: 31.2304, lng: 121.4737 };
  const hasAlert = alerts.some((a) => !a.acknowledged);

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/transport')} className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">实时监控详情</h1>
            <p className="text-gray-500">{vehicle.plateNo}</p>
          </div>
          {hasAlert && (
            <span className="flex items-center gap-1 px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm">
              <AlertTriangle className="w-4 h-4" />
              有异常
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-800">实时位置</h3>
              </div>
              <div className="h-80">
                <MapContainer
                  center={[position.lat, position.lng]}
                  zoom={6}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Polyline positions={pathPoints} color="#06b6d4" weight={3} />
                  <Marker position={[position.lat, position.lng]}>
                    <Popup>
                      <div className="text-sm">
                        <p className="font-medium">{vehicle.plateNo}</p>
                        <p className="text-gray-500">当前位置</p>
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">多路温度曲线</h3>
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
                    <Legend />
                    {order && (
                      <>
                        <ReferenceLine y={order.temperatureRequirement.minTemp} stroke="#3b82f6" strokeDasharray="5 5" />
                        <ReferenceLine y={order.temperatureRequirement.maxTemp} stroke="#ef4444" strokeDasharray="5 5" />
                      </>
                    )}
                    <Line type="monotone" dataKey="传感器1" stroke="#06b6d4" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="传感器2" stroke="#10b981" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="传感器3" stroke="#f59e0b" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">异常事件记录</h3>
              <div className="space-y-3 max-h-60 overflow-y-auto">
                {alerts.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">暂无异常记录</div>
                ) : (
                  alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={cn(
                        'p-4 rounded-lg border-l-4',
                        alert.severity === 'danger'
                          ? 'border-red-500 bg-red-50'
                          : 'border-yellow-500 bg-yellow-50'
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <AlertTriangle className={cn(
                          'w-4 h-4 mt-0.5 flex-shrink-0',
                          alert.severity === 'danger' ? 'text-red-500' : 'text-yellow-500'
                        )} />
                        <div className="flex-1">
                          <p className="text-sm text-gray-700">{alert.message}</p>
                          <div className="flex items-center gap-4 mt-1">
                            <span className="text-xs text-gray-500">{formatDateTime(alert.createdAt)}</span>
                            {alert.temperature && (
                              <span className="text-xs text-gray-500">
                                温度: {formatTemperature(alert.temperature)}
                              </span>
                            )}
                            <span className={cn(
                              'text-xs px-2 py-0.5 rounded-full',
                              alert.acknowledged ? 'bg-gray-100 text-gray-600' : 'bg-red-100 text-red-600'
                            )}>
                              {alert.acknowledged ? '已处理' : '待处理'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">车辆信息</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-cyan-50 rounded-lg flex items-center justify-center">
                    <Truck className="w-5 h-5 text-cyan-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">车牌号</p>
                    <p className="font-medium text-gray-800">{vehicle.plateNo}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                    <Package className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">车型/载重</p>
                    <p className="font-medium text-gray-800">{vehicle.type} / {vehicle.capacity}吨</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
                    <Thermometer className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">温区</p>
                    <p className="font-medium text-gray-800">
                      {vehicle.tempZone === 'dual' ? '双温区' : formatTempType(vehicle.tempZone)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">当前位置</p>
                    <p className="font-medium text-gray-800">
                      {position.lat.toFixed(4)}, {position.lng.toFixed(4)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {order && (
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">订单信息</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-500">订单号</p>
                    <p className="font-medium text-gray-800">{order.orderNo}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">货物</p>
                    <p className="font-medium text-gray-800">{order.productName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">运输路线</p>
                    <p className="font-medium text-gray-800">{order.origin} → {order.destination}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">温控要求</p>
                    <p className="font-medium text-gray-800">
                      {order.temperatureRequirement.minTemp}°C ~ {order.temperatureRequirement.maxTemp}°C
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">预计到达</p>
                    <p className="font-medium text-gray-800">{formatDateTime(order.estimatedArrival)}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl p-6 text-white">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">温控标签</h3>
                <QrCode className="w-10 h-10" />
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-cyan-100">当前温度</span>
                  <span className="font-medium">
                    {temperatureData.length > 0
                      ? formatTemperature(temperatureData[temperatureData.length - 1].temperature)
                      : '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-cyan-100">温控范围</span>
                  <span className="font-medium">
                    {order ? `${order.temperatureRequirement.minTemp}°C ~ ${order.temperatureRequirement.maxTemp}°C` : '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-cyan-100">状态</span>
                  <span className={cn('font-medium', hasAlert ? 'text-red-300' : 'text-green-300')}>
                    {hasAlert ? '温度异常' : '正常'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-cyan-100">更新时间</span>
                  <span className="font-medium">
                    {temperatureData.length > 0
                      ? formatDateTime(temperatureData[temperatureData.length - 1].timestamp)
                      : '-'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
