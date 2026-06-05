import { useState, useEffect, useMemo } from 'react';
import { Truck, Users, MapPin, Clock, Package, CheckCircle, X, Search, Filter } from 'lucide-react';
import { api } from '@/utils/api';
import { formatDateTime, formatMoney, formatOrderStatus, getStatusColor } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Order, Driver, Vehicle } from '../../shared/types';

type Tab = 'orders' | 'drivers' | 'vehicles';

export default function DispatchCenter() {
  const [activeTab, setActiveTab] = useState<Tab>('orders');
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assigningOrder, setAssigningOrder] = useState<Order | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ordersRes, driversRes, vehiclesRes] = await Promise.all([
        api.get<Order[]>('/api/orders?status=confirmed'),
        api.get<Driver[]>('/api/dispatch/drivers'),
        api.get<Vehicle[]>('/api/dispatch/vehicles'),
      ]);
      const ordersData = await ordersRes.json() || [];
      const driversData = await driversRes.json() || [];
      const vehiclesData = await vehiclesRes.json() || [];
      setOrders(ordersData);
      setDrivers(driversData);
      setVehicles(vehiclesData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      alert('加载数据失败，请稍后重试');
      setOrders([]);
      setDrivers([]);
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const availableDrivers = drivers.filter((d) => d.status === 'idle' || d.status === 'available');
  const availableVehicles = vehicles.filter((v) => v.status === 'idle' || v.status === 'available');

  const stats = useMemo(() => ({
    pendingOrders: orders.length,
    availableDrivers: availableDrivers.length,
    availableVehicles: availableVehicles.length,
    inTransit: orders.length,
  }), [orders, availableDrivers, availableVehicles]);

  const filteredOrders = orders.filter(order => 
    !searchQuery || 
    order.orderNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.destination.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDrivers = drivers.filter(driver =>
    !searchQuery ||
    driver.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    driver.phone.includes(searchQuery)
  );

  const filteredVehicles = vehicles.filter(vehicle =>
    !searchQuery ||
    (vehicle.plateNumber || vehicle.plateNo || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    vehicle.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAssign = (order: Order) => {
    setAssigningOrder(order);
    setSelectedDriver(null);
    setSelectedVehicle(null);
    setShowAssignModal(true);
  };

  const handleConfirmAssign = async () => {
    if (!assigningOrder || !selectedDriver || !selectedVehicle || submitting) return;
    setSubmitting(true);
    try {
      await api.put(`/api/orders/${assigningOrder.id}/assign`, {
        driverId: selectedDriver.id,
        vehicleId: selectedVehicle.id,
      });
      setOrders((prev) => prev.filter((o) => o.id !== assigningOrder.id));
      setDrivers((prev) =>
        prev.map((d) => (d.id === selectedDriver.id ? { ...d, status: 'on_duty' as const } : d))
      );
      setVehicles((prev) =>
        prev.map((v) => (v.id === selectedVehicle.id ? { ...v, status: 'in_transit' as const } : v))
      );
      setShowAssignModal(false);
      setAssigningOrder(null);
      alert('分配成功');
    } catch (error) {
      console.error('Failed to assign:', error);
      alert('分配失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBatchAssign = () => {
    alert('智能调度功能开发中...');
  };

  const tabs = [
    { id: 'orders' as Tab, label: '待分配订单', count: orders.length, icon: Package },
    { id: 'drivers' as Tab, label: '司机管理', count: drivers.length, icon: Users },
    { id: 'vehicles' as Tab, label: '车辆管理', count: vehicles.length, icon: Truck },
  ];

  return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">调度中心</h1>
          <button
            onClick={fetchData}
            className="px-4 py-2 text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
          >
            刷新
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                <Package className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">待分配订单</p>
                <p className="text-xl font-bold text-gray-800">{stats.pendingOrders}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <Users className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">可用司机</p>
                <p className="text-xl font-bold text-gray-800">{stats.availableDrivers}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Truck className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">可用车辆</p>
                <p className="text-xl font-bold text-gray-800">{stats.availableVehicles}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-cyan-100 flex items-center justify-center">
                <Clock className="w-5 h-5 text-cyan-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">运输中</p>
                <p className="text-xl font-bold text-gray-800">{stats.inTransit}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm">
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            <div className="flex gap-2">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors',
                    activeTab === tab.id
                      ? 'bg-cyan-500 text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  )}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                  <span
                    className={cn(
                      'px-2 py-0.5 text-xs rounded-full',
                      activeTab === tab.id ? 'bg-white/20' : 'bg-gray-200'
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                />
              </div>
              {activeTab === 'orders' && (
                <button
                  onClick={handleBatchAssign}
                  className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-lg font-medium hover:opacity-90 transition-opacity flex items-center gap-2"
                >
                  <Filter className="w-4 h-4" />
                  智能调度
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="p-8">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="animate-pulse mb-4">
                  <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-48" />
                </div>
              ))}
            </div>
          ) : activeTab === 'orders' ? (
            <div className="divide-y divide-gray-100">
              {filteredOrders.length === 0 ? (
                <div className="p-8 text-center text-gray-500">暂无待分配订单</div>
              ) : (
                filteredOrders.map((order) => (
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
                    <div className="grid grid-cols-4 gap-4 mb-4 text-sm">
                      <div>
                        <p className="text-gray-500">运输路线</p>
                        <p className="font-medium text-gray-800 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {order.origin} → {order.destination}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500">重量/体积</p>
                        <p className="font-medium text-gray-800">{order.weight}kg / {order.volume}m³</p>
                      </div>
                      <div>
                        <p className="text-gray-500">温控要求</p>
                        <p className="font-medium text-gray-800">
                          {order.temperatureRequirement.minTemp}°C ~ {order.temperatureRequirement.maxTemp}°C
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500">预估运费</p>
                        <p className="font-medium text-cyan-600">{formatMoney(order.estimatedCost ?? order.freight)}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleAssign(order)}
                      className="px-4 py-2 bg-cyan-500 text-white rounded-lg font-medium hover:bg-cyan-600 transition-colors flex items-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4" />
                      分配订单
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : activeTab === 'drivers' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
              {filteredDrivers.length === 0 ? (
                <div className="col-span-full p-8 text-center text-gray-500">暂无司机数据</div>
              ) : (
                filteredDrivers.map((driver) => (
                  <div key={driver.id} className="border border-gray-100 rounded-xl p-4 hover:border-cyan-200 transition-colors">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-lg">
                        {driver.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{driver.name}</p>
                        <p className="text-sm text-gray-500">{driver.phone}</p>
                      </div>
                      <span
                        className={cn(
                          'ml-auto px-2 py-1 text-xs font-medium rounded-full',
                          driver.status === 'available' || driver.status === 'idle'
                            ? 'bg-green-100 text-green-800'
                            : driver.status === 'on_duty'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-800'
                        )}
                      >
                        {driver.status === 'available' || driver.status === 'idle' ? '空闲' : driver.status === 'on_duty' ? '运输中' : '休息'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <p className="text-gray-500">驾照</p>
                        <p className="font-medium text-gray-800">{driver.licenseType || driver.licenseNo || '-'}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">评分</p>
                        <p className="font-medium text-yellow-600">★ {driver.rating?.toFixed(1) || '5.0'}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">总运单</p>
                        <p className="font-medium text-gray-800">{driver.totalOrders || 0}单</p>
                      </div>
                      <div>
                        <p className="text-gray-500">所属车队</p>
                        <p className="font-medium text-gray-800">{driver.fleet || '-'}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
              {filteredVehicles.length === 0 ? (
                <div className="col-span-full p-8 text-center text-gray-500">暂无车辆数据</div>
              ) : (
                filteredVehicles.map((vehicle) => (
                  <div key={vehicle.id} className="border border-gray-100 rounded-xl p-4 hover:border-cyan-200 transition-colors">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-medium text-gray-800">{vehicle.plateNumber || vehicle.plateNo}</p>
                        <p className="text-sm text-gray-500">{vehicle.type}</p>
                      </div>
                      <span
                        className={cn(
                          'px-2 py-1 text-xs font-medium rounded-full',
                          vehicle.status === 'available' || vehicle.status === 'idle'
                            ? 'bg-green-100 text-green-800'
                            : vehicle.status === 'in_use' || vehicle.status === 'in_transit'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-orange-100 text-orange-800'
                        )}
                      >
                        {vehicle.status === 'available' || vehicle.status === 'idle' ? '空闲' : vehicle.status === 'in_use' || vehicle.status === 'in_transit' ? '使用中' : '维护中'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <p className="text-gray-500">载重</p>
                        <p className="font-medium text-gray-800">{vehicle.payload || vehicle.capacity}吨</p>
                      </div>
                      <div>
                        <p className="text-gray-500">容积</p>
                        <p className="font-medium text-gray-800">{vehicle.volume || '-'}m³</p>
                      </div>
                      <div>
                        <p className="text-gray-500">温区</p>
                        <p className="font-medium text-gray-800">{vehicle.tempRange || vehicle.tempZone || '-'}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">里程</p>
                        <p className="font-medium text-gray-800">{(vehicle.mileage || 0).toLocaleString()}km</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {showAssignModal && assigningOrder && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl w-full max-w-2xl mx-4 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800">分配订单</h3>
                <button
                  onClick={() => setShowAssignModal(false)}
                  className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-sm text-gray-500 mb-1">订单信息</p>
                  <p className="font-medium text-gray-800">
                    {assigningOrder.orderNo} - {assigningOrder.productName}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    {assigningOrder.origin} → {assigningOrder.destination} | {assigningOrder.weight}kg
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">选择司机</label>
                  <div className="grid grid-cols-2 gap-3">
                    {availableDrivers.length === 0 ? (
                      <div className="col-span-2 p-4 text-center text-gray-500 text-sm bg-gray-50 rounded-lg">
                        暂无可用司机
                      </div>
                    ) : (
                      availableDrivers.map((driver) => (
                        <button
                          key={driver.id}
                          onClick={() => setSelectedDriver(driver)}
                          className={cn(
                            'p-3 rounded-lg border-2 text-left transition-all',
                            selectedDriver?.id === driver.id
                              ? 'border-cyan-500 bg-cyan-50'
                              : 'border-gray-200 hover:border-cyan-300'
                          )}
                        >
                          <p className="font-medium text-gray-800">{driver.name}</p>
                          <p className="text-sm text-gray-500">{driver.phone}</p>
                          <p className="text-xs text-gray-400 mt-1">驾照: {driver.licenseType || driver.licenseNo || '-'} | 评分: {driver.rating?.toFixed(1) || '5.0'}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">选择车辆</label>
                  <div className="grid grid-cols-2 gap-3">
                    {availableVehicles.length === 0 ? (
                      <div className="col-span-2 p-4 text-center text-gray-500 text-sm bg-gray-50 rounded-lg">
                        暂无可用车辆
                      </div>
                    ) : (
                      availableVehicles.map((vehicle) => (
                        <button
                          key={vehicle.id}
                          onClick={() => setSelectedVehicle(vehicle)}
                          className={cn(
                            'p-3 rounded-lg border-2 text-left transition-all',
                            selectedVehicle?.id === vehicle.id
                              ? 'border-cyan-500 bg-cyan-50'
                              : 'border-gray-200 hover:border-cyan-300'
                          )}
                        >
                          <p className="font-medium text-gray-800">{vehicle.plateNumber || vehicle.plateNo}</p>
                          <p className="text-sm text-gray-500">{vehicle.type}</p>
                          <p className="text-xs text-gray-400 mt-1">
                            载重: {vehicle.payload || vehicle.capacity}吨 | 温区: {vehicle.tempRange || vehicle.tempZone || '-'}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setShowAssignModal(false)}
                    className="flex-1 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleConfirmAssign}
                    disabled={!selectedDriver || !selectedVehicle || submitting}
                    className={cn(
                      'flex-1 py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2',
                      selectedDriver && selectedVehicle && !submitting
                        ? 'bg-cyan-500 text-white hover:bg-cyan-600'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    )}
                  >
                    <CheckCircle className="w-4 h-4" />
                    {submitting ? '分配中...' : '确认分配'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
  );
}
