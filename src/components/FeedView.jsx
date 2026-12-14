import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  Zap,
  Ticket,
  Pencil,
  Check,
  Sparkles,
} from 'lucide-react';
import {
  FEED_REACTIONS,
  QUICK_REPAIR_PRESETS,
  REWARD_VOUCHER_PRESETS,
  getEffectiveStepsGoal,
  DEFAULT_GOALS,
} from '../utils/habits';
import {
  formatTimeAgo,
  formatHoursRemaining,
  formatShortDate,
  getTodayKey,
  getWeekKeysForDate,
} from '../utils/dates';

export function ScratchCardOverlay({
  label = 'Rasca para descubrir el reto',
  onReveal,
}) {
  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const revealedRef = useRef(false);
  const strokeCountRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(220, Math.round(rect.width || 300));
    const h = Math.max(76, Math.round(rect.height || 86));
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // Capa texturizada en rosa (#EDD5E2)
    ctx.fillStyle = '#EDD5E2';
    ctx.fillRect(0, 0, w, h);

    // Textura orgánica tipo rasca y gana
    for (let x = 6; x < w; x += 14) {
      for (let y = 6; y < h; y += 14) {
        ctx.fillStyle =
          (x + y) % 28 === 0
            ? 'rgba(255, 255, 255, 0.42)'
            : 'rgba(140, 83, 116, 0.12)';
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Borde interior discontinuo
    ctx.strokeStyle = 'rgba(140, 83, 116, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.setLineDash([]);

    // Texto central
    ctx.fillStyle = '#5E354B';
    ctx.font = '800 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`✨ ${label}`, w / 2, h / 2);
  }, [label]);

  const scratchAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    strokeCountRef.current += 1;
    if (strokeCountRef.current % 6 === 0) {
      try {
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let transparent = 0;
        const step = 32;
        let sampled = 0;
        for (let i = 3; i < img.length; i += step) {
          sampled += 1;
          if (img[i] < 40) transparent += 1;
        }
        if (sampled > 0 && transparent / sampled > 0.38) {
          revealedRef.current = true;
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            try {
              navigator.vibrate([15, 30, 25]);
            } catch {
              // Ignore
            }
          }
          onReveal && onReveal();
        }
      } catch {
        if (strokeCountRef.current >= 18) {
          revealedRef.current = true;
          onReveal && onReveal();
        }
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={(e) => {
        isDrawingRef.current = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        scratchAt(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (!isDrawingRef.current) return;
        scratchAt(e.clientX, e.clientY);
      }}
      onPointerUp={() => {
        isDrawingRef.current = false;
      }}
      onPointerCancel={() => {
        isDrawingRef.current = false;
      }}
      className="absolute inset-0 w-full h-full rounded-2xl cursor-grab active:cursor-grabbing touch-none z-20"
    />
  );
}

export function RewardVoucherCard({
  voucher,
  onToggleRedeemed,
  onUpdateTitle,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(voucher.title || REWARD_VOUCHER_PRESETS[0]);

  useEffect(() => {
    setDraft(voucher.title || REWARD_VOUCHER_PRESETS[0]);
  }, [voucher.title]);

  const handleSave = (e) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    onUpdateTitle && onUpdateTitle(voucher.id, clean);
    setEditing(false);
  };

  return (
    <div
      className={`rounded-[26px] p-4 border-2 border-dashed transition-all relative overflow-hidden ${
        voucher.redeemed
          ? 'bg-[#FAF7F2] border-[#D8D1C5] opacity-80'
          : 'bg-[#F6E6A8]/85 border-[#C9A842] shadow-[0_4px_16px_rgba(142,115,36,0.08)]'
      }`}
    >
      {/* Muescas laterales estilo vale coleccionable */}
      <span className="w-4 h-4 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] absolute -left-2 top-1/2 -translate-y-1/2" />
      <span className="w-4 h-4 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] absolute -right-2 top-1/2 -translate-y-1/2" />

      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <Ticket className="w-4 h-4 text-[#7A6017] shrink-0" />
          <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#7A6017]">
            VALE SINTONÍA &gt; 8,5 · {voucher.weekLabel}
          </span>
        </div>

        {!voucher.redeemed && onUpdateTitle && !editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80 text-[#1F201D] inline-flex items-center gap-1"
          >
            <Pencil className="w-2.5 h-2.5" />
            Cambiar
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {REWARD_VOUCHER_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDraft(preset)}
                className={`text-[10px] font-bold px-2 py-1 rounded-full border ${
                  draft === preset
                    ? 'bg-[#1F201D] text-white border-[#1F201D]'
                    : 'bg-white text-[#1F201D] border-[#DFC76C]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              maxLength={60}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-[#DFC76C] text-xs font-bold focus:outline-none"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-[#1F201D] text-white text-xs font-bold"
            >
              OK
            </button>
          </div>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p
              className={`text-sm font-extrabold leading-snug ${
                voucher.redeemed
                  ? 'line-through text-[#7B756C]'
                  : 'text-[#1F201D]'
              }`}
            >
              {voucher.title}
            </p>
            <p className="text-[10px] font-semibold text-[#6E5611] mt-0.5">
              Medias: {Number(voucher.myAvg || 0).toFixed(1)} &amp;{' '}
              {Number(voucher.partnerAvg || 0).toFixed(1)}
            </p>
          </div>

          {onToggleRedeemed && (
            <button
              type="button"
              onClick={() => onToggleRedeemed(voucher.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 flex items-center gap-1 transition-all active:scale-95 ${
                voucher.redeemed
                  ? 'bg-[#DCE5D8] text-[#2F5329]'
                  : 'bg-[#1F201D] text-white'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              {voucher.redeemed ? 'Canjeado ✓' : 'Canjear'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function WaxSealBadge({
  resolution,
  targetStepsToday = 0,
  targetBaseGoal = 10000,
}) {
  if (!resolution) return null;

  if (resolution.type === 'forgive') {
    return (
      <div className="pt-1">
        <span className="hd-wax-seal inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#DCE4EC] border-2 border-[#9EB8D1] text-[#233E59] text-[11px] font-extrabold shadow-xs -rotate-1">
          <span>😇</span>
          <span>PERDONADO · {resolution.byName}</span>
        </span>
      </div>
    );
  }

  if (resolution.type === 'repair') {
    const whenPart = resolution?.whenLabel ? ` (${resolution.whenLabel})` : '';
    return (
      <div className="pt-1">
        <span className="hd-wax-seal inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#DCE5D8] border-2 border-[#A4C19D] text-[#264621] text-[11px] font-extrabold shadow-xs -rotate-1">
          <span>🌱</span>
          <span>
            REPARACIÓN{whenPart}: &ldquo;{resolution.habitTitle}&rdquo;
            {resolution.completed ? ' ✓' : ''}
          </span>
        </span>
      </div>
    );
  }

  // Multa +1.500 / +3.000 pasos en melocotón (#F2DDD0) con barra en vivo vinculada a los pasos hoy
  const fineSteps = Number(resolution?.steps) || 1500;
  const level =
    resolution?.level || (fineSteps >= 3000 ? 2 : fineSteps === 1500 ? 1 : 1);
  const whenPart = resolution?.whenLabel ? ` (${resolution.whenLabel})` : '';

  // Cálculo del avance del tramo extra de multa respecto a los pasos sincronizados hoy
  const totalWithFine = targetBaseGoal + fineSteps;
  const fineProgressSteps =
    targetStepsToday >= totalWithFine
      ? fineSteps
      : targetStepsToday > targetBaseGoal
      ? targetStepsToday - targetBaseGoal
      : Math.min(fineSteps, targetStepsToday);
  const finePct = Math.min(
    100,
    Math.max(0, Math.round((fineProgressSteps / Math.max(1, fineSteps)) * 100))
  );
  const fineDone = targetStepsToday >= totalWithFine;

  return (
    <div className="pt-1.5 space-y-2">
      <span className="hd-wax-seal inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#F2DDD0] border-2 border-[#DFAF95] text-[#6E361B] text-[11px] font-extrabold shadow-xs -rotate-1">
        <span>🚩</span>
        <span>
          MULTA NIVEL {level} · +{fineSteps.toLocaleString('es-ES')} PASOS
          {whenPart}
        </span>
      </span>

      <div className="bg-white/85 rounded-2xl px-3 py-2 border border-[#E8C9B7] space-y-1">
        <div className="flex items-center justify-between text-[10px] font-bold text-[#6E361B]">
          <span>
            {fineDone
              ? '¡Multa superada hoy! ✓'
              : `Progreso pasos hoy: ${targetStepsToday.toLocaleString(
                  'es-ES'
                )} / ${totalWithFine.toLocaleString('es-ES')}`}
          </span>
          <span className="font-mono">{fineDone ? '100%' : `${finePct}%`}</span>
        </div>
        <div className="h-2 rounded-full bg-[#F2DDD0]/70 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              fineDone ? 'bg-[#7FA878]' : 'bg-[#DE9D7C]'
            }`}
            style={{ width: `${fineDone ? 100 : finePct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function JudgmentActionGrid({
  notif,
  onResolveSlip,
  onConfirmQuickRepair,
  onOpenRepair,
}) {
  const [showQuickRepairs, setShowQuickRepairs] = useState(false);

  return (
    <div className="space-y-2 pt-1">
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onResolveSlip(notif, 'forgive')}
          className="py-2 px-2 rounded-2xl bg-[#DCE4EC]/85 border border-[#B8CCE0] text-[#1F201D] text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-[#3B5672] shrink-0" />
          <span>Perdonar 😇</span>
        </button>

        <button
          type="button"
          onClick={() => setShowQuickRepairs((prev) => !prev)}
          className={`py-2 px-2 rounded-2xl border text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform ${
            showQuickRepairs
              ? 'bg-[#5B7A56] border-[#5B7A56] text-white'
              : 'bg-[#DCE5D8] border-[#B5CCB0] text-[#1F201D]'
          }`}
        >
          <Sprout className="w-3.5 h-3.5 shrink-0" />
          <span>Reparación 🌱</span>
        </button>

        <button
          type="button"
          onClick={() => onResolveSlip(notif, 'fine1')}
          className="py-2 px-2 rounded-2xl bg-[#F2DDD0] border border-[#E2BCA6] text-[#1F201D] text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
        >
          <span>Nivel 1</span>
          <span className="text-[10px] font-extrabold text-[#8A4422]">
            +1.500 🚩
          </span>
        </button>

        <button
          type="button"
          onClick={() => onResolveSlip(notif, 'fine2')}
          className="py-2 px-2 rounded-2xl bg-[#1F201D] text-white text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
        >
          <AlertTriangle className="w-3 h-3 text-[#F6E6A8] shrink-0" />
          <span>Nivel 2</span>
          <span className="text-[10px] font-bold text-[#F2DDD0]">
            +3.000 🚩🚩
          </span>
        </button>
      </div>

      {/* 3 píldoras de sugerencia rápida en un toque al elegir Reparación positiva */}
      {showQuickRepairs && (
        <div className="bg-white/95 rounded-2xl p-2.5 border border-[#C6D6C0] space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#3D6A37]">
              Elige reparación en un toque (hoy):
            </span>
            <button
              type="button"
              onClick={() => onOpenRepair(notif)}
              className="text-[10px] font-bold text-[#5B7A56] underline"
            >
              Otra...
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_REPAIR_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  if (onConfirmQuickRepair) {
                    onConfirmQuickRepair(notif, preset, 'today');
                  } else {
                    onOpenRepair(notif);
                  }
                }}
                className="text-[11px] font-bold px-2.5 py-1.5 rounded-full bg-[#DCE5D8]/80 hover:bg-[#DCE5D8] border border-[#B5CCB0] text-[#1F201D] active:scale-95 transition-transform"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function FeedView({
  notifications,
  allSlips = [],
  proofs = [],
  flashChallenges = [],
  repairs = [],
  rewardVouchers = [],
  myUid,
  partnerUid,
  myName = 'Tú',
  partnerName = 'tu pareja',
  myTodayLog = {},
  partnerTodayLog = {},
  myGoals = DEFAULT_GOALS,
  partnerGoals = DEFAULT_GOALS,
  onToggleReaction,
  onResolveSlip,
  onConfirmRepair,
  onCancelOwnSlip,
  onOpenRepair,
  onScratchFlashChallenge,
  onToggleVoucherRedeemed,
  onUpdateVoucherTitle,
  onOpenPhoto,
}) {
  const todayKey = getTodayKey();
  const currentWeekKeys = useMemo(() => getWeekKeysForDate(todayKey), [todayKey]);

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

  // Balanza de Karma Semanal: retos flash y reparaciones cumplidas esta semana
  const karmaStats = useMemo(() => {
    const myFlashDone = flashChallenges.filter(
      (c) =>
        c.targetUid === myUid &&
        c.completed &&
        c.completedDateKey &&
        currentWeekKeys.includes(c.completedDateKey)
    ).length;

    const myRepairsDone = repairs.filter(
      (r) =>
        r.targetUid === myUid &&
        r.completed &&
        r.completedDateKey &&
        currentWeekKeys.includes(r.completedDateKey)
    ).length;

    const partnerFlashDone = partnerUid
      ? flashChallenges.filter(
          (c) =>
            c.targetUid === partnerUid &&
            c.completed &&
            c.completedDateKey &&
            currentWeekKeys.includes(c.completedDateKey)
        ).length
      : 0;

    const partnerRepairsDone = partnerUid
      ? repairs.filter(
          (r) =>
            r.targetUid === partnerUid &&
            r.completed &&
            r.completedDateKey &&
            currentWeekKeys.includes(r.completedDateKey)
        ).length
      : 0;

    const myPoints = myFlashDone + myRepairsDone;
    const partnerPoints = partnerFlashDone + partnerRepairsDone;
    const total = myPoints + partnerPoints;
    const mySharePct = total === 0 ? 50 : Math.round((myPoints / total) * 100);

    return {
      myPoints,
      partnerPoints,
      mySharePct,
      partnerSharePct: 100 - mySharePct,
    };
  }, [flashChallenges, repairs, myUid, partnerUid, currentWeekKeys]);

  // Retos flash recibidos esta semana que aún no se han rascado
  const unrevealedIncomingFlashes = useMemo(() => {
    const now = Date.now();
    return flashChallenges.filter(
      (c) =>
        c.targetUid === myUid &&
        !c.completed &&
        !c.scratchedAt &&
        (!c.expiresAt || c.expiresAt > now)
    );
  }, [flashChallenges, myUid]);

  const getStepsForTargetUid = (targetUid) => {
    if (targetUid === myUid) {
      return {
        steps: Number(myTodayLog?.steps?.count) || 0,
        baseGoal: getEffectiveStepsGoal(myGoals, myTodayLog, 0),
      };
    }
    return {
      steps: Number(partnerTodayLog?.steps?.count) || 0,
      baseGoal: getEffectiveStepsGoal(partnerGoals, partnerTodayLog, 0),
    };
  };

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
      <style>{`
        @keyframes hdSealDrop {
          0% { opacity: 0; transform: scale(1.45) rotate(-8deg); }
          70% { opacity: 1; transform: scale(0.96) rotate(-1deg); }
          100% { opacity: 1; transform: scale(1) rotate(-1.5deg); }
        }
        .hd-wax-seal {
          animation: hdSealDrop 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>

      {/* 0. Cabecera: Balanza de Karma Semanal (salvia vs rosa) */}
      {partnerUid && (
        <div className="bg-white/90 rounded-[28px] p-4 border border-[#EDE7DC] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F6A61] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#5B7A56]" />
              Balanza de Karma Semanal
            </span>
            <span className="text-[10px] font-bold text-[#8C877E]">
              Retos 24h + Reparaciones
            </span>
          </div>

          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-[#3D6A37]">
              {myName}: {karmaStats.myPoints}
            </span>
            <span className="text-[#8C5374]">
              {partnerName}: {karmaStats.partnerPoints}
            </span>
          </div>

          <div className="h-3.5 rounded-full bg-[#EFEAE0] overflow-hidden flex p-0.5 gap-0.5">
            <div
              className="h-full rounded-l-full bg-[#DCE5D8] border border-[#9BB794] transition-all duration-500"
              style={{ width: `${Math.max(12, karmaStats.mySharePct)}%` }}
            />
            <div
              className="h-full rounded-r-full bg-[#EDD5E2] border border-[#D4A5BF] transition-all duration-500"
              style={{ width: `${Math.max(12, karmaStats.partnerSharePct)}%` }}
            />
          </div>
        </div>
      )}

      {/* Vales de Recompensa Semanal (> 8,5 ambos) */}
      {rewardVouchers.length > 0 && (
        <div className="space-y-2.5">
          {rewardVouchers.map((v) => (
            <RewardVoucherCard
              key={v.id}
              voucher={v}
              onToggleRedeemed={onToggleVoucherRedeemed}
              onUpdateTitle={onUpdateVoucherTitle}
            />
          ))}
        </div>
      )}

      {/* Retos Flash 24h con Efecto Rasca y Gana */}
      {unrevealedIncomingFlashes.map((challenge) => (
        <div
          key={challenge.id}
          className="relative rounded-[28px] p-4 bg-[#F6E6A8]/85 border border-[#E2CA6E] overflow-hidden min-h-[88px] flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7A6017] flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" />
              Reto sorpresa de {challenge.senderName} (+1.0 pt)
            </p>
            <p className="text-sm font-extrabold text-[#1F201D] mt-0.5">
              {challenge.title}
            </p>
          </div>

          <ScratchCardOverlay
            label="Rasca para descubrir el reto"
            onReveal={() =>
              onScratchFlashChallenge && onScratchFlashChallenge(challenge)
            }
          />
        </div>
      ))}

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

      {/* 2. Desplegable de Juicios tipo Ticket Editorial */}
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
                  ? 'bg-[#F2DDD0] text-[#8A4422]'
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
                      ? 'bg-[#1F201D] text-white'
                      : outgoingPending.length > 0
                      ? 'bg-[#F6E6A8] text-[#6E5611]'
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
                No hay pecados pendientes ni juicios recientes. Cuando uno de los dos confiese un capricho, aparecerá aquí en formato ticket.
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
                        className="relative rounded-2xl p-3.5 bg-[#FAF7F2] border-2 border-dashed border-[#DFC76C] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#E6DFD3] pb-1.5">
                          <span className="font-mono text-[10px] font-bold uppercase text-[#7A6017]">
                            TICKET PROPIO · {dateLabel}
                            {n.slipTime ? ` · ${n.slipTime}` : ''}
                          </span>
                          {onCancelOwnSlip && (
                            <button
                              type="button"
                              onClick={() => onCancelOwnSlip(n)}
                              className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-white text-[#8C877E] hover:text-[#9E2A2B] inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              Retirar
                            </button>
                          )}
                        </div>

                        <p className="font-mono text-xs font-bold text-[#1F201D] leading-snug">
                          🍪 {n.slipText || n.message}
                        </p>

                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-xl bg-[#F6E6A8]/65 text-[#6E5611] inline-flex items-center gap-1">
                          <Hourglass className="w-3 h-3" />
                          Esperando veredicto de {partnerName}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={n.id}
                      className="relative rounded-2xl p-3.5 bg-[#FAF7F2] border-2 border-dashed border-[#D8C7BC] space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#E2D6CE] pb-1.5">
                        <span className="font-mono text-[10px] font-extrabold uppercase text-[#8A4422]">
                          TICKET · {n.senderName}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-[#7B756C] capitalize">
                          {dateLabel}
                          {n.slipTime ? ` · ${n.slipTime}` : ''}
                        </span>
                      </div>

                      <p className="font-mono text-xs font-bold text-[#1F201D] leading-snug">
                        🍪 {n.slipText ? `"${n.slipText}"` : n.message}
                      </p>

                      <JudgmentActionGrid
                        notif={n}
                        onResolveSlip={onResolveSlip}
                        onConfirmQuickRepair={onConfirmRepair}
                        onOpenRepair={onOpenRepair}
                      />
                    </div>
                  );
                })}

                {resolvedJudgments.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8C877E]">
                      Tickets sentenciados
                    </p>
                    {resolvedJudgments.map((n) => {
                      const isMine = n.senderUid === myUid;
                      const stepsInfo = getStepsForTargetUid(n.senderUid);
                      return (
                        <div
                          key={n.id}
                          className="rounded-2xl p-3.5 bg-[#FAF7F2] border border-dashed border-[#D8D1C5] space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-mono text-xs text-[#1F201D] leading-snug">
                              <strong className="font-extrabold">
                                {isMine ? 'TÚ' : n.senderName.toUpperCase()}
                              </strong>{' '}
                              ·{' '}
                              {n.slipText
                                ? `"${n.slipText}" 🍪`
                                : n.message}
                            </p>
                            <span className="font-mono text-[10px] text-[#8C877E] shrink-0">
                              {n.slipTime || formatTimeAgo(n.createdAt)}
                            </span>
                          </div>
                          <WaxSealBadge
                            resolution={n.resolution}
                            targetStepsToday={stepsInfo.steps}
                            targetBaseGoal={stepsInfo.baseGoal}
                          />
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

      {/* 3. Diario de Abordo: hilo vertical continuo en carbón tenue */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-extrabold text-[#1F201D]">
            Diario de Abordo
          </h3>
          <span className="text-[10px] font-semibold text-[#8C877E]">
            Últimas 24h
          </span>
        </div>

        {notifications.length === 0 ? (
          <div className="bg-white/70 rounded-[28px] p-8 border border-[#EDE7DC] text-center">
            <Bell className="w-8 h-8 text-[#C5BEB2] mx-auto mb-2" />
            <p className="text-sm font-bold text-[#1F201D]">
              Todavía no hay actividad
            </p>
            <p className="text-xs text-[#8C877E] mt-1">
              Completa un hábito hoy para estrenar el diario.
            </p>
          </div>
        ) : (
          <div className="relative pl-5 space-y-3">
            {/* Hilo vertical continuo en carbón tenue */}
            <div className="pointer-events-none absolute left-[7px] top-3 bottom-3 w-[2px] bg-[#1F201D]/15 rounded-full" />

            {notifications.map((n) => {
              const isMine = n.senderUid === myUid;
              const linkedProof = n.proofId ? proofById[n.proofId] : null;
              const isSlip = n.type === 'slip';
              const isCare = n.type === 'care';
              const reactions = n.reactions || {};
              const stepsInfo = getStepsForTargetUid(n.senderUid);

              const dotColor = isSlip
                ? '#DE9D7C'
                : isCare
                ? '#88A7C7'
                : n.type === 'cheer'
                ? '#CE92B4'
                : '#8FB289';

              return (
                <div key={n.id} className="relative">
                  {/* Nodo en el hilo vertical */}
                  <span
                    className="w-3 h-3 rounded-full border-2 border-[#FAF7F2] absolute -left-[18px] top-5 shadow-xs"
                    style={{ backgroundColor: dotColor }}
                  />

                  <div
                    className={`rounded-3xl p-4 space-y-2.5 ${
                      isSlip
                        ? 'bg-[#FAF7F2] border-2 border-dashed border-[#D8C7BC]'
                        : isCare
                        ? 'bg-[#DCE4EC]/65 border border-[#B8CCE0]'
                        : n.type === 'cheer'
                        ? 'bg-[#EDD5E2]/55 border border-[#E5C6D7]'
                        : n.type === 'repair'
                        ? 'bg-[#DCE5D8]/65 border border-[#B5CCB0]'
                        : n.type === 'fine'
                        ? 'bg-[#F2DDD0]/65 border border-[#E4C2AE]'
                        : isMine
                        ? 'bg-white/90 border border-[#EDE7DC]'
                        : 'bg-[#DCE5D8]/55 border border-[#CFDDC9]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-sm text-[#1F201D] leading-snug ${
                          isSlip ? 'font-mono text-xs' : ''
                        }`}
                      >
                        <strong className="font-extrabold">
                          {isMine ? 'Tú' : n.senderName}
                        </strong>{' '}
                        {n.message}
                      </p>
                      <span className="font-mono text-[10px] font-semibold text-[#7B756C] shrink-0 mt-0.5">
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
                        onConfirmQuickRepair={onConfirmRepair}
                        onOpenRepair={onOpenRepair}
                      />
                    )}

                    {isSlip && isMine && !n.resolution && (
                      <div className="font-mono text-[11px] font-bold px-3 py-1.5 rounded-xl bg-[#F6E6A8]/65 text-[#7A6017] inline-flex items-center gap-1.5">
                        <Hourglass className="w-3.5 h-3.5" />
                        Pendiente de que {partnerName} juzgue
                      </div>
                    )}

                    {n.resolution && (
                      <WaxSealBadge
                        resolution={n.resolution}
                        targetStepsToday={stepsInfo.steps}
                        targetBaseGoal={stepsInfo.baseGoal}
                      />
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
                                : 'bg-white/75 border border-[#E6DFD3] text-[#5E5951]'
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
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
