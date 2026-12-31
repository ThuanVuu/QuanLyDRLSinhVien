import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  GraduationCap,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

function getPasswordStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

export default function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';

  const [mode, setMode] = useState('login');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    fullName: '',
    studentCode: '',
    email: '',
    className: '',
    faculty: '',
    password: '',
  });

  const pwStrength = getPasswordStrength(regForm.password);
  const strengthLabels = ['Rất yếu', 'Yếu', 'Trung bình', 'Khá mạnh', 'Mạnh', 'Rất mạnh'];
  const strengthColors = ['#cbd5e1', '#ef4444', '#f59e0b', '#3b82f6', '#10b981', '#059669'];

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(loginForm);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(regForm);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email, password) => {
    setMode('login');
    setError('');
    setLoginForm({ email, password });
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand-header">
          <div className="brand-logo" style={{ width: 48, height: 48, borderRadius: 14 }}>
            <GraduationCap size={26} />
          </div>
          <div>
            <div style={{ fontSize: '1.22rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
              UniScore DRL
            </div>
            <div className="text-xs text-muted">Cổng Quản Lý Điểm Rèn Luyện Sinh Viên</div>
          </div>
        </div>

        <div style={{ marginBottom: 20, textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.42rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            {mode === 'login' ? 'Đăng nhập hệ thống' : 'Tạo tài khoản sinh viên'}
          </h2>
          <p className="text-sm text-muted mt-1">
            {mode === 'login'
              ? 'Nhập email và mật khẩu để truy cập không gian làm việc.'
              : 'Đăng ký mới dành cho sinh viên. Quyền quản trị được cấp bởi Admin.'}
          </p>
        </div>

        <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Tạo tài khoản
            </button>
          </div>

          {error && (
            <div className="alert alert-error">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label className="form-label">Email trường học</label>
                <input
                  type="email"
                  autoComplete="email"
                  className="input"
                  placeholder="sv001@uniscore.edu.vn"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Mật khẩu</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="input"
                    placeholder="Nhập mật khẩu của bạn"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    required
                    style={{ paddingRight: 44 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      color: '#64748b',
                      padding: 4,
                    }}
                    aria-label="Hiện/ẩn mật khẩu"
                  >
                    {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
                style={{ width: '100%', padding: '11px 16px', marginTop: 6 }}
              >
                {submitting ? 'Đang xác thực...' : 'Đăng nhập'}
              </button>

              <div
                style={{
                  marginTop: 22,
                  padding: 14,
                  borderRadius: 12,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                }}
              >
                <div className="text-xs fw-700 text-muted mb-2">
                  Tài khoản dùng thử nhanh:
                </div>
                <div className="flex-row">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fillDemo('admin@uniscore.edu.vn', 'Admin@123456')}
                  >
                    Admin
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fillDemo('creator@uniscore.edu.vn', 'Creator@123456')}
                  >
                    Creator
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fillDemo('sv001@uniscore.edu.vn', 'Student@123')}
                  >
                    Sinh viên 01
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister}>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Họ và tên *</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Nguyễn Văn A"
                    value={regForm.fullName}
                    onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Mã số sinh viên *</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="22110099"
                    value={regForm.studentCode}
                    onChange={(e) => setRegForm({ ...regForm, studentCode: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  autoComplete="email"
                  className="input"
                  placeholder="sinhvien@uniscore.edu.vn"
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  required
                />
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Lớp sinh hoạt</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="KTPM2022A"
                    value={regForm.className}
                    onChange={(e) => setRegForm({ ...regForm, className: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Khoa / Viện</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Công nghệ Thông tin"
                    value={regForm.faculty}
                    onChange={(e) => setRegForm({ ...regForm, faculty: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Mật khẩu mạnh *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="input"
                    placeholder="Tối thiểu 8 ký tự, chữ hoa, số & ký tự đặc biệt"
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    required
                    style={{ paddingRight: 44 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      color: '#64748b',
                      padding: 4,
                    }}
                  >
                    {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {regForm.password.length > 0 && (
                  <div style={{ marginTop: 6 }}>
                    <div className="progress-track" style={{ height: 6 }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${(pwStrength / 5) * 100}%`,
                          background: strengthColors[pwStrength],
                          transition: 'all 0.2s ease',
                        }}
                      />
                    </div>
                    <div className="text-xs text-muted mt-1">
                      Độ mạnh:{' '}
                      <strong style={{ color: strengthColors[pwStrength] }}>
                        {strengthLabels[pwStrength]}
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
                style={{ width: '100%', padding: '11px 16px', marginTop: 6 }}
              >
                {submitting ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản'}
              </button>
            </form>
          )}
      </div>

      <div className="text-xs text-muted" style={{ marginTop: 20, textAlign: 'center' }}>
        © 2026 UniScore — Hệ thống Quản lý Điểm Rèn Luyện Sinh Viên
      </div>
    </div>
  );
}
