export const DEFAULT_GOALS = {
  stepsGoal: 10000,
  screenLimitHours: 4,
  sleepBedtime: '23:30',
  sleepHoursGoal: 8,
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

export const CHEER_MESSAGES = [
  '¡Vamos, a tope hoy! 🔥',
  '¿Ya has hecho deporte hoy? 💪',
  '¡A por esos 10.000 pasos! 👟',
  'Suelta el móvil un rato 👀',
  '¡Qué orgullo de pareja! 💚',
];

export function isHabitDone(habitId, log, goals = DEFAULT_GOALS) {
  if (!log) return false;
  switch (habitId) {
    case 'eat':
      return Boolean(log.eat?.done);
    case 'sport':
      return Boolean(log.sport?.done);
    case 'steps':
      return (log.steps?.count || 0) >= (goals.stepsGoal || 10000);
    case 'screen':
      return Boolean(log.screen?.done);
    case 'sleep':
      return Boolean(log.sleep?.done);
    default:
      return Boolean(log.custom?.[habitId]);
  }
}

export function calculateDayScore(log, customHabits = [], goals = DEFAULT_GOALS) {
  const total = CORE_HABITS.length + customHabits.length;
  if (total === 0) return { score: 0, completed: 0, total: 0 };

  let completed = 0;
  for (const h of CORE_HABITS) {
    if (isHabitDone(h.id, log, goals)) completed += 1;
  }
  for (const ch of customHabits) {
    if (isHabitDone(ch.id, log, goals)) completed += 1;
  }

  // Pequeña penalización visual si hay capricho en comida pero aún marcó el día
  const rawScore = (completed / total) * 10;
  return {
    score: Math.round(rawScore * 10) / 10,
    completed,
    total,
  };
}
