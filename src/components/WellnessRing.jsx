import React from 'react';
import { Trophy, Lock, Coffee, Sparkles } from 'lucide-react';
import { getMoodMeta } from '../utils/habits';
import UserAvatar from './UserAvatar';

export default function WellnessRing({
  score = 0,
  completed = 0,
  total = 5,
  isRestDay = false,
  bonusPoints = 0,
  dayLabel = 'hoy',
  todayFineSteps = 0,
  partnerProfile = null,
  partnerName = '',
  partnerScore = 0,
  partnerIsRestDay = false,
  partnerMood = null,
  partnerPeriod = false,
  weeklyBet = '',
  isWeeklyBetLocked = false,
  onOpenBet,
}) {
  const clampedPct = Math.min(1, Math.max(0, score / 10));
  const size = 104;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clampedPct);

  const partnerMoodMeta = getMoodMeta(partnerMood);
  const displayPartnerName = partnerProfile?.firstName || partnerName;

  return (
    <div className="bg-white/90 rounded-[28px] p-4 border border-[#EDE7DC] shadow-[0_6px_24px_rgba(31,32,29,0.04)] space-y-3.5">
      <div className="flex items-center gap-4">
        {/* Anillo proporcional */}
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#EFEAE0"
              strokeWidth={stroke}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={isRestDay ? '#D9B95B' : '#7FA37A'}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold tracking-tight text-[#1F201D] leading-none">
              {score.toFixed(1)}
            </span>
            <span className="text-[10px] font-bold text-[#8C877E] mt-0.5">
              / 10
            </span>
          </div>
        </div>

        {/* Estado del día + Mini tarjeta de pareja */}
        <div className="flex-1 min-w-0 space-y-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C877E]">
              Tu nota de {dayLabel}
            </p>
            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
              <span className="text-xs font-extrabold text-[#1F201D]">
                {completed}/{total} hábitos
              </span>
              {isRestDay && (
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#F6E6A8] text-[#6E5611]">
                  <Coffee className="w-2.5 h-2.5" />
                  Día libre
                </span>
              )}
              {bonusPoints > 0 && !isRestDay && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#E6EFE3] text-[#4A6B46]">
                  <Sparkles className="w-2.5 h-2.5" />+{bonusPoints.toFixed(1)} bonus
                </span>
              )}
            </div>
            {todayFineSteps > 0 && (
              <p className="text-[11px] font-bold text-[#9E2A2B] mt-1">
                🚩 +{todayFineSteps.toLocaleString('es-ES')} pasos de multa {dayLabel}
              </p>
            )}
          </div>

          {displayPartnerName && (
            <div className="bg-[#FAF7F2] border border-[#EDE7DC] rounded-2xl px-3 py-2 flex items-center gap-2.5">
              <UserAvatar profile={partnerProfile} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold text-[#1F201D] truncate">
                    {displayPartnerName}
                  </span>
                  {partnerPeriod && (
                    <span title="Semana de regla" className="text-xs leading-none">
                      🌸
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                  <span className="text-[11px] font-bold text-[#5E5951]">
                    {partnerIsRestDay
                      ? 'Día libre 🏖️'
                      : `${partnerScore.toFixed(1)} / 10`}
                  </span>
                  {partnerMoodMeta && (
                    <span
                      className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: partnerMoodMeta.bg,
                        color: partnerMoodMeta.text,
                      }}
                    >
                      {partnerMoodMeta.label}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reto semanal */}
      {weeklyBet && (
        <button
          type="button"
          onClick={onOpenBet}
          className="w-full bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#EDE7DC] rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="w-3.5 h-3.5 text-[#8E7324] shrink-0" />
            <span className="text-xs font-bold text-[#1F201D] truncate">
              {weeklyBet}
            </span>
          </div>
          {isWeeklyBetLocked ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#E6EFE3] text-[#4A6B46] shrink-0">
              <Lock className="w-2.5 h-2.5" />
              Fijado
            </span>
          ) : (
            <span className="text-[10px] font-bold text-[#8C877E] shrink-0">
              Ver reto →
            </span>
          )}
        </button>
      )}
    </div>
  );
}
