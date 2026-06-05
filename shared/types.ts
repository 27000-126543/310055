export type UserRole = 'customer' | 'dispatcher' | 'warehouse' | 'driver' | 'finance';

export interface User {
  id: number;
  username: string;
  name: string;
  role: UserRole;
  phone: string;
  email: string;
  avatar?: string;
  department?: string;
  createdAt: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export type OrderStatus = 
  | 'pending'
  | 'confirmed'
  | 'picking'
  | 'precooling'
  | 'outbound'
  | 'assigned'
  | 'in_transit'
  | 'arrived'
  | 'signed'
  | 'completed'
  | 'cancelled'
  | 'exception';

export type TemperatureType = 'frozen' | 'refrigerated' | 'normal';
export type TransportType = 'refrigerated_truck' | 'container';

export interface TemperatureRequirement {
  type: TemperatureType;
  minTemp: number;
  maxTemp: number;
}

export interface Order {
  id: number;
  orderNo: string;
  customerId: number;
  customerName?: string;
  productType: string;
  productName: string;
  weight: number;
  volume: number;
  quantity: number;
  origin: string;
  destination: string;
  temperatureRequirement: TemperatureRequirement;
  transportType: TransportType | null;
  freight: number;
  estimatedCost?: number;
  status: OrderStatus;
  driverId: number | null;
  driverName?: string;
  vehicleId: number | null;
  vehiclePlate?: string;
  estimatedArrival: string;
  actualArrival: string | null;
  signedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TemperatureReading {
  id: number;
  orderId: number;
  sensorId: string;
  temperature: number;
  location: { lat: number; lng: number };
  timestamp: string;
  isNormal: boolean;
}

export type AlertType = 'temperature_high' | 'temperature_low' | 'delay' | 'other';
export type AlertSeverity = 'warning' | 'danger';

export interface Alert {
  id: number;
  orderId: number;
  orderNo?: string;
  type: AlertType | string;
  severity: AlertSeverity;
  message: string;
  title?: string;
  description?: string;
  temperature?: number;
  threshold?: number;
  location?: { lat: number; lng: number };
  acknowledged: boolean;
  acknowledgedBy?: number;
  acknowledgedAt?: string;
  photoUrl?: string;
  createdAt: string;
}

export interface Inventory {
  id: number;
  productName: string;
  productType: string;
  quantity: number;
  weight: number;
  location: string;
  temperatureZone: TemperatureType;
  expiryDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryReport {
  date: string;
  turnoverRate: number;
  inboundQuantity: number;
  outboundQuantity: number;
  totalValue: number;
  lowStockItems: number;
}

export interface Vehicle {
  id: number;
  plateNo: string;
  plateNumber?: string;
  type: string;
  capacity: number;
  payload?: number;
  volume?: number;
  tempZone: TemperatureType | 'dual';
  tempRange?: string;
  mileage?: number;
  status: 'idle' | 'in_transit' | 'maintenance' | 'available' | 'in_use';
  currentLocation?: { lat: number; lng: number };
  driverId?: number;
  createdAt: string;
}

export interface Driver {
  id: number;
  userId: number;
  name: string;
  licenseNo: string;
  licenseType?: string;
  phone: string;
  status: 'idle' | 'on_duty' | 'rest' | 'available';
  rating?: number;
  totalOrders?: number;
  fleet?: string;
  currentOrderId?: number;
  createdAt: string;
}

export interface Signature {
  id: number;
  orderId: number;
  signatoryName: string;
  signatoryPhone: string;
  signedAt: string;
  signatureImage?: string;
  eSignatureUrl: string;
}

export type ComplaintStatus = 'pending' | 'processing' | 'resolved' | 'rejected';
export type Responsibility = 'transport' | 'warehouse' | 'customer' | 'none';
export type ComplaintType = 'temperature' | 'delay' | 'damage' | 'service' | 'other';

export interface Complaint {
  id: number;
  orderId: number;
  orderNo?: string;
  customerId: number;
  customerName?: string;
  type?: ComplaintType | string;
  title?: string;
  description: string;
  temperatureScreenshot?: string;
  status: ComplaintStatus;
  responsibility: Responsibility | null;
  compensationAmount: number;
  judgmentReason?: string;
  response?: string;
  respondedAt?: string;
  createdAt: string;
}

export interface Settlement {
  id: number;
  orderId: number;
  orderNo?: string;
  driverName?: string;
  origin?: string;
  destination?: string;
  productName?: string;
  amount: number;
  status: 'pending' | 'paid' | 'cancelled' | 'completed';
  settledAt?: string;
  invoiceNo?: string;
  createdAt?: string;
}

export type MessageType = 
  | 'order_created'
  | 'order_assigned'
  | 'outbound_completed'
  | 'temperature_alert'
  | 'delivery_arrived'
  | 'signature_completed'
  | 'complaint_submitted'
  | 'compensation_generated'
  | 'report_generated'
  | 'system_notification';

export interface Message {
  id: number;
  userId: number;
  type: MessageType;
  title: string;
  content: string;
  relatedType?: string;
  relatedId?: number;
  isRead: boolean;
  createdAt: string;
}

export interface MonthlyReport {
  id: number;
  year: number;
  month: number;
  route: string;
  totalOrders: number;
  totalRevenue: number;
  totalCompensation: number;
  onTimeRate: number;
  overTempRate: number;
  generatedAt: string;
}

export interface TransportRecommend {
  transportType: TransportType;
  transportName: string;
  estimatedCost: number;
  estimatedDuration: string;
  capacityMatch: number;
  tempControlAvailable: boolean;
  recommendationScore: number;
  description: string;
}

export interface TemperatureRecord {
  id: number;
  orderId: number;
  temperature: number;
  minTemp: number;
  maxTemp: number;
  timestamp: string;
}

export interface FinanceReport {
  id: number;
  orderNo: string;
  origin: string;
  destination: string;
  revenue: number;
  cost: number;
  profit: number;
  orders: number;
  onTimeDelivery: number;
  date: string;
}

export interface FinanceMonthly {
  month: string;
  revenue: number;
  orders: number;
  cost: number;
  profit: number;
}

export interface DashboardStats {
  todayOrders: number;
  inTransitVehicles: number;
  activeAlerts: number;
  pendingTasks: number;
  monthlyRevenue: number;
  onTimeRate: number;
  overTempRate: number;
  customerSatisfaction: number;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: '待确认',
  confirmed: '已确认',
  picking: '拣货中',
  precooling: '预冷中',
  outbound: '已出库',
  assigned: '已分配',
  in_transit: '运输中',
  arrived: '已到达',
  signed: '已签收',
  completed: '已完成',
  cancelled: '已取消',
  exception: '异常',
};

export const TEMP_TYPE_LABELS: Record<TemperatureType, string> = {
  frozen: '冷冻',
  refrigerated: '冷藏',
  normal: '常温',
};

export const TRANSPORT_TYPE_LABELS: Record<TransportType, string> = {
  refrigerated_truck: '冷藏车',
  container: '冷链集装箱',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  customer: '客户',
  dispatcher: '调度员',
  warehouse: '仓库管理员',
  driver: '司机',
  finance: '财务',
};
