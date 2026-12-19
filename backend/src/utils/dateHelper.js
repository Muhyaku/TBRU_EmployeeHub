/**
 * Date and Time utilities for Employee Hub with Asia/Jakarta (WIB) timezone
 */

export function getNowWIB() {
  const now = new Date();
  const options = { timeZone: 'Asia/Jakarta' };

  const formatterDate = new Intl.DateTimeFormat('id-ID', {
    ...options,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  const formatterTime = new Intl.DateTimeFormat('id-ID', {
    ...options,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  // id-ID format is DD/MM/YYYY
  const parts = formatterDate.formatToParts(now);
  const day = parts.find(p => p.type === 'day')?.value.padStart(2, '0');
  const month = parts.find(p => p.type === 'month')?.value.padStart(2, '0');
  const year = parts.find(p => p.type === 'year')?.value;

  const tanggal = `${day}/${month}/${year}`;
  const isoDate = `${year}-${month}-${day}`;
  const waktu = formatterTime.format(now).replace(/\./g, ':'); // Ensure standard colon format

  return { tanggal, isoDate, waktu, timestamp: now.toISOString() };
}

/**
 * Normalizes any date string (DD/MM/YYYY or YYYY-MM-DD) to ISO YYYY-MM-DD and DD/MM/YYYY
 */
export function normalizeDate(input) {
  if (!input) return null;
  // If input contains time portion like "24/11/2026 16:52:44", extract date portion
  const str = input.trim().split(/\s+/)[0];

  // If DD/MM/YYYY
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(str)) {
    const [d, m, y] = str.split('/');
    const dd = d.padStart(2, '0');
    const mm = m.padStart(2, '0');
    return {
      tanggal: `${dd}/${mm}/${y}`,
      isoDate: `${y}-${mm}-${dd}`
    };
  }

  // If YYYY-MM-DD
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(str)) {
    const [y, m, d] = str.split('-');
    const dd = d.padStart(2, '0');
    const mm = m.padStart(2, '0');
    return {
      tanggal: `${dd}/${mm}/${y}`,
      isoDate: `${y}-${mm}-${dd}`
    };
  }

  return null;
}
