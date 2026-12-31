import { useEffect, useState } from 'react';
import { Search, Eye, CheckCircle2, XCircle, Plus, Lock, Unlock, X } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ClassificationBadge, EvaluationStatusBadge } from '../components/StatusBadge.jsx';

export default function AdminReviewsPage() {
  const { addToast } = useAuth();
  const [semesters, setSemesters] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [filters, setFilters] = useState({ semesterId: '', status: '', search: '' });
  const [loading, setLoading] = useState(true);

  const [selectedEval, setSelectedEval] = useState(null);
  const [approvedScores, setApprovedScores] = useState({});
  const [adminNote, setAdminNote] = useState('');
  const [reviewing, setReviewing] = useState(false);

  const [showSemModal, setShowSemModal] = useState(false);
  const [semForm, setSemForm] = useState({
    code: '',
    name: '',
    academicYear: '2026-2027',
    startDate: '2026-09-01',
    endDate: '2027-01-15',
  });

  const loadSemesters = async () => {
    const res = await api.get('/evaluations/semesters');
    setSemesters(res.semesters || []);
  };

  const loadEvaluations = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filters.semesterId) qs.set('semesterId', filters.semesterId);
      if (filters.status) qs.set('status', filters.status);
      if (filters.search.trim()) qs.set('search', filters.search.trim());
      const res = await api.get(`/evaluations?${qs.toString()}`);
      setEvaluations(res.evaluations || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSemesters();
  }, []);

  useEffect(() => {
    loadEvaluations();
  }, [filters.semesterId, filters.status]);

  const openReviewModal = async (evalId) => {
    try {
      const res = await api.get(`/evaluations/${evalId}`);
      const ev = res.evaluation;
      setSelectedEval(ev);
      const map = {};
      (ev.items || []).forEach((item) => {
        map[item.criterion_id] = item.approved_score ?? item.self_score;
      });
      setApprovedScores(map);
      setAdminNote(ev.admin_note || '');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleReviewSubmit = async (decision) => {
    if (!selectedEval) return;
    setReviewing(true);
    try {
      const items = (selectedEval.items || []).map((item) => ({
        criterionId: item.criterion_id,
        approvedScore: Number(approvedScores[item.criterion_id]) || 0,
      }));
      const res = await api.patch(`/evaluations/${selectedEval.id}/review`, {
        decision,
        adminNote,
        items,
      });
      addToast(res.message, 'success');
      setSelectedEval(null);
      loadEvaluations();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setReviewing(false);
    }
  };

  const handleCreateSemester = async (e) => {
    e.preventDefault();
    try {
      await api.post('/evaluations/semesters', semForm);
      addToast('Đã tạo học kỳ mới!', 'success');
      setShowSemModal(false);
      setSemForm({ code: '', name: '', academicYear: '2026-2027', startDate: '', endDate: '' });
      loadSemesters();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleToggleSemester = async (id) => {
    try {
      await api.patch(`/evaluations/semesters/${id}/toggle`);
      addToast('Đã cập nhật trạng thái đợt đánh giá.', 'success');
      loadSemesters();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const previewTotal = Object.values(approvedScores).reduce((a, b) => a + (Number(b) || 0), 0);

  return (
    <div>
      <div className="card mb-4">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <div className="card-title">Quản lý học kỳ & đợt đánh giá</div>
            <div className="card-subtitle">Mở hoặc đóng quyền nộp phiếu tự đánh giá của sinh viên</div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowSemModal(true)}>
            <Plus size={15} /> Thêm học kỳ
          </button>
        </div>
        <div className="flex-row">
          {semesters.map((s) => (
            <div
              key={s.id}
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                border: '1px solid var(--border-light)',
                background: 'var(--bg-canvas)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div>
                <div className="text-sm fw-700">{s.name}</div>
                <div className="text-xs text-muted">{s.code}</div>
              </div>
              <span className={`badge ${s.status === 'open' ? 'badge-emerald' : 'badge-slate'}`}>
                {s.status === 'open' ? 'Đang mở' : 'Đã đóng'}
              </span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handleToggleSemester(s.id)}
                title={s.status === 'open' ? 'Đóng đợt đánh giá' : 'Mở đợt đánh giá'}
              >
                {s.status === 'open' ? <Lock size={14} /> : <Unlock size={14} />}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Danh sách phiếu điểm rèn luyện sinh viên</div>
            <div className="card-subtitle">Lọc theo học kỳ, trạng thái hoặc tìm kiếm theo tên/MSSV</div>
          </div>

          <div className="flex-row">
            <select
              className="select"
              style={{ width: 190 }}
              value={filters.semesterId}
              onChange={(e) => setFilters({ ...filters, semesterId: e.target.value })}
            >
              <option value="">Tất cả học kỳ</option>
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 155 }}
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="">Mọi trạng thái</option>
              <option value="submitted">Chờ duyệt</option>
              <option value="approved">Đã phê duyệt</option>
              <option value="rejected">Cần chỉnh sửa</option>
              <option value="draft">Bản nháp</option>
            </select>

            <form
              className="flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                loadEvaluations();
              }}
            >
              <input
                className="input"
                style={{ width: 195 }}
                placeholder="Tìm tên, MSSV, lớp..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
              <button type="submit" className="btn btn-secondary">
                <Search size={16} />
              </button>
            </form>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <div className="spinner" />
          </div>
        ) : evaluations.length === 0 ? (
          <div className="empty-state">Không tìm thấy phiếu đánh giá phù hợp.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Sinh viên</th>
                  <th>Lớp / Khoa</th>
                  <th>Học kỳ</th>
                  <th>Tự chấm</th>
                  <th>Điểm duyệt</th>
                  <th>Xếp loại</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {evaluations.map((ev) => (
                  <tr key={ev.id}>
                    <td>
                      <div className="fw-700">{ev.student_name}</div>
                      <div className="text-xs text-muted">{ev.student_code}</div>
                    </td>
                    <td>
                      <div>{ev.class_name || '—'}</div>
                      <div className="text-xs text-muted">{ev.faculty}</div>
                    </td>
                    <td className="text-sm">{ev.semester_name}</td>
                    <td className="fw-700">{ev.self_total}</td>
                    <td className="fw-700" style={{ color: 'var(--primary)' }}>
                      {ev.final_total !== null ? ev.final_total : '—'}
                    </td>
                    <td>
                      <ClassificationBadge classification={ev.classification} />
                    </td>
                    <td>
                      <EvaluationStatusBadge status={ev.status} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => openReviewModal(ev.id)}
                      >
                        <Eye size={14} /> Xem & Duyệt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedEval && (
        <div className="modal-backdrop" onClick={() => setSelectedEval(null)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="card-title">
                  Xét duyệt phiếu — {selectedEval.student_name} ({selectedEval.student_code})
                </div>
                <div className="text-xs text-muted">
                  {selectedEval.semester_name} · Lớp {selectedEval.class_name}
                </div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelectedEval(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <div
                className="flex-between mb-3"
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  background: '#f8fafc',
                  border: '1px solid var(--border-light)',
                }}
              >
                <div>
                  <span className="text-xs text-muted">Sinh viên tự chấm: </span>
                  <strong>{selectedEval.self_total}/100</strong>
                </div>
                <div>
                  <span className="text-xs text-muted">Tổng điểm duyệt dự kiến: </span>
                  <strong style={{ color: 'var(--primary)', fontSize: '1.05rem' }}>
                    {previewTotal}/100
                  </strong>
                </div>
              </div>

              {selectedEval.student_note && (
                <div className="alert alert-info">
                  <div>
                    <strong>Ghi chú của sinh viên:</strong> {selectedEval.student_note}
                  </div>
                </div>
              )}

              <div className="table-wrap mb-3">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Tiêu chí</th>
                      <th>Minh chứng</th>
                      <th>Tự chấm</th>
                      <th>Điểm duyệt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedEval.items || []).map((item) => (
                      <tr key={item.criterion_id}>
                        <td>
                          <div className="fw-700 text-sm">
                            {item.code}: {item.title}
                          </div>
                          <div className="text-xs text-muted">Tối đa {item.max_score} điểm</div>
                        </td>
                        <td className="text-xs text-muted" style={{ maxWidth: 220 }}>
                          {item.evidence || 'Không có minh chứng'}
                        </td>
                        <td className="fw-700">{item.self_score}</td>
                        <td>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={item.max_score}
                            className="input"
                            style={{ width: 76, textAlign: 'center', fontWeight: 700 }}
                            value={approvedScores[item.criterion_id] ?? 0}
                            onChange={(e) => {
                              const val = Math.max(
                                0,
                                Math.min(item.max_score, Number(e.target.value) || 0)
                              );
                              setApprovedScores((prev) => ({ ...prev, [item.criterion_id]: val }));
                            }}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Nhận xét / Phản hồi của Quản trị viên</label>
                <textarea
                  className="textarea"
                  placeholder="Ghi chú lý do điều chỉnh điểm hoặc yêu cầu bổ sung minh chứng..."
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn btn-danger"
                disabled={reviewing}
                onClick={() => handleReviewSubmit('rejected')}
              >
                <XCircle size={16} /> Yêu cầu sửa
              </button>
              <button
                className="btn btn-success"
                disabled={reviewing}
                onClick={() => handleReviewSubmit('approved')}
              >
                <CheckCircle2 size={16} /> Phê duyệt ({previewTotal}đ)
              </button>
            </div>
          </div>
        </div>
      )}

      {showSemModal && (
        <div className="modal-backdrop" onClick={() => setShowSemModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="card-title">Thêm học kỳ mới</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowSemModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateSemester}>
              <div className="modal-body">
                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Mã học kỳ *</label>
                    <input
                      className="input"
                      required
                      placeholder="2026-2027-HK1"
                      value={semForm.code}
                      onChange={(e) => setSemForm({ ...semForm, code: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Năm học *</label>
                    <input
                      className="input"
                      required
                      placeholder="2026-2027"
                      value={semForm.academicYear}
                      onChange={(e) => setSemForm({ ...semForm, academicYear: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Tên hiển thị *</label>
                  <input
                    className="input"
                    required
                    placeholder="Học kỳ 1 (2026 – 2027)"
                    value={semForm.name}
                    onChange={(e) => setSemForm({ ...semForm, name: e.target.value })}
                  />
                </div>
                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Ngày bắt đầu</label>
                    <input
                      type="date"
                      className="input"
                      value={semForm.startDate}
                      onChange={(e) => setSemForm({ ...semForm, startDate: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ngày kết thúc</label>
                    <input
                      type="date"
                      className="input"
                      value={semForm.endDate}
                      onChange={(e) => setSemForm({ ...semForm, endDate: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowSemModal(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  Tạo học kỳ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
