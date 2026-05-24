import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '../services/api';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user:  null,
      token: null,
      isAuthenticated: false,

      setSession: ({ token, user }) => {
        if (token) localStorage.setItem('carmeet_token', token);
        set({ user: user || null, token: token || null, isAuthenticated: !!token });
      },

      login: async (email, password) => {
        const data = await api.auth.login({ email, password });
        localStorage.setItem('carmeet_token', data.token);
        set({ user: data.user, token: data.token, isAuthenticated: true });
        return data;
      },

      register: async (name, email, password, role = 'participant') => {
        const data = await api.auth.register({ name, email, password, role });
        if (data.token) {
          localStorage.setItem('carmeet_token', data.token);
          set({ user: data.user, token: data.token, isAuthenticated: true });
        } else {
          // Organizador pendiente de aprobación - no guardar token
          set({ user: data.user, token: null, isAuthenticated: false });
        }
        return data;
      },

      logout: () => {
        localStorage.removeItem('carmeet_token');
        set({ user: null, token: null, isAuthenticated: false });
      },

      refreshUser: async () => {
        try {
          const user = await api.auth.me();
          set({ user });
        } catch {
          get().logout();
        }
      },

      hasRole: (roles) => {
        const { user } = get();
        if (!user) return false;
        return Array.isArray(roles) ? roles.includes(user.role) : user.role === roles;
      },
    }),
    {
      name: 'carmeet-auth',
      partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: state.isAuthenticated }),
    }
  )
);
