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
} from 'lucide-react';
import { FEED_REACTIONS } from '../utils/habits';
import {
  formatTimeAgo,
  formatHoursRemaining,
  formatShortDate,
  getTodayKey,
} from '../utils/dates';

function formatFineResolutionLabel(resolution) {
  const steps = Number(resolution?.steps) || 2000;
  const level =
    resolution?.level ||
    (steps >= 3000 ? 2 : steps === 1500 ? 1 : null);
  const whenPart = resolution?.whenLabel ? ` para ${resolution.whenLabel}` : '';
  const levelPart = level ? `Nivel ${level} ` : '';
  return `🚩 Multa ${levelPart}(+${steps.toLocaleString('es-ES')} pasos${whenPart}) puesta por ${resolution.byName}`;
}

export default function FeedView({
  notifications,
  allSlips = [],
  proofs = [],
  myUid,
  onToggleReaction,
  onResolveSlip,
  onOpenPhoto,
}) {
  const todayKey = getTodayKey();
  const slipsSource = allSlips.length > 0 ? allSlips : notifications.filter((n) => n.type === 'slip');

  const pendingJudgments = slipsSource.filter(
    (n) => n.senderUid !== myUid && !n.resolution
  );
  const resolvedJudgments = slipsSource.filter((n) => Boolean(n.resolution));

  const [showJudgments, setShowJudgments] = useState(
    () => pendingJudgments.length > 0
  );

  useEffect(() => {
    if (pendingJudgments.length > 0) {
      setShowJudgments(true);
    }
  }, [pendingJudgments.length]);

  const proofById = {};
  for (const p of proofs) {
    proofById[p.id] = p;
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

      {/* 2. Desplegable de Juicios (por si se escapa alguna notificación) */}
      <div className="bg-white/90 rounded-[28px] border border-[#EDE7DC] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowJudgments((prev) => !prev)}
          className="w-full px-5 py-4 flex items-center justify-between text-left active:bg-[#FAF7F2] transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                pendingJudgments.length > 0
                  ? 'bg-[#FCE8E6] text-[#9E2A2B]'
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
                    pendingJudgments.length > 0
                      ? 'bg-[#9E2A2B] text-white'
                      : 'bg-[#EFEAE0] text-[#7B756C]'
                  }`}
                >
                  {pendingJudgments.length}
                </span>
              </div>
              <p className="text-[11px] text-[#8C877E] mt-0.5 truncate">
                {pendingJudgments.length > 0
                  ? `${pendingJudgments.length} pendiente${
                      pendingJudgments.length > 1 ? 's' : ''
                    } de juzgar`
                  : 'Sin juicios pendientes · pulsa para ver historial'}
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
            {pendingJudgments.length === 0 && resolvedJudgments.length === 0 ? (
              <p className="text-xs text-[#7B756C] bg-[#FAF7F2] border border-[#EAE3D7] rounded-2xl p-3.5 leading-relaxed">
                No hay pecados pendientes ni juicios recientes. Cuando uno de los dos confiese un capricho, aparecerá aquí para que no se te escape.
              </p>
            ) : (
              <>
                {pendingJudgments.map((n) => {
                  const dateLabel =
                    n.dateKey && n.dateKey !== todayKey
                      ? formatShortDate(n.dateKey)
                      : 'hoy';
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

                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onResolveSlip(n, 'forgive')}
                          className="py-2 px-1.5 rounded-2xl bg-white border border-[#DCE5D8] text-[#3D6A37] text-[11px] font-extrabold flex flex-col items-center justify-center leading-tight text-center active:scale-95 transition-transform"
                        >
                          <span className="flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            Perdonar
                          </span>
                          <span className="text-[10px] font-bold mt-0.5">😇</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onResolveSlip(n, 'fine1')}
                          className="py-2 px-1.5 rounded-2xl bg-[#1F201D] text-white text-[11px] font-extrabold flex flex-col items-center justify-center leading-tight text-center active:scale-95 transition-transform"
                        >
                          <span>Nivel 1</span>
                          <span className="text-[10px] font-bold text-[#F6E6A8] mt-0.5">
                            +1.500 pasos 🚩
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onResolveSlip(n, 'fine2')}
                          className="py-2 px-1.5 rounded-2xl bg-[#9E2A2B] text-white text-[11px] font-extrabold flex flex-col items-center justify-center leading-tight text-center active:scale-95 transition-transform"
                        >
                          <span className="flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-[#F6E6A8] shrink-0" />
                            Nivel 2
                          </span>
                          <span className="text-[10px] font-bold text-[#FCE8E6] mt-0.5">
                            +3.000 pasos 🚩🚩
                          </span>
                        </button>
                      </div>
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
                              n.resolution.type === 'forgive'
                                ? 'bg-[#DCE5D8]/80 text-[#3D6A37]'
                                : 'bg-[#FCE8E6] text-[#9E2A2B]'
                            }`}
                          >
                            {n.resolution.type === 'forgive'
                              ? `😇 Perdonado por ${n.resolution.byName}`
                              : formatFineResolutionLabel(n.resolution)}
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

                {/* Botones de Perdonar / Multa Nivel 1 (+1.500) / Multa Nivel 2 (+3.000) */}
                {isSlip && !isMine && !n.resolution && (
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onResolveSlip(n, 'forgive')}
                      className="py-2 px-1.5 rounded-2xl bg-white/90 border border-[#DCE5D8] text-[#3D6A37] text-[11px] font-extrabold flex flex-col items-center justify-center leading-tight text-center active:scale-95 transition-transform"
                    >
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        Perdonar
                      </span>
                      <span className="text-[10px] font-bold mt-0.5">😇</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveSlip(n, 'fine1')}
                      className="py-2 px-1.5 rounded-2xl bg-[#1F201D] text-white text-[11px] font-extrabold flex flex-col items-center justify-center leading-tight text-center active:scale-95 transition-transform"
                    >
                      <span>Nivel 1</span>
                      <span className="text-[10px] font-bold text-[#F6E6A8] mt-0.5">
                        +1.500 pasos 🚩
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveSlip(n, 'fine2')}
                      className="py-2 px-1.5 rounded-2xl bg-[#9E2A2B] text-white text-[11px] font-extrabold flex flex-col items-center justify-center leading-tight text-center active:scale-95 transition-transform"
                    >
                      <span className="flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-[#F6E6A8] shrink-0" />
                        Nivel 2
                      </span>
                      <span className="text-[10px] font-bold text-[#FCE8E6] mt-0.5">
                        +3.000 pasos 🚩🚩
                      </span>
                    </button>
                  </div>
                )}

                {n.resolution && (
                  <div
                    className={`text-[11px] font-bold px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 ${
                      n.resolution.type === 'forgive'
                        ? 'bg-[#DCE5D8]/80 text-[#3D6A37]'
                        : 'bg-[#FCE8E6] text-[#9E2A2B]'
                    }`}
                  >
                    {n.resolution.type === 'forgive'
                      ? `😇 Capricho perdonado por ${n.resolution.byName}`
                      : formatFineResolutionLabel(n.resolution)}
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
