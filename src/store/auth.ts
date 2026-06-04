import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, LoginRequest, LoginResponse } from '../../shared/types';
import { api } from '../utils/api';

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<boolean>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      loading: false,
      login: async (credentials) => {
        set({ loading: true });
        try {
          const response = await api.post<LoginResponse>('/api/auth/login', credentials);
          const data = await response.json();
          set({ user: data.user, token: data.token, loading: false });
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },
      logout: () => {
        set({ user: null, token: null });
        localStorage.removeItem('auth-storage');
      },
      checkAuth: async () => {
        const token = localStorage.getItem('auth-storage');
        if (!token) return false;
        try {
          const response = await api.get<User>('/api/auth/me');
          const user = await response.json();
          const authData = JSON.parse(token);
          set({ user, token: authData.state?.token });
          return true;
        } catch {
          set({ user: null, token: null });
          return false;
        }
      },
    }),
    {
      name: 'auth-storage',
    }
  )
);
