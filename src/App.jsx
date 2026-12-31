import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import SelfEvaluationPage from './pages/SelfEvaluationPage.jsx';
import ActivitiesPage from './pages/ActivitiesPage.jsx';
import CheckInPage from './pages/CheckInPage.jsx';
import AdminReviewsPage from './pages/AdminReviewsPage.jsx';
import AdminUsersPage from './pages/AdminUsersPage.jsx';
import AdminSecurityPage from './pages/AdminSecurityPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  const [searchParams] = useSearchParams();
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" />
      </div>
    );
  }
  const redirect = searchParams.get('redirect') || '/';
  return user ? <Navigate to={redirect} replace /> : children;
}

export default function App() {
  return (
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
  );
}
