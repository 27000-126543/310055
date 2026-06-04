import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  User,
  Order,
  TemperatureReading,
  Alert,
  Inventory,
  Vehicle,
  Driver,
  Signature,
  Complaint,
  Settlement,
  Message,
  MonthlyReport,
} from '../../shared/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'database.json');

interface Database {
  users: User[];
  orders: Order[];
  temperatureReadings: TemperatureReading[];
  alerts: Alert[];
  inventory: Inventory[];
  vehicles: Vehicle[];
  drivers: Driver[];
  signatures: Signature[];
  complaints: Complaint[];
  settlements: Settlement[];
  messages: Message[];
  monthlyReports: MonthlyReport[];
  nextIds: {
    users: number;
    orders: number;
    temperatureReadings: number;
    alerts: number;
    inventory: number;
    vehicles: number;
    drivers: number;
    signatures: number;
    complaints: number;
    settlements: number;
    messages: number;
    monthlyReports: number;
  };
}

const defaultDatabase: Database = {
  users: [],
  orders: [],
  temperatureReadings: [],
  alerts: [],
  inventory: [],
  vehicles: [],
  drivers: [],
  signatures: [],
  complaints: [],
  settlements: [],
  messages: [],
  monthlyReports: [],
  nextIds: {
    users: 1,
    orders: 1,
    temperatureReadings: 1,
    alerts: 1,
    inventory: 1,
    vehicles: 1,
    drivers: 1,
    signatures: 1,
    complaints: 1,
    settlements: 1,
    messages: 1,
    monthlyReports: 1,
  },
};

let db: Database;

function loadDatabase(): Database {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    return JSON.parse(JSON.stringify(defaultDatabase));
  }
  try {
    const data = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return JSON.parse(JSON.stringify(defaultDatabase));
  }
}

function saveDatabase() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

export function initDatabase() {
  db = loadDatabase();
}

export function getNextId(table: keyof Database['nextIds']): number {
  const id = db.nextIds[table];
  db.nextIds[table]++;
  saveDatabase();
  return id;
}

export function getUsers(): User[] {
  return [...db.users];
}

export function getUserById(id: number): User | undefined {
  return db.users.find((u) => u.id === id);
}

export function getUserByUsername(username: string): User | undefined {
  return db.users.find((u) => u.username === username);
}

export function addUser(user: Omit<User, 'id' | 'createdAt'> & { passwordHash: string }): User & { passwordHash: string } {
  const newUser = {
    ...user,
    id: getNextId('users'),
    createdAt: new Date().toISOString(),
  };
  db.users.push(newUser);
  saveDatabase();
  return newUser;
}

export function getOrders(): Order[] {
  return [...db.orders];
}

export function getOrderById(id: number): Order | undefined {
  return db.orders.find((o) => o.id === id);
}

export function getOrdersByCustomerId(customerId: number): Order[] {
  return db.orders.filter((o) => o.customerId === customerId);
}

export function getOrdersByDriverId(driverId: number): Order[] {
  return db.orders.filter((o) => o.driverId === driverId);
}

export function getOrdersByStatus(status: Order['status']): Order[] {
  return db.orders.filter((o) => o.status === status);
}

export function addOrder(order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Order {
  const newOrder = {
    ...order,
    id: getNextId('orders'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.orders.push(newOrder);
  saveDatabase();
  return newOrder;
}

export function updateOrder(id: number, updates: Partial<Order>): Order | undefined {
  const index = db.orders.findIndex((o) => o.id === id);
  if (index === -1) return undefined;
  db.orders[index] = {
    ...db.orders[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  saveDatabase();
  return db.orders[index];
}

export function getTemperatureReadings(): TemperatureReading[] {
  return [...db.temperatureReadings];
}

export function getTemperatureReadingsByOrderId(orderId: number): TemperatureReading[] {
  return db.temperatureReadings.filter((t) => t.orderId === orderId);
}

export function addTemperatureReading(reading: Omit<TemperatureReading, 'id'>): TemperatureReading {
  const newReading = {
    ...reading,
    id: getNextId('temperatureReadings'),
  };
  db.temperatureReadings.push(newReading);
  saveDatabase();
  return newReading;
}

export function getAlerts(): Alert[] {
  return [...db.alerts];
}

export function getAlertById(id: number): Alert | undefined {
  return db.alerts.find((a) => a.id === id);
}

export function getAlertsByOrderId(orderId: number): Alert[] {
  return db.alerts.filter((a) => a.orderId === orderId);
}

export function getUnacknowledgedAlerts(): Alert[] {
  return db.alerts.filter((a) => !a.acknowledged);
}

export function addAlert(alert: Omit<Alert, 'id' | 'createdAt'>): Alert {
  const newAlert = {
    ...alert,
    id: getNextId('alerts'),
    createdAt: new Date().toISOString(),
  };
  db.alerts.push(newAlert);
  saveDatabase();
  return newAlert;
}

export function updateAlert(id: number, updates: Partial<Alert>): Alert | undefined {
  const index = db.alerts.findIndex((a) => a.id === id);
  if (index === -1) return undefined;
  db.alerts[index] = {
    ...db.alerts[index],
    ...updates,
  };
  saveDatabase();
  return db.alerts[index];
}

export function getInventory(): Inventory[] {
  return [...db.inventory];
}

export function getInventoryById(id: number): Inventory | undefined {
  return db.inventory.find((i) => i.id === id);
}

export function addInventory(item: Omit<Inventory, 'id' | 'createdAt' | 'updatedAt'>): Inventory {
  const newItem = {
    ...item,
    id: getNextId('inventory'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.inventory.push(newItem);
  saveDatabase();
  return newItem;
}

export function updateInventory(id: number, updates: Partial<Inventory>): Inventory | undefined {
  const index = db.inventory.findIndex((i) => i.id === id);
  if (index === -1) return undefined;
  db.inventory[index] = {
    ...db.inventory[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  saveDatabase();
  return db.inventory[index];
}

export function getVehicles(): Vehicle[] {
  return [...db.vehicles];
}

export function getVehicleById(id: number): Vehicle | undefined {
  return db.vehicles.find((v) => v.id === id);
}

export function getVehiclesByStatus(status: Vehicle['status']): Vehicle[] {
  return db.vehicles.filter((v) => v.status === status);
}

export function addVehicle(vehicle: Omit<Vehicle, 'id' | 'createdAt'>): Vehicle {
  const newVehicle = {
    ...vehicle,
    id: getNextId('vehicles'),
    createdAt: new Date().toISOString(),
  };
  db.vehicles.push(newVehicle);
  saveDatabase();
  return newVehicle;
}

export function updateVehicle(id: number, updates: Partial<Vehicle>): Vehicle | undefined {
  const index = db.vehicles.findIndex((v) => v.id === id);
  if (index === -1) return undefined;
  db.vehicles[index] = {
    ...db.vehicles[index],
    ...updates,
  };
  saveDatabase();
  return db.vehicles[index];
}

export function getDrivers(): Driver[] {
  return [...db.drivers];
}

export function getDriverById(id: number): Driver | undefined {
  return db.drivers.find((d) => d.id === id);
}

export function getDriverByUserId(userId: number): Driver | undefined {
  return db.drivers.find((d) => d.userId === userId);
}

export function getDriversByStatus(status: Driver['status']): Driver[] {
  return db.drivers.filter((d) => d.status === status);
}

export function addDriver(driver: Omit<Driver, 'id' | 'createdAt'>): Driver {
  const newDriver = {
    ...driver,
    id: getNextId('drivers'),
    createdAt: new Date().toISOString(),
  };
  db.drivers.push(newDriver);
  saveDatabase();
  return newDriver;
}

export function updateDriver(id: number, updates: Partial<Driver>): Driver | undefined {
  const index = db.drivers.findIndex((d) => d.id === id);
  if (index === -1) return undefined;
  db.drivers[index] = {
    ...db.drivers[index],
    ...updates,
  };
  saveDatabase();
  return db.drivers[index];
}

export function getSignatures(): Signature[] {
  return [...db.signatures];
}

export function getSignatureByOrderId(orderId: number): Signature | undefined {
  return db.signatures.find((s) => s.orderId === orderId);
}

export function addSignature(signature: Omit<Signature, 'id'>): Signature {
  const newSignature = {
    ...signature,
    id: getNextId('signatures'),
  };
  db.signatures.push(newSignature);
  saveDatabase();
  return newSignature;
}

export function getComplaints(): Complaint[] {
  return [...db.complaints];
}

export function getComplaintById(id: number): Complaint | undefined {
  return db.complaints.find((c) => c.id === id);
}

export function getComplaintsByCustomerId(customerId: number): Complaint[] {
  return db.complaints.filter((c) => c.customerId === customerId);
}

export function addComplaint(complaint: Omit<Complaint, 'id' | 'createdAt'>): Complaint {
  const newComplaint = {
    ...complaint,
    id: getNextId('complaints'),
    createdAt: new Date().toISOString(),
  };
  db.complaints.push(newComplaint);
  saveDatabase();
  return newComplaint;
}

export function updateComplaint(id: number, updates: Partial<Complaint>): Complaint | undefined {
  const index = db.complaints.findIndex((c) => c.id === id);
  if (index === -1) return undefined;
  db.complaints[index] = {
    ...db.complaints[index],
    ...updates,
  };
  saveDatabase();
  return db.complaints[index];
}

export function getSettlements(): Settlement[] {
  return [...db.settlements];
}

export function getSettlementByOrderId(orderId: number): Settlement | undefined {
  return db.settlements.find((s) => s.orderId === orderId);
}

export function addSettlement(settlement: Omit<Settlement, 'id'>): Settlement {
  const newSettlement = {
    ...settlement,
    id: getNextId('settlements'),
  };
  db.settlements.push(newSettlement);
  saveDatabase();
  return newSettlement;
}

export function updateSettlement(id: number, updates: Partial<Settlement>): Settlement | undefined {
  const index = db.settlements.findIndex((s) => s.id === id);
  if (index === -1) return undefined;
  db.settlements[index] = {
    ...db.settlements[index],
    ...updates,
  };
  saveDatabase();
  return db.settlements[index];
}

export function getMessages(): Message[] {
  return [...db.messages];
}

export function getMessagesByUserId(userId: number): Message[] {
  return db.messages.filter((m) => m.userId === userId);
}

export function getUnreadMessagesByUserId(userId: number): Message[] {
  return db.messages.filter((m) => m.userId === userId && !m.isRead);
}

export function addMessage(message: Omit<Message, 'id' | 'createdAt'>): Message {
  const newMessage = {
    ...message,
    id: getNextId('messages'),
    createdAt: new Date().toISOString(),
  };
  db.messages.push(newMessage);
  saveDatabase();
  return newMessage;
}

export function updateMessage(id: number, updates: Partial<Message>): Message | undefined {
  const index = db.messages.findIndex((m) => m.id === id);
  if (index === -1) return undefined;
  db.messages[index] = {
    ...db.messages[index],
    ...updates,
  };
  saveDatabase();
  return db.messages[index];
}

export function getMonthlyReports(): MonthlyReport[] {
  return [...db.monthlyReports];
}

export function getMonthlyReportsByYearMonth(year: number, month: number): MonthlyReport[] {
  return db.monthlyReports.filter((r) => r.year === year && r.month === month);
}

export function addMonthlyReport(report: Omit<MonthlyReport, 'id' | 'generatedAt'>): MonthlyReport {
  const newReport = {
    ...report,
    id: getNextId('monthlyReports'),
    generatedAt: new Date().toISOString(),
  };
  db.monthlyReports.push(newReport);
  saveDatabase();
  return newReport;
}

export type UserWithPassword = User & { passwordHash: string };
export function getUsersWithPassword(): (User & { passwordHash: string })[] {
  return db.users as (User & { passwordHash: string })[];
}
