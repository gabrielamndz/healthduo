import React, { useState } from 'react';
import {
  Bell,
  Send,
  Sparkles,
  X,
  Camera,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  DEFAULT_CHEER_MESSAGES,
  FEED_REACTIONS,
} from '../utils/habits';
import { formatTimeAgo, formatHoursRemaining } from '../utils/dates';

export default function FeedView({
  notifications,
  proofs = [],
  myUid,
  partnerProfile,
  cheerPresets,
  onSendCheer,
  onSavePresets,
  onToggleReaction,
  onResolveSlip,
  onOpenPhoto,
}) {
  const presets = cheerPresets?.length ? cheerPresets : DEFAULT_CHEER_MESSAGES;
  const [freeText, setFreeText] = useState('');
  const [editingPresets, setEditingPresets] = useState(false);
  const [newPreset, setNewPreset] = useState('');

  const proofById = {};
  for (const p of proofs) {
    proofById[p.id] = p;
  }

  const handleSendFree = (e) => {
    e.preventDefault();
    if (!freeText.trim()) return;
    onSendCheer(freeText.trim());
    setFreeText('');
  };

  const handleAddPreset = () => {
    const clean = newPreset.trim();
    if (!clean) return;
    onSavePresets([...presets, clean]);
    setNewPreset('');
  };

  const handleDeletePreset = (idx) => {
    const next = presets.filter((_, i) => i !== idx);
    onSavePresets(next.length ? next : DEFAULT_CHEER_MESSAGES);
  };

  return (
    <div className="space-y-4 pb-28">
      {/* 1. Fotos-prueba activas (24h) */}
      {proofs.length > 0 && (
        <div className="bg-white/90 rounded-[28px] p-4 border border-[#EDE7DC]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-extrabold text-[#1F201D] flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-[#5B7A56]" />
              Fotos-prueba (24h)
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

      {/* 2. Ánimos editables + texto libre */}
      <div className="bg-white/90 rounded-[28px] p-4 border border-[#EDE7DC]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C985A8]" />
            <h3 className="text-sm font-extrabold text-[#1F201D]">
              {partnerProfile
                ? `Animar o picar a ${partnerProfile.firstName}`
                : 'Mensajes de ánimo'}
            </h3>
          </div>
          {partnerProfile && (
            <button
              type="button"
              onClick={() => setEditingPresets(!editingPresets)}
              className="text-[11px] font-bold text-[#8C5374]"
            >
              {editingPresets ? 'Listo' : 'Editar frases'}
            </button>
          )}
        </div>

        {partnerProfile ? (
          <>
            <form onSubmit={handleSendFree} className="flex gap-2 mb-3">
              <input
                type="text"
                maxLength={120}
                value={freeText}
                onChange={(e) => setFreeText(e.target.value)}
                placeholder="Escribe un mensaje libre..."
                className="flex-1 px-3.5 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-xs font-medium focus:outline-none focus:border-[#1F201D]"
              />
              <button
                type="submit"
                className="px-3.5 py-2.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" />
                Enviar
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {presets.map((msg, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (!editingPresets) onSendCheer(msg);
                  }}
                  className="text-xs font-semibold px-3 py-1.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] active:scale-95 transition-transform flex items-center gap-1.5"
                >
                  <span>{msg}</span>
                  {editingPresets ? (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePreset(idx);
                      }}
                      className="w-4 h-4 rounded-full bg-[#FCE8E6] text-[#9E2A2B] flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </span>
                  ) : (
                    <Send className="w-3 h-3 text-[#8C877E]" />
                  )}
                </button>
              ))}
            </div>

            {editingPresets && (
              <div className="flex gap-2 mt-3 pt-3 border-t border-[#F0EAE0]">
                <input
                  type="text"
                  maxLength={60}
                  value={newPreset}
                  onChange={(e) => setNewPreset(e.target.value)}
                  placeholder="Añadir frase o broma vuestra..."
                  className="flex-1 px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-xs focus:outline-none focus:border-[#1F201D]"
                />
                <button
                  type="button"
                  onClick={handleAddPreset}
                  className="px-3 py-2 rounded-xl bg-[#1F201D] text-white text-xs font-bold"
                >
                  Añadir
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="text-xs text-[#7B756C]">
            Cuando enlaces tu cuenta con tu pareja en <strong>Perfil</strong>, aquí veréis al instante cada hábito completado, fotos-prueba, reacciones, multas y mensajes de ánimo.
          </p>
        )}
      </div>

      {/* 3. Historial en vivo con reacciones y multas */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-extrabold text-[#1F201D]">
            Actividad en tiempo real
          </h3>
          <span className="text-[11px] font-semibold text-[#8C877E]">
            Reacciona o pon multa
          </span>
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

                {/* Foto-prueba vinculada (si sigue dentro de las 24h) */}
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

                {/* Botones de Perdonar / Multa +2.000 pasos en confesiones de caprichos */}
                {isSlip && !isMine && !n.resolution && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onResolveSlip(n, 'forgive')}
                      className="py-2 px-3 rounded-2xl bg-white/85 border border-[#DCE5D8] text-[#3D6A37] text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Perdonar 😇
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveSlip(n, 'fine')}
                      className="py-2 px-3 rounded-2xl bg-[#1F201D] text-white text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-[#F6E6A8]" />
                      Multa +2.000 pasos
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
                      : `🚩 Multa de +2.000 pasos puesta por ${n.resolution.byName}`}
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
