import { useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import { api } from '../api/client.js';

export default function AdminSecurityPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/audit-logs?limit=100');
      setLogs(res.logs || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const badgeForAction = (action) => {
    if (action.includes('FAILED') || action.includes('LOCK') || action.includes('REJECT')) {
      return 'badge-rose';
    }
    if (action.includes('APPROVE') || action.includes('SUCCESS') || action.includes('REGISTER')) {
      return 'badge-emerald';
    }
    if (action.includes('ROLE') || action.includes('PASSWORD')) {
      return 'badge-violet';
    }
    return 'badge-blue';
  };

  return (
    <div>
      <div className="grid-3 mb-4">
        {[
          {
            title: 'Xác thực JWT HttpOnly Cookie',
            desc: 'Token phiên không lưu trong localStorage, chống đánh cắp qua XSS kết hợp SameSite=Lax & CSRF header.',
          },
          {
            title: 'Chống Brute-Force & Rate Limit',
            desc: 'Giới hạn tần suất gọi API và tự động khóa tài khoản 15 phút sau 5 lần đăng nhập sai liên tiếp.',
          },
          {
            title: 'Supabase PostgreSQL, RLS & RBAC',
            desc: 'Bật Row Level Security trên toàn bộ bảng Supabase, khóa truy cập trực tiếp từ anon/authenticated và kiểm tra quyền tại server.',
          },
        ].map((item) => (
          <div key={item.title} className="card" style={{ padding: 18 }}>
            <div className="flex-row mb-2">
              <div className="kpi-icon emerald" style={{ width: 34, height: 34 }}>
                <ShieldCheck size={18} />
              </div>
              <div className="fw-700 text-sm">{item.title}</div>
            </div>
            <p className="text-xs text-muted">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Nhật ký kiểm toán & bảo mật (Audit Logs)</div>
            <div className="card-subtitle">Hiển thị 100 sự kiện hệ thống mới nhất</div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={loadLogs}>
            <RefreshCw size={14} /> Làm mới
          </button>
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
                  <th>Thời gian (UTC)</th>
                  <th>Hành động</th>
                  <th>Tài khoản thực hiện</th>
                  <th>Chi tiết</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="text-xs text-muted" style={{ whiteSpace: 'nowrap' }}>
                      {log.created_at}
                    </td>
                    <td>
                      <span className={`badge ${badgeForAction(log.action)}`}>{log.action}</span>
                    </td>
                    <td className="text-sm fw-700">{log.actor_email}</td>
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
