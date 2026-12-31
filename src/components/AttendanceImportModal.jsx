import { useState, useRef } from 'react';
import {
  X,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Link2,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  EXPECTED_COLUMNS,
  exportStyledExcel,
  exportCsvFile,
  parseSpreadsheetFile,
} from '../utils/excelExport.js';

export default function AttendanceImportModal({ activity, onClose, onImported }) {
  const { addToast } = useAuth();
  const fileInputRef = useRef(null);

  const [googleSheetUrl, setGoogleSheetUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [columnError, setColumnError] = useState(null);
  const [importReport, setImportReport] = useState(null);

  const handleDownloadCurrent = async (type) => {
    setDownloading(true);
    try {
      const res = await api.get(`/activities/${activity.id}/registrations`);
      if (type === 'xlsx') {
        await exportStyledExcel(res.activity || activity, res.registrations || []);
        addToast('Đã tải mẫu Excel (.xlsx) có sẵn checkbox tick trực tiếp!', 'success');
      } else {
        exportCsvFile(res.activity || activity, res.registrations || []);
        addToast('Đã tải file CSV (.csv)!', 'success');
      }
    } catch (err) {
      addToast(err.message || 'Không thể tải danh sách sinh viên.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const submitImportPayload = async (payload) => {
    setImporting(true);
    setColumnError(null);
    setImportReport(null);
    try {
      const res = await api.post(`/activities/${activity.id}/import-attendance`, payload);
      setImportReport(res.report);
      addToast(res.message, 'success');
      if (onImported) await onImported();
    } catch (err) {
      const d = err.data || {};
      setColumnError({
        message: err.message,
        missingColumns: d.missingColumns || [],
        extraColumns: d.extraColumns || [],
        duplicateColumns: d.duplicateColumns || [],
        expectedColumns: d.expectedColumns || EXPECTED_COLUMNS,
      });
      addToast(err.message, 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setColumnError(null);
    setImportReport(null);

    try {
      const { headers, rows } = await parseSpreadsheetFile(file);
      if (headers.length === 0) {
        setColumnError({
          message: 'Tệp trống hoặc không tìm thấy dòng tiêu đề cột.',
          missingColumns: EXPECTED_COLUMNS,
          extraColumns: [],
          duplicateColumns: [],
          expectedColumns: EXPECTED_COLUMNS,
        });
        return;
      }

      await submitImportPayload({
        headers,
        rows,
        sourceName: file.name,
      });
    } catch {
      addToast('Không thể đọc tệp. Vui lòng chọn tệp .xlsx, .xls hoặc .csv hợp lệ.', 'error');
    }
  };

  const handleGoogleSheetSubmit = async (e) => {
    e.preventDefault();
    if (!googleSheetUrl.trim()) return;
    await submitImportPayload({ googleSheetUrl: googleSheetUrl.trim() });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="card-title">Đối chiếu điểm danh sự kiện</div>
            <div className="text-xs text-muted">{activity.title}</div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Hướng dẫn & tải file mẫu/danh sách */}
          <div className="alert alert-info">
            <FileSpreadsheet size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div className="fw-700 mb-1">
                Tải danh sách về chỉnh sửa bằng tay, sau đó tải lên để đối chiếu tự động:
              </div>
              <div className="text-xs">
                • Cập nhật cột <strong>Trạng thái điểm danh</strong> bằng checkbox{' '}
                <code>☑</code> (hoặc <code>X</code> / <code>1</code> / <code>TRUE</code> /{' '}
                <code>Đã điểm danh</code>) cho sinh viên đã tham gia, và <code>☐</code> (hoặc{' '}
                <code>0</code> / <code>FALSE</code>) nếu chưa điểm danh.
                <br />• Giữ đúng <strong>10 cột chuẩn</strong> (nếu thiếu hoặc dư cột, hệ thống sẽ
                báo chi tiết tên từng cột lỗi).
              </div>
              <div className="flex-row mt-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={downloading}
                  onClick={() => handleDownloadCurrent('xlsx')}
                >
                  <Download size={13} /> Tải mẫu (.xlsx)
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={downloading}
                  onClick={() => handleDownloadCurrent('csv')}
                >
                  <Download size={13} /> Tải mẫu (.CSV)
                </button>
              </div>
            </div>
          </div>

          {/* Cách 1: Tải lên CSV / Excel */}
          <div
            style={{
              padding: 18,
              borderRadius: 14,
              border: '1.5px dashed var(--border-light)',
              background: 'var(--bg-canvas)',
              textAlign: 'center',
              marginBottom: 16,
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <div className="fw-700 text-sm mb-1">
              Cách 1: Tải tệp Excel (.xlsx, .xls) hoặc CSV (.csv) lên đối chiếu
            </div>
            <p className="text-xs text-muted mb-3">
              Tự động kiểm tra cột thiếu/dư, đối chiếu theo MSSV/Email và cộng điểm rèn luyện.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} />
              <span>{importing ? 'Đang đối chiếu...' : 'Chọn tệp CSV / Excel tải lên'}</span>
            </button>
          </div>

          {/* Cách 2: Google Sheets */}
          <form
            onSubmit={handleGoogleSheetSubmit}
            style={{
              padding: 16,
              borderRadius: 14,
              border: '1px solid var(--border-light)',
              background: '#ffffff',
              marginBottom: 16,
            }}
          >
            <div className="fw-700 text-sm mb-1 flex-row" style={{ gap: 6 }}>
              <Link2 size={15} color="#2563eb" />
              <span>Cách 2: Đối chiếu trực tiếp từ link Google Sheets</span>
            </div>
            <p className="text-xs text-muted mb-2">
              Đặt quyền chia sẻ{' '}
              <strong>&ldquo;Bất kỳ ai có đường liên kết đều có thể xem&rdquo;</strong> rồi dán link
              vào ô bên dưới.
            </p>
            <div className="flex-row" style={{ flexWrap: 'nowrap' }}>
              <input
                type="url"
                className="input"
                placeholder="https://docs.google.com/spreadsheets/d/..."
                value={googleSheetUrl}
                onChange={(e) => setGoogleSheetUrl(e.target.value)}
                required
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={importing || !googleSheetUrl.trim()}
              >
                {importing ? 'Đang đọc...' : 'Đối chiếu'}
              </button>
            </div>
          </form>

          {/* Lỗi chi tiết cột thiếu / cột dư */}
          {columnError && (
            <div className="alert alert-error" style={{ flexDirection: 'column', gap: 10 }}>
              <div className="flex-row" style={{ alignItems: 'flex-start' }}>
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <div className="fw-700">{columnError.message}</div>
              </div>

              {columnError.missingColumns?.length > 0 && (
                <div>
                  <div className="text-xs fw-700 mb-1">
                    Các cột bị thiếu ({columnError.missingColumns.length}):
                  </div>
                  <div className="flex-row">
                    {columnError.missingColumns.map((col) => (
                      <span key={col} className="badge badge-rose">
                        Thiếu: {col}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {columnError.extraColumns?.length > 0 && (
                <div>
                  <div className="text-xs fw-700 mb-1">
                    Các cột bị dư không hợp lệ ({columnError.extraColumns.length}):
                  </div>
                  <div className="flex-row">
                    {columnError.extraColumns.map((col) => (
                      <span key={col} className="badge badge-amber">
                        Dư: {col}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {columnError.duplicateColumns?.length > 0 && (
                <div>
                  <div className="text-xs fw-700 mb-1">Các cột bị trùng tên:</div>
                  <div className="flex-row">
                    {columnError.duplicateColumns.map((col, idx) => (
                      <span key={`${col}-${idx}`} className="badge badge-rose">
                        Trùng: {col}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-xs" style={{ color: '#7f1d1d' }}>
                <strong>10 cột chuẩn bắt buộc:</strong>{' '}
                {(columnError.expectedColumns || EXPECTED_COLUMNS).join(' | ')}
              </div>
            </div>
          )}

          {/* Báo cáo đối chiếu thành công */}
          {importReport && (
            <div className="alert alert-success" style={{ flexDirection: 'column', gap: 10 }}>
              <div className="flex-row">
                <CheckCircle2 size={18} />
                <strong>Kết quả đối chiếu từ {importReport.source}</strong>
              </div>
              <div className="flex-row">
                <span className="badge badge-blue">Tổng dòng: {importReport.totalRows}</span>
                <span className="badge badge-emerald">
                  Mới cập nhật đã điểm danh: +{importReport.markedAttended}
                </span>
                <span className="badge badge-amber">
                  Chuyển chưa điểm danh: {importReport.markedNotAttended}
                </span>
                <span className="badge badge-slate">Giữ nguyên: {importReport.unchanged}</span>
              </div>

              {importReport.notFoundRows?.length > 0 && (
                <div style={{ width: '100%', marginTop: 4 }}>
                  <div className="text-xs fw-700 mb-1" style={{ color: '#b45309' }}>
                    Không tìm thấy trên hệ thống ({importReport.notFoundCount} dòng):
                  </div>
                  <div className="text-xs">
                    {importReport.notFoundRows.map((r) => (
                      <div key={`nf-${r.row}`}>
                        • Dòng {r.row}: <strong>{r.student_code}</strong> ({r.full_name}) —{' '}
                        {r.reason}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {importReport.invalidStatusRows?.length > 0 && (
                <div style={{ width: '100%', marginTop: 4 }}>
                  <div className="text-xs fw-700 mb-1" style={{ color: '#b91c1c' }}>
                    Trạng thái điểm danh không hợp lệ ({importReport.invalidStatusCount} dòng):
                  </div>
                  <div className="text-xs">
                    {importReport.invalidStatusRows.map((r) => (
                      <div key={`inv-${r.row}`}>
                        • Dòng {r.row}: <strong>{r.student_code}</strong> — {r.reason}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
