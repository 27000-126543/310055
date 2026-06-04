import { create } from 'zustand';
import type { Order, OrderStatus, TemperatureReading, Alert } from '../../shared/types';
import { api } from '../utils/api';

interface OrderState {
  orders: Order[];
  currentOrder: Order | null;
  temperatureData: Record<number, TemperatureReading[]>;
  alerts: Alert[];
  loading: boolean;
  fetchOrders: (params?: Record<string, string | number>) => Promise<void>;
  fetchOrderById: (id: number) => Promise<void>;
  createOrder: (data: Partial<Order>) => Promise<Order>;
  updateOrderStatus: (id: number, status: OrderStatus) => Promise<void>;
  updateTemperatureData: (orderId: number, data: TemperatureReading) => void;
  addAlert: (alert: Alert) => void;
  setCurrentOrder: (order: Order | null) => void;
}

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: [],
  currentOrder: null,
  temperatureData: {},
  alerts: [],
  loading: false,
  fetchOrders: async (params) => {
    set({ loading: true });
    try {
      const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : '';
      const response = await api.get<Order[]>(`/api/orders${query}`);
      const orders = await response.json();
      set({ orders, loading: false });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },
  fetchOrderById: async (id) => {
    set({ loading: true });
    try {
      const response = await api.get<Order>(`/api/orders/${id}`);
      const order = await response.json();
      set({ currentOrder: order, loading: false });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },
  createOrder: async (data) => {
    set({ loading: true });
    try {
      const response = await api.post<Order>('/api/orders', data);
      const order = await response.json();
      set((state) => ({ orders: [order, ...state.orders], loading: false }));
      return order;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },
  updateOrderStatus: async (id, status) => {
    set({ loading: true });
    try {
      await api.patch(`/api/orders/${id}/status`, { status });
      set((state) => ({
        orders: state.orders.map((o) => (o.id === id ? { ...o, status } : o)),
        currentOrder: state.currentOrder?.id === id ? { ...state.currentOrder, status } : state.currentOrder,
        loading: false,
      }));
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },
  updateTemperatureData: (orderId, data) => {
    set((state) => ({
      temperatureData: {
        ...state.temperatureData,
        [orderId]: [...(state.temperatureData[orderId] || []), data],
      },
    }));
  },
  addAlert: (alert) => {
    set((state) => ({ alerts: [alert, ...state.alerts] }));
  },
  setCurrentOrder: (order) => {
    set({ currentOrder: order });
  },
}));
