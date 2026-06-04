## 1. 架构设计

```mermaid
graph TD
    subgraph "前端层"
        A["React 18 + TypeScript"]
        B["Tailwind CSS 3"]
        C["Zustand 状态管理"]
        D["React Router 路由"]
        E["Recharts 数据可视化"]
        F["Lucide React 图标"]
        G["Leaflet 地图组件"]
    end

    subgraph "后端层"
        H["Express.js 4"]
        I["WebSocket 实时通信"]
        J["RESTful API"]
        K["JWT 认证中间件"]
        L["角色权限中间件"]
    end

    subgraph "数据层"
        M["SQLite 数据库"]
        N["模拟传感器数据"]
        O["Mock 业务数据"]
    end

    subgraph "外部服务"
        P["GPS 定位模拟"]
        Q["温度传感器模拟"]
        R["消息推送服务"]
    end

    A --> H
    H --> M
    H --> N
    H --> O
    H --> P
    H --> Q
    H --> R
    I --> A
```

## 2. 技术描述

- **前端**：React@18 + TypeScript + Tailwind CSS@3 + Vite
- **状态管理**：Zustand
- **路由**：React Router DOM@6
- **图表**：Recharts
- **地图**：Leaflet + React-Leaflet
- **图标**：Lucide React
- **后端**：Express@4 + TypeScript
- **实时通信**：WebSocket (ws)
- **数据库**：SQLite3 + better-sqlite3
- **认证**：JSON Web Token (jsonwebtoken)
- **密码加密**：bcryptjs
- **初始化工具**：vite-init

## 3. 路由定义

| 路由路径 | 页面名称 | 访问角色 |
|----------|----------|----------|
| `/login` | 登录页 | 所有角色 |
| `/dashboard` | 首页概览 | 所有角色 |
| `/orders` | 订单列表 | 客户、调度员、财务 |
| `/orders/new` | 创建订单 | 客户 |
| `/orders/:id` | 订单详情 | 客户、调度员、仓库管理员、司机 |
| `/warehouse` | 仓库管理 | 仓库管理员 |
| `/warehouse/inventory` | 库存管理 | 仓库管理员 |
| `/warehouse/picking` | 拣货任务 | 仓库管理员 |
| `/warehouse/outbound` | 出库操作 | 仓库管理员 |
| `/warehouse/report` | 库存日报 | 仓库管理员 |
| `/dispatch` | 调度中心 | 调度员 |
| `/dispatch/vehicles` | 车辆管理 | 调度员 |
| `/dispatch/drivers` | 司机管理 | 调度员 |
| `/dispatch/assign` | 订单分配 | 调度员 |
| `/monitor` | 运输监控 | 调度员、客户 |
| `/monitor/:orderId` | 实时监控详情 | 调度员、客户、司机 |
| `/driver` | 司机工作台 | 司机 |
| `/driver/tasks` | 运输任务 | 司机 |
| `/driver/scan` | 扫码操作 | 司机 |
| `/driver/exception` | 异常上报 | 司机 |
| `/finance` | 财务中心 | 财务 |
| `/finance/settlement` | 运费结算 | 财务 |
| `/finance/compensation` | 赔付管理 | 财务 |
| `/finance/reports` | 财务报表 | 财务 |
| `/complaints` | 投诉赔付 | 客户、财务 |
| `/messages` | 消息中心 | 所有角色 |
| `/profile` | 个人中心 | 所有角色 |

## 4. API 定义

```typescript
// 用户相关类型
interface User {
  id: number;
  username: string;
  name: string;
  role: 'customer' | 'dispatcher' | 'warehouse' | 'driver' | 'finance';
  phone: string;
  email: string;
  avatar?: string;
  createdAt: string;
}

interface LoginRequest {
  username: string;
  password: string;
}

interface LoginResponse {
  token: string;
  user: User;
}

// 订单相关类型
interface Order {
  id: number;
  orderNo: string;
  customerId: number;
  productType: string;
  productName: string;
  weight: number;
  volume: number;
  quantity: number;
  origin: string;
  destination: string;
  temperatureRequirement: {
    type: 'frozen' | 'refrigerated' | 'normal';
    minTemp: number;
    maxTemp: number;
  };
  transportType: 'refrigerated_truck' | 'container' | null;
  freight: number;
  status: OrderStatus;
  driverId: number | null;
  vehicleId: number | null;
  estimatedArrival: string;
  actualArrival: string | null;
  createdAt: string;
  updatedAt: string;
}

type OrderStatus = 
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

interface TemperatureReading {
  id: number;
  orderId: number;
  sensorId: string;
  temperature: number;
  location: { lat: number; lng: number };
  timestamp: string;
  isNormal: boolean;
}

interface Alert {
  id: number;
  orderId: number;
  type: 'temperature_high' | 'temperature_low' | 'delay' | 'other';
  severity: 'warning' | 'danger';
  message: string;
  temperature?: number;
  threshold?: number;
  location?: { lat: number; lng: number };
  acknowledged: boolean;
  acknowledgedBy?: number;
  acknowledgedAt?: string;
  photoUrl?: string;
  createdAt: string;
}

// API 端点定义
const api = {
  // 认证
  POST_AUTH_LOGIN: '/api/auth/login',
  POST_AUTH_LOGOUT: '/api/auth/logout',
  GET_AUTH_PROFILE: '/api/auth/profile',
  
  // 订单
  GET_ORDERS: '/api/orders',
  GET_ORDERS_ID: '/api/orders/:id',
  POST_ORDERS: '/api/orders',
  PUT_ORDERS_ID: '/api/orders/:id',
  PUT_ORDERS_ID_STATUS: '/api/orders/:id/status',
  POST_ORDERS_RECOMMEND: '/api/orders/recommend',
  
  // 温度数据
  GET_ORDERS_ID_TEMPERATURE: '/api/orders/:id/temperature',
  POST_ORDERS_ID_TEMPERATURE: '/api/orders/:id/temperature',
  
  // 告警
  GET_ALERTS: '/api/alerts',
  GET_ALERTS_ID: '/api/alerts/:id',
  PUT_ALERTS_ID_ACK: '/api/alerts/:id/acknowledge',
  POST_ALERTS_ID_PHOTO: '/api/alerts/:id/photo',
  
  // 库存
  GET_INVENTORY: '/api/inventory',
  GET_INVENTORY_ID: '/api/inventory/:id',
  PUT_INVENTORY_ID: '/api/inventory/:id',
  GET_INVENTORY_REPORT: '/api/inventory/report',
  
  // 车辆
  GET_VEHICLES: '/api/vehicles',
  GET_VEHICLES_ID: '/api/vehicles/:id',
  PUT_VEHICLES_ID: '/api/vehicles/:id',
  
  // 司机
  GET_DRIVERS: '/api/drivers',
  GET_DRIVERS_ID: '/api/drivers/:id',
  PUT_DRIVERS_ID: '/api/drivers/:id',
  
  // 调度
  PUT_ORDERS_ID_ASSIGN: '/api/orders/:id/assign',
  GET_DISPATCH_SUMMARY: '/api/dispatch/summary',
  
  // 签收
  POST_ORDERS_ID_SIGN: '/api/orders/:id/sign',
  GET_ORDERS_ID_SIGNATURE: '/api/orders/:id/signature',
  
  // 投诉赔付
  GET_COMPLAINTS: '/api/complaints',
  POST_COMPLAINTS: '/api/complaints',
  PUT_COMPLAINTS_ID: '/api/complaints/:id',
  POST_COMPLAINTS_ID_JUDGE: '/api/complaints/:id/judge',
  
  // 财务
  GET_FINANCE_SETTLEMENTS: '/api/finance/settlements',
  GET_FINANCE_COMPENSATIONS: '/api/finance/compensations',
  GET_FINANCE_REPORTS: '/api/finance/reports',
  GET_FINANCE_MONTHLY: '/api/finance/monthly',
  
  // 消息
  GET_MESSAGES: '/api/messages',
  PUT_MESSAGES_ID_READ: '/api/messages/:id/read',
  POST_MESSAGES: '/api/messages',
};
```

## 5. 服务器架构图

```mermaid
graph TD
    A["客户端 (React)"] --> B["Express HTTP 服务器"]
    A --> C["WebSocket 服务器"]
    
    B --> D["认证中间件 (JWT)"]
    D --> E["权限中间件 (RBAC)"]
    E --> F["路由层 (Controllers)"]
    
    F --> G["服务层 (Services)"]
    G --> H["数据访问层 (Repositories)"]
    H --> I["SQLite 数据库"]
    
    C --> J["实时数据推送"]
    J --> G
    
    K["定时任务 (Cron)"] --> G
    K --> L["月度报表生成"]
    K --> M["告警检测"]
    
    subgraph "服务层"
        G1["订单服务"]
        G2["库存服务"]
        G3["调度服务"]
        G4["温控服务"]
        G5["告警服务"]
        G6["财务服务"]
        G7["消息服务"]
    end
    
    G --> G1
    G --> G2
    G --> G3
    G --> G4
    G --> G5
    G --> G6
    G --> G7
```

## 6. 数据模型

### 6.1 ER 图

```mermaid
erDiagram
    USERS ||--o{ ORDERS : creates
    USERS ||--o{ ORDERS : "assigned to"
    USERS ||--o{ MESSAGES : receives
    USERS ||--o{ COMPLAINTS : files
    USERS ||--o{ COMPLAINTS : processes
    
    ORDERS ||--|| INVENTORY : "from"
    ORDERS ||--o{ TEMPERATURE_READINGS : has
    ORDERS ||--o{ ALERTS : has
    ORDERS ||--o{ COMPLAINTS : "has"
    ORDERS ||--|| SIGNATURES : has
    ORDERS ||--|| SETTLEMENTS : has
    ORDERS }o--|| VEHICLES : "assigned to"
    ORDERS }o--|| DRIVERS : "assigned to"
    
    INVENTORY {
        int id PK
        string product_name
        string product_type
        int quantity
        float weight
        string location
        string temperature_zone
        datetime expiry_date
        datetime created_at
        datetime updated_at
    }
    
    USERS {
        int id PK
        string username UK
        string password_hash
        string name
        string role
        string phone
        string email
        datetime created_at
    }
    
    ORDERS {
        int id PK
        string order_no UK
        int customer_id FK
        string product_type
        string product_name
        float weight
        float volume
        int quantity
        string origin
        string destination
        string temp_type
        float min_temp
        float max_temp
        string transport_type
        float freight
        string status
        int driver_id FK
        int vehicle_id FK
        datetime estimated_arrival
        datetime actual_arrival
        datetime created_at
        datetime updated_at
    }
    
    TEMPERATURE_READINGS {
        int id PK
        int order_id FK
        string sensor_id
        float temperature
        float latitude
        float longitude
        boolean is_normal
        datetime timestamp
    }
    
    ALERTS {
        int id PK
        int order_id FK
        string type
        string severity
        string message
        float temperature
        float threshold
        float latitude
        float longitude
        boolean acknowledged
        int acknowledged_by FK
        datetime acknowledged_at
        string photo_url
        datetime created_at
    }
    
    VEHICLES {
        int id PK
        string plate_no UK
        string type
        float capacity
        string temp_zone
        string status
        datetime created_at
    }
    
    DRIVERS {
        int id PK
        int user_id FK
        string license_no
        string phone
        string status
        datetime created_at
    }
    
    SIGNATURES {
        int id PK
        int order_id FK
        string signatory_name
        string signatory_phone
        datetime signed_at
        string signature_image
        string e_signature_url
    }
    
    COMPLAINTS {
        int id PK
        int order_id FK
        int customer_id FK
        string description
        string temperature_screenshot
        string status
        string responsibility
        float compensation_amount
        string judgment_reason
        datetime created_at
    }
    
    SETTLEMENTS {
        int id PK
        int order_id FK
        float amount
        string status
        datetime settled_at
        string invoice_no
    }
    
    MESSAGES {
        int id PK
        int user_id FK
        string type
        string title
        string content
        string related_type
        int related_id
        boolean is_read
        datetime created_at
    }
    
    MONTHLY_REPORTS {
        int id PK
        int year
        int month
        string route
        int total_orders
        float total_revenue
        float total_compensation
        float on_time_rate
        float over_temp_rate
        datetime generated_at
    }
```

### 6.2 DDL 语句

```sql
-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'dispatcher', 'warehouse', 'driver', 'finance')),
  phone VARCHAR(20),
  email VARCHAR(100),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 库存表
CREATE TABLE IF NOT EXISTS inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_name VARCHAR(200) NOT NULL,
  product_type VARCHAR(50) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  weight REAL NOT NULL DEFAULT 0,
  location VARCHAR(100),
  temperature_zone VARCHAR(20) CHECK (temperature_zone IN ('frozen', 'refrigerated', 'normal')),
  expiry_date DATE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 订单表
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no VARCHAR(50) UNIQUE NOT NULL,
  customer_id INTEGER NOT NULL,
  product_type VARCHAR(50) NOT NULL,
  product_name VARCHAR(200) NOT NULL,
  weight REAL NOT NULL,
  volume REAL NOT NULL,
  quantity INTEGER NOT NULL,
  origin VARCHAR(200) NOT NULL,
  destination VARCHAR(200) NOT NULL,
  temp_type VARCHAR(20) NOT NULL CHECK (temp_type IN ('frozen', 'refrigerated', 'normal')),
  min_temp REAL NOT NULL,
  max_temp REAL NOT NULL,
  transport_type VARCHAR(20) CHECK (transport_type IN ('refrigerated_truck', 'container')),
  freight REAL NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  driver_id INTEGER,
  vehicle_id INTEGER,
  estimated_arrival DATETIME,
  actual_arrival DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES users(id),
  FOREIGN KEY (driver_id) REFERENCES users(id),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
);

-- 温度读数表
CREATE TABLE IF NOT EXISTS temperature_readings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  sensor_id VARCHAR(50) NOT NULL,
  temperature REAL NOT NULL,
  latitude REAL,
  longitude REAL,
  is_normal BOOLEAN NOT NULL DEFAULT 1,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- 告警表
CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  type VARCHAR(50) NOT NULL,
  severity VARCHAR(20) NOT NULL CHECK (severity IN ('warning', 'danger')),
  message TEXT NOT NULL,
  temperature REAL,
  threshold REAL,
  latitude REAL,
  longitude REAL,
  acknowledged BOOLEAN NOT NULL DEFAULT 0,
  acknowledged_by INTEGER,
  acknowledged_at DATETIME,
  photo_url VARCHAR(500),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (acknowledged_by) REFERENCES users(id)
);

-- 车辆表
CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  plate_no VARCHAR(20) UNIQUE NOT NULL,
  type VARCHAR(50) NOT NULL,
  capacity REAL NOT NULL,
  temp_zone VARCHAR(20) CHECK (temp_zone IN ('frozen', 'refrigerated', 'dual')),
  status VARCHAR(20) NOT NULL DEFAULT 'idle',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 司机表
CREATE TABLE IF NOT EXISTS drivers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  license_no VARCHAR(50) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'idle',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 签收表
CREATE TABLE IF NOT EXISTS signatures (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  signatory_name VARCHAR(100) NOT NULL,
  signatory_phone VARCHAR(20) NOT NULL,
  signed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  signature_image TEXT,
  e_signature_url VARCHAR(500),
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- 投诉表
CREATE TABLE IF NOT EXISTS complaints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  customer_id INTEGER NOT NULL,
  description TEXT NOT NULL,
  temperature_screenshot TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  responsibility VARCHAR(20) CHECK (responsibility IN ('transport', 'warehouse', 'customer', 'none')),
  compensation_amount REAL DEFAULT 0,
  judgment_reason TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (customer_id) REFERENCES users(id)
);

-- 结算表
CREATE TABLE IF NOT EXISTS settlements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  settled_at DATETIME,
  invoice_no VARCHAR(100),
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- 消息表
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  related_type VARCHAR(50),
  related_id INTEGER,
  is_read BOOLEAN NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 月度报表表
CREATE TABLE IF NOT EXISTS monthly_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL,
  route VARCHAR(200) NOT NULL,
  total_orders INTEGER NOT NULL DEFAULT 0,
  total_revenue REAL NOT NULL DEFAULT 0,
  total_compensation REAL NOT NULL DEFAULT 0,
  on_time_rate REAL NOT NULL DEFAULT 0,
  over_temp_rate REAL NOT NULL DEFAULT 0,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(year, month, route)
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_driver ON orders(driver_id);
CREATE INDEX IF NOT EXISTS idx_temperature_order ON temperature_readings(order_id);
CREATE INDEX IF NOT EXISTS idx_temperature_timestamp ON temperature_readings(timestamp);
CREATE INDEX IF NOT EXISTS idx_alerts_order ON alerts(order_id);
CREATE INDEX IF NOT EXISTS idx_alerts_acknowledged ON alerts(acknowledged);
CREATE INDEX IF NOT EXISTS idx_messages_user ON messages(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_read ON messages(is_read);
```
