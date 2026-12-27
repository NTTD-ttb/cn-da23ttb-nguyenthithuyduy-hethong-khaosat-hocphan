import { createContext, useContext, useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';

const AuthContext = createContext();

const ROLE_LOGIN_ROUTES = {
  sinhvien: '/login',
  giangvien: '/giangvien/login',
  quantrivien: '/admin/login',
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('access_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('access_token');
    const storedRole = localStorage.getItem('user_role');
    const storedUserId = localStorage.getItem('user_id');
    const storedUserName = localStorage.getItem('user_name');

    if (storedToken && storedRole) {
      setToken(storedToken);
      setUser({
        quyen: storedRole,
        role: storedRole,
        manguoidung: storedUserId || '',
        tennguoidung: storedUserName || '',
      });
    }
    setLoading(false);
  }, []);

  const login = async (email, password, expectedRole = null) => {
    try {
      const response = await axiosClient.post('/auth/login', { email, password });
      const { access_token, quyen, manguoidung, tennguoidung } = response;

      if (expectedRole && quyen !== expectedRole) {
        return { success: false, wrongRole: true, quyen, role: quyen };
      }

      localStorage.setItem('access_token', access_token);
      localStorage.setItem('user_role', quyen);
      localStorage.setItem('user_id', manguoidung || '');
      localStorage.setItem('user_name', tennguoidung || '');

      setToken(access_token);
      setUser({
        quyen,
        role: quyen,
        manguoidung,
        tennguoidung,
      });

      return { success: true, role: quyen, quyen, manguoidung, tennguoidung };
    } catch (error) {
      const message =
        error.response?.data?.detail || 'Đăng nhập thất bại. Vui lòng kiểm tra lại!';
      return { success: false, message };
    }
  };

  const logout = () => {
    const currentRole = user?.quyen || localStorage.getItem('user_role');
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_role');
    localStorage.removeItem('user_id');
    localStorage.removeItem('user_name');
    setToken(null);
    setUser(null);
    window.location.href = ROLE_LOGIN_ROUTES[currentRole] || '/login';
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
