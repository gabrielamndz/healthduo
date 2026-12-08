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

// Escala de estado de ánimo de 5 niveles inspirada en Insight Timer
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

export function timeStringToMinutes(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  // Horas entre 00:00 y 05:59 cuentan como después de medianoche (24:00 - 29:59)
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
    if (k > dateKey) continue;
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
      if (isHabitDone(h.id, log, goals, fineToday)) completed += 1;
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
  let rawScore = (completed / denom) * 10;

  // Bonus de pareja (+0.5) si ambos hicieron check-in "Me voy a dormir" antes de su hora objetivo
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

  // Bonus de reto flash (+1.0 por cada reto flash completado ese día)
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
    completed,
    total: allHabits.length,
    countableTotal: denom,
    isRestDay: false,
    bonusPoints,
    sleepPairBonus,
    flashBonus,
  };
}

export function calculateSharedStreak({
  myLogs = {},
  partnerLogs = {},
  myCustomHabits = [],
  partnerCustomHabits = [],
  myGoals = DEFAULT_GOALS,
  partnerGoals = DEFAULT_GOALS,
  fines = [],
  flashChallenges = [],
  myUid = null,
  partnerUid = null,
  todayKey = getTodayKey(),
  minScore = 6,
  maxLookback = 40,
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
      partnerLog: partnerLogs[key],
      partnerGoals,
      flashChallenges,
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
        partnerLog: myLogs[key],
        partnerGoals: myGoals,
        flashChallenges,
      }
    );
    // Si alguno está en semana de menstruación, se relaja el umbral a 5/10 para no romper racha injustamente
    const myThreshold = myLogs[key]?.period ? Math.min(5, minScore) : minScore;
    const partnerThreshold = partnerLogs[key]?.period ? Math.min(5, minScore) : minScore;

    const myPass = myRes.isRestDay || myRes.score >= myThreshold;
    const partnerPass = partnerRes.isRestDay || partnerRes.score >= partnerThreshold;
    return { myPass, partnerPass, both: myPass && partnerPass };
  };

  const todayCheck = checkDay(todayKey);
  let streak = todayCheck.both ? 1 : 0;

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

// Correlaciones automáticas calculadas con los datos reales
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

  // 1. Sueño vs Deporte
  let sleepYesDays = 0;
  let sleepYesSport = 0;
  let sleepNoDays = 0;
  let sleepNoSport = 0;

  for (const k of keys) {
    const log = myLogs[k];
    if (!log) continue;
    const hasActivity =
      log.eat?.done || log.sport?.done || (log.steps?.count || 0) > 0 || log.sleep?.done;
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

  // 2. Estado de ánimo vs Puntuación diaria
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

  // 3. Día más flojo de la semana en pareja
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

  // 4. Pantalla vs Sueño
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
