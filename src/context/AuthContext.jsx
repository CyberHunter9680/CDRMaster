import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = sessionStorage.getItem('cdr_auth_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => sessionStorage.getItem('cdr_auth_token') || '');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function verifySession() {
      if (token) {
        try {
          const res = await api.getMe();
          if (res.user) {
            setUser(res.user);
            sessionStorage.setItem('cdr_auth_user', JSON.stringify(res.user));
          }
        } catch (err) {
          console.warn('Session expired, logging out');
          logout();
        }
      }
      setLoading(false);
    }
    verifySession();
  }, [token]);

  const login = async (email, password) => {
    const res = await api.login(email, password);
    if (res.success && res.token) {
      setToken(res.token);
      setUser(res.user);
      sessionStorage.setItem('cdr_auth_token', res.token);
      sessionStorage.setItem('cdr_auth_user', JSON.stringify(res.user));
      return { success: true };
    }
    return { success: false, error: res.error || 'Login failed' };
  };

  const register = async (data) => {
    const res = await api.register(data);
    if (res.success && res.token) {
      setToken(res.token);
      setUser(res.user);
      sessionStorage.setItem('cdr_auth_token', res.token);
      sessionStorage.setItem('cdr_auth_user', JSON.stringify(res.user));
      return { success: true };
    }
    return { success: false, error: res.error || 'Registration failed' };
  };

  const logout = () => {
    setToken('');
    setUser(null);
    sessionStorage.removeItem('cdr_auth_token');
    sessionStorage.removeItem('cdr_auth_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
