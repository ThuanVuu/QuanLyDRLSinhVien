import { Component } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import SchoolLogo from './components/SchoolLogo.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import SelfEvaluationPage from './pages/SelfEvaluationPage.jsx';
import ActivitiesPage from './pages/ActivitiesPage.jsx';
import CheckInPage from './pages/CheckInPage.jsx';
import AdminReviewsPage from './pages/AdminReviewsPage.jsx';
import AdminUsersPage from './pages/AdminUsersPage.jsx';
import AdminSecurityPage from './pages/AdminSecurityPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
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
            padding: 24,
            textAlign: 'center',
          }}
        >
          <SchoolLogo size={52} />
          <h2 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a' }}>
            Đã xảy ra sự cố hiển thị giao diện
          </h2>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748b', maxWidth: 420 }}>
            Trình duyệt có thể đang lưu bộ nhớ đệm cũ. Vui lòng tải lại trang để cập nhật phiên bản mới nhất.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            Tải lại trang
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  const [searchParams] = useSearchParams();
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
          Đang tải giao diện đăng nhập...
        </div>
      </div>
    );
  }
  const redirect = searchParams.get('redirect') || '/';
  return user ? <Navigate to={redirect} replace /> : children;
}

export default function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AuthProvider>
          <Routes>
            <Route
              path="/auth"
              element={
                <PublicOnly>
                  <AuthPage />
                </PublicOnly>
              }
            />

            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route
                path="self-evaluation"
                element={
                  <ProtectedRoute roles={['user']}>
                    <SelfEvaluationPage />
                  </ProtectedRoute>
                }
              />
              <Route path="activities" element={<ActivitiesPage />} />
              <Route
                path="checkin"
                element={
                  <ProtectedRoute roles={['user']}>
                    <CheckInPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin/reviews"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminReviewsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin/users"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminUsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin/security"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminSecurityPage />
                  </ProtectedRoute>
                }
              />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
