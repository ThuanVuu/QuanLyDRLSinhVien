import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getSessionToken, setSessionToken, clearSessionToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4500) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const refreshUser = useCallback(async () => {
    const hasLocalToken = Boolean(getSessionToken());
    try {
      // Nếu chưa có token phiên cục bộ, chỉ đợi tối đa 3.5s để tránh màn hình trắng khi Render đang cold-start
      const res = await api.get('/auth/me', { timeoutMs: hasLocalToken ? 10000 : 3500 });
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    if (res.accessToken) setSessionToken(res.accessToken);
    setUser(res.user);
    addToast(`Chào mừng ${res.user.fullName}!`, 'success');
    return res.user;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    if (res.accessToken) setSessionToken(res.accessToken);
    setUser(res.user);
    addToast('Đăng ký tài khoản thành công!', 'success');
    return res.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất
    } finally {
      clearSessionToken();
      setUser(null);
      addToast('Bạn đã đăng xuất an toàn.', 'info');
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshUser, addToast }}
    >
      {children}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được dùng bên trong AuthProvider');
  }
  return ctx;
}
