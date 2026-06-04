import { create } from 'zustand';
import type { Message } from '../../shared/types';

type WebSocketStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

interface UIState {
  sidebarCollapsed: boolean;
  messages: Message[];
  loading: boolean;
  webSocketStatus: WebSocketStatus;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  addMessage: (message: Message) => void;
  markMessageAsRead: (id: number) => void;
  setLoading: (loading: boolean) => void;
  setWebSocketStatus: (status: WebSocketStatus) => void;
  unreadMessageCount: () => number;
}

export const useUIStore = create<UIState>((set, get) => ({
  sidebarCollapsed: false,
  messages: [],
  loading: false,
  webSocketStatus: 'disconnected',
  toggleSidebar: () => {
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }));
  },
  setSidebarCollapsed: (collapsed) => {
    set({ sidebarCollapsed: collapsed });
  },
  addMessage: (message) => {
    set((state) => ({ messages: [message, ...state.messages] }));
  },
  markMessageAsRead: (id) => {
    set((state) => ({
      messages: state.messages.map((m) => (m.id === id ? { ...m, isRead: true } : m)),
    }));
  },
  setLoading: (loading) => {
    set({ loading });
  },
  setWebSocketStatus: (status) => {
    set({ webSocketStatus: status });
  },
  unreadMessageCount: () => {
    return get().messages.filter((m) => !m.isRead).length;
  },
}));
