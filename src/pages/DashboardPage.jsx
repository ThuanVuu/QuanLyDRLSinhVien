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
  Lock,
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
  1: 'Ý thức học tập',
  2: 'Nội quy & quy chế',
  3: 'Chính trị, VH-VN, TDTT',
  4: 'Quan hệ cộng đồng',
  5: 'Cán bộ lớp & thành tích',
};

const CLASSIFICATION_COLORS = {
  'Xuất sắc': '#059669',
  'Tốt': '#2563eb',
  'Khá': '#7c3aed',
  'Trung bình': '#d97706',
  'Yếu': '#ea580c',
  'Kém': '#dc2626',
};

function getLogAccent(action = '') {
  const up = String(action).toUpperCase();
  if (up.includes('FAIL') || up.includes('LOCK') || up.includes('REJECT') || up.includes('DELETE')) {
    return { accent: 'accent-rose', badge: 'badge-rose' };
  }
  if (up.includes('APPROVE') || up.includes('SUCCESS') || up.includes('REGISTER') || up.includes('CREATE')) {
    return { accent: 'accent-emerald', badge: 'badge-emerald' };
  }
  if (up.includes('ROLE') || up.includes('PASSWORD') || up.includes('UPDATE') || up.includes('CLOSE')) {
    return { accent: 'accent-violet', badge: 'badge-violet' };
  }
  return { accent: 'accent-g1', badge: 'badge-blue' };
}

function EventProgressCard({ activities, todayIso }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Tiến độ đăng ký & điểm danh sự kiện</div>
          <div className="card-subtitle">
            Theo dõi lượng tham gia, trạng thái chốt QR và tỷ lệ hoàn tất từng hoạt động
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
            borderRadius: 16,
            background: '#fafcff',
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
        <div className="dash-sublist">
          {activities.slice(0, 6).map((act) => {
            const groupNum = Number(act.criterion_group) || 1;
            const regCount = act.registered_count || 0;
            const attCount = act.attended_count || 0;
            const regPct =
              act.max_participants > 0
                ? Math.min(100, Math.round((regCount / act.max_participants) * 100))
                : 0;
            const attPct = regCount > 0 ? Math.min(100, Math.round((attCount / regCount) * 100)) : 0;
            const isUpcoming = (act.event_date || '') >= todayIso;

            return (
              <div key={act.id} className={`dash-subcard accent-g${groupNum}`}>
                <div className="flex-between" style={{ gap: 8 }}>
                  <div className="flex-row" style={{ gap: 6 }}>
                    <span className="badge badge-blue">Nhóm {groupNum}</span>
                    <span className="badge badge-emerald">+{act.points}đ</span>
                  </div>
                  {act.attendance_closed ? (
                    <span className="badge badge-slate">
                      <Lock size={11} /> Đã chốt điểm danh
                    </span>
                  ) : (
                    <span className={`badge ${isUpcoming ? 'badge-violet' : 'badge-slate'}`}>
                      {isUpcoming ? 'Sắp / Đang diễn ra' : 'Đã qua ngày'}
                    </span>
                  )}
                </div>

                <div className="fw-700 text-sm mt-2" style={{ lineHeight: 1.4 }}>
                  {act.title}
                </div>

                <div className="dash-meta-chips">
                  <span className="dash-meta-chip">
                    <Calendar size={12} /> {formatEventDate(act.event_date)}
                    {(act.start_time || act.end_time) &&
                      ` · ${act.start_time || '—'}–${act.end_time || '—'}`}
                  </span>
                  {act.location && (
                    <span className="dash-meta-chip">
                      <MapPin size={12} /> {act.location}
                    </span>
                  )}
                </div>

                <div className="dash-dual-metrics">
                  <div>
                    <div className="dash-metric-label">
                      <span className="text-muted">Đăng ký</span>
                      <span className="fw-700" style={{ color: '#1d4ed8' }}>
                        {regCount}/{act.max_participants} ({regPct}%)
                      </span>
                    </div>
                    <div className="progress-track" style={{ height: 6 }}>
                      <div className="progress-fill" style={{ width: `${regPct}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="dash-metric-label">
                      <span className="text-muted">Điểm danh</span>
                      <span className="fw-700" style={{ color: '#047857' }}>
                        {attCount}/{regCount} ({attPct}%)
                      </span>
                    </div>
                    <div className="progress-track" style={{ height: 6 }}>
                      <div className="progress-fill emerald" style={{ width: `${attPct}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CriterionDistributionCard({ activities }) {
  const groupCounts = [1, 2, 3, 4, 5].map((g) => ({
    group: g,
    label: CRITERION_SHORT_NAMES[g],
    count: activities.filter((a) => Number(a.criterion_group) === g).length,
  }));
  const maxGroupCount = Math.max(1, ...groupCounts.map((g) => g.count));
  const missingGroups = groupCounts.filter((g) => g.count === 0);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Phân bổ sự kiện theo 5 nhóm tiêu chí</div>
          <div className="card-subtitle">
            Giúp cân đối hoạt động giữa các nhóm điểm rèn luyện
          </div>
        </div>
      </div>

      <div className="dash-sublist" style={{ gap: 10 }}>
        {groupCounts.map((g) => (
          <div key={g.group} className="criterion-row-card">
            <div className="flex-between mb-2" style={{ gap: 10 }}>
              <div className="flex-row" style={{ gap: 10, flexWrap: 'nowrap', minWidth: 0 }}>
                <span className={`criterion-num-badge g${g.group}`}>N{g.group}</span>
                <span
                  className="text-xs fw-700"
                  style={{
                    color: 'var(--text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {g.label}
                </span>
              </div>
              <span className="badge badge-slate" style={{ fontSize: '0.72rem' }}>
                {g.count} sự kiện
              </span>
            </div>
            <div className="progress-track" style={{ height: 7 }}>
              <div
                className={`progress-fill g${g.group}`}
                style={{
                  width: `${g.count > 0 ? Math.max(8, Math.round((g.count / maxGroupCount) * 100)) : 0}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {missingGroups.length > 0 && (
        <div className="alert alert-info mt-3" style={{ marginBottom: 0 }}>
          <Sparkles size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <div className="text-xs">
            <strong>Gợi ý bổ sung:</strong> Hiện chưa có hoạt động cho{' '}
            {missingGroups.map((g) => `Nhóm ${g.group}`).join(', ')}. Bạn có thể tạo thêm để sinh
            viên có cơ hội tích lũy điểm đồng đều hơn.
          </div>
        </div>
      )}
    </div>
  );
}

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
  const upcomingEvents = activities.filter(
    (a) => !a.attendance_closed && (a.event_date || '') >= todayIso
  );
  const closedEventsCount = activities.filter((a) => a.attendance_closed).length;
  const totalRegistered = activities.reduce((sum, a) => sum + (a.registered_count || 0), 0);
  const totalCapacity = activities.reduce((sum, a) => sum + (a.max_participants || 0), 0);
  const totalAttended = activities.reduce((sum, a) => sum + (a.attended_count || 0), 0);
  const totalPendingCheckin = Math.max(0, totalRegistered - totalAttended);

  const fillRate = totalCapacity > 0 ? Math.round((totalRegistered / totalCapacity) * 100) : 0;
  const attendanceRate =
    totalRegistered > 0 ? Math.round((totalAttended / totalRegistered) * 100) : 0;

  // Chỉ thông báo nhẹ nếu sự kiện đang mở sắp hết chỗ (>= 85%)
  const nearlyFull = activities.filter(
    (a) =>
      !a.attendance_closed &&
      a.max_participants > 0 &&
      (a.registered_count || 0) / a.max_participants >= 0.85
  );

  return (
    <div>
      <div className="page-hero">
        <div>
          <h2 className="page-hero-title">
            Ban tổ chức — {user?.fullName}
          </h2>
          <p className="page-hero-subtitle">
            Theo dõi nhanh số lượng đăng ký, tỷ lệ điểm danh QR và tiến độ các sự kiện phong trào.
          </p>
        </div>
        <Link to="/activities" className="btn btn-primary">
          <Plus size={16} />
          <span>Quản lý & Tạo sự kiện</span>
        </Link>
      </div>

      {nearlyFull.length > 0 && (
        <div className="alert alert-info mb-4">
          <Users size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div className="text-xs">
            <strong>Sắp hết chỗ:</strong>{' '}
            {nearlyFull
              .map((a) => `${a.title} (${a.registered_count}/${a.max_participants} SV)`)
              .join(' · ')}{' '}
            — bạn có thể chỉnh sửa tăng số lượng tối đa nếu cần.
          </div>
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
              {closedEventsCount}/{totalEvents} sự kiện đã chốt điểm danh
            </div>
          </div>
          <div className="kpi-icon amber">
            <UserX size={20} />
          </div>
        </div>
      </div>

      <div className="grid-dashboard">
        <EventProgressCard activities={activities} todayIso={todayIso} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <CriterionDistributionCard activities={activities} />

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
                Sau khi sự kiện kết thúc, bấm <strong>Chốt điểm danh</strong> trên thẻ sự kiện để
                khóa quét mã QR. Bạn vẫn có thể tải mẫu <code>.xlsx</code> hoặc đối chiếu điểm danh.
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

      <div className="page-hero">
        <div>
          <h2 className="page-hero-title">Xin chào, {user?.fullName}</h2>
          <p className="page-hero-subtitle">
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
            <div className="dash-sublist">
              {participatedActivities.map((act) => (
                <div
                  key={act.id}
                  className={`dash-subcard accent-g${Number(act.criterion_group) || 1}`}
                >
                  <div className="flex-between mb-1">
                    <span className="badge badge-blue">Nhóm tiêu chí {act.criterion_group}</span>
                    <span className="badge badge-emerald">
                      <CheckCircle2 size={12} /> Đã hoàn tất (+{act.my_points_awarded || act.points}đ)
                    </span>
                  </div>
                  <div className="fw-700 text-sm mt-2">{act.title}</div>
                  <div className="dash-meta-chips">
                    <span className="dash-meta-chip">
                      <Calendar size={12} /> {formatEventDate(act.event_date)}
                      {(act.start_time || act.end_time) &&
                        ` · ${act.start_time || '—'}–${act.end_time || '—'}`}
                    </span>
                    {act.location && (
                      <span className="dash-meta-chip">
                        <MapPin size={12} /> {act.location}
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
            <div className="dash-sublist">
              {evaluations.map((ev) => {
                const evAccent =
                  ev.status === 'approved'
                    ? 'accent-emerald'
                    : ev.status === 'submitted'
                      ? 'accent-amber'
                      : ev.status === 'rejected'
                        ? 'accent-rose'
                        : 'accent-slate';
                return (
                  <div key={ev.id} className={`dash-subcard ${evAccent}`}>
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
                      <div className="eval-note-quote">Nhận xét: “{ev.admin_note}”</div>
                    )}
                  </div>
                );
              })}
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
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [exportingType, setExportingType] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/admin/stats'),
      api.get('/activities').catch(() => ({ activities: [] })),
    ])
      .then(([statsRes, actRes]) => {
        setData(statsRes);
        setActivities(actRes.activities || []);
      })
      .catch((err) => setLoadErr(err?.message || 'Không thể tải dữ liệu thống kê.'))
      .finally(() => setLoading(false));
  }, []);

  const handleExportDrl = async (format) => {
    if (exportingType) return;
    setExportingType(format);
    try {
      const qs = data?.semester?.id ? `?semesterId=${data.semester.id}` : '';
      const [res, excelMod] = await Promise.all([
        api.get(`/admin/drl-export${qs}`),
        import('../utils/excelExport.js'),
      ]);
      if (format === 'xlsx') {
        excelMod.exportStudentsDrlExcel(res.semester, res.summary, res.rows || []);
        addToast(
          `Đã xuất file Excel (.xlsx) điểm rèn luyện của ${res.rows?.length || 0} sinh viên!`,
          'success'
        );
      } else {
        excelMod.exportStudentsDrlCsv(res.semester, res.rows || []);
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
  const distOrder = ['Kém', 'Yếu', 'Trung bình', 'Khá', 'Tốt', 'Xuất sắc'];
  const distMap = new Map((stats.distribution || []).map((d) => [d.classification, d.count]));
  const todayIso = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date());

  return (
    <div>
      <div className="page-hero">
        <div>
          <h2 className="page-hero-title">Bảng điều khiển Quản trị viên</h2>
          <p className="page-hero-subtitle">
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
          <div className="dash-sublist" style={{ gap: 10 }}>
            {(recentLogs || []).map((log) => {
              const styleMeta = getLogAccent(log.action);
              return (
                <div
                  key={log.id}
                  className={`dash-subcard dash-log-item ${styleMeta.accent}`}
                >
                  <div className="flex-between" style={{ gap: 8 }}>
                    <span className={`badge ${styleMeta.badge}`} style={{ fontSize: '0.68rem', padding: '2px 8px' }}>
                      <ShieldAlert size={11} />
                      {log.action}
                    </span>
                    <span className="text-xs text-muted" style={{ whiteSpace: 'nowrap' }}>
                      {log.created_at ? new Date(log.created_at).toLocaleString('vi-VN') : ''}
                    </span>
                  </div>
                  <div className="text-xs mt-2" style={{ color: 'var(--text-primary)', lineHeight: 1.45 }}>
                    {log.details}
                  </div>
                  <div className="text-xs text-muted mt-1">{log.actor_email}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Hàng dưới: Tiến độ sự kiện & Phân bổ theo 5 nhóm tiêu chí */}
      <div className="grid-dashboard" style={{ marginTop: 20 }}>
        <EventProgressCard activities={activities} todayIso={todayIso} />
        <CriterionDistributionCard activities={activities} />
      </div>
    </div>
  );
}

function buildSmoothCurvePath(points, minY, maxY) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  const clamp = (v) => Math.max(minY, Math.min(maxY, v));
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clamp(p1.y + (p2.y - p0.y) / 6);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clamp(p2.y - (p3.y - p1.y) / 6);
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function ClassificationLineChart({ labels, counts, totalApproved }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const width = 620;
  const height = 278;
  const padLeft = 44;
  const padRight = 28;
  const padTop = 44;
  const padBottom = 42;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const maxVal = Math.max(4, ...counts);
  const yStep = Math.ceil(maxVal / 4);
  const yMax = yStep * 4;
  const yTicks = [0, yStep, yStep * 2, yStep * 3, yMax];

  const points = labels.map((label, idx) => {
    const x = padLeft + (plotW / Math.max(1, labels.length - 1)) * idx;
    const y = padTop + plotH - (counts[idx] / yMax) * plotH;
    const pct = totalApproved > 0 ? Math.round((counts[idx] / totalApproved) * 100) : 0;
    const color = CLASSIFICATION_COLORS[label] || '#2563eb';
    return { label, count: counts[idx], pct, x, y, color };
  });

  const linePath = buildSmoothCurvePath(points, padTop, padTop + plotH);
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;
  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div>
      <div className="chart-shell">
        <div style={{ width: '100%', overflowX: 'auto' }}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            style={{ width: '100%', minWidth: 380, height: 'auto', display: 'block' }}
            role="img"
            aria-label="Đồ thị đường cong phân bố số lượng sinh viên theo từng loại điểm rèn luyện"
          >
            <defs>
              <linearGradient id="drlStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#dc2626" />
                <stop offset="25%" stopColor="#d97706" />
                <stop offset="52%" stopColor="#7c3aed" />
                <stop offset="76%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <linearGradient id="drlAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
                <stop offset="55%" stopColor="#6366f1" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
              </linearGradient>
              <filter id="drlLineShadow" x="-10%" y="-20%" width="120%" height="160%">
                <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#2563eb" floodOpacity="0.18" />
              </filter>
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
                    stroke={tick === 0 ? '#CBD5E1' : '#E8EEF6'}
                    strokeDasharray={tick === 0 ? undefined : '4 5'}
                    strokeWidth={tick === 0 ? 1.2 : 1}
                  />
                  <text
                    x={padLeft - 12}
                    y={y + 4}
                    textAnchor="end"
                    fill="#7A8599"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Vùng tô chuyển sắc dưới đường cong */}
            <path d={areaPath} fill="url(#drlAreaGrad)" />

            {/* Đường gióng dọc khi hover */}
            {activePoint && (
              <line
                x1={activePoint.x}
                y1={padTop}
                x2={activePoint.x}
                y2={padTop + plotH}
                stroke={activePoint.color}
                strokeOpacity="0.35"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
            )}

            {/* Đường cong chính kèm bóng đổ mềm */}
            <path
              d={linePath}
              fill="none"
              stroke="url(#drlStrokeGrad)"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#drlLineShadow)"
            />

            {/* Các điểm dữ liệu & vùng tương tác rộng */}
            {points.map((p, idx) => {
              const isHover = hoveredIdx === idx;
              return (
                <g
                  key={p.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{ cursor: 'pointer' }}
                >
                  {/* Vùng bắt hover rộng cho cảm giác mượt mà */}
                  <rect
                    x={p.x - plotW / (points.length * 2)}
                    y={padTop - 16}
                    width={plotW / points.length}
                    height={plotH + 54}
                    fill="transparent"
                  />

                  {/* Hào quang khi hover */}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHover ? 13 : 9}
                    fill={p.color}
                    fillOpacity={isHover ? 0.16 : 0.08}
                  />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHover ? 6.5 : 5.2}
                    fill="#FFFFFF"
                    stroke={p.color}
                    strokeWidth="2.8"
                  />

                  {!isHover && (
                    <text
                      x={p.x}
                      y={p.y - 14}
                      textAnchor="middle"
                      fill="#334155"
                      fontSize="11"
                      fontWeight="700"
                    >
                      {p.count}
                    </text>
                  )}

                  <text
                    x={p.x}
                    y={height - 14}
                    textAnchor="middle"
                    fill={isHover ? p.color : '#52607A'}
                    fontSize="11.5"
                    fontWeight={isHover ? '800' : '600'}
                  >
                    {p.label}
                  </text>
                </g>
              );
            })}

            {/* Tooltip nổi khi hover vào điểm */}
            {activePoint && (() => {
              const boxW = 128;
              const boxH = 44;
              const tx = Math.max(
                padLeft,
                Math.min(width - padRight - boxW, activePoint.x - boxW / 2)
              );
              const ty = Math.max(4, activePoint.y - boxH - 16);
              return (
                <g pointerEvents="none">
                  <rect
                    x={tx}
                    y={ty}
                    width={boxW}
                    height={boxH}
                    rx="10"
                    fill="#0F172A"
                    fillOpacity="0.94"
                  />
                  <circle cx={tx + 14} cy={ty + 15} r="4" fill={activePoint.color} />
                  <text
                    x={tx + 24}
                    y={ty + 19}
                    fill="#F8FAFC"
                    fontSize="11"
                    fontWeight="700"
                  >
                    {activePoint.label}
                  </text>
                  <text
                    x={tx + 14}
                    y={ty + 35}
                    fill="#CBD5E1"
                    fontSize="10.5"
                    fontWeight="600"
                  >
                    {activePoint.count} SV ({activePoint.pct}% tổng)
                  </text>
                </g>
              );
            })()}
          </svg>
        </div>
      </div>

      {/* Lưới tóm tắt 6 mức xếp loại đồng bộ hover với đồ thị */}
      <div className="chart-stat-grid">
        {points.map((p, idx) => (
          <div
            key={p.label}
            className={`chart-stat-pill ${hoveredIdx === idx ? 'active' : ''}`}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <div className="chart-stat-label">
              <span className="chart-stat-dot" style={{ background: p.color }} />
              {p.label}
            </div>
            <div className="chart-stat-value">
              {p.count} <span className="chart-stat-pct">SV ({p.pct}%)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
