import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Thermometer,
  Bell,
  Truck,
  Warehouse,
  DollarSign,
  Users,
  FileText,
  Menu,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '../../store/auth';
import { useUIStore } from '../../store/ui';
import type { UserRole } from '../../../shared/types';

interface MenuItem {
  path: string;
  label: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const menuItems: MenuItem[] = [
  { path: '/', label: '仪表盘', icon: LayoutDashboard, roles: ['customer', 'dispatcher', 'warehouse', 'driver', 'finance'] },
  { path: '/orders', label: '订单管理', icon: Package, roles: ['customer', 'dispatcher', 'warehouse', 'driver', 'finance'] },
  { path: '/temperature', label: '温度监控', icon: Thermometer, roles: ['dispatcher', 'warehouse', 'driver'] },
  { path: '/alerts', label: '告警管理', icon: Bell, roles: ['dispatcher', 'warehouse', 'driver', 'finance'] },
  { path: '/dispatch', label: '调度中心', icon: Truck, roles: ['dispatcher'] },
  { path: '/inventory', label: '库存管理', icon: Warehouse, roles: ['warehouse'] },
  { path: '/finance', label: '财务管理', icon: DollarSign, roles: ['finance'] },
  { path: '/complaints', label: '投诉处理', icon: FileText, roles: ['customer', 'dispatcher', 'finance'] },
  { path: '/reports', label: '报表统计', icon: FileText, roles: ['dispatcher', 'finance'] },
  { path: '/users', label: '用户管理', icon: Users, roles: ['dispatcher'] },
];

export default function Sidebar() {
  const user = useAuthStore((state) => state.user);
  const sidebarCollapsed = useUIStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useUIStore((state) => state.toggleSidebar);

  const filteredItems = menuItems.filter((item) => user && item.roles.includes(user.role));

  return (
    <div
      className={cn(
        'flex h-screen flex-col bg-slate-900 text-white transition-all duration-300',
        sidebarCollapsed ? 'w-16' : 'w-64'
      )}
    >
      <div className={cn('flex h-16 items-center border-b border-slate-700 px-4', sidebarCollapsed && 'justify-center')}>
        {!sidebarCollapsed && <span className="text-xl font-bold">冷链物流</span>}
        {sidebarCollapsed && <Menu className="h-6 w-6" />}
      </div>

      <nav className="flex-1 space-y-1 px-2 py-4">
        {filteredItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'flex items-center rounded-lg px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white',
                  sidebarCollapsed && 'justify-center'
                )
              }
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              {!sidebarCollapsed && <span className="ml-3">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <button
        onClick={toggleSidebar}
        className="flex h-12 items-center justify-center border-t border-slate-700 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
      >
        {sidebarCollapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
      </button>
    </div>
  );
}
