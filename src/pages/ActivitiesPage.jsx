import { useEffect, useState } from 'react';
import {
  Calendar,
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
  Clock,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import QrScannerModal from '../components/QrScannerModal.jsx';

export default function ActivitiesPage() {
  const { user, addToast } = useAuth();
  const canManageEvents = user?.role === 'admin' || user?.role === 'creator';
  const canParticipate = user?.role === 'user';

  const [activities, setActivities] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  // Modal hiển thị mã QR (chỉ creator và admin)
  const [qrModal, setQrModal] = useState(null); // { activity, qr, attendees }
  const [qrLoading, setQrLoading] = useState(false);

  // Modal danh sách sinh viên đăng ký & tải CSV (chỉ creator và admin)
  const [regModal, setRegModal] = useState(null); // { activity, summary, registrations }
  const [regLoading, setRegLoading] = useState(false);
  const [regFilter, setRegFilter] = useState('all'); // 'all' | 'attended' | 'not_attended'
  const [regSearch, setRegSearch] = useState('');

  const [form, setForm] = useState({
    semesterId: '',
    title: '',
    description: '',
    criterionGroup: 3,
    points: 5,
    eventDate: '2026-05-20',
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
    setRegFilter('all');
    setRegSearch('');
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

  const downloadRegistrationsCsv = (modalData) => {
    if (!modalData) return;
    const escapeCsv = (val) => {
      const s = String(val ?? '');
      return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const formatDateTime = (iso) => {
      if (!iso) return '';
      try {
        return new Date(iso).toLocaleString('vi-VN');
      } catch {
        return iso;
      }
    };
    const headers = [
      'STT',
      'MSSV',
      'Họ và tên',
      'Email',
      'Lớp',
      'Khoa',
      'Trạng thái điểm danh',
      'Điểm cộng',
      'Thời gian đăng ký',
      'Thời gian quét QR',
    ];
    const rows = (modalData.registrations || []).map((r, idx) =>
      [
        idx + 1,
        r.student_code,
        r.full_name,
        r.email,
        r.class_name,
        r.faculty,
        r.checkin_status_label,
        r.points_awarded,
        formatDateTime(r.registered_at),
        formatDateTime(r.checked_in_at),
      ]
        .map(escapeCsv)
        .join(',')
    );
    const csv = `\uFEFF${[headers.map(escapeCsv).join(','), ...rows].join('\r\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `danh-sach-sv-su-kien-${modalData.activity.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast('Đã tải xuống danh sách sinh viên (.csv)!', 'success');
  };

  const handleCopyLink = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      addToast('Đã sao chép liên kết điểm danh!', 'success');
    } catch {
      addToast('Không thể sao chép tự động, vui lòng bôi đen để copy.', 'info');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/activities', {
        ...form,
        semesterId: Number(form.semesterId),
        criterionGroup: Number(form.criterionGroup),
        points: Number(form.points),
        maxParticipants: Number(form.maxParticipants),
      });
      addToast(res.message, 'success');
      setShowCreateModal(false);
      setForm((prev) => ({ ...prev, title: '', description: '', location: '' }));
      await loadData();
      // Tự động mở mã QR ngay sau khi tạo sự kiện
      if (res.activity && res.qr) {
        setQrModal({ activity: res.activity, qr: res.qr, attendees: [] });
      }
    } catch (err) {
      addToast(err.message, 'error');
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
      <div className="flex-between mb-4">
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
            Sự kiện & Hoạt động cộng điểm rèn luyện
          </h2>
          <p className="text-sm text-muted">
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
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              <Plus size={16} />
              <span>Tạo sự kiện & Mã QR</span>
            </button>
          )}
        </div>
      </div>

      {activities.length === 0 ? (
        <div className="card empty-state">Chưa có sự kiện / hoạt động phong trào nào.</div>
      ) : (
        <div className="grid-3">
          {activities.map((act) => {
            const pct = Math.min(100, Math.round((act.registered_count / act.max_participants) * 100));
            const isCompleted = act.my_status === 'attended';
            return (
              <div key={act.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="flex-between mb-2">
                  <span className="badge badge-blue">Nhóm tiêu chí {act.criterion_group}</span>
                  <span className="badge badge-emerald">+{act.points} điểm</span>
                </div>

                <h3 style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: 8 }}>{act.title}</h3>
                <p className="text-sm text-muted" style={{ flex: 1, marginBottom: 14 }}>
                  {act.description || 'Hoạt động cộng điểm rèn luyện chính thức.'}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
                  <div className="flex-row text-xs text-muted">
                    <Calendar size={14} />{' '}
                    <span>
                      Ngày tổ chức: <strong>{act.event_date}</strong>
                    </span>
                  </div>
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
                      {' · '}Đã điểm danh QR:{' '}
                      <strong style={{ color: 'var(--emerald)' }}>{act.attended_count || 0}</strong>
                    </span>
                  </div>
                </div>

                <div className="progress-track mb-3">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>

                {/* Nút lấy mã QR & danh sách SV đăng ký — chỉ hiển thị cho creator & admin */}
                {canManageEvents && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <button
                      className="btn btn-secondary"
                      style={{ width: '100%' }}
                      disabled={qrLoading}
                      onClick={() => openQrModal(act.id)}
                    >
                      <QrCode size={16} />
                      <span>Lấy mã QR điểm danh</span>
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
                  </div>
                )}

                {/* Khu vực hành động cho Sinh viên & Creator */}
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

      {/* Modal tạo sự kiện (Creator / Admin) */}
      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="card-title">Tạo sự kiện mới & Cấp mã QR</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowCreateModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate}>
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

                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Ngày diễn ra *</label>
                    <input
                      type="date"
                      className="input"
                      required
                      value={form.eventDate}
                      onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                    />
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
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  Tạo sự kiện & Cấp mã QR
                </button>
              </div>
            </form>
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

              <div className="flex-row mb-4" style={{ justifyContent: 'center' }}>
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

              {/* Danh sách sinh viên đã quét QR hoàn tất */}
              <div
                style={{
                  textAlign: 'left',
                  padding: 14,
                  borderRadius: 12,
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-light)',
                }}
              >
                <div className="flex-between mb-2">
                  <span className="text-xs fw-700">
                    Sinh viên đã quét QR hoàn tất ({qrModal.attendees?.length || 0})
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => openQrModal(qrModal.activity.id)}
                  >
                    <RefreshCw size={13} /> Cập nhật
                  </button>
                </div>

                {!qrModal.attendees?.length ? (
                  <div className="text-xs text-muted">Chưa có sinh viên nào quét mã điểm danh.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 160, overflowY: 'auto' }}>
                    {qrModal.attendees.map((att) => (
                      <div
                        key={att.id}
                        className="flex-between"
                        style={{
                          padding: '6px 10px',
                          background: '#ffffff',
                          borderRadius: 8,
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div>
                          <div className="text-xs fw-700">{att.full_name}</div>
                          <div className="text-xs text-muted">
                            {att.student_code} · {att.class_name}
                          </div>
                        </div>
                        <span className="badge badge-emerald">
                          <CheckCircle2 size={12} /> +{att.points_awarded}đ
                        </span>
                      </div>
                    ))}
                  </div>
                )}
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

      {/* Modal danh sách sinh viên đăng ký & xuất CSV (Creator & Admin) */}
      {regModal && (() => {
        const kw = regSearch.trim().toLowerCase();
        const filteredRegs = (regModal.registrations || []).filter((r) => {
          if (regFilter === 'attended' && !r.has_checked_in) return false;
          if (regFilter === 'not_attended' && r.has_checked_in) return false;
          if (kw) {
            return (
              (r.full_name || '').toLowerCase().includes(kw) ||
              (r.student_code || '').toLowerCase().includes(kw) ||
              (r.email || '').toLowerCase().includes(kw) ||
              (r.class_name || '').toLowerCase().includes(kw) ||
              (r.faculty || '').toLowerCase().includes(kw)
            );
          }
          return true;
        });

        return (
          <div className="modal-backdrop" onClick={() => setRegModal(null)}>
            <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div>
                  <div className="card-title">Danh sách sinh viên đăng ký sự kiện</div>
                  <div className="text-xs text-muted">{regModal.activity.title}</div>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setRegModal(null)}>
                  <X size={18} />
                </button>
              </div>

              <div className="modal-body">
                <div className="flex-between mb-3">
                  <div className="flex-row">
                    <span className="badge badge-blue">
                      Tổng đăng ký: {regModal.summary?.total || 0}
                    </span>
                    <span className="badge badge-emerald">
                      <CheckCircle2 size={12} /> Đã quét QR: {regModal.summary?.attended || 0}
                    </span>
                    <span className="badge badge-amber">
                      <Clock size={12} /> Chưa quét QR: {regModal.summary?.not_attended || 0}
                    </span>
                  </div>

                  <div className="flex-row">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={regLoading}
                      onClick={() => openRegistrationsModal(regModal.activity.id)}
                    >
                      <RefreshCw size={14} /> Làm mới
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={!regModal.registrations?.length}
                      onClick={() => downloadRegistrationsCsv(regModal)}
                    >
                      <Download size={14} /> Tải danh sách (.CSV / Excel)
                    </button>
                  </div>
                </div>

                <div className="flex-row mb-3">
                  <select
                    className="select"
                    style={{ width: 210 }}
                    value={regFilter}
                    onChange={(e) => setRegFilter(e.target.value)}
                  >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="attended">Đã quét mã điểm danh</option>
                    <option value="not_attended">Chưa quét mã điểm danh</option>
                  </select>

                  <input
                    className="input"
                    style={{ flex: 1, minWidth: 180 }}
                    placeholder="Tìm theo tên, MSSV, email, lớp, khoa..."
                    value={regSearch}
                    onChange={(e) => setRegSearch(e.target.value)}
                  />
                </div>

                {filteredRegs.length === 0 ? (
                  <div className="empty-state" style={{ padding: '28px 12px' }}>
                    Không có sinh viên nào phù hợp với bộ lọc.
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>MSSV</th>
                          <th>Họ và tên</th>
                          <th>Email</th>
                          <th>Lớp / Khoa</th>
                          <th>Trạng thái điểm danh</th>
                          <th>Điểm</th>
                          <th>Thời gian quét QR</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRegs.map((r, idx) => (
                          <tr key={r.id}>
                            <td className="text-xs text-muted">{idx + 1}</td>
                            <td className="fw-700 text-sm">{r.student_code}</td>
                            <td className="fw-700 text-sm">{r.full_name}</td>
                            <td className="text-xs text-muted">{r.email}</td>
                            <td>
                              <div className="text-sm">{r.class_name || '—'}</div>
                              <div className="text-xs text-muted">{r.faculty}</div>
                            </td>
                            <td>
                              {r.has_checked_in ? (
                                <span className="badge badge-emerald">
                                  <CheckCircle2 size={12} /> Đã quét mã điểm danh
                                </span>
                              ) : (
                                <span className="badge badge-amber">
                                  <Clock size={12} /> Chưa quét mã điểm danh
                                </span>
                              )}
                            </td>
                            <td className="fw-700" style={{ color: r.has_checked_in ? 'var(--emerald)' : 'var(--text-muted)' }}>
                              {r.has_checked_in ? `+${r.points_awarded}đ` : '0đ'}
                            </td>
                            <td className="text-xs text-muted" style={{ whiteSpace: 'nowrap' }}>
                              {r.checked_in_at
                                ? new Date(r.checked_in_at).toLocaleString('vi-VN')
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setRegModal(null)}>
                  Đóng
                </button>
                <button
                  className="btn btn-primary"
                  disabled={!regModal.registrations?.length}
                  onClick={() => downloadRegistrationsCsv(regModal)}
                >
                  <Download size={15} /> Tải danh sách (.CSV / Excel)
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal quét QR cho Sinh viên */}
      {showScanner && (
        <QrScannerModal
          onClose={() => setShowScanner(false)}
          onSuccess={() => loadData()}
        />
      )}
    </div>
  );
}
