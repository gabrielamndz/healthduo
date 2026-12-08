import React from 'react';
import { Trophy, Flame } from 'lucide-react';
import { getLast7Days } from '../utils/dates';
import {
  CORE_HABITS,
  calculateDayScore,
  isHabitDone,
  DEFAULT_GOALS,
} from '../utils/habits';

export default function WeeklyView({
  myProfile,
  partnerProfile,
  myWeekLogs,
  partnerWeekLogs,
  myCustomHabits,
  partnerCustomHabits,
}) {
  const days = getLast7Days();
  const myGoals = myProfile?.goals || DEFAULT_GOALS;
  const partnerGoals = partnerProfile?.goals || DEFAULT_GOALS;

  const dailyData = days.map((d) => {
    const myRes = calculateDayScore(myWeekLogs[d.key], myCustomHabits, myGoals);
    const partnerRes = partnerProfile
      ? calculateDayScore(
          partnerWeekLogs[d.key],
          partnerCustomHabits,
          partnerGoals
        )
      : { score: 0, completed: 0, total: 5 };
    return {
      ...d,
      myScore: myRes.score,
      myCompleted: myRes.completed,
      partnerScore: partnerRes.score,
      partnerCompleted: partnerRes.completed,
    };
  });

  const myTotal = dailyData.reduce((acc, d) => acc + d.myCompleted, 0);
  const partnerTotal = dailyData.reduce((acc, d) => acc + d.partnerCompleted, 0);
  const myAvg =
    dailyData.reduce((acc, d) => acc + d.myScore, 0) / dailyData.length;
  const partnerAvg =
    dailyData.reduce((acc, d) => acc + d.partnerScore, 0) / dailyData.length;

  const leaderText = !partnerProfile
    ? 'Enlaza tu cuenta con tu pareja en Perfil para activar el marcador.'
    : myTotal > partnerTotal
    ? `Vas ganando esta semana por ${myTotal - partnerTotal} hábitos`
    : partnerTotal > myTotal
    ? `${partnerProfile.firstName} va ganando por ${partnerTotal - myTotal} hábitos`
    : '¡Empate técnico esta semana!';

  return (
    <div className="space-y-4 pb-28">
      {/* Tarjeta marcador del pique semanal */}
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
            <p className="text-2xl font-extrabold mt-0.5">{myTotal}</p>
            <p className="text-[11px] text-[#B8B2A7]">
              hábitos · media {myAvg.toFixed(1)}
            </p>
          </div>
          <div className="bg-white/10 rounded-2xl p-3.5">
            <p className="text-xs text-[#D5CFC4] font-medium">
              {partnerProfile?.firstName || 'Tu pareja'}
            </p>
            <p className="text-2xl font-extrabold mt-0.5">
              {partnerProfile ? partnerTotal : '—'}
            </p>
            <p className="text-[11px] text-[#B8B2A7]">
              {partnerProfile
                ? `hábitos · media ${partnerAvg.toFixed(1)}`
                : 'Sin enlazar'}
            </p>
          </div>
        </div>
      </div>

      {/* Gráfica comparativa de 7 días */}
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
            <div key={d.key} className="flex flex-col items-center h-full justify-end">
              <div className="w-full flex items-end justify-center gap-1 h-24">
                <div
                  className="w-2.5 rounded-full bg-[#8FB289] transition-all duration-500"
                  style={{ height: `${Math.max(8, (d.myScore / 10) * 100)}%` }}
                  title={`Tú: ${d.myScore}`}
                />
                {partnerProfile && (
                  <div
                    className="w-2.5 rounded-full bg-[#CE92B4] transition-all duration-500"
                    style={{
                      height: `${Math.max(8, (d.partnerScore / 10) * 100)}%`,
                    }}
                    title={`${partnerProfile.firstName}: ${d.partnerScore}`}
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

      {/* Desglose por hábito principal */}
      <div className="bg-white/90 rounded-[28px] p-5 border border-[#EDE7DC] space-y-3.5">
        <h3 className="text-sm font-extrabold text-[#1F201D]">
          Días cumplidos por hábito (7 días)
        </h3>
        {CORE_HABITS.map((h) => {
          const mine = days.filter((d) =>
            isHabitDone(h.id, myWeekLogs[d.key], myGoals)
          ).length;
          const theirs = partnerProfile
            ? days.filter((d) =>
                isHabitDone(h.id, partnerWeekLogs[d.key], partnerGoals)
              ).length
            : 0;

          return (
            <div
              key={h.id}
              className="flex items-center justify-between p-3 rounded-2xl"
              style={{ backgroundColor: h.bg }}
            >
              <div>
                <p className="text-xs font-extrabold text-[#1F201D]">{h.title}</p>
                <p className="text-[11px] text-[#5B574F]">
                  Tú: <strong>{mine}/7</strong>
                  {partnerProfile && (
                    <>
                      {' '}
                      · {partnerProfile.firstName}: <strong>{theirs}/7</strong>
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
    </div>
  );
}
