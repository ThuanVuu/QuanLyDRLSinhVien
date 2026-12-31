import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, QrCode, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function QrScannerModal({ onClose, onSuccess }) {
  const { addToast } = useAuth();
  const [manualInput, setManualInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const scannerRef = useRef(null);
  const handledRef = useRef(false);

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Bỏ qua lỗi dừng camera
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const submitToken = async (rawToken) => {
    if (!rawToken || submitting) return;
    setSubmitting(true);
    try {
      const res = await api.post('/activities/checkin', { token: rawToken });
      await stopScanner();
      setResult({ type: 'success', message: res.message, activity: res.activity });
      addToast(res.message, 'success');
      if (onSuccess) onSuccess(res);
    } catch (err) {
      setResult({ type: 'error', message: err.message });
      addToast(err.message, 'error');
      handledRef.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    setResult(null);
    handledRef.current = false;
    try {
      await stopScanner();
      const html5Qr = new Html5Qrcode('qr-reader-region');
      scannerRef.current = html5Qr;
      setCameraActive(true);
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          if (handledRef.current) return;
          handledRef.current = true;
          submitToken(decodedText);
        },
        () => {}
      );
    } catch {
      setCameraActive(false);
      setCameraError(
        'Không thể mở camera (có thể do chưa cấp quyền hoặc thiết bị không có camera). Bạn có thể dán mã/link QR bên dưới.'
      );
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    submitToken(manualInput.trim());
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="flex-row">
            <QrCode size={20} color="#2563eb" />
            <div className="card-title">Quét mã QR điểm danh sự kiện</div>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={async () => {
              await stopScanner();
              onClose();
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {result && (
            <div className={`alert ${result.type === 'success' ? 'alert-success' : 'alert-error'}`}>
              {result.type === 'success' ? (
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              ) : (
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              )}
              <span>{result.message}</span>
            </div>
          )}

          <div
            style={{
              borderRadius: 14,
              border: '1px dashed var(--border-light)',
              background: 'var(--bg-canvas)',
              padding: 16,
              textAlign: 'center',
              marginBottom: 18,
            }}
          >
            <div
              id="qr-reader-region"
              style={{
                width: '100%',
                maxWidth: 320,
                margin: '0 auto',
                overflow: 'hidden',
                borderRadius: 12,
              }}
            />

            {!cameraActive && (
              <div style={{ padding: '14px 0' }}>
                <p className="text-sm text-muted mb-3">
                  Dùng camera điện thoại/máy tính để quét mã QR do Ban tổ chức cung cấp.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={startCamera}
                  disabled={submitting}
                >
                  <Camera size={16} />
                  <span>Mở camera quét QR</span>
                </button>
              </div>
            )}

            {cameraActive && (
              <button
                type="button"
                className="btn btn-secondary btn-sm mt-2"
                onClick={stopScanner}
              >
                Tắt camera
              </button>
            )}

            {cameraError && (
              <div className="text-xs text-muted mt-2" style={{ color: 'var(--rose)' }}>
                {cameraError}
              </div>
            )}
          </div>

          <form onSubmit={handleManualSubmit}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Hoặc nhập mã / dán link điểm danh QR</label>
              <div className="flex-row" style={{ flexWrap: 'nowrap' }}>
                <input
                  className="input"
                  placeholder="Dán link điểm danh hoặc mã token QR..."
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || !manualInput.trim()}
                >
                  {submitting ? 'Đang xử lý...' : 'Điểm danh'}
                </button>
              </div>
            </div>
          </form>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={async () => {
              await stopScanner();
              onClose();
            }}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
