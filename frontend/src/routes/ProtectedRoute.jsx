import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const ROLE_HOME_ROUTES = {
  sinhvien: '/student/home',
  giangvien: '/lecturer/home',
  quantrivien: '/admin/dashboard',
};

const ProtectedRoute = ({ allowedRoles }) => {
  const { user, token, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F5FBFA]">
        <div className="text-lg font-medium text-[#087F8C]">Đang tải...</div>
      </div>
    );
  }

  if (!token) {
    if (allowedRoles?.includes('quantrivien')) {
      return <Navigate to="/admin/login" replace />;
    }
    if (allowedRoles?.includes('giangvien')) {
      return <Navigate to="/giangvien/login" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  const currentRole = user?.quyen || user?.role;
  if (allowedRoles && !allowedRoles.includes(currentRole)) {
    const fallback = ROLE_HOME_ROUTES[currentRole] || '/login';
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
