import {
  getWeekKeysForDate,
  getRemainingWeekDaysIncluding,
  getTodayKey,
  parseDateKey,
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
  weeklyFreq: DEFAULT_WEEKLY_FREQ,
};

export const PLAYER_COLORS = [
  {
    id: 'sage',
    name: 'Salvia',
    bar: '#7FA37A',
    dot: '#5B7A56',
    softBg: '#E6EFE3',
    heatmap: ['#EBF2E8', '#C6DBC0', '#95BA8C', '#5B8454'],
  },
  {
    id: 'rose',
    name: 'Rosa',
    bar: '#CE8EB2',
    dot: '#8C5374',
    softBg: '#F6E6EE',
    heatmap: ['#F6E8F0', '#E5BFD4', '#CE92B4', '#94567A'],
  },
  {
    id: 'sky',
    name: 'Cielo',
    bar: '#82A4C7',
    dot: '#4F6E8E',
    softBg: '#E4ECF4',
    heatmap: ['#E7EFF7', '#BED4EA', '#88ABD0', '#4E7298'],
  },
  {
    id: 'peach',
    name: 'Melocotón',
    bar: '#DC9A78',
    dot: '#9C6245',
    softBg: '#F7E7DD',
    heatmap: ['#F8ECE5', '#ECC8B4', '#DC9D7B', '#A36342'],
  },
  {
    id: 'lavender',
    name: 'Lavanda',
    bar: '#A996D1',
    dot: '#66548F',
    softBg: '#ECE6F8',
    heatmap: ['#EFEBF9', '#D2C5EE', '#AA96D6', '#6C5899'],
  },
  {
    id: 'mustard',
    name: 'Mostaza',
    bar: '#D9B95B',
    dot: '#8E7324',
    softBg: '#FAF0C8',
    heatmap: ['#FBF4D9', '#EFE0A0', '#DBC062', '#9A7D24'],
  },
];

export function getPlayerColor(id, fallbackId = 'sage') {
  return (
    PLAYER_COLORS.find((c) => c.id === id) ||
    PLAYER_COLORS.find((c) => c.id === fallbackId) ||
    PLAYER_COLORS[0]
  );
}

export function resolveCoupleChartColors(myProfile, partnerProfile) {
  const rawMine = myProfile?.chartColor || null;
  const rawPartner = partnerProfile?.chartColor || null;

  let myId = rawMine;
  if (!myId) {
    myId = rawPartner === 'sage' ? 'rose' : 'sage';
  }

  let partnerId = rawPartner;
  if (!partnerId || partnerId === myId) {
    partnerId = myId === 'rose' ? 'sage' : 'rose';
    if (partnerId === myId) {
      const alt = PLAYER_COLORS.find((c) => c.id !== myId);
      partnerId = alt ? alt.id : 'sky';
    }
  }

  return {
    myColor: getPlayerColor(myId, 'sage'),
    partnerColor: getPlayerColor(partnerId, 'rose'),
  };
}

export const AVATAR_PRESETS = [
  { id: 'avocado', emoji: '🥑', bg: '#DCE5D8' },
  { id: 'strawberry', emoji: '🍓', bg: '#F4DAE6' },
  { id: 'sun', emoji: '☀️', bg: '#F6E6A8' },
  { id: 'moon', emoji: '🌙', bg: '#E3DCF2' },
  { id: 'runner', emoji: '🏃', bg: '#DCE4EC' },
  { id: 'peach', emoji: '🍑', bg: '#F2DDD0' },
  { id: 'flower', emoji: '🌸', bg: '#EDD5E2' },
  { id: 'bear', emoji: '🧸', bg: '#EFE5D8' },
  { id: 'cat', emoji: '🐱', bg: '#F7E7DD' },
  { id: 'bolt', emoji: '⚡', bg: '#FAF0C8' },
];

export const FINE_LEVELS = [
  {
    level: 1,
    action: 'fine1',
    label: 'Nivel 1',
    steps: 1500,
    flag: '🚩',
  },
  {
    level: 2,
    action: 'fine2',
    label: 'Nivel 2',
    steps: 3000,
    flag: '🚩🚩',
  },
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

export function extractSlipLabel(notif) {
  if (!notif) return 'Un capricho';
  if (notif.slipText) return notif.slipText;
  const match = notif.message?.match(/"([^"]+)"/);
  if (match && match[1]) return match[1];
  return notif.message || 'Un capricho';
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

export function getFineStepsForUserOnDate(fines = [], uid, dateKey) {
  if (!uid || !dateKey || !fines?.length) return 0;
  return fines
    .filter((f) => f.targetUid === uid && f.date === dateKey)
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
      return (log.steps?.count || 0) >= (goals.stepsGoal || 10000) + extraStepsFine;
    case 'screen':
      return Boolean(log.screen?.done);
    case 'sleep':
      if (
        log.sleep?.hours !== undefined &&
        log.sleep?.hours !== null &&
        log.sleep?.hours !== ''
      ) {
        const hrs = Number(log.sleep.hours);
        if (!Number.isNaN(hrs)) {
          return hrs >= (Number(goals.sleepHoursGoal) || 8);
        }
      }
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
  } = options;

  const allHabits = [...CORE_HABITS, ...customHabits];
  const fineToday = dateKey ? getFineStepsForUserOnDate(fines, uid, dateKey) : 0;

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
      isRestDay: true,
      bonusPoints: 0,
      sleepPairBonus: false,
      flashBonus: 0,
    };
  }

  if (allHabits.length === 0) {
    return {
      score: 0,
      completed: 0,
      total: 0,
      isRestDay: false,
      bonusPoints: 0,
      sleepPairBonus: false,
      flashBonus: 0,
    };
  }

  let completedFull = 0;
  let completedPoints = 0;
  let countableTotal = 0;

  for (const h of allHabits) {
    const extraFine = h.id === 'steps' ? fineToday : 0;
    const ratio = getHabitCompletionRatio(h.id, log, goals, extraFine);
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
      }
    } else {
      countableTotal += 1;
    }
  }

  const denom = countableTotal > 0 ? countableTotal : allHabits.length;
  let rawScore = (completedPoints / denom) * 10;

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

  const bonusPoints = (sleepPairBonus ? 0.5 : 0) + flashBonus;

  return {
    score: Math.round(rawScore * 10) / 10,
    completed: completedFull,
    total: allHabits.length,
    countableTotal: denom,
    isRestDay: false,
    bonusPoints,
    sleepPairBonus,
    flashBonus,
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
    const sleepDone = isHabitDone('sleep', log, myGoals);
    const hasActivity =
      getEatProgress(log).count > 0 ||
      log.sport?.done ||
      (log.steps?.count || 0) > 0 ||
      sleepDone;
    if (!hasActivity) continue;

    if (sleepDone) {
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

  const goodMoodScores = [];
  const lowMoodScores = [];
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
      if (isHabitDone('sleep', log, myGoals)) screenOkSleepOk += 1;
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
