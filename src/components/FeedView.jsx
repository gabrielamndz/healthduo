import React from 'react';
import {
  Bell,
  Camera,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { FEED_REACTIONS } from '../utils/habits';
import { formatTimeAgo, formatHoursRemaining } from '../utils/dates';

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
  proofs = [],
  myUid,
  onToggleReaction,
  onResolveSlip,
  onOpenPhoto,
}) {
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

      {/* 2. Historial en vivo */}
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
