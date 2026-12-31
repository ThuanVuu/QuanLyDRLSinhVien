export function EvaluationStatusBadge({ status }) {
  const map = {
    draft: { label: 'Bản nháp', cls: 'badge-slate' },
    submitted: { label: 'Chờ duyệt', cls: 'badge-amber' },
    approved: { label: 'Đã phê duyệt', cls: 'badge-emerald' },
    rejected: { label: 'Cần chỉnh sửa', cls: 'badge-rose' },
  };
  const info = map[status] || { label: status, cls: 'badge-slate' };
  return <span className={`badge ${info.cls}`}>{info.label}</span>;
}

export function ClassificationBadge({ classification }) {
  if (!classification) return <span className="badge badge-slate">Chưa xếp loại</span>;
  const map = {
    'Xuất sắc': 'badge-emerald',
    'Tốt': 'badge-blue',
    'Khá': 'badge-violet',
    'Trung bình': 'badge-amber',
    'Yếu': 'badge-rose',
    'Kém': 'badge-rose',
  };
  return <span className={`badge ${map[classification] || 'badge-slate'}`}>{classification}</span>;
}

export function RoleBadge({ role }) {
  if (role === 'admin') {
    return <span className="badge badge-violet">Quản trị viên</span>;
  }
  if (role === 'creator') {
    return <span className="badge badge-emerald">Ban tổ chức</span>;
  }
  return <span className="badge badge-blue">Sinh viên</span>;
}
