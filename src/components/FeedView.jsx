import React from 'react';
import { Camera, Clock, Scale, CheckCircle2, Flag } from 'lucide-react';
import {
  FEED_REACTIONS,
  FINE_LEVELS,
  extractSlipLabel,
} from '../utils/habits';
import {
  formatTimeAgo,
  formatTimeHHMM,
  formatHoursRemaining,
} from '../utils/dates';

export default function FeedView({
  notifications = [],
  proofs = [],
  myUid,
  todayKey,
  nowTick = Date.now(),
  onToggleReaction,
  onResolveSlip,
  onOpenPhoto,
}) {
  const currentHour = new Date(nowTick).getHours();

  const findProof = (proofId) => {
    if (!proofId) return null;
    return proofs.find((p) => p.id === proofId) || null;
  };

  const formatResolutionText = (res) => {
    if (!res) return '';
    if (res.type === 'forgive') {
      return `Perdonado por ${res.byName || 'tu pareja'} 😇`;
    }
    const stepsStr = (res.steps || 0).toLocaleString('es-ES');
    const levelStr = res.level ? ` Nivel ${res.level}` : '';
    const whenStr = res.whenLabel ? ` para ${res.whenLabel}` : '';
    return `Multa${levelStr} (+${stepsStr} pasos${whenStr}) puesta por ${res.byName || 'tu pareja'}`;
  };

  return (
    <div className="space-y-4 pb-28">
      {/* Tira de Pruebas! 24h */}
      {proofs.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-extrabold text-[#1F201D]">Pruebas!</h2>
            <span className="text-[10px] font-semibold text-[#8C877E]">
              Desaparecen en 24h
            </span>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {proofs.map((proof) => (
              <button
                key={proof.id}
                type="button"
                onClick={() => onOpenPhoto(proof)}
                className="w-28 shrink-0 bg-white rounded-3xl p-1.5 border border-[#EDE7DC] text-left active:scale-95 transition-transform"
              >
                <div className="relative w-full h-24 rounded-2xl overflow-hidden bg-[#EFEAE0]">
                  <img
                    src={proof.imageData}
                    alt={proof.caption}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-1.5 right-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-black/60 text-white">
                    {formatHoursRemaining(proof.expiresAt)}
                  </span>
                </div>
                <p className="text-[11px] font-extrabold text-[#1F201D] truncate mt-1.5 px-1">
                  {proof.senderUid === myUid ? 'Tú' : proof.senderName}
                </p>
                <p className="text-[10px] text-[#7B756C] truncate px-1 flex items-center gap-1">
                  <Camera className="w-2.5 h-2.5 shrink-0" />
                  {proof.caption}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tablón Actividad (limpieza automática cada 24h) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-extrabold text-[#1F201D]">Actividad</h2>
          <span className="text-[10px] font-semibold text-[#8C877E] flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Se limpia cada 24h
          </span>
        </div>

        {notifications.length === 0 ? (
          <div className="bg-white/90 rounded-[28px] p-6 border border-[#EDE7DC] text-center space-y-1.5">
            <p className="text-sm font-extrabold text-[#1F201D]">
              Sin actividad en las últimas 24h
            </p>
            <p className="text-xs text-[#7B756C]">
              Cuando completéis hábitos, confeséis algún capricho o os enviéis ánimos aparecerá aquí al instante.
            </p>
          </div>
        ) : (
          notifications.map((notif) => {
            const isMine = notif.senderUid === myUid;
            const tsMs = notif._tsMs || notif.createdAtMs || Date.now();
            const linkedProof = findProof(notif.proofId);
            const isSlip = notif.type === 'slip';
            const canJudge = isSlip && !isMine && !notif.resolution;
            const fineAppliesTomorrow =
              currentHour >= 18 ||
              (Boolean(notif.dateKey) && Boolean(todayKey) && notif.dateKey !== todayKey);

            return (
              <div
                key={notif.id}
                className={`rounded-[24px] p-4 border space-y-2.5 ${
                  canJudge
                    ? 'bg-[#FDF4F3] border-[#EFCBC6]'
                    : notif.type === 'fine'
                    ? 'bg-[#FCE8E6]/65 border-[#EFCBC6]'
                    : notif.type === 'flash'
                    ? 'bg-[#FAF0C8]/55 border-[#E9D793]'
                    : notif.type === 'cheer'
                    ? 'bg-[#F6E6EE]/55 border-[#E7C9D9]'
                    : 'bg-white/95 border-[#EDE7DC]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs leading-relaxed text-[#1F201D]">
                    <span className="font-extrabold">
                      {isMine ? 'Tú' : notif.senderName}
                    </span>{' '}
                    <span className="text-[#45413B]">{notif.message}</span>
                  </p>
                  <span className="text-[10px] font-semibold text-[#8C877E] shrink-0 mt-0.5">
                    {formatTimeAgo(tsMs)}
                  </span>
                </div>

                {/* Foto prueba enlazada */}
                {linkedProof && (
                  <button
                    type="button"
                    onClick={() => onOpenPhoto(linkedProof)}
                    className="w-full flex items-center gap-2.5 bg-white/80 border border-[#EDE7DC] rounded-2xl p-2 text-left active:scale-[0.99] transition-transform"
                  >
                    <img
                      src={linkedProof.imageData}
                      alt={linkedProof.caption}
                      className="w-12 h-12 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold text-[#1F201D] truncate">
                        Ver prueba adjunta
                      </p>
                      <p className="text-[10px] text-[#7B756C] truncate">
                        {linkedProof.caption} · caduca en {formatHoursRemaining(linkedProof.expiresAt)}
                      </p>
                    </div>
                  </button>
                )}

                {/* Resolución de pecado (2 niveles + Perdonar + corte 18:00) */}
                {canJudge && (
                  <div className="bg-white/85 rounded-2xl p-3 border border-[#EFCBC6] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9E2A2B] flex items-center gap-1">
                        <Scale className="w-3 h-3" />
                        Juicio pendiente · «{extractSlipLabel(notif)}» ({formatTimeHHMM(tsMs)})
                      </span>
                    </div>
                    <p className="text-[10px] font-semibold text-[#7B756C]">
                      {fineAppliesTomorrow
                        ? 'Pasadas las 18:00 (o de ayer): la multa pasará a mañana.'
                        : 'Antes de las 18:00: la multa suma a los pasos de hoy.'}
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onResolveSlip(notif, 'forgive')}
                        className="py-2 px-2 rounded-xl bg-[#E6EFE3] text-[#3D6A37] text-[11px] font-extrabold active:scale-95 transition-transform"
                      >
                        Perdonar 😇
                      </button>
                      {FINE_LEVELS.map((lvl) => (
                        <button
                          key={lvl.action}
                          type="button"
                          onClick={() => onResolveSlip(notif, lvl.action)}
                          className={`py-2 px-1.5 rounded-xl text-[11px] font-extrabold active:scale-95 transition-transform ${
                            lvl.level === 1
                              ? 'bg-[#FCE8E6] text-[#9E2A2B]'
                              : 'bg-[#9E2A2B] text-white'
                          }`}
                        >
                          +{lvl.steps.toLocaleString('es-ES')} {lvl.flag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isSlip && isMine && !notif.resolution && (
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#EDE7DC] text-[#7B756C]">
                    <Scale className="w-3 h-3" />
                    Esperando juicio de tu pareja
                  </div>
                )}

                {notif.resolution && (
                  <div
                    className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl ${
                      notif.resolution.type === 'forgive'
                        ? 'bg-[#E6EFE3] text-[#3D6A37]'
                        : 'bg-[#FCE8E6] text-[#9E2A2B]'
                    }`}
                  >
                    {notif.resolution.type === 'forgive' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Flag className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{formatResolutionText(notif.resolution)}</span>
                  </div>
                )}

                {/* Reacciones */}
                <div className="flex items-center gap-1.5 pt-0.5">
                  {FEED_REACTIONS.map((emoji) => {
                    const users = Array.isArray(notif.reactions?.[emoji])
                      ? notif.reactions[emoji]
                      : [];
                    const active = users.includes(myUid);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => onToggleReaction(notif.id, emoji)}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 border transition-all active:scale-95 ${
                          active
                            ? 'bg-[#1F201D] text-white border-[#1F201D]'
                            : 'bg-[#FAF7F2] text-[#5E5951] border-[#EDE7DC]'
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
