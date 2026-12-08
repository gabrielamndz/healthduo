import React from 'react';
import { CORE_HABITS, isHabitDone } from '../utils/habits';

export default function WellnessRing({
  score,
  completed,
  total,
  todayLog,
  goals,
  partnerName,
  partnerScore,
}) {
  const size = 196;
  const strokeWidth = 17;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = CORE_HABITS;
  const gap = 8;
  const segLen = circumference / segments.length - gap;

  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-[30px] p-5 border border-[#EDE7DC] shadow-[0_6px_28px_rgba(31,32,29,0.04)] flex flex-col items-center">
      <div className="w-full flex items-center justify-between mb-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C877E]">
            Puntuación de hoy
          </p>
          <p className="text-sm font-semibold text-[#1F201D]">
            {completed} de {total} hábitos completados
          </p>
        </div>
        {partnerName && (
          <div className="bg-[#FAF7F2] border border-[#EAE3D7] rounded-2xl px-3 py-1.5 text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8C877E]">
              {partnerName}
            </p>
            <p className="text-sm font-extrabold text-[#1F201D]">
              {partnerScore.toFixed(1)} <span className="text-[11px] font-medium text-[#8C877E]">/ 10</span>
            </p>
          </div>
        )}
      </div>

      <div className="relative flex items-center justify-center my-1">
        <svg width={size} height={size} className="-rotate-90">
          {segments.map((seg, index) => {
            const done = isHabitDone(seg.id, todayLog, goals);
            const offset = -(index * (circumference / segments.length));
            return (
              <circle
                key={seg.id}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={done ? seg.ringColor : '#EFEAE0'}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${segLen} ${circumference - segLen}`}
                strokeDashoffset={offset}
                className="transition-all duration-500"
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[44px] leading-none font-extrabold tracking-tight text-[#1F201D]">
            {score.toFixed(1)}
          </span>
          <span className="text-xs font-medium text-[#8C877E] mt-1">
            Health Score
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
        {segments.map((seg) => {
          const done = isHabitDone(seg.id, todayLog, goals);
          return (
            <span
              key={seg.id}
              className={`text-[11px] px-2.5 py-1 rounded-full font-medium transition-colors ${
                done
                  ? 'text-[#1F201D]'
                  : 'bg-[#F4EFE6] text-[#9A948A]'
              }`}
              style={done ? { backgroundColor: seg.bg } : undefined}
            >
              {seg.title.split(' ')[0]}
            </span>
          );
        })}
      </div>
    </div>
  );
}
