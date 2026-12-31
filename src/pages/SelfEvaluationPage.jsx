import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Send, AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ClassificationBadge, EvaluationStatusBadge } from '../components/StatusBadge.jsx';

function classifyLocal(total) {
  if (total >= 90) return 'Xuất sắc';
  if (total >= 80) return 'Tốt';
  if (total >= 65) return 'Khá';
  if (total >= 50) return 'Trung bình';
  if (total >= 35) return 'Yếu';
  return 'Kém';
}

export default function SelfEvaluationPage() {
  const { addToast } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const querySemesterId = searchParams.get('semesterId');

  const [criteria, setCriteria] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [myEvaluations, setMyEvaluations] = useState([]);
  const [selectedSemId, setSelectedSemId] = useState('');
  const [scores, setScores] = useState({});
  const [evidences, setEvidences] = useState({});
  const [studentNote, setStudentNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Trạng thái tự động lưu nháp: 'idle' | 'saving' | 'saved' | 'error'
  const [autoSaveState, setAutoSaveState] = useState('idle');
  const [lastSavedAt, setLastSavedAt] = useState('');
  const dirtyRef = useRef(false);
  const autoSaveTimerRef = useRef(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, sRes, eRes] = await Promise.all([
        api.get('/evaluations/criteria'),
        api.get('/evaluations/semesters'),
        api.get('/evaluations/my'),
      ]);
      setCriteria(cRes.criteria || []);
      setSemesters(sRes.semesters || []);
      setMyEvaluations(eRes.evaluations || []);

      const fromQuery = querySemesterId
        ? (sRes.semesters || []).find((s) => String(s.id) === String(querySemesterId))
        : null;
      const openSem =
        fromQuery || (sRes.semesters || []).find((s) => s.status === 'open') || sRes.semesters?.[0];
      if (openSem && !selectedSemId) {
        setSelectedSemId(String(openSem.id));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const currentSem = semesters.find((s) => String(s.id) === String(selectedSemId));
  const currentEval = myEvaluations.find((e) => String(e.semester_id) === String(selectedSemId));

  useEffect(() => {
    // Khởi tạo dữ liệu từ server -> reset cờ dirty để không auto-save khi mới tải trang
    dirtyRef.current = false;
    setAutoSaveState('idle');
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    const nextScores = {};
    const nextEvidences = {};
    for (const c of criteria) {
      const found = currentEval?.items?.find((i) => i.criterion_id === c.id);
      nextScores[c.id] = found ? found.self_score : 0;
      nextEvidences[c.id] = found ? found.evidence || '' : '';
    }
    setScores(nextScores);
    setEvidences(nextEvidences);
    setStudentNote(currentEval?.student_note || '');
  }, [selectedSemId, criteria, currentEval?.id]);

  const groupedCriteria = useMemo(() => {
    const map = new Map();
    for (const c of criteria) {
      if (!map.has(c.group_number)) {
        map.set(c.group_number, {
          groupNumber: c.group_number,
          groupTitle: c.group_title,
          items: [],
          maxTotal: 0,
        });
      }
      const g = map.get(c.group_number);
      g.items.push(c);
      g.maxTotal += c.max_score;
    }
    return Array.from(map.values());
  }, [criteria]);

  const totalSelfScore = useMemo(
    () => Object.values(scores).reduce((sum, val) => sum + (Number(val) || 0), 0),
    [scores]
  );

  const isLocked =
    !currentSem || currentSem.status !== 'open' || currentEval?.status === 'approved';

  const buildPayload = useCallback(
    (action) => ({
      semesterId: currentSem?.id,
      action,
      studentNote,
      items: criteria.map((c) => ({
        criterionId: c.id,
        selfScore: Number(scores[c.id]) || 0,
        evidence: evidences[c.id] || '',
      })),
    }),
    [currentSem?.id, studentNote, criteria, scores, evidences]
  );

  // Tự động lưu nháp sau 1 giây mỗi khi sinh viên thay đổi điểm, minh chứng hoặc ghi chú
  useEffect(() => {
    if (!dirtyRef.current || isLocked || !currentSem || criteria.length === 0 || submitting) {
      return;
    }

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    setAutoSaveState('saving');
    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        const res = await api.post('/evaluations/my', buildPayload('draft'));
        dirtyRef.current = false;
        setAutoSaveState('saved');
        setLastSavedAt(new Date().toLocaleTimeString('vi-VN'));
        if (res.evaluation) {
          setMyEvaluations((prev) => {
            const exists = prev.some((e) => e.id === res.evaluation.id);
            return exists
              ? prev.map((e) => (e.id === res.evaluation.id ? res.evaluation : e))
              : [res.evaluation, ...prev];
          });
        }
      } catch {
        setAutoSaveState('error');
      }
    }, 1000);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [scores, evidences, studentNote, isLocked, currentSem, criteria.length, submitting, buildPayload]);

  const handleSubmitForReview = async () => {
    if (!currentSem || isLocked) return;
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    setSubmitting(true);
    try {
      const res = await api.post('/evaluations/my', buildPayload('submit'));
      dirtyRef.current = false;
      addToast(res.message, 'success', 6500);
      navigate('/', { replace: true });
    } catch (err) {
      addToast(err.message, 'error', 5500);
    } finally {
      setSubmitting(false);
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
      <div className="card mb-4">
        <div className="flex-between">
          <div>
            <div className="page-hero-title" style={{ fontSize: '1.22rem' }}>
              Phiếu tự đánh giá điểm rèn luyện
            </div>
            <div className="page-hero-subtitle">
              Chọn học kỳ, tự chấm điểm theo 5 nhóm tiêu chí — mọi thay đổi sẽ tự động lưu nháp.
            </div>
          </div>

          <select
            className="select"
            style={{ width: '100%', maxWidth: 260 }}
            value={selectedSemId}
            onChange={(e) => setSelectedSemId(e.target.value)}
          >
            {semesters.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.status === 'open' ? 'Đang mở' : 'Đã đóng'})
              </option>
            ))}
          </select>
        </div>

        <div className="score-summary-bar">
          <div className="flex-between">
            <div className="flex-row" style={{ gap: 22 }}>
              <div>
                <div className="text-xs text-muted">Tổng điểm tự chấm</div>
                <div
                  style={{
                    fontSize: '1.68rem',
                    fontWeight: 800,
                    color: 'var(--primary)',
                    fontVariantNumeric: 'tabular-nums',
                    lineHeight: 1.2,
                  }}
                >
                  {totalSelfScore} <span className="text-sm text-muted">/ 100</span>
                </div>
              </div>
              <div>
                <div className="text-xs text-muted">Xếp loại dự kiến</div>
                <div className="mt-1">
                  <ClassificationBadge classification={classifyLocal(totalSelfScore)} />
                </div>
              </div>
              <div>
                <div className="text-xs text-muted">Trạng thái</div>
                <div className="mt-1">
                  {currentEval ? (
                    <EvaluationStatusBadge status={currentEval.status} />
                  ) : (
                    <span className="badge badge-slate">Chưa tạo</span>
                  )}
                </div>
              </div>
            </div>

            {!isLocked && (
              <div className="flex-row" style={{ gap: 12 }}>
                {autoSaveState === 'saving' && (
                  <span className="badge badge-blue">
                    <Loader2 size={13} className="spin-icon" /> Đang tự động lưu nháp...
                  </span>
                )}
                {autoSaveState === 'saved' && (
                  <span className="badge badge-emerald">
                    <CheckCircle2 size={13} /> Đã tự lưu nháp ({lastSavedAt})
                  </span>
                )}
                {autoSaveState === 'error' && (
                  <span className="badge badge-rose">Chưa thể tự lưu nháp</span>
                )}

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={submitting}
                  onClick={handleSubmitForReview}
                >
                  <Send size={16} />
                  <span>{submitting ? 'Đang gửi...' : 'Gửi xét duyệt'}</span>
                </button>
              </div>
            )}
          </div>
          <div className="progress-track mt-3" style={{ height: 7 }}>
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, Math.max(0, totalSelfScore))}%` }}
            />
          </div>
        </div>

        {currentEval?.status === 'submitted' && (
          <div className="alert alert-warning mt-3" style={{ marginBottom: 0 }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <strong>Phiếu đang đợi xét duyệt.</strong> Bạn vẫn có thể chỉnh sửa trực tiếp các mục
              bên dưới và bấm <strong>Gửi xét duyệt</strong> lại trước khi quản trị viên phê duyệt.
            </div>
          </div>
        )}

        {currentEval?.status === 'rejected' && currentEval.admin_note && (
          <div className="alert alert-warning mt-3" style={{ marginBottom: 0 }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <strong>Yêu cầu chỉnh sửa từ quản trị viên:</strong> {currentEval.admin_note}
            </div>
          </div>
        )}

        {currentEval?.status === 'approved' && (
          <div className="alert alert-success mt-3" style={{ marginBottom: 0 }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <strong>Phiếu đã được phê duyệt chính thức!</strong> Điểm rèn luyện:{' '}
              <strong>
                {currentEval.final_total}/100 ({currentEval.classification})
              </strong>
              . Bạn không thể chỉnh sửa hoặc gửi thêm đơn xét duyệt nào trong học kỳ này.
              {currentEval.admin_note && ` — Ghi chú: ${currentEval.admin_note}`}
            </div>
          </div>
        )}

        {currentSem?.status !== 'open' && currentEval?.status !== 'approved' && (
          <div className="alert alert-info mt-3" style={{ marginBottom: 0 }}>
            <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>Đợt đánh giá của học kỳ này đã đóng. Bạn chỉ có thể xem lại dữ liệu.</span>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {groupedCriteria.map((group) => {
          const groupScore = group.items.reduce(
            (acc, item) => acc + (Number(scores[item.id]) || 0),
            0
          );
          return (
            <div key={group.groupNumber} className="card">
              <div className="card-header" style={{ marginBottom: 14 }}>
                <div className="card-title">
                  Nhóm {group.groupNumber}: {group.groupTitle}
                </div>
                <span className="badge badge-blue">
                  {groupScore} / {group.maxTotal} điểm
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {group.items.map((c) => {
                  const approvedItem = currentEval?.items?.find((i) => i.criterion_id === c.id);
                  return (
                    <div
                      key={c.id}
                      style={{
                        padding: 15,
                        borderRadius: 12,
                        border: '1px solid var(--border-light)',
                        background: '#ffffff',
                      }}
                    >
                      <div className="flex-between" style={{ alignItems: 'flex-start' }}>
                        <div style={{ flex: 1, minWidth: 200 }}>
                          <div className="fw-700 text-sm">
                            <span style={{ color: 'var(--primary)', marginRight: 6 }}>{c.code}</span>
                            {c.title}
                          </div>
                          <div className="text-xs text-muted mt-1">{c.description}</div>
                        </div>

                        <div className="flex-row" style={{ flexShrink: 0 }}>
                          <label className="text-xs text-muted">Điểm:</label>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={c.max_score}
                            disabled={isLocked}
                            className="input"
                            style={{ width: 78, textAlign: 'center', fontWeight: 700 }}
                            value={scores[c.id] ?? 0}
                            onChange={(e) => {
                              const raw = Math.max(
                                0,
                                Math.min(c.max_score, Number(e.target.value) || 0)
                              );
                              dirtyRef.current = true;
                              setScores((prev) => ({ ...prev, [c.id]: raw }));
                            }}
                          />
                          <span className="text-xs text-muted">/ {c.max_score}</span>
                          {approvedItem?.approved_score !== null &&
                            approvedItem?.approved_score !== undefined && (
                              <span className="badge badge-emerald">
                                Duyệt: {approvedItem.approved_score}
                              </span>
                            )}
                        </div>
                      </div>

                      <div className="mt-2">
                        <input
                          type="text"
                          disabled={isLocked}
                          className="input"
                          placeholder="Ghi chú minh chứng (link giấy chứng nhận, tên hoạt động...)"
                          value={evidences[c.id] || ''}
                          onChange={(e) => {
                            dirtyRef.current = true;
                            setEvidences((prev) => ({ ...prev, [c.id]: e.target.value }));
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="card">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Ghi chú chung gửi Cố vấn học tập / Quản trị viên</label>
            <textarea
              className="textarea"
              disabled={isLocked}
              placeholder="Trình bày thêm về các thành tích nổi bật hoặc minh chứng bổ sung..."
              value={studentNote}
              onChange={(e) => {
                dirtyRef.current = true;
                setStudentNote(e.target.value);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
