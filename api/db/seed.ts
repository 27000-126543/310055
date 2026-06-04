import bcrypt from 'bcryptjs';
import {
  initDatabase,
  addUser,
  addInventory,
  addVehicle,
  addDriver,
  addOrder,
  addTemperatureReading,
  addAlert,
  addSettlement,
  addMessage,
  getUsers,
} from './index.js';
import type {
  Order,
  TemperatureReading,
  Alert,
  Inventory,
  Vehicle,
  Driver,
  UserRole,
  TemperatureType,
} from '../../shared/types.js';

const PASSWORD_HASH = bcrypt.hashSync('123456', 10);

const users: Array<{
  username: string;
  name: string;
  role: UserRole;
  phone: string;
  email: string;
}> = [
  {
    username: 'customer1',
    name: '李生鲜',
    role: 'customer',
    phone: '13800138001',
    email: 'customer1@coldchain.com',
  },
  {
    username: 'customer2',
    name: '王医药',
    role: 'customer',
    phone: '13800138002',
    email: 'customer2@coldchain.com',
  },
  {
    username: 'dispatcher1',
    name: '张调度',
    role: 'dispatcher',
    phone: '13900139001',
    email: 'dispatcher1@coldchain.com',
  },
  {
    username: 'warehouse1',
    name: '赵仓管',
    role: 'warehouse',
    phone: '13700137001',
    email: 'warehouse1@coldchain.com',
  },
  {
    username: 'driver1',
    name: '刘司机',
    role: 'driver',
    phone: '13600136001',
    email: 'driver1@coldchain.com',
  },
  {
    username: 'driver2',
    name: '陈司机',
    role: 'driver',
    phone: '13600136002',
    email: 'driver2@coldchain.com',
  },
  {
    username: 'finance1',
    name: '孙财务',
    role: 'finance',
    phone: '13500135001',
    email: 'finance1@coldchain.com',
  },
];

const inventoryItems: Array<Omit<Inventory, 'id' | 'createdAt' | 'updatedAt'>> = [
  {
    productName: '进口牛肉',
    productType: '肉类',
    quantity: 5000,
    weight: 25000,
    location: 'A区-冷冻库-01',
    temperatureZone: 'frozen',
    expiryDate: '2026-12-31',
  },
  {
    productName: '智利车厘子',
    productType: '水果',
    quantity: 2000,
    weight: 4000,
    location: 'B区-冷藏库-03',
    temperatureZone: 'refrigerated',
    expiryDate: '2026-07-15',
  },
  {
    productName: '新冠疫苗',
    productType: '医药',
    quantity: 10000,
    weight: 500,
    location: 'C区-医药冷藏库-01',
    temperatureZone: 'refrigerated',
    expiryDate: '2026-08-30',
  },
  {
    productName: '三文鱼',
    productType: '海鲜',
    quantity: 3000,
    weight: 9000,
    location: 'A区-冷冻库-05',
    temperatureZone: 'frozen',
    expiryDate: '2026-10-20',
  },
  {
    productName: '有机蔬菜',
    productType: '蔬菜',
    quantity: 8000,
    weight: 8000,
    location: 'B区-冷藏库-07',
    temperatureZone: 'refrigerated',
    expiryDate: '2026-06-15',
  },
];

const vehicles: Array<Omit<Vehicle, 'id' | 'createdAt'>> = [
  {
    plateNo: '沪A·88888',
    type: '冷藏车',
    capacity: 15,
    tempZone: 'dual',
    status: 'idle',
    currentLocation: { lat: 31.2304, lng: 121.4737 },
  },
  {
    plateNo: '沪B·66666',
    type: '冷藏车',
    capacity: 20,
    tempZone: 'frozen',
    status: 'idle',
    currentLocation: { lat: 31.2204, lng: 121.4837 },
  },
  {
    plateNo: '沪C·99999',
    type: '冷链集装箱',
    capacity: 40,
    tempZone: 'dual',
    status: 'idle',
    currentLocation: { lat: 31.2404, lng: 121.4637 },
  },
  {
    plateNo: '沪D·11111',
    type: '冷藏车',
    capacity: 12,
    tempZone: 'refrigerated',
    status: 'maintenance',
    currentLocation: { lat: 31.2104, lng: 121.4937 },
  },
];

const now = new Date();
const addDays = (days: number) => {
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

function generateOrderNo(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `CC${date}${random}`;
}

function generateTemperatureReadings(orderId: number, tempType: TemperatureType, count: number = 50): TemperatureReading[] {
  const readings: TemperatureReading[] = [];
  const baseLat = 31.2304;
  const baseLng = 121.4737;
  const targetLat = 30.5728;
  const targetLng = 104.0668;
  
  let baseTemp: number;
  let minTemp: number;
  let maxTemp: number;
  
  if (tempType === 'frozen') {
    baseTemp = -20;
    minTemp = -25;
    maxTemp = -18;
  } else if (tempType === 'refrigerated') {
    baseTemp = 5;
    minTemp = 2;
    maxTemp = 8;
  } else {
    baseTemp = 20;
    minTemp = 15;
    maxTemp = 25;
  }
  
  for (let i = 0; i < count; i++) {
    const progress = i / count;
    const lat = baseLat + (targetLat - baseLat) * progress + (Math.random() - 0.5) * 0.1;
    const lng = baseLng + (targetLng - baseLng) * progress + (Math.random() - 0.5) * 0.1;
    
    let temp = baseTemp + (Math.random() - 0.5) * 3;
    const isNormal = temp >= minTemp && temp <= maxTemp;
    
    if (i === 25 && Math.random() > 0.5) {
      temp = tempType === 'frozen' ? -15 : 12;
    }
    
    const readingTime = new Date(now);
    readingTime.setMinutes(readingTime.getMinutes() - (count - i) * 10);
    
    readings.push({
      id: 0,
      orderId,
      sensorId: `SENSOR-${orderId}-${String(i % 3 + 1).padStart(2, '0')}`,
      temperature: Math.round(temp * 10) / 10,
      location: { lat, lng },
      timestamp: readingTime.toISOString(),
      isNormal,
    });
  }
  
  return readings;
}

export async function seedDatabase() {
  initDatabase();
  
  const existingUsers = getUsers();
  if (existingUsers.length > 0) {
    console.log('Database already seeded, skipping...');
    return;
  }
  
  console.log('Seeding database...');
  
  const createdUsers = users.map((u) =>
    addUser({
      ...u,
      passwordHash: PASSWORD_HASH,
    })
  );
  console.log(`Created ${createdUsers.length} users`);
  
  const createdInventory = inventoryItems.map((item) => addInventory(item));
  console.log(`Created ${createdInventory.length} inventory items`);
  
  const createdVehicles = vehicles.map((v) => addVehicle(v));
  console.log(`Created ${createdVehicles.length} vehicles`);
  
  const driverUsers = createdUsers.filter((u) => u.role === 'driver');
  const createdDrivers: Driver[] = [];
  for (let i = 0; i < driverUsers.length; i++) {
    const driver = addDriver({
      userId: driverUsers[i].id,
      name: driverUsers[i].name,
      licenseNo: `A1${String(10000 + i)}`,
      phone: driverUsers[i].phone,
      status: 'idle',
    });
    createdDrivers.push(driver);
  }
  console.log(`Created ${createdDrivers.length} drivers`);
  
  const customerUsers = createdUsers.filter((u) => u.role === 'customer');
  
  const sampleOrders: Array<Omit<Order, 'id' | 'createdAt' | 'updatedAt'>> = [
    {
      orderNo: generateOrderNo(),
      customerId: customerUsers[0].id,
      customerName: customerUsers[0].name,
      productType: '肉类',
      productName: '进口牛肉 1000kg',
      weight: 1000,
      volume: 5,
      quantity: 200,
      origin: '上海',
      destination: '成都',
      temperatureRequirement: {
        type: 'frozen',
        minTemp: -25,
        maxTemp: -18,
      },
      transportType: 'refrigerated_truck',
      freight: 8500,
      status: 'in_transit',
      driverId: createdDrivers[0].id,
      driverName: createdDrivers[0].name,
      vehicleId: createdVehicles[0].id,
      vehiclePlate: createdVehicles[0].plateNo,
      estimatedArrival: addDays(2),
      actualArrival: null,
    },
    {
      orderNo: generateOrderNo(),
      customerId: customerUsers[1].id,
      customerName: customerUsers[1].name,
      productType: '医药',
      productName: '新冠疫苗 5000支',
      weight: 250,
      volume: 2,
      quantity: 5000,
      origin: '上海',
      destination: '北京',
      temperatureRequirement: {
        type: 'refrigerated',
        minTemp: 2,
        maxTemp: 8,
      },
      transportType: 'container',
      freight: 5200,
      status: 'outbound',
      driverId: null,
      driverName: undefined,
      vehicleId: null,
      vehiclePlate: undefined,
      estimatedArrival: addDays(1),
      actualArrival: null,
    },
    {
      orderNo: generateOrderNo(),
      customerId: customerUsers[0].id,
      customerName: customerUsers[0].name,
      productType: '水果',
      productName: '智利车厘子 500箱',
      weight: 1000,
      volume: 8,
      quantity: 500,
      origin: '上海',
      destination: '广州',
      temperatureRequirement: {
        type: 'refrigerated',
        minTemp: 0,
        maxTemp: 4,
      },
      transportType: 'refrigerated_truck',
      freight: 6800,
      status: 'signed',
      driverId: createdDrivers[1].id,
      driverName: createdDrivers[1].name,
      vehicleId: createdVehicles[1].id,
      vehiclePlate: createdVehicles[1].plateNo,
      estimatedArrival: addDays(-1),
      actualArrival: addDays(-1),
    },
    {
      orderNo: generateOrderNo(),
      customerId: customerUsers[1].id,
      customerName: customerUsers[1].name,
      productType: '海鲜',
      productName: '三文鱼 500kg',
      weight: 500,
      volume: 3,
      quantity: 500,
      origin: '上海',
      destination: '深圳',
      temperatureRequirement: {
        type: 'frozen',
        minTemp: -25,
        maxTemp: -18,
      },
      transportType: 'refrigerated_truck',
      freight: 7200,
      status: 'confirmed',
      driverId: null,
      driverName: undefined,
      vehicleId: null,
      vehiclePlate: undefined,
      estimatedArrival: addDays(3),
      actualArrival: null,
    },
  ];
  
  const createdOrders = sampleOrders.map((order) => addOrder(order));
  console.log(`Created ${createdOrders.length} orders`);
  
  for (const order of createdOrders) {
    if (order.status === 'in_transit' || order.status === 'signed') {
      const readings = generateTemperatureReadings(order.id, order.temperatureRequirement.type);
      for (const reading of readings) {
        addTemperatureReading(reading);
        
        if (!reading.isNormal) {
          const alert: Omit<Alert, 'id' | 'createdAt'> = {
            orderId: order.id,
            orderNo: order.orderNo,
            type: reading.temperature > order.temperatureRequirement.maxTemp ? 'temperature_high' : 'temperature_low',
            severity: 'danger',
            message: `温度异常：当前温度 ${reading.temperature}°C，超出阈值范围 ${order.temperatureRequirement.minTemp}°C ~ ${order.temperatureRequirement.maxTemp}°C`,
            temperature: reading.temperature,
            threshold: reading.temperature > order.temperatureRequirement.maxTemp 
              ? order.temperatureRequirement.maxTemp 
              : order.temperatureRequirement.minTemp,
            location: reading.location,
            acknowledged: false,
          };
          addAlert(alert);
          
          addMessage({
            userId: 1,
            type: 'temperature_alert',
            title: '温度告警通知',
            content: `订单 ${order.orderNo} 出现温度异常，请及时处理！`,
            relatedType: 'alert',
            relatedId: 0,
            isRead: false,
          });
          
          addMessage({
            userId: order.customerId,
            type: 'temperature_alert',
            title: '货物温度告警',
            content: `您的订单 ${order.orderNo} 在运输过程中出现温度异常，我们正在处理。`,
            relatedType: 'order',
            relatedId: order.id,
            isRead: false,
          });
        }
      }
    }
    
    if (order.status === 'signed') {
      addSettlement({
        orderId: order.id,
        orderNo: order.orderNo,
        amount: order.freight,
        status: 'pending',
      });
    }
  }
  
  addMessage({
    userId: 1,
    type: 'order_created',
    title: '新订单通知',
    content: `有新的订单等待处理，请及时查看。`,
    relatedType: 'order',
    relatedId: createdOrders[1].id,
    isRead: false,
  });
  
  addMessage({
    userId: 3,
    type: 'order_assigned',
    title: '拣货任务通知',
    content: `有新的订单需要拣货，请及时处理。`,
    relatedType: 'order',
    relatedId: createdOrders[1].id,
    isRead: false,
  });
  
  console.log('Database seeding completed!');
  console.log('Default password for all users: 123456');
}
