import XLSX from 'xlsx-js-style';
import JSZip from 'jszip';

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

function buildRowsArray(registrations, { useBooleanCheckbox = false } = {}) {
  return (registrations || []).map((r, idx) => [
    idx + 1,
    r.student_code || '',
    r.full_name || '',
    r.email || '',
    r.class_name || '',
    r.faculty || '',
    useBooleanCheckbox ? Boolean(r.has_checked_in) : r.has_checked_in ? '☑' : '☐',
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

const FEATURE_PROPERTY_BAG_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<FeaturePropertyBags xmlns="http://schemas.microsoft.com/office/spreadsheetml/2022/featurepropertybag">
  <bag type="Checkbox"/>
  <bag type="XFControls">
    <bagId k="CellControl">0</bagId>
  </bag>
  <bag type="XFComplement">
    <bagId k="XFControls">1</bagId>
  </bag>
  <bag type="XFComplements" extRef="XFComplementsMapperExtRef">
    <a k="MappedFeaturePropertyBags"><bagId>2</bagId></a>
  </bag>
</FeaturePropertyBags>`;

const CHECKBOX_XF_EXT =
  '<extLst><ext uri="{C7286773-470A-42A8-94C5-96B5CB345126}" xmlns:xfpb="http://schemas.microsoft.com/office/spreadsheetml/2022/featurepropertybag"><xfpb:xfComplement i="0"/></ext></extLst>';

/**
 * Bổ sung OpenXML FeaturePropertyBag (chuẩn Microsoft Excel 2022+) vào file .xlsx
 * để các ô Boolean ở cột G (từ dòng 6 trở đi) trở thành Checkbox thật có thể click tick/bỏ tick trực tiếp.
 */
async function injectNativeExcelCheckboxes(xlsxArrayBuffer) {
  const zip = await JSZip.loadAsync(xlsxArrayBuffer);

  const sheetFile = zip.file('xl/worksheets/sheet1.xml');
  const stylesFile = zip.file('xl/styles.xml');
  const contentTypesFile = zip.file('[Content_Types].xml');
  const relsFile = zip.file('xl/_rels/workbook.xml.rels');

  if (!sheetFile || !stylesFile || !contentTypesFile || !relsFile) {
    return new Blob([xlsxArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  }

  // 1. Tìm tất cả chỉ số style (s="...") của các ô cột G từ dòng 6 trở đi có kiểu boolean (t="b")
  const sheetXml = await sheetFile.async('string');
  const checkboxStyleIndices = new Set();
  const cellRegex = /<c\b([^>]*\br="G(\d+)"[^>]*)>/g;
  let match;
  while ((match = cellRegex.exec(sheetXml)) !== null) {
    const attrs = match[1];
    const rowNum = Number(match[2]);
    if (rowNum >= 6 && /\bt="b"/.test(attrs)) {
      const sMatch = attrs.match(/\bs="(\d+)"/);
      if (sMatch) {
        checkboxStyleIndices.add(Number(sMatch[1]));
      }
    }
  }

  if (checkboxStyleIndices.size > 0) {
    // 2. Thêm xl/featurePropertyBag/featurePropertyBag.xml
    zip.file('xl/featurePropertyBag/featurePropertyBag.xml', FEATURE_PROPERTY_BAG_XML);

    // 3. Đăng ký ContentType trong [Content_Types].xml
    let contentTypesXml = await contentTypesFile.async('string');
    if (!contentTypesXml.includes('/xl/featurePropertyBag/featurePropertyBag.xml')) {
      contentTypesXml = contentTypesXml.replace(
        '</Types>',
        '<Override PartName="/xl/featurePropertyBag/featurePropertyBag.xml" ContentType="application/vnd.ms-excel.featurepropertybag+xml"/></Types>'
      );
      zip.file('[Content_Types].xml', contentTypesXml);
    }

    // 4. Đăng ký Relationship trong xl/_rels/workbook.xml.rels
    let relsXml = await relsFile.async('string');
    if (!relsXml.includes('featurePropertyBag/featurePropertyBag.xml')) {
      relsXml = relsXml.replace(
        '</Relationships>',
        '<Relationship Id="rIdFpb1" Type="http://schemas.microsoft.com/office/2022/11/relationships/FeaturePropertyBag" Target="featurePropertyBag/featurePropertyBag.xml"/></Relationships>'
      );
      zip.file('xl/_rels/workbook.xml.rels', relsXml);
    }

    // 5. Gắn <extLst> xfComplement vào đúng các thẻ <xf> trong <cellXfs> của xl/styles.xml
    let stylesXml = await stylesFile.async('string');
    stylesXml = stylesXml.replace(
      /(<cellXfs\b[^>]*>)([\s\S]*?)(<\/cellXfs>)/,
      (_full, openTag, inner, closeTag) => {
        let idx = 0;
        const updatedInner = inner.replace(
          /<xf\b[^>]*\/>|<xf\b[^>]*>[\s\S]*?<\/xf>/g,
          (xfTag) => {
            const currentIdx = idx++;
            if (!checkboxStyleIndices.has(currentIdx)) return xfTag;
            if (xfTag.includes('C7286773-470A-42A8-94C5-96B5CB345126')) return xfTag;

            if (xfTag.endsWith('/>')) {
              return `${xfTag.slice(0, -2)}>${CHECKBOX_XF_EXT}</xf>`;
            }
            return xfTag.replace('</xf>', `${CHECKBOX_XF_EXT}</xf>`);
          }
        );
        return `${openTag}${updatedInner}${closeTag}`;
      }
    );
    zip.file('xl/styles.xml', stylesXml);
  }

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

/**
 * Xuất file Excel (.xlsx) định dạng đẹp mắt có tiêu đề Trường Cao Đẳng Kinh Tế TP.HCM
 * và ô Checkbox thật (có thể click tick/bỏ tick trực tiếp trong Excel 365/2024 & Google Sheets).
 */
export async function exportStyledExcel(activity, registrations) {
  const dataRows = buildRowsArray(registrations, { useBooleanCheckbox: true });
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

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 9 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 9 } },
  ];

  ws['!cols'] = [
    { wch: 7 },  // STT
    { wch: 15 }, // MSSV
    { wch: 26 }, // Họ và tên
    { wch: 30 }, // Email
    { wch: 15 }, // Lớp
    { wch: 24 }, // Khoa
    { wch: 24 }, // Trạng thái điểm danh (Checkbox)
    { wch: 12 }, // Điểm cộng
    { wch: 22 }, // Thời gian đăng ký
    { wch: 22 }, // Thời gian quét QR
  ];

  ws['!rows'] = [
    { hpt: 30 },
    { hpt: 24 },
    { hpt: 22 },
    { hpt: 10 },
    { hpt: 30 },
    ...dataRows.map(() => ({ hpt: 24 })),
  ];

  if (ws.A1) {
    ws.A1.s = {
      font: { name: 'Arial', sz: 14, bold: true, color: { rgb: '991B1B' } },
      fill: { fgColor: { rgb: 'FEF2F2' } },
      alignment: { horizontal: 'center', vertical: 'center' },
    };
  }

  if (ws.A2) {
    ws.A2.s = {
      font: { name: 'Arial', sz: 12, bold: true, color: { rgb: '0F172A' } },
      fill: { fgColor: { rgb: 'F8FAFC' } },
      alignment: { horizontal: 'center', vertical: 'center' },
    };
  }

  if (ws.A3) {
    ws.A3.s = {
      font: { name: 'Arial', sz: 10, italic: true, color: { rgb: '475569' } },
      fill: { fgColor: { rgb: 'F8FAFC' } },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    };
  }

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

  for (let i = 0; i < dataRows.length; i++) {
    const r = 5 + i;
    const isEven = i % 2 === 1;
    const baseFill = isEven ? 'F8FAFC' : 'FFFFFF';
    const isAttended = Boolean(dataRows[i][6]);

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

      // Cột G (c = 6): dùng style riêng biệt cho ô Checkbox (màu xanh khi tick)
      if (c === 6) {
        cellStyle = {
          font: {
            name: 'Arial',
            sz: 11,
            bold: true,
            color: { rgb: isAttended ? '059669' : '64748B' },
          },
          fill: { fgColor: { rgb: isAttended ? 'ECFDF5' : 'FFFFFF' } },
          alignment: { horizontal: 'center', vertical: 'center' },
          border: THIN_BORDER,
        };
      }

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

  const rawBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = await injectNativeExcelCheckboxes(rawBuffer);

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `danh-sach-sv-su-kien-${activity.id}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportCsvFile(activity, registrations) {
  const escapeCsv = (val) => {
    const s = String(val ?? '');
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const dataRows = buildRowsArray(registrations, { useBooleanCheckbox: false });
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
 * Tự động bỏ qua phần tiêu đề trường ở đầu file Excel nếu có,
 * giữ nguyên toàn bộ các cột của dòng tiêu đề bảng để backend kiểm tra chặt cột thiếu/dư.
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

const DRL_EXPORT_COLUMNS = [
  'STT',
  'MSSV',
  'Họ và tên',
  'Email',
  'Lớp',
  'Khoa',
  'Nhóm 1 (Học tập)',
  'Nhóm 2 (Nội quy)',
  'Nhóm 3 (Hoạt động)',
  'Nhóm 4 (Cộng đồng)',
  'Nhóm 5 (Cán bộ)',
  'Điểm tự chấm',
  'Điểm chính thức',
  'Xếp loại',
  'Trạng thái duyệt',
  'Ghi chú quản trị',
];

function getClassificationStyle(classification) {
  switch (classification) {
    case 'Xuất sắc':
      return { bg: 'ECFDF5', fg: '047857' };
    case 'Tốt':
      return { bg: 'EFF6FF', fg: '1D4ED8' };
    case 'Khá':
      return { bg: 'F5F3FF', fg: '6D28D9' };
    case 'Trung bình':
      return { bg: 'FFFBEB', fg: 'B45309' };
    case 'Yếu':
    case 'Kém':
      return { bg: 'FEF2F2', fg: 'B91C1C' };
    default:
      return { bg: 'F1F5F9', fg: '64748B' };
  }
}

function getStatusStyle(status) {
  switch (status) {
    case 'approved':
      return { bg: 'ECFDF5', fg: '047857' };
    case 'submitted':
      return { bg: 'FFFBEB', fg: 'B45309' };
    case 'rejected':
      return { bg: 'FEF2F2', fg: 'B91C1C' };
    default:
      return { bg: 'F8FAFC', fg: '64748B' };
  }
}

function buildDrlRowsArray(rows) {
  return (rows || []).map((r, idx) => [
    r.stt ?? idx + 1,
    r.student_code || '',
    r.full_name || '',
    r.email || '',
    r.class_name || '',
    r.faculty || '',
    r.group1 ?? '—',
    r.group2 ?? '—',
    r.group3 ?? '—',
    r.group4 ?? '—',
    r.group5 ?? '—',
    r.self_total ?? '—',
    r.final_total ?? '—',
    r.classification || 'Chưa xếp loại',
    r.status_label || 'Chưa đánh giá',
    r.admin_note || '',
  ]);
}

/**
 * Xuất bảng tổng hợp Điểm Rèn Luyện toàn bộ sinh viên ra file Excel (.xlsx) định dạng đẹp.
 */
export function exportStudentsDrlExcel(semester, summary, rows) {
  const dataRows = buildDrlRowsArray(rows);
  const nowStr = new Date().toLocaleString('vi-VN');
  const semName = semester?.name || 'Tất cả học kỳ';
  const semCode = (semester?.code || 'all').replace(/[^A-Za-z0-9_-]/g, '-');

  const metaLine = `Học kỳ: ${semName}  |  Tổng SV: ${summary?.totalStudents ?? dataRows.length}  |  Đã duyệt: ${summary?.approved ?? 0}  |  Chờ duyệt: ${summary?.submitted ?? 0}  |  Điểm TB đã duyệt: ${summary?.avgScore ?? 0}  |  Ngày xuất: ${nowStr}`;

  const aoa = [
    ['TRƯỜNG CAO ĐẲNG KINH TẾ TP.HCM (HCE)'],
    ['BẢNG TỔNG HỢP ĐIỂM RÈN LUYỆN TOÀN BỘ SINH VIÊN'],
    [metaLine],
    [],
    DRL_EXPORT_COLUMNS,
    ...dataRows,
  ];

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const lastCol = DRL_EXPORT_COLUMNS.length - 1;

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: lastCol } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: lastCol } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: lastCol } },
  ];

  ws['!cols'] = [
    { wch: 6 },  // STT
    { wch: 14 }, // MSSV
    { wch: 25 }, // Họ và tên
    { wch: 28 }, // Email
    { wch: 14 }, // Lớp
    { wch: 22 }, // Khoa
    { wch: 12 }, // Nhóm 1
    { wch: 12 }, // Nhóm 2
    { wch: 13 }, // Nhóm 3
    { wch: 13 }, // Nhóm 4
    { wch: 12 }, // Nhóm 5
    { wch: 13 }, // Tự chấm
    { wch: 14 }, // Chính thức
    { wch: 15 }, // Xếp loại
    { wch: 18 }, // Trạng thái
    { wch: 28 }, // Ghi chú
  ];

  ws['!rows'] = [
    { hpt: 30 },
    { hpt: 25 },
    { hpt: 22 },
    { hpt: 10 },
    { hpt: 32 },
    ...dataRows.map(() => ({ hpt: 24 })),
  ];

  if (ws.A1) {
    ws.A1.s = {
      font: { name: 'Arial', sz: 14, bold: true, color: { rgb: '991B1B' } },
      fill: { fgColor: { rgb: 'FEF2F2' } },
      alignment: { horizontal: 'center', vertical: 'center' },
    };
  }
  if (ws.A2) {
    ws.A2.s = {
      font: { name: 'Arial', sz: 12, bold: true, color: { rgb: '0F172A' } },
      fill: { fgColor: { rgb: 'F8FAFC' } },
      alignment: { horizontal: 'center', vertical: 'center' },
    };
  }
  if (ws.A3) {
    ws.A3.s = {
      font: { name: 'Arial', sz: 10, italic: true, color: { rgb: '475569' } },
      fill: { fgColor: { rgb: 'F8FAFC' } },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    };
  }

  for (let c = 0; c <= lastCol; c++) {
    const addr = XLSX.utils.encode_cell({ r: 4, c });
    if (ws[addr]) {
      ws[addr].s = {
        font: { name: 'Arial', sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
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

  for (let i = 0; i < dataRows.length; i++) {
    const r = 5 + i;
    const rawItem = rows[i] || {};
    const baseFill = i % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    const clsStyle = getClassificationStyle(rawItem.classification);
    const stStyle = getStatusStyle(rawItem.status);

    for (let c = 0; c <= lastCol; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (!ws[addr]) continue;

      const isCenter = c === 0 || c === 1 || c === 4 || (c >= 6 && c <= 14);
      const isFinalScore = c === 12;
      const isClassification = c === 13;
      const isStatus = c === 14;

      let fillRgb = baseFill;
      let fontColor = '0F172A';
      let bold = false;

      if (isFinalScore && rawItem.final_total !== null && rawItem.final_total !== undefined) {
        fontColor = '047857';
        bold = true;
      } else if (isClassification) {
        fillRgb = clsStyle.bg;
        fontColor = clsStyle.fg;
        bold = true;
      } else if (isStatus) {
        fillRgb = stStyle.bg;
        fontColor = stStyle.fg;
        bold = true;
      }

      ws[addr].s = {
        font: { name: 'Arial', sz: 10, bold, color: { rgb: fontColor } },
        fill: { fgColor: { rgb: fillRgb } },
        alignment: {
          horizontal: isCenter ? 'center' : 'left',
          vertical: 'center',
          wrapText: c === 15,
        },
        border: THIN_BORDER,
      };
    }
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'BangDiemRenLuyen');
  const xlsxBuf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([xlsxBuf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `bang-diem-ren-luyen-${semCode}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Xuất bảng tổng hợp Điểm Rèn Luyện toàn bộ sinh viên ra file CSV (UTF-8 BOM).
 */
export function exportStudentsDrlCsv(semester, rows) {
  const escapeCsv = (val) => {
    const s = String(val ?? '');
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const semCode = (semester?.code || 'all').replace(/[^A-Za-z0-9_-]/g, '-');
  const dataRows = buildDrlRowsArray(rows);
  const lines = [
    DRL_EXPORT_COLUMNS.map(escapeCsv).join(','),
    ...dataRows.map((row) => row.map(escapeCsv).join(',')),
  ];
  const csv = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `bang-diem-ren-luyen-${semCode}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
