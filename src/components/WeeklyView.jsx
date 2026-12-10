import React, { useState, useEffect, useMemo } from 'react';
import {
  Trophy,
  Flame,
  Pencil,
  Check,
  Calendar,
  ChevronDown,
  ChevronUp,
  Gift,
  Sparkles,
  Lock,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  getWeekKeysForDate,
  getMonthlyHeatmapGrid,
  formatShortDate,
  parseDateKey,
  formatDateKey,
} from '../utils/dates';
import {
  CORE_HABITS,
  PLAYER_COLORS,
  resolveCoupleChartColors,
  calculateDayScore,
  isHabitDone,
  getEatProgress,
  getStepsProgress,
  getSleepProgress,
  formatSleepDuration,
  getEffectiveStepsGoal,
  getPauseForDate,
  getFineStepsForUserOnDate,
  computeAutoCorrelations,
  DEFAULT_GOALS,
} from '../utils/habits';
import UserAvatar from './UserAvatar';

function getHeatmapCellStyle(
  score,
  isRestDay,
  isPausedDay,
  mode,
  isFuture,
  myChartColor,
  partnerChartColor
) {
  if (isFuture) {
    return {
      className: 'bg-transparent border border-dashed border-[#E6DFD3]',
      style: undefined,
    };
  }
  if (isPausedDay) {
    return {
      className: 'bg-[#E4ECF4] border border-[#B8CCE0]',
      style: undefined,
    };
  }
  if (isRestDay) {
    return {
      className: 'bg-[#F6E6A8] border border-[#DFC76C]',
      style: undefined,
    };
  }

  if (mode === 'both') {
    if (score === 0) return { className: 'bg-[#F3EFE8]', style: undefined };
    if (score < 5) return { className: 'bg-[#E9E4D8]', style: undefined };
    if (score < 6) return { className: 'bg-[#D3DFD0]', style: undefined };
    if (score < 8) return { className: 'bg-[#9DC097]', style: undefined };
    return { className: 'bg-[#5B7A56]', style: undefined };
  }

  if (score === 0) {
    return { className: 'bg-[#F3EFE8]', style: undefined };
  }

  const palette =
    mode === 'partner' ? partnerChartColor.heatmap : myChartColor.heatmap;
  let hex = palette[0];
  if (score >= 9) hex = palette[3];
  else if (score >= 7) hex = palette[2];
  else if (score >= 4) hex = palette[1];

  return {
    className: '',
    style: { backgroundColor: hex },
  };
}

function getLastNDaysKeys(baseKey, count = 30) {
  const keys = [];
  const today = parseDateKey(baseKey);
  for (let i = count - 1; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    keys.push(formatDateKey(dt));
  }
  return keys;
}

function formatSmartNumber(n) {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function getDayHabitSummary(habitId, log, goals, fineSteps = 0) {
  if (!log) return { done: false, text: 'pendiente' };
  if (habitId === 'eat') {
    const prog = getEatProgress(log);
    return {
      done: prog.isComplete,
      text: `${prog.count}/${prog.total}${prog.isComplete ? ' ✓' : ''}`,
    };
  }
  if (habitId === 'sport') {
    if (log.sport?.done) {
      return {
        done: true,
        text: log.sport.type ? `${log.sport.type} ✓` : 'hecho ✓',
      };
    }
    return { done: false, text: 'pendiente' };
  }
  if (habitId === 'steps') {
    const prog = getStepsProgress(log, goals, fineSteps);
    return {
      done: prog.isComplete,
      text: prog.isComplete
        ? `${prog.count.toLocaleString('es-ES')} ✓`
        : prog.count > 0
        ? `${prog.count.toLocaleString('es-ES')} (${prog.percent}%)`
        : '0 pasos',
    };
  }
  if (habitId === 'screen') {
    if (log.screen?.done) return { done: true, text: 'cumplido ✓' };
    if (log.screen?.hours) return { done: false, text: `${log.screen.hours}h` };
    return { done: false, text: 'pendiente' };
  }
  if (habitId === 'sleep') {
    const prog = getSleepProgress(log, goals);
    if (log.sleep?.hours > 0) {
      const dur = formatSleepDuration(log.sleep.hours);
      return {
        done: prog.isComplete,
        text: prog.isComplete ? `${dur} ✓` : `${dur} (${prog.percent}%)`,
      };
    }
    if (log.sleep?.checkedInAt) {
      return {
        done: prog.isComplete,
        text: `${log.sleep.checkedInAt}${prog.isComplete ? ' ✓' : ''}`,
      };
    }
    return {
      done: prog.isComplete,
      text: prog.isComplete ? 'cumplido ✓' : 'pendiente',
    };
  }
  const done = Boolean(log.custom?.[habitId]);
  return { done, text: done ? 'hecho ✓' : 'pendiente' };
}

export default function WeeklyView({
  myProfile,
  partnerProfile,
  myUid,
  partnerUid,
  myLogs,
  partnerLogs,
  myCustomHabits,
  partnerCustomHabits,
  fines = [],
  flashChallenges = [],
  repairs = [],
  betJar = [],
  weeklyBet = '',
  weeklyBetAcceptedBy = [],
  isWeeklyBetLocked = false,
  todayKey,
  onSaveWeeklyBet,
  onAcceptWeeklyBet,
  onToggleChallengeDone,
  onSaveChartColor,
  onOpenWrapped,
}) {
  const [viewMode, setViewMode] = useState('week');
  const [showMonthHabitsBreakdown, setShowMonthHabitsBreakdown] = useState(false);
  const [showPendingChallenges, setShowPendingChallenges] = useState(false);
  const [selectedBarKey, setSelectedBarKey] = useState(null);

  const [editingBet, setEditingBet] = useState(false);
  const [betDraft, setBetDraft] = useState(weeklyBet || '');
  const [heatmapMode, setHeatmapMode] = useState('me');
  const [selectedCell, setSelectedCell] = useState(null);

  // Semana actual empezando en Lunes (Lun -> Dom)
  const days = useMemo(() => {
    const weekKeys = getWeekKeysForDate(todayKey);
    const monToSunLabels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    return weekKeys.map((key, idx) => {
      const dt = parseDateKey(key);
      return {
        key,
        label: monToSunLabels[idx],
        dayNum: dt.getDate(),
        isToday: key === todayKey,
        isFuture: key > todayKey,
      };
    });
  }, [todayKey]);

  const last30Keys = useMemo(() => getLastNDaysKeys(todayKey, 30), [todayKey]);
  const myGoals = myProfile?.goals || DEFAULT_GOALS;
  const partnerGoals = partnerProfile?.goals || DEFAULT_GOALS;
  const myPausePeriods = myProfile?.pausePeriods || [];
  const partnerPausePeriods = partnerProfile?.pausePeriods || [];

  const { myChartColor, partnerChartColor } = useMemo(
    () =>
      resolveCoupleChartColors(
        myProfile?.chartColor,
        partnerProfile?.chartColor,
        myUid,
        partnerUid
      ),
    [myProfile?.chartColor, partnerProfile?.chartColor, myUid, partnerUid]
  );

  useEffect(() => {
    setBetDraft(weeklyBet || '');
  }, [weeklyBet]);

  useEffect(() => {
    if (isWeeklyBetLocked && editingBet) {
      setEditingBet(false);
    }
  }, [isWeeklyBetLocked, editingBet]);

  const iAcceptedBet = Boolean(myUid && weeklyBetAcceptedBy.includes(myUid));
  const partnerAcceptedBet = Boolean(
    partnerUid && weeklyBetAcceptedBy.includes(partnerUid)
  );

  const dailyData = useMemo(
    () =>
      days.map((d) => {
        if (d.isFuture) {
          return {
            ...d,
            myScore: 0,
            myCompleted: 0,
            myRest: false,
            myPaused: null,
            partnerScore: 0,
            partnerCompleted: 0,
            partnerRest: false,
            partnerPaused: null,
          };
        }
        const myPause = getPauseForDate(myPausePeriods, d.key);
        const partnerPause = getPauseForDate(partnerPausePeriods, d.key);

        const myRes = calculateDayScore(myLogs[d.key], myCustomHabits, myGoals, {
          allLogs: myLogs,
          dateKey: d.key,
          fines,
          uid: myUid,
          partnerLog: partnerLogs[d.key],
          partnerGoals,
          flashChallenges,
          repairs,
          pauseInfo: myPause,
        });
        const partnerRes = partnerProfile
          ? calculateDayScore(
              partnerLogs[d.key],
              partnerCustomHabits,
              partnerGoals,
              {
                allLogs: partnerLogs,
                dateKey: d.key,
                fines,
                uid: partnerUid,
                partnerLog: myLogs[d.key],
                partnerGoals: myGoals,
                flashChallenges,
                repairs,
                pauseInfo: partnerPause,
              }
            )
          : {
              score: 0,
              completed: 0,
              total: 5,
              isRestDay: false,
              isPausedDay: false,
            };
        return {
          ...d,
          myScore: myRes.score,
          myCompleted: myRes.completed,
          myRest: myRes.isRestDay,
          myPaused: myPause,
          partnerScore: partnerRes.score,
          partnerCompleted: partnerRes.completed,
          partnerRest: partnerRes.isRestDay,
          partnerPaused: partnerPause,
        };
      }),
    [
      days,
      myLogs,
      partnerLogs,
      myCustomHabits,
      partnerCustomHabits,
      myGoals,
      partnerGoals,
      fines,
      flashChallenges,
      repairs,
      myPausePeriods,
      partnerPausePeriods,
      myUid,
      partnerUid,
      partnerProfile,
    ]
  );

  const selectedBarDay = useMemo(
    () =>
      dailyData.find((d) => d.key === selectedBarKey && !d.isFuture) || null,
    [dailyData, selectedBarKey]
  );

  const elapsedDays = useMemo(
    () => dailyData.filter((d) => !d.isFuture),
    [dailyData]
  );

  const myNonPausedDays = useMemo(
    () => elapsedDays.filter((d) => !d.myPaused),
    [elapsedDays]
  );
  const partnerNonPausedDays = useMemo(
    () => elapsedDays.filter((d) => !d.partnerPaused),
    [elapsedDays]
  );

  const myTotal = elapsedDays.reduce((acc, d) => acc + d.myCompleted, 0);
  const partnerTotal = elapsedDays.reduce(
    (acc, d) => acc + d.partnerCompleted,
    0
  );
  const myAvg =
    myNonPausedDays.length > 0
      ? myNonPausedDays.reduce((acc, d) => acc + d.myScore, 0) /
        myNonPausedDays.length
      : null;
  const partnerAvg =
    partnerNonPausedDays.length > 0
      ? partnerNonPausedDays.reduce((acc, d) => acc + d.partnerScore, 0) /
        partnerNonPausedDays.length
      : null;

  const leaderText = !partnerProfile
    ? 'Enlaza tu cuenta con tu pareja en Perfil para activar el marcador.'
    : myAvg === null && partnerAvg === null
    ? 'Los dos estáis en modo pausa esta semana ⏸️'
    : myAvg === null
    ? `Estás en modo pausa ⏸️ · ${partnerProfile.firstName}: ${partnerAvg.toFixed(1)}`
    : partnerAvg === null
    ? `${partnerProfile.firstName} está en pausa ⏸️ · Tu media: ${myAvg.toFixed(1)}`
    : myAvg > partnerAvg + 0.05
    ? `Vas ganando esta semana (media ${myAvg.toFixed(1)} vs ${partnerAvg.toFixed(1)})`
    : partnerAvg > myAvg + 0.05
    ? `${partnerProfile.firstName} va ganando (${partnerAvg.toFixed(1)} vs ${myAvg.toFixed(1)})`
    : myTotal > partnerTotal
    ? `Vas ganando por ${myTotal - partnerTotal} hábitos`
    : partnerTotal > myTotal
    ? `${partnerProfile.firstName} va ganando por ${partnerTotal - myTotal} hábitos`
    : '¡Empate técnico esta semana!';

  const monthStats = useMemo(() => {
    let myScoreSum = 0;
    let myCountableDays = 0;
    let myHabitsSum = 0;
    let myActiveDays = 0;
    let partnerScoreSum = 0;
    let partnerCountableDays = 0;
    let partnerHabitsSum = 0;
    let partnerActiveDays = 0;

    for (const k of last30Keys) {
      const myPause = getPauseForDate(myPausePeriods, k);
      const partnerPause = getPauseForDate(partnerPausePeriods, k);

      const myRes = calculateDayScore(myLogs[k], myCustomHabits, myGoals, {
        allLogs: myLogs,
        dateKey: k,
        fines,
        uid: myUid,
        partnerLog: partnerLogs[k],
        partnerGoals,
        flashChallenges,
        repairs,
        pauseInfo: myPause,
      });
      if (!myPause) {
        myScoreSum += myRes.score;
        myCountableDays += 1;
      }
      myHabitsSum += myRes.completed;
      if (!myPause && (myRes.score > 0 || myRes.isRestDay)) myActiveDays += 1;

      if (partnerProfile) {
        const pRes = calculateDayScore(
          partnerLogs[k],
          partnerCustomHabits,
          partnerGoals,
          {
            allLogs: partnerLogs,
            dateKey: k,
            fines,
            uid: partnerUid,
            partnerLog: myLogs[k],
            partnerGoals: myGoals,
            flashChallenges,
            repairs,
            pauseInfo: partnerPause,
          }
        );
        if (!partnerPause) {
          partnerScoreSum += pRes.score;
          partnerCountableDays += 1;
        }
        partnerHabitsSum += pRes.completed;
        if (!partnerPause && (pRes.score > 0 || pRes.isRestDay)) {
          partnerActiveDays += 1;
        }
      }
    }

    return {
      myMonthAvg: myCountableDays > 0 ? myScoreSum / myCountableDays : null,
      myHabitsSum,
      myActiveDays,
      partnerMonthAvg:
        partnerCountableDays > 0 ? partnerScoreSum / partnerCountableDays : null,
      partnerHabitsSum,
      partnerActiveDays,
    };
  }, [
    last30Keys,
    myLogs,
    partnerLogs,
    myCustomHabits,
    partnerCustomHabits,
    myGoals,
    partnerGoals,
    fines,
    flashChallenges,
    repairs,
    myPausePeriods,
    partnerPausePeriods,
    myUid,
    partnerUid,
    partnerProfile,
  ]);

  const monthLeaderText = !partnerProfile
    ? 'Resumen de tus últimos 30 días de constancia.'
    : monthStats.myMonthAvg === null || monthStats.partnerMonthAvg === null
    ? 'Resumen de vuestros últimos 30 días.'
    : monthStats.myMonthAvg > monthStats.partnerMonthAvg + 0.05
    ? `Lideras el mes (media ${monthStats.myMonthAvg.toFixed(1)} vs ${monthStats.partnerMonthAvg.toFixed(1)})`
    : monthStats.partnerMonthAvg > monthStats.myMonthAvg + 0.05
    ? `${partnerProfile.firstName} lidera el mes (${monthStats.partnerMonthAvg.toFixed(1)} vs ${monthStats.myMonthAvg.toFixed(1)})`
    : '¡Empate total en los últimos 30 días!';

  const correlations = useMemo(
    () =>
      computeAutoCorrelations({
        myLogs,
        partnerLogs,
        myGoals,
        partnerGoals,
        myCustomHabits,
        partnerCustomHabits,
        partnerName: partnerProfile?.firstName || 'tu pareja',
      }),
    [
      myLogs,
      partnerLogs,
      myGoals,
      partnerGoals,
      myCustomHabits,
      partnerCustomHabits,
      partnerProfile?.firstName,
    ]
  );

  const handleSaveBet = async (e) => {
    e.preventDefault();
    if (isWeeklyBetLocked) return;
    await onSaveWeeklyBet(betDraft.trim());
    setEditingBet(false);
  };

  const heatmapCells = useMemo(
    () =>
      getMonthlyHeatmapGrid(todayKey, 5).map((cell) => {
        if (cell.isFuture) {
          return {
            ...cell,
            score: 0,
            isRestDay: false,
            isPausedDay: false,
          };
        }
        const myPause = getPauseForDate(myPausePeriods, cell.key);
        const partnerPause = getPauseForDate(partnerPausePeriods, cell.key);

        const myRes = calculateDayScore(myLogs[cell.key], myCustomHabits, myGoals, {
          allLogs: myLogs,
          dateKey: cell.key,
          fines,
          uid: myUid,
          partnerLog: partnerLogs[cell.key],
          partnerGoals,
          flashChallenges,
          repairs,
          pauseInfo: myPause,
        });
        const partnerRes = partnerProfile
          ? calculateDayScore(
              partnerLogs[cell.key],
              partnerCustomHabits,
              partnerGoals,
              {
                allLogs: partnerLogs,
                dateKey: cell.key,
                fines,
                uid: partnerUid,
                partnerLog: myLogs[cell.key],
                partnerGoals: myGoals,
                flashChallenges,
                repairs,
                pauseInfo: partnerPause,
              }
            )
          : {
              score: 0,
              completed: 0,
              isRestDay: false,
              isPausedDay: false,
            };

        let score = myRes.score;
        let isRestDay = myRes.isRestDay;
        let isPausedDay = Boolean(myPause);

        if (heatmapMode === 'partner') {
          score = partnerRes.score;
          isRestDay = partnerRes.isRestDay;
          isPausedDay = Boolean(partnerPause);
        } else if (heatmapMode === 'both') {
          score = partnerProfile
            ? Math.min(myRes.score, partnerRes.score)
            : myRes.score;
          isRestDay = myRes.isRestDay && partnerRes.isRestDay;
          isPausedDay = Boolean(myPause && partnerPause);
        }

        return {
          ...cell,
          score,
          isRestDay,
          isPausedDay,
          myScore: myRes.score,
          myRest: myRes.isRestDay,
          myPause,
          myNote: myLogs[cell.key]?.note || '',
          myPeriod: Boolean(myLogs[cell.key]?.period),
          partnerScore: partnerRes.score,
          partnerRest: partnerRes.isRestDay,
          partnerPause,
          partnerNote: partnerLogs[cell.key]?.note || '',
          partnerPeriod: Boolean(partnerLogs[cell.key]?.period),
        };
      }),
    [
      todayKey,
      myLogs,
      partnerLogs,
      myCustomHabits,
      partnerCustomHabits,
      myGoals,
      partnerGoals,
      fines,
      flashChallenges,
      repairs,
      myPausePeriods,
      partnerPausePeriods,
      myUid,
      partnerUid,
      partnerProfile,
      heatmapMode,
    ]
  );

  const pendingChallenges = (betJar || []).filter((item) => !item.redeemed);
  const activeLegendShades =
    heatmapMode === 'partner'
      ? partnerChartColor.heatmap
      : heatmapMode === 'both'
      ? ['#E9E4D8', '#D3DFD0', '#9DC097', '#5B7A56']
      : myChartColor.heatmap;

  const sharedCustomHabits = useMemo(
    () => myCustomHabits.filter((h) => h.shared),
    [myCustomHabits]
  );

  return (
    <div className="space-y-4 pb-28">
      {/* Selector Vista de Semana / Vista de Mes */}
      <div className="bg-[#EFEAE0] p-1 rounded-2xl grid grid-cols-2">
        <button
          type="button"
          onClick={() => setViewMode('week')}
          className={`py-2.5 rounded-xl text-xs font-extrabold transition-all ${
            viewMode === 'week'
              ? 'bg-white text-[#1F201D] shadow-sm'
              : 'text-[#7B756C]'
          }`}
        >
          Vista de semana
        </button>
        <button
          type="button"
          onClick={() => setViewMode('month')}
          className={`py-2.5 rounded-xl text-xs font-extrabold transition-all ${
            viewMode === 'month'
              ? 'bg-white text-[#1F201D] shadow-sm'
              : 'text-[#7B756C]'
          }`}
        >
          Vista de mes
        </button>
      </div>

      {/* ==================== VISTA DE SEMANA ==================== */}
      {viewMode === 'week' && (
        <>
          {/* 1. Reto semanal: solo "ESTA SEMANA" */}
          {partnerProfile && (
            <div className="bg-[#F6E6A8]/75 rounded-[28px] p-4 border border-[#E7D382] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6017] flex items-center gap-1.5">
                  {isWeeklyBetLocked ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : (
                    <Trophy className="w-3.5 h-3.5" />
                  )}
                  ESTA SEMANA
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onOpenWrapped}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/80 text-[#7A6017]"
                  >
                    Cerrar semana
                  </button>
                  {isWeeklyBetLocked ? (
                    <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-[#1F201D] text-white flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      Bloqueado
                    </span>
                  ) : (
                    !editingBet && (
                      <button
                        type="button"
                        onClick={() => setEditingBet(true)}
                        className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/80 text-[#1F201D] flex items-center gap-1"
                      >
                        <Pencil className="w-3 h-3" />
                        Editar
                      </button>
                    )
                  )}
                </div>
              </div>

              {editingBet && !isWeeklyBetLocked ? (
                <form onSubmit={handleSaveBet} className="flex gap-2">
                  <input
                    type="text"
                    maxLength={85}
                    value={betDraft}
                    onChange={(e) => setBetDraft(e.target.value)}
                    placeholder="Ej. Quien pierda paga el café / elige la peli"
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#DFC76C] text-xs font-semibold focus:outline-none focus:border-[#1F201D]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-[#1F201D] text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Guardar
                  </button>
                </form>
              ) : (
                <p className="text-sm font-extrabold text-[#1F201D]">
                  {weeklyBet ||
                    'Sin reto todavía — pulsa Editar y poned un premio 🏆'}
                </p>
              )}

              {weeklyBet && !editingBet && (
                <div className="pt-2 border-t border-[#E5CF77]/70 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                    <span
                      className={`px-2 py-0.5 rounded-full ${
                        iAcceptedBet
                          ? 'bg-[#DCE5D8] text-[#3D6A37]'
                          : 'bg-white/75 text-[#7A6017]'
                      }`}
                    >
                      Tú: {iAcceptedBet ? 'aceptado ✓' : 'pendiente'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full ${
                        partnerAcceptedBet
                          ? 'bg-[#DCE5D8] text-[#3D6A37]'
                          : 'bg-white/75 text-[#7A6017]'
                      }`}
                    >
                      {partnerProfile.firstName}:{' '}
                      {partnerAcceptedBet ? 'aceptado ✓' : 'pendiente'}
                    </span>
                  </div>

                  {isWeeklyBetLocked ? (
                    <span className="text-[11px] font-bold text-[#6E5611]">
                      Trato cerrado hasta el lunes 🔒
                    </span>
                  ) : !iAcceptedBet ? (
                    <button
                      type="button"
                      onClick={onAcceptWeeklyBet}
                      className="px-3 py-1.5 rounded-xl bg-[#1F201D] text-white text-[11px] font-extrabold flex items-center gap-1 active:scale-95 transition-transform"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#DCE5D8]" />
                      Aceptar reto
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-[#7A6017]">
                      Esperando a {partnerProfile.firstName}...
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 2. Recuadro desplegable: RETOS por cumplir */}
          {partnerProfile && (
            <div className="bg-white/90 rounded-[28px] border border-[#EDE7DC] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowPendingChallenges((prev) => !prev)}
                className="w-full px-5 py-4 flex items-center justify-between text-left active:bg-[#FAF7F2] transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[#EDD5E2]/70 flex items-center justify-center text-[#8C5374] shrink-0">
                    <Gift className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-[#1F201D]">
                        RETOS por cumplir
                      </h3>
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                          pendingChallenges.length > 0
                            ? 'bg-[#1F201D] text-white'
                            : 'bg-[#EFEAE0] text-[#7B756C]'
                        }`}
                      >
                        {pendingChallenges.length}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#8C877E] mt-0.5 truncate">
                      {pendingChallenges.length > 0
                        ? 'Táchalo al hacerlo · al confirmar los dos se elimina'
                        : 'Aquí se guardan los retos ganados cada semana'}
                    </p>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-[#FAF7F2] border border-[#EAE3D7] flex items-center justify-center text-[#1F201D] shrink-0">
                  {showPendingChallenges ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </div>
              </button>

              {showPendingChallenges && (
                <div className="px-5 pb-5 space-y-2.5 border-t border-[#F0EAE0] pt-3.5">
                  {pendingChallenges.length === 0 ? (
                    <p className="text-xs text-[#7B756C] bg-[#FAF7F2] border border-[#EAE3D7] rounded-2xl p-3.5 leading-relaxed">
                      Todavía no hay retos pendientes. Cuando cerréis una semana con ganador (en <strong>Cerrar semana</strong> o con el resumen del domingo/lunes), el reto aparecerá aquí.
                    </p>
                  ) : (
                    pendingChallenges.map((item) => {
                      const confirmedBy = Array.isArray(item.confirmedBy)
                        ? item.confirmedBy
                        : [];
                      const iConfirmed = Boolean(myUid && confirmedBy.includes(myUid));
                      const partnerConfirmed = Boolean(
                        partnerUid && confirmedBy.includes(partnerUid)
                      );
                      const iWon = item.winnerUid === myUid;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onToggleChallengeDone(item.id)}
                          className={`w-full text-left flex items-start gap-3 rounded-2xl p-3.5 border transition-all active:scale-[0.99] ${
                            iConfirmed
                              ? 'bg-[#DCE5D8]/45 border-[#C7D8C1]'
                              : partnerConfirmed
                              ? 'bg-[#F6E6A8]/40 border-[#E5CF77]'
                              : 'bg-[#FAF7F2] border-[#EAE3D7]'
                          }`}
                        >
                          <span
                            className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                              iConfirmed
                                ? 'bg-[#1F201D] border-[#1F201D] text-white'
                                : 'bg-white border-[#C5BEB2]'
                            }`}
                          >
                            {iConfirmed && <Check className="w-3.5 h-3.5" />}
                          </span>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-extrabold leading-snug ${
                                iConfirmed
                                  ? 'line-through text-[#6F6A61]'
                                  : 'text-[#1F201D]'
                              }`}
                            >
                              {item.prize}
                            </p>
                            <p className="text-[11px] text-[#6F6A61] mt-0.5">
                              {iWon
                                ? `Cumple ${partnerProfile.firstName}`
                                : 'Te toca cumplirlo'}{' '}
                              · Semana {item.weekLabel}
                            </p>

                            <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                              {iConfirmed && !partnerConfirmed && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#3D6A37]">
                                  Tachado por ti · falta {partnerProfile.firstName}
                                </span>
                              )}
                              {!iConfirmed && partnerConfirmed && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#1F201D] text-white">
                                  {partnerProfile.firstName} ya lo tachó · pulsa para confirmar y eliminar
                                </span>
                              )}
                              {!iConfirmed && !partnerConfirmed && (
                                <span className="text-[10px] font-semibold text-[#8C877E]">
                                  Pulsa para tachar cuando esté hecho
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}

          {/* 3. Gráfica de evolución de esta semana (Lunes a Domingo) + Detalle al pulsar las barritas */}
          <div className="bg-white/90 rounded-[28px] p-5 border border-[#EDE7DC]">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#1F201D]">
                  Evolución de esta semana (0–10)
                </h3>
                <div className="flex items-center gap-3 text-[11px] font-semibold mt-1">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: myChartColor.bar }}
                    />
                    Tú
                  </span>
                  {partnerProfile && (
                    <span className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: partnerChartColor.bar }}
                      />
                      {partnerProfile.firstName}
                    </span>
                  )}
                </div>
              </div>

              {/* Selector discreto de color de jugador (solo bloquea el color que ya tiene la pareja) */}
              <div
                className="flex items-center gap-1.5 bg-[#FAF7F2] px-2 py-1.5 rounded-full border border-[#EAE3D7] shrink-0"
                title="Elige tu color en las gráficas"
              >
                {PLAYER_COLORS.map((c) => {
                  const isMine = myChartColor.id === c.id;
                  const isTakenByPartner = Boolean(
                    partnerProfile && partnerChartColor.id === c.id
                  );
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={isTakenByPartner}
                      onClick={() => onSaveChartColor && onSaveChartColor(c.id)}
                      title={
                        isTakenByPartner
                          ? `${c.name} (usado por ${partnerProfile.firstName})`
                          : isMine
                          ? `${c.name} (tu color)`
                          : `Elegir ${c.name}`
                      }
                      aria-label={c.name}
                      className={`w-4 h-4 rounded-full flex items-center justify-center transition-transform ${
                        isMine
                          ? 'ring-2 ring-[#1F201D] ring-offset-1 scale-110'
                          : isTakenByPartner
                          ? 'opacity-25 cursor-not-allowed'
                          : 'hover:scale-110 active:scale-95'
                      }`}
                      style={{ backgroundColor: c.bar }}
                    >
                      {isMine && (
                        <Check className="w-2.5 h-2.5 text-[#1F201D] stroke-[3]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 items-end h-36 pt-2">
              {dailyData.map((d) => {
                const isSelected = selectedBarDay?.key === d.key;
                return (
                  <button
                    key={d.key}
                    type="button"
                    disabled={d.isFuture}
                    onClick={() =>
                      setSelectedBarKey((prev) =>
                        prev === d.key ? null : d.key
                      )
                    }
                    className={`flex flex-col items-center h-full justify-end rounded-2xl py-1.5 transition-all ${
                      d.isFuture
                        ? 'cursor-default'
                        : isSelected
                        ? 'bg-[#FAF7F2] ring-1 ring-[#1F201D]/25'
                        : 'hover:bg-[#FAF7F2]/70 active:scale-95'
                    }`}
                  >
                    <div className="w-full flex items-end justify-center gap-1 h-24">
                      <div
                        className="w-2.5 rounded-full transition-all duration-500"
                        style={{
                          height: d.isFuture
                            ? '10%'
                            : d.myPaused
                            ? '35%'
                            : `${Math.max(8, (d.myScore / 10) * 100)}%`,
                          backgroundColor: d.isFuture
                            ? '#EFEAE0'
                            : d.myPaused
                            ? '#B7CEE4'
                            : d.myRest
                            ? '#EAD07A'
                            : myChartColor.bar,
                        }}
                      />
                      {partnerProfile && (
                        <div
                          className="w-2.5 rounded-full transition-all duration-500"
                          style={{
                            height: d.isFuture
                              ? '10%'
                              : d.partnerPaused
                              ? '35%'
                              : `${Math.max(8, (d.partnerScore / 10) * 100)}%`,
                            backgroundColor: d.isFuture
                              ? '#EFEAE0'
                              : d.partnerPaused
                              ? '#B7CEE4'
                              : d.partnerRest
                              ? '#EAD07A'
                              : partnerChartColor.bar,
                          }}
                        />
                      )}
                    </div>
                    <span
                      className={`text-[11px] mt-2 font-semibold ${
                        isSelected || d.isToday
                          ? 'text-[#1F201D] font-extrabold'
                          : d.isFuture
                          ? 'text-[#C5BEB2]'
                          : 'text-[#8C877E]'
                      }`}
                    >
                      {d.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {!selectedBarDay ? (
              <p className="text-[10px] font-semibold text-[#8C877E] text-center mt-2">
                Pulsa en las barritas de un día para ver el cumplimiento por hábitos
              </p>
            ) : (
              <div className="mt-3 pt-3 border-t border-[#F0EAE0] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#1F201D] capitalize">
                      {formatShortDate(selectedBarDay.key)}
                    </p>
                    <p className="text-[11px] text-[#5E5951] font-semibold">
                      Tú:{' '}
                      <strong>
                        {selectedBarDay.myPaused
                          ? `Pausa (${selectedBarDay.myPaused.reason}) ⏸️`
                          : selectedBarDay.myRest
                          ? 'Día libre 🏖️'
                          : `${selectedBarDay.myScore.toFixed(1)}/10`}
                      </strong>
                      {partnerProfile && (
                        <>
                          {' '}
                          · {partnerProfile.firstName}:{' '}
                          <strong>
                            {selectedBarDay.partnerPaused
                              ? `Pausa (${selectedBarDay.partnerPaused.reason}) ⏸️`
                              : selectedBarDay.partnerRest
                              ? 'Día libre 🏖️'
                              : `${selectedBarDay.partnerScore.toFixed(1)}/10`}
                          </strong>
                        </>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBarKey(null)}
                    className="w-7 h-7 rounded-full bg-[#FAF7F2] border border-[#EAE3D7] flex items-center justify-center text-[#6F6A61] shrink-0"
                    aria-label="Cerrar detalle del día"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  {[...CORE_HABITS, ...sharedCustomHabits].map((h) => {
                    const mySum = getDayHabitSummary(
                      h.id,
                      myLogs[selectedBarDay.key],
                      myGoals,
                      h.id === 'steps'
                        ? getFineStepsForUserOnDate(
                            fines,
                            myUid,
                            selectedBarDay.key
                          )
                        : 0
                    );
                    const partnerSum = partnerProfile
                      ? getDayHabitSummary(
                          h.id,
                          partnerLogs[selectedBarDay.key],
                          partnerGoals,
                          h.id === 'steps'
                            ? getFineStepsForUserOnDate(
                                fines,
                                partnerUid,
                                selectedBarDay.key
                              )
                            : 0
                        )
                      : null;

                    return (
                      <div
                        key={h.id}
                        className="flex items-center justify-between px-3 py-2 rounded-2xl"
                        style={{ backgroundColor: h.bg || '#F6E6A8' }}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="text-xs font-extrabold text-[#1F201D] truncate">
                            {h.title}
                          </p>
                          <p className="text-[11px] text-[#5B574F]">
                            Tú: <strong>{mySum.text}</strong>
                            {partnerProfile && partnerSum && (
                              <>
                                {' '}
                                · {partnerProfile.firstName}:{' '}
                                <strong>{partnerSum.text}</strong>
                              </>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            title="Tú"
                            className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold"
                            style={{
                              backgroundColor: mySum.done
                                ? myChartColor.bar
                                : 'rgba(255,255,255,0.65)',
                              color: mySum.done ? '#1F201D' : '#9A948A',
                            }}
                          >
                            {mySum.done ? '✓' : '·'}
                          </span>
                          {partnerProfile && partnerSum && (
                            <span
                              title={partnerProfile.firstName}
                              className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold"
                              style={{
                                backgroundColor: partnerSum.done
                                  ? partnerChartColor.bar
                                  : 'rgba(255,255,255,0.65)',
                                color: partnerSum.done ? '#1F201D' : '#9A948A',
                              }}
                            >
                              {partnerSum.done ? '✓' : '·'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 4. Recuadro negro: Marcador del pique de esta semana */}
          <div className="bg-[#1F201D] text-white rounded-[30px] p-5 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C7C2B8] flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#F6E6A8]" />
                Pique de esta semana
              </span>
              <Flame className="w-4 h-4 text-[#F2DDD0]" />
            </div>

            <p className="text-base font-bold leading-snug mb-4">{leaderText}</p>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/10 rounded-2xl p-3.5">
                <div className="flex items-center gap-2">
                  <UserAvatar profile={myProfile} size="xs" variant="dark" />
                  <p className="text-xs text-[#D5CFC4] font-medium truncate">
                    {myProfile?.firstName || 'Tú'}
                  </p>
                </div>
                <p className="text-2xl font-extrabold mt-1">
                  {myAvg !== null ? myAvg.toFixed(1) : '⏸️'}
                </p>
                <p className="text-[11px] text-[#B8B2A7]">
                  {myAvg !== null
                    ? `media · ${myTotal} hábitos`
                    : 'En modo pausa'}
                </p>
              </div>
              <div className="bg-white/10 rounded-2xl p-3.5">
                <div className="flex items-center gap-2">
                  <UserAvatar
                    profile={partnerProfile}
                    firstName={partnerProfile?.firstName || 'Pareja'}
                    size="xs"
                    variant="dark"
                  />
                  <p className="text-xs text-[#D5CFC4] font-medium truncate">
                    {partnerProfile?.firstName || 'Tu pareja'}
                  </p>
                </div>
                <p className="text-2xl font-extrabold mt-1">
                  {!partnerProfile
                    ? '—'
                    : partnerAvg !== null
                    ? partnerAvg.toFixed(1)
                    : '⏸️'}
                </p>
                <p className="text-[11px] text-[#B8B2A7]">
                  {!partnerProfile
                    ? 'Sin enlazar'
                    : partnerAvg !== null
                    ? `media · ${partnerTotal} hábitos`
                    : 'En modo pausa'}
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ==================== VISTA DE MES ==================== */}
      {viewMode === 'month' && (
        <>
          {/* 1. Marcador mensual (últimos 30 días) */}
          <div className="bg-[#1F201D] text-white rounded-[30px] p-5 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C7C2B8] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#F6E6A8]" />
                Resumen de los últimos 30 días
              </span>
              <Trophy className="w-4 h-4 text-[#F2DDD0]" />
            </div>

            <p className="text-base font-bold leading-snug mb-4">
              {monthLeaderText}
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/10 rounded-2xl p-3.5">
                <div className="flex items-center gap-2">
                  <UserAvatar profile={myProfile} size="xs" variant="dark" />
                  <p className="text-xs text-[#D5CFC4] font-medium truncate">
                    {myProfile?.firstName || 'Tú'}
                  </p>
                </div>
                <p className="text-2xl font-extrabold mt-1">
                  {monthStats.myMonthAvg !== null
                    ? monthStats.myMonthAvg.toFixed(1)
                    : '⏸️'}
                </p>
                <p className="text-[11px] text-[#B8B2A7]">
                  {monthStats.myHabitsSum} hábitos · {monthStats.myActiveDays}d activos
                </p>
              </div>
              <div className="bg-white/10 rounded-2xl p-3.5">
                <div className="flex items-center gap-2">
                  <UserAvatar
                    profile={partnerProfile}
                    firstName={partnerProfile?.firstName || 'Pareja'}
                    size="xs"
                    variant="dark"
                  />
                  <p className="text-xs text-[#D5CFC4] font-medium truncate">
                    {partnerProfile?.firstName || 'Tu pareja'}
                  </p>
                </div>
                <p className="text-2xl font-extrabold mt-1">
                  {!partnerProfile
                    ? '—'
                    : monthStats.partnerMonthAvg !== null
                    ? monthStats.partnerMonthAvg.toFixed(1)
                    : '⏸️'}
                </p>
                <p className="text-[11px] text-[#B8B2A7]">
                  {partnerProfile
                    ? `${monthStats.partnerHabitsSum} hábitos · ${monthStats.partnerActiveDays}d activos`
                    : 'Sin enlazar'}
                </p>
              </div>
            </div>
          </div>

          {/* 2. Mapa mensual tipo Heatmap */}
          <div className="bg-white/90 rounded-[28px] p-5 border border-[#EDE7DC]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-extrabold text-[#1F201D] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#5B7A56]" />
                Mapa mensual
              </h3>
              {partnerProfile && (
                <div className="bg-[#FAF7F2] p-0.5 rounded-xl border border-[#EAE3D7] flex text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setHeatmapMode('me')}
                    className={`px-2 py-1 rounded-lg ${
                      heatmapMode === 'me'
                        ? 'bg-[#1F201D] text-white'
                        : 'text-[#7B756C]'
                    }`}
                  >
                    Tú
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeatmapMode('partner')}
                    className={`px-2 py-1 rounded-lg ${
                      heatmapMode === 'partner'
                        ? 'bg-[#1F201D] text-white'
                        : 'text-[#7B756C]'
                    }`}
                  >
                    {partnerProfile.firstName}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeatmapMode('both')}
                    className={`px-2 py-1 rounded-lg ${
                      heatmapMode === 'both'
                        ? 'bg-[#1F201D] text-white'
                        : 'text-[#7B756C]'
                    }`}
                  >
                    Ambos
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-7 gap-1.5 mb-1.5 text-center">
              {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
                <span key={d} className="text-[10px] font-bold text-[#9A948A]">
                  {d}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {heatmapCells.map((cell) => {
                const hasNote = Boolean(cell.myNote || cell.partnerNote);
                const hasPeriod =
                  heatmapMode === 'partner' ? cell.partnerPeriod : cell.myPeriod;
                const cellLook = getHeatmapCellStyle(
                  cell.score,
                  cell.isRestDay,
                  cell.isPausedDay,
                  heatmapMode,
                  cell.isFuture,
                  myChartColor,
                  partnerChartColor
                );
                return (
                  <button
                    key={cell.key}
                    type="button"
                    disabled={cell.isFuture}
                    onClick={() => setSelectedCell(cell)}
                    style={cellLook.style}
                    className={`relative aspect-square rounded-xl flex items-center justify-center text-[10px] font-bold transition-transform active:scale-95 ${cellLook.className} ${
                      cell.isToday ? 'ring-2 ring-[#1F201D] ring-offset-1' : ''
                    } ${
                      cell.isFuture
                        ? 'text-[#CFC8BC]'
                        : cell.score >= 7 && !cell.isRestDay && !cell.isPausedDay
                        ? 'text-white'
                        : 'text-[#524E47]'
                    }`}
                  >
                    {cell.dayNum}
                    {!cell.isFuture && hasPeriod && (
                      <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#D96B98]" />
                    )}
                    {!cell.isFuture && hasNote && (
                      <span className="absolute bottom-1 w-1 h-1 rounded-full bg-[#1F201D]/60" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedCell && !selectedCell.isFuture && (
              <div className="mt-3 bg-[#FAF7F2] border border-[#EAE3D7] rounded-2xl p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#1F201D] capitalize">
                    {formatShortDate(selectedCell.key)}{' '}
                    {selectedCell.myPeriod ? '🌸' : ''}
                  </span>
                  <span className="text-[#5E5951] font-semibold">
                    Tú:{' '}
                    <strong>
                      {selectedCell.myPause
                        ? `Pausa (${selectedCell.myPause.reason}) ⏸️`
                        : selectedCell.myRest
                        ? 'Libre 🏖️'
                        : `${selectedCell.myScore.toFixed(1)}`}
                    </strong>
                    {partnerProfile && (
                      <>
                        {' '}
                        · {partnerProfile.firstName}:{' '}
                        <strong>
                          {selectedCell.partnerPause
                            ? `Pausa (${selectedCell.partnerPause.reason}) ⏸️`
                            : selectedCell.partnerRest
                            ? 'Libre 🏖️'
                            : `${selectedCell.partnerScore.toFixed(1)}`}
                        </strong>
                      </>
                    )}
                  </span>
                </div>
                {selectedCell.myNote && (
                  <p className="text-[11px] text-[#5E5951] italic">
                    📝 Tú: «{selectedCell.myNote}»
                  </p>
                )}
                {selectedCell.partnerNote && partnerProfile && (
                  <p className="text-[11px] text-[#5E5951] italic">
                    📝 {partnerProfile.firstName}: «{selectedCell.partnerNote}»
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between mt-3 text-[10px] font-semibold text-[#8C877E]">
              <span>Azul = pausa · Rosa = regla · Abajo = nota</span>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-[#F3EFE8]" />
                {activeLegendShades.slice(1).map((hex, i) => (
                  <span
                    key={i}
                    className="w-2.5 h-2.5 rounded"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 3. Correlaciones automáticas */}
          <div className="bg-white/90 rounded-[28px] p-5 border border-[#EDE7DC] space-y-2.5">
            <h3 className="text-sm font-extrabold text-[#1F201D] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#8C5374]" />
              Lo que dicen vuestros datos
            </h3>
            <div className="space-y-2">
              {correlations.map((c, i) => (
                <div
                  key={i}
                  className="bg-[#FAF7F2] border border-[#EAE3D7] rounded-2xl p-3 flex items-start gap-2.5 text-xs text-[#3E3B35] leading-relaxed"
                >
                  <span className="text-base leading-none mt-0.5">{c.icon}</span>
                  <p>{c.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Desplegable: Cumplimiento mensual por hábito */}
          <div className="bg-white/90 rounded-[28px] border border-[#EDE7DC] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowMonthHabitsBreakdown((prev) => !prev)}
              className="w-full px-5 py-4 flex items-center justify-between text-left active:bg-[#FAF7F2] transition-colors"
            >
              <div>
                <h3 className="text-sm font-extrabold text-[#1F201D]">
                  Cumplimiento mensual por hábitos
                </h3>
                <p className="text-[11px] text-[#8C877E] mt-0.5">
                  {showMonthHabitsBreakdown
                    ? 'Ocultar desglose de los últimos 30 días'
                    : 'Pulsa para ver el total por hábito (30 días)'}
                </p>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#FAF7F2] border border-[#EAE3D7] flex items-center justify-center text-[#1F201D] shrink-0">
                {showMonthHabitsBreakdown ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </div>
            </button>

            {showMonthHabitsBreakdown && (
              <div className="px-5 pb-5 space-y-2.5 border-t border-[#F0EAE0] pt-3.5">
                {CORE_HABITS.map((h) => {
                  let mine = 0;
                  let theirs = 0;

                  if (h.id === 'eat') {
                    mine = last30Keys.reduce(
                      (acc, k) => acc + getEatProgress(myLogs[k]).ratio,
                      0
                    );
                    theirs = partnerProfile
                      ? last30Keys.reduce(
                          (acc, k) => acc + getEatProgress(partnerLogs[k]).ratio,
                          0
                        )
                      : 0;
                  } else {
                    mine = last30Keys.filter((k) =>
                      isHabitDone(
                        h.id,
                        myLogs[k],
                        myGoals,
                        h.id === 'steps'
                          ? getFineStepsForUserOnDate(fines, myUid, k)
                          : 0
                      )
                    ).length;
                    theirs = partnerProfile
                      ? last30Keys.filter((k) =>
                          isHabitDone(
                            h.id,
                            partnerLogs[k],
                            partnerGoals,
                            h.id === 'steps'
                              ? getFineStepsForUserOnDate(fines, partnerUid, k)
                              : 0
                          )
                        ).length
                      : 0;
                  }

                  const myText = `${formatSmartNumber(mine)} días`;
                  const theirText = `${formatSmartNumber(theirs)} días`;

                  return (
                    <div
                      key={h.id}
                      className="flex items-center justify-between p-3 rounded-2xl"
                      style={{ backgroundColor: h.bg }}
                    >
                      <div>
                        <p className="text-xs font-extrabold text-[#1F201D]">
                          {h.title}
                        </p>
                        <p className="text-[11px] text-[#5B574F]">
                          Tú: <strong>{myText}</strong>
                          {partnerProfile && (
                            <>
                              {' '}
                              · {partnerProfile.firstName}:{' '}
                              <strong>{theirText}</strong>
                            </>
                          )}
                        </p>
                      </div>
                      {partnerProfile && (
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/75 text-[#1F201D]">
                          {mine > theirs + 0.05
                            ? 'Ganas tú'
                            : theirs > mine + 0.05
                            ? `Gana ${partnerProfile.firstName}`
                            : 'Empate'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
