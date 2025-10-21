import { create } from 'zustand';

interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  userId: number | null;
  username: string | null;
  role: string | null;
  login: (authData: { token: string; userId: number; username: string; role: string }) => void;
  logout: () => void;
  initializeAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  token: null,
  userId: null,
  username: null,
  role: null,
  login: (authData) => {
    localStorage.setItem('token', authData.token);
    localStorage.setItem('userId', authData.userId.toString());
    localStorage.setItem('username', authData.username);
    localStorage.setItem('role', authData.role);
    set({
      isAuthenticated: true,
      token: authData.token,
      userId: authData.userId,
      username: authData.username,
      role: authData.role,
    });
  },
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('username');
    localStorage.removeItem('role');
    set({
      isAuthenticated: false,
      token: null,
      userId: null,
      username: null,
      role: null,
    });
  },
  initializeAuth: () => {
    const token = localStorage.getItem('token');
    const userIdStr = localStorage.getItem('userId');
    const username = localStorage.getItem('username');
    const role = localStorage.getItem('role');
    
    if (token && userIdStr && username && role) {
      set({
        isAuthenticated: true,
        token,
        userId: parseInt(userIdStr),
        username,
        role,
      });
    }
  },
}));
