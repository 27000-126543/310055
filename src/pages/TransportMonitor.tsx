import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Truck, Thermometer, AlertTriangle, Clock, MapPin, X } from 'lucide-react';
import Layout from '@/components/Layout';
import { api } from '@/utils/api';
import { formatDateTime, formatTemperature, formatOrderStatus, getStatusColor } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Order, Vehicle, Alert } from '../../shared/types';

export default function TransportMonitor() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [showAlertModal, setShowAlertModal] = useState<Alert | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [ordersRes, vehiclesRes, alertsRes] = await Promise.all([
          api.get<Order[]>('/api/orders?status=in_transit'),
          api.get<Vehicle[]>('/api/inventory/vehicles'),
          api.get<Alert[]>('/api/alerts?acknowledged=false'),
        ]);
        setOrders(await ordersRes.json());
        setVehicles(await vehiclesRes.json());
        setAlerts(await alertsRes.json());
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const inTransitVehicles = vehicles.filter((v) => v.status === 'in_transit');
  const activeAlerts = alerts.filter((a) => !a.acknowledged);

  const getVehicleOrder = (vehicleId: number) => {
    return orders.find((o) => o.vehicleId === vehicleId);
  };

  const handleAcknowledgeAlert = async (alertId: number) => {
    try {
      await api.patch(`/api/alerts/${alertId}/acknowledge`);
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)));
      setShowAlertModal(null);
    } catch (error) {
      console.error('Failed to acknowledge alert:', error);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">运输监控大屏</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                <Truck className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">在途车辆</p>
                <p className="text-2xl font-bold text-gray-800">{inTransitVehicles.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-cyan-50 rounded-lg flex items-center justify-center">
                <Thermometer className="w-5 h-5 text-cyan-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">正常温控</p>
                <p className="text-2xl font-bold text-gray-800">{inTransitVehicles.length - activeAlerts.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">温度异常</p>
                <p className="text-2xl font-bold text-red-600">{activeAlerts.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">预计今日到达</p>
                <p className="text-2xl font-bold text-gray-800">3</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800">实时地图</h3>
            </div>
            <div className="h-[600px]">
              <MapContainer
                center={[35.8617, 104.1954]}
                zoom={4}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {inTransitVehicles.map((vehicle) => {
                  const order = getVehicleOrder(vehicle.id);
                  const hasAlert = activeAlerts.some((a) => a.orderId === order?.id);
                  const position = vehicle.currentLocation || { lat: 31.2304, lng: 121.4737 };
                  return (
                    <Marker
                      key={vehicle.id}
                      position={[position.lat, position.lng]}
                      eventHandlers={{
                        click: () => setSelectedVehicle(vehicle),
                      }}
                    >
                      <Popup>
                        <div className="text-sm">
                          <p className="font-medium">{vehicle.plateNo}</p>
                          <p className="text-gray-500">{order?.productName}</p>
                          {hasAlert && <p className="text-red-500">有温度异常</p>}
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm">
              <div className="p-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-800">车辆状态</h3>
              </div>
              <div className="divide-y divide-gray-100 max-h-[300px] overflow-y-auto">
                {inTransitVehicles.map((vehicle) => {
                  const order = getVehicleOrder(vehicle.id);
                  const hasAlert = activeAlerts.some((a) => a.orderId === order?.id);
                  return (
                    <div
                      key={vehicle.id}
                      onClick={() => navigate(`/transport/${vehicle.id}`)}
                      className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Truck className="w-4 h-4 text-gray-400" />
                          <span className="font-medium text-gray-800">{vehicle.plateNo}</span>
                        </div>
                        {hasAlert && (
                          <AlertTriangle className="w-4 h-4 text-red-500" />
                        )}
                      </div>
                      {order && (
                        <>
                          <p className="text-sm text-gray-500 mb-1">{order.productName}</p>
                          <div className="flex items-center gap-2 text-sm">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            <span className="text-gray-500">{order.origin} → {order.destination}</span>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm">
              <div className="p-4 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-800">实时告警</h3>
                  {activeAlerts.length > 0 && (
                    <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  )}
                </div>
              </div>
              <div className="divide-y divide-gray-100 max-h-[300px] overflow-y-auto">
                {activeAlerts.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">暂无告警</div>
                ) : (
                  activeAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      onClick={() => setShowAlertModal(alert)}
                      className={cn(
                        'p-4 cursor-pointer transition-colors border-l-4',
                        alert.severity === 'danger'
                          ? 'border-red-500 hover:bg-red-50'
                          : 'border-yellow-500 hover:bg-yellow-50'
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <AlertTriangle className={cn(
                          'w-4 h-4 mt-0.5 flex-shrink-0',
                          alert.severity === 'danger' ? 'text-red-500' : 'text-yellow-500'
                        )} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">{alert.orderNo}</p>
                          <p className="text-sm text-gray-600 line-clamp-2">{alert.message}</p>
                          <p className="text-xs text-gray-400 mt-1">{formatDateTime(alert.createdAt)}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {showAlertModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl w-full max-w-md mx-4 overflow-hidden">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800">告警详情</h3>
                <button onClick={() => setShowAlertModal(null)} className="p-1 hover:bg-gray-100 rounded">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6">
                <div className={cn(
                  'p-4 rounded-xl mb-4',
                  showAlertModal.severity === 'danger' ? 'bg-red-50 border border-red-200' : 'bg-yellow-50 border border-yellow-200'
                )}>
                  <p className="font-medium text-gray-800 mb-2">{showAlertModal.orderNo}</p>
                  <p className="text-gray-700">{showAlertModal.message}</p>
                  {showAlertModal.temperature && (
                    <p className="text-sm text-gray-500 mt-2">
                      当前温度: {formatTemperature(showAlertModal.temperature)}
                    </p>
                  )}
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowAlertModal(null)}
                    className="flex-1 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    稍后处理
                  </button>
                  <button
                    onClick={() => handleAcknowledgeAlert(showAlertModal.id)}
                    className="flex-1 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors"
                  >
                    确认收到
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
