import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import SchoolLogo from './SchoolLogo.jsx';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          background: '#f8fafc',
          padding: 20,
          textAlign: 'center',
        }}
      >
        <SchoolLogo size={48} />
        <div className="spinner" />
        <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>
          Đang kết nối hệ thống Quản lý Điểm Rèn Luyện HCE...
        </div>
      </div>
    );
  }

  if (!user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/auth?redirect=${redirect}`} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
