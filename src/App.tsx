import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import ProtectedRoute from '@/components/ProtectedRoute';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import OrderList from '@/pages/OrderList';
import OrderDetail from '@/pages/OrderDetail';
import OrderNew from '@/pages/OrderNew';
import WarehouseInventory from '@/pages/WarehouseInventory';
import WarehousePicking from '@/pages/WarehousePicking';
import WarehouseOutbound from '@/pages/WarehouseOutbound';
import WarehouseReport from '@/pages/WarehouseReport';
import DispatchCenter from '@/pages/DispatchCenter';
import TransportMonitor from '@/pages/TransportMonitor';
import TransportMonitorDetail from '@/pages/TransportMonitorDetail';
import DriverTasks from '@/pages/DriverTasks';
import FinanceSettlement from '@/pages/FinanceSettlement';
import FinanceCompensation from '@/pages/FinanceCompensation';
import FinanceReports from '@/pages/FinanceReports';
import ComplaintsList from '@/pages/ComplaintsList';
import ComplaintsNew from '@/pages/ComplaintsNew';
import MessagesCenter from '@/pages/MessagesCenter';
import Profile from '@/pages/Profile';
import { useAuthStore } from '@/store/auth';
import type { UserRole } from '../shared/types';

function AppRoutes() {
  const { user } = useAuthStore();

  const getDefaultRoute = (role?: UserRole) => {
    if (!role) return '/login';
    switch (role) {
      case 'customer':
        return '/orders';
      case 'dispatcher':
        return '/dispatch';
      case 'warehouse':
        return '/warehouse/picking';
      case 'driver':
        return '/driver/tasks';
      case 'finance':
        return '/finance/reports';
      default:
        return '/dashboard';
    }
  };

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to={getDefaultRoute(user?.role)} replace />} />
        
        <Route path="dashboard" element={<Dashboard />} />
        
        <Route path="orders">
          <Route index element={
            <ProtectedRoute requiredRoles={['customer', 'dispatcher', 'finance']}>
              <OrderList />
            </ProtectedRoute>
          } />
          <Route path="new" element={
            <ProtectedRoute requiredRoles={['customer']}>
              <OrderNew />
            </ProtectedRoute>
          } />
          <Route path=":id" element={
            <ProtectedRoute requiredRoles={['customer', 'dispatcher', 'warehouse', 'driver', 'finance']}>
              <OrderDetail />
            </ProtectedRoute>
          } />
        </Route>
        
        <Route path="warehouse">
          <Route path="inventory" element={
            <ProtectedRoute requiredRoles={['warehouse']}>
              <WarehouseInventory />
            </ProtectedRoute>
          } />
          <Route path="picking" element={
            <ProtectedRoute requiredRoles={['warehouse']}>
              <WarehousePicking />
            </ProtectedRoute>
          } />
          <Route path="outbound" element={
            <ProtectedRoute requiredRoles={['warehouse']}>
              <WarehouseOutbound />
            </ProtectedRoute>
          } />
          <Route path="report" element={
            <ProtectedRoute requiredRoles={['warehouse']}>
              <WarehouseReport />
            </ProtectedRoute>
          } />
        </Route>
        
        <Route path="dispatch" element={
          <ProtectedRoute requiredRoles={['dispatcher']}>
            <DispatchCenter />
          </ProtectedRoute>
        } />
        
        <Route path="monitor">
          <Route index element={
            <ProtectedRoute requiredRoles={['dispatcher', 'customer']}>
              <TransportMonitor />
            </ProtectedRoute>
          } />
          <Route path=":orderId" element={
            <ProtectedRoute requiredRoles={['dispatcher', 'customer', 'driver']}>
              <TransportMonitorDetail />
            </ProtectedRoute>
          } />
        </Route>
        
        <Route path="driver">
          <Route path="tasks" element={
            <ProtectedRoute requiredRoles={['driver']}>
              <DriverTasks />
            </ProtectedRoute>
          } />
        </Route>
        
        <Route path="finance">
          <Route path="settlement" element={
            <ProtectedRoute requiredRoles={['finance']}>
              <FinanceSettlement />
            </ProtectedRoute>
          } />
          <Route path="compensation" element={
            <ProtectedRoute requiredRoles={['finance']}>
              <FinanceCompensation />
            </ProtectedRoute>
          } />
          <Route path="reports" element={
            <ProtectedRoute requiredRoles={['finance', 'dispatcher']}>
              <FinanceReports />
            </ProtectedRoute>
          } />
        </Route>
        
        <Route path="complaints">
          <Route index element={
            <ProtectedRoute requiredRoles={['customer', 'finance']}>
              <ComplaintsList />
            </ProtectedRoute>
          } />
          <Route path="new" element={
            <ProtectedRoute requiredRoles={['customer']}>
              <ComplaintsNew />
            </ProtectedRoute>
          } />
        </Route>
        
        <Route path="messages" element={
          <ProtectedRoute requiredRoles={['customer', 'dispatcher', 'warehouse', 'driver', 'finance']}>
            <MessagesCenter />
          </ProtectedRoute>
        } />
        
        <Route path="profile" element={
          <ProtectedRoute requiredRoles={['customer', 'dispatcher', 'warehouse', 'driver', 'finance']}>
            <Profile />
          </ProtectedRoute>
        } />
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}
