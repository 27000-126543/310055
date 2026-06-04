import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, User, Package, GripVertical, CheckCircle, AlertCircle } from 'lucide-react';
import Layout from '@/components/Layout';
import { api } from '@/utils/api';
import { formatDateTime, formatMoney, formatOrderStatus, getStatusColor } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Order, Vehicle, Driver } from '../../shared/types';

export default function DispatchCenter() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [draggedOrder, setDraggedOrder] = useState<Order | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [ordersRes, vehiclesRes, driversRes] = await Promise.all([
          api.get<Order[]>('/api/orders?status=outbound,assigned'),
          api.get<Vehicle[]>('/api/inventory/vehicles'),
          api.get<Driver[]>('/api/inventory/drivers'),
        ]);
        setOrders(await ordersRes.json());
        setVehicles(await vehiclesRes.json());
        setDrivers(await driversRes.json());
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const pendingOrders = orders.filter((o) => o.status === 'outbound');
  const assignedOrders = orders.filter((o) => o.status === 'assigned');
  const availableVehicles = vehicles.filter((v) => v.status === 'idle');
  const availableDrivers = drivers.filter((d) => d.status === 'idle');

  const handleDragStart = (order: Order) => {
    setDraggedOrder(order);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (vehicle: Vehicle, driver: Driver) => {
    if (!draggedOrder) return;
    try {
      await api.patch(`/api/orders/${draggedOrder.id}/assign`, {
        vehicleId: vehicle.id,
        driverId: driver.id,
      });
      setOrders((prev) =>
        prev.map((o) =>
          o.id === draggedOrder.id
            ? { ...o, status: 'assigned', vehicleId: vehicle.id, vehiclePlate: vehicle.plateNo, driverId: driver.id, driverName: driver.name }
            : o
        )
      );
    } catch (error) {
      console.error('Failed to assign order:', error);
    } finally {
      setDraggedOrder(null);
    }
  };

  const handleBatchAssign = async () => {
    alert('批量分配功能');
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">调度中心</h1>
          <button
            onClick={handleBatchAssign}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors"
          >
            <CheckCircle className="w-4 h-4" />
            批量分配
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-sm">
            <div className="p-4 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800">待分配订单</h3>
                <span className="px-2 py-1 text-xs font-medium rounded-full bg-orange-100 text-orange-800">
                  {pendingOrders.length} 个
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
              ) : pendingOrders.length === 0 ? (
                <div className="p-8 text-center text-gray-500">暂无待分配订单</div>
              ) : (
                pendingOrders.map((order) => (
                  <div
                    key={order.id}
                    draggable
                    onDragStart={() => handleDragStart(order)}
                    className="p-4 hover:bg-gray-50 cursor-move"
                  >
                    <div className="flex items-start gap-3">
                      <GripVertical className="w-4 h-4 text-gray-400 mt-1" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-medium text-gray-800">{order.orderNo}</p>
                          <span className={cn('px-2 py-1 text-xs font-medium rounded-full', getStatusColor(order.status))}>
                            {formatOrderStatus(order.status)}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 mb-2">{order.productName}</p>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div className="flex items-center gap-1 text-gray-500">
                            <Package className="w-3 h-3" />
                            <span>{order.weight}kg</span>
                          </div>
                          <div className="flex items-center gap-1 text-gray-500">
                            <Truck className="w-3 h-3" />
                            <span>{order.origin} → {order.destination}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm">
            <div className="p-4 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800">可用车辆</h3>
            </div>
            <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
              {availableVehicles.length === 0 ? (
                <div className="p-8 text-center text-gray-500">暂无可用车辆</div>
              ) : (
                availableVehicles.map((vehicle) => (
                  <div
                    key={vehicle.id}
                    onClick={() => setSelectedVehicle(vehicle)}
                    onDragOver={handleDragOver}
                    onDrop={() => {
                      const driver = availableDrivers.find((d) => !d.currentOrderId);
                      if (driver) handleDrop(vehicle, driver);
                    }}
                    className={cn(
                      'p-4 hover:bg-gray-50 cursor-pointer transition-colors',
                      selectedVehicle?.id === vehicle.id && 'bg-cyan-50 border-l-4 border-cyan-500',
                      draggedOrder && 'ring-2 ring-cyan-300 ring-inset'
                    )}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 bg-cyan-50 rounded-lg flex items-center justify-center">
                        <Truck className="w-5 h-5 text-cyan-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{vehicle.plateNo}</p>
                        <p className="text-sm text-gray-500">{vehicle.type} · {vehicle.capacity}吨</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className={cn(
                        'px-2 py-0.5 text-xs rounded-full',
                        vehicle.tempZone === 'frozen' ? 'bg-blue-100 text-blue-800' :
                        vehicle.tempZone === 'refrigerated' ? 'bg-cyan-100 text-cyan-800' :
                        vehicle.tempZone === 'dual' ? 'bg-purple-100 text-purple-800' :
                        'bg-gray-100 text-gray-800'
                      )}>
                        {vehicle.tempZone === 'dual' ? '双温区' : vehicle.tempZone === 'frozen' ? '冷冻' : vehicle.tempZone === 'refrigerated' ? '冷藏' : '常温'}
                      </span>
                      <span className="px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-800">
                        {vehicle.status === 'idle' ? '空闲' : '运输中'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm">
              <div className="p-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-800">可用司机</h3>
              </div>
              <div className="divide-y divide-gray-100 max-h-[280px] overflow-y-auto">
                {availableDrivers.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">暂无可用司机</div>
                ) : (
                  availableDrivers.map((driver) => (
                    <div key={driver.id} className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{driver.name}</p>
                          <p className="text-sm text-gray-500">{driver.phone}</p>
                        </div>
                        <span className="ml-auto px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-800">
                          空闲
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm">
              <div className="p-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-800">已分配订单</h3>
              </div>
              <div className="divide-y divide-gray-100 max-h-[280px] overflow-y-auto">
                {assignedOrders.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">暂无已分配订单</div>
                ) : (
                  assignedOrders.map((order) => (
                    <div key={order.id} className="p-4 hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/orders/${order.id}`)}>
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium text-gray-800">{order.orderNo}</p>
                        <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                          {formatOrderStatus(order.status)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mb-1">{order.vehiclePlate} · {order.driverName}</p>
                      <p className="text-sm text-gray-500">{order.origin} → {order.destination}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
