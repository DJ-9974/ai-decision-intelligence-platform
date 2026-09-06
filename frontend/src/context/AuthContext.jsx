import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const userData = await apiRequest('/api/users/me');
      setUser(userData);
    } catch (err) {
      console.error('Failed to load user profile:', err);
      localStorage.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  const login = async (email, password) => {
    const res = await apiRequest('/api/auth/login', 'POST', { email, password });
    localStorage.setItem('accessToken', res.accessToken);
    localStorage.setItem('refreshToken', res.refreshToken);
    await fetchCurrentUser();
    return res;
  };

  const register = async (firstNameOrObj, lastName, email, password) => {
    let payload;
    if (typeof firstNameOrObj === 'object' && firstNameOrObj !== null) {
      payload = firstNameOrObj;
    } else {
      payload = { firstName: firstNameOrObj, lastName, email, password };
    }
    return await apiRequest('/api/auth/register', 'POST', payload);
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      try {
        await apiRequest('/api/auth/logout', 'POST', { refreshToken });
      } catch (e) {
        console.warn('Logout API failed:', e);
      }
    }
    localStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser: fetchCurrentUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
