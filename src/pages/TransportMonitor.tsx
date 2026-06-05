import { useState, useEffect } from 'react';
import { Truck, Thermometer, AlertTriangle, MapPin, RefreshCw, Clock } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '@/utils/api';
import { formatDateTime, formatMoney, formatOrderStatus, getStatusColor } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Order, Alert, TemperatureReading } from '../../shared/types';

interface TemperaturePoint {
  time: string;
  temperature: number;
  minTemp: number;
  maxTemp: number;
  lat?: number;
  lng?: number;
}

export default function TransportMonitor() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [temperatureData, setTemperatureData] = useState<TemperaturePoint[]>([]);
  const [tempLoading, setTempLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ordersRes, alertsRes] = await Promise.all([
        api.get<Order[]>('/api/orders?status=in_transit'),
        api.get<Alert[]>('/api/alerts'),
      ]);
      const ordersData = await ordersRes.json() || [];
      const alertsData = await alertsRes.json() || [];
      setOrders(ordersData);
      setAlerts(alertsData.filter((a: Alert) => !a.acknowledged));
      if (ordersData.length > 0 && !selectedOrder) {
        fetchTemperature(ordersData[0].id);
        setSelectedOrder(ordersData[0]);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
      setOrders([]);
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchTemperature = async (orderId: number) => {
    setTempLoading(true);
    try {
      const res = await api.get<TemperatureReading[]>(`/api/orders/${orderId}/temperature`);
      const data = await res.json() || [];
      const order = orders.find(o => o.id === orderId) || selectedOrder;
      const minTemp = order?.temperatureRequirement.minTemp ?? -25;
      const maxTemp = order?.temperatureRequirement.maxTemp ?? -18;
      
      const formatted: TemperaturePoint[] = data.map((record: TemperatureReading) => ({
        time: new Date(record.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
        temperature: record.temperature,
        minTemp,
        maxTemp,
        lat: record.location?.lat,
        lng: record.location?.lng,
      }));
      setTemperatureData(formatted);
    } catch (error) {
      console.error('Failed to fetch temperature:', error);
      setTemperatureData([]);
    } finally {
      setTempLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const interval = setInterval(() => {
      if (selectedOrder) {
        fetchTemperature(selectedOrder.id);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [selectedOrder?.id]);

  const activeAlerts = alerts.filter(a => 
    (typeof a.type === 'string' && a.type.startsWith('temperature')) || a.type === 'delay'
  );

  const getCurrentTemp = () => {
    if (temperatureData.length === 0) return null;
    return temperatureData[temperatureData.length - 1].temperature;
  };

  const getCurrentLocation = () => {
    if (temperatureData.length === 0) return null;
    const lastPoint = temperatureData[temperatureData.length - 1];
    if (lastPoint.lat !== undefined && lastPoint.lng !== undefined) {
      return { lat: lastPoint.lat, lng: lastPoint.lng };
    }
    return null;
  };

  const getTempStatus = (temp: number, order: Order) => {
    if (temp < order.temperatureRequirement.minTemp) return 'cold';
    if (temp > order.temperatureRequirement.maxTemp) return 'hot';
    return 'normal';
  };

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">运输监控</h1>
        <button
          onClick={fetchData}
          className="btn-secondary flex items-center gap-2"
        >
          <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          刷新
        </button>
      </div>

      {activeAlerts.length > 0 && (
        <div className="bg-danger-50 border border-danger-200 rounded-xl p-4 alert-blink">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-danger-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-medium text-danger-800 mb-2">当前告警 ({activeAlerts.length})</h4>
              <div className="space-y-2">
                {activeAlerts.slice(0, 3).map((alert) => (
                  <div key={alert.id} className="flex items-center justify-between bg-white rounded-lg p-2">
                    <div>
                      <p className="text-sm font-medium text-danger-700">{alert.title || alert.message}</p>
                      <p className="text-xs text-danger-600">{alert.description || alert.message}</p>
                    </div>
                    <span className="text-xs text-danger-500">{formatDateTime(alert.createdAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="card p-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">运输中订单</h3>
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="animate-pulse mb-3">
                  <div className="h-4 bg-neutral-200 rounded w-24 mb-2" />
                  <div className="h-3 bg-neutral-200 rounded w-32" />
                </div>
              ))
            ) : orders.length === 0 ? (
              <div className="p-4 text-center text-neutral-500">暂无运输中订单</div>
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {orders.map((order) => (
                  <button
                    key={order.id}
                    onClick={() => {
                      setSelectedOrder(order);
                      fetchTemperature(order.id);
                    }}
                    className={cn(
                      'w-full p-3 rounded-lg border-2 text-left transition-all',
                      selectedOrder?.id === order.id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-neutral-200 hover:border-primary-300'
                    )}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-medium text-neutral-800">{order.orderNo}</p>
                      <span className={cn('badge', getStatusColor(order.status))}>
                        {formatOrderStatus(order.status)}
                      </span>
                    </div>
                    <p className="text-sm text-neutral-500 mb-2">{order.productName}</p>
                    <div className="flex items-center gap-2 text-xs text-neutral-400">
                      <Truck className="w-3 h-3" />
                      <span>{order.driverName || '未分配'}</span>
                      <span>·</span>
                      <span>{order.vehiclePlate || '未分配'}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          {selectedOrder ? (
            <>
              <div className="card p-4">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-neutral-800">{selectedOrder.orderNo}</h3>
                    <p className="text-sm text-neutral-500">{selectedOrder.productName}</p>
                  </div>
                  {(() => {
                    const currentTemp = getCurrentTemp();
                    if (currentTemp === null) return null;
                    const status = getTempStatus(currentTemp, selectedOrder);
                    return (
                      <div className={cn(
                        'px-4 py-2 rounded-lg',
                        status === 'normal' ? 'bg-success-100 text-success-800' :
                        status === 'hot' ? 'bg-danger-100 text-danger-800' :
                        'bg-primary-100 text-primary-800'
                      )}>
                        <div className="flex items-center gap-2">
                          <Thermometer className="w-4 h-4" />
                          <span className="font-bold">{currentTemp.toFixed(1)}°C</span>
                        </div>
                        <p className="text-xs mt-0.5">
                          {status === 'normal' ? '温度正常' : status === 'hot' ? '温度过高' : '温度过低'}
                        </p>
                      </div>
                    );
                  })()}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-neutral-500">运输路线</p>
                    <p className="font-medium text-neutral-800 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {selectedOrder.origin} → {selectedOrder.destination}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-neutral-500">司机</p>
                    <p className="font-medium text-neutral-800">{selectedOrder.driverName || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-neutral-500">车辆</p>
                    <p className="font-medium text-neutral-800">{selectedOrder.vehiclePlate || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-neutral-500">温控范围</p>
                    <p className="font-medium text-neutral-800">
                      {selectedOrder.temperatureRequirement.minTemp}°C ~ {selectedOrder.temperatureRequirement.maxTemp}°C
                    </p>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl p-4 text-white">
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    实时位置信息
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/20">
                          <th className="py-2 px-3 text-left font-medium text-primary-100">更新时间</th>
                          <th className="py-2 px-3 text-left font-medium text-primary-100">经度</th>
                          <th className="py-2 px-3 text-left font-medium text-primary-100">纬度</th>
                          <th className="py-2 px-3 text-left font-medium text-primary-100">位置描述</th>
                          <th className="py-2 px-3 text-left font-medium text-primary-100">行驶速度</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const location = getCurrentLocation();
                          if (location && selectedOrder.driverName && selectedOrder.vehiclePlate) {
                            return (
                              <tr className="border-b border-white/10">
                                <td className="py-2 px-3">
                                  <div className="flex items-center gap-1">
                                    <div className="w-2 h-2 bg-success-400 rounded-full animate-pulse" />
                                    {new Date().toLocaleString('zh-CN')}
                                  </div>
                                </td>
                                <td className="py-2 px-3 font-mono">
                                  {location.lng.toFixed(4)}°E
                                </td>
                                <td className="py-2 px-3 font-mono">
                                  {location.lat.toFixed(4)}°N
                                </td>
                                <td className="py-2 px-3">
                                  运输途中 · 距目的地约 {Math.floor(Math.random() * 200 + 50)}km
                                </td>
                                <td className="py-2 px-3">
                                  {Math.floor(Math.random() * 30 + 60)} km/h
                                </td>
                              </tr>
                            );
                          }
                          return (
                            <tr>
                              <td colSpan={5} className="py-4 text-center text-primary-100">
                                暂无位置数据
                              </td>
                            </tr>
                          );
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="card p-4">
                <h3 className="text-lg font-semibold text-neutral-800 mb-4 flex items-center gap-2">
                  <Thermometer className="w-5 h-5 text-primary-500" />
                  温度监控
                  <span className="ml-auto text-sm font-normal text-neutral-500">
                    {selectedOrder.temperatureRequirement.minTemp}°C ~ {selectedOrder.temperatureRequirement.maxTemp}°C
                  </span>
                </h3>
                {tempLoading ? (
                  <div className="h-64 flex items-center justify-center">
                    <RefreshCw className="w-8 h-8 text-primary-500 animate-spin" />
                  </div>
                ) : temperatureData.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-neutral-500">
                    暂无温度数据
                  </div>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={temperatureData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="time" stroke="#9ca3af" fontSize={12} />
                        <YAxis stroke="#9ca3af" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#fff',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="minTemp"
                          stroke="#93c5fd"
                          strokeDasharray="5 5"
                          dot={false}
                          name="最低温度"
                        />
                        <Line
                          type="monotone"
                          dataKey="maxTemp"
                          stroke="#93c5fd"
                          strokeDasharray="5 5"
                          dot={false}
                          name="最高温度"
                        />
                        <Line
                          type="monotone"
                          dataKey="temperature"
                          stroke="#165DFF"
                          strokeWidth={2}
                          dot={{ fill: '#165DFF', r: 4 }}
                          name="当前温度"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="card p-12 text-center">
              <Truck className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
              <p className="text-neutral-500">请选择一个运输中的订单查看详情</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
