import { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  RotateCcw,
  RotateCw,
  ZoomIn,
  Check,
  Image as ImageIcon,
  Move,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

const PREVIEW_SIZE = 220;
const OUTPUT_SIZE = 256;

export default function AvatarUploadModal({ onClose, onSaved }) {
  const { addToast } = useAuth();
  const fileInputRef = useRef(null);
  const imgRef = useRef(null);

  const [imageSrc, setImageSrc] = useState('');
  const [imgMeta, setImgMeta] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (imageSrc && imageSrc.startsWith('blob:')) {
        URL.revokeObjectURL(imageSrc);
      }
    };
  }, [imageSrc]);

  const handleSelectFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      addToast('Vui lòng chọn tệp hình ảnh (PNG, JPG, WEBP).', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      addToast('Ảnh tải lên tối đa 5MB.', 'error');
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgMeta({ width: img.naturalWidth, height: img.naturalHeight });
      setImageSrc(url);
      setZoom(1);
      setRotation(0);
      setOffsetX(0);
      setOffsetY(0);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      addToast('Không thể đọc hình ảnh này. Vui lòng thử ảnh khác.', 'error');
    };
    img.src = url;
  };

  const handlePointerDown = (e) => {
    if (!imageSrc) return;
    setDragging(true);
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    dragStartRef.current = { x: clientX, y: clientY, ox: offsetX, oy: offsetY };
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const dx = clientX - dragStartRef.current.x;
    const dy = clientY - dragStartRef.current.y;
    setOffsetX(Math.max(-120, Math.min(120, dragStartRef.current.ox + dx)));
    setOffsetY(Math.max(-120, Math.min(120, dragStartRef.current.oy + dy)));
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffsetX(0);
    setOffsetY(0);
  };

  const renderCroppedDataUrl = () => {
    const img = imgRef.current;
    if (!img) return '';

    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    const scaleRatio = OUTPUT_SIZE / PREVIEW_SIZE;
    const baseScale = Math.max(PREVIEW_SIZE / img.naturalWidth, PREVIEW_SIZE / img.naturalHeight);
    const drawW = img.naturalWidth * baseScale * zoom * scaleRatio;
    const drawH = img.naturalHeight * baseScale * zoom * scaleRatio;

    ctx.save();
    ctx.translate(
      OUTPUT_SIZE / 2 + offsetX * scaleRatio,
      OUTPUT_SIZE / 2 + offsetY * scaleRatio
    );
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    return canvas.toDataURL('image/jpeg', 0.86);
  };

  const handleConfirm = async () => {
    if (!imageSrc) return;
    setSaving(true);
    try {
      const dataUrl = renderCroppedDataUrl();
      const res = await api.put('/auth/avatar', { avatarUrl: dataUrl });
      addToast(res.message, 'success');
      if (onSaved) await onSaved(res.user);
      onClose();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  // Tính kích thước ảnh trong khung preview 220x220
  const baseScale =
    imgMeta.width && imgMeta.height
      ? Math.max(PREVIEW_SIZE / imgMeta.width, PREVIEW_SIZE / imgMeta.height)
      : 1;
  const displayW = imgMeta.width * baseScale;
  const displayH = imgMeta.height * baseScale;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      onMouseMove={handlePointerMove}
      onMouseUp={handlePointerUp}
      onTouchMove={handlePointerMove}
      onTouchEnd={handlePointerUp}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="card-title">Cập nhật ảnh đại diện</div>
            <div className="text-xs text-muted">
              Xem trước, kéo căn chỉnh, phóng to hoặc xoay ảnh trước khi xác nhận
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ textAlign: 'center' }}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            style={{ display: 'none' }}
            onChange={handleSelectFile}
          />

          {/* Placeholder xem trước ảnh đại diện (hình tròn 220x220) */}
          <div
            onMouseDown={handlePointerDown}
            onTouchStart={handlePointerDown}
            style={{
              width: PREVIEW_SIZE,
              height: PREVIEW_SIZE,
              borderRadius: '50%',
              margin: '0 auto 16px',
              overflow: 'hidden',
              position: 'relative',
              background: 'var(--bg-canvas)',
              border: imageSrc ? '3px solid var(--primary)' : '2px dashed var(--border-light)',
              boxShadow: 'var(--shadow-sm)',
              cursor: imageSrc ? (dragging ? 'grabbing' : 'grab') : 'pointer',
              userSelect: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onClick={() => {
              if (!imageSrc) fileInputRef.current?.click();
            }}
          >
            {imageSrc ? (
              <img
                src={imageSrc}
                alt="Xem trước ảnh đại diện"
                draggable={false}
                style={{
                  position: 'absolute',
                  width: displayW,
                  height: displayH,
                  left: '50%',
                  top: '50%',
                  transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) rotate(${rotation}deg) scale(${zoom})`,
                  transformOrigin: 'center center',
                  pointerEvents: 'none',
                }}
              />
            ) : (
              <div style={{ padding: 20, color: 'var(--text-muted)' }}>
                <ImageIcon size={36} style={{ margin: '0 auto 8px', opacity: 0.6 }} />
                <div className="text-sm fw-700" style={{ color: 'var(--text-secondary)' }}>
                  Xem trước ảnh đại diện
                </div>
                <div className="text-xs text-muted mt-1">Bấm để chọn ảnh từ thiết bị</div>
              </div>
            )}
          </div>

          <div className="flex-row mb-3" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} /> {imageSrc ? 'Chọn ảnh khác' : 'Chọn ảnh từ thiết bị'}
            </button>
            {imageSrc && (
              <>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setRotation((r) => (r - 90) % 360)}
                  title="Xoay trái 90°"
                >
                  <RotateCcw size={14} /> Xoay trái
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  title="Xoay phải 90°"
                >
                  <RotateCw size={14} /> Xoay phải
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleReset}
                >
                  Đặt lại
                </button>
              </>
            )}
          </div>

          {imageSrc && (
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
                <span className="text-xs fw-700 flex-row" style={{ gap: 6 }}>
                  <ZoomIn size={14} /> Thu phóng: {Math.round(zoom * 100)}%
                </span>
                <span className="text-xs text-muted flex-row" style={{ gap: 4 }}>
                  <Move size={13} /> Kéo trực tiếp trên ảnh để căn vị trí
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={2.6}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Hủy
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!imageSrc || saving}
            onClick={handleConfirm}
          >
            <Check size={16} />
            <span>{saving ? 'Đang lưu...' : 'Xác nhận lưu ảnh'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
