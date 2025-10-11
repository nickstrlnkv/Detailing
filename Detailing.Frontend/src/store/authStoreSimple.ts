import { create } from 'zustand';

interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  username: string | null;
  role: string | null;
  login: (authData: { token: string; username: string; role: string }) => void;
  logout: () => void;
  initializeAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  token: null,
  username: null,
  role: null,
  login: (authData) => {
    localStorage.setItem('token', authData.token);
    localStorage.setItem('username', authData.username);
    localStorage.setItem('role', authData.role);
    set({
      isAuthenticated: true,
      token: authData.token,
      username: authData.username,
      role: authData.role,
    });
  },
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('role');
    set({
      isAuthenticated: false,
      token: null,
      username: null,
      role: null,
    });
  },
  initializeAuth: () => {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    const role = localStorage.getItem('role');
    
    if (token && username && role) {
      set({
        isAuthenticated: true,
        token,
        username,
        role,
      });
    }
  },
}));
