import { useEffect, useRef, useCallback } from 'react';
import { useOrderStore } from '../store/order';
import { useUIStore } from '../store/ui';
import type { TemperatureReading, Alert, Message } from '../../shared/types';

type WebSocketMessage =
  | { type: 'temperature_update'; data: TemperatureReading }
  | { type: 'alert'; data: Alert }
  | { type: 'message'; data: Message }
  | { type: 'order_status_update'; data: { orderId: number; status: string } };

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  const updateTemperatureData = useOrderStore((state) => state.updateTemperatureData);
  const addAlert = useOrderStore((state) => state.addAlert);
  const addMessage = useUIStore((state) => state.addMessage);
  const setWebSocketStatus = useUIStore((state) => state.setWebSocketStatus);

  const connect = useCallback(() => {
    const token = localStorage.getItem('auth-storage');
    if (!token) return;

    try {
      const authData = JSON.parse(token);
      const wsToken = authData.state?.token;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws?token=${wsToken}`;

      setWebSocketStatus('connecting');
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setWebSocketStatus('connected');
        reconnectAttempts.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          handleMessage(message);
        } catch (error) {
          console.error('WebSocket message parse error:', error);
        }
      };

      ws.onerror = () => {
        setWebSocketStatus('error');
      };

      ws.onclose = () => {
        setWebSocketStatus('disconnected');
        attemptReconnect();
      };
    } catch (error) {
      console.error('WebSocket connection error:', error);
      setWebSocketStatus('error');
      attemptReconnect();
    }
  }, []);

  const attemptReconnect = useCallback(() => {
    if (reconnectAttempts.current >= maxReconnectAttempts) {
      return;
    }

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }

    const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 10000);
    reconnectTimeoutRef.current = setTimeout(() => {
      reconnectAttempts.current++;
      connect();
    }, delay);
  }, [connect]);

  const handleMessage = useCallback(
    (message: WebSocketMessage) => {
      switch (message.type) {
        case 'temperature_update':
          updateTemperatureData(message.data.orderId, message.data);
          break;
        case 'alert':
          addAlert(message.data);
          break;
        case 'message':
          addMessage(message.data);
          break;
        case 'order_status_update':
          break;
      }
    },
    [updateTemperatureData, addAlert, addMessage]
  );

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setWebSocketStatus('disconnected');
  }, []);

  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    connect,
    disconnect,
    send: (data: unknown) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(data));
      }
    },
  };
}
