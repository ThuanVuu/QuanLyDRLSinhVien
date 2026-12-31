import { useEffect, useState } from 'react';
import { RefreshCw, Search, ShieldCheck, UserSearch } from 'lucide-react';
import { api } from '../api/client.js';
import { RoleBadge } from '../components/StatusBadge.jsx';

export default function AdminSecurityPage() {
  const [activeTab, setActiveTab] = useState('management'); // 'management' | 'student'
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLogs = async (scope = activeTab, keyword = search) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ scope, limit: '150' });
      if (keyword.trim()) {
        qs.set('search', keyword.trim());
      }
      const res = await api.get(`/admin/audit-logs?${qs.toString()}`);
      setLogs(res.logs || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs(activeTab, '');
    setSearch('');
  }, [activeTab]);

  const badgeForAction = (action) => {
    if (action.includes('FAILED') || action.includes('LOCK') || action.includes('REJECT')) {
      return 'badge-rose';
    }
    if (action.includes('APPROVE') || action.includes('SUCCESS') || action.includes('REGISTER')) {
      return 'badge-emerald';
    }
    if (action.includes('ROLE') || action.includes('PASSWORD') || action.includes('UPDATE')) {
      return 'badge-violet';
    }
    return 'badge-blue';
  };

  return (
    <div>
      {/* Chuyển giữa Nhật ký Quản trị & Ban tổ chức và Rà soát tài khoản Sinh viên */}
      <div className="auth-tabs mb-4" style={{ maxWidth: 560 }}>
        <button
          type="button"
          className={`auth-tab ${activeTab === 'management' ? 'active' : ''}`}
          onClick={() => setActiveTab('management')}
          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
        >
          <ShieldCheck size={15} />
          <span>Nhật ký Admin & Ban tổ chức</span>
        </button>
        <button
          type="button"
          className={`auth-tab ${activeTab === 'student' ? 'active' : ''}`}
          onClick={() => setActiveTab('student')}
          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
        >
          <UserSearch size={15} />
          <span>Rà soát tài khoản Sinh viên</span>
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">
              {activeTab === 'management'
                ? 'Nhật ký kiểm toán & bảo mật (Admin & Ban tổ chức)'
                : 'Kiểm tra & Rà soát hoạt động tài khoản Sinh viên'}
            </div>
            <div className="card-subtitle">
              {activeTab === 'management'
                ? 'Chỉ hiển thị các thao tác quản trị, xét duyệt, tạo sự kiện và phân quyền của Admin & Ban tổ chức'
                : 'Tra cứu lịch sử đăng nhập, nộp phiếu điểm và điểm danh của từng tài khoản sinh viên'}
            </div>
          </div>

          <div className="flex-row">
            {activeTab === 'student' && (
              <form
                className="flex-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  loadLogs('student', search);
                }}
              >
                <input
                  className="input"
                  style={{ width: 250 }}
                  placeholder="Tìm tên tài khoản, email, MSSV..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  <Search size={14} /> Tìm
                </button>
              </form>
            )}

            <button
              className="btn btn-secondary btn-sm"
              onClick={() => loadLogs(activeTab, search)}
            >
              <RefreshCw size={14} /> Làm mới
            </button>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <div className="spinner" />
          </div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            {activeTab === 'student' && search.trim()
              ? `Không tìm thấy nhật ký nào khớp với "${search}".`
              : 'Chưa có dữ liệu nhật ký trong mục này.'}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Hành động</th>
                  <th>Tài khoản thực hiện</th>
                  {activeTab === 'management' && <th>Vai trò</th>}
                  <th>Chi tiết</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="text-xs text-muted" style={{ whiteSpace: 'nowrap' }}>
                      {new Date(log.created_at).toLocaleString('vi-VN')}
                    </td>
                    <td>
                      <span className={`badge ${badgeForAction(log.action)}`}>{log.action}</span>
                    </td>
                    <td>
                      <div className="text-sm fw-700">
                        {log.actor_name || log.actor_email}
                      </div>
                      <div className="text-xs text-muted">
                        {log.actor_email}
                        {log.actor_student_code ? ` · ${log.actor_student_code}` : ''}
                      </div>
                    </td>
                    {activeTab === 'management' && (
                      <td>
                        {log.actor_role ? (
                          <RoleBadge role={log.actor_role} />
                        ) : (
                          <span className="badge badge-slate">Hệ thống</span>
                        )}
                      </td>
                    )}
                    <td className="text-sm">{log.details}</td>
                    <td className="text-xs text-muted">{log.ip_address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
