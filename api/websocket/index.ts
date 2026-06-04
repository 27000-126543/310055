import { WebSocketServer, WebSocket } from 'ws';
import type { Server as HTTPServer } from 'http';
import type { TemperatureReading, Alert, Message } from '../../shared/types.js';

interface ClientConnection {
  ws: WebSocket;
  userId: number | null;
  subscribedOrders: Set<number>;
}

const clients = new Set<ClientConnection>();

export function setupWebSocketServer(server: HTTPServer) {
  const wss = new WebSocketServer({ server, path: '/ws' });
  
  wss.on('connection', (ws) => {
    const client: ClientConnection = {
      ws,
      userId: null,
      subscribedOrders: new Set(),
    };
    clients.add(client);
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        switch (message.type) {
          case 'auth':
            client.userId = message.userId;
            ws.send(JSON.stringify({
              type: 'auth_success',
              message: '已连接到实时服务器',
            }));
            break;
          case 'subscribe_order':
            if (message.orderId) {
              client.subscribedOrders.add(message.orderId);
            }
            break;
          case 'unsubscribe_order':
            if (message.orderId) {
              client.subscribedOrders.delete(message.orderId);
            }
            break;
          case 'ping':
            ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', () => {
      clients.delete(client);
    });
    
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(client);
    });
  });
  
  console.log('WebSocket server started on /ws');
  return wss;
}

export function broadcastTemperatureReading(reading: TemperatureReading) {
  const message = JSON.stringify({
    type: 'temperature_update',
    data: reading,
  });
  
  clients.forEach((client) => {
    if (
      client.ws.readyState === WebSocket.OPEN &&
      (client.subscribedOrders.has(reading.orderId) || client.userId === 1 || client.userId === 2)
    ) {
      client.ws.send(message);
    }
  });
}

export function broadcastAlert(alert: Alert, targetUserIds: number[]) {
  const message = JSON.stringify({
    type: 'alert',
    data: alert,
  });
  
  clients.forEach((client) => {
    if (
      client.ws.readyState === WebSocket.OPEN &&
      (targetUserIds.includes(client.userId!) || client.userId === 1 || client.userId === 2)
    ) {
      client.ws.send(message);
    }
  });
}

export function broadcastMessage(message: Message) {
  const wsMessage = JSON.stringify({
    type: 'message',
    data: message,
  });
  
  clients.forEach((client) => {
    if (
      client.ws.readyState === WebSocket.OPEN &&
      client.userId === message.userId
    ) {
      client.ws.send(wsMessage);
    }
  });
}

export function broadcastOrderStatusUpdate(orderId: number, status: string) {
  const message = JSON.stringify({
    type: 'order_status_update',
    data: { orderId, status, timestamp: Date.now() },
  });
  
  clients.forEach((client) => {
    if (
      client.ws.readyState === WebSocket.OPEN &&
      client.subscribedOrders.has(orderId)
    ) {
      client.ws.send(message);
    }
  });
}
