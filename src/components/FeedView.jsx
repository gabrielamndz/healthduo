import React from 'react';
import { Bell, Send, Sparkles } from 'lucide-react';
import { CHEER_MESSAGES } from '../utils/habits';
import { formatTimeAgo } from '../utils/dates';

export default function FeedView({
  notifications,
  myUid,
  partnerProfile,
  onSendCheer,
}) {
  return (
    <div className="space-y-4 pb-28">
      {/* Barra rápida para picar/animar */}
      <div className="bg-white/90 rounded-[28px] p-4 border border-[#EDE7DC]">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-[#C985A8]" />
          <h3 className="text-sm font-extrabold text-[#1F201D]">
            {partnerProfile
              ? `Enviar ánimo rápido a ${partnerProfile.firstName}`
              : 'Mensajes de ánimo'}
          </h3>
        </div>
        {partnerProfile ? (
          <div className="flex flex-wrap gap-2">
            {CHEER_MESSAGES.map((msg) => (
              <button
                key={msg}
                onClick={() => onSendCheer(msg)}
                className="text-xs font-semibold px-3.5 py-2 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] active:scale-95 transition-transform flex items-center gap-1.5"
              >
                <span>{msg}</span>
                <Send className="w-3 h-3 text-[#8C877E]" />
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#7B756C]">
            Cuando enlaces tu cuenta con tu pareja en <strong>Perfil</strong>, aquí veréis al instante cada hábito completado, cada capricho confesado y los mensajes de ánimo.
          </p>
        )}
      </div>

      {/* Historial en vivo */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-extrabold text-[#1F201D]">
            Actividad en tiempo real
          </h3>
          <span className="text-[11px] font-semibold text-[#8C877E]">
            Últimos avisos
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
            return (
              <div
                key={n.id}
                className={`rounded-3xl p-4 border ${
                  n.type === 'cheer'
                    ? 'bg-[#EDD5E2]/60 border-[#E5C6D7]'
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
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
