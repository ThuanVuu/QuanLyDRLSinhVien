import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Award, ArrowRight, QrCode } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function CheckInPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [state, setState] = useState({ status: 'loading', message: '', data: null });

  useEffect(() => {
    if (!token) {
      setState({
        status: 'error',
        message: 'Liên kết điểm danh thiếu mã QR hợp lệ.',
        data: null,
      });
      return;
    }

    let cancelled = false;
    api
      .post('/activities/checkin', { token })
      .then((res) => {
        if (!cancelled) {
          setState({ status: 'success', message: res.message, data: res });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            status: err.data?.alreadyCompleted ? 'already' : 'error',
            message: err.message,
            data: err.data || null,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div style={{ maxWidth: 540, margin: '24px auto' }}>
      <div className="card" style={{ textAlign: 'center', padding: '32px 24px' }}>
        {state.status === 'loading' && (
          <>
            <div className="spinner mb-3" />
            <div className="card-title">Đang xác thực mã QR điểm danh...</div>
            <p className="text-sm text-muted mt-1">Vui lòng đợi trong giây lát.</p>
          </>
        )}

        {(state.status === 'success' || state.status === 'already') && (
          <>
            <div
              className="kpi-icon emerald"
              style={{ width: 60, height: 60, borderRadius: 18, margin: '0 auto 16px' }}
            >
              <CheckCircle2 size={32} />
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 8 }}>
              {state.status === 'success'
                ? 'Điểm danh hoàn tất!'
                : 'Sự kiện đã hoàn tất trước đó'}
            </h2>
            <p className="text-sm text-muted mb-4">{state.message}</p>

            {state.data?.activity && (
              <div
                style={{
                  textAlign: 'left',
                  padding: 16,
                  borderRadius: 14,
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-light)',
                  marginBottom: 20,
                }}
              >
                <div className="flex-between mb-2">
                  <span className="badge badge-emerald">
                    <Award size={13} /> +{state.data.activity.points} điểm rèn luyện
                  </span>
                  <span className="badge badge-blue">
                    Nhóm {state.data.activity.criterion_group}
                  </span>
                </div>
                <div className="fw-700">{state.data.activity.title}</div>
                {state.data.scoreResult?.appliedToEvaluation && (
                  <div className="text-xs text-muted mt-2">
                    Tổng điểm phiếu tự đánh giá hiện tại:{' '}
                    <strong style={{ color: 'var(--primary)' }}>
                      {state.data.scoreResult.newTotal}/100
                    </strong>
                  </div>
                )}
              </div>
            )}

            <div className="flex-row" style={{ justifyContent: 'center' }}>
              <Link to="/activities" className="btn btn-secondary">
                Xem sự kiện
              </Link>
              {user?.role === 'user' && (
                <Link to="/self-evaluation" className="btn btn-primary">
                  <span>Xem phiếu điểm DRL</span>
                  <ArrowRight size={16} />
                </Link>
              )}
            </div>
          </>
        )}

        {state.status === 'error' && (
          <>
            <div
              className="kpi-icon"
              style={{
                width: 60,
                height: 60,
                borderRadius: 18,
                margin: '0 auto 16px',
                background: '#fef2f2',
                color: '#dc2626',
              }}
            >
              <AlertCircle size={32} />
            </div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 8 }}>
              Không thể điểm danh
            </h2>
            <p className="text-sm text-muted mb-4">{state.message}</p>
            <Link to="/activities" className="btn btn-primary">
              <QrCode size={16} /> Quay lại trang Sự kiện
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
