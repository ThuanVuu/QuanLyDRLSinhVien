import { useState, Suspense, lazy } from 'react';
import { KeyRound, User, Camera, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { RoleBadge } from '../components/StatusBadge.jsx';

const AvatarUploadModal = lazy(() => import('../components/AvatarUploadModal.jsx'));

export default function ProfilePage() {
  const { user, refreshUser, addToast } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);

  const initials = (user?.fullName || 'U')
    .split(' ')
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      addToast('Mật khẩu xác nhận không khớp.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await api.put('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      addToast(res.message, 'success');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAvatar = async () => {
    try {
      const res = await api.put('/auth/avatar', { avatarUrl: '' });
      addToast(res.message, 'info');
      await refreshUser();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="grid-2">
      <div className="card">
        <div className="card-header">
          <div className="flex-row">
            <div className="kpi-icon blue" style={{ width: 40, height: 40 }}>
              <User size={20} />
            </div>
            <div>
              <div className="card-title">Thông tin tài khoản</div>
              <div className="card-subtitle">Hồ sơ định danh Trường Cao Đẳng Kinh Tế TP.HCM</div>
            </div>
          </div>
          <RoleBadge role={user?.role} />
        </div>

        {/* Ảnh đại diện & nút tải lên */}
        <div
          className="flex-row mb-4"
          style={{
            gap: 16,
            padding: 14,
            borderRadius: 14,
            background: 'var(--bg-canvas)',
            border: '1px solid var(--border-light)',
          }}
        >
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: '50%',
              overflow: 'hidden',
              background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
              color: 'var(--primary)',
              fontWeight: 800,
              fontSize: '1.2rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              border: '2px solid #ffffff',
              boxShadow: 'var(--shadow-xs)',
            }}
          >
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

          <div style={{ flex: 1, minWidth: 160 }}>
            <div className="fw-700 text-sm">{user?.fullName}</div>
            <div className="text-xs text-muted mb-2">{user?.studentCode}</div>
            <div className="flex-row">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowAvatarModal(true)}
              >
                <Camera size={14} /> Đổi ảnh đại diện
              </button>
              {user?.avatarUrl && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleRemoveAvatar}
                >
                  <Trash2 size={14} /> Xóa ảnh
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Thông tin tài khoản chỉ đọc (chỉ Admin mới có quyền chỉnh sửa trong Quản lý tài khoản) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {[
            ['Họ và tên', user?.fullName],
            ['Mã số sinh viên / Cán bộ', user?.studentCode],
            ['Email đăng nhập', user?.email],
            ['Lớp / Đơn vị', user?.className || 'Chưa cập nhật'],
            ['Khoa / Phòng ban', user?.faculty || 'Chưa cập nhật'],
          ].map(([label, val]) => (
            <div
              key={label}
              className="flex-between"
              style={{
                paddingBottom: 10,
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <span className="text-sm text-muted">{label}</span>
              <span className="text-sm fw-700">{val}</span>
            </div>
          ))}
        </div>

        {user?.role !== 'admin' && (
          <div className="text-xs text-muted mt-3">
            * Để chỉnh sửa thông tin cá nhân (họ tên, MSSV, lớp, khoa), vui lòng liên hệ Quản trị
            viên.
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div className="flex-row">
            <div className="kpi-icon violet" style={{ width: 40, height: 40 }}>
              <KeyRound size={20} />
            </div>
            <div>
              <div className="card-title">Đổi mật khẩu</div>
              <div className="card-subtitle">Sử dụng mật khẩu mạnh để bảo vệ tài khoản</div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Mật khẩu hiện tại *</label>
            <input
              type="password"
              autoComplete="current-password"
              className="input"
              required
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Mật khẩu mới *</label>
            <input
              type="password"
              autoComplete="new-password"
              className="input"
              required
              placeholder="Ít nhất 8 ký tự, chữ hoa, số & ký tự đặc biệt"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Xác nhận mật khẩu mới *</label>
            <input
              type="password"
              autoComplete="new-password"
              className="input"
              required
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
          </button>
        </form>
      </div>

      {showAvatarModal && (
        <Suspense fallback={null}>
          <AvatarUploadModal
            onClose={() => setShowAvatarModal(false)}
            onSaved={() => refreshUser()}
          />
        </Suspense>
      )}
    </div>
  );
}
