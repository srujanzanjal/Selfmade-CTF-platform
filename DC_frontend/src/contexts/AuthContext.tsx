import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo } from 'react';
import { api } from '../api/api';

interface User {
  id: number;
  username: string;
  email?: string;
  score: number;
  solves: number;
  role: 'user' | 'admin';
  rank?: number;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, confirmPassword: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('token');
      if (savedToken) {
        try {
          api.setAuthToken(savedToken);
          const userData = await api.getCurrentUser();
          setUser(userData);
          setToken(savedToken);
        } catch (error) {
          localStorage.removeItem('token');
          setToken(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    try {
      const response = await api.login(username, password);
      const { token: newToken } = response;
      
      localStorage.setItem('token', newToken);
      api.setAuthToken(newToken);
      setToken(newToken);
      // Replace login payload with authoritative /me response to ensure correct score
      const fresh = await api.getCurrentUser();
      setUser(fresh);
    } catch (error) {
      throw error;
    }
  }, []);

  const register = useCallback(async (username: string, password: string, confirmPassword: string) => {
    if (password !== confirmPassword) {
      throw new Error('Passwords do not match');
    }

    try {
      const response = await api.register(username, password);
      const { token: newToken, user: userData } = response;
      
      localStorage.setItem('token', newToken);
      api.setAuthToken(newToken);
      setToken(newToken);
      setUser(userData);
    } catch (error) {
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    api.setAuthToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (token) {
      try {
        const userData = await api.getCurrentUser();
        setUser(userData);
      } catch (error) {
        console.error('Failed to refresh user data:', error);
      }
    }
  }, [token]);

  const value = useMemo(() => ({
    user,
    token,
    login,
    register,
    logout,
    loading,
    refreshUser,
  }), [user, token, login, register, logout, loading, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};