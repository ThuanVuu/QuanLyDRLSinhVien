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
  QrCode,
  Sparkles,
  UserCheck,
  UserX,
  Plus,
  FileSpreadsheet,
  Download,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ClassificationBadge, EvaluationStatusBadge } from '../components/StatusBadge.jsx';
import { formatEventDate } from '../utils/dateFormat.js';
import { exportStudentsDrlExcel, exportStudentsDrlCsv } from '../utils/excelExport.js';

export default function DashboardPage() {
  const { user } = useAuth();
  if (user?.role === 'admin') {
    return <AdminDashboard />;
  }
  if (user?.role === 'creator') {
    return <CreatorDashboard />;
  }
  return <StudentDashboard />;
}

const CRITERION_SHORT_NAMES = {
  1: 'Nhóm 1: Ý thức học tập',
  2: 'Nhóm 2: Nội quy & quy chế',
  3: 'Nhóm 3: Chính trị, VH-VN, TDTT',
  4: 'Nhóm 4: Quan hệ cộng đồng',
  5: 'Nhóm 5: Cán bộ lớp & thành tích',
};

function CreatorDashboard() {
  const { user } = useAuth();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/activities')
      .then((res) => setActivities(res.activities || []))
      .catch(() => setActivities([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="empty-state">
        <div className="spinner" />
      </div>
    );
  }

  const todayIso = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date());

  const totalEvents = activities.length;
  const upcomingEvents = activities.filter((a) => (a.event_date || '') >= todayIso);
  const totalRegistered = activities.reduce((sum, a) => sum + (a.registered_count || 0), 0);
  const totalCapacity = activities.reduce((sum, a) => sum + (a.max_participants || 0), 0);
  const totalAttended = activities.reduce((sum, a) => sum + (a.attended_count || 0), 0);
  const totalPendingCheckin = Math.max(0, totalRegistered - totalAttended);

  const fillRate = totalCapacity > 0 ? Math.round((totalRegistered / totalCapacity) * 100) : 0;
  const attendanceRate =
    totalRegistered > 0 ? Math.round((totalAttended / totalRegistered) * 100) : 0;

  // Sự kiện có sinh viên đăng ký nhưng chưa điểm danh hết (cần theo dõi / đối chiếu)
  const needsReconcile = activities.filter(
    (a) => (a.registered_count || 0) > (a.attended_count || 0)
  );
  // Sự kiện sắp đầy chỗ (>= 85%)
  const nearlyFull = activities.filter(
    (a) =>
      a.max_participants > 0 &&
      (a.registered_count || 0) / a.max_participants >= 0.85
  );

  // Phân bổ sự kiện theo 5 nhóm tiêu chí rèn luyện
  const groupCounts = [1, 2, 3, 4, 5].map((g) => ({
    group: g,
    label: CRITERION_SHORT_NAMES[g],
    count: activities.filter((a) => Number(a.criterion_group) === g).length,
  }));
  const maxGroupCount = Math.max(1, ...groupCounts.map((g) => g.count));
  const missingGroups = groupCounts.filter((g) => g.count === 0);

  return (
    <div>
      <div className="flex-between mb-4">
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>
            Không gian Ban tổ chức — {user?.fullName}
          </h2>
          <p className="text-sm text-muted">
            Theo dõi nhanh số lượng đăng ký, tỷ lệ điểm danh QR và tiến độ các sự kiện phong trào.
          </p>
        </div>
        <Link to="/activities" className="btn btn-primary">
          <Plus size={16} />
          <span>Quản lý & Tạo sự kiện</span>
        </Link>
      </div>

      {/* Cảnh báo / Gợi ý hành động nhanh */}
      {(needsReconcile.length > 0 || nearlyFull.length > 0) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          {needsReconcile.length > 0 && (
            <div
              className="alert alert-warning"
              style={{
                marginBottom: 0,
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
                padding: '13px 16px',
              }}
            >
              <div className="flex-row" style={{ alignItems: 'flex-start', gap: 10 }}>
                <AlertTriangle size={19} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  <div className="fw-700 text-sm">
                    Có {needsReconcile.length} sự kiện còn {totalPendingCheckin} lượt sinh viên chưa
                    điểm danh
                  </div>
                  <div className="text-xs" style={{ marginTop: 2 }}>
                    Bạn có thể mở mã QR để sinh viên quét trực tiếp hoặc tải tệp Excel/CSV/Google
                    Sheets lên để đối chiếu điểm danh hàng loạt.
                  </div>
                </div>
              </div>
              <Link
                to="/activities"
                className="btn btn-secondary btn-sm"
                style={{ background: '#ffffff', borderColor: '#fcd34d', color: '#92400e' }}
              >
                <QrCode size={14} /> Mở trang sự kiện
              </Link>
            </div>
          )}

          {nearlyFull.length > 0 && (
            <div className="alert alert-info" style={{ marginBottom: 0 }}>
              <Users size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <div className="text-xs">
                <strong>Sắp hết chỗ:</strong>{' '}
                {nearlyFull
                  .map(
                    (a) =>
                      `${a.title} (${a.registered_count}/${a.max_participants} SV)`
                  )
                  .join(' · ')}{' '}
                — bạn có thể chỉnh sửa tăng số lượng tối đa nếu cần.
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4 KPI dành riêng cho Ban tổ chức */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Tổng sự kiện đang có</div>
            <div className="kpi-value">{totalEvents}</div>
            <div className="kpi-hint">{upcomingEvents.length} sự kiện sắp/đang diễn ra</div>
          </div>
          <div className="kpi-icon blue">
            <CalendarHeart size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Tổng lượt SV đăng ký</div>
            <div className="kpi-value">{totalRegistered}</div>
            <div className="kpi-hint">
              Tỷ lệ lấp đầy: {fillRate}% ({totalRegistered}/{totalCapacity})
            </div>
          </div>
          <div className="kpi-icon violet">
            <Users size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Đã điểm danh hoàn tất</div>
            <div className="kpi-value">{totalAttended}</div>
            <div className="kpi-hint">Tỷ lệ hoàn tất: {attendanceRate}%</div>
          </div>
          <div className="kpi-icon emerald">
            <UserCheck size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Chưa điểm danh</div>
            <div className="kpi-value">{totalPendingCheckin}</div>
            <div className="kpi-hint">
              {needsReconcile.length} sự kiện cần đối chiếu
            </div>
          </div>
          <div className="kpi-icon amber">
            <UserX size={20} />
          </div>
        </div>
      </div>

      <div className="grid-dashboard">
        {/* Danh sách tiến độ đăng ký & điểm danh từng sự kiện */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Tiến độ đăng ký & điểm danh sự kiện</div>
              <div className="card-subtitle">
                Theo dõi lượng tham gia và trạng thái hoàn tất từng hoạt động
              </div>
            </div>
            <Link to="/activities" className="btn btn-secondary btn-sm">
              Quản lý tất cả
            </Link>
          </div>

          {activities.length === 0 ? (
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
                Chưa có sự kiện nào được tạo
              </div>
              <p className="text-xs text-muted mb-3">
                Bắt đầu tạo hoạt động đầu tiên hoặc nhờ Trợ lý AI tạo sự kiện kèm mã QR nhanh chóng.
              </p>
              <Link to="/activities" className="btn btn-primary btn-sm">
                <Plus size={14} /> Tạo sự kiện mới
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {activities.slice(0, 6).map((act) => {
                const regPct =
                  act.max_participants > 0
                    ? Math.min(100, Math.round(((act.registered_count || 0) / act.max_participants) * 100))
                    : 0;
                const attPct =
                  (act.registered_count || 0) > 0
                    ? Math.round(((act.attended_count || 0) / act.registered_count) * 100)
                    : 0;
                const isUpcoming = (act.event_date || '') >= todayIso;

                return (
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
                      <div className="flex-row" style={{ gap: 6 }}>
                        <span className="badge badge-blue">Nhóm {act.criterion_group}</span>
                        <span className="badge badge-emerald">+{act.points}đ</span>
                      </div>
                      <span className={`badge ${isUpcoming ? 'badge-violet' : 'badge-slate'}`}>
                        {isUpcoming ? 'Sắp / Đang diễn ra' : 'Đã qua ngày'}
                      </span>
                    </div>

                    <div className="fw-700 text-sm mt-1">{act.title}</div>

                    <div className="flex-row text-xs text-muted mt-1" style={{ gap: 14 }}>
                      <span className="flex-row" style={{ gap: 4 }}>
                        <Calendar size={13} /> {formatEventDate(act.event_date)}
                        {(act.start_time || act.end_time) &&
                          ` (${act.start_time || '—'} – ${act.end_time || '—'})`}
                      </span>
                      {act.location && (
                        <span className="flex-row" style={{ gap: 4 }}>
                          <MapPin size={13} /> {act.location}
                        </span>
                      )}
                    </div>

                    <div className="flex-between text-xs mt-2 mb-1">
                      <span className="text-muted">
                        Đăng ký:{' '}
                        <strong>
                          {act.registered_count || 0}/{act.max_participants}
                        </strong>{' '}
                        ({regPct}%)
                      </span>
                      <span style={{ color: '#047857', fontWeight: 700 }}>
                        Đã điểm danh: {act.attended_count || 0}/{act.registered_count || 0} ({attPct}%)
                      </span>
                    </div>
                    <div className="progress-track" style={{ height: 6 }}>
                      <div className="progress-fill" style={{ width: `${regPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cột phải: Phân bổ 5 nhóm tiêu chí + Gợi ý quản lý */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Phân bổ theo 5 nhóm tiêu chí</div>
                <div className="card-subtitle">
                  Giúp cân đối hoạt động giữa các nhóm điểm rèn luyện
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {groupCounts.map((g) => (
                <div key={g.group}>
                  <div className="flex-between text-xs mb-1">
                    <span className="fw-700" style={{ color: 'var(--text-primary)' }}>
                      {g.label}
                    </span>
                    <span className="text-muted fw-700">{g.count} sự kiện</span>
                  </div>
                  <div className="progress-track" style={{ height: 7 }}>
                    <div
                      className="progress-fill"
                      style={{
                        width: `${g.count > 0 ? Math.max(8, Math.round((g.count / maxGroupCount) * 100)) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {missingGroups.length > 0 && (
              <div
                className="text-xs mt-3"
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#1d4ed8',
                }}
              >
                <strong>Gợi ý bổ sung:</strong> Hiện chưa có hoạt động cho{' '}
                {missingGroups.map((g) => `Nhóm ${g.group}`).join(', ')}. Bạn có thể tạo thêm để
                sinh viên có nhiều cơ hội tích lũy điểm đồng đều hơn.
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-title mb-2" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={16} color="#2563eb" />
              <span>Mẹo quản lý nhanh</span>
            </div>
            <ul
              className="text-xs text-muted"
              style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, lineHeight: 1.55 }}
            >
              <li>
                Bấm nút <strong>Trợ lý AI</strong> ở góc dưới phải để nhờ tạo nhanh sự kiện mới và
                nhận ngay mã QR điểm danh.
              </li>
              <li>
                Trong trang <strong>Hoạt động phong trào</strong>, bạn có thể <strong>chỉnh sửa</strong>{' '}
                thông tin sự kiện, <strong>xóa</strong> sự kiện không còn tổ chức, tải mẫu{' '}
                <code>.xlsx</code> có checkbox và <strong>đối chiếu điểm danh</strong> hàng loạt.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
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
      .catch(() => {
        setEvaluations([]);
        setActivities([]);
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
                      <Calendar size={13} /> {formatEventDate(act.event_date)}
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
  const { addToast } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [exportingType, setExportingType] = useState('');

  useEffect(() => {
    api
      .get('/admin/stats')
      .then((res) => setData(res))
      .catch((err) => setLoadErr(err?.message || 'Không thể tải dữ liệu thống kê.'))
      .finally(() => setLoading(false));
  }, []);

  const handleExportDrl = async (format) => {
    if (exportingType) return;
    setExportingType(format);
    try {
      const qs = data?.semester?.id ? `?semesterId=${data.semester.id}` : '';
      const res = await api.get(`/admin/drl-export${qs}`);
      if (format === 'xlsx') {
        exportStudentsDrlExcel(res.semester, res.summary, res.rows || []);
        addToast(
          `Đã xuất file Excel (.xlsx) điểm rèn luyện của ${res.rows?.length || 0} sinh viên!`,
          'success'
        );
      } else {
        exportStudentsDrlCsv(res.semester, res.rows || []);
        addToast(
          `Đã xuất file CSV (.csv) điểm rèn luyện của ${res.rows?.length || 0} sinh viên!`,
          'success'
        );
      }
    } catch (err) {
      addToast(err?.message || 'Không thể xuất danh sách điểm rèn luyện.', 'error');
    } finally {
      setExportingType('');
    }
  };

  if (loading) {
    return (
      <div className="empty-state">
        <div className="spinner" />
      </div>
    );
  }

  if (!data || !data.stats) {
    return (
      <div className="card empty-state">
        <p style={{ marginBottom: 12 }}>{loadErr || 'Không thể tải bảng điều khiển.'}</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>
          Thử tải lại
        </button>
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
        <div className="flex-row">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={Boolean(exportingType)}
            onClick={() => handleExportDrl('xlsx')}
            title="Xuất bảng điểm rèn luyện toàn bộ sinh viên dạng Excel định dạng đẹp"
          >
            <FileSpreadsheet size={16} color="#059669" />
            <span>{exportingType === 'xlsx' ? 'Đang xuất...' : 'Xuất .XLSX'}</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={Boolean(exportingType)}
            onClick={() => handleExportDrl('csv')}
            title="Xuất bảng điểm rèn luyện toàn bộ sinh viên dạng CSV (UTF-8)"
          >
            <Download size={16} />
            <span>{exportingType === 'csv' ? 'Đang xuất...' : 'Xuất .CSV'}</span>
          </button>
          <Link to="/admin/reviews" className="btn btn-primary">
            <span>Duyệt phiếu chờ ({stats.submitted})</span>
            <ArrowRight size={16} />
          </Link>
        </div>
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
              <div className="card-title">Đồ thị phân bố xếp loại điểm rèn luyện</div>
              <div className="card-subtitle">
                Số lượng sinh viên theo từng mức xếp loại (phiếu đã phê duyệt kỳ hiện tại)
              </div>
            </div>
          </div>

          <ClassificationLineChart
            labels={distOrder}
            counts={distOrder.map((label) => distMap.get(label) || 0)}
            totalApproved={stats.approved || 0}
          />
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
                  <span className="text-xs text-muted">
                    {log.created_at ? new Date(log.created_at).toLocaleString('vi-VN') : ''}
                  </span>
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

function ClassificationLineChart({ labels, counts, totalApproved }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const width = 560;
  const height = 250;
  const padLeft = 42;
  const padRight = 24;
  const padTop = 30;
  const padBottom = 42;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const maxVal = Math.max(4, ...counts);
  const yStep = Math.ceil(maxVal / 4);
  const yMax = yStep * 4;
  const yTicks = [0, yStep, yStep * 2, yStep * 3, yMax];

  const points = labels.map((label, idx) => {
    const x = padLeft + (plotW / (labels.length - 1)) * idx;
    const y = padTop + plotH - (counts[idx] / yMax) * plotH;
    const pct = totalApproved > 0 ? Math.round((counts[idx] / totalApproved) * 100) : 0;
    return { label, count: counts[idx], pct, x, y };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  return (
    <div>
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', minWidth: 360, height: 'auto', display: 'block' }}
          role="img"
          aria-label="Đồ thị đường số lượng sinh viên theo từng loại điểm rèn luyện"
        >
          <defs>
            <linearGradient id="drlAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Đường lưới ngang và nhãn trục Y */}
          {yTicks.map((tick) => {
            const y = padTop + plotH - (tick / yMax) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="11"
                  fontWeight="600"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Vùng tô mờ dưới đường đồ thị */}
          <path d={areaPath} fill="url(#drlAreaGrad)" />

          {/* Đường đồ thị chính */}
          <path
            d={linePath}
            fill="none"
            stroke="#2563EB"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Các điểm dữ liệu & nhãn trục X */}
          {points.map((p, idx) => {
            const isHover = hoveredIdx === idx;
            return (
              <g
                key={p.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHover ? 7 : 5.5}
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                <text
                  x={p.x}
                  y={p.y - 12}
                  textAnchor="middle"
                  fill={isHover ? '#1D4ED8' : '#0F172A'}
                  fontSize="11.5"
                  fontWeight="700"
                >
                  {p.count} SV
                </text>
                <text
                  x={p.x}
                  y={height - 14}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="11.5"
                  fontWeight="600"
                >
                  {p.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Tóm tắt nhanh tỷ lệ % theo từng mức xếp loại */}
      <div
        className="flex-row mt-2"
        style={{
          justifyContent: 'space-between',
          padding: '10px 12px',
          borderRadius: 12,
          background: 'var(--bg-canvas)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {points.map((p) => (
          <div key={p.label} style={{ textAlign: 'center', minWidth: 70 }}>
            <ClassificationBadge classification={p.label} />
            <div className="text-xs fw-700 mt-1">
              {p.count} SV <span className="text-muted">({p.pct}%)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
