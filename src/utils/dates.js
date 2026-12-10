export function getTodayKey() {
  return formatDateKey(new Date());
}

export function getYesterdayKey(todayKey = getTodayKey()) {
  const dt = parseDateKey(todayKey);
  dt.setDate(dt.getDate() - 1);
  return formatDateKey(dt);
}

export function getTomorrowKey(todayKey = getTodayKey()) {
  const dt = parseDateKey(todayKey);
  dt.setDate(dt.getDate() + 1);
  return formatDateKey(dt);
}

export function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function getDaysAgoKey(daysAgo) {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return formatDateKey(dt);
}

export function getLast7Days(baseKey = getTodayKey()) {
  const days = [];
  const today = parseDateKey(baseKey);
  const shortNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    days.push({
      key: formatDateKey(dt),
      label: shortNames[dt.getDay()],
      dayNum: dt.getDate(),
      isToday: i === 0,
    });
  }
  return days;
}

// Semana calendario en España: Lunes a Domingo
export function getWeekKeysForDate(dateKey = getTodayKey()) {
  const dt = parseDateKey(dateKey);
  const day = dt.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(dt);
  monday.setDate(dt.getDate() + diffToMonday);

  const keys = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    keys.push(formatDateKey(cur));
  }
  return keys;
}

export function getPreviousWeekKeys(todayKey = getTodayKey()) {
  const dt = parseDateKey(todayKey);
  dt.setDate(dt.getDate() - 7);
  return getWeekKeysForDate(formatDateKey(dt));
}

export function getRemainingWeekDaysIncluding(dateKey = getTodayKey()) {
  const weekKeys = getWeekKeysForDate(dateKey);
  const idx = weekKeys.indexOf(dateKey);
  if (idx === -1) return 1;
  return 7 - idx;
}

export function getMonthlyHeatmapGrid(baseKey = getTodayKey(), weeks = 5) {
  const today = parseDateKey(baseKey);
  const todayStr = formatDateKey(today);
  const day = today.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const currentMonday = new Date(today);
  currentMonday.setDate(today.getDate() + diffToMonday);

  const startMonday = new Date(currentMonday);
  startMonday.setDate(currentMonday.getDate() - (weeks - 1) * 7);

  const cells = [];
  for (let i = 0; i < weeks * 7; i++) {
    const cur = new Date(startMonday);
    cur.setDate(startMonday.getDate() + i);
    const key = formatDateKey(cur);
    cells.push({
      key,
      dayNum: cur.getDate(),
      monthShort: cur.toLocaleDateString('es-ES', { month: 'short' }),
      isFuture: key > todayStr,
      isToday: key === todayStr,
    });
  }
  return cells;
}

export function formatNiceToday() {
  return new Date().toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function formatShortDate(key) {
  const dt = parseDateKey(key);
  return dt.toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatTimeAgo(timestamp) {
  if (!timestamp) return 'ahora';
  const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'ahora';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `hace ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `hace ${diffH} h`;
  const diffD = Math.floor(diffH / 24);
  return `hace ${diffD} d`;
}

export function formatHoursRemaining(expiresAtMs) {
  if (!expiresAtMs) return '';
  const diffMs = Math.max(0, expiresAtMs - Date.now());
  const hrs = Math.ceil(diffMs / (1000 * 60 * 60));
  if (hrs <= 1) return '< 1h';
  return `${hrs}h`;
}

export function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'HD-';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function generateShortcutToken() {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let tok = 'hdt_';
  for (let i = 0; i < 20; i++) {
    tok += chars[Math.floor(Math.random() * chars.length)];
  }
  return tok;
}
