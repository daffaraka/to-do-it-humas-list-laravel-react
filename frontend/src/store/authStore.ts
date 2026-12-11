"use client";

import { create } from 'zustand';
import { persist } from 'zustand/middleware';


interface User {
  id: string;
  email: string;
  name: string;
  departmentId: string;
  role: { id: string; name: string };
}

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
}

const clearSessionApiCache = () => {
  if (typeof window === 'undefined') return;
  Object.keys(sessionStorage)
    .filter((key) => key.startsWith('timepro-api-cache:'))
    .forEach((key) => sessionStorage.removeItem(key));
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (user, token) => {
        clearSessionApiCache();
        set({ user, token });
      },
      logout: () => {
        clearSessionApiCache();
        set({ user: null, token: null });
      },
    }),
    {
      name: 'auth-storage',
    }
  )
);
