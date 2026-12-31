import { useEffect, useState } from 'react';
import { RefreshCw, Search, ShieldCheck, UserSearch, Calendar, X } from 'lucide-react';
import { api } from '../api/client.js';
import { RoleBadge } from '../components/StatusBadge.jsx';

export default function AdminSecurityPage() {
  const [activeTab, setActiveTab] = useState('management'); // 'management' | 'student'
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLogs = async (
    scope = activeTab,
    keyword = search,
    from = dateFrom,
    to = dateTo
  ) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ scope, limit: '150' });
      if (keyword.trim()) qs.set('search', keyword.trim());
      if (from) qs.set('dateFrom', from);
      if (to) qs.set('dateTo', to);
      const res = await api.get(`/admin/audit-logs?${qs.toString()}`);
      setLogs(res.logs || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSearch('');
    setDateFrom('');
    setDateTo('');
    loadLogs(activeTab, '', '', '');
  }, [activeTab]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    loadLogs(activeTab, search, dateFrom, dateTo);
  };

  const handleClearFilters = () => {
    setSearch('');
    setDateFrom('');
    setDateTo('');
    loadLogs(activeTab, '', '', '');
  };

  const hasFilters = Boolean(search.trim() || dateFrom || dateTo);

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
                ? 'Hiển thị các thao tác quản trị, xét duyệt, tạo sự kiện và phân quyền của Admin & Ban tổ chức'
                : 'Tra cứu lịch sử đăng nhập, nộp phiếu điểm và điểm danh của từng tài khoản sinh viên'}
            </div>
          </div>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => loadLogs(activeTab, search, dateFrom, dateTo)}
          >
            <RefreshCw size={14} /> Làm mới
          </button>
        </div>

        {/* Thanh tìm kiếm & lọc theo ngày tháng cho cả 2 tab */}
        <form
          onSubmit={handleFilterSubmit}
          className="flex-row mb-4"
          style={{
            padding: 14,
            borderRadius: 12,
            background: 'var(--bg-canvas)',
            border: '1px solid var(--border-light)',
            alignItems: 'flex-end',
          }}
        >
          <div style={{ flex: 1, minWidth: 220 }}>
            <label className="form-label" style={{ display: 'block', marginBottom: 4 }}>
              Tìm kiếm theo tài khoản / hành động
            </label>
            <input
              className="input"
              placeholder={
                activeTab === 'management'
                  ? 'Tên, email Admin / Ban tổ chức, hành động...'
                  : 'Tên tài khoản, email, MSSV sinh viên...'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ width: 168 }}>
            <label
              className="form-label flex-row"
              style={{ gap: 4, marginBottom: 4 }}
            >
              <Calendar size={13} /> Từ ngày
            </label>
            <input
              type="date"
              className="input"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>

          <div style={{ width: 168 }}>
            <label
              className="form-label flex-row"
              style={{ gap: 4, marginBottom: 4 }}
            >
              <Calendar size={13} /> Đến ngày
            </label>
            <input
              type="date"
              className="input"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>

          <div className="flex-row">
            <button type="submit" className="btn btn-primary">
              <Search size={15} /> Lọc & Tìm
            </button>
            {hasFilters && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClearFilters}
                title="Xóa bộ lọc"
              >
                <X size={15} /> Xóa lọc
              </button>
            )}
          </div>
        </form>

        {loading ? (
          <div className="empty-state">
            <div className="spinner" />
          </div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            {hasFilters
              ? 'Không tìm thấy nhật ký nào khớp với bộ lọc hiện tại.'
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
