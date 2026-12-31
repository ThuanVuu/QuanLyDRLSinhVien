import { useState } from 'react';
import { KeyRound, ShieldCheck, User } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { RoleBadge } from '../components/StatusBadge.jsx';

export default function ProfilePage() {
  const { user, addToast } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);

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

        <div className="alert alert-info mt-3" style={{ marginBottom: 0 }}>
          <ShieldCheck size={18} style={{ flexShrink: 0 }} />
          <span>
            Phiên làm việc của bạn đang được bảo vệ bằng Cookie <strong>HttpOnly</strong> và mã hóa
            mật khẩu <strong>bcrypt (12 rounds)</strong>.
          </span>
        </div>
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
    </div>
  );
}
