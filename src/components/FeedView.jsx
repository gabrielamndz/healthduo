import React, { useState, useEffect } from 'react';
import {
  Bell,
  Camera,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Scale,
  ChevronDown,
  ChevronUp,
  Sprout,
  Hourglass,
  Trash2,
} from 'lucide-react';
import { FEED_REACTIONS } from '../utils/habits';
import {
  formatTimeAgo,
  formatHoursRemaining,
  formatShortDate,
  getTodayKey,
} from '../utils/dates';

function formatResolutionLabel(resolution) {
  if (!resolution) return '';
  if (resolution.type === 'forgive') {
    return `😇 Capricho perdonado por ${resolution.byName}`;
  }
  if (resolution.type === 'repair') {
    const whenPart = resolution?.whenLabel ? ` (${resolution.whenLabel})` : '';
    const statusPart = resolution?.completed ? ' · Cumplido ✓' : '';
    return `🌱 Reparación${whenPart}: "${resolution.habitTitle}" por ${resolution.byName}${statusPart}`;
  }
  const steps = Number(resolution?.steps) || 2000;
  const level =
    resolution?.level ||
    (steps >= 3000 ? 2 : steps === 1500 ? 1 : null);
  const whenPart = resolution?.whenLabel ? ` para ${resolution.whenLabel}` : '';
  const levelPart = level ? `Nivel ${level} ` : '';
  return `🚩 Multa ${levelPart}(+${steps.toLocaleString('es-ES')} pasos${whenPart}) puesta por ${resolution.byName}`;
}

function JudgmentActionGrid({ notif, onResolveSlip, onOpenRepair }) {
  return (
    <div className="grid grid-cols-2 gap-1.5 pt-1">
      <button
        type="button"
        onClick={() => onResolveSlip(notif, 'forgive')}
        className="py-2 px-2 rounded-2xl bg-white/95 border border-[#DCE5D8] text-[#3D6A37] text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
      >
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Perdonar 😇</span>
      </button>

      <button
        type="button"
        onClick={() => onOpenRepair(notif)}
        className="py-2 px-2 rounded-2xl bg-[#DCE5D8] border border-[#B5CCB0] text-[#1F201D] text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
      >
        <Sprout className="w-3.5 h-3.5 text-[#3D6A37] shrink-0" />
        <span>Reparación 🌱</span>
      </button>

      <button
        type="button"
        onClick={() => onResolveSlip(notif, 'fine1')}
        className="py-2 px-2 rounded-2xl bg-[#1F201D] text-white text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
      >
        <span>Nivel 1</span>
        <span className="text-[10px] font-bold text-[#F6E6A8]">
          +1.500 🚩
        </span>
      </button>

      <button
        type="button"
        onClick={() => onResolveSlip(notif, 'fine2')}
        className="py-2 px-2 rounded-2xl bg-[#9E2A2B] text-white text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
      >
        <AlertTriangle className="w-3 h-3 text-[#F6E6A8] shrink-0" />
        <span>Nivel 2</span>
        <span className="text-[10px] font-bold text-[#FCE8E6]">
          +3.000 🚩🚩
        </span>
      </button>
    </div>
  );
}

export default function FeedView({
  notifications,
  allSlips = [],
  proofs = [],
  myUid,
  partnerName = 'tu pareja',
  onToggleReaction,
  onResolveSlip,
  onCancelOwnSlip,
  onOpenRepair,
  onOpenPhoto,
}) {
  const todayKey = getTodayKey();
  const slipsSource =
    allSlips.length > 0
      ? allSlips
      : notifications.filter((n) => n.type === 'slip');

  const allPendingJudgments = slipsSource.filter((n) => !n.resolution);
  const incomingPending = allPendingJudgments.filter(
    (n) => n.senderUid !== myUid
  );
  const outgoingPending = allPendingJudgments.filter(
    (n) => n.senderUid === myUid
  );
  const resolvedJudgments = slipsSource.filter((n) => Boolean(n.resolution));

  const [showJudgments, setShowJudgments] = useState(
    () => allPendingJudgments.length > 0
  );

  useEffect(() => {
    if (allPendingJudgments.length > 0) {
      setShowJudgments(true);
    }
  }, [allPendingJudgments.length]);

  const proofById = {};
  for (const p of proofs) {
    proofById[p.id] = p;
  }

  let judgmentsSubtitle = 'Sin juicios pendientes · pulsa para ver historial';
  if (incomingPending.length > 0 && outgoingPending.length > 0) {
    judgmentsSubtitle = `${incomingPending.length} por juzgar · ${outgoingPending.length} esperando veredicto`;
  } else if (incomingPending.length > 0) {
    judgmentsSubtitle = `${incomingPending.length} pendiente${
      incomingPending.length > 1 ? 's' : ''
    } de juzgar`;
  } else if (outgoingPending.length > 0) {
    judgmentsSubtitle = `${outgoingPending.length} esperando veredicto de ${partnerName}`;
  }

  return (
    <div className="space-y-4 pb-28">
      {/* 1. Pruebas! (24h) */}
      {proofs.length > 0 && (
        <div className="bg-white/90 rounded-[28px] p-4 border border-[#EDE7DC]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-extrabold text-[#1F201D] flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-[#5B7A56]" />
              Pruebas!
            </h3>
            <span className="text-[11px] font-semibold text-[#8C877E]">
              Pulsa para ampliar
            </span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {proofs.map((proof) => (
              <button
                key={proof.id}
                type="button"
                onClick={() => onOpenPhoto(proof)}
                className="relative w-24 h-28 rounded-2xl overflow-hidden shrink-0 border border-[#E6DFD3] active:scale-95 transition-transform"
              >
                <img
                  src={proof.imageData}
                  alt={proof.caption}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-1.5 text-left">
                  <p className="text-[10px] font-extrabold text-white truncate">
                    {proof.senderName}
                  </p>
                  <p className="text-[9px] text-white/80 flex items-center gap-0.5">
                    <Clock className="w-2.5 h-2.5" />
                    {formatHoursRemaining(proof.expiresAt)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. Desplegable de Juicios */}
      <div className="bg-white/90 rounded-[28px] border border-[#EDE7DC] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowJudgments((prev) => !prev)}
          className="w-full px-5 py-4 flex items-center justify-between text-left active:bg-[#FAF7F2] transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                incomingPending.length > 0
                  ? 'bg-[#FCE8E6] text-[#9E2A2B]'
                  : outgoingPending.length > 0
                  ? 'bg-[#F6E6A8]/80 text-[#7A6017]'
                  : 'bg-[#F2DDD0]/75 text-[#9C6245]'
              }`}
            >
              <Scale className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-extrabold text-[#1F201D]">
                  Juicios
                </h3>
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                    incomingPending.length > 0
                      ? 'bg-[#9E2A2B] text-white'
                      : outgoingPending.length > 0
                      ? 'bg-[#1F201D] text-white'
                      : 'bg-[#EFEAE0] text-[#7B756C]'
                  }`}
                >
                  {allPendingJudgments.length}
                </span>
              </div>
              <p className="text-[11px] text-[#8C877E] mt-0.5 truncate">
                {judgmentsSubtitle}
              </p>
            </div>
          </div>

          <div className="w-8 h-8 rounded-full bg-[#FAF7F2] border border-[#EAE3D7] flex items-center justify-center text-[#1F201D] shrink-0">
            {showJudgments ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </button>

        {showJudgments && (
          <div className="px-5 pb-5 space-y-3 border-t border-[#F0EAE0] pt-3.5">
            {allPendingJudgments.length === 0 &&
            resolvedJudgments.length === 0 ? (
              <p className="text-xs text-[#7B756C] bg-[#FAF7F2] border border-[#EAE3D7] rounded-2xl p-3.5 leading-relaxed">
                No hay pecados pendientes ni juicios recientes. Cuando uno de los dos confiese un capricho, aparecerá aquí para que no se te escape.
              </p>
            ) : (
              <>
                {allPendingJudgments.map((n) => {
                  const isMine = n.senderUid === myUid;
                  const dateLabel =
                    n.dateKey && n.dateKey !== todayKey
                      ? formatShortDate(n.dateKey)
                      : 'hoy';

                  if (isMine) {
                    return (
                      <div
                        key={n.id}
                        className="rounded-2xl p-3.5 bg-[#F6E6A8]/45 border border-[#E7D382] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs text-[#1F201D] leading-snug">
                            <strong className="font-extrabold">Tú</strong>{' '}
                            {n.slipText
                              ? `confesaste: "${n.slipText}" 🍪`
                              : n.message}
                          </p>
                          <span className="text-[10px] font-semibold text-[#7A6017] shrink-0 capitalize">
                            {dateLabel}
                            {n.slipTime ? ` · ${n.slipTime}` : ''}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="text-[10px] font-bold px-2.5 py-1 rounded-xl bg-white/85 text-[#7A6017] inline-flex items-center gap-1">
                            <Hourglass className="w-3 h-3" />
                            Pendiente de que {partnerName} juzgue
                          </span>

                          {onCancelOwnSlip && (
                            <button
                              type="button"
                              onClick={() => onCancelOwnSlip(n)}
                              className="text-[10px] font-bold px-2.5 py-1 rounded-xl bg-white/75 text-[#8C877E] hover:text-[#9E2A2B] inline-flex items-center gap-1"
                              title="Retirar confesión"
                            >
                              <Trash2 className="w-3 h-3" />
                              Retirar
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={n.id}
                      className="rounded-2xl p-3.5 bg-[#FCE8E6]/85 border border-[#E9A8A1] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs text-[#1F201D] leading-snug">
                          <strong className="font-extrabold">
                            {n.senderName}
                          </strong>{' '}
                          {n.slipText
                            ? `confesó: "${n.slipText}" 🍪`
                            : n.message}
                        </p>
                        <span className="text-[10px] font-semibold text-[#7B4A46] shrink-0 capitalize">
                          {dateLabel}
                          {n.slipTime ? ` · ${n.slipTime}` : ''}
                        </span>
                      </div>

                      <JudgmentActionGrid
                        notif={n}
                        onResolveSlip={onResolveSlip}
                        onOpenRepair={onOpenRepair}
                      />
                    </div>
                  );
                })}

                {resolvedJudgments.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C877E]">
                      Juicios resueltos
                    </p>
                    {resolvedJudgments.map((n) => {
                      const isMine = n.senderUid === myUid;
                      return (
                        <div
                          key={n.id}
                          className="rounded-2xl p-3 bg-[#FAF7F2] border border-[#EAE3D7] space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs text-[#1F201D] leading-snug">
                              <strong className="font-extrabold">
                                {isMine ? 'Tú' : n.senderName}
                              </strong>{' '}
                              {n.slipText
                                ? `confesó: "${n.slipText}" 🍪`
                                : n.message}
                            </p>
                            <span className="text-[10px] font-semibold text-[#8C877E] shrink-0">
                              {formatTimeAgo(n.createdAt)}
                            </span>
                          </div>
                          <div
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-xl inline-flex items-center gap-1 ${
                              n.resolution.type === 'forgive' ||
                              n.resolution.type === 'repair'
                                ? 'bg-[#DCE5D8]/80 text-[#3D6A37]'
                                : 'bg-[#FCE8E6] text-[#9E2A2B]'
                            }`}
                          >
                            {formatResolutionLabel(n.resolution)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* 3. Historial en vivo */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-extrabold text-[#1F201D]">
            Actividad
          </h3>
        </div>

        {notifications.length === 0 ? (
          <div className="bg-white/70 rounded-[28px] p-8 border border-[#EDE7DC] text-center">
            <Bell className="w-8 h-8 text-[#C5BEB2] mx-auto mb-2" />
            <p className="text-sm font-bold text-[#1F201D]">
              Todavía no hay actividad
            </p>
            <p className="text-xs text-[#8C877E] mt-1">
              Completa un hábito hoy para estrenar el pique.
            </p>
          </div>
        ) : (
          notifications.map((n) => {
            const isMine = n.senderUid === myUid;
            const linkedProof = n.proofId ? proofById[n.proofId] : null;
            const isSlip = n.type === 'slip';
            const reactions = n.reactions || {};

            return (
              <div
                key={n.id}
                className={`rounded-3xl p-4 border space-y-2.5 ${
                  n.type === 'cheer'
                    ? 'bg-[#EDD5E2]/55 border-[#E5C6D7]'
                    : n.type === 'repair'
                    ? 'bg-[#DCE5D8]/65 border-[#B5CCB0]'
                    : isSlip
                    ? 'bg-[#F2DDD0]/60 border-[#E8C9B7]'
                    : n.type === 'fine'
                    ? 'bg-[#FCE8E6]/75 border-[#F3C5C0]'
                    : isMine
                    ? 'bg-white/90 border-[#EDE7DC]'
                    : 'bg-[#DCE5D8]/60 border-[#CFDDC9]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm text-[#1F201D] leading-snug">
                    <strong className="font-extrabold">
                      {isMine ? 'Tú' : n.senderName}
                    </strong>{' '}
                    {n.message}
                  </p>
                  <span className="text-[10px] font-semibold text-[#7B756C] shrink-0 mt-0.5">
                    {formatTimeAgo(n.createdAt)}
                  </span>
                </div>

                {/* Prueba vinculada */}
                {linkedProof && (
                  <button
                    type="button"
                    onClick={() => onOpenPhoto(linkedProof)}
                    className="relative w-full h-36 rounded-2xl overflow-hidden border border-black/10 block"
                  >
                    <img
                      src={linkedProof.imageData}
                      alt={linkedProof.caption}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-2 right-2 text-[10px] font-bold bg-black/65 text-white px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatHoursRemaining(linkedProof.expiresAt)}
                    </span>
                  </button>
                )}

                {/* 4 botones de resolución en confesiones de caprichos */}
                {isSlip && !isMine && !n.resolution && (
                  <JudgmentActionGrid
                    notif={n}
                    onResolveSlip={onResolveSlip}
                    onOpenRepair={onOpenRepair}
                  />
                )}

                {isSlip && isMine && !n.resolution && (
                  <div className="text-[11px] font-bold px-3 py-1.5 rounded-xl bg-white/80 text-[#7A6017] inline-flex items-center gap-1.5">
                    <Hourglass className="w-3.5 h-3.5" />
                    Pendiente de que {partnerName} juzgue
                  </div>
                )}

                {n.resolution && (
                  <div
                    className={`text-[11px] font-bold px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 ${
                      n.resolution.type === 'forgive' ||
                      n.resolution.type === 'repair'
                        ? 'bg-[#DCE5D8]/80 text-[#3D6A37]'
                        : 'bg-[#FCE8E6] text-[#9E2A2B]'
                    }`}
                  >
                    {formatResolutionLabel(n.resolution)}
                  </div>
                )}

                {/* Reacciones rápidas */}
                <div className="flex items-center gap-1.5 pt-0.5">
                  {FEED_REACTIONS.map((emoji) => {
                    const users = Array.isArray(reactions[emoji])
                      ? reactions[emoji]
                      : [];
                    const iReacted = users.includes(myUid);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => onToggleReaction(n.id, emoji)}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-all active:scale-95 ${
                          iReacted
                            ? 'bg-[#1F201D] text-white'
                            : 'bg-white/70 border border-[#E6DFD3] text-[#5E5951]'
                        }`}
                      >
                        <span>{emoji}</span>
                        {users.length > 0 && (
                          <span className="text-[10px]">{users.length}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
