/**
 * local server entry file, for local development
 */
import app from './app.js';
import { setupWebSocketServer } from './websocket/index.js';
import { seedDatabase } from './db/seed.js';

/**
 * Initialize database
 */
await seedDatabase();

/**
 * start server with port
 */
const PORT = process.env.PORT || 3001;

const server = app.listen(PORT, () => {
  console.log(`Server ready on port ${PORT}`);
  console.log(`API: http://localhost:${PORT}/api`);
  console.log(`WebSocket: ws://localhost:${PORT}/ws`);
});

/**
 * Setup WebSocket server
 */
setupWebSocketServer(server);

/**
 * Simulate temperature readings for in-transit orders
 */
import { getOrders, addTemperatureReading, addAlert, addMessage, getUserById } from './db/index.js';
import { broadcastTemperatureReading, broadcastAlert, broadcastMessage } from './websocket/index.js';

setInterval(() => {
  const inTransitOrders = getOrders().filter((o) => o.status === 'in_transit');
  
  inTransitOrders.forEach((order) => {
    const baseTemp = order.temperatureRequirement.type === 'frozen' ? -20 : 5;
    const variation = (Math.random() - 0.5) * 4;
    let temperature = Math.round((baseTemp + variation) * 10) / 10;
    
    if (Math.random() < 0.05) {
      temperature = order.temperatureRequirement.type === 'frozen' 
        ? Math.round((-15 + Math.random() * 5) * 10) / 10
        : Math.round((10 + Math.random() * 5) * 10) / 10;
    }
    
    const isNormal = temperature >= order.temperatureRequirement.minTemp && 
                     temperature <= order.temperatureRequirement.maxTemp;
    
    const lastReading = getOrders().length > 0 ? null : null;
    const baseLat = 31.2304;
    const baseLng = 121.4737;
    const progress = Math.random();
    const lat = baseLat + (30.5728 - baseLat) * progress + (Math.random() - 0.5) * 0.05;
    const lng = baseLng + (104.0668 - baseLng) * progress + (Math.random() - 0.5) * 0.05;
    
    const reading = addTemperatureReading({
      orderId: order.id,
      sensorId: `SENSOR-${order.id}-01`,
      temperature,
      location: { lat, lng },
      timestamp: new Date().toISOString(),
      isNormal,
    });
    
    broadcastTemperatureReading(reading);
    
    if (!isNormal) {
      const existingAlert = getOrders().length > 0 ? false : false;
      
      if (!existingAlert) {
        const alert = addAlert({
          orderId: order.id,
          orderNo: order.orderNo,
          type: temperature > order.temperatureRequirement.maxTemp ? 'temperature_high' : 'temperature_low',
          severity: 'danger',
          message: `温度异常：当前温度 ${temperature}°C，超出阈值范围 ${order.temperatureRequirement.minTemp}°C ~ ${order.temperatureRequirement.maxTemp}°C`,
          temperature,
          threshold: temperature > order.temperatureRequirement.maxTemp 
            ? order.temperatureRequirement.maxTemp 
            : order.temperatureRequirement.minTemp,
          location: { lat, lng },
          acknowledged: false,
        });
        
        broadcastAlert(alert, [order.customerId, 2]);
        
        const customer = getUserById(order.customerId);
        if (customer) {
          const message = addMessage({
            userId: order.customerId,
            type: 'temperature_alert',
            title: '货物温度告警',
            content: `您的订单 ${order.orderNo} 在运输过程中出现温度异常，当前温度 ${temperature}°C，请关注。`,
            relatedType: 'order',
            relatedId: order.id,
            isRead: false,
          });
          broadcastMessage(message);
        }
        
        const dispatcher = getUserById(2);
        if (dispatcher) {
          const message = addMessage({
            userId: 2,
            type: 'temperature_alert',
            title: '温度告警通知',
            content: `订单 ${order.orderNo} 出现温度异常，请及时处理！`,
            relatedType: 'alert',
            relatedId: alert.id,
            isRead: false,
          });
          broadcastMessage(message);
        }
      }
    }
  });
}, 10000);

/**
 * close server
 */
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;