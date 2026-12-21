import { create } from 'zustand';
import axios from 'axios';
import { clearDriveCache } from '../hooks/useCloudDrive';

interface User {
  id: string;
  name: string;
  email: string;
  avatarInitials: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (userData: User, token: string) => void;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

// Axios interceptor for JWT
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const getInitialUser = (): User | null => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const initialToken = localStorage.getItem('token');
const initialUser = getInitialUser();

export const useAuthStore = create<AuthState>((set) => ({
  user: initialUser,
  token: initialToken,
  // If we already have a token and user cached, do not block the UI on refresh
  isLoading: !(initialToken && initialUser),
  isAuthenticated: !!initialToken,
  
  login: (userData: User, token: string) => {
    clearDriveCache();
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    set({ user: userData, token, isAuthenticated: true, isLoading: false });
  },
  
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    clearDriveCache();
    set({ user: null, token: null, isAuthenticated: false, isLoading: false });
  },
  
  checkAuth: async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      localStorage.removeItem('user');
      set({ isLoading: false, isAuthenticated: false, user: null });
      return;
    }
    
    try {
      const res = await axios.get('http://localhost:3000/api/auth/me');
      localStorage.setItem('user', JSON.stringify(res.data));
      set({ user: res.data, isAuthenticated: true, isLoading: false });
    } catch (error) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      clearDriveCache();
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
    }
  }
}));
