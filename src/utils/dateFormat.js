/**
 * Chuyển đổi chuỗi ngày (YYYY-MM-DD hoặc ISO) sang định dạng dd/mm/yy.
 * Ví dụ: "2026-05-05" -> "05/05/26"
 */
export function formatEventDate(value) {
  if (!value) return '—';
  const raw = String(value).trim();

  const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const yy = isoMatch[1].slice(-2);
    const mm = isoMatch[2].padStart(2, '0');
    const dd = isoMatch[3].padStart(2, '0');
    return `${dd}/${mm}/${yy}`;
  }

  const vnMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (vnMatch) {
    const dd = vnMatch[1].padStart(2, '0');
    const mm = vnMatch[2].padStart(2, '0');
    const yy = vnMatch[3].slice(-2);
    return `${dd}/${mm}/${yy}`;
  }

  return raw;
}
