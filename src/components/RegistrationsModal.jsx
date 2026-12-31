import { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  X,
  Download,
  Upload,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileSpreadsheet,
  Link2,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

const EXPECTED_COLUMNS = [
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

function formatDateTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('vi-VN');
  } catch {
    return String(iso);
  }
}

function buildExportRows(registrations) {
  return (registrations || []).map((r, idx) => ({
    STT: idx + 1,
    MSSV: r.student_code || '',
    'Họ và tên': r.full_name || '',
    Email: r.email || '',
    Lớp: r.class_name || '',
    Khoa: r.faculty || '',
    'Trạng thái điểm danh': r.checkin_status_label || 'Chưa quét mã điểm danh',
    'Điểm cộng': r.points_awarded ?? 0,
    'Thời gian đăng ký': formatDateTime(r.registered_at),
    'Thời gian quét QR': formatDateTime(r.checked_in_at),
  }));
}

export default function RegistrationsModal({
  modalData,
  loading,
  onClose,
  onRefresh,
  onImported,
}) {
  const { addToast } = useAuth();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'import'
  const [regFilter, setRegFilter] = useState('all');
  const [regSearch, setRegSearch] = useState('');

  // State cho đối chiếu tải lên
  const [googleSheetUrl, setGoogleSheetUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [columnError, setColumnError] = useState(null); // { message, missingColumns, extraColumns, duplicateColumns, expectedColumns }
  const [importReport, setImportReport] = useState(null);

  const downloadCsv = () => {
    const escapeCsv = (val) => {
      const s = String(val ?? '');
      return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = buildExportRows(modalData.registrations);
    const lines = [
      EXPECTED_COLUMNS.map(escapeCsv).join(','),
      ...rows.map((r) => EXPECTED_COLUMNS.map((c) => escapeCsv(r[c])).join(',')),
    ];
    const csv = `\uFEFF${lines.join('\r\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `danh-sach-sv-su-kien-${modalData.activity.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast('Đã tải file CSV! Bạn có thể chỉnh sửa và tải lại để đối chiếu.', 'success');
  };

  const downloadExcel = () => {
    const rows = buildExportRows(modalData.registrations);
    // Nếu chưa có sinh viên nào, vẫn xuất sheet có đủ 10 cột chuẩn để người dùng nhập tay
    const ws =
      rows.length > 0
        ? XLSX.utils.json_to_sheet(rows, { header: EXPECTED_COLUMNS })
        : XLSX.utils.aoa_to_sheet([EXPECTED_COLUMNS]);
    ws['!cols'] = [
      { wch: 6 },
      { wch: 14 },
      { wch: 24 },
      { wch: 28 },
      { wch: 14 },
      { wch: 22 },
      { wch: 24 },
      { wch: 12 },
      { wch: 20 },
      { wch: 20 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DiemDanh');
    XLSX.writeFile(wb, `danh-sach-sv-su-kien-${modalData.activity.id}.xlsx`);
    addToast('Đã tải file Excel (.xlsx)! Bạn có thể chỉnh sửa và tải lại để đối chiếu.', 'success');
  };

  const submitImportPayload = async (payload) => {
    setImporting(true);
    setColumnError(null);
    setImportReport(null);
    try {
      const res = await api.post(
        `/activities/${modalData.activity.id}/import-attendance`,
        payload
      );
      setImportReport(res.report);
      addToast(res.message, 'success');
      if (onImported) await onImported();
    } catch (err) {
      const d = err.data || {};
      if (d.missingColumns || d.extraColumns || d.duplicateColumns) {
        setColumnError({
          message: err.message,
          missingColumns: d.missingColumns || [],
          extraColumns: d.extraColumns || [],
          duplicateColumns: d.duplicateColumns || [],
          expectedColumns: d.expectedColumns || EXPECTED_COLUMNS,
        });
      } else {
        setColumnError({
          message: err.message,
          missingColumns: [],
          extraColumns: [],
          duplicateColumns: [],
          expectedColumns: EXPECTED_COLUMNS,
        });
      }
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
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        setColumnError({
          message: 'Tệp Excel/CSV không có trang tính nào.',
          missingColumns: EXPECTED_COLUMNS,
          extraColumns: [],
          duplicateColumns: [],
          expectedColumns: EXPECTED_COLUMNS,
        });
        return;
      }

      const sheet = workbook.Sheets[firstSheetName];
      const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      const nonEmpty = matrix.filter((row) =>
        Array.isArray(row) && row.some((cell) => String(cell ?? '').trim() !== '')
      );

      if (nonEmpty.length === 0) {
        setColumnError({
          message: 'Tệp trống, không tìm thấy dòng tiêu đề cột.',
          missingColumns: EXPECTED_COLUMNS,
          extraColumns: [],
          duplicateColumns: [],
          expectedColumns: EXPECTED_COLUMNS,
        });
        return;
      }

      const headers = nonEmpty[0].map((h) => String(h ?? '').replace(/^\uFEFF/, '').trim());
      const rows = nonEmpty.slice(1).map((cols) => {
        const obj = {};
        headers.forEach((h, idx) => {
          if (h) obj[h] = String(cols[idx] ?? '').trim();
        });
        return obj;
      });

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

  const kw = regSearch.trim().toLowerCase();
  const filteredRegs = (modalData.registrations || []).filter((r) => {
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
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="card-title">Quản lý danh sách & Đối chiếu điểm danh</div>
            <div className="text-xs text-muted">{modalData.activity.title}</div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Tabs chuyển giữa Danh sách & Tải lên đối chiếu */}
          <div className="auth-tabs" style={{ marginBottom: 18 }}>
            <button
              type="button"
              className={`auth-tab ${activeTab === 'list' ? 'active' : ''}`}
              onClick={() => setActiveTab('list')}
            >
              Danh sách SV & Tải về ({modalData.summary?.total || 0})
            </button>
            <button
              type="button"
              className={`auth-tab ${activeTab === 'import' ? 'active' : ''}`}
              onClick={() => setActiveTab('import')}
            >
              Tải lên đối chiếu (CSV / Excel / Google Sheets)
            </button>
          </div>

          {activeTab === 'list' ? (
            <>
              <div className="flex-between mb-3">
                <div className="flex-row">
                  <span className="badge badge-blue">
                    Tổng đăng ký: {modalData.summary?.total || 0}
                  </span>
                  <span className="badge badge-emerald">
                    <CheckCircle2 size={12} /> Đã điểm danh: {modalData.summary?.attended || 0}
                  </span>
                  <span className="badge badge-amber">
                    <Clock size={12} /> Chưa điểm danh: {modalData.summary?.not_attended || 0}
                  </span>
                </div>

                <div className="flex-row">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={loading}
                    onClick={onRefresh}
                  >
                    <RefreshCw size={14} /> Làm mới
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={downloadCsv}
                  >
                    <Download size={14} /> Tải .CSV
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={downloadExcel}
                  >
                    <FileSpreadsheet size={14} /> Tải Excel (.XLSX)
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
                  Chưa có sinh viên nào phù hợp. Bạn có thể bấm <strong>Tải Excel (.XLSX)</strong> để
                  lấy file mẫu chuẩn 10 cột, nhập danh sách và tải lên ở tab{' '}
                  <strong>Tải lên đối chiếu</strong>.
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
                        <th>Thời gian điểm danh</th>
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
                          <td
                            className="fw-700"
                            style={{
                              color: r.has_checked_in ? 'var(--emerald)' : 'var(--text-muted)',
                            }}
                          >
                            {r.has_checked_in ? `+${r.points_awarded}đ` : '0đ'}
                          </td>
                          <td className="text-xs text-muted" style={{ whiteSpace: 'nowrap' }}>
                            {r.checked_in_at ? formatDateTime(r.checked_in_at) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <div>
              {/* Hướng dẫn quy trình tải về sửa tay -> tải lên đối chiếu */}
              <div className="alert alert-info">
                <FileSpreadsheet size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div className="fw-700 mb-1">
                    Quy trình tải danh sách về cập nhật bằng tay & tải lên đối chiếu:
                  </div>
                  <div className="text-xs">
                    1. Tải danh sách hiện tại (<strong>.XLSX</strong> hoặc <strong>.CSV</strong>) →
                    chỉnh cột <strong>Trạng thái điểm danh</strong> thành{' '}
                    <code>Đã điểm danh</code> / <code>Đã tham gia</code> / <code>Có</code> /{' '}
                    <code>X</code> / <code>1</code> (hoặc <code>Chưa điểm danh</code> /{' '}
                    <code>0</code>).
                    <br />
                    2. Giữ đúng <strong>10 cột chuẩn</strong> (không thêm cột dư, không xóa cột), sau
                    đó tải tệp lên hoặc dán link Google Sheets bên dưới.
                  </div>
                  <div className="flex-row mt-2">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={downloadExcel}
                    >
                      <Download size={13} /> Tải danh sách chuẩn (.XLSX)
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={downloadCsv}
                    >
                      <Download size={13} /> Tải danh sách chuẩn (.CSV)
                    </button>
                  </div>
                </div>
              </div>

              {/* Khu vực Upload file CSV / Excel */}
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
                <div className="fw-700 text-sm mb-1">Cách 1: Tải lên tệp Excel (.xlsx, .xls) hoặc CSV (.csv)</div>
                <p className="text-xs text-muted mb-3">
                  Hệ thống tự kiểm tra chính xác tên 10 cột chuẩn và đối chiếu theo MSSV / Email.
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

              {/* Khu vực dán link Google Sheets */}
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
                  Bật quyền chia sẻ <strong>&ldquo;Bất kỳ ai có đường liên kết đều có thể xem&rdquo;</strong>{' '}
                  trên Google Sheets rồi dán link vào đây.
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

              {/* Báo lỗi chi tiết cột thiếu / cột dư */}
              {columnError && (
                <div
                  className="alert alert-error"
                  style={{ flexDirection: 'column', gap: 10 }}
                >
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

              {/* Báo cáo kết quả đối chiếu thành công */}
              {importReport && (
                <div
                  className="alert alert-success"
                  style={{ flexDirection: 'column', gap: 10 }}
                >
                  <div className="flex-row">
                    <CheckCircle2 size={18} />
                    <strong>Kết quả đối chiếu từ {importReport.source}</strong>
                  </div>
                  <div className="flex-row">
                    <span className="badge badge-blue">
                      Tổng dòng: {importReport.totalRows}
                    </span>
                    <span className="badge badge-emerald">
                      Mới cập nhật đã điểm danh: +{importReport.markedAttended}
                    </span>
                    <span className="badge badge-amber">
                      Chuyển chưa điểm danh: {importReport.markedNotAttended}
                    </span>
                    <span className="badge badge-slate">
                      Giữ nguyên: {importReport.unchanged}
                    </span>
                  </div>

                  {importReport.notFoundRows?.length > 0 && (
                    <div style={{ width: '100%', marginTop: 6 }}>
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
                    <div style={{ width: '100%', marginTop: 6 }}>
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
