import React, { useState, useEffect, useMemo } from 'react';
import {
  Trophy,
  Flame,
  Pencil,
  Check,
  Calendar,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  getLast7Days,
  getMonthlyHeatmapGrid,
  formatShortDate,
  parseDateKey,
  formatDateKey,
} from '../utils/dates';
import {
  CORE_HABITS,
  calculateDayScore,
  isHabitDone,
  getHabitWeeklyTarget,
  getFineStepsForUserOnDate,
  DEFAULT_GOALS,
} from '../utils/habits';

function getHeatmapCellColor(score, isRestDay, mode, isFuture) {
  if (isFuture) return 'bg-transparent border border-dashed border-[#E6DFD3]';
  if (isRestDay) return 'bg-[#F6E6A8] border border-[#DFC76C]';

  if (mode === 'partner') {
    if (score === 0) return 'bg-[#F3EFE8]';
    if (score < 4) return 'bg-[#F3E2EC]';
    if (score < 7) return 'bg-[#E2B8D0]';
    if (score < 9) return 'bg-[#CE92B4]';
    return 'bg-[#9E5B82]';
  }
  if (mode === 'both') {
    if (score === 0) return 'bg-[#F3EFE8]';
    if (score < 5) return 'bg-[#E9E4D8]';
    if (score < 6) return 'bg-[#D3DFD0]';
    if (score < 8) return 'bg-[#9DC097]';
    return 'bg-[#5B7A56]';
  }
  if (score === 0) return 'bg-[#F3EFE8]';
  if (score < 4) return 'bg-[#E6EFE4]';
  if (score < 7) return 'bg-[#BED4BA]';
  if (score < 9) return 'bg-[#8FB289]';
  return 'bg-[#5B7A56]';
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
  weeklyBet = '',
  streakMinScore = 6,
  sharedStreakInfo,
  todayKey,
  onSaveWeeklyBet,
}) {
  const [viewMode, setViewMode] = useState('week'); // 'week' | 'month'
  const [showHabitsBreakdown, setShowHabitsBreakdown] = useState(false);

  const [editingBet, setEditingBet] = useState(false);
  const [betDraft, setBetDraft] = useState(weeklyBet || '');
  const [heatmapMode, setHeatmapMode] = useState('me'); // 'me' | 'partner' | 'both'
  const [selectedCell, setSelectedCell] = useState(null);

  const days = useMemo(() => getLast7Days(todayKey), [todayKey]);
  const last30Keys = useMemo(() => getLastNDaysKeys(todayKey, 30), [todayKey]);
  const myGoals = myProfile?.goals || DEFAULT_GOALS;
  const partnerGoals = partnerProfile?.goals || DEFAULT_GOALS;

  useEffect(() => {
    setBetDraft(weeklyBet || '');
  }, [weeklyBet]);

  // Datos de los últimos 7 días
  const dailyData = useMemo(
    () =>
      days.map((d) => {
        const myRes = calculateDayScore(myLogs[d.key], myCustomHabits, myGoals, {
          allLogs: myLogs,
          dateKey: d.key,
          fines,
          uid: myUid,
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
              }
            )
          : { score: 0, completed: 0, total: 5, isRestDay: false };
        return {
          ...d,
          myScore: myRes.score,
          myCompleted: myRes.completed,
          myRest: myRes.isRestDay,
          partnerScore: partnerRes.score,
          partnerCompleted: partnerRes.completed,
          partnerRest: partnerRes.isRestDay,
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
      myUid,
      partnerUid,
      partnerProfile,
    ]
  );

  const myTotal = dailyData.reduce((acc, d) => acc + d.myCompleted, 0);
  const partnerTotal = dailyData.reduce((acc, d) => acc + d.partnerCompleted, 0);
  const myAvg =
    dailyData.reduce((acc, d) => acc + d.myScore, 0) / dailyData.length;
  const partnerAvg =
    dailyData.reduce((acc, d) => acc + d.partnerScore, 0) / dailyData.length;

  const leaderText = !partnerProfile
    ? 'Enlaza tu cuenta con tu pareja en Perfil para activar el marcador.'
    : myAvg > partnerAvg + 0.05
    ? `Vas ganando esta semana (media ${myAvg.toFixed(1)} vs ${partnerAvg.toFixed(1)})`
    : partnerAvg > myAvg + 0.05
    ? `${partnerProfile.firstName} va ganando (${partnerAvg.toFixed(1)} vs ${myAvg.toFixed(1)})`
    : myTotal > partnerTotal
    ? `Vas ganando por ${myTotal - partnerTotal} hábitos`
    : partnerTotal > myTotal
    ? `${partnerProfile.firstName} va ganando por ${partnerTotal - myTotal} hábitos`
    : '¡Empate técnico esta semana!';

  // Datos de los últimos 30 días (Vista de Mes)
  const monthStats = useMemo(() => {
    let myScoreSum = 0;
    let myHabitsSum = 0;
    let myActiveDays = 0;
    let partnerScoreSum = 0;
    let partnerHabitsSum = 0;
    let partnerActiveDays = 0;

    for (const k of last30Keys) {
      const myRes = calculateDayScore(myLogs[k], myCustomHabits, myGoals, {
        allLogs: myLogs,
        dateKey: k,
        fines,
        uid: myUid,
      });
      myScoreSum += myRes.score;
      myHabitsSum += myRes.completed;
      if (myRes.score > 0 || myRes.isRestDay) myActiveDays += 1;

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
          }
        );
        partnerScoreSum += pRes.score;
        partnerHabitsSum += pRes.completed;
        if (pRes.score > 0 || pRes.isRestDay) partnerActiveDays += 1;
      }
    }

    const myMonthAvg = myScoreSum / last30Keys.length;
    const partnerMonthAvg = partnerScoreSum / last30Keys.length;

    return {
      myMonthAvg,
      myHabitsSum,
      myActiveDays,
      partnerMonthAvg,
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
    myUid,
    partnerUid,
    partnerProfile,
  ]);

  const monthLeaderText = !partnerProfile
    ? 'Resumen de tus últimos 30 días de constancia.'
    : monthStats.myMonthAvg > monthStats.partnerMonthAvg + 0.05
    ? `Lideras el mes (media ${monthStats.myMonthAvg.toFixed(1)} vs ${monthStats.partnerMonthAvg.toFixed(1)})`
    : monthStats.partnerMonthAvg > monthStats.myMonthAvg + 0.05
    ? `${partnerProfile.firstName} lidera el mes (${monthStats.partnerMonthAvg.toFixed(1)} vs ${monthStats.myMonthAvg.toFixed(1)})`
    : '¡Empate total en los últimos 30 días!';

  const handleSaveBet = async (e) => {
    e.preventDefault();
    await onSaveWeeklyBet(betDraft.trim());
    setEditingBet(false);
  };

  // Heatmap mensual (5 semanas, Lunes a Domingo)
  const heatmapCells = useMemo(
    () =>
      getMonthlyHeatmapGrid(todayKey, 5).map((cell) => {
        if (cell.isFuture) return { ...cell, score: 0, isRestDay: false };
        const myRes = calculateDayScore(myLogs[cell.key], myCustomHabits, myGoals, {
          allLogs: myLogs,
          dateKey: cell.key,
          fines,
          uid: myUid,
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
              }
            )
          : { score: 0, completed: 0, isRestDay: false };

        let score = myRes.score;
        let isRestDay = myRes.isRestDay;
        if (heatmapMode === 'partner') {
          score = partnerRes.score;
          isRestDay = partnerRes.isRestDay;
        } else if (heatmapMode === 'both') {
          score = partnerProfile
            ? Math.min(myRes.score, partnerRes.score)
            : myRes.score;
          isRestDay = myRes.isRestDay && partnerRes.isRestDay;
        }

        return {
          ...cell,
          score,
          isRestDay,
          myScore: myRes.score,
          myRest: myRes.isRestDay,
          partnerScore: partnerRes.score,
          partnerRest: partnerRes.isRestDay,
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
      myUid,
      partnerUid,
      partnerProfile,
      heatmapMode,
    ]
  );

  const streak = sharedStreakInfo?.streak || 0;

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
          {/* 1. Apuesta / Premio semanal editable */}
          {partnerProfile && (
            <div className="bg-[#F6E6A8]/75 rounded-[28px] p-4 border border-[#E7D382]">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6017] flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  Esta semana jugamos por
                </span>
                {!editingBet && (
                  <button
                    type="button"
                    onClick={() => setEditingBet(true)}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/80 text-[#1F201D] flex items-center gap-1"
                  >
                    <Pencil className="w-3 h-3" />
                    Editar
                  </button>
                )}
              </div>

              {editingBet ? (
                <form onSubmit={handleSaveBet} className="flex gap-2 mt-2">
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
                    'Sin apuesta todavía — pulsa Editar y poned un premio 🏆'}
                </p>
              )}
            </div>
          )}

          {/* 2. Racha compartida */}
          {partnerProfile && (
            <div className="bg-white/90 rounded-[28px] p-4 border border-[#EDE7DC] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#F2DDD0] flex flex-col items-center justify-center shrink-0">
                  <Flame className="w-5 h-5 text-[#B5542B]" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C877E]">
                    Racha compartida (≥ {streakMinScore}/10)
                  </p>
                  <p className="text-lg font-extrabold text-[#1F201D] leading-tight">
                    {streak} {streak === 1 ? 'día seguido' : 'días seguidos'}
                  </p>
                  <p className="text-[11px] text-[#6F6A61] mt-0.5">
                    {sharedStreakInfo?.bothDoneToday
                      ? '¡Hoy los dos habéis asegurado la racha! 🔥'
                      : !sharedStreakInfo?.myPassToday &&
                        !sharedStreakInfo?.partnerPassToday
                      ? 'Os toca a los dos llegar hoy para no romperla'
                      : !sharedStreakInfo?.myPassToday
                      ? `${partnerProfile.firstName} ya cumple hoy · ¡te toca a ti!`
                      : `Tú ya cumples hoy · falta ${partnerProfile.firstName}`}
                  </p>
                </div>
              </div>
              <ShieldCheck
                className={`w-6 h-6 shrink-0 ${
                  sharedStreakInfo?.bothDoneToday
                    ? 'text-[#5B7A56]'
                    : 'text-[#D3CBC0]'
                }`}
              />
            </div>
          )}

          {/* 3. Marcador del pique semanal */}
          <div className="bg-[#1F201D] text-white rounded-[30px] p-5 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C7C2B8] flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#F6E6A8]" />
                Pique de los últimos 7 días
              </span>
              <Flame className="w-4 h-4 text-[#F2DDD0]" />
            </div>

            <p className="text-base font-bold leading-snug mb-4">{leaderText}</p>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/10 rounded-2xl p-3.5">
                <p className="text-xs text-[#D5CFC4] font-medium">
                  {myProfile?.firstName || 'Tú'}
                </p>
                <p className="text-2xl font-extrabold mt-0.5">{myAvg.toFixed(1)}</p>
                <p className="text-[11px] text-[#B8B2A7]">
                  media · {myTotal} hábitos
                </p>
              </div>
              <div className="bg-white/10 rounded-2xl p-3.5">
                <p className="text-xs text-[#D5CFC4] font-medium">
                  {partnerProfile?.firstName || 'Tu pareja'}
                </p>
                <p className="text-2xl font-extrabold mt-0.5">
                  {partnerProfile ? partnerAvg.toFixed(1) : '—'}
                </p>
                <p className="text-[11px] text-[#B8B2A7]">
                  {partnerProfile
                    ? `media · ${partnerTotal} hábitos`
                    : 'Sin enlazar'}
                </p>
              </div>
            </div>
          </div>

          {/* 4. Gráfica comparativa de 7 días */}
          <div className="bg-white/90 rounded-[28px] p-5 border border-[#EDE7DC]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-extrabold text-[#1F201D]">
                Evolución diaria (0–10)
              </h3>
              <div className="flex items-center gap-3 text-[11px] font-semibold">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#8FB289]" />
                  Tú
                </span>
                {partnerProfile && (
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#CE92B4]" />
                    {partnerProfile.firstName}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-36 pt-2">
              {dailyData.map((d) => (
                <div
                  key={d.key}
                  className="flex flex-col items-center h-full justify-end"
                >
                  <div className="w-full flex items-end justify-center gap-1 h-24">
                    <div
                      className={`w-2.5 rounded-full transition-all duration-500 ${
                        d.myRest ? 'bg-[#EAD07A]' : 'bg-[#8FB289]'
                      }`}
                      style={{ height: `${Math.max(8, (d.myScore / 10) * 100)}%` }}
                      title={`Tú: ${d.myRest ? 'Día libre' : d.myScore}`}
                    />
                    {partnerProfile && (
                      <div
                        className={`w-2.5 rounded-full transition-all duration-500 ${
                          d.partnerRest ? 'bg-[#EAD07A]' : 'bg-[#CE92B4]'
                        }`}
                        style={{
                          height: `${Math.max(8, (d.partnerScore / 10) * 100)}%`,
                        }}
                        title={`${partnerProfile.firstName}: ${
                          d.partnerRest ? 'Día libre' : d.partnerScore
                        }`}
                      />
                    )}
                  </div>
                  <span
                    className={`text-[11px] mt-2 font-semibold ${
                      d.isToday ? 'text-[#1F201D] font-extrabold' : 'text-[#8C877E]'
                    }`}
                  >
                    {d.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 5. Desplegable: Cumplimiento semanal por hábito */}
          <div className="bg-white/90 rounded-[28px] border border-[#EDE7DC] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowHabitsBreakdown((prev) => !prev)}
              className="w-full px-5 py-4 flex items-center justify-between text-left active:bg-[#FAF7F2] transition-colors"
            >
              <div>
                <h3 className="text-sm font-extrabold text-[#1F201D]">
                  Cumplimiento por hábitos
                </h3>
                <p className="text-[11px] text-[#8C877E] mt-0.5">
                  {showHabitsBreakdown
                    ? 'Ocultar desglose semanal'
                    : 'Pulsa para ver el detalle de los 5 hábitos'}
                </p>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#FAF7F2] border border-[#EAE3D7] flex items-center justify-center text-[#1F201D] shrink-0">
                {showHabitsBreakdown ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </div>
            </button>

            {showHabitsBreakdown && (
              <div className="px-5 pb-5 space-y-2.5 border-t border-[#F0EAE0] pt-3.5">
                {CORE_HABITS.map((h) => {
                  const myTarget = getHabitWeeklyTarget(h, myGoals);
                  const partnerTarget = getHabitWeeklyTarget(h, partnerGoals);
                  const mine = days.filter((d) =>
                    isHabitDone(
                      h.id,
                      myLogs[d.key],
                      myGoals,
                      h.id === 'steps'
                        ? getFineStepsForUserOnDate(fines, myUid, d.key)
                        : 0
                    )
                  ).length;
                  const theirs = partnerProfile
                    ? days.filter((d) =>
                        isHabitDone(
                          h.id,
                          partnerLogs[d.key],
                          partnerGoals,
                          h.id === 'steps'
                            ? getFineStepsForUserOnDate(fines, partnerUid, d.key)
                            : 0
                        )
                      ).length
                    : 0;

                  const myRatio = mine / myTarget;
                  const theirRatio = theirs / partnerTarget;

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
                          Tú: <strong>{mine}/{myTarget}</strong>
                          {partnerProfile && (
                            <>
                              {' '}
                              · {partnerProfile.firstName}:{' '}
                              <strong>{theirs}/{partnerTarget}</strong>
                            </>
                          )}
                        </p>
                      </div>
                      {partnerProfile && (
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/75 text-[#1F201D]">
                          {myRatio > theirRatio
                            ? 'Ganas tú'
                            : theirRatio > myRatio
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
                <p className="text-xs text-[#D5CFC4] font-medium">
                  {myProfile?.firstName || 'Tú'}
                </p>
                <p className="text-2xl font-extrabold mt-0.5">
                  {monthStats.myMonthAvg.toFixed(1)}
                </p>
                <p className="text-[11px] text-[#B8B2A7]">
                  {monthStats.myHabitsSum} hábitos · {monthStats.myActiveDays}d activos
                </p>
              </div>
              <div className="bg-white/10 rounded-2xl p-3.5">
                <p className="text-xs text-[#D5CFC4] font-medium">
                  {partnerProfile?.firstName || 'Tu pareja'}
                </p>
                <p className="text-2xl font-extrabold mt-0.5">
                  {partnerProfile ? monthStats.partnerMonthAvg.toFixed(1) : '—'}
                </p>
                <p className="text-[11px] text-[#B8B2A7]">
                  {partnerProfile
                    ? `${monthStats.partnerHabitsSum} hábitos · ${monthStats.partnerActiveDays}d activos`
                    : 'Sin enlazar'}
                </p>
              </div>
            </div>
          </div>

          {/* 2. Mapa mensual tipo Heatmap (estilo GitHub) */}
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
              {heatmapCells.map((cell) => (
                <button
                  key={cell.key}
                  type="button"
                  disabled={cell.isFuture}
                  onClick={() => setSelectedCell(cell)}
                  className={`aspect-square rounded-xl flex items-center justify-center text-[10px] font-bold transition-transform active:scale-95 ${getHeatmapCellColor(
                    cell.score,
                    cell.isRestDay,
                    heatmapMode,
                    cell.isFuture
                  )} ${
                    cell.isToday ? 'ring-2 ring-[#1F201D] ring-offset-1' : ''
                  } ${
                    cell.isFuture
                      ? 'text-[#CFC8BC]'
                      : cell.score >= 7 && !cell.isRestDay
                      ? 'text-white'
                      : 'text-[#524E47]'
                  }`}
                >
                  {cell.dayNum}
                </button>
              ))}
            </div>

            {selectedCell && !selectedCell.isFuture && (
              <div className="mt-3 bg-[#FAF7F2] border border-[#EAE3D7] rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="font-bold text-[#1F201D] capitalize">
                  {formatShortDate(selectedCell.key)}
                </span>
                <span className="text-[#5E5951] font-semibold">
                  Tú:{' '}
                  <strong>
                    {selectedCell.myRest
                      ? 'Libre 🏖️'
                      : `${selectedCell.myScore.toFixed(1)}`}
                  </strong>
                  {partnerProfile && (
                    <>
                      {' '}
                      · {partnerProfile.firstName}:{' '}
                      <strong>
                        {selectedCell.partnerRest
                          ? 'Libre 🏖️'
                          : `${selectedCell.partnerScore.toFixed(1)}`}
                      </strong>
                    </>
                  )}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between mt-3 text-[10px] font-semibold text-[#8C877E]">
              <span>Pulsa un día para ver detalle</span>
              <div className="flex items-center gap-1">
                <span>Menos</span>
                <span className="w-2.5 h-2.5 rounded bg-[#F3EFE8]" />
                <span className="w-2.5 h-2.5 rounded bg-[#BED4BA]" />
                <span className="w-2.5 h-2.5 rounded bg-[#8FB289]" />
                <span className="w-2.5 h-2.5 rounded bg-[#5B7A56]" />
                <span>Más</span>
              </div>
            </div>
          </div>

          {/* 3. Desplegable: Cumplimiento mensual por hábito */}
          <div className="bg-white/90 rounded-[28px] border border-[#EDE7DC] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowHabitsBreakdown((prev) => !prev)}
              className="w-full px-5 py-4 flex items-center justify-between text-left active:bg-[#FAF7F2] transition-colors"
            >
              <div>
                <h3 className="text-sm font-extrabold text-[#1F201D]">
                  Cumplimiento mensual por hábitos
                </h3>
                <p className="text-[11px] text-[#8C877E] mt-0.5">
                  {showHabitsBreakdown
                    ? 'Ocultar desglose de los últimos 30 días'
                    : 'Pulsa para ver el total por hábito (30 días)'}
                </p>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#FAF7F2] border border-[#EAE3D7] flex items-center justify-center text-[#1F201D] shrink-0">
                {showHabitsBreakdown ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </div>
            </button>

            {showHabitsBreakdown && (
              <div className="px-5 pb-5 space-y-2.5 border-t border-[#F0EAE0] pt-3.5">
                {CORE_HABITS.map((h) => {
                  const mine = last30Keys.filter((k) =>
                    isHabitDone(
                      h.id,
                      myLogs[k],
                      myGoals,
                      h.id === 'steps'
                        ? getFineStepsForUserOnDate(fines, myUid, k)
                        : 0
                    )
                  ).length;
                  const theirs = partnerProfile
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
                          Tú: <strong>{mine} días</strong>
                          {partnerProfile && (
                            <>
                              {' '}
                              · {partnerProfile.firstName}:{' '}
                              <strong>{theirs} días</strong>
                            </>
                          )}
                        </p>
                      </div>
                      {partnerProfile && (
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/75 text-[#1F201D]">
                          {mine > theirs
                            ? 'Ganas tú'
                            : theirs > mine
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
