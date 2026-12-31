import { useEffect, useState } from 'react';
import { UserPlus, Lock, Unlock, Shield, Search, X } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { RoleBadge } from '../components/StatusBadge.jsx';

export default function AdminUsersPage() {
  const { user: currentUser, addToast } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    studentCode: '',
    email: '',
    className: '',
    faculty: '',
    role: 'user',
    password: '',
  });

  const loadUsers = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (roleFilter) qs.set('role', roleFilter);
      if (search.trim()) qs.set('search', search.trim());
      const res = await api.get(`/admin/users?${qs.toString()}`);
      setUsers(res.users || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const rawEmail = form.email.trim().toLowerCase();
      const preparedEmail =
        form.role === 'user' && rawEmail && !rawEmail.includes('@')
          ? `${rawEmail}@kthcm.edu.vn`
          : rawEmail;
      const res = await api.post('/admin/users', { ...form, email: preparedEmail });
      addToast(res.message, 'success');
      setShowCreate(false);
      setForm({
        fullName: '',
        studentCode: '',
        email: '',
        className: '',
        faculty: '',
        role: 'user',
        password: '',
      });
      loadUsers();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleRoleChange = async (u, nextRole) => {
    if (nextRole === u.role) return;
    try {
      const res = await api.patch(`/admin/users/${u.id}/role`, { role: nextRole });
      addToast(res.message, 'success');
      loadUsers();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleToggleActive = async (u) => {
    try {
      const res = await api.patch(`/admin/users/${u.id}/toggle-active`);
      addToast(res.message, 'info');
      loadUsers();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Quản lý tài khoản & Phân quyền (RBAC)</div>
            <div className="card-subtitle">
              Tạo tài khoản mới, phân quyền Admin / Sinh viên và khóa hoặc mở khóa tài khoản.
            </div>
          </div>

          <div className="flex-row">
            <select
              className="select"
              style={{ width: 170 }}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="">Tất cả vai trò</option>
              <option value="user">Sinh viên</option>
              <option value="creator">Creator (Sự kiện)</option>
              <option value="admin">Quản trị viên</option>
            </select>

            <form
              className="flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                loadUsers();
              }}
            >
              <input
                className="input"
                style={{ width: 190 }}
                placeholder="Tìm tên, email, MSSV..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button className="btn btn-secondary" type="submit">
                <Search size={16} />
              </button>
            </form>

            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
              <UserPlus size={16} /> Tạo tài khoản
            </button>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <div className="spinner" />
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Họ tên & Email</th>
                  <th>Mã số</th>
                  <th>Lớp / Khoa</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: 'right' }}>Phân quyền & Bảo mật</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="fw-700">{u.full_name}</div>
                        <div className="text-xs text-muted">{u.email}</div>
                      </td>
                      <td className="fw-700 text-sm">{u.student_code}</td>
                      <td>
                        <div className="text-sm">{u.class_name || '—'}</div>
                        <div className="text-xs text-muted">{u.faculty}</div>
                      </td>
                      <td>
                        <RoleBadge role={u.role} />
                      </td>
                      <td>
                        {u.is_active ? (
                          <span className="badge badge-emerald">Đang hoạt động</span>
                        ) : (
                          <span className="badge badge-rose">Đã khóa</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="flex-row" style={{ justifyContent: 'flex-end' }}>
                          <select
                            className="select"
                            disabled={isSelf}
                            value={u.role}
                            onChange={(e) => handleRoleChange(u, e.target.value)}
                            style={{ width: 140, minHeight: 34, padding: '4px 10px', fontSize: '0.8rem' }}
                            aria-label="Đổi vai trò"
                          >
                            <option value="user">Sinh viên</option>
                            <option value="creator">Creator</option>
                            <option value="admin">Quản trị viên</option>
                          </select>
                          <button
                            className={`btn btn-sm ${u.is_active ? 'btn-danger' : 'btn-success'}`}
                            disabled={isSelf}
                            onClick={() => handleToggleActive(u)}
                          >
                            {u.is_active ? <Lock size={14} /> : <Unlock size={14} />}
                            <span>{u.is_active ? 'Khóa' : 'Mở khóa'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="card-title">Tạo tài khoản mới</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowCreate(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Họ và tên *</label>
                    <input
                      className="input"
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mã số SV / Cán bộ *</label>
                    <input
                      className="input"
                      required
                      value={form.studentCode}
                      onChange={(e) => setForm({ ...form, studentCode: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">
                      Email * {form.role === 'user' ? '(tự thêm @kthcm.edu.vn)' : ''}
                    </label>
                    {form.role === 'user' ? (
                      <div style={{ display: 'flex', alignItems: 'stretch' }}>
                        <input
                          type="text"
                          className="input"
                          required
                          placeholder="sv004"
                          value={form.email}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              email: e.target.value.replace(/@kthcm\.edu\.vn$/i, ''),
                            })
                          }
                          style={{
                            borderTopRightRadius: 0,
                            borderBottomRightRadius: 0,
                            borderRight: 'none',
                          }}
                        />
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '0 10px',
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--border-light)',
                            borderTopRightRadius: 10,
                            borderBottomRightRadius: 10,
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            color: 'var(--text-secondary)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          @kthcm.edu.vn
                        </span>
                      </div>
                    ) : (
                      <input
                        type="email"
                        className="input"
                        required
                        placeholder="ten@kthcm.edu.vn"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                      />
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Vai trò phân quyền *</label>
                    <select
                      className="select"
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                    >
                      <option value="user">Sinh viên (user)</option>
                      <option value="creator">Creator — Sinh viên + Tạo sự kiện & QR (creator)</option>
                      <option value="admin">Quản trị viên (admin)</option>
                    </select>
                  </div>
                </div>

                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Lớp / Phòng ban</label>
                    <input
                      className="input"
                      value={form.className}
                      onChange={(e) => setForm({ ...form, className: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Khoa / Đơn vị</label>
                    <input
                      className="input"
                      value={form.faculty}
                      onChange={(e) => setForm({ ...form, faculty: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Mật khẩu khởi tạo *</label>
                  <input
                    type="password"
                    className="input"
                    required
                    placeholder="Ít nhất 8 ký tự, chữ hoa, chữ thường, số & ký tự đặc biệt"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreate(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  Tạo tài khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
