import React, { useMemo, useState } from 'react';
import {
  Trophy,
  Lock,
  Check,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Calendar,
  BarChart3,
  Palette,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import {
  CORE_HABITS,
  DEFAULT_GOALS,
  PLAYER_COLORS,
  resolveCoupleChartColors,
  calculateDayScore,
  getMoodMeta,
  getEatProgress,
  isHabitDone,
  getFineStepsForUserOnDate,
  computeAutoCorrelations,
} from '../utils/habits';
import {
  getWeekKeysForDate,
  getDaysAgoKey,
  parseDateKey,
  formatShortDate,
  getMonthCalendarCells,
  formatMonthTitle,
} from '../utils/dates';
import UserAvatar from './UserAvatar';

const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export default function WeeklyView({
  myProfile,
  partnerProfile,
  myUid,
  partnerUid,
  myLogs = {},
  partnerLogs = {},
  myCustomHabits = [],
  partnerCustomHabits = [],
  fines = [],
  flashChallenges = [],
  betJar = [],
  weeklyBet = '',
  weeklyBetAcceptedBy = [],
  isWeeklyBetLocked = false,
  todayKey,
  onSaveWeeklyBet,
  onAcceptWeeklyBet,
  onToggleChallengeDone,
  onOpenWrapped,
  onSaveChartColor,
}) {
  const [viewMode, setViewMode] = useState('week'); // 'week' | 'month'
  const [editingBet, setEditingBet] = useState(false);
  const [betDraft, setBetDraft] = useState(weeklyBet || '');
  const [jarOpen, setJarOpen] = useState(false);
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);

  const [monthPlayer, setMonthPlayer] = useState('me'); // 'me' | 'partner'
  const todayDateObj = useMemo(() => parseDateKey(todayKey), [todayKey]);
  const [monthCursor, setMonthCursor] = useState(() => ({
    year: todayDateObj.getFullYear(),
    month: todayDateObj.getMonth(),
  }));
  const [selectedDayKey, setSelectedDayKey] = useState(todayKey);

  const myGoals = myProfile?.goals || DEFAULT_GOALS;
  const partnerGoals = partnerProfile?.goals || DEFAULT_GOALS;
  const myName = myProfile?.firstName || 'Tú';
  const partnerName = partnerProfile?.firstName || 'Pareja';

  const { myColor, partnerColor } = useMemo(
    () => resolveCoupleChartColors(myProfile, partnerProfile),
    [myProfile, partnerProfile]
  );

  const weekKeys = useMemo(() => getWeekKeysForDate(todayKey), [todayKey]);
  const last30Keys = useMemo(() => {
    const arr = [];
    for (let i = 29; i >= 0; i -= 1) {
      arr.push(getDaysAgoKey(i, todayKey));
    }
    return arr;
  }, [todayKey]);

  const computeScoreForDay = (who, dateKey) => {
    if (who === 'me') {
      return calculateDayScore(myLogs[dateKey], myCustomHabits, myGoals, {
        allLogs: myLogs,
        dateKey,
        fines,
        uid: myUid,
        partnerLog: partnerLogs[dateKey],
        partnerGoals,
        flashChallenges,
      });
    }
    return calculateDayScore(
      partnerLogs[dateKey],
      partnerCustomHabits,
      partnerGoals,
      {
        allLogs: partnerLogs,
        dateKey,
        fines,
        uid: partnerUid,
        partnerLog: myLogs[dateKey],
        partnerGoals: myGoals,
        flashChallenges,
      }
    );
  };

  // Datos de la semana (7 días)
  const weekSeries = useMemo(() => {
    return weekKeys.map((k, idx) => {
      const isFuture = k > todayKey;
      const myRes = isFuture ? { score: 0 } : computeScoreForDay('me', k);
      const partnerRes =
        isFuture || !partnerProfile
          ? { score: 0 }
          : computeScoreForDay('partner', k);
      return {
        dateKey: k,
        label: WEEKDAY_SHORT[idx],
        isToday: k === todayKey,
        isFuture,
        myScore: myRes.score,
        partnerScore: partnerRes.score,
      };
    });
  }, [
    weekKeys,
    todayKey,
    myLogs,
    partnerLogs,
    myCustomHabits,
    partnerCustomHabits,
    myGoals,
    partnerGoals,
    fines,
    flashChallenges,
    myUid,
    partnerUid,
    partnerProfile,
  ]);

  const weekElapsedDays = useMemo(
    () => Math.max(1, weekKeys.filter((k) => k <= todayKey).length),
    [weekKeys, todayKey]
  );

  const weekMyAvg = useMemo(() => {
    const sum = weekSeries
      .filter((d) => !d.isFuture)
      .reduce((acc, d) => acc + d.myScore, 0);
    return sum / weekElapsedDays;
  }, [weekSeries, weekElapsedDays]);

  const weekPartnerAvg = useMemo(() => {
    if (!partnerProfile) return 0;
    const sum = weekSeries
      .filter((d) => !d.isFuture)
      .reduce((acc, d) => acc + d.partnerScore, 0);
    return sum / weekElapsedDays;
  }, [weekSeries, weekElapsedDays, partnerProfile]);

  // Datos de 30 días
  const month30Avgs = useMemo(() => {
    let mySum = 0;
    let partnerSum = 0;
    for (const k of last30Keys) {
      mySum += computeScoreForDay('me', k).score;
      if (partnerProfile) {
        partnerSum += computeScoreForDay('partner', k).score;
      }
    }
    return {
      myAvg: mySum / last30Keys.length,
      partnerAvg: partnerProfile ? partnerSum / last30Keys.length : 0,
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
    myUid,
    partnerUid,
    partnerProfile,
  ]);

  const displayMyAvg = viewMode === 'week' ? weekMyAvg : month30Avgs.myAvg;
  const displayPartnerAvg =
    viewMode === 'week' ? weekPartnerAvg : month30Avgs.partnerAvg;

  // Mapa mensual
  const monthCells = useMemo(
    () => getMonthCalendarCells(monthCursor.year, monthCursor.month),
    [monthCursor]
  );

  const activeHeatmapPlayer =
    monthPlayer === 'partner' && partnerProfile ? 'partner' : 'me';
  const activeHeatmapColor =
    activeHeatmapPlayer === 'partner' ? partnerColor : myColor;
  const activeHeatmapLogs =
    activeHeatmapPlayer === 'partner' ? partnerLogs : myLogs;

  const getHeatmapCellColor = (score, hasData, palette) => {
    if (!hasData || score <= 0) return '#F2EDE4';
    if (score < 3.5) return palette[0];
    if (score < 6.5) return palette[1];
    if (score < 8.5) return palette[2];
    return palette[3];
  };

  const selectedDayInfo = useMemo(() => {
    if (!selectedDayKey) return null;
    const log = activeHeatmapLogs[selectedDayKey] || null;
    const scoreObj = computeScoreForDay(activeHeatmapPlayer, selectedDayKey);
    const moodMeta = getMoodMeta(log?.mood);
    return {
      dateKey: selectedDayKey,
      log,
      scoreObj,
      moodMeta,
    };
  }, [
    selectedDayKey,
    activeHeatmapLogs,
    activeHeatmapPlayer,
    myLogs,
    partnerLogs,
    myCustomHabits,
    partnerCustomHabits,
    myGoals,
    partnerGoals,
    fines,
    flashChallenges,
  ]);

  // Correlaciones automáticas
  const correlations = useMemo(
    () =>
      computeAutoCorrelations({
        myLogs,
        partnerLogs,
        myGoals,
        partnerGoals,
        myCustomHabits,
        partnerCustomHabits,
        partnerName,
      }),
    [
      myLogs,
      partnerLogs,
      myGoals,
      partnerGoals,
      myCustomHabits,
      partnerCustomHabits,
      partnerName,
    ]
  );

  // Desglose por hábitos (semana o 30 días)
  const breakdownKeys = viewMode === 'week' ? weekKeys.filter((k) => k <= todayKey) : last30Keys;
  const breakdownHabits = useMemo(() => {
    const sharedOnly = myCustomHabits.filter((h) => h.shared);
    return [...CORE_HABITS, ...sharedOnly];
  }, [myCustomHabits]);

  const habitBreakdownRows = useMemo(() => {
    return breakdownHabits.map((habit) => {
      let myCount = 0;
      let partnerCount = 0;
      for (const k of breakdownKeys) {
        const myFine = habit.id === 'steps' ? getFineStepsForUserOnDate(fines, myUid, k) : 0;
        if (habit.id === 'eat') {
          myCount += getEatProgress(myLogs[k]).ratio;
        } else if (isHabitDone(habit.id, myLogs[k], myGoals, myFine)) {
          myCount += 1;
        }
        if (partnerProfile) {
          const pFine =
            habit.id === 'steps'
              ? getFineStepsForUserOnDate(fines, partnerUid, k)
              : 0;
          if (habit.id === 'eat') {
            partnerCount += getEatProgress(partnerLogs[k]).ratio;
          } else if (isHabitDone(habit.id, partnerLogs[k], partnerGoals, pFine)) {
            partnerCount += 1;
          }
        }
      }
      return {
        habit,
        myCount: Math.round(myCount * 10) / 10,
        partnerCount: Math.round(partnerCount * 10) / 10,
        totalDays: breakdownKeys.length,
      };
    });
  }, [
    breakdownHabits,
    breakdownKeys,
    myLogs,
    partnerLogs,
    myGoals,
    partnerGoals,
    fines,
    myUid,
    partnerUid,
    partnerProfile,
  ]);

  const iAcceptedBet = Boolean(myUid && weeklyBetAcceptedBy.includes(myUid));
  const partnerAcceptedBet = Boolean(
    partnerUid && weeklyBetAcceptedBy.includes(partnerUid)
  );

  const handleSubmitBet = async (e) => {
    e.preventDefault();
    await onSaveWeeklyBet(betDraft.trim());
    setEditingBet(false);
  };

  const handleShiftMonth = (delta) => {
    setMonthCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const renderColorPickerStrip = () => (
    <div className="mt-2.5 p-3 rounded-2xl bg-[#FAF7F2] border border-[#EDE7DC] space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-extrabold text-[#1F201D] flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5 text-[#5E5951]" />
          Tu color en gráficas y mapa
        </span>
        <span className="text-[10px] font-bold text-[#7B756C]">
          {myColor.name}
        </span>
      </div>

      <div className="grid grid-cols-6 gap-2">
        {PLAYER_COLORS.map((color) => {
          const isMine = myColor.id === color.id;
          const isPartner = Boolean(partnerProfile && partnerColor.id === color.id);
          return (
            <button
              key={color.id}
              type="button"
              disabled={isPartner}
              onClick={() => {
                if (isPartner) return;
                onSaveChartColor?.(color.id);
                setShowColorPicker(false);
              }}
              title={
                isPartner
                  ? `${color.name} (en uso por ${partnerName})`
                  : color.name
              }
              className={`relative flex flex-col items-center gap-1 py-1.5 rounded-xl transition-all ${
                isPartner
                  ? 'opacity-40 cursor-not-allowed'
                  : 'active:scale-95 hover:bg-white/70'
              }`}
            >
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-transform ${
                  isMine
                    ? 'scale-110 border-[#1F201D] shadow-sm'
                    : isPartner
                    ? 'border-dashed border-[#8C877E]'
                    : 'border-black/10'
                }`}
                style={{ backgroundColor: color.bar }}
              >
                {isMine && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                {isPartner && <Lock className="w-3 h-3 text-white" />}
              </span>
              <span className="text-[9px] font-bold text-[#5E5951] truncate max-w-full">
                {isPartner ? partnerName.slice(0, 6) : color.name}
              </span>
            </button>
          );
        })}
      </div>

      {partnerProfile && (
        <p className="text-[10px] text-[#8C877E]">
          El color «{partnerColor.name}» está en uso por {partnerName} para evitar confusiones en las barras.
        </p>
      )}
    </div>
  );

  return (
    <div className="space-y-4 pb-28">
      {/* Selector Vista de semana / Vista de mes */}
      <div className="bg-white/90 p-1.5 rounded-2xl border border-[#EDE7DC] grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setViewMode('week')}
          className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
            viewMode === 'week'
              ? 'bg-[#1F201D] text-white'
              : 'text-[#6F6A61]'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Vista de semana
        </button>
        <button
          type="button"
          onClick={() => setViewMode('month')}
          className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
            viewMode === 'month'
              ? 'bg-[#1F201D] text-white'
              : 'text-[#6F6A61]'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Vista de mes
        </button>
      </div>

      {/* Tarjeta ESTA SEMANA (Reto bloqueable) */}
      {partnerProfile && (
        <div className="bg-[#FAF0C8]/65 rounded-[28px] p-4 border border-[#E9D793] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-[#8E7324]" />
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A6017]">
                ESTA SEMANA
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {isWeeklyBetLocked && (
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-white/85 text-[#4A6B46]">
                  <Lock className="w-2.5 h-2.5" />
                  Bloqueado hasta el lunes
                </span>
              )}
              <button
                type="button"
                onClick={onOpenWrapped}
                className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-white/85 text-[#1F201D]"
              >
                Resumen 🏆
              </button>
            </div>
          </div>

          {editingBet && !isWeeklyBetLocked ? (
            <form onSubmit={handleSubmitBet} className="space-y-2">
              <input
                type="text"
                maxLength={80}
                value={betDraft}
                onChange={(e) => setBetDraft(e.target.value)}
                placeholder="Ej. Quien pierda paga la cena 🍕"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#DFC76C] text-xs font-bold"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBetDraft(weeklyBet || '');
                    setEditingBet(false);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white/80 text-[#6F6A61] text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-[#1F201D] text-white text-xs font-bold"
                >
                  Proponer reto
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-2.5">
              <p className="text-sm font-extrabold text-[#1F201D] leading-snug">
                {weeklyBet || 'Sin reto propuesto todavía'}
              </p>

              {!isWeeklyBetLocked && (
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#6F5C22]">
                    <span>
                      {iAcceptedBet ? '✓ Tú' : '○ Tú'} ·{' '}
                      {partnerAcceptedBet ? `✓ ${partnerName}` : `○ ${partnerName}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setBetDraft(weeklyBet || '');
                        setEditingBet(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/85 text-[#5E5951] text-[11px] font-bold"
                    >
                      Cambiar
                    </button>
                    {weeklyBet?.trim() && !iAcceptedBet && (
                      <button
                        type="button"
                        onClick={onAcceptWeeklyBet}
                        className="px-3.5 py-1.5 rounded-xl bg-[#1F201D] text-white text-[11px] font-bold flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" />
                        Aceptar reto
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Desplegable RETOS por cumplir */}
      {partnerProfile && betJar.length > 0 && (
        <div className="bg-white/95 rounded-[26px] border border-[#EDE7DC] overflow-hidden">
          <button
            type="button"
            onClick={() => setJarOpen((v) => !v)}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-[#1F201D]">
                RETOS por cumplir
              </span>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#FAF0C8] text-[#7A6017]">
                {betJar.length}
              </span>
            </div>
            {jarOpen ? (
              <ChevronUp className="w-4 h-4 text-[#6F6A61]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#6F6A61]" />
            )}
          </button>

          {jarOpen && (
            <div className="px-4 pb-4 space-y-2 border-t border-[#F0EAE0] pt-3">
              {betJar.map((item) => {
                const confirmedBy = Array.isArray(item.confirmedBy)
                  ? item.confirmedBy
                  : [];
                const iConfirmed = Boolean(myUid && confirmedBy.includes(myUid));
                return (
                  <div
                    key={item.id}
                    className="bg-[#FAF7F2] rounded-2xl p-3 border border-[#EDE7DC] flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#1F201D] leading-snug">
                        {item.prize}
                      </p>
                      <p className="text-[10px] font-semibold text-[#7B756C] mt-0.5">
                        Ganó {item.winnerName} · {item.weekLabel}
                        {confirmedBy.length === 1 ? ' · 1/2 confirmaciones' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleChallengeDone(item.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 flex items-center gap-1 ${
                        iConfirmed
                          ? 'bg-[#E6EFE3] text-[#3D6A37]'
                          : 'bg-[#1F201D] text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {iConfirmed ? 'Confirmado' : 'Cumplido'}
                    </button>
                  </div>
                );
              })}
              <p className="text-[10px] text-[#8C877E] px-1">
                Cuando confirméis los dos que se ha cumplido, el reto se elimina automáticamente.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Marcador del pique (7d / 30d) con UserAvatar */}
      <div className="bg-white/95 rounded-[28px] p-4 border border-[#EDE7DC] space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#8C877E]">
            Marcador ({viewMode === 'week' ? 'esta semana' : 'últimos 30 días'})
          </h3>
          {partnerProfile && (
            <span className="text-[11px] font-extrabold text-[#1F201D]">
              {Math.abs(displayMyAvg - displayPartnerAvg) < 0.05
                ? 'Empate 🤝'
                : displayMyAvg > displayPartnerAvg
                ? `Vas ganando (+${(displayMyAvg - displayPartnerAvg).toFixed(1)})`
                : `Gana ${partnerName} (+${(displayPartnerAvg - displayMyAvg).toFixed(1)})`}
            </span>
          )}
        </div>

        <div className={`grid gap-2.5 ${partnerProfile ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <div className="rounded-2xl p-3 border border-[#EDE7DC] bg-[#FAF7F2] flex items-center gap-3">
            <UserAvatar profile={myProfile} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: myColor.bar }}
                />
                <p className="text-xs font-extrabold text-[#1F201D] truncate">
                  {myName}
                </p>
              </div>
              <p className="text-xl font-extrabold text-[#1F201D] leading-tight mt-0.5">
                {displayMyAvg.toFixed(1)}
                <span className="text-[10px] font-bold text-[#8C877E]"> /10</span>
              </p>
            </div>
          </div>

          {partnerProfile && (
            <div className="rounded-2xl p-3 border border-[#EDE7DC] bg-[#FAF7F2] flex items-center gap-3">
              <UserAvatar profile={partnerProfile} size="md" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: partnerColor.bar }}
                  />
                  <p className="text-xs font-extrabold text-[#1F201D] truncate">
                    {partnerName}
                  </p>
                </div>
                <p className="text-xl font-extrabold text-[#1F201D] leading-tight mt-0.5">
                  {displayPartnerAvg.toFixed(1)}
                  <span className="text-[10px] font-bold text-[#8C877E]"> /10</span>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* VISTA DE SEMANA: Gráfica de barras 7 días + selector de color */}
      {viewMode === 'week' && (
        <div className="bg-white/95 rounded-[28px] p-4 border border-[#EDE7DC]">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-sm font-extrabold text-[#1F201D]">
              Evolución diaria (0–10)
            </h3>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowColorPicker((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] text-[11px] font-extrabold text-[#1F201D] active:scale-95 transition-transform"
                title="Cambiar tu color en las gráficas"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: myColor.bar }}
                />
                <span>Tú</span>
                <Palette className="w-3 h-3 text-[#8C877E]" />
              </button>

              {partnerProfile && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#EDE7DC] text-[11px] font-bold text-[#5E5951]">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: partnerColor.bar }}
                  />
                  {partnerName}
                </span>
              )}
            </div>
          </div>

          {showColorPicker && renderColorPickerStrip()}

          {/* Barras 7 días */}
          <div className="mt-5 grid grid-cols-7 gap-2 items-end h-40 pt-4">
            {weekSeries.map((day) => {
              const myH = Math.min(100, Math.round((day.myScore / 10) * 100));
              const partnerH = Math.min(
                100,
                Math.round((day.partnerScore / 10) * 100)
              );
              return (
                <div
                  key={day.dateKey}
                  className="flex flex-col items-center h-full justify-end gap-1.5"
                >
                  <div className="w-full flex-1 flex items-end justify-center gap-1">
                    <div className="w-3.5 h-full bg-[#F4EFE6] rounded-full flex items-end overflow-hidden">
                      {!day.isFuture && (
                        <div
                          className="w-full rounded-full transition-all duration-500"
                          style={{
                            height: `${Math.max(day.myScore > 0 ? 8 : 0, myH)}%`,
                            backgroundColor: myColor.bar,
                          }}
                          title={`${myName}: ${day.myScore.toFixed(1)}`}
                        />
                      )}
                    </div>
                    {partnerProfile && (
                      <div className="w-3.5 h-full bg-[#F4EFE6] rounded-full flex items-end overflow-hidden">
                        {!day.isFuture && (
                          <div
                            className="w-full rounded-full transition-all duration-500"
                            style={{
                              height: `${Math.max(
                                day.partnerScore > 0 ? 8 : 0,
                                partnerH
                              )}%`,
                              backgroundColor: partnerColor.bar,
                            }}
                            title={`${partnerName}: ${day.partnerScore.toFixed(1)}`}
                          />
                        )}
                      </div>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                      day.isToday
                        ? 'bg-[#1F201D] text-white'
                        : 'text-[#8C877E]'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VISTA DE MES: Mapa mensual tipo GitHub */}
      {viewMode === 'month' && (
        <div className="bg-white/95 rounded-[28px] p-4 border border-[#EDE7DC] space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleShiftMonth(-1)}
                className="w-7 h-7 rounded-full bg-[#FAF7F2] border border-[#EDE7DC] flex items-center justify-center text-[#5E5951]"
                aria-label="Mes anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h3 className="text-sm font-extrabold text-[#1F201D] capitalize px-1">
                {formatMonthTitle(monthCursor.year, monthCursor.month)}
              </h3>
              <button
                type="button"
                onClick={() => handleShiftMonth(1)}
                className="w-7 h-7 rounded-full bg-[#FAF7F2] border border-[#EDE7DC] flex items-center justify-center text-[#5E5951]"
                aria-label="Mes siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowColorPicker((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] text-[10px] font-extrabold text-[#1F201D]"
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: myColor.bar }}
              />
              Color
            </button>
          </div>

          {showColorPicker && renderColorPickerStrip()}

          {partnerProfile && (
            <div className="grid grid-cols-2 gap-1.5 bg-[#FAF7F2] p-1 rounded-2xl border border-[#EDE7DC]">
              <button
                type="button"
                onClick={() => setMonthPlayer('me')}
                className={`py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 ${
                  activeHeatmapPlayer === 'me'
                    ? 'bg-white text-[#1F201D] shadow-sm'
                    : 'text-[#7B756C]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: myColor.bar }}
                />
                Tú
              </button>
              <button
                type="button"
                onClick={() => setMonthPlayer('partner')}
                className={`py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 ${
                  activeHeatmapPlayer === 'partner'
                    ? 'bg-white text-[#1F201D] shadow-sm'
                    : 'text-[#7B756C]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: partnerColor.bar }}
                />
                {partnerName}
              </button>
            </div>
          )}

          {/* Cabecera L-D */}
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_SHORT.map((d) => (
              <span key={d} className="text-[10px] font-bold text-[#8C877E]">
                {d}
              </span>
            ))}
          </div>

          {/* Celdas del mes */}
          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="aspect-square" />;
              }
              const log = activeHeatmapLogs[cell.dateKey];
              const isFuture = cell.dateKey > todayKey;
              const scoreRes = isFuture
                ? { score: 0 }
                : computeScoreForDay(activeHeatmapPlayer, cell.dateKey);
              const hasData = Boolean(log) && !isFuture;
              const bg = getHeatmapCellColor(
                scoreRes.score,
                hasData,
                activeHeatmapColor.heatmap
              );
              const isSelected = selectedDayKey === cell.dateKey;
              const isDarkText = scoreRes.score < 8.5 || !hasData;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDayKey(cell.dateKey)}
                  className={`relative aspect-square rounded-xl flex items-center justify-center text-[11px] font-extrabold transition-transform active:scale-95 ${
                    isSelected ? 'ring-2 ring-[#1F201D] ring-offset-1' : ''
                  } ${isFuture ? 'opacity-35' : ''}`}
                  style={{
                    backgroundColor: bg,
                    color: isDarkText ? '#1F201D' : '#FFFFFF',
                  }}
                >
                  {cell.day}
                  {log?.period && (
                    <span
                      className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#D96B9F]"
                      title="Regla"
                    />
                  )}
                  {log?.note && (
                    <span
                      className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#1F201D]/65"
                      title="Nota del día"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Leyenda de intensidad */}
          <div className="flex items-center justify-between text-[10px] font-semibold text-[#8C877E] pt-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#D96B9F]" /> Regla
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#1F201D]/65" /> Nota
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span>Menos</span>
              <span className="w-3 h-3 rounded bg-[#F2EDE4]" />
              {activeHeatmapColor.heatmap.map((hex) => (
                <span
                  key={hex}
                  className="w-3 h-3 rounded"
                  style={{ backgroundColor: hex }}
                />
              ))}
              <span>Más</span>
            </div>
          </div>

          {/* Detalle del día seleccionado */}
          {selectedDayInfo && (
            <div className="bg-[#FAF7F2] rounded-2xl p-3.5 border border-[#EDE7DC] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#1F201D] capitalize">
                  {formatShortDate(selectedDayInfo.dateKey)} ·{' '}
                  {activeHeatmapPlayer === 'me' ? myName : partnerName}
                </p>
                <span className="text-xs font-extrabold text-[#1F201D]">
                  {selectedDayInfo.scoreObj.score.toFixed(1)}/10
                </span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {selectedDayInfo.log?.restDay && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F6E6A8] text-[#6E5611]">
                    Día libre 🏖️
                  </span>
                )}
                {selectedDayInfo.log?.period && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EDD5E2] text-[#7A395D]">
                    Regla 🌸
                  </span>
                )}
                {selectedDayInfo.moodMeta && (
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: selectedDayInfo.moodMeta.bg,
                      color: selectedDayInfo.moodMeta.text,
                    }}
                  >
                    Ánimo: {selectedDayInfo.moodMeta.label}
                  </span>
                )}
              </div>
              {selectedDayInfo.log?.note ? (
                <p className="text-xs italic text-[#45413B] bg-white/80 rounded-xl px-3 py-2 border border-[#EDE7DC]">
                  «{selectedDayInfo.log.note}»
                </p>
              ) : (
                <p className="text-[11px] text-[#8C877E]">
                  Sin nota registrada este día.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Correlaciones automáticas */}
      <div className="bg-white/95 rounded-[28px] p-4 border border-[#EDE7DC] space-y-2.5">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#8A6F4E]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#8C877E]">
            Patrones detectados
          </h3>
        </div>
        <div className="space-y-2">
          {correlations.map((ins, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 bg-[#FAF7F2] rounded-2xl p-3 border border-[#EDE7DC]"
            >
              <span className="text-base leading-none mt-0.5">{ins.icon}</span>
              <p className="text-xs text-[#3E3B35] leading-relaxed font-medium">
                {ins.text}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Desglose desplegable por hábitos */}
      <div className="bg-white/95 rounded-[28px] border border-[#EDE7DC] overflow-hidden">
        <button
          type="button"
          onClick={() => setBreakdownOpen((v) => !v)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left"
        >
          <span className="text-xs font-extrabold text-[#1F201D]">
            Desglose por hábitos ({viewMode === 'week' ? 'semana' : '30 días'})
          </span>
          {breakdownOpen ? (
            <ChevronUp className="w-4 h-4 text-[#6F6A61]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#6F6A61]" />
          )}
        </button>

        {breakdownOpen && (
          <div className="px-4 pb-4 space-y-2.5 border-t border-[#F0EAE0] pt-3">
            {habitBreakdownRows.map(({ habit, myCount, partnerCount, totalDays }) => (
              <div
                key={habit.id}
                className="bg-[#FAF7F2] rounded-2xl p-3 border border-[#EDE7DC] space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-[#1F201D]">
                    {habit.title}
                  </span>
                  <span className="text-[11px] font-bold text-[#6F6A61]">
                    Tú {myCount}/{totalDays}
                    {partnerProfile
                      ? ` · ${partnerName} ${partnerCount}/${totalDays}`
                      : ''}
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-2 rounded-full bg-[#EAE4D9] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, (myCount / Math.max(1, totalDays)) * 100)}%`,
                        backgroundColor: myColor.bar,
                      }}
                    />
                  </div>
                  {partnerProfile && (
                    <div className="h-2 rounded-full bg-[#EAE4D9] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            (partnerCount / Math.max(1, totalDays)) * 100
                          )}%`,
                          backgroundColor: partnerColor.bar,
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
