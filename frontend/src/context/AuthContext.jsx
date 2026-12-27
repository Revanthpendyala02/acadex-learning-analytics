import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

const VALID_ROLES = new Set(['admin', 'instructor', 'student']);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      const parsed = saved ? JSON.parse(saved) : null;
      if (parsed && VALID_ROLES.has(parsed.role)) return parsed;
    } catch {
      // ignore invalid JSON
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/api/auth/me')
      .then((res) => {
        if (res.data && VALID_ROLES.has(res.data.role)) {
          setUser(res.data);
          localStorage.setItem('user', JSON.stringify(res.data));
        } else {
          throw new Error('Invalid user payload');
        }
      })
      .catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password });
    const loggedUser = res.data?.user;
    if (!res.data?.access_token || !loggedUser || !VALID_ROLES.has(loggedUser.role)) {
      throw new Error('Unexpected login response from server. Make sure the backend is running.');
    }
    localStorage.setItem('token', res.data.access_token);
    localStorage.setItem('user', JSON.stringify(loggedUser));
    setUser(loggedUser);
    return loggedUser;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const updateUser = (updated) => {
    if (updated && VALID_ROLES.has(updated.role)) {
      localStorage.setItem('user', JSON.stringify(updated));
      setUser(updated);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
