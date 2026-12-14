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
  showPeriodTracker: true,
  softReminder2130: true,
  weeklyFreq: DEFAULT_WEEKLY_FREQ,
};

export const PLAYER_COLORS = [
  {
    id: 'sage',
    name: 'Salvia',
    bar: '#8FB289',
    heatmap: ['#E6EFE4', '#BED4BA', '#8FB289', '#5B7A56'],
  },
  {
    id: 'rose',
    name: 'Rosa',
    bar: '#CE92B4',
    heatmap: ['#F3E2EC', '#E2B8D0', '#CE92B4', '#9E5B82'],
  },
  {
    id: 'sky',
    name: 'Cielo',
    bar: '#88A7C7',
    heatmap: ['#E3ECF5', '#B7CEE4', '#88A7C7', '#4F6E8E'],
  },
  {
    id: 'peach',
    name: 'Melocotón',
    bar: '#DE9D7C',
    heatmap: ['#F7E6DD', '#EBC1AC', '#DE9D7C', '#A66343'],
  },
  {
    id: 'lavender',
    name: 'Lavanda',
    bar: '#A896D4',
    heatmap: ['#ECE7F8', '#CFC3EB', '#A896D4', '#6B589C'],
  },
  {
    id: 'mint',
    name: 'Menta',
    bar: '#78B8B0',
    heatmap: ['#E0F2F0', '#B0DCD6', '#78B8B0', '#417F77'],
  },
];

export function getPlayerColor(id) {
  return PLAYER_COLORS.find((c) => c.id === id) || null;
}

export function resolveCoupleChartColors(
  myColorId,
  partnerColorId,
  myUid = '',
  partnerUid = ''
) {
  const defaultFirst = PLAYER_COLORS[0];
  const defaultSecond = PLAYER_COLORS[1];

  let me = getPlayerColor(myColorId);
  let partner = getPlayerColor(partnerColorId);

  if (!me && !partner) {
    if (myUid && partnerUid && myUid > partnerUid) {
      return { myChartColor: defaultSecond, partnerChartColor: defaultFirst };
    }
    return { myChartColor: defaultFirst, partnerChartColor: defaultSecond };
  }
  if (me && !partner) {
    partner = me.id === defaultFirst.id ? defaultSecond : defaultFirst;
    return { myChartColor: me, partnerChartColor: partner };
  }
  if (!me && partner) {
    me = partner.id === defaultFirst.id ? defaultSecond : defaultFirst;
    return { myChartColor: me, partnerChartColor: partner };
  }
  if (me.id === partner.id) {
    partner =
      PLAYER_COLORS.find((c) => c.id !== me.id) ||
      (me.id === defaultFirst.id ? defaultSecond : defaultFirst);
  }
  return { myChartColor: me, partnerChartColor: partner };
}

export const AVATAR_PRESETS = [
  { id: 'bear', emoji: '🐻', bg: '#EFE5D8', label: 'Osito' },
  { id: 'bunny', emoji: '🐰', bg: '#EDD5E2', label: 'Conejito' },
  { id: 'frog', emoji: '🐸', bg: '#DCE5D8', label: 'Ranita' },
  { id: 'fox', emoji: '🦊', bg: '#F2DDD0', label: 'Zorrito' },
  { id: 'koala', emoji: '🐨', bg: '#DCE4EC', label: 'Koala' },
  { id: 'cat', emoji: '🐱', bg: '#F6E6A8', label: 'Gatito' },
  { id: 'panda', emoji: '🐼', bg: '#E8ECEF', label: 'Panda' },
  { id: 'butterfly', emoji: '🦋', bg: '#E3DCF2', label: 'Mariposa' },
  { id: 'sunflower', emoji: '🌻', bg: '#FAF0C8', label: 'Girasol' },
  { id: 'strawberry', emoji: '🍓', bg: '#FADCE2', label: 'Fresa' },
];

export const MEAL_SLOTS = [
  { id: 'desayuno', label: 'Desayuno', short: 'D', emoji: '🥐', optional: false },
  { id: 'comida', label: 'Comida', short: 'C', emoji: '🥗', optional: false },
  { id: 'merienda', label: 'Merienda', short: 'M', emoji: '🍎', optional: true },
  { id: 'cena', label: 'Cena', short: 'C', emoji: '🍽️', optional: false },
];

export const CORE_HABITS = [
  {
    id: 'eat',
    title: 'Comer bien',
    subtitle: '3 comidas + merienda opcional',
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
  'Paseo suave',
  'Estiramientos',
  'Otro',
];

export const RECOVERY_SPORTS_LIST = [
  'Paseo suave',
  'Estiramientos',
  'Yoga',
  'Caminata rápida',
];

export const SLIP_PRESETS = [
  'Galleta',
  'Picoteo entre horas',
  'Chocolate / dulce',
  'Bollería',
  'Comida rápida',
  'Refresco azucarado',
];

export const QUICK_REPAIR_PRESETS = [
  'Caminar 20 min juntos 🚶',
  'Preparar desayuno o infusión ☕',
  '15 min de estiramientos 🧘',
];

export const REPAIR_HABIT_PRESETS = [
  'Caminar 20 min juntos 🚶',
  'Preparar desayuno o infusión ☕',
  '15 min de estiramientos 🧘',
  'Beber 2L de agua 💧',
  'Cenar sin pantallas 📵',
];

export const REWARD_VOUCHER_PRESETS = [
  'Desayuno en la cama 🥐',
  'Elegir película sin veto 🎬',
  'Masaje de 15 min 💆',
  'Plan sorpresa de domingo ✨',
];

export const REST_DAY_STAMPS = [
  { id: 'dinner', label: 'Cena fuera', emoji: '🍽️' },
  { id: 'travel', label: 'Viaje', emoji: '✈️' },
  { id: 'disconnect', label: 'Desconexión', emoji: '📵' },
];

export const CARE_GESTURES = [
  {
    id: 'tea',
    label: 'Taza caliente',
    emoji: '☕',
    message: 'te ha enviado una taza caliente para cuidarte ☕🤍',
  },
  {
    id: 'hug',
    label: 'Abrazo',
    emoji: '🫂',
    message: 'te ha enviado un abrazo reconfortante 🫂🤍',
  },
];

export const PAUSE_REASONS = [
  { id: 'illness', label: 'Enfermedad', emoji: '🤒' },
  { id: 'travel', label: 'Viaje', emoji: '✈️' },
  { id: 'exams', label: 'Exámenes / trabajo', emoji: '📚' },
  { id: 'personal', label: 'Descanso personal', emoji: '🌿' },
];

export const FLASH_CHALLENGE_PRESETS = [
  'Hoy 2L de agua 💧',
  'Estirar 10 minutos 🧘',
  'Cero café después de las 16h ☕',
  '15 min de lectura sin móvil 📖',
  'Cenar sin pantallas 🍽️',
];

export const DEFAULT_CHEER_MESSAGES = [
  '¡Vamos, a tope hoy! 🔥',
  '¿Ya has hecho deporte hoy? 💪',
  '¡A por esos 10.000 pasos! 👟',
  'Suelta el móvil un rato 👀',
  '¡Qué orgullo de pareja! 💚',
];

export const FEED_REACTIONS = ['👏', '👀', '🚩', '💚'];

export const MOOD_LEVELS = [
  {
    id: 'awful',
    score: 1,
    label: 'Fatal',
    color: '#9BB5E8',
    bg: '#E8EFFC',
    text: '#39558A',
  },
  {
    id: 'bad',
    score: 2,
    label: 'Mal',
    color: '#9BD0D9',
    bg: '#E4F4F7',
    text: '#356871',
  },
  {
    id: 'okay',
    score: 3,
    label: 'Regular',
    color: '#F3D37A',
    bg: '#FCF4DC',
    text: '#7D6319',
  },
  {
    id: 'good',
    score: 4,
    label: 'Bien',
    color: '#B8DC8A',
    bg: '#EEF7E2',
    text: '#4A6E22',
  },
  {
    id: 'great',
    score: 5,
    label: 'Genial',
    color: '#72C88B',
    bg: '#E2F5E8',
    text: '#296E3D',
  },
];

export function getMoodMeta(id) {
  return MOOD_LEVELS.find((m) => m.id === id) || null;
}

export function getPauseForDate(pausePeriods = [], dateKey) {
  if (!dateKey || !Array.isArray(pausePeriods) || pausePeriods.length === 0) {
    return null;
  }
  return (
    pausePeriods.find(
      (p) =>
        p &&
        p.startDate &&
        p.endDate &&
        dateKey >= p.startDate &&
        dateKey <= p.endDate
    ) || null
  );
}

export function getEffectiveStepsGoal(
  goals = DEFAULT_GOALS,
  log = null,
  extraStepsFine = 0
) {
  const base = goals?.stepsGoal || 10000;
  const adjustedBase = log?.recoveryMode ? Math.round(base * 0.75) : base;
  return adjustedBase + extraStepsFine;
}

export function getStepsProgress(
  log,
  goals = DEFAULT_GOALS,
  extraStepsFine = 0
) {
  const baseGoal = Math.max(1, getEffectiveStepsGoal(goals, log, 0));
  const goal = Math.max(1, getEffectiveStepsGoal(goals, log, extraStepsFine));
  const count = Math.max(0, Number(log?.steps?.count) || 0);
  const ratio = Math.min(1, Math.max(0, count / goal));
  const baseRatio = Math.min(1, Math.max(0, count / baseGoal));
  const percent = Math.round(ratio * 100);
  const isComplete = count >= goal;
  const baseCleared = count >= baseGoal;
  return {
    count,
    baseGoal,
    goal,
    extraStepsFine,
    ratio,
    baseRatio,
    percent,
    isComplete,
    baseCleared,
  };
}

export function hoursToHoursMinutes(decimalHours) {
  if (
    decimalHours === null ||
    decimalHours === undefined ||
    decimalHours === '' ||
    Number.isNaN(Number(decimalHours))
  ) {
    return { hours: 0, minutes: 0, totalMinutes: 0 };
  }
  const totalMinutes = Math.max(0, Math.round(Number(decimalHours) * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return { hours, minutes, totalMinutes };
}

export function formatSleepDuration(decimalHours) {
  const { hours, minutes } = hoursToHoursMinutes(decimalHours);
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

export function getSleepProgress(log, goals = DEFAULT_GOALS) {
  const goalHours = Math.max(1, Number(goals?.sleepHoursGoal) || 8);
  const sleep = log?.sleep;
  if (!sleep) {
    return {
      hours: 0,
      goalHours,
      ratio: 0,
      percent: 0,
      isComplete: false,
    };
  }
  const rawHours =
    sleep.hours !== undefined && sleep.hours !== '' && sleep.hours !== null
      ? Math.max(0, Number(sleep.hours) || 0)
      : 0;

  if (sleep.done) {
    return {
      hours: rawHours,
      goalHours,
      ratio: 1,
      percent: 100,
      isComplete: true,
    };
  }

  if (rawHours > 0) {
    const ratio = Math.min(1, Math.max(0, rawHours / goalHours));
    const percent = Math.round(ratio * 100);
    const isComplete = rawHours >= goalHours;
    return {
      hours: rawHours,
      goalHours,
      ratio,
      percent,
      isComplete,
    };
  }

  return {
    hours: 0,
    goalHours,
    ratio: 0,
    percent: 0,
    isComplete: false,
  };
}

export function computeEatProgressFromMeals(rawMeals = {}) {
  const meals = {
    desayuno: Boolean(rawMeals.desayuno),
    comida: Boolean(rawMeals.comida),
    merienda: Boolean(rawMeals.merienda),
    cena: Boolean(rawMeals.cena),
  };
  const coreCount =
    (meals.desayuno ? 1 : 0) +
    (meals.comida ? 1 : 0) +
    (meals.cena ? 1 : 0);
  const meriendaDone = meals.merienda;

  const total = meriendaDone ? 4 : 3;
  const count = meriendaDone ? coreCount + 1 : coreCount;
  const ratio = count / total;
  const isComplete = coreCount === 3;

  return {
    meals,
    count,
    total,
    coreCount,
    meriendaDone,
    ratio,
    isComplete,
  };
}

export function getEatProgress(log) {
  const eat = log?.eat;
  if (!eat) {
    return computeEatProgressFromMeals({});
  }
  if (eat.meals && typeof eat.meals === 'object') {
    return computeEatProgressFromMeals(eat.meals);
  }
  if (eat.done) {
    return computeEatProgressFromMeals({
      desayuno: true,
      comida: true,
      merienda: false,
      cena: true,
    });
  }
  return computeEatProgressFromMeals({});
}

export function timeStringToMinutes(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  const adjustedH = h < 6 ? h + 24 : h;
  return adjustedH * 60 + m;
}

export function isTimeBeforeOrEqualTarget(actualHHMM, targetHHMM) {
  const a = timeStringToMinutes(actualHHMM);
  const t = timeStringToMinutes(targetHHMM);
  if (a === null || t === null) return false;
  return a <= t;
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

export function getFineStepsForUserOnDate(
  fines = [],
  uid,
  dateKey,
  currentTodayKey = getTodayKey()
) {
  if (!uid || !dateKey || !fines?.length) return 0;
  return fines
    .filter((f) => {
      if (f.targetUid !== uid || !f.date) return false;
      if (dateKey === currentTodayKey) {
        return f.date === dateKey || f.date > currentTodayKey;
      }
      if (dateKey > currentTodayKey) {
        return false;
      }
      return f.date === dateKey;
    })
    .reduce((acc, f) => acc + (Number(f.steps) || 0), 0);
}

export function getHabitCompletionRatio(
  habitId,
  log,
  goals = DEFAULT_GOALS,
  extraStepsFine = 0
) {
  if (!log) return 0;
  if (habitId === 'eat') {
    return getEatProgress(log).ratio;
  }
  if (habitId === 'steps') {
    return getStepsProgress(log, goals, extraStepsFine).ratio;
  }
  if (habitId === 'sleep') {
    return getSleepProgress(log, goals).ratio;
  }
  return isHabitDone(habitId, log, goals, extraStepsFine) ? 1 : 0;
}

export function isHabitDone(habitId, log, goals = DEFAULT_GOALS, extraStepsFine = 0) {
  if (!log) return false;
  switch (habitId) {
    case 'eat':
      return getEatProgress(log).isComplete;
    case 'sport':
      return Boolean(log.sport?.done);
    case 'steps':
      return getStepsProgress(log, goals, extraStepsFine).isComplete;
    case 'screen':
      return Boolean(log.screen?.done);
    case 'sleep':
      return getSleepProgress(log, goals).isComplete;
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
    if (k > dateKey) continue;
    const fineSteps = getFineStepsForUserOnDate(fines, uid, k);
    if (id === 'eat') {
      doneCount += getEatProgress(allLogs[k]).ratio;
    } else if (isHabitDone(id, allLogs[k], goals, fineSteps)) {
      doneCount += 1;
    }
  }

  const fineToday = getFineStepsForUserOnDate(fines, uid, dateKey);
  const doneToday = isHabitDone(id, allLogs[dateKey], goals, fineToday);
  const remainingDaysAfterToday = getRemainingWeekDaysIncluding(dateKey) - 1;
  const needed = Math.max(0, target - doneCount);

  const weeklyGoalMet = doneCount >= target;
  const isFlexibleRest =
    target < 7 && !doneToday && (weeklyGoalMet || remainingDaysAfterToday >= needed);

  return {
    target,
    doneCount: Math.round(doneCount * 10) / 10,
    doneToday,
    weeklyGoalMet,
    isFlexibleRest,
  };
}

export function getPendingHabitsForDay(
  log = {},
  allLogs = {},
  customHabits = [],
  goals = DEFAULT_GOALS,
  dateKey = getTodayKey(),
  fines = [],
  uid = null
) {
  if (log?.restDay) return [];
  const allHabits = [...CORE_HABITS, ...customHabits];
  const pending = [];

  for (const h of allHabits) {
    const fineSteps =
      h.id === 'steps' ? getFineStepsForUserOnDate(fines, uid, dateKey) : 0;
    const done = isHabitDone(h.id, log, goals, fineSteps);
    if (done) continue;

    if (
      h.id === 'sleep' &&
      (log?.sleep?.checkedInAt || (Number(log?.sleep?.hours) || 0) > 0)
    ) {
      continue;
    }

    const prog = getHabitWeeklyProgress(h, allLogs, goals, dateKey, fines, uid);
    if (prog.isFlexibleRest) continue;

    pending.push(h);
  }

  return pending;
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
  const {
    allLogs = null,
    dateKey = null,
    fines = [],
    uid = null,
    partnerLog = null,
    partnerGoals = DEFAULT_GOALS,
    flashChallenges = [],
    repairs = [],
    pauseInfo = null,
  } = options;

  const allHabits = [...CORE_HABITS, ...customHabits];
  const fineToday = dateKey ? getFineStepsForUserOnDate(fines, uid, dateKey) : 0;

  if (pauseInfo) {
    let completed = 0;
    for (const h of allHabits) {
      if (isHabitDone(h.id, log, goals, h.id === 'steps' ? fineToday : 0)) {
        completed += 1;
      }
    }
    return {
      score: 10,
      completed,
      total: allHabits.length,
      countableTotal: allHabits.length,
      unitWeight: allHabits.length > 0 ? 10 / allHabits.length : 0,
      habitContributions: [],
      isRestDay: false,
      isPausedDay: true,
      pauseReason: pauseInfo.reason || 'Pausa',
      bonusPoints: 0,
      sleepPairBonus: false,
      flashBonus: 0,
      repairBonus: 0,
    };
  }

  if (log?.restDay) {
    let completed = 0;
    for (const h of allHabits) {
      if (isHabitDone(h.id, log, goals, h.id === 'steps' ? fineToday : 0)) {
        completed += 1;
      }
    }
    return {
      score: 10,
      completed,
      total: allHabits.length,
      countableTotal: allHabits.length,
      unitWeight: allHabits.length > 0 ? 10 / allHabits.length : 0,
      habitContributions: [],
      isRestDay: true,
      isPausedDay: false,
      bonusPoints: 0,
      sleepPairBonus: false,
      flashBonus: 0,
      repairBonus: 0,
    };
  }

  if (allHabits.length === 0) {
    return {
      score: 0,
      completed: 0,
      total: 0,
      countableTotal: 0,
      unitWeight: 0,
      habitContributions: [],
      isRestDay: false,
      isPausedDay: false,
      bonusPoints: 0,
      sleepPairBonus: false,
      flashBonus: 0,
      repairBonus: 0,
    };
  }

  let completedFull = 0;
  let completedPoints = 0;
  let countableTotal = 0;
  const rawItems = [];

  for (const h of allHabits) {
    const extraFine = h.id === 'steps' ? fineToday : 0;
    const ratio = getHabitCompletionRatio(h.id, log, goals, extraFine);
    let isFlexibleRest = false;
    if (ratio >= 1) {
      completedFull += 1;
      completedPoints += 1;
      countableTotal += 1;
    } else if (ratio > 0) {
      completedPoints += ratio;
      countableTotal += 1;
    } else if (allLogs && dateKey) {
      const prog = getHabitWeeklyProgress(h, allLogs, goals, dateKey, fines, uid);
      if (!prog.isFlexibleRest) {
        countableTotal += 1;
      } else {
        isFlexibleRest = true;
      }
    } else {
      countableTotal += 1;
    }
    rawItems.push({ habit: h, ratio, isFlexibleRest });
  }

  const denom = countableTotal > 0 ? countableTotal : allHabits.length;
  const unitWeight = 10 / denom;
  let rawScore = (completedPoints / denom) * 10;

  const habitContributions = rawItems.map(({ habit, ratio, isFlexibleRest }) => ({
    id: habit.id,
    title: habit.title,
    bg: habit.bg || '#F6E6A8',
    accent: habit.accent || '#8E7324',
    ratio,
    isFlexibleRest,
    maxPoints: isFlexibleRest ? 0 : Math.round(unitWeight * 100) / 100,
    earnedPoints: isFlexibleRest ? 0 : Math.round(ratio * unitWeight * 100) / 100,
  }));

  let sleepPairBonus = false;
  if (log?.sleep?.checkedInAt && partnerLog?.sleep?.checkedInAt) {
    const myOk = isTimeBeforeOrEqualTarget(
      log.sleep.checkedInAt,
      goals.sleepBedtime || '23:30'
    );
    const partnerOk = isTimeBeforeOrEqualTarget(
      partnerLog.sleep.checkedInAt,
      partnerGoals.sleepBedtime || '23:30'
    );
    if (myOk && partnerOk) {
      sleepPairBonus = true;
      rawScore += 0.5;
    }
  }

  let flashBonus = 0;
  if (uid && dateKey && flashChallenges?.length) {
    const won = flashChallenges.filter(
      (c) => c.targetUid === uid && c.completed && c.completedDateKey === dateKey
    ).length;
    flashBonus = won * 1.0;
    rawScore += flashBonus;
  }

  let repairBonus = 0;
  if (uid && dateKey && repairs?.length) {
    const doneRepairs = repairs.filter(
      (r) => r.targetUid === uid && r.completed && r.completedDateKey === dateKey
    ).length;
    repairBonus = doneRepairs * 0.5;
    rawScore += repairBonus;
  }

  const bonusPoints = (sleepPairBonus ? 0.5 : 0) + flashBonus + repairBonus;

  return {
    score: Math.round(rawScore * 10) / 10,
    completed: completedFull,
    total: allHabits.length,
    countableTotal: denom,
    unitWeight,
    habitContributions,
    isRestDay: false,
    isPausedDay: false,
    bonusPoints,
    sleepPairBonus,
    flashBonus,
    repairBonus,
  };
}

export function computeAutoCorrelations({
  myLogs = {},
  partnerLogs = {},
  myGoals = DEFAULT_GOALS,
  partnerGoals = DEFAULT_GOALS,
  myCustomHabits = [],
  partnerCustomHabits = [],
  partnerName = 'tu pareja',
}) {
  const insights = [];
  const keys = Object.keys(myLogs).sort();

  let sleepYesDays = 0;
  let sleepYesSport = 0;
  let sleepNoDays = 0;
  let sleepNoSport = 0;

  for (const k of keys) {
    const log = myLogs[k];
    if (!log) continue;
    const hasActivity =
      getEatProgress(log).count > 0 ||
      log.sport?.done ||
      (log.steps?.count || 0) > 0 ||
      log.sleep?.done;
    if (!hasActivity) continue;

    if (log.sleep?.done) {
      sleepYesDays += 1;
      if (log.sport?.done) sleepYesSport += 1;
    } else {
      sleepNoDays += 1;
      if (log.sport?.done) sleepNoSport += 1;
    }
  }

  if (sleepYesDays >= 3 && sleepNoDays >= 2) {
    const rateYes = sleepYesSport / sleepYesDays;
    const rateNo = sleepNoSport / sleepNoDays;
    if (rateYes > rateNo + 0.1) {
      const diffPct = Math.round((rateYes - rateNo) * 100);
      insights.push({
        icon: '🌙',
        text: `Los días que cumples tu horario de sueño haces deporte un ${diffPct}% más.`,
      });
    }
  }

  let goodMoodScores = [];
  let lowMoodScores = [];
  for (const k of keys) {
    const log = myLogs[k];
    if (!log?.mood) continue;
    const res = calculateDayScore(log, myCustomHabits, myGoals);
    if (log.mood === 'good' || log.mood === 'great') goodMoodScores.push(res.score);
    if (log.mood === 'awful' || log.mood === 'bad') lowMoodScores.push(res.score);
  }
  if (goodMoodScores.length >= 2 && lowMoodScores.length >= 1) {
    const avgGood = goodMoodScores.reduce((a, b) => a + b, 0) / goodMoodScores.length;
    const avgLow = lowMoodScores.reduce((a, b) => a + b, 0) / lowMoodScores.length;
    if (avgGood > avgLow + 0.8) {
      insights.push({
        icon: '😊',
        text: `Cuando marcas ánimo "Bien" o "Genial", tu nota media sube a ${avgGood.toFixed(1)}/10 (frente a ${avgLow.toFixed(1)}).`,
      });
    }
  }

  const dayNames = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];
  const byDow = Array.from({ length: 7 }, () => ({ sum: 0, count: 0 }));

  const allKeys = Array.from(new Set([...Object.keys(myLogs), ...Object.keys(partnerLogs)]));
  for (const k of allKeys) {
    const mLog = myLogs[k];
    const pLog = partnerLogs[k];
    if (!mLog && !pLog) continue;
    const dow = parseDateKey(k).getDay();
    if (mLog) {
      byDow[dow].sum += calculateDayScore(mLog, myCustomHabits, myGoals).score;
      byDow[dow].count += 1;
    }
    if (pLog) {
      byDow[dow].sum += calculateDayScore(pLog, partnerCustomHabits, partnerGoals).score;
      byDow[dow].count += 1;
    }
  }

  const validDows = byDow
    .map((d, idx) => ({ idx, avg: d.count > 0 ? d.sum / d.count : null, count: d.count }))
    .filter((d) => d.count >= 2 && d.avg !== null);

  if (validDows.length >= 4) {
    validDows.sort((a, b) => a.avg - b.avg);
    const weakest = validDows[0];
    const strongest = validDows[validDows.length - 1];
    if (strongest.avg - weakest.avg >= 1.2) {
      insights.push({
        icon: '📊',
        text: `Los ${dayNames[weakest.idx]} son vuestro día más flojo (${weakest.avg.toFixed(1)}/10), mientras que los ${dayNames[strongest.idx]} arrasáis (${strongest.avg.toFixed(1)}).`,
      });
    }
  }

  let screenOkSleepOk = 0;
  let screenOkDays = 0;
  for (const k of keys) {
    const log = myLogs[k];
    if (log?.screen?.done) {
      screenOkDays += 1;
      if (log.sleep?.done) screenOkSleepOk += 1;
    }
  }
  if (screenOkDays >= 4 && insights.length < 3) {
    const pct = Math.round((screenOkSleepOk / screenOkDays) * 100);
    if (pct >= 65) {
      insights.push({
        icon: '📵',
        text: `El ${pct}% de los días que respetas tu límite de pantalla logras cumplir también tu horario de sueño.`,
      });
    }
  }

  if (insights.length === 0) {
    insights.push({
      icon: '✨',
      text: `Seguid registrando hábitos y ánimo con ${partnerName}: en cuanto tengáis unos días más de histórico aparecerán aquí vuestros patrones reales.`,
    });
  }

  return insights.slice(0, 3);
}
