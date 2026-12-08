import {
  getWeekKeysForDate,
  getRemainingWeekDaysIncluding,
  getTodayKey,
  parseDateKey,
  formatDateKey,
} from './dates';

export const DEFAULT_WEEKLY_FREQ = {
  eat: 7,
  sport: 4,
  steps: 7,
  screen: 7,
  sleep: 7,
};

export const DEFAULT_GOALS = {
  stepsGoal: 10000,
  screenLimitHours: 4,
  sleepBedtime: '23:30',
  sleepHoursGoal: 8,
  weeklyFreq: DEFAULT_WEEKLY_FREQ,
};

export const CORE_HABITS = [
  {
    id: 'eat',
    title: 'Comer bien',
    subtitle: 'Sin picoteo ni ultraprocesados',
    bg: '#DCE5D8',
    accent: '#5B7A56',
    ringColor: '#8FB289',
  },
  {
    id: 'sport',
    title: 'Hacer deporte',
    subtitle: 'Cualquier disciplina cuenta',
    bg: '#EFE5D8',
    accent: '#8A6F4E',
    ringColor: '#CFAF86',
  },
  {
    id: 'steps',
    title: '10.000 pasos',
    subtitle: 'Objetivo diario de movimiento',
    bg: '#DCE4EC',
    accent: '#4F6E8E',
    ringColor: '#88A7C7',
  },
  {
    id: 'screen',
    title: 'Límite pantalla',
    subtitle: 'Desconexión consciente',
    bg: '#F2DDD0',
    accent: '#9C6245',
    ringColor: '#DE9D7C',
  },
  {
    id: 'sleep',
    title: 'Horario sueño',
    subtitle: 'Descanso reparador',
    bg: '#EDD5E2',
    accent: '#8C5374',
    ringColor: '#CE92B4',
  },
];

export const CUSTOM_COLORS = [
  { name: 'Mantequilla', bg: '#F6E6A8', accent: '#8E7324' },
  { name: 'Salvia', bg: '#DCE5D8', accent: '#5B7A56' },
  { name: 'Cielo', bg: '#DCE4EC', accent: '#4F6E8E' },
  { name: 'Melocotón', bg: '#F2DDD0', accent: '#9C6245' },
  { name: 'Rosa', bg: '#EDD5E2', accent: '#8C5374' },
  { name: 'Arena', bg: '#EFE5D8', accent: '#8A6F4E' },
];

export const SPORTS_LIST = [
  'Gym',
  'Running',
  'Pilates',
  'Yoga',
  'Pádel',
  'Fútbol',
  'Baloncesto',
  'Natación',
  'Ciclismo',
  'Caminata rápida',
  'Otro',
];

export const SLIP_PRESETS = [
  'Galleta',
  'Picoteo entre horas',
  'Chocolate / dulce',
  'Bollería',
  'Comida rápida',
  'Refresco azucarado',
];

export const DEFAULT_CHEER_MESSAGES = [
  '¡Vamos, a tope hoy! 🔥',
  '¿Ya has hecho deporte hoy? 💪',
  '¡A por esos 10.000 pasos! 👟',
  'Suelta el móvil un rato 👀',
  '¡Qué orgullo de pareja! 💚',
];

export const FEED_REACTIONS = ['👏', '👀', '🚩', '💚'];

export const ENERGY_LEVELS = [
  {
    id: 'low',
    label: 'Baja',
    emoji: '🪫',
    bg: '#F2DDD0',
    text: '#8A4E32',
    partnerHint: 'hoy mejor ánimo suave',
  },
  {
    id: 'normal',
    label: 'Normal',
    emoji: '🔋',
    bg: '#EFE5D8',
    text: '#6F5B3E',
    partnerHint: 'ritmo constante',
  },
  {
    id: 'high',
    label: 'A tope',
    emoji: '⚡',
    bg: '#DCE5D8',
    text: '#3F653A',
    partnerHint: '¡métele caña hoy!',
  },
];

export function getEnergyMeta(id) {
  return ENERGY_LEVELS.find((e) => e.id === id) || null;
}

export function getHabitWeeklyTarget(habit, goals = DEFAULT_GOALS) {
  const id = typeof habit === 'string' ? habit : habit.id;
  const userOverride = goals?.weeklyFreq?.[id];
  if (typeof userOverride === 'number' && userOverride >= 1 && userOverride <= 7) {
    return userOverride;
  }
  if (typeof habit === 'object' && typeof habit.weeklyTarget === 'number') {
    return Math.min(7, Math.max(1, habit.weeklyTarget));
  }
  return DEFAULT_WEEKLY_FREQ[id] || 7;
}

export function getFineStepsForUserOnDate(fines = [], uid, dateKey) {
  if (!uid || !dateKey || !fines?.length) return 0;
  return fines
    .filter((f) => f.targetUid === uid && f.date === dateKey)
    .reduce((acc, f) => acc + (Number(f.steps) || 0), 0);
}

export function isHabitDone(habitId, log, goals = DEFAULT_GOALS, extraStepsFine = 0) {
  if (!log) return false;
  switch (habitId) {
    case 'eat':
      return Boolean(log.eat?.done);
    case 'sport':
      return Boolean(log.sport?.done);
    case 'steps':
      return (log.steps?.count || 0) >= (goals.stepsGoal || 10000) + extraStepsFine;
    case 'screen':
      return Boolean(log.screen?.done);
    case 'sleep':
      return Boolean(log.sleep?.done);
    default:
      return Boolean(log.custom?.[habitId]);
  }
}

export function getHabitWeeklyProgress(
  habit,
  allLogs = {},
  goals = DEFAULT_GOALS,
  dateKey = getTodayKey(),
  fines = [],
  uid = null
) {
  const id = typeof habit === 'string' ? habit : habit.id;
  const target = getHabitWeeklyTarget(habit, goals);
  const weekKeys = getWeekKeysForDate(dateKey);

  let doneCount = 0;
  for (const k of weekKeys) {
    if (k > dateKey) continue; // contar hasta la fecha evaluada
    const fineSteps = getFineStepsForUserOnDate(fines, uid, k);
    if (isHabitDone(id, allLogs[k], goals, fineSteps)) {
      doneCount += 1;
    }
  }

  const fineToday = getFineStepsForUserOnDate(fines, uid, dateKey);
  const doneToday = isHabitDone(id, allLogs[dateKey], goals, fineToday);
  const remainingDaysAfterToday = getRemainingWeekDaysIncluding(dateKey) - 1;
  const needed = Math.max(0, target - doneCount);

  const weeklyGoalMet = doneCount >= target;
  // Si no es diario (target < 7) y aún quedan días suficientes esta semana o ya se cumplió la meta, descansar hoy no hunde la nota
  const isFlexibleRest =
    target < 7 && !doneToday && (weeklyGoalMet || remainingDaysAfterToday >= needed);

  return {
    target,
    doneCount,
    doneToday,
    weeklyGoalMet,
    isFlexibleRest,
  };
}

export function hasUsedRestDayThisWeek(allLogs = {}, todayKey = getTodayKey()) {
  const weekKeys = getWeekKeysForDate(todayKey);
  const usedKey = weekKeys.find((k) => Boolean(allLogs[k]?.restDay));
  return {
    used: Boolean(usedKey),
    usedKey: usedKey || null,
    isToday: usedKey === todayKey,
  };
}

export function calculateDayScore(
  log,
  customHabits = [],
  goals = DEFAULT_GOALS,
  options = {}
) {
  const { allLogs = null, dateKey = null, fines = [], uid = null } = options;
  const allHabits = [...CORE_HABITS, ...customHabits];
  const fineToday = dateKey ? getFineStepsForUserOnDate(fines, uid, dateKey) : 0;

  if (log?.restDay) {
    let completed = 0;
    for (const h of allHabits) {
      if (isHabitDone(h.id, log, goals, fineToday)) completed += 1;
    }
    return {
      score: 10,
      completed,
      total: allHabits.length,
      isRestDay: true,
    };
  }

  if (allHabits.length === 0) {
    return { score: 0, completed: 0, total: 0, isRestDay: false };
  }

  let completed = 0;
  let countableTotal = 0;

  for (const h of allHabits) {
    const done = isHabitDone(h.id, log, goals, fineToday);
    if (done) {
      completed += 1;
      countableTotal += 1;
    } else if (allLogs && dateKey) {
      const prog = getHabitWeeklyProgress(h, allLogs, goals, dateKey, fines, uid);
      if (!prog.isFlexibleRest) {
        countableTotal += 1;
      }
    } else {
      countableTotal += 1;
    }
  }

  const denom = countableTotal > 0 ? countableTotal : allHabits.length;
  const rawScore = (completed / denom) * 10;

  return {
    score: Math.round(rawScore * 10) / 10,
    completed,
    total: allHabits.length,
    countableTotal: denom,
    isRestDay: false,
  };
}

// Racha compartida: días seguidos donde AMBOS superan minScore (o usaron comodín de día libre)
export function calculateSharedStreak({
  myLogs = {},
  partnerLogs = {},
  myCustomHabits = [],
  partnerCustomHabits = [],
  myGoals = DEFAULT_GOALS,
  partnerGoals = DEFAULT_GOALS,
  fines = [],
  myUid = null,
  partnerUid = null,
  todayKey = getTodayKey(),
  minScore = 6,
  maxLookback = 38,
}) {
  if (!partnerUid) {
    return { streak: 0, bothDoneToday: false, myPassToday: false, partnerPassToday: false };
  }

  const checkDay = (key) => {
    const myRes = calculateDayScore(myLogs[key], myCustomHabits, myGoals, {
      allLogs: myLogs,
      dateKey: key,
      fines,
      uid: myUid,
    });
    const partnerRes = calculateDayScore(
      partnerLogs[key],
      partnerCustomHabits,
      partnerGoals,
      {
        allLogs: partnerLogs,
        dateKey: key,
        fines,
        uid: partnerUid,
      }
    );
    const myPass = myRes.isRestDay || myRes.score >= minScore;
    const partnerPass = partnerRes.isRestDay || partnerRes.score >= minScore;
    return { myPass, partnerPass, both: myPass && partnerPass };
  };

  const todayCheck = checkDay(todayKey);
  let streak = todayCheck.both ? 1 : 0;

  // Contar hacia atrás desde ayer para no romper la racha mientras el día de hoy sigue en curso
  const todayDate = parseDateKey(todayKey);
  for (let i = 1; i <= maxLookback; i++) {
    const dt = new Date(todayDate);
    dt.setDate(todayDate.getDate() - i);
    const key = formatDateKey(dt);
    const res = checkDay(key);
    if (res.both) {
      streak += 1;
    } else {
      break;
    }
  }

  return {
    streak,
    bothDoneToday: todayCheck.both,
    myPassToday: todayCheck.myPass,
    partnerPassToday: todayCheck.partnerPass,
  };
}
