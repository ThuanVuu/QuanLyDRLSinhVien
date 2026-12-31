import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Clock,
  Users,
  TrendingUp,
  ArrowRight,
  CalendarHeart,
  Calendar,
  MapPin,
  ShieldAlert,
  AlertTriangle,
  Pencil,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ClassificationBadge, EvaluationStatusBadge } from '../components/StatusBadge.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  if (user?.role === 'admin') {
    return <AdminDashboard />;
  }
  return <StudentDashboard />;
}

function StudentDashboard() {
  const { user } = useAuth();
  const [evaluations, setEvaluations] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/evaluations/my'), api.get('/activities')])
      .then(([evalRes, actRes]) => {
        setEvaluations(evalRes.evaluations || []);
        setActivities(actRes.activities || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="empty-state">
        <div className="spinner" />
      </div>
    );
  }

  const approvedList = evaluations.filter((e) => e.status === 'approved');
  const latestApproved = approvedList[0] || null;
  const pendingEvals = evaluations.filter((e) => e.status === 'submitted');
  const avgScore =
    approvedList.length > 0
      ? (approvedList.reduce((acc, e) => acc + (e.final_total || 0), 0) / approvedList.length).toFixed(1)
      : '—';

  const participatedActivities = activities.filter((a) => a.my_status === 'attended');

  return (
    <div>
      {/* Thông báo warning cố định nếu có phiếu đang đợi xét duyệt */}
      {user?.role === 'user' && pendingEvals.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          {pendingEvals.map((ev) => (
            <div
              key={ev.id}
              className="alert alert-warning"
              style={{
                marginBottom: 0,
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
                padding: '14px 16px',
              }}
            >
              <div className="flex-row" style={{ alignItems: 'flex-start', gap: 10 }}>
                <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  <div className="fw-700" style={{ fontSize: '0.92rem' }}>
                    Phiếu điểm rèn luyện {ev.semester_name} đang đợi xét duyệt
                  </div>
                  <div className="text-xs" style={{ marginTop: 2 }}>
                    Điểm tự chấm hiện tại: <strong>{ev.self_total}/100</strong>. Bạn vẫn có thể
                    chỉnh sửa phiếu trong thời gian chờ quản trị viên phê duyệt.
                  </div>
                </div>
              </div>
              <Link
                to={`/self-evaluation?semesterId=${ev.semester_id}`}
                className="btn btn-secondary btn-sm"
                style={{ background: '#ffffff', borderColor: '#fcd34d', color: '#92400e' }}
              >
                <Pencil size={14} /> Chỉnh sửa phiếu
              </Link>
            </div>
          ))}
        </div>
      )}

      <div className="flex-between mb-4">
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Xin chào, {user?.fullName}</h2>
          <p className="text-sm text-muted">
            MSSV: <strong>{user?.studentCode}</strong> · Lớp:{' '}
            <strong>{user?.className || 'Chưa cập nhật'}</strong>
          </p>
        </div>
        {user?.role === 'user' ? (
          <Link to="/self-evaluation" className="btn btn-primary">
            <span>Tự đánh giá học kỳ mới</span>
            <ArrowRight size={16} />
          </Link>
        ) : (
          <Link to="/activities" className="btn btn-primary">
            <span>Quản lý sự kiện & Mã QR</span>
            <ArrowRight size={16} />
          </Link>
        )}
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Điểm học kỳ gần nhất</div>
            <div className="kpi-value">
              {latestApproved ? `${latestApproved.final_total}/100` : '—'}
            </div>
            <div className="kpi-hint">
              {latestApproved ? latestApproved.semester_name : 'Chưa có học kỳ được duyệt'}
            </div>
          </div>
          <div className="kpi-icon blue">
            <Award size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Xếp loại gần nhất</div>
            <div style={{ marginTop: 6 }}>
              <ClassificationBadge classification={latestApproved?.classification} />
            </div>
            <div className="kpi-hint" style={{ marginTop: 8 }}>
              {latestApproved ? latestApproved.semester_name : 'Chưa có xếp loại chính thức'}
            </div>
          </div>
          <div className="kpi-icon emerald">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Điểm TB tích lũy</div>
            <div className="kpi-value">{avgScore}</div>
            <div className="kpi-hint">{approvedList.length} học kỳ đã duyệt</div>
          </div>
          <div className="kpi-icon violet">
            <TrendingUp size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Hoạt động đang mở</div>
            <div className="kpi-value">{activities.length}</div>
            <div className="kpi-hint">
              Đã đăng ký: {activities.filter((a) => a.my_status).length}
            </div>
          </div>
          <div className="kpi-icon amber">
            <CalendarHeart size={20} />
          </div>
        </div>
      </div>

      <div className="grid-dashboard">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Hoạt động đã tham gia</div>
              <div className="card-subtitle">
                Các sự kiện, phong trào bạn đã hoàn tất điểm danh và được cộng điểm rèn luyện
              </div>
            </div>
            <Link to="/activities" className="btn btn-secondary btn-sm">
              Xem tất cả
            </Link>
          </div>

          {participatedActivities.length === 0 ? (
            <div
              style={{
                border: '1.5px dashed var(--border-light)',
                borderRadius: 14,
                background: 'var(--bg-canvas)',
                padding: '38px 20px',
                textAlign: 'center',
              }}
            >
              <div
                className="kpi-icon blue"
                style={{ width: 48, height: 48, borderRadius: 14, margin: '0 auto 12px' }}
              >
                <CalendarHeart size={24} />
              </div>
              <div className="fw-700" style={{ fontSize: '0.96rem', marginBottom: 4 }}>
                Chưa tham gia hoạt động nào
              </div>
              <p className="text-xs text-muted mb-3">
                Hãy đăng ký và điểm danh các sự kiện phong trào của trường để tích lũy điểm rèn
                luyện.
              </p>
              <Link to="/activities" className="btn btn-primary btn-sm">
                Khám phá hoạt động
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {participatedActivities.map((act) => (
                <div
                  key={act.id}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid var(--border-light)',
                    background: 'var(--bg-canvas)',
                  }}
                >
                  <div className="flex-between mb-1">
                    <span className="badge badge-blue">Nhóm tiêu chí {act.criterion_group}</span>
                    <span className="badge badge-emerald">
                      <CheckCircle2 size={12} /> Đã hoàn tất (+{act.my_points_awarded || act.points}đ)
                    </span>
                  </div>
                  <div className="fw-700 text-sm mt-1">{act.title}</div>
                  <div className="flex-row text-xs text-muted mt-1" style={{ gap: 14 }}>
                    <span className="flex-row" style={{ gap: 4 }}>
                      <Calendar size={13} /> {act.event_date}
                      {(act.start_time || act.end_time) &&
                        ` (${act.start_time || '—'} – ${act.end_time || '—'})`}
                    </span>
                    {act.location && (
                      <span className="flex-row" style={{ gap: 4 }}>
                        <MapPin size={13} /> {act.location}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Lịch sử phiếu điểm</div>
              <div className="card-subtitle">Theo dõi trạng thái xét duyệt từng học kỳ</div>
            </div>
          </div>

          {evaluations.length === 0 ? (
            <div className="empty-state">
              <p>Chưa có phiếu đánh giá nào.</p>
              {user?.role === 'user' && (
                <Link to="/self-evaluation" className="btn btn-primary btn-sm mt-2">
                  Bắt đầu tự đánh giá
                </Link>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {evaluations.map((ev) => (
                <div
                  key={ev.id}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid var(--border-light)',
                    background: 'var(--bg-canvas)',
                  }}
                >
                  <div className="flex-between">
                    <div className="fw-700 text-sm">{ev.semester_name}</div>
                    <EvaluationStatusBadge status={ev.status} />
                  </div>
                  <div className="flex-between mt-2">
                    <span className="text-xs text-muted">
                      Tự chấm: <strong>{ev.self_total}</strong>
                      {ev.final_total !== null && (
                        <>
                          {' · '}Chính thức:{' '}
                          <strong style={{ color: 'var(--emerald)' }}>{ev.final_total}</strong>
                        </>
                      )}
                    </span>
                    <ClassificationBadge classification={ev.classification} />
                  </div>
                  {ev.admin_note && (
                    <div className="text-xs text-muted mt-2" style={{ fontStyle: 'italic' }}>
                      Nhận xét: “{ev.admin_note}”
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/stats')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="empty-state">
        <div className="spinner" />
      </div>
    );
  }

  const { stats, semester, recentLogs } = data;
  const distOrder = ['Xuất sắc', 'Tốt', 'Khá', 'Trung bình', 'Yếu', 'Kém'];
  const distMap = new Map((stats.distribution || []).map((d) => [d.classification, d.count]));
  const totalApproved = stats.approved || 1;

  return (
    <div>
      <div className="flex-between mb-4">
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Bảng điều khiển Quản trị viên</h2>
          <p className="text-sm text-muted">
            Học kỳ đang theo dõi: <strong>{semester?.name || 'Chưa có'}</strong>
          </p>
        </div>
        <Link to="/admin/reviews" className="btn btn-primary">
          <span>Duyệt phiếu chờ ({stats.submitted})</span>
          <ArrowRight size={16} />
        </Link>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Tổng số sinh viên</div>
            <div className="kpi-value">{stats.totalStudents}</div>
            <div className="kpi-hint">{stats.totalAdmins} quản trị viên</div>
          </div>
          <div className="kpi-icon blue">
            <Users size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Phiếu chờ duyệt</div>
            <div className="kpi-value">{stats.submitted}</div>
            <div className="kpi-hint">Cần sửa: {stats.rejected}</div>
          </div>
          <div className="kpi-icon amber">
            <Clock size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Đã phê duyệt</div>
            <div className="kpi-value">{stats.approved}</div>
            <div className="kpi-hint">Tổng kỳ này: {stats.total}</div>
          </div>
          <div className="kpi-icon emerald">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Điểm TB kỳ này</div>
            <div className="kpi-value">{stats.avgScore || '—'}</div>
            <div className="kpi-hint">{stats.totalActivities} hoạt động</div>
          </div>
          <div className="kpi-icon violet">
            <TrendingUp size={20} />
          </div>
        </div>
      </div>

      <div className="grid-dashboard">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Phân bố xếp loại điểm rèn luyện</div>
              <div className="card-subtitle">Thống kê trên các phiếu đã phê duyệt kỳ hiện tại</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {distOrder.map((label) => {
              const count = distMap.get(label) || 0;
              const pct = stats.approved ? Math.round((count / totalApproved) * 100) : 0;
              return (
                <div key={label}>
                  <div className="flex-between" style={{ marginBottom: 6 }}>
                    <ClassificationBadge classification={label} />
                    <span className="text-sm fw-700">
                      {count} SV ({pct}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Nhật ký bảo mật gần đây</div>
              <div className="card-subtitle">Theo dõi sự kiện hệ thống theo thời gian thực</div>
            </div>
            <Link to="/admin/security" className="btn btn-secondary btn-sm">
              Xem tất cả
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(recentLogs || []).map((log) => (
              <div
                key={log.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-canvas)',
                }}
              >
                <div className="flex-between">
                  <span className="text-xs fw-700" style={{ color: 'var(--primary)' }}>
                    <ShieldAlert size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
                    {log.action}
                  </span>
                  <span className="text-xs text-muted">{log.created_at}</span>
                </div>
                <div className="text-xs mt-1">{log.details}</div>
                <div className="text-xs text-muted">{log.actor_email}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
