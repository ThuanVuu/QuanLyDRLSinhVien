import { useState } from 'react';
import {
  X,
  Download,
  RefreshCw,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  exportStyledExcel,
  exportCsvFile,
  formatDateTimeVi,
} from '../utils/excelExport.js';

export default function RegistrationsModal({
  modalData,
  loading,
  onClose,
  onRefresh,
}) {
  const { addToast } = useAuth();
  const [regFilter, setRegFilter] = useState('all');
  const [regSearch, setRegSearch] = useState('');

  const handleDownloadExcel = async () => {
    try {
      await exportStyledExcel(modalData.activity, modalData.registrations);
      addToast('Đã tải file Excel (.xlsx) với ô checkbox có thể tick trực tiếp!', 'success');
    } catch {
      addToast('Không thể tạo file Excel. Vui lòng thử lại.', 'error');
    }
  };

  const handleDownloadCsv = () => {
    exportCsvFile(modalData.activity, modalData.registrations);
    addToast('Đã tải file CSV (.csv)!', 'success');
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
            <div className="card-title">Danh sách sinh viên đăng ký sự kiện</div>
            <div className="text-xs text-muted">{modalData.activity.title}</div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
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
                onClick={handleDownloadCsv}
              >
                <Download size={14} /> Tải .CSV
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleDownloadExcel}
              >
                <FileSpreadsheet size={14} /> Tải .XLSX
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
              Chưa có sinh viên nào phù hợp. Bạn vẫn có thể bấm <strong>Tải .XLSX</strong>{' '}
              để lấy mẫu chuẩn 10 cột và chỉnh sửa bằng tay.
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
                        {r.checked_in_at ? formatDateTimeVi(r.checked_in_at) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Đóng
          </button>
          <button className="btn btn-primary" onClick={handleDownloadExcel}>
            <FileSpreadsheet size={15} /> Tải .XLSX
          </button>
        </div>
      </div>
    </div>
  );
}
