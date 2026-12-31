import XLSX from 'xlsx-js-style';

export const EXPECTED_COLUMNS = [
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

export function formatDateTimeVi(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('vi-VN');
  } catch {
    return String(iso);
  }
}

function buildRowsArray(registrations) {
  return (registrations || []).map((r, idx) => [
    idx + 1,
    r.student_code || '',
    r.full_name || '',
    r.email || '',
    r.class_name || '',
    r.faculty || '',
    r.checkin_status_label || 'Chưa quét mã điểm danh',
    r.points_awarded ?? 0,
    formatDateTimeVi(r.registered_at),
    formatDateTimeVi(r.checked_in_at),
  ]);
}

const THIN_BORDER = {
  top: { style: 'thin', color: { rgb: 'CBD5E1' } },
  bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
  left: { style: 'thin', color: { rgb: 'CBD5E1' } },
  right: { style: 'thin', color: { rgb: 'CBD5E1' } },
};

/**
 * Xuất file Excel (.xlsx) định dạng đẹp mắt có tiêu đề Trường Cao Đẳng Kinh Tế TP.HCM,
 * màu header xanh dương hiện đại, viền rõ nét, zebra-striping và màu trạng thái điểm danh.
 */
export function exportStyledExcel(activity, registrations) {
  const dataRows = buildRowsArray(registrations);
  const attendedCount = (registrations || []).filter((r) => r.has_checked_in).length;
  const totalCount = (registrations || []).length;

  const metaLine = `Sự kiện: ${activity.title}  |  Ngày: ${activity.event_date || '—'}  |  Địa điểm: ${activity.location || '—'}  |  Điểm: +${activity.points}đ (Nhóm ${activity.criterion_group})  |  Đã điểm danh: ${attendedCount}/${totalCount}`;

  const aoa = [
    ['TRƯỜNG CAO ĐẲNG KINH TẾ TP.HCM (HCE)'],
    ['DANH SÁCH SINH VIÊN ĐĂNG KÝ & ĐIỂM DANH SỰ KIỆN'],
    [metaLine],
    [],
    EXPECTED_COLUMNS,
    ...dataRows,
  ];

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Gộp ô cho 3 dòng tiêu đề trên cùng (A1:J1, A2:J2, A3:J3)
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 9 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 9 } },
  ];

  // Độ rộng cột thoáng, dễ đọc khi in hoặc chỉnh tay
  ws['!cols'] = [
    { wch: 7 },  // STT
    { wch: 15 }, // MSSV
    { wch: 26 }, // Họ và tên
    { wch: 30 }, // Email
    { wch: 15 }, // Lớp
    { wch: 24 }, // Khoa
    { wch: 25 }, // Trạng thái điểm danh
    { wch: 12 }, // Điểm cộng
    { wch: 22 }, // Thời gian đăng ký
    { wch: 22 }, // Thời gian quét QR
  ];

  // Chiều cao các dòng
  ws['!rows'] = [
    { hpt: 30 }, // Row 1: Tên trường
    { hpt: 24 }, // Row 2: Tiêu đề bảng
    { hpt: 22 }, // Row 3: Thông tin sự kiện
    { hpt: 10 }, // Row 4: Khoảng trống
    { hpt: 30 }, // Row 5: Header 10 cột
    ...dataRows.map(() => ({ hpt: 23 })),
  ];

  // Style dòng 1: Tên trường (đỏ đô HCE trên nền hồng nhạt tinh tế)
  if (ws.A1) {
    ws.A1.s = {
      font: { name: 'Arial', sz: 14, bold: true, color: { rgb: '991B1B' } },
      fill: { fgColor: { rgb: 'FEF2F2' } },
      alignment: { horizontal: 'center', vertical: 'center' },
    };
  }

  // Style dòng 2: Tiêu đề chính
  if (ws.A2) {
    ws.A2.s = {
      font: { name: 'Arial', sz: 12, bold: true, color: { rgb: '0F172A' } },
      fill: { fgColor: { rgb: 'F8FAFC' } },
      alignment: { horizontal: 'center', vertical: 'center' },
    };
  }

  // Style dòng 3: Thông tin sự kiện
  if (ws.A3) {
    ws.A3.s = {
      font: { name: 'Arial', sz: 10, italic: true, color: { rgb: '475569' } },
      fill: { fgColor: { rgb: 'F8FAFC' } },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    };
  }

  // Style dòng 5 (index 4): Header 10 cột chuẩn
  for (let c = 0; c < EXPECTED_COLUMNS.length; c++) {
    const addr = XLSX.utils.encode_cell({ r: 4, c });
    if (ws[addr]) {
      ws[addr].s = {
        font: { name: 'Arial', sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } },
        fill: { fgColor: { rgb: '1D4ED8' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: {
          top: { style: 'thin', color: { rgb: '1E40AF' } },
          bottom: { style: 'medium', color: { rgb: '1E3A8A' } },
          left: { style: 'thin', color: { rgb: '3B82F6' } },
          right: { style: 'thin', color: { rgb: '3B82F6' } },
        },
      };
    }
  }

  // Style các dòng dữ liệu (bắt đầu từ index 5)
  for (let i = 0; i < dataRows.length; i++) {
    const r = 5 + i;
    const isEven = i % 2 === 1;
    const baseFill = isEven ? 'F8FAFC' : 'FFFFFF';
    const statusText = String(dataRows[i][6] || '').toLowerCase();
    const isAttended = statusText.includes('đã');

    for (let c = 0; c < EXPECTED_COLUMNS.length; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (!ws[addr]) continue;

      const isCentered = c === 0 || c === 1 || c === 6 || c === 7 || c === 8 || c === 9;
      let cellStyle = {
        font: { name: 'Arial', sz: 10, color: { rgb: '0F172A' }, bold: c === 1 },
        fill: { fgColor: { rgb: baseFill } },
        alignment: {
          horizontal: isCentered ? 'center' : 'left',
          vertical: 'center',
        },
        border: THIN_BORDER,
      };

      // Cột Trạng thái điểm danh (c = 6) tô màu xanh lá / vàng nổi bật
      if (c === 6) {
        cellStyle = {
          ...cellStyle,
          font: {
            name: 'Arial',
            sz: 10,
            bold: true,
            color: { rgb: isAttended ? '047857' : 'B45309' },
          },
          fill: { fgColor: { rgb: isAttended ? 'ECFDF5' : 'FFFBEB' } },
        };
      }

      // Cột Điểm cộng (c = 7)
      if (c === 7) {
        cellStyle = {
          ...cellStyle,
          font: {
            name: 'Arial',
            sz: 10,
            bold: true,
            color: { rgb: isAttended ? '059669' : '64748B' },
          },
        };
      }

      ws[addr].s = cellStyle;
    }
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'DiemDanh');
  XLSX.writeFile(wb, `danh-sach-sv-su-kien-${activity.id}.xlsx`);
}

export function exportCsvFile(activity, registrations) {
  const escapeCsv = (val) => {
    const s = String(val ?? '');
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const dataRows = buildRowsArray(registrations);
  const lines = [
    EXPECTED_COLUMNS.map(escapeCsv).join(','),
    ...dataRows.map((row) => row.map(escapeCsv).join(',')),
  ];
  const csv = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `danh-sach-sv-su-kien-${activity.id}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Đọc tệp .xlsx / .xls / .csv.
 * Tự động bỏ qua phần tiêu đề trường ở đầu file Excel đẹp nếu có,
 * sau đó giữ nguyên toàn bộ các cột của dòng tiêu đề bảng để backend kiểm tra chặt cột thiếu/dư.
 */
export async function parseSpreadsheetFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return { headers: [], rows: [] };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  const nonEmpty = matrix.filter(
    (row) => Array.isArray(row) && row.some((cell) => String(cell ?? '').trim() !== '')
  );

  if (nonEmpty.length === 0) {
    return { headers: [], rows: [] };
  }

  // Nếu dòng 1 là banner tiêu đề trường (chỉ có 1 ô có chữ), tự động tìm dòng header bảng ngay dưới
  let headerRowIdx = 0;
  const firstRowNonEmptyCells = nonEmpty[0].filter((c) => String(c ?? '').trim() !== '');
  if (firstRowNonEmptyCells.length <= 1 && nonEmpty.length > 1) {
    const foundIdx = nonEmpty.findIndex((row) => {
      const cells = row.map((c) => String(c ?? '').trim().toLowerCase());
      return cells.includes('mssv') || (cells.includes('stt') && cells.includes('họ và tên'));
    });
    if (foundIdx !== -1) {
      headerRowIdx = foundIdx;
    }
  }

  const headers = nonEmpty[headerRowIdx].map((h) =>
    String(h ?? '')
      .replace(/^\uFEFF/, '')
      .trim()
  );
  const rows = nonEmpty.slice(headerRowIdx + 1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = String(cols[idx] ?? '').trim();
    });
    return obj;
  });

  return { headers, rows };
}
