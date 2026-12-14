import React, { useState } from 'react';
import { Coffee, Sparkles, Maximize2, Shield } from 'lucide-react';
import {
  CORE_HABITS,
  CARE_GESTURES,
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
  partnerScore = 0,
  partnerBonusPoints = 0,
  partnerIsRestDay = false,
  partnerPause = null,
  partnerRecoveryMode = false,
  partnerMood,
  partnerPeriod,
  weeklyBet = '',
  isWeeklyBetLocked = false,
  onOpenBet,
  onOpenPartnerRing,
  onSendCareGesture,
}) {
  const [sentCareId, setSentCareId] = useState(null);

  const size = 212;
  const center = size / 2;

  // Doble aro concéntrico: exterior (mío, salvia) e interior (pareja, rosa)
  const outerRadius = 86;
  const outerStroke = 15;
  const outerCircumference = 2 * Math.PI * outerRadius;

  const innerRadius = 64;
  const innerStroke = 15;
  const innerCircumference = 2 * Math.PI * innerRadius;

  // Espacio intermedio para el resplandor "Día en Sintonía"
  const gapRadius = 75;

  const eatProg = getEatProgress(todayLog);
  const displayPartnerName = partnerProfile?.firstName || partnerName;
  const isPaused = Boolean(activePause);
  const isMyRefuge = isPaused || recoveryMode;
  const isPartnerRefuge = Boolean(partnerPause || partnerRecoveryMode);

  const myRatio = isPaused || isRestDay ? 1 : Math.min(1, Math.max(0, score / 10));
  const partnerRatio = !displayPartnerName
    ? 0
    : partnerPause || partnerIsRestDay
    ? 1
    : Math.min(1, Math.max(0, partnerScore / 10));

  const isInSync = Boolean(
    displayPartnerName &&
      !isPaused &&
      !partnerPause &&
      score > 8.0 &&
      partnerScore > 8.0
  );

  const hasMaxSparkle = Boolean(
    (score >= 10.0 && bonusPoints > 0) ||
      (displayPartnerName && partnerScore >= 10.0 && partnerBonusPoints > 0)
  );

  const outerStrokeColor = isPaused
    ? '#88A7C7'
    : isRestDay
    ? '#EAD07A'
    : recoveryMode
    ? '#7FA8C9'
    : '#7EA876';

  const outerTrackColor = isMyRefuge ? '#DCE4EC' : '#DCE5D8';

  const innerStrokeColor = partnerPause
    ? '#88A7C7'
    : partnerIsRestDay
    ? '#EAD07A'
    : partnerRecoveryMode
    ? '#88A7C7'
    : '#CE92B4';

  const innerTrackColor = isPartnerRefuge ? '#DCE4EC' : '#EDD5E2';

  const handleCareClick = (gesture) => {
    if (!onSendCareGesture) return;
    setSentCareId(gesture.id);
    onSendCareGesture(gesture);
    setTimeout(() => {
      setSentCareId((prev) => (prev === gesture.id ? null : prev));
    }, 1800);
  };

  return (
    <div
      className={`backdrop-blur-sm rounded-[30px] p-5 border shadow-[0_6px_28px_rgba(31,32,29,0.04)] flex flex-col items-center transition-colors duration-500 ${
        isMyRefuge
          ? 'bg-[#DCE4EC]/40 border-[#C3D3E2]'
          : isInSync
          ? 'bg-gradient-to-b from-white/95 to-[#FAF0C8]/30 border-[#E7D382]'
          : 'bg-white/85 border-[#EDE7DC]'
      }`}
    >
      {/* Fila superior: estado y tarjeta de pareja */}
      <div className="w-full flex items-start justify-between gap-2 mb-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C877E]">
            {isPaused
              ? 'Refugio · Modo pausa'
              : isRestDay
              ? 'Pasaporte día libre'
              : `Órbita de ${dayLabel}`}
          </p>
          <p className="text-sm font-semibold text-[#1F201D]">
            {isPaused
              ? `${activePause.emoji || '⏸️'} ${activePause.reason} · Media a salvo`
              : isRestDay
              ? 'Día libre protegido 🏖️'
              : `${completed} de ${total} hábitos completados`}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            {isMyRefuge && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#DCE4EC] text-[#35526E]">
                <Shield className="w-3 h-3" />
                {isPaused ? 'Refugio pausa' : 'Refugio suave'}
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
            className={`border rounded-2xl px-3 py-1.5 text-right shrink-0 active:scale-95 transition-all ${
              isPartnerRefuge
                ? 'bg-[#DCE4EC]/75 border-[#B8CCE0]'
                : 'bg-[#FAF7F2] hover:bg-[#F3EDE2] border-[#EAE3D7]'
            }`}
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
                  Refugio ⏸️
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

      {/* Anillo de Órbita Compartida */}
      <div className="relative flex items-center justify-center my-1">
        {hasMaxSparkle && (
          <div
            className="pointer-events-none absolute inset-0 rounded-full animate-pulse"
            style={{
              background:
                'radial-gradient(circle, rgba(246,230,168,0.72) 0%, rgba(237,213,226,0.28) 52%, rgba(250,247,242,0) 74%)',
            }}
          />
        )}

        <svg width={size} height={size} className="overflow-visible">
          <defs>
            <filter id="hd-sync-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Resplandor entre aros en mantequilla (#F6E6A8) cuando ambos > 8,0 */}
          {isInSync && (
            <circle
              cx={center}
              cy={center}
              r={gapRadius}
              fill="none"
              stroke="#F6E6A8"
              strokeWidth={11}
              opacity={0.92}
              filter="url(#hd-sync-glow)"
              className="transition-opacity duration-500"
            />
          )}

          {/* Micro-partículas geométricas sutiles cuando alguien llega a 10,0 con extras */}
          {hasMaxSparkle && (
            <g className="pointer-events-none">
              <polygon
                points={`${center},6 ${center + 3.5},12 ${center},18 ${center - 3.5},12`}
                fill="#E3B93C"
              />
              <polygon
                points={`${size - 12},${center - 18} ${size - 8},${center - 14} ${size - 12},${center - 10} ${size - 16},${center - 14}`}
                fill="#8FB289"
              />
              <polygon
                points={`14,${center + 14} 18,${center + 18} 14,${center + 22} 10,${center + 18}`}
                fill="#CE92B4"
              />
              <circle cx={center + 66} cy={28} r="3" fill="#E3B93C" />
              <circle cx={center - 68} cy={32} r="2.5" fill="#8FB289" />
              <circle cx={center + 64} cy={size - 28} r="2.8" fill="#CE92B4" />
              <circle cx={center - 62} cy={size - 24} r="3" fill="#E3B93C" />
            </g>
          )}

          <g transform={`rotate(-90 ${center} ${center})`}>
            {/* Aro exterior: Pista salvia (#DCE5D8) */}
            <circle
              cx={center}
              cy={center}
              r={outerRadius}
              fill="none"
              stroke={outerTrackColor}
              strokeOpacity={0.5}
              strokeWidth={outerStroke}
              strokeLinecap="round"
            />
            {/* Aro exterior: Progreso mío */}
            {myRatio > 0 && (
              <circle
                cx={center}
                cy={center}
                r={outerRadius}
                fill="none"
                stroke={outerStrokeColor}
                strokeWidth={outerStroke}
                strokeLinecap="round"
                strokeDasharray={outerCircumference}
                strokeDashoffset={outerCircumference * (1 - myRatio)}
                style={{
                  transition: 'stroke-dashoffset 650ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            )}

            {/* Aro interior: Pista rosa (#EDD5E2) para pareja */}
            {displayPartnerName && (
              <>
                <circle
                  cx={center}
                  cy={center}
                  r={innerRadius}
                  fill="none"
                  stroke={innerTrackColor}
                  strokeOpacity={0.55}
                  strokeWidth={innerStroke}
                  strokeLinecap="round"
                />
                {partnerRatio > 0 && (
                  <circle
                    cx={center}
                    cy={center}
                    r={innerRadius}
                    fill="none"
                    stroke={innerStrokeColor}
                    strokeWidth={innerStroke}
                    strokeLinecap="round"
                    strokeDasharray={innerCircumference}
                    strokeDashoffset={innerCircumference * (1 - partnerRatio)}
                    style={{
                      transition:
                        'stroke-dashoffset 650ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  />
                )}
              </>
            )}
          </g>
        </svg>

        {/* Centro numérico de la órbita */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-8">
          {isPaused ? (
            <>
              <span className="text-xl mb-0.5">{activePause.emoji || '⏸️'}</span>
              <span className="text-sm font-extrabold text-[#1F201D]">
                En pausa
              </span>
              <span className="text-[10px] font-medium text-[#6F6A61]">
                Sin penalizar
              </span>
            </>
          ) : isRestDay ? (
            <>
              <Coffee className="w-6 h-6 text-[#8E7324] mb-0.5" />
              <span className="text-sm font-extrabold text-[#1F201D]">
                Día libre
              </span>
              <span className="text-[10px] font-medium text-[#8C877E]">
                Media a salvo
              </span>
            </>
          ) : (
            <>
              <span className="text-[38px] leading-none font-extrabold tracking-tight text-[#1F201D]">
                {score.toFixed(1)}
              </span>
              {isInSync ? (
                <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-[#F6E6A8] border border-[#E2CA6E] text-[10px] font-extrabold text-[#1F201D] shadow-xs">
                  Día en Sintonía
                </span>
              ) : (
                <span className="text-[11px] font-medium text-[#8C877E] mt-1">
                  Health Score
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Leyenda mini de aros */}
      {displayPartnerName && (
        <div className="flex items-center justify-center gap-4 text-[10px] font-bold text-[#6F6A61] mb-2">
          <span className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/10"
              style={{ backgroundColor: '#DCE5D8' }}
            />
            Aro ext: Tú ({score.toFixed(1)})
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/10"
              style={{ backgroundColor: '#EDD5E2' }}
            />
            Aro int: {displayPartnerName} ({partnerScore.toFixed(1)})
          </span>
        </div>
      )}

      {/* Chips de hábitos con indicador proporcional */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
        {CORE_HABITS.map((seg) => {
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

      {/* Gesto de Cuidado cuando la pareja está en Modo Recuperación o Pausa */}
      {displayPartnerName && isPartnerRefuge && onSendCareGesture && (
        <div className="mt-3 w-full bg-[#DCE4EC]/65 border border-[#B8CCE0] rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold text-[#2B4764] truncate">
              🛡️ {displayPartnerName} está en{' '}
              {partnerPause ? `pausa (${partnerPause.reason})` : 'modo suave'}
            </p>
            <p className="text-[10px] text-[#4C6580]">
              Envíale un gesto de cuidado (sin puntos)
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {CARE_GESTURES.map((g) => {
              const justSent = sentCareId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleCareClick(g)}
                  title={g.label}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 border transition-all active:scale-90 ${
                    justSent
                      ? 'bg-[#1F201D] text-white border-[#1F201D] scale-105'
                      : 'bg-white/90 text-[#1F201D] border-[#C3D3E2] hover:bg-white'
                  }`}
                >
                  <span className={justSent ? 'animate-bounce' : ''}>{g.emoji}</span>
                  <span className="text-[10px]">{g.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Recordatorio compacto de la apuesta semanal */}
      {displayPartnerName && weeklyBet && (
        <button
          type="button"
          onClick={onOpenBet}
          className="mt-3 w-full bg-[#FAF7F2] border border-[#EAE3D7] rounded-2xl px-3.5 py-2 text-center active:scale-[0.99] transition-transform"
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
