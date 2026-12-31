import { useEffect, useState, Suspense, lazy } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Plus,
  CheckCircle2,
  XCircle,
  X,
  QrCode,
  Download,
  Copy,
  RefreshCw,
  ScanLine,
  Award,
  FileSpreadsheet,
  Upload,
  Pencil,
  Trash2,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatEventDate } from '../utils/dateFormat.js';

const QrScannerModal = lazy(() => import('../components/QrScannerModal.jsx'));
const RegistrationsModal = lazy(() => import('../components/RegistrationsModal.jsx'));
const AttendanceImportModal = lazy(() => import('../components/AttendanceImportModal.jsx'));

export default function ActivitiesPage() {
  const { user, addToast } = useAuth();
  const canManageEvents = user?.role === 'admin' || user?.role === 'creator';
  const canParticipate = user?.role === 'user';

  const [activities, setActivities] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);
  const [savingForm, setSavingForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [closeTarget, setCloseTarget] = useState(null);
  const [closingAttendance, setClosingAttendance] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  // Modal hiển thị mã QR (chỉ creator và admin)
  const [qrModal, setQrModal] = useState(null); // { activity, qr, attendees }
  const [qrLoading, setQrLoading] = useState(false);

  // Modal danh sách sinh viên đăng ký (chỉ creator và admin)
  const [regModal, setRegModal] = useState(null); // { activity, summary, registrations }
  const [regLoading, setRegLoading] = useState(false);

  // Modal đối chiếu điểm danh trực tiếp trên thẻ sự kiện (chỉ creator và admin)
  const [importActivity, setImportActivity] = useState(null);
  // Thông báo kết quả đối chiếu thành công hiển thị trên đầu lưới các thẻ hoạt động
  const [importBanner, setImportBanner] = useState(null);

  const [form, setForm] = useState({
    semesterId: '',
    title: '',
    description: '',
    criterionGroup: 3,
    points: 5,
    eventDate: '2026-05-20',
    startTime: '08:00',
    endTime: '11:30',
    location: '',
    maxParticipants: 100,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [aRes, sRes] = await Promise.all([
        api.get('/activities'),
        api.get('/evaluations/semesters'),
      ]);
      setActivities(aRes.activities || []);
      setSemesters(sRes.semesters || []);
      const openSem = (sRes.semesters || []).find((s) => s.status === 'open') || sRes.semesters?.[0];
      if (openSem) {
        setForm((prev) => ({ ...prev, semesterId: prev.semesterId || String(openSem.id) }));
      }
    } catch (err) {
      addToast(err.message || 'Không thể tải danh sách hoạt động.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRegister = async (id) => {
    try {
      const res = await api.post(`/activities/${id}/register`);
      addToast(res.message, 'success');
      loadData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleUnregister = async (id) => {
    try {
      const res = await api.delete(`/activities/${id}/register`);
      addToast(res.message, 'info');
      loadData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const openQrModal = async (activityId) => {
    setQrLoading(true);
    try {
      const res = await api.get(`/activities/${activityId}/qr`);
      setQrModal({
        activity: res.activity,
        qr: res.qr,
        attendees: res.attendees || [],
      });
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setQrLoading(false);
    }
  };

  const handleRegenerateQr = async () => {
    if (!qrModal?.activity?.id) return;
    setQrLoading(true);
    try {
      const res = await api.post(`/activities/${qrModal.activity.id}/qr/regenerate`);
      setQrModal((prev) => ({ ...prev, qr: res.qr }));
      addToast(res.message, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setQrLoading(false);
    }
  };

  const openRegistrationsModal = async (activityId) => {
    setRegLoading(true);
    try {
      const res = await api.get(`/activities/${activityId}/registrations`);
      setRegModal({
        activity: res.activity,
        summary: res.summary,
        registrations: res.registrations || [],
      });
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setRegLoading(false);
    }
  };

  const handleCopyLink = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      addToast('Đã sao chép liên kết điểm danh!', 'success');
    } catch {
      addToast('Không thể sao chép tự động, vui lòng bôi đen để copy.', 'info');
    }
  };

  const openCreateModal = () => {
    const openSem = semesters.find((s) => s.status === 'open') || semesters[0];
    setEditingActivity(null);
    setForm({
      semesterId: openSem ? String(openSem.id) : '',
      title: '',
      description: '',
      criterionGroup: 3,
      points: 5,
      eventDate: new Date().toISOString().slice(0, 10),
      startTime: '08:00',
      endTime: '11:30',
      location: '',
      maxParticipants: 100,
    });
    setShowCreateModal(true);
  };

  const openEditModal = (act) => {
    setEditingActivity(act);
    setForm({
      semesterId: String(act.semester_id || ''),
      title: act.title || '',
      description: act.description || '',
      criterionGroup: Number(act.criterion_group) || 3,
      points: Number(act.points) || 5,
      eventDate: act.event_date || '',
      startTime: act.start_time || '',
      endTime: act.end_time || '',
      location: act.location || '',
      maxParticipants: Number(act.max_participants) || 100,
    });
    setShowCreateModal(true);
  };

  const handleSaveActivity = async (e) => {
    e.preventDefault();
    setSavingForm(true);
    try {
      const payload = {
        ...form,
        semesterId: Number(form.semesterId),
        criterionGroup: Number(form.criterionGroup),
        points: Number(form.points),
        maxParticipants: Number(form.maxParticipants),
      };

      if (editingActivity) {
        const res = await api.put(`/activities/${editingActivity.id}`, payload);
        addToast(res.message, 'success');
        setShowCreateModal(false);
        setEditingActivity(null);
        await loadData();
      } else {
        const res = await api.post('/activities', payload);
        addToast(res.message, 'success');
        setShowCreateModal(false);
        setForm((prev) => ({ ...prev, title: '', description: '', location: '' }));
        await loadData();
        // Tự động mở mã QR ngay sau khi tạo sự kiện
        if (res.activity && res.qr) {
          setQrModal({ activity: res.activity, qr: res.qr, attendees: [] });
        }
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingForm(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.delete(`/activities/${deleteTarget.id}`);
      addToast(res.message, 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmCloseAttendance = async () => {
    if (!closeTarget) return;
    setClosingAttendance(true);
    try {
      const res = await api.post(`/activities/${closeTarget.id}/close-attendance`);
      addToast(res.message, 'success');
      setCloseTarget(null);
      await loadData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setClosingAttendance(false);
    }
  };

  if (loading) {
    return (
      <div className="empty-state">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-hero">
        <div>
          <h2 className="page-hero-title">
            Sự kiện & Hoạt động cộng điểm rèn luyện
          </h2>
          <p className="page-hero-subtitle">
            {canManageEvents
              ? 'Tạo sự kiện, cấp mã QR điểm danh cho sinh viên và theo dõi danh sách hoàn tất.'
              : 'Đăng ký và quét mã QR tại sự kiện để điểm danh hoàn tất và tự động cộng điểm rèn luyện.'}
          </p>
        </div>

        <div className="flex-row">
          <button className="btn btn-secondary" onClick={loadData} disabled={loading}>
            <RefreshCw size={15} />
            <span>Làm mới</span>
          </button>
          {canParticipate && (
            <button className="btn btn-primary" onClick={() => setShowScanner(true)}>
              <ScanLine size={16} />
              <span>Quét mã QR điểm danh</span>
            </button>
          )}
          {canManageEvents && (
            <button className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={16} />
              <span>Tạo sự kiện & Mã QR</span>
            </button>
          )}
        </div>
      </div>

      {importBanner && (
        <div
          className="card mb-4"
          style={{
            background: 'linear-gradient(135deg, #ecfdf5 0%, #ffffff 100%)',
            border: '1px solid #86efac',
            boxShadow: '0 8px 24px rgba(5, 150, 105, 0.08)',
          }}
        >
          <div className="flex-between mb-3" style={{ alignItems: 'flex-start' }}>
            <div className="flex-row" style={{ alignItems: 'flex-start', gap: 12 }}>
              <div className="kpi-icon emerald" style={{ width: 40, height: 40 }}>
                <CheckCircle2 size={22} />
              </div>
              <div>
                <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#065f46' }}>
                  Đối chiếu điểm danh hoàn tất!
                </div>
                <div className="text-sm" style={{ color: '#047857', marginTop: 2 }}>
                  Chiến dịch: <strong>{importBanner.activityTitle}</strong>
                  {importBanner.source ? ` · Nguồn: ${importBanner.source}` : ''}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setImportBanner(null)}
              aria-label="Đóng thông báo"
            >
              <X size={18} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 12,
            }}
          >
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #d1fae5',
                borderRadius: 12,
                padding: '12px 14px',
              }}
            >
              <div className="text-xs text-muted">Số sinh viên đã cập nhật</div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#2563eb' }}>
                {importBanner.updatedCount ?? 0}
              </div>
            </div>

            <div
              style={{
                background: '#ffffff',
                border: '1px solid #a7f3d0',
                borderRadius: 12,
                padding: '12px 14px',
              }}
            >
              <div className="text-xs text-muted">Tổng SV đã điểm danh</div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#059669' }}>
                {importBanner.totalAttended ?? 0}
              </div>
            </div>

            <div
              style={{
                background: '#ffffff',
                border: '1px solid #fde68a',
                borderRadius: 12,
                padding: '12px 14px',
              }}
            >
              <div className="text-xs text-muted">Sinh viên chưa điểm danh</div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#d97706' }}>
                {importBanner.totalNotAttended ?? 0}
              </div>
            </div>
          </div>

          {(importBanner.notFoundRows?.length > 0 ||
            importBanner.invalidStatusRows?.length > 0) && (
            <div
              style={{
                marginTop: 14,
                padding: '10px 14px',
                borderRadius: 10,
                background: '#fffbeb',
                border: '1px solid #fde68a',
                fontSize: '0.8rem',
                color: '#92400e',
              }}
            >
              {importBanner.notFoundRows?.length > 0 && (
                <div className="mb-1">
                  <strong>
                    Không tìm thấy trên hệ thống ({importBanner.notFoundCount} dòng):
                  </strong>{' '}
                  {importBanner.notFoundRows
                    .map((r) => `Dòng ${r.row} (${r.student_code})`)
                    .join(', ')}
                </div>
              )}
              {importBanner.invalidStatusRows?.length > 0 && (
                <div>
                  <strong>
                    Trạng thái không hợp lệ ({importBanner.invalidStatusCount} dòng):
                  </strong>{' '}
                  {importBanner.invalidStatusRows
                    .map((r) => `Dòng ${r.row} (${r.student_code}: "${r.raw_status}")`)
                    .join(', ')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activities.length === 0 ? (
        <div className="card empty-state">Chưa có sự kiện / hoạt động phong trào nào.</div>
      ) : (
        <div className="grid-3">
          {activities.map((act) => {
            const pct = Math.min(100, Math.round((act.registered_count / act.max_participants) * 100));
            const isCompleted = act.my_status === 'attended';
            return (
              <div
                key={act.id}
                className={`card activity-card group-${act.criterion_group || 1}`}
              >
                <div className="flex-between mb-2">
                  <div className="flex-row" style={{ gap: 6 }}>
                    <span className="badge badge-blue">Nhóm tiêu chí {act.criterion_group}</span>
                    {act.attendance_closed && (
                      <span className="badge badge-slate">
                        <Lock size={11} /> Đã chốt điểm danh
                      </span>
                    )}
                  </div>
                  <div className="flex-row" style={{ gap: 6 }}>
                    <span className="badge badge-emerald">+{act.points} điểm</span>
                    {canManageEvents && (
                      <>
                        <button
                          type="button"
                          className="icon-action-btn edit"
                          title="Chỉnh sửa hoạt động"
                          aria-label={`Chỉnh sửa ${act.title}`}
                          onClick={() => openEditModal(act)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-action-btn delete"
                          title="Xóa hoạt động"
                          aria-label={`Xóa ${act.title}`}
                          onClick={() => setDeleteTarget(act)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <h3 style={{ fontSize: '1.04rem', fontWeight: 700, marginBottom: 8, lineHeight: 1.38 }}>
                  {act.title}
                </h3>
                <p className="text-sm text-muted" style={{ flex: 1, marginBottom: 14 }}>
                  {act.description || 'Hoạt động cộng điểm rèn luyện chính thức.'}
                </p>

                <div className="activity-meta-box">
                  <div className="flex-row text-xs text-muted">
                    <Calendar size={14} />{' '}
                    <span>
                      Ngày tổ chức: <strong>{formatEventDate(act.event_date)}</strong>
                    </span>
                  </div>
                  {(act.start_time || act.end_time) && (
                    <div className="flex-row text-xs text-muted">
                      <Clock size={14} />{' '}
                      <span>
                        Thời gian:{' '}
                        <strong>
                          {act.start_time || '—'} – {act.end_time || '—'}
                        </strong>
                      </span>
                    </div>
                  )}
                  <div className="flex-row text-xs text-muted">
                    <MapPin size={14} />{' '}
                    <span>
                      Địa điểm: <strong>{act.location || 'Thông báo sau'}</strong>
                    </span>
                  </div>
                  <div className="flex-row text-xs text-muted">
                    <Users size={14} />{' '}
                    <span>
                      Đăng ký: <strong>{act.registered_count}/{act.max_participants}</strong>
                    </span>
                  </div>
                </div>

                <div className="progress-track mb-3">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>

                {/* Nút lấy mã QR, danh sách SV & đối chiếu điểm danh — chỉ hiển thị cho creator & admin */}
                {canManageEvents && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {act.attendance_closed ? (
                      <button
                        className="btn btn-secondary"
                        style={{ width: '100%' }}
                        disabled
                      >
                        <Lock size={15} />
                        <span>Đã chốt điểm danh (Khóa QR)</span>
                      </button>
                    ) : (
                      <button
                        className="btn btn-secondary"
                        style={{ width: '100%' }}
                        disabled={qrLoading}
                        onClick={() => openQrModal(act.id)}
                      >
                        <QrCode size={16} />
                        <span>Lấy mã QR điểm danh</span>
                      </button>
                    )}
                    <button
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      onClick={() => setImportActivity(act)}
                    >
                      <Upload size={16} />
                      <span>Đối chiếu điểm danh (Excel / CSV / Sheet)</span>
                    </button>
                    <button
                      className="btn btn-secondary"
                      style={{ width: '100%' }}
                      disabled={regLoading}
                      onClick={() => openRegistrationsModal(act.id)}
                    >
                      <FileSpreadsheet size={16} />
                      <span>Danh sách SV đăng ký ({act.registered_count})</span>
                    </button>
                    {!act.attendance_closed && (
                      <button
                        className="btn btn-secondary"
                        style={{
                          width: '100%',
                          borderColor: '#fed7aa',
                          color: '#c2410c',
                          background: '#fff7ed',
                        }}
                        onClick={() => setCloseTarget(act)}
                      >
                        <Lock size={15} />
                        <span>Chốt điểm danh</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Khu vực hành động cho Sinh viên */}
                {canParticipate && (
                  isCompleted ? (
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: '#ecfdf5',
                        border: '1px solid #a7f3d0',
                        color: '#047857',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        fontSize: '0.82rem',
                        fontWeight: 700,
                      }}
                    >
                      <span className="flex-row" style={{ gap: 6 }}>
                        <Award size={15} /> Đã hoàn tất sự kiện
                      </span>
                      <span>+{act.my_points_awarded || act.points}đ</span>
                    </div>
                  ) : act.attendance_closed ? (
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        color: '#64748b',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 7,
                        fontSize: '0.82rem',
                        fontWeight: 700,
                      }}
                    >
                      <Lock size={14} /> Sự kiện đã chốt điểm danh
                    </div>
                  ) : act.my_status === 'registered' ? (
                    <div className="flex-between">
                      <button
                        className="btn btn-primary btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => setShowScanner(true)}
                      >
                        <ScanLine size={14} /> Quét QR điểm danh
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleUnregister(act.id)}
                      >
                        <XCircle size={14} /> Hủy
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      disabled={act.registered_count >= act.max_participants}
                      onClick={() => handleRegister(act.id)}
                    >
                      {act.registered_count >= act.max_participants
                        ? 'Đã hết chỗ'
                        : 'Đăng ký tham gia'}
                    </button>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal tạo / chỉnh sửa sự kiện (Creator / Admin) */}
      {showCreateModal && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setShowCreateModal(false);
            setEditingActivity(null);
          }}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="card-title">
                {editingActivity ? 'Chỉnh sửa sự kiện / hoạt động' : 'Tạo sự kiện mới & Cấp mã QR'}
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingActivity(null);
                }}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveActivity}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Học kỳ áp dụng *</label>
                  <select
                    className="select"
                    value={form.semesterId}
                    onChange={(e) => setForm({ ...form, semesterId: e.target.value })}
                    required
                  >
                    {semesters.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Tên sự kiện / hoạt động *</label>
                  <input
                    className="input"
                    required
                    placeholder="Ví dụ: Hội thảo Định hướng Nghề nghiệp CNTT"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Mô tả chi tiết</label>
                  <textarea
                    className="textarea"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>

                <div className="grid-3" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Nhóm tiêu chí</label>
                    <select
                      className="select"
                      value={form.criterionGroup}
                      onChange={(e) => setForm({ ...form, criterionGroup: e.target.value })}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          Nhóm {n}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Điểm cộng DRL</label>
                    <input
                      type="number"
                      min={1}
                      max={25}
                      className="input"
                      value={form.points}
                      onChange={(e) => setForm({ ...form, points: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Số lượng tối đa</label>
                    <input
                      type="number"
                      min={1}
                      max={5000}
                      className="input"
                      value={form.maxParticipants}
                      onChange={(e) => setForm({ ...form, maxParticipants: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid-3" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">
                      Ngày tổ chức *{' '}
                      {form.eventDate && (
                        <span className="text-xs text-muted">
                          ({formatEventDate(form.eventDate)})
                        </span>
                      )}
                    </label>
                    <input
                      type="date"
                      className="input"
                      required
                      value={form.eventDate}
                      onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Giờ bắt đầu *</label>
                    <input
                      type="time"
                      className="input"
                      required
                      value={form.startTime}
                      onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Giờ kết thúc *</label>
                    <input
                      type="time"
                      className="input"
                      required
                      value={form.endTime}
                      onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Địa điểm</label>
                  <input
                    className="input"
                    placeholder="Hội trường A1"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingActivity(null);
                  }}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingForm}>
                  {savingForm
                    ? 'Đang lưu...'
                    : editingActivity
                      ? 'Lưu thay đổi'
                      : 'Tạo sự kiện & Cấp mã QR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal xác nhận xóa sự kiện (Creator / Admin) */}
      {deleteTarget && (
        <div className="modal-backdrop" onClick={() => !deleting && setDeleteTarget(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="card-title flex-row" style={{ gap: 8, color: '#b91c1c' }}>
                <AlertTriangle size={18} />
                <span>Xác nhận xóa hoạt động</span>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p className="text-sm" style={{ marginBottom: (deleteTarget.registered_count || 0) > 0 ? 10 : 0 }}>
                Bạn có chắc chắn muốn xóa hoạt động{' '}
                <strong>“{deleteTarget.title}”</strong> không?
              </p>
              {(deleteTarget.registered_count || 0) > 0 && (
                <div className="alert alert-warning" style={{ marginBottom: 0 }}>
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                  <div className="text-xs">
                    Thao tác này sẽ xóa vĩnh viễn sự kiện, mã QR điểm danh và danh sách{' '}
                    <strong>{deleteTarget.registered_count} sinh viên đã đăng ký</strong> khỏi
                    hệ thống. Không thể hoàn tác.
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                <Trash2 size={15} />
                <span>{deleting ? 'Đang xóa...' : 'Xác nhận xóa'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal xác nhận chốt điểm danh (Creator / Admin) */}
      {closeTarget && (
        <div
          className="modal-backdrop"
          onClick={() => !closingAttendance && setCloseTarget(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="card-title flex-row" style={{ gap: 8, color: '#c2410c' }}>
                <Lock size={18} />
                <span>Xác nhận chốt điểm danh</span>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                disabled={closingAttendance}
                onClick={() => setCloseTarget(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p className="text-sm" style={{ marginBottom: 12 }}>
                Bạn có chắc chắn muốn chốt điểm danh cho sự kiện{' '}
                <strong>“{closeTarget.title}”</strong> không?
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 10,
                  marginBottom: 14,
                }}
              >
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: '#f8fafc',
                    border: '1px solid var(--border-light)',
                  }}
                >
                  <div className="text-xs text-muted">Đã điểm danh</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#059669' }}>
                    {closeTarget.attended_count || 0} SV
                  </div>
                </div>
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: '#f8fafc',
                    border: '1px solid var(--border-light)',
                  }}
                >
                  <div className="text-xs text-muted">Tổng đăng ký</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {closeTarget.registered_count || 0} SV
                  </div>
                </div>
              </div>

              <div className="alert alert-warning" style={{ marginBottom: 0 }}>
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <div className="text-xs">
                  Sau khi chốt điểm danh, mã QR sẽ bị vô hiệu hóa và sinh viên{' '}
                  <strong>không thể quét mã điểm danh hoặc đăng ký thêm</strong> vào sự kiện này.
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={closingAttendance}
                onClick={() => setCloseTarget(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{
                  background: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
                  boxShadow: '0 6px 14px rgba(194, 65, 12, 0.25)',
                }}
                disabled={closingAttendance}
                onClick={handleConfirmCloseAttendance}
              >
                <Lock size={15} />
                <span>
                  {closingAttendance ? 'Đang chốt...' : 'Xác nhận chốt điểm danh'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal hiển thị Mã QR điểm danh (chỉ Creator & Admin) */}
      {qrModal && (
        <div className="modal-backdrop" onClick={() => setQrModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="card-title">Mã QR điểm danh sự kiện</div>
                <div className="text-xs text-muted">{qrModal.activity.title}</div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setQrModal(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ textAlign: 'center' }}>
              <div className="flex-row mb-3" style={{ justifyContent: 'center' }}>
                <span className="badge badge-blue">
                  Nhóm {qrModal.activity.criterion_group}
                </span>
                <span className="badge badge-emerald">
                  +{qrModal.activity.points} điểm rèn luyện
                </span>
                {(qrModal.activity.start_time || qrModal.activity.end_time) && (
                  <span className="badge badge-slate">
                    <Clock size={12} /> {qrModal.activity.start_time || '—'} –{' '}
                    {qrModal.activity.end_time || '—'} ({formatEventDate(qrModal.activity.event_date)})
                  </span>
                )}
              </div>

              <div
                style={{
                  display: 'inline-block',
                  padding: 14,
                  borderRadius: 18,
                  background: '#ffffff',
                  border: '1px solid var(--border-light)',
                  boxShadow: 'var(--shadow-sm)',
                  marginBottom: 14,
                }}
              >
                <img
                  src={qrModal.qr.qrDataUrl}
                  alt="Mã QR điểm danh sự kiện"
                  style={{ width: 240, height: 240, display: 'block' }}
                />
              </div>

              <p className="text-xs text-muted mb-3">
                Sinh viên dùng camera điện thoại hoặc tính năng <strong>Quét mã QR</strong> trong hệ
                thống để điểm danh hoàn tất và tự động cộng điểm.
              </p>

              <div className="flex-row" style={{ justifyContent: 'center' }}>
                <a
                  href={qrModal.qr.qrDataUrl}
                  download={`QR-su-kien-${qrModal.activity.id}.png`}
                  className="btn btn-primary btn-sm"
                >
                  <Download size={14} /> Tải ảnh QR
                </a>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleCopyLink(qrModal.qr.checkinUrl)}
                >
                  <Copy size={14} /> Sao chép link
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={qrLoading}
                  onClick={handleRegenerateQr}
                >
                  <RefreshCw size={14} /> Tạo lại mã mới
                </button>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setQrModal(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal danh sách sinh viên đăng ký & tải Excel đẹp / CSV (Creator & Admin) */}
      {regModal && (
        <Suspense fallback={null}>
          <RegistrationsModal
            modalData={regModal}
            loading={regLoading}
            onClose={() => setRegModal(null)}
            onRefresh={() => openRegistrationsModal(regModal.activity.id)}
          />
        </Suspense>
      )}

      {/* Modal đối chiếu điểm danh từ CSV / Excel / Google Sheets (mở trực tiếp từ thẻ sự kiện) */}
      {importActivity && (
        <Suspense fallback={null}>
          <AttendanceImportModal
            activity={importActivity}
            onClose={() => setImportActivity(null)}
            onImported={async (report) => {
              if (report) {
                setImportBanner({
                  ...report,
                  activityTitle: report.activityTitle || importActivity.title,
                });
              }
              await loadData();
            }}
          />
        </Suspense>
      )}

      {/* Modal quét QR cho Sinh viên */}
      {showScanner && (
        <Suspense fallback={null}>
          <QrScannerModal
            onClose={() => setShowScanner(false)}
            onSuccess={() => loadData()}
          />
        </Suspense>
      )}
    </div>
  );
}
