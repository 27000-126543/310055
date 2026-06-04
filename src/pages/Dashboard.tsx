import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Truck,
  AlertTriangle,
  CheckSquare,
  DollarSign,
  Clock,
  Thermometer,
  Plus,
  List,
  MapPin,
  BarChart3,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useAuthStore } from '@/store/auth';
import { api } from '@/utils/api';
import { formatMoney } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { DashboardStats, Order, Alert, UserRole } from '../../shared/types';

const orderTrendData = [
  { name: '周一', 订单: 24, 完成: 20 },
  { name: '周二', 订单: 28, 完成: 25 },
  { name: '周三', 订单: 32, 完成: 30 },
  { name: '周四', 订单: 35, 完成: 32 },
  { name: '周五', 订单: 38, 完成: 35 },
  { name: '周六', 订单: 25, 完成: 23 },
  { name: '周日', 订单: 20, 完成: 18 },
];

const tempAlertData = [
  { name: '超高温', value: 45, color: '#ef4444' },
  { name: '超低温', value: 30, color: '#3b82f6' },
  { name: '波动异常', value: 25, color: '#f59e0b' },
];

const roleBasedCards: Record<UserRole, Array<{
  key: keyof DashboardStats;
  label: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
}>> = {
  customer: [
    { key: 'todayOrders', label: '今日订单', icon: Package, color: 'text-blue-600', bgColor: 'bg-blue-50' },
    { key: 'inTransitVehicles', label: '在途车辆', icon: Truck, color: 'text-orange-600', bgColor: 'bg-orange-50' },
    { key: 'activeAlerts', label: '超温告警', icon: AlertTriangle, color: 'text-red-600', bgColor: 'bg-red-50' },
    { key: 'monthlyRevenue', label: '月度运费', icon: DollarSign, color: 'text-green-600', bgColor: 'bg-green-50' },
  ],
  dispatcher: [
    { key: 'todayOrders', label: '今日订单', icon: Package, color: 'text-blue-600', bgColor: 'bg-blue-50' },
    { key: 'inTransitVehicles', label: '在途车辆', icon: Truck, color: 'text-orange-600', bgColor: 'bg-orange-50' },
    { key: 'activeAlerts', label: '超温告警', icon: AlertTriangle, color: 'text-red-600', bgColor: 'bg-red-50' },
    { key: 'pendingTasks', label: '待分配', icon: CheckSquare, color: 'text-purple-600', bgColor: 'bg-purple-50' },
  ],
  warehouse: [
    { key: 'todayOrders', label: '今日入库', icon: Package, color: 'text-blue-600', bgColor: 'bg-blue-50' },
    { key: 'pendingTasks', label: '待拣货', icon: CheckSquare, color: 'text-purple-600', bgColor: 'bg-purple-50' },
    { key: 'activeAlerts', label: '库存预警', icon: AlertTriangle, color: 'text-red-600', bgColor: 'bg-red-50' },
    { key: 'onTimeRate', label: '出库准时率', icon: Clock, color: 'text-green-600', bgColor: 'bg-green-50' },
  ],
  driver: [
    { key: 'todayOrders', label: '今日任务', icon: Package, color: 'text-blue-600', bgColor: 'bg-blue-50' },
    { key: 'inTransitVehicles', label: '在途时长', icon: Truck, color: 'text-orange-600', bgColor: 'bg-orange-50' },
    { key: 'activeAlerts', label: '异常提醒', icon: AlertTriangle, color: 'text-red-600', bgColor: 'bg-red-50' },
    { key: 'onTimeRate', label: '准时率', icon: Clock, color: 'text-green-600', bgColor: 'bg-green-50' },
  ],
  finance: [
    { key: 'monthlyRevenue', label: '本月收入', icon: DollarSign, color: 'text-green-600', bgColor: 'bg-green-50' },
    { key: 'pendingTasks', label: '待结算', icon: CheckSquare, color: 'text-purple-600', bgColor: 'bg-purple-50' },
    { key: 'activeAlerts', label: '待赔付', icon: AlertTriangle, color: 'text-red-600', bgColor: 'bg-red-50' },
    { key: 'customerSatisfaction', label: '客户满意度', icon: BarChart3, color: 'text-cyan-600', bgColor: 'bg-cyan-50' },
  ],
};

const roleBasedQuickActions: Record<UserRole, Array<{ label: string; icon: React.ElementType; path: string }>> = {
  customer: [
    { label: '创建订单', icon: Plus, path: '/orders/new' },
    { label: '我的订单', icon: List, path: '/orders' },
    { label: '投诉建议', icon: AlertTriangle, path: '/complaints' },
  ],
  dispatcher: [
    { label: '调度中心', icon: Truck, path: '/dispatch' },
    { label: '运输监控', icon: MapPin, path: '/monitor' },
    { label: '订单列表', icon: List, path: '/orders' },
  ],
  warehouse: [
    { label: '库存管理', icon: Package, path: '/warehouse/inventory' },
    { label: '拣货任务', icon: CheckSquare, path: '/warehouse/picking' },
    { label: '出库操作', icon: Truck, path: '/warehouse/outbound' },
  ],
  driver: [
    { label: '我的任务', icon: List, path: '/driver/tasks' },
    { label: '异常上报', icon: AlertTriangle, path: '/driver/tasks' },
  ],
  finance: [
    { label: '运费结算', icon: DollarSign, path: '/finance/settlement' },
    { label: '赔付管理', icon: AlertTriangle, path: '/finance/compensation' },
    { label: '财务报表', icon: BarChart3, path: '/finance/reports' },
  ],
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ordersRes, alertsRes] = await Promise.all([
          api.get<Order[]>('/api/orders?limit=5'),
          api.get<Alert[]>('/api/alerts?limit=5'),
        ]);
        setRecentOrders(await ordersRes.json() || []);
        setAlerts(await alertsRes.json() || []);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
        setRecentOrders([]);
        setAlerts([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (!user) return null;

  const cards = roleBasedCards[user.role];
  const quickActions = roleBasedQuickActions[user.role];

  const formatValue = (key: keyof DashboardStats, value: number): string => {
    if (key === 'monthlyRevenue') return formatMoney(value);
    if (key === 'onTimeRate' || key === 'overTempRate' || key === 'customerSatisfaction') {
      return `${value}%`;
    }
    return value.toString();
  };

  const mockStats: DashboardStats = {
    todayOrders: 12,
    inTransitVehicles: 8,
    activeAlerts: 3,
    pendingTasks: 5,
    monthlyRevenue: 128500,
    onTimeRate: 95.2,
    overTempRate: 2.3,
    customerSatisfaction: 98.5,
  };

  const displayStats = stats || mockStats;

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">欢迎回来，{user.name}</h1>
          <p className="text-gray-500 mt-1">
            {new Date().toLocaleDateString('zh-CN', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              weekday: 'long',
            })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card p-6 animate-pulse">
                <div className="h-10 w-10 bg-neutral-200 rounded-lg mb-4" />
                <div className="h-4 bg-neutral-200 rounded w-20 mb-2" />
                <div className="h-8 bg-neutral-200 rounded w-24" />
              </div>
            ))
          : cards.map(({ key, label, icon: Icon, color, bgColor }) => (
              <div key={key} className="card-hover p-6">
                <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center mb-4', bgColor)}>
                  <Icon className={cn('w-5 h-5', color)} />
                </div>
                <p className="text-sm text-neutral-500 mb-1">{label}</p>
                <p className="text-2xl font-bold text-neutral-800">{formatValue(key, displayStats[key])}</p>
              </div>
            ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <h3 className="text-lg font-semibold text-neutral-800 mb-4">近7天订单趋势</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={orderTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                />
                <Line type="monotone" dataKey="订单" stroke="#165DFF" strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="完成" stroke="#00B42A" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-semibold text-neutral-800 mb-4">温度异常统计</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={tempAlertData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {tempAlertData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 mt-2">
            {tempAlertData.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-sm text-neutral-600">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <div className="p-6 border-b border-neutral-100">
            <h3 className="text-lg font-semibold text-neutral-800">最近订单</h3>
          </div>
          <div className="divide-y divide-neutral-100">
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="p-4 animate-pulse">
                    <div className="h-4 bg-neutral-200 rounded w-32 mb-2" />
                    <div className="h-3 bg-neutral-200 rounded w-24" />
                  </div>
                ))
              : recentOrders.slice(0, 5).map((order) => (
                  <div
                    key={order.id}
                    className="p-4 hover:bg-neutral-50 cursor-pointer transition-colors"
                    onClick={() => navigate(`/orders/${order.id}`)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-neutral-800">{order.orderNo}</p>
                        <p className="text-sm text-neutral-500">
                          {order.origin} → {order.destination}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-neutral-800">{formatMoney(order.freight)}</p>
                        <p className="text-sm text-neutral-500">{order.productName}</p>
                      </div>
                    </div>
                  </div>
                ))}
          </div>
        </div>

        <div className="card">
          <div className="p-6 border-b border-neutral-100">
            <h3 className="text-lg font-semibold text-neutral-800">快捷操作</h3>
          </div>
          <div className="p-4 space-y-2">
            {quickActions.map(({ label, icon: Icon, path }) => (
              <button
                key={label}
                onClick={() => navigate(path)}
                className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-neutral-50 transition-colors text-left"
              >
                <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-primary-600" />
                </div>
                <span className="font-medium text-neutral-700">{label}</span>
              </button>
            ))}
          </div>

          <div className="p-4 border-t border-neutral-100">
            <h4 className="font-medium text-neutral-800 mb-3">实时告警</h4>
            <div className="space-y-2">
              {alerts && alerts.length > 0 ? (
                alerts.slice(0, 3).map((alert) => (
                  <div
                    key={alert.id}
                    className={cn(
                      'p-3 rounded-lg border-l-4',
                      alert.severity === 'danger'
                        ? 'border-danger-500 bg-danger-50'
                        : 'border-warning-500 bg-warning-50'
                    )}
                  >
                    <div className="flex items-start gap-2">
                      <Thermometer
                        className={cn(
                          'w-4 h-4 mt-0.5 flex-shrink-0',
                          alert.severity === 'danger' ? 'text-danger-500' : 'text-warning-500'
                        )}
                      />
                      <p className="text-sm text-neutral-700 line-clamp-2">{alert.message}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-neutral-400 text-center py-4">暂无告警</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
