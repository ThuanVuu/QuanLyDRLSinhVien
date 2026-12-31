import { useState, Suspense, lazy } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardCheck,
  CalendarHeart,
  FileCheck2,
  Users,
  ShieldCheck,
  UserCircle,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { RoleBadge } from './StatusBadge.jsx';
import SchoolLogo from './SchoolLogo.jsx';

const AiChatbotWidget = lazy(() => import('./AiChatbotWidget.jsx'));

const PAGE_TITLES = {
  '/': 'Tổng quan điểm rèn luyện',
  '/self-evaluation': 'Tự đánh giá điểm rèn luyện',
  '/activities': 'Sự kiện & Hoạt động phong trào',
  '/checkin': 'Điểm danh sự kiện bằng QR',
  '/admin/reviews': 'Xét duyệt phiếu điểm',
  '/admin/users': 'Quản lý tài khoản',
  '/admin/security': 'Nhật ký bảo mật',
  '/profile': 'Hồ sơ & Bảo mật',
};

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const initials = (user?.fullName || 'U')
    .split(' ')
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const pageTitle = PAGE_TITLES[location.pathname] || 'Cao Đẳng Kinh Tế TP.HCM';
  const closeMobile = () => setSidebarOpen(false);

  const isAdmin = user?.role === 'admin';
  const isUser = user?.role === 'user';

  const mobileTabs = isAdmin
    ? [
        { to: '/', label: 'Tổng quan', icon: LayoutDashboard, end: true },
        { to: '/admin/reviews', label: 'Duyệt điểm', icon: FileCheck2 },
        { to: '/activities', label: 'Sự kiện QR', icon: CalendarHeart },
        { to: '/admin/users', label: 'Tài khoản', icon: Users },
        { to: '/profile', label: 'Hồ sơ', icon: UserCircle },
      ]
    : isUser
      ? [
          { to: '/', label: 'Tổng quan', icon: LayoutDashboard, end: true },
          { to: '/self-evaluation', label: 'Tự đánh giá', icon: ClipboardCheck },
          { to: '/activities', label: 'Sự kiện', icon: CalendarHeart },
          { to: '/profile', label: 'Hồ sơ', icon: UserCircle },
        ]
      : [
          { to: '/', label: 'Tổng quan', icon: LayoutDashboard, end: true },
          { to: '/activities', label: 'Sự kiện QR', icon: CalendarHeart },
          { to: '/profile', label: 'Hồ sơ', icon: UserCircle },
        ];

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          onClick={closeMobile}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.38)',
            zIndex: 38,
          }}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <SchoolLogo size={40} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="brand-title" style={{ fontSize: '0.92rem', lineHeight: 1.25 }}>
              Cao Đẳng Kinh Tế TP.HCM
            </div>
            <div className="brand-subtitle">Quản lý Điểm Rèn Luyện</div>
          </div>
          <button
            className="mobile-menu-btn"
            onClick={closeMobile}
            aria-label="Đóng menu"
            style={{ width: 34, height: 34 }}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Danh mục chính</div>
          <NavLink to="/" end className="nav-link" onClick={closeMobile}>
            <LayoutDashboard size={18} />
            <span>Tổng quan</span>
          </NavLink>

          {isUser && (
            <NavLink to="/self-evaluation" className="nav-link" onClick={closeMobile}>
              <ClipboardCheck size={18} />
              <span>Tự đánh giá DRL</span>
            </NavLink>
          )}

          <NavLink to="/activities" className="nav-link" onClick={closeMobile}>
            <CalendarHeart size={18} />
            <span>Hoạt động phong trào</span>
          </NavLink>

          {isAdmin && (
            <>
              <div className="nav-section-label">Quản trị & Xét duyệt</div>
              <NavLink to="/admin/reviews" className="nav-link" onClick={closeMobile}>
                <FileCheck2 size={18} />
                <span>Duyệt phiếu điểm</span>
              </NavLink>
              <NavLink to="/admin/users" className="nav-link" onClick={closeMobile}>
                <Users size={18} />
                <span>Quản lý tài khoản</span>
              </NavLink>
              <NavLink to="/admin/security" className="nav-link" onClick={closeMobile}>
                <ShieldCheck size={18} />
                <span>Nhật ký bảo mật</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <Link
            to="/profile"
            onClick={closeMobile}
            className={`user-mini-card ${location.pathname === '/profile' ? 'active' : ''}`}
            title="Mở trang Hồ sơ & Mật khẩu"
          >
            <div className="avatar-circle" style={{ overflow: 'hidden' }}>
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                initials
              )}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {user?.fullName}
              </div>
              <div className="text-xs text-muted">{user?.studentCode}</div>
            </div>
            <ChevronRight size={16} color="#94a3b8" style={{ flexShrink: 0 }} />
          </Link>
          <button
            className="btn btn-secondary"
            onClick={logout}
            style={{ width: '100%', marginTop: 10 }}
          >
            <LogOut size={16} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Mở menu"
            >
              <Menu size={20} />
            </button>
            <h1 className="topbar-title">{pageTitle}</h1>
          </div>

          <div className="flex-row" style={{ flexWrap: 'nowrap' }}>
            <RoleBadge role={user?.role} />
            <span className="text-sm text-muted topbar-meta">
              {user?.className || user?.faculty}
            </span>
          </div>
        </header>

        <main className="page-content">
          <Suspense
            fallback={
              <div className="empty-state">
                <div className="spinner" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>

        <Suspense fallback={null}>
          <AiChatbotWidget />
        </Suspense>

        {/* Thanh điều hướng dưới cùng chuyên biệt cho Mobile Web */}
        <nav className="mobile-bottom-nav" aria-label="Điều hướng nhanh trên di động">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `mobile-bottom-item ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={20} />
                <span>{tab.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
