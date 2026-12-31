import { Component, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { clearSessionToken } from './api/client.js';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import SchoolLogo from './components/SchoolLogo.jsx';

const AuthPage = lazy(() => import('./pages/AuthPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const SelfEvaluationPage = lazy(() => import('./pages/SelfEvaluationPage.jsx'));
const ActivitiesPage = lazy(() => import('./pages/ActivitiesPage.jsx'));
const CheckInPage = lazy(() => import('./pages/CheckInPage.jsx'));
const AdminReviewsPage = lazy(() => import('./pages/AdminReviewsPage.jsx'));
const AdminUsersPage = lazy(() => import('./pages/AdminUsersPage.jsx'));
const AdminSecurityPage = lazy(() => import('./pages/AdminSecurityPage.jsx'));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));

function PageLoader() {
  return (
    <div
      style={{
        minHeight: '45vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: 24,
      }}
    >
      <div className="spinner" />
    </div>
  );
}

function resolveRouterBasename() {
  const configured = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '') || '/';
  if (configured === '/') return '/';
  const pathname = window.location.pathname || '/';
  if (pathname.toLowerCase().startsWith(configured.toLowerCase())) {
    return pathname.slice(0, configured.length);
  }
  return configured;
}

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || String(error || 'Unknown error'),
    };
  }

  componentDidCatch(error, info) {
    console.error('[AppErrorBoundary]', error, info);
  }

  handleResetToAuth = () => {
    clearSessionToken();
    const base = import.meta.env.BASE_URL || '/';
    window.location.href = `${base}auth`;
  };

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
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748b', maxWidth: 440 }}>
            Trình duyệt có thể đang lưu bộ nhớ đệm cũ hoặc gặp lỗi dữ liệu. Vui lòng thử tải lại trang hoặc đăng nhập lại.
          </p>
          {this.state.errorMessage && (
            <code
              style={{
                fontSize: '0.76rem',
                color: '#b91c1c',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: 8,
                padding: '6px 10px',
                maxWidth: 520,
                wordBreak: 'break-word',
              }}
            >
              {this.state.errorMessage} ({window.location.pathname})
            </code>
          )}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Tải lại trang
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={this.handleResetToAuth}
            >
              Về trang đăng nhập
            </button>
          </div>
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
  const basename = resolveRouterBasename();
  return (
    <AppErrorBoundary>
      <BrowserRouter basename={basename}>
        <AuthProvider>
          <Suspense fallback={<PageLoader />}>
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
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
