export function parseDateKey(dateKey) {
  if (!dateKey || typeof dateKey !== 'string') return new Date();
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatDateKey(date) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayKey() {
  return formatDateKey(new Date());
}

export function getYesterdayKey(dateKey = getTodayKey()) {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() - 1);
  return formatDateKey(d);
}

export function getTomorrowKey(dateKey = getTodayKey()) {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + 1);
  return formatDateKey(d);
}

export function getDaysAgoKey(days, fromKey = getTodayKey()) {
  const d = parseDateKey(fromKey);
  d.setDate(d.getDate() - days);
  return formatDateKey(d);
}

export function getWeekKeysForDate(dateKey = getTodayKey()) {
  const d = parseDateKey(dateKey);
  const dow = d.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);

  const keys = [];
  for (let i = 0; i < 7; i += 1) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    keys.push(formatDateKey(cur));
  }
  return keys;
}

export function getPreviousWeekKeys(dateKey = getTodayKey()) {
  const currentWeek = getWeekKeysForDate(dateKey);
  const prevSunday = getYesterdayKey(currentWeek[0]);
  return getWeekKeysForDate(prevSunday);
}

export function getRemainingWeekDaysIncluding(dateKey = getTodayKey()) {
  const d = parseDateKey(dateKey);
  const dow = d.getDay(); // 0=Sun -> 1 day left; 1=Mon -> 7 days left
  return dow === 0 ? 1 : 8 - dow;
}

export function formatNiceToday() {
  const now = new Date();
  return now.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
}

export function formatShortDate(dateKey) {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatTimeHHMM(input) {
  if (!input) return '';
  const d =
    typeof input === 'number'
      ? new Date(input)
      : input?.toDate
      ? input.toDate()
      : new Date(input);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatTimeAgo(ms) {
  if (!ms) return '';
  const diff = Math.max(0, Date.now() - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Ahora';
  if (mins < 60) return `Hace ${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours}h`;
  return 'Hace 1d';
}

export function formatHoursRemaining(expiresAtMs) {
  if (!expiresAtMs) return '';
  const diff = Math.max(0, expiresAtMs - Date.now());
  const totalMins = Math.ceil(diff / 60000);
  if (totalMins <= 0) return 'Caducado';
  if (totalMins < 60) return `${totalMins}m`;
  const hours = Math.ceil(totalMins / 60);
  return `${hours}h`;
}

export function getMonthCalendarCells(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const startDow = firstDay.getDay(); // 0=Sun..6=Sat
  const leadingEmpty = startDow === 0 ? 6 : startDow - 1; // Monday-first

  const cells = [];
  for (let i = 0; i < leadingEmpty; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const d = new Date(year, monthIndex, day);
    cells.push({
      day,
      dateKey: formatDateKey(d),
    });
  }
  return cells;
}

export function formatMonthTitle(year, monthIndex) {
  const d = new Date(year, monthIndex, 1);
  return d.toLocaleDateString('es-ES', {
    month: 'long',
    year: 'numeric',
  });
}

export function generateShortcutToken() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let out = '';
  const bytes = new Uint8Array(24);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i += 1) {
      out += chars[bytes[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 24; i += 1) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return out;
}
