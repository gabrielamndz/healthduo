import React from 'react';
import { Coffee, Sparkles, Maximize2, PauseCircle } from 'lucide-react';
import {
  CORE_HABITS,
  getHabitCompletionRatio,
  getEatProgress,
} from '../utils/habits';
import { MiniMoodBadge } from './MoodSelector';
import UserAvatar from './UserAvatar';

export default function WellnessRing({
  score,
  completed,
  total,
  isRestDay,
  activePause = null,
  recoveryMode = false,
  bonusPoints = 0,
  dayLabel = 'hoy',
  todayLog,
  goals,
  todayFineSteps = 0,
  partnerProfile,
  partnerName,
  partnerScore,
  partnerIsRestDay,
  partnerPause = null,
  partnerMood,
  partnerPeriod,
  weeklyBet = '',
  isWeeklyBetLocked = false,
  onOpenBet,
  onOpenPartnerRing,
}) {
  const size = 188;
  const strokeWidth = 17;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = CORE_HABITS;
  const gap = 8;
  const segLen = circumference / segments.length - gap;
  const eatProg = getEatProgress(todayLog);
  const displayPartnerName = partnerProfile?.firstName || partnerName;
  const isPaused = Boolean(activePause);

  return (
    <div className="bg-white/85 backdrop-blur-sm rounded-[30px] p-5 border border-[#EDE7DC] shadow-[0_6px_28px_rgba(31,32,29,0.04)] flex flex-col items-center">
      {/* Fila superior: estado y pareja */}
      <div className="w-full flex items-start justify-between gap-2 mb-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C877E]">
            {isPaused
              ? 'Modo pausa activo'
              : isRestDay
              ? 'Comodín activado'
              : `Puntuación de ${dayLabel}`}
          </p>
          <p className="text-sm font-semibold text-[#1F201D]">
            {isPaused
              ? `${activePause.emoji || '⏸️'} ${activePause.reason} · Media protegida`
              : isRestDay
              ? 'Día libre protegido 🏖️'
              : `${completed} de ${total} hábitos completados`}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            {recoveryMode && !isPaused && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EDD5E2]/80 text-[#7A395D]">
                🌿 Modo suave
              </span>
            )}
            {bonusPoints > 0 && !isPaused && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#DCE5D8] text-[#3D6A37]">
                <Sparkles className="w-3 h-3" />+{bonusPoints.toFixed(1)} bonus
              </span>
            )}
          </div>
        </div>

        {displayPartnerName && (
          <button
            type="button"
            onClick={onOpenPartnerRing}
            title={`Ampliar círculo de ${displayPartnerName}`}
            className="bg-[#FAF7F2] hover:bg-[#F3EDE2] border border-[#EAE3D7] rounded-2xl px-3 py-1.5 text-right shrink-0 active:scale-95 transition-all"
          >
            <div className="flex items-center justify-end gap-1.5">
              <UserAvatar
                profile={partnerProfile}
                firstName={displayPartnerName}
                size="xs"
              />
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8C877E]">
                {displayPartnerName}
              </p>
              {partnerPeriod && (
                <span title="Semana de regla 🌸" className="text-xs leading-none">
                  🌸
                </span>
              )}
              <Maximize2 className="w-2.5 h-2.5 text-[#8C877E]" />
            </div>
            <p className="text-sm font-extrabold text-[#1F201D] mt-0.5">
              {partnerPause ? (
                <span className="text-xs font-bold text-[#4F6E8E]">
                  En pausa ⏸️
                </span>
              ) : partnerIsRestDay ? (
                <span className="text-xs font-bold text-[#8E7324]">Día libre 🏖️</span>
              ) : (
                <>
                  {partnerScore.toFixed(1)}{' '}
                  <span className="text-[11px] font-medium text-[#8C877E]">/ 10</span>
                </>
              )}
            </p>
            {partnerMood && (
              <div className="mt-1 flex justify-end">
                <MiniMoodBadge moodId={partnerMood} />
              </div>
            )}
          </button>
        )}
      </div>

      {/* Anillo con progreso proporcional en Comer bien, Pasos y Sueño */}
      <div className="relative flex items-center justify-center my-1">
        <svg width={size} height={size} className="-rotate-90">
          {segments.map((seg, index) => {
            const ratio =
              isPaused || isRestDay
                ? 1
                : getHabitCompletionRatio(
                    seg.id,
                    todayLog,
                    goals,
                    seg.id === 'steps' ? todayFineSteps : 0
                  );
            const offset = -(index * (circumference / segments.length));
            const fillLen = segLen * ratio;
            return (
              <g key={seg.id}>
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="#EFEAE0"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={`${segLen} ${circumference - segLen}`}
                  strokeDashoffset={offset}
                />
                {ratio > 0 && (
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={
                      isPaused
                        ? '#9BB8D3'
                        : isRestDay
                        ? '#EAD07A'
                        : seg.ringColor
                    }
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={`${fillLen} ${circumference - fillLen}`}
                    strokeDashoffset={offset}
                    className="transition-all duration-500"
                  />
                )}
              </g>
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {isPaused ? (
            <>
              <PauseCircle className="w-8 h-8 text-[#4F6E8E] mb-1" />
              <span className="text-base font-extrabold text-[#1F201D]">
                En pausa
              </span>
              <span className="text-[11px] font-medium text-[#8C877E]">
                Sin penalizar
              </span>
            </>
          ) : isRestDay ? (
            <>
              <Coffee className="w-8 h-8 text-[#8E7324] mb-1" />
              <span className="text-base font-extrabold text-[#1F201D]">
                Día libre
              </span>
              <span className="text-[11px] font-medium text-[#8C877E]">
                Media a salvo
              </span>
            </>
          ) : (
            <>
              <span className="text-[44px] leading-none font-extrabold tracking-tight text-[#1F201D]">
                {score.toFixed(1)}
              </span>
              <span className="text-xs font-medium text-[#8C877E] mt-1">
                Health Score
              </span>
            </>
          )}
        </div>
      </div>

      {/* Chips de hábitos con indicador proporcional */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2">
        {segments.map((seg) => {
          const ratio = getHabitCompletionRatio(
            seg.id,
            todayLog,
            goals,
            seg.id === 'steps' ? todayFineSteps : 0
          );
          const isPartial = ratio > 0 && ratio < 1;
          let chipLabel = seg.title.split(' ')[0];
          if (seg.id === 'eat' && isPartial) {
            chipLabel = `Comer ${eatProg.count}/${eatProg.total}`;
          } else if (seg.id === 'steps' && isPartial) {
            chipLabel = `Pasos ${Math.round(ratio * 100)}%`;
          } else if (seg.id === 'sleep' && isPartial) {
            chipLabel = `Sueño ${Math.round(ratio * 100)}%`;
          }

          return (
            <span
              key={seg.id}
              className={`text-[11px] px-2.5 py-1 rounded-full font-medium transition-colors ${
                ratio > 0 ? 'text-[#1F201D]' : 'bg-[#F4EFE6] text-[#9A948A]'
              }`}
              style={
                ratio > 0
                  ? {
                      backgroundColor: seg.bg,
                      opacity: isPartial ? 0.85 : 1,
                    }
                  : undefined
              }
            >
              {chipLabel}
            </span>
          );
        })}
      </div>

      {/* Recordatorio compacto de la apuesta semanal */}
      {displayPartnerName && weeklyBet && (
        <button
          type="button"
          onClick={onOpenBet}
          className="mt-3.5 w-full bg-[#FAF7F2] border border-[#EAE3D7] rounded-2xl px-3.5 py-2 text-center active:scale-[0.99] transition-transform"
        >
          <p className="text-[11px] font-semibold text-[#6F6A61] truncate">
            {isWeeklyBetLocked ? '🔒' : '🏆'}{' '}
            <span className="text-[#1F201D] font-bold">En juego esta semana:</span>{' '}
            {weeklyBet}
          </p>
        </button>
      )}
    </div>
  );
}
