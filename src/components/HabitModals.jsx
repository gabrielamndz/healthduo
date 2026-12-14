import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Check,
  Cookie,
  Dumbbell,
  Footprints,
  Smartphone,
  Moon,
  Plus,
  Trash2,
  ExternalLink,
  Copy,
  Camera,
  Send,
  Sparkles,
  Clock,
  AlertTriangle,
  Loader2,
  Zap,
  Trophy,
  Lock,
  Sprout,
  PauseCircle,
  HeartHandshake,
  Play,
  Ticket,
  ChevronRight,
} from 'lucide-react';
import {
  MEAL_SLOTS,
  SPORTS_LIST,
  RECOVERY_SPORTS_LIST,
  SLIP_PRESETS,
  REPAIR_HABIT_PRESETS,
  REWARD_VOUCHER_PRESETS,
  PAUSE_REASONS,
  CUSTOM_COLORS,
  DEFAULT_CHEER_MESSAGES,
  FLASH_CHALLENGE_PRESETS,
  CORE_HABITS,
  getEatProgress,
  getStepsProgress,
  getSleepProgress,
  getEffectiveStepsGoal,
  getHabitCompletionRatio,
  hoursToHoursMinutes,
  formatSleepDuration,
  isHabitDone,
  computeEatProgressFromMeals,
  isTimeBeforeOrEqualTarget,
} from '../utils/habits';
import UserAvatar from './UserAvatar';
import { compressImageToDataUrl } from '../utils/images';
import {
  formatHoursRemaining,
  formatShortDate,
  parseDateKey,
  formatDateKey,
  getTodayKey,
} from '../utils/dates';

function ModalShell({ title, subtitle, bg, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF7F2] rounded-t-[32px] sm:rounded-[32px] p-5 pb-8 safe-bottom max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-[#DDD6C9] rounded-full mx-auto mb-4 sm:hidden" />
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: bg || '#DCE5D8' }}
            >
              <span className="w-3 h-3 rounded-full bg-[#1F201D]/70" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-[#1F201D] leading-tight">
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-[#7B756C] mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#EFEAE0] flex items-center justify-center text-[#1F201D]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function PhotoProofPicker({ photoData, onPhotoChange, busy, setBusy }) {
  const [err, setErr] = useState('');

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    setBusy(true);
    try {
      const compressed = await compressImageToDataUrl(file, 640, 0.66);
      onPhotoChange(compressed);
    } catch (error) {
      setErr(error.message || 'No se pudo procesar la foto.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC] mb-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-[#1F201D] flex items-center gap-1.5">
          <Camera className="w-4 h-4 text-[#5B7A56]" />
          Pruebas! (opcional · 24h)
        </span>
        {photoData && (
          <button
            type="button"
            onClick={() => onPhotoChange(null)}
            className="text-[11px] font-semibold text-[#9E2A2B]"
          >
            Quitar
          </button>
        )}
      </div>

      {photoData ? (
        <div className="relative rounded-2xl overflow-hidden border border-[#E6DFD3]">
          <img
            src={photoData}
            alt="Prueba"
            className="w-full h-44 object-cover"
          />
          <span className="absolute bottom-2 right-2 text-[10px] font-bold bg-black/65 text-white px-2.5 py-1 rounded-full">
            Desaparece en 24h
          </span>
        </div>
      ) : (
        <label className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border border-dashed border-[#CFC7B9] bg-[#FAF7F2] text-xs font-semibold text-[#5E5951] cursor-pointer active:scale-[0.99] transition-transform">
          {busy ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Comprimiendo foto...
            </>
          ) : (
            <>
              <Camera className="w-4 h-4" />
              Hacer foto o elegir de la galería
            </>
          )}
          <input
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
            disabled={busy}
          />
        </label>
      )}

      {err && <p className="text-[11px] font-semibold text-[#9E2A2B] mt-2">{err}</p>}
    </div>
  );
}

function MealPetalSwipeCard({
  slot,
  active,
  stampedTime,
  onToggle,
  isSatellite = false,
}) {
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef(0);
  const movedRef = useRef(false);

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    startXRef.current = e.clientX;
    movedRef.current = false;
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - startXRef.current;
    if (Math.abs(dx) > 6) movedRef.current = true;
    const clamped = Math.max(0, Math.min(92, dx));
    setDragX(clamped);
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (dragX >= 52) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(15);
        } catch {
          // Ignore
        }
      }
      if (!active) onToggle(slot.id, true);
    } else if (!movedRef.current) {
      onToggle(slot.id);
    }
    setDragX(0);
  };

  const handlePointerCancel = () => {
    setDragging(false);
    setDragX(0);
  };

  const pillClasses = isSatellite
    ? active
      ? 'bg-[#F6E6A8] border-2 border-dashed border-[#C7A948] text-[#1F201D]'
      : 'bg-[#F6E6A8]/45 border-2 border-dashed border-[#DFC76C] text-[#5E5228]'
    : active
    ? 'bg-[#DCE5D8] border border-[#9BB794] text-[#1F201D]'
    : 'bg-[#DCE5D8]/45 border border-[#C6D6C0] text-[#3F4D3C]';

  return (
    <div className="relative overflow-hidden rounded-full select-none touch-pan-y">
      {/* Pista revelada al deslizar */}
      <div
        className={`absolute inset-0 rounded-full flex items-center pl-4 gap-1.5 text-xs font-extrabold ${
          isSatellite
            ? 'bg-[#F6E6A8] text-[#5B460B]'
            : 'bg-[#DCE5D8] text-[#2F5329]'
        }`}
        style={{ opacity: dragX > 4 ? Math.min(1, dragX / 45) : 0 }}
      >
        <Check className="w-4 h-4 stroke-[2.5]" />
        <span>Estampar hora</span>
      </div>

      {/* Cápsula deslizable con rebote elástico */}
      <div
        role="button"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        style={{
          transform: `translateX(${dragX}px)`,
          transition: dragging
            ? 'none'
            : 'transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
        className={`relative flex items-center justify-between px-4 py-3 rounded-full cursor-pointer shadow-[0_2px_10px_rgba(31,32,29,0.03)] ${pillClasses}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-base leading-none">{slot.emoji}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-extrabold leading-tight truncate">
                {slot.label}
              </span>
              {isSatellite && (
                <span className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-white/80 text-[#7A6017]">
                  Satélite · Opcional
                </span>
              )}
            </div>
            <p className="text-[10px] font-medium text-[#524E47] truncate">
              {active
                ? 'Registrado · toca para desmarcar'
                : 'Toca o desliza → para marcar'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {active && stampedTime && (
            <span className="font-mono text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-white/85 text-[#1F201D] border border-black/10">
              {stampedTime}
            </span>
          )}
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
              active
                ? 'bg-[#1F201D] text-white'
                : 'bg-white/80 border border-[#CFC7B9] text-[#8C877E]'
            }`}
          >
            {active ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

export function EatModal({ log, onSave, onSaveSlip, onClose }) {
  const initialProg = getEatProgress(log);
  const existingSlips = log?.eat?.slips || [];
  const initialMealTimes = log?.eat?.mealTimes || {};

  const [meals, setMeals] = useState(initialProg.meals);
  const [mealTimes, setMealTimes] = useState(initialMealTimes);
  const [slipText, setSlipText] = useState('');
  const [photoData, setPhotoData] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const prog = computeEatProgressFromMeals(meals);

  const toggleMeal = (id, forceOn = null) => {
    const nextVal = typeof forceOn === 'boolean' ? forceOn : !meals[id];
    setMeals((prev) => ({ ...prev, [id]: nextVal }));
    setMealTimes((prev) => {
      const next = { ...prev };
      if (nextVal) {
        if (!next[id]) {
          next[id] = new Date().toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
          });
        }
      } else {
        delete next[id];
      }
      return next;
    });
  };

  const handleToggleCoreAll = () => {
    const nowStr = new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });
    if (prog.coreCount === 3) {
      setMeals({
        desayuno: false,
        comida: false,
        merienda: false,
        cena: false,
      });
      setMealTimes({});
    } else {
      setMeals((prev) => ({
        ...prev,
        desayuno: true,
        comida: true,
        cena: true,
      }));
      setMealTimes((prev) => ({
        ...prev,
        desayuno: prev.desayuno || nowStr,
        comida: prev.comida || nowStr,
        cena: prev.cena || nowStr,
      }));
    }
  };

  const handleSaveMeals = () => {
    const newlyTicked = MEAL_SLOTS.filter(
      (m) => meals[m.id] && !initialProg.meals[m.id]
    ).map((m) => m.label);

    let msg = null;
    if (photoData && prog.isComplete) {
      msg = `¡ha completado las ${prog.count}/${prog.total} comidas bien (con prueba 📸)! 🥗✨`;
    } else if (photoData) {
      msg = `ha registrado comidas (${prog.count}/${prog.total}) con prueba 📸🥗`;
    } else if (prog.isComplete && !initialProg.isComplete) {
      msg = `¡ha completado las ${prog.count}/${prog.total} comidas bien! 🥗✨`;
    } else if (newlyTicked.length > 0) {
      msg = `comió bien: ${newlyTicked.join(', ')} (${prog.count}/${prog.total}) 🥗`;
    }

    onSave(
      {
        done: prog.isComplete,
        meals,
        mealTimes,
        slips: existingSlips,
      },
      msg,
      photoData
    );
    onClose();
  };

  const handleAddSlip = (text) => {
    const clean = text.trim();
    if (!clean) return;
    const now = new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const nextSlips = [...existingSlips, { text: clean, time: now }];
    onSaveSlip(
      {
        done: prog.isComplete,
        meals,
        mealTimes,
        slips: nextSlips,
      },
      clean
    );
    setSlipText('');
  };

  const handleRemoveSlip = (idx) => {
    const nextSlips = existingSlips.filter((_, i) => i !== idx);
    onSave(
      {
        done: prog.isComplete,
        meals,
        mealTimes,
        slips: nextSlips,
      },
      null,
      null
    );
  };

  const mainMeals = MEAL_SLOTS.filter((m) => !m.optional);
  const meriendaSlot = MEAL_SLOTS.find((m) => m.optional);

  return (
    <ModalShell
      title="Comer bien"
      subtitle="Desayuno, comida y cena (merienda satélite opcional)"
      bg="#DCE5D8"
      onClose={onClose}
    >
      {/* Selector de Comidas en Pétalos con Swipe */}
      <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC] mb-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <p className="text-xs font-extrabold text-[#1F201D]">
              Pétalos de hoy ({prog.count}/{prog.total})
              {prog.isComplete ? ' · 100% ✓' : ''}
            </p>
            <p className="text-[11px] text-[#8C877E]">
              Desliza a la derecha o toca cada cápsula
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleCoreAll}
            className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] text-[#5B7A56] shrink-0"
          >
            {prog.coreCount === 3 ? 'Limpiar' : 'Las 3 ✓'}
          </button>
        </div>

        {/* Barra de progreso */}
        <div className="grid grid-cols-4 gap-1.5 mb-3.5">
          {MEAL_SLOTS.map((m) => (
            <div
              key={m.id}
              className={`h-2 rounded-full transition-colors ${
                meals[m.id]
                  ? m.optional
                    ? 'bg-[#E5C558]'
                    : 'bg-[#7FA878]'
                  : m.optional
                  ? 'bg-[#F6E6A8]/45 border border-dashed border-[#DFC76C]'
                  : 'bg-[#EFEAE0]'
              }`}
            />
          ))}
        </div>

        {/* 3 cápsulas principales en salvia (#DCE5D8) */}
        <div className="space-y-2">
          {mainMeals.map((m) => (
            <MealPetalSwipeCard
              key={m.id}
              slot={m}
              active={meals[m.id]}
              stampedTime={mealTimes[m.id]}
              onToggle={toggleMeal}
            />
          ))}
        </div>

        {/* Píldora satélite con borde discontinuo en mantequilla (#F6E6A8) para Merienda */}
        {meriendaSlot && (
          <div className="mt-2.5 pt-2.5 border-t border-dashed border-[#E6DFD3]">
            <MealPetalSwipeCard
              slot={meriendaSlot}
              active={meals[meriendaSlot.id]}
              stampedTime={mealTimes[meriendaSlot.id]}
              onToggle={toggleMeal}
              isSatellite
            />
          </div>
        )}
      </div>

      <PhotoProofPicker
        photoData={photoData}
        onPhotoChange={setPhotoData}
        busy={photoBusy}
        setBusy={setPhotoBusy}
      />

      <button
        type="button"
        onClick={handleSaveMeals}
        disabled={photoBusy}
        className="w-full py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 mb-5 bg-[#1F201D] text-white active:scale-[0.99] transition-transform"
      >
        <Check className="w-4 h-4" />
        {photoData
          ? `Guardar comidas (${prog.count}/${prog.total}) + prueba 📸`
          : `Guardar comidas (${prog.count}/${prog.total})`}
      </button>

      {/* Pecados / caprichos */}
      <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC]">
        <div className="flex items-center gap-2 mb-3">
          <Cookie className="w-4 h-4 text-[#9C6245]" />
          <p className="text-xs font-bold uppercase tracking-wider text-[#6F6A61]">
            Pecados y caprichos (confiésalo)
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mb-3">
          {SLIP_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleAddSlip(preset)}
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] hover:bg-[#F2DDD0] transition-colors"
            >
              + {preset}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={slipText}
            onChange={(e) => setSlipText(e.target.value)}
            placeholder="Otra comida mala o antojo..."
            className="flex-1 px-3.5 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#1F201D]"
          />
          <button
            type="button"
            onClick={() => handleAddSlip(slipText)}
            className="px-4 py-2.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold"
          >
            Avisar
          </button>
        </div>

        {existingSlips.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#F0EAE0] space-y-2">
            <p className="text-[11px] font-semibold text-[#8C877E]">
              Pecados registrados:
            </p>
            {existingSlips.map((s, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs bg-[#FAF7F2] px-3 py-2 rounded-xl"
              >
                <span>
                  🍪 <strong>{s.text}</strong>{' '}
                  <span className="font-mono text-[#8C877E]">({s.time})</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveSlip(idx)}
                  className="text-[#9A948A] hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModalShell>
  );
}

export function SportModal({ log, onSave, onClose }) {
  const isRecovery = Boolean(log?.recoveryMode);
  const sport = log?.sport || {
    done: false,
    type: isRecovery ? 'Paseo suave' : 'Gym',
    minutes: isRecovery ? 20 : 45,
  };
  const [selected, setSelected] = useState(
    sport.type || (isRecovery ? 'Paseo suave' : 'Gym')
  );
  const [minutes, setMinutes] = useState(
    sport.minutes || (isRecovery ? 20 : 45)
  );
  const [photoData, setPhotoData] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const orderedSports = isRecovery
    ? [
        ...RECOVERY_SPORTS_LIST,
        ...SPORTS_LIST.filter((s) => !RECOVERY_SPORTS_LIST.includes(s)),
      ]
    : SPORTS_LIST;

  const durationOptions = isRecovery ? [15, 20, 30, 45, 60] : [20, 30, 45, 60, 90];

  const handleSave = () => {
    onSave(
      { done: true, type: selected, minutes: Number(minutes) || 20 },
      photoData
        ? `ha hecho deporte: ${selected} (${minutes} min) con prueba 📸💪`
        : `ha hecho deporte: ${selected} (${minutes} min) 💪`,
      photoData
    );
    onClose();
  };

  const handleUndo = () => {
    onSave({ done: false, type: '', minutes: 0 }, null, null);
    onClose();
  };

  return (
    <ModalShell
      title="Hacer deporte"
      subtitle={
        isRecovery
          ? '🌿 Modo recuperación: paseo suave o estiramientos cuentan'
          : 'Da igual el deporte, lo importante es moverse'
      }
      bg="#EFE5D8"
      onClose={onClose}
    >
      {isRecovery && (
        <div className="mb-3.5 bg-[#DCE4EC]/75 border border-[#B8CCE0] rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-[#2B4764]">
          🛡️ <strong>Refugio activo:</strong> un paseo tranquilo, estiramientos o yoga suave cuentan al 100% sin exigirte de más.
        </div>
      )}

      <p className="text-xs font-bold text-[#6F6A61] mb-2">Elige actividad</p>
      <div className="flex flex-wrap gap-2 mb-4">
        {orderedSports.map((item) => {
          const isGentle = isRecovery && RECOVERY_SPORTS_LIST.includes(item);
          return (
            <button
              key={item}
              onClick={() => setSelected(item)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-semibold transition-all ${
                selected === item
                  ? 'bg-[#1F201D] text-white'
                  : isGentle
                  ? 'bg-[#DCE5D8]/75 border border-[#B8CEB2] text-[#1F201D]'
                  : 'bg-white border border-[#E6DFD3] text-[#1F201D]'
              }`}
            >
              {isGentle ? `🌿 ${item}` : item}
            </button>
          );
        })}
      </div>

      <p className="text-xs font-bold text-[#6F6A61] mb-2">Duración (minutos)</p>
      <div className="flex gap-2 mb-4">
        {durationOptions.map((m) => (
          <button
            key={m}
            onClick={() => setMinutes(m)}
            className={`flex-1 py-2.5 rounded-2xl text-xs font-bold ${
              Number(minutes) === m
                ? 'bg-[#EFE5D8] border-2 border-[#8A6F4E] text-[#1F201D]'
                : 'bg-white border border-[#E6DFD3] text-[#6F6A61]'
            }`}
          >
            {m}m
          </button>
        ))}
      </div>

      <PhotoProofPicker
        photoData={photoData}
        onPhotoChange={setPhotoData}
        busy={photoBusy}
        setBusy={setPhotoBusy}
      />

      <button
        onClick={handleSave}
        disabled={photoBusy}
        className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-bold text-sm flex items-center justify-center gap-2"
      >
        <Dumbbell className="w-4 h-4" />
        {photoData
          ? `Registrar ${selected} + prueba 📸`
          : `Registrar ${selected} (${minutes} min)`}
      </button>

      {sport.done && (
        <button
          onClick={handleUndo}
          className="w-full mt-2.5 py-2.5 rounded-2xl text-xs font-semibold text-[#8C877E]"
        >
          Desmarcar deporte
        </button>
      )}
    </ModalShell>
  );
}

export function StepsModal({
  log,
  goals,
  fineSteps = 0,
  shortcutToken = '',
  onSave,
  onClose,
}) {
  const isRecovery = Boolean(log?.recoveryMode);
  const rawBaseGoal = goals?.stepsGoal || 10000;
  const effectiveBaseGoal = isRecovery
    ? Math.round(rawBaseGoal * 0.75)
    : rawBaseGoal;
  const totalGoal = getEffectiveStepsGoal(goals, log, fineSteps);
  const current = log?.steps?.count || 0;
  const [val, setVal] = useState(String(current));
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const appOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://healthduo.vercel.app';
  const backgroundApiUrl = `${appOrigin}/api/steps?token=${shortcutToken || 'TU_TOKEN'}&pasos=`;

  const applySteps = (num) => {
    const clean = Math.max(0, Math.round(Number(num) || 0));
    const justHitGoal = current < totalGoal && clean >= totalGoal;
    onSave(
      { count: clean, done: clean >= totalGoal },
      justHitGoal
        ? `¡ha completado los ${totalGoal.toLocaleString('es-ES')} pasos diarios! 👟🔥`
        : null
    );
    onClose();
  };

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(backgroundApiUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const numericVal = Math.max(0, Number(val) || 0);
  const ratio = Math.min(1, numericVal / Math.max(1, totalGoal));
  const pct = Math.round(ratio * 100);
  const fineCleared = fineSteps > 0 && numericVal >= totalGoal;

  return (
    <ModalShell
      title={`${totalGoal.toLocaleString('es-ES')} pasos diarios`}
      subtitle={
        isRecovery
          ? `🛡️ Refugio (-25% sobre ${rawBaseGoal.toLocaleString('es-ES')})${
              fineSteps > 0 ? ` + ${fineSteps.toLocaleString('es-ES')} multa` : ''
            }`
          : fineSteps > 0
          ? `Base ${effectiveBaseGoal.toLocaleString('es-ES')} + ${fineSteps.toLocaleString('es-ES')} por multa 🚩`
          : 'Suma proporcionalmente a tu Health Score hasta el 100%'
      }
      bg="#DCE4EC"
      onClose={onClose}
    >
      {isRecovery && (
        <div className="mb-3 bg-[#DCE4EC]/75 border border-[#B8CCE0] rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-[#2B4764]">
          🛡️ <strong>Refugio activo:</strong> tu meta base baja un 25% hoy ({effectiveBaseGoal.toLocaleString('es-ES')} pasos).
        </div>
      )}

      {fineSteps > 0 && (
        <div
          className={`mb-3 border rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold transition-colors ${
            fineCleared
              ? 'bg-[#DCE5D8] border-[#B5CCB0] text-[#2F5329]'
              : 'bg-[#F2DDD0] border-[#E4C2AE] text-[#7D472D]'
          }`}
        >
          <span className="flex items-center gap-2">
            <span>🚩</span>
            <span>
              Tramo extra de multa: +{fineSteps.toLocaleString('es-ES')} pasos
            </span>
          </span>
          <span className="font-extrabold">
            {fineCleared ? 'Superado ✓' : 'Pendiente'}
          </span>
        </div>
      )}

      <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC] mb-4">
        <div className="flex items-end justify-between mb-2">
          <span className="text-3xl font-extrabold text-[#1F201D]">
            {numericVal.toLocaleString('es-ES')}
          </span>
          <span className="text-xs font-bold text-[#4F6E8E]">
            {pct}% · {ratio.toFixed(2).replace('.', ',')} / 1,00
          </span>
        </div>
        <div className="h-3 bg-[#EFEAE0] rounded-full overflow-hidden mb-4 flex">
          <div
            className="h-full bg-[#7FA1C3] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <input
          type="number"
          inputMode="numeric"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-base font-bold mb-3 focus:outline-none focus:border-[#1F201D]"
        />

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setVal(String(numericVal + 1000))}
            className="py-2 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-xs font-bold"
          >
            +1.000
          </button>
          <button
            type="button"
            onClick={() => setVal(String(numericVal + 2500))}
            className="py-2 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-xs font-bold"
          >
            +2.500
          </button>
          <button
            type="button"
            onClick={() => setVal(String(totalGoal))}
            className="py-2 rounded-xl bg-[#DCE4EC] text-[#1F201D] text-xs font-bold"
          >
            Meta ✓
          </button>
        </div>
      </div>

      <button
        onClick={() => applySteps(val)}
        className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-bold text-sm flex items-center justify-center gap-2 mb-3"
      >
        <Footprints className="w-4 h-4" />
        Guardar pasos ({pct}%)
      </button>

      <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC]">
        <button
          type="button"
          onClick={() => setShowGuide(!showGuide)}
          className="w-full flex items-center justify-between text-left"
        >
          <span className="text-xs font-bold text-[#1F201D] flex items-center gap-2">
            <ExternalLink className="w-4 h-4 text-[#4F6E8E]" />
            Automatizar cada noche a las 23:55 (sin abrir la app)
          </span>
          <span className="text-xs font-semibold text-[#4F6E8E]">
            {showGuide ? 'Ocultar' : 'Ver cómo'}
          </span>
        </button>

        {showGuide && (
          <div className="mt-3 pt-3 border-t border-[#F0EAE0] text-xs text-[#5E5951] space-y-2 leading-relaxed">
            <p>
              Configúralo una vez en <strong>Atajos → Automatización</strong> (Momento del día: <strong>23:55</strong> · Ejecutar inmediatamente):
            </p>
            <ol className="list-decimal pl-4 space-y-1">
              <li>
                <strong>Buscar muestras de Salud:</strong> Tipo <em>Pasos</em>, Fecha de inicio <em>es hoy</em>.
              </li>
              <li>
                <strong>Calcular estadísticas:</strong> <em>Suma</em> de las muestras de Salud.
              </li>
              <li>
                <strong>Obtener contenido de URL</strong> (esto se ejecuta en segundo plano sin abrir Safari) pegando tu URL personal seguida de la variable <em>Estadísticas</em>:
              </li>
            </ol>
            <div className="flex items-center gap-2 bg-[#FAF7F2] p-2.5 rounded-xl border border-[#E6DFD3]">
              <code className="text-[10px] flex-1 truncate font-mono text-[#1F201D]">
                {backgroundApiUrl}[Suma]
              </code>
              <button
                onClick={handleCopyUrl}
                className="px-2.5 py-1 rounded-lg bg-[#1F201D] text-white text-[11px] font-semibold flex items-center gap-1 shrink-0"
              >
                <Copy className="w-3 h-3" />
                {copiedUrl ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

export function ScreenModal({ log, goals, onSave, onClose }) {
  const limit = goals?.screenLimitHours ?? 4;
  const screen = log?.screen || { done: false, hours: '' };
  const [hours, setHours] = useState(
    screen.hours !== undefined && screen.hours !== '' ? String(screen.hours) : ''
  );

  const handleConfirm = (forceDone) => {
    const parsed = hours === '' ? null : Number(hours);
    const isDone =
      typeof forceDone === 'boolean'
        ? forceDone
        : parsed !== null
        ? parsed <= limit
        : !screen.done;

    onSave(
      { done: isDone, hours: parsed },
      isDone
        ? `ha respetado su límite de pantalla (≤ ${limit}h) 📵`
        : parsed !== null
        ? `lleva ${parsed}h de pantalla (límite ${limit}h) 📱`
        : null
    );
    onClose();
  };

  return (
    <ModalShell
      title="Límite de pantalla"
      subtitle={`Tu objetivo personal: máximo ${limit} horas al día`}
      bg="#F2DDD0"
      onClose={onClose}
    >
      <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC] mb-4">
        <label className="block text-xs font-bold text-[#6F6A61] mb-2">
          ¿Cuántas horas llevas? (opcional)
        </label>
        <input
          type="number"
          step="0.5"
          min="0"
          max="24"
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          placeholder={`Ej. ${Math.max(1, limit - 0.5)}`}
          className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-base font-bold focus:outline-none focus:border-[#1F201D]"
        />
        <p className="text-[11px] text-[#8C877E] mt-2">
          Puedes cambiar tu límite diario en cualquier momento desde <strong>Perfil</strong>.
        </p>
      </div>

      <button
        onClick={() => handleConfirm(true)}
        className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-bold text-sm flex items-center justify-center gap-2 mb-2.5"
      >
        <Smartphone className="w-4 h-4" />
        Cumplí mi límite (≤ {limit}h) ✓
      </button>

      {hours !== '' && Number(hours) > limit && (
        <button
          onClick={() => handleConfirm(false)}
          className="w-full py-3 rounded-2xl bg-[#F2DDD0] text-[#7D472D] font-bold text-xs"
        >
          Registrar {hours}h (me pasé)
        </button>
      )}

      {screen.done && (
        <button
          onClick={() => handleConfirm(false)}
          className="w-full mt-2 py-2 text-xs font-semibold text-[#8C877E]"
        >
          Desmarcar como cumplido
        </button>
      )}
    </ModalShell>
  );
}

const WHEEL_HOURS = Array.from({ length: 15 }, (_, i) => i);
const WHEEL_MINUTES = Array.from({ length: 60 }, (_, i) => i);
const WHEEL_ITEM_H = 40;

function SleepDurationWheel({ hours, minutes, onChange }) {
  const hoursRef = useRef(null);
  const minutesRef = useRef(null);
  const lockHoursScrollRef = useRef(false);
  const lockMinutesScrollRef = useRef(false);
  const hoursTimerRef = useRef(null);
  const minutesTimerRef = useRef(null);

  useEffect(() => {
    if (hoursRef.current) {
      lockHoursScrollRef.current = true;
      hoursRef.current.scrollTo({
        top: hours * WHEEL_ITEM_H,
        behavior: 'smooth',
      });
      clearTimeout(hoursTimerRef.current);
      hoursTimerRef.current = setTimeout(() => {
        lockHoursScrollRef.current = false;
      }, 260);
    }
  }, [hours]);

  useEffect(() => {
    if (minutesRef.current) {
      lockMinutesScrollRef.current = true;
      minutesRef.current.scrollTo({
        top: minutes * WHEEL_ITEM_H,
        behavior: 'smooth',
      });
      clearTimeout(minutesTimerRef.current);
      minutesTimerRef.current = setTimeout(() => {
        lockMinutesScrollRef.current = false;
      }, 260);
    }
  }, [minutes]);

  useEffect(() => {
    return () => {
      clearTimeout(hoursTimerRef.current);
      clearTimeout(minutesTimerRef.current);
    };
  }, []);

  const handleHoursScroll = () => {
    if (lockHoursScrollRef.current || !hoursRef.current) return;
    const idx = Math.round(hoursRef.current.scrollTop / WHEEL_ITEM_H);
    const clamped = Math.max(0, Math.min(WHEEL_HOURS.length - 1, idx));
    if (clamped !== hours) {
      onChange(clamped, minutes);
    }
  };

  const handleMinutesScroll = () => {
    if (lockMinutesScrollRef.current || !minutesRef.current) return;
    const idx = Math.round(minutesRef.current.scrollTop / WHEEL_ITEM_H);
    const clamped = Math.max(0, Math.min(WHEEL_MINUTES.length - 1, idx));
    if (clamped !== minutes) {
      onChange(hours, clamped);
    }
  };

  const handleSelectHourItem = (h) => {
    onChange(h, minutes);
    if (hoursRef.current) {
      lockHoursScrollRef.current = true;
      hoursRef.current.scrollTo({
        top: h * WHEEL_ITEM_H,
        behavior: 'smooth',
      });
      clearTimeout(hoursTimerRef.current);
      hoursTimerRef.current = setTimeout(() => {
        lockHoursScrollRef.current = false;
      }, 260);
    }
  };

  const handleSelectMinuteItem = (m) => {
    onChange(hours, m);
    if (minutesRef.current) {
      lockMinutesScrollRef.current = true;
      minutesRef.current.scrollTo({
        top: m * WHEEL_ITEM_H,
        behavior: 'smooth',
      });
      clearTimeout(minutesTimerRef.current);
      minutesTimerRef.current = setTimeout(() => {
        lockMinutesScrollRef.current = false;
      }, 260);
    }
  };

  return (
    <div className="relative bg-white/80 rounded-3xl border border-black/10 overflow-hidden select-none">
      <style>{`.hd-wheel::-webkit-scrollbar { display: none; }`}</style>

      <div className="grid grid-cols-2 text-center pt-2 pb-1 border-b border-black/5 text-[10px] font-extrabold uppercase tracking-wider text-[#6F6A61]">
        <span>Horas</span>
        <span>Minutos</span>
      </div>

      <div className="relative h-[200px] grid grid-cols-2">
        {/* Banda central estilo ruleta alarma iOS */}
        <div className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 h-10 rounded-2xl bg-[#1F201D]/10 border border-[#1F201D]/15 z-10" />

        {/* Degradados superior e inferior */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-white/90 via-white/60 to-transparent z-20" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white/90 via-white/60 to-transparent z-20" />

        {/* Columna Horas */}
        <div
          ref={hoursRef}
          onScroll={handleHoursScroll}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          className="hd-wheel h-full overflow-y-scroll snap-y snap-mandatory py-[80px] relative z-10"
        >
          {WHEEL_HOURS.map((h) => {
            const active = h === hours;
            return (
              <button
                key={h}
                type="button"
                onClick={() => handleSelectHourItem(h)}
                className={`w-full h-10 snap-center flex items-center justify-center transition-all ${
                  active
                    ? 'text-xl font-extrabold text-[#1F201D] scale-105'
                    : 'text-sm font-semibold text-[#8C877E]'
                }`}
              >
                {h} <span className="text-xs font-bold ml-1">h</span>
              </button>
            );
          })}
        </div>

        {/* Columna Minutos */}
        <div
          ref={minutesRef}
          onScroll={handleMinutesScroll}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          className="hd-wheel h-full overflow-y-scroll snap-y snap-mandatory py-[80px] relative z-10 border-l border-black/5"
        >
          {WHEEL_MINUTES.map((m) => {
            const active = m === minutes;
            return (
              <button
                key={m}
                type="button"
                onClick={() => handleSelectMinuteItem(m)}
                className={`w-full h-10 snap-center flex items-center justify-center transition-all ${
                  active
                    ? 'text-xl font-extrabold text-[#1F201D] scale-105'
                    : 'text-sm font-semibold text-[#8C877E]'
                }`}
              >
                {String(m).padStart(2, '0')}{' '}
                <span className="text-xs font-bold ml-1">min</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SleepModal({ log, goals, onGoodnightCheckIn, onSave, onClose }) {
  const bedtime = goals?.sleepBedtime || '23:30';
  const sleepGoal = Number(goals?.sleepHoursGoal) || 8;
  const sleep = log?.sleep || { done: false, hours: '', checkedInAt: '' };

  const initialParts = (() => {
    if (
      sleep.hours !== undefined &&
      sleep.hours !== '' &&
      sleep.hours !== null &&
      Number(sleep.hours) > 0
    ) {
      return hoursToHoursMinutes(sleep.hours);
    }
    return hoursToHoursMinutes(sleepGoal);
  })();

  const [wheelHours, setWheelHours] = useState(initialParts.hours);
  const [wheelMinutes, setWheelMinutes] = useState(initialParts.minutes);

  const nowHHMM = new Date().toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const onTimeNow = isTimeBeforeOrEqualTarget(nowHHMM, bedtime);

  const totalMinutes = wheelHours * 60 + wheelMinutes;
  const decimalHours = Math.round((totalMinutes / 60) * 100) / 100;
  const formattedDuration = formatSleepDuration(decimalHours);
  const ratio =
    totalMinutes > 0
      ? Math.min(1, Math.max(0, decimalHours / Math.max(1, sleepGoal)))
      : 0;
  const pct = Math.round(ratio * 100);
  const meetsHoursGoal = totalMinutes > 0 && decimalHours >= sleepGoal;
  const isCloseToGoal =
    totalMinutes > 0 && !meetsHoursGoal && decimalHours >= sleepGoal - 1.25;

  // Cambio ambiental dinámico según el descanso seleccionado:
  // cielo (#DCE4EC) si alcanza/supera objetivo, salvia (#DCE5D8) si está cerca, melocotón (#F2DDD0) si faltan horas
  const ambientCardStyle = meetsHoursGoal
    ? { backgroundColor: '#DCE4EC', borderColor: '#B8CCE0' }
    : isCloseToGoal
    ? { backgroundColor: '#DCE5D8', borderColor: '#B6CBB0' }
    : { backgroundColor: '#F2DDD0', borderColor: '#E4C2AE' };

  const ambientLabel = meetsHoursGoal
    ? 'Descanso óptimo alcanzado ☁️'
    : isCloseToGoal
    ? 'Muy cerca de tu objetivo 🌿'
    : 'Faltan horas para tu objetivo 🍑';

  const handleGoodnight = () => {
    onGoodnightCheckIn(nowHHMM);
    onClose();
  };

  const handleSaveWheelHours = () => {
    if (totalMinutes <= 0) return;
    const isCheckedInOnTime = Boolean(
      sleep.checkedInAt &&
        isTimeBeforeOrEqualTarget(sleep.checkedInAt, bedtime)
    );
    const done = meetsHoursGoal || isCheckedInOnTime;
    onSave(
      { ...sleep, done, hours: decimalHours },
      meetsHoursGoal && !sleep.done
        ? `ha dormido ${formattedDuration} y cumplió su meta de ${sleepGoal}h 🌙`
        : null
    );
    onClose();
  };

  const handleResetSleep = () => {
    onSave({ done: false, hours: null, checkedInAt: '' }, null);
    onClose();
  };

  const sleepPresets = [
    { label: '6h 30m', h: 6, m: 30 },
    { label: '7h 00m', h: 7, m: 0 },
    { label: '7h 30m', h: 7, m: 30 },
    { label: '8h 00m', h: 8, m: 0 },
    { label: '8h 30m', h: 8, m: 30 },
  ];

  return (
    <ModalShell
      title="Horario de sueño"
      subtitle={`Meta: acostarse antes de ${bedtime} o dormir ${sleepGoal}h`}
      bg="#EDD5E2"
      onClose={onClose}
    >
      <div className="bg-[#EDD5E2]/65 border border-[#E2C2D4] rounded-3xl p-4 mb-4">
        <p className="text-xs font-extrabold text-[#1F201D] mb-1">
          Check-in nocturno en directo
        </p>
        <p className="text-[11px] text-[#5E4452] mb-3 leading-relaxed">
          Registra la hora real ({nowHHMM}) y manda buenas noches a tu pareja. Si los dos lo pulsáis antes de vuestra hora objetivo, sumáis <strong>+0.5 bonus de pareja</strong>.
        </p>
        <button
          type="button"
          onClick={handleGoodnight}
          className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
        >
          <Moon className="w-4 h-4 text-[#F6E6A8]" />
          Me voy a dormir ({nowHHMM}) {onTimeNow ? '· En hora ✓' : ''}
        </button>
        {sleep.checkedInAt && (
          <p className="text-[11px] font-bold text-[#3D6A37] mt-2 text-center">
            Check-in registrado a las {sleep.checkedInAt} 🌙
          </p>
        )}
      </div>

      {/* Tarjeta ambiental que cambia suavemente de color al girar la ruleta */}
      <div
        style={ambientCardStyle}
        className="rounded-3xl p-4 border mb-4 space-y-3 transition-colors duration-500"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold text-[#1F201D]">
              Horas dormidas: {formattedDuration}
            </p>
            <p className="text-[11px] font-semibold text-[#524E47]">
              {ambientLabel}
            </p>
          </div>
          <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-white/85 text-[#1F201D] shrink-0">
            {pct}%
          </span>
        </div>

        {/* Ruleta estilo alarma móvil (Horas + Minutos) */}
        <SleepDurationWheel
          hours={wheelHours}
          minutes={wheelMinutes}
          onChange={(h, m) => {
            setWheelHours(h);
            setWheelMinutes(m);
          }}
        />

        {/* Puntuación proporcional exacta en tiempo real antes de guardar */}
        <div className="bg-white/85 rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-xs border border-black/5">
          <span className="font-semibold text-[#524E47]">
            Puntuación proporcional del hábito:
          </span>
          <strong className="font-mono text-sm font-extrabold text-[#1F201D]">
            {ratio.toFixed(2).replace('.', ',')} / 1,00 pts
          </strong>
        </div>

        {/* Accesos rápidos que giran la ruleta */}
        <div className="flex flex-wrap gap-1.5 justify-center pt-0.5">
          {sleepPresets.map((p) => {
            const selected = wheelHours === p.h && wheelMinutes === p.m;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setWheelHours(p.h);
                  setWheelMinutes(p.m);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                  selected
                    ? 'bg-[#1F201D] text-white'
                    : 'bg-white/80 border border-black/10 text-[#1F201D]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={handleSaveWheelHours}
        disabled={totalMinutes <= 0}
        className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-45"
      >
        <Check className="w-4 h-4" />
        {totalMinutes > 0
          ? `Guardar ${formattedDuration} (${ratio.toFixed(2).replace('.', ',')} / 1,00 pts)`
          : 'Elige una duración en la ruleta'}
      </button>

      {(sleep.done ||
        sleep.checkedInAt ||
        (sleep.hours !== undefined &&
          sleep.hours !== '' &&
          sleep.hours !== null)) && (
        <button
          type="button"
          onClick={handleResetSleep}
          className="w-full mt-2.5 py-2 text-xs font-semibold text-[#8C877E]"
        >
          Desmarcar y limpiar sueño
        </button>
      )}
    </ModalShell>
  );
}

export function AddHabitModal({ hasPartner, onCreate, onClose }) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [colorIdx, setColorIdx] = useState(0);
  const [weeklyTarget, setWeeklyTarget] = useState(7);
  const [shared, setShared] = useState(Boolean(hasPartner));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const chosen = CUSTOM_COLORS[colorIdx];
    onCreate({
      title: title.trim(),
      subtitle: subtitle.trim() || 'Hábito personalizado',
      bg: chosen.bg,
      accent: chosen.accent,
      weeklyTarget,
      shared: hasPartner ? shared : false,
    });
    onClose();
  };

  return (
    <ModalShell
      title="Nuevo hábito"
      subtitle="Personaliza vuestra rutina y cuántos días por semana toca"
      bg={CUSTOM_COLORS[colorIdx].bg}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#6F6A61] mb-1.5">
            Nombre del hábito
          </label>
          <input
            type="text"
            required
            maxLength={32}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Leer 20 min, Beber 2L de agua..."
            className="w-full px-3.5 py-3 rounded-2xl bg-white border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#1F201D]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#6F6A61] mb-1.5">
            Descripción corta (opcional)
          </label>
          <input
            type="text"
            maxLength={48}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Ej. Antes de dormir sin móvil"
            className="w-full px-3.5 py-3 rounded-2xl bg-white border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#1F201D]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-[#6F6A61]">
              Frecuencia semanal
            </label>
            <span className="text-xs font-extrabold text-[#1F201D]">
              {weeklyTarget === 7
                ? 'Todos los días (7/7)'
                : `${weeklyTarget} días / semana`}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setWeeklyTarget(n)}
                className={`py-2.5 rounded-xl text-xs font-extrabold transition-all ${
                  weeklyTarget === n
                    ? 'bg-[#1F201D] text-white'
                    : 'bg-white border border-[#E6DFD3] text-[#6F6A61]'
                }`}
              >
                {n}d
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#6F6A61] mb-2">
            Color de la tarjeta
          </label>
          <div className="flex gap-2.5">
            {CUSTOM_COLORS.map((c, idx) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setColorIdx(idx)}
                className={`w-9 h-9 rounded-full border-2 transition-transform ${
                  colorIdx === idx
                    ? 'border-[#1F201D] scale-110'
                    : 'border-transparent'
                }`}
                style={{ backgroundColor: c.bg }}
                aria-label={c.name}
              />
            ))}
          </div>
        </div>

        {hasPartner && (
          <div className="bg-white rounded-2xl p-3.5 border border-[#EDE7DC] flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#1F201D]">
                Hábito compartido en pareja
              </p>
              <p className="text-[11px] text-[#8C877E]">
                Le aparecerá también a tu pareja
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShared(!shared)}
              className={`w-12 h-7 rounded-full transition-colors p-1 ${
                shared ? 'bg-[#1F201D]' : 'bg-[#DDD6C9]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  shared ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-bold text-sm flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Añadir hábito
        </button>
      </form>
    </ModalShell>
  );
}

export function FlashChallengeModal({
  partnerName,
  usedThisWeek = 0,
  onLaunch,
  onClose,
}) {
  const [text, setText] = useState('');
  const remaining = Math.max(0, 2 - usedThisWeek);

  const handleSubmit = (chosen) => {
    const clean = chosen.trim();
    if (!clean || remaining <= 0) return;
    onLaunch(clean);
    onClose();
  };

  return (
    <ModalShell
      title={`Reto flash 24h a ${partnerName || 'tu pareja'}`}
      subtitle={`Se envía cubierto en rosa para rascar · Vale +1.0 pt · Quedan ${remaining}/2`}
      bg="#F6E6A8"
      onClose={onClose}
    >
      {remaining <= 0 ? (
        <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC] text-xs text-[#6F6A61]">
          Ya has lanzado tus <strong>2 retos flash</strong> de esta semana. El lunes se recargan de nuevo.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 mb-4">
            {FLASH_CHALLENGE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleSubmit(preset)}
                className="text-xs font-bold px-3.5 py-2 rounded-2xl bg-white border border-[#E6DFD3] active:scale-95 transition-transform flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5 text-[#8E7324]" />
                {preset}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit(text);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              maxLength={70}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="O escribe un reto puntual..."
              className="flex-1 px-3.5 py-3 rounded-2xl bg-white border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#1F201D]"
            />
            <button
              type="submit"
              className="px-4 py-3 rounded-2xl bg-[#1F201D] text-white text-xs font-bold"
            >
              Lanzar
            </button>
          </form>
        </>
      )}
    </ModalShell>
  );
}

export function RecoveryPromptModal({
  reasonLabel = 'tu energía de hoy',
  dayLabel = 'hoy',
  baseSteps = 10000,
  onAccept,
  onClose,
}) {
  const reducedSteps = Math.round(baseSteps * 0.75);

  return (
    <ModalShell
      title="¿Activar Refugio de recuperación? 🛡️"
      subtitle={`Has marcado ${reasonLabel} · Adapta tu día sin penalizar tu Health Score`}
      bg="#DCE4EC"
      onClose={onClose}
    >
      <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC] space-y-3 mb-4 text-xs text-[#3E3B35]">
        <p className="leading-relaxed">
          Si te apetece bajar el ritmo {dayLabel}, activamos tu <strong>Refugio en cielo sereno</strong> para suavizar exigencias sin bajar tu nota:
        </p>
        <ul className="space-y-2">
          <li className="flex items-start gap-2 bg-[#FAF7F2] p-2.5 rounded-2xl">
            <span className="text-base leading-none">👟</span>
            <span>
              <strong>Pasos (-25%):</strong> tu meta pasa de{' '}
              {baseSteps.toLocaleString('es-ES')} a{' '}
              <strong>{reducedSteps.toLocaleString('es-ES')} pasos</strong>.
            </span>
          </li>
          <li className="flex items-start gap-2 bg-[#FAF7F2] p-2.5 rounded-2xl">
            <span className="text-base leading-none">🧘</span>
            <span>
              <strong>Movimiento suave:</strong> un <strong>paseo tranquilo</strong> o{' '}
              <strong>estiramientos</strong> cuentan como deporte cumplido.
            </span>
          </li>
        </ul>
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={() => {
            onAccept();
            onClose();
          }}
          className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
        >
          <HeartHandshake className="w-4 h-4 text-[#DCE4EC]" />
          Sí, activar Refugio suave 🛡️
        </button>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-2xl bg-white border border-[#E6DFD3] text-[#6F6A61] font-bold text-xs"
        >
          No, mantener mis objetivos normales
        </button>
      </div>
    </ModalShell>
  );
}

export function RepairHabitModal({ slipNotif, onConfirmRepair, onClose }) {
  const [selectedPreset, setSelectedPreset] = useState(REPAIR_HABIT_PRESETS[0]);
  const [customHabit, setCustomHabit] = useState('');
  const [when, setWhen] = useState('today');

  if (!slipNotif) return null;

  const finalHabit = customHabit.trim() || selectedPreset;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!finalHabit) return;
    onConfirmRepair(slipNotif, finalHabit, when);
    onClose();
  };

  return (
    <ModalShell
      title="Reparación positiva 🌱"
      subtitle={`Propón un micro-hábito saludable a ${slipNotif.senderName} (+0.5 pt al cumplirlo)`}
      bg="#DCE5D8"
      onClose={onClose}
    >
      <div className="bg-white rounded-2xl p-3 border border-[#EDE7DC] mb-4 text-xs text-[#5E5951]">
        🍪 Pecado confesado:{' '}
        <strong className="text-[#1F201D]">
          {slipNotif.slipText || slipNotif.message}
        </strong>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#6F6A61] mb-2">
            Elige un micro-hábito reparador
          </label>
          <div className="grid grid-cols-1 gap-2">
            {REPAIR_HABIT_PRESETS.map((preset) => {
              const active = !customHabit.trim() && selectedPreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setSelectedPreset(preset);
                    setCustomHabit('');
                  }}
                  className={`flex items-center justify-between px-3.5 py-3 rounded-2xl border text-xs font-extrabold transition-all text-left ${
                    active
                      ? 'bg-[#DCE5D8] border-[#9BB794] text-[#1F201D]'
                      : 'bg-white border-[#E6DFD3] text-[#5E5951]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Sprout className="w-4 h-4 text-[#5B7A56] shrink-0" />
                    {preset}
                  </span>
                  {active && <Check className="w-4 h-4 text-[#1F201D]" />}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#6F6A61] mb-1.5">
            O escribe otro micro-hábito
          </label>
          <input
            type="text"
            maxLength={65}
            value={customHabit}
            onChange={(e) => setCustomHabit(e.target.value)}
            placeholder="Ej. Tomar una infusión digestiva sin azúcar..."
            className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#E6DFD3] text-xs font-semibold focus:outline-none focus:border-[#1F201D]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#6F6A61] mb-1.5">
            ¿Cuándo aplica?
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setWhen('today')}
              className={`py-2.5 rounded-2xl text-xs font-extrabold border ${
                when === 'today'
                  ? 'bg-[#1F201D] text-white border-[#1F201D]'
                  : 'bg-white text-[#6F6A61] border-[#E6DFD3]'
              }`}
            >
              Para hoy
            </button>
            <button
              type="button"
              onClick={() => setWhen('tomorrow')}
              className={`py-2.5 rounded-2xl text-xs font-extrabold border ${
                when === 'tomorrow'
                  ? 'bg-[#1F201D] text-white border-[#1F201D]'
                  : 'bg-white text-[#6F6A61] border-[#E6DFD3]'
              }`}
            >
              Para mañana
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-bold text-sm flex items-center justify-center gap-2"
        >
          <Sprout className="w-4 h-4 text-[#DCE5D8]" />
          Proponer reparación ({when === 'today' ? 'hoy' : 'mañana'})
        </button>
      </form>
    </ModalShell>
  );
}

export function PauseModeModal({
  todayKey = getTodayKey(),
  activePause = null,
  onSavePause,
  onEndPause,
  onClose,
}) {
  const [reasonId, setReasonId] = useState(PAUSE_REASONS[0].id);
  const [startDate, setStartDate] = useState(todayKey);
  const [endDate, setEndDate] = useState(() => {
    const dt = parseDateKey(todayKey);
    dt.setDate(dt.getDate() + 2);
    return formatDateKey(dt);
  });

  const applyDurationDays = (numDays) => {
    const start = parseDateKey(todayKey);
    const end = new Date(start);
    end.setDate(start.getDate() + Math.max(1, numDays) - 1);
    setStartDate(todayKey);
    setEndDate(formatDateKey(end));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!startDate || !endDate) return;
    const safeStart = startDate <= endDate ? startDate : endDate;
    const safeEnd = startDate <= endDate ? endDate : startDate;
    const chosen =
      PAUSE_REASONS.find((r) => r.id === reasonId) || PAUSE_REASONS[0];

    onSavePause({
      startDate: safeStart,
      endDate: safeEnd,
      reason: chosen.label,
      emoji: chosen.emoji,
    });
    onClose();
  };

  return (
    <ModalShell
      title="Refugio · Modo pausa ⏸️"
      subtitle="Protege tus medias en viajes, exámenes o enfermedad"
      bg="#DCE4EC"
      onClose={onClose}
    >
      {activePause && (
        <div className="bg-[#DCE4EC]/75 border border-[#B8CCE0] rounded-3xl p-4 mb-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#1F201D]">
              {activePause.emoji} Refugio activo: {activePause.reason}
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#4F6E8E]">
              Activo
            </span>
          </div>
          <p className="text-[11px] text-[#3B526B]">
            Del <strong className="capitalize">{formatShortDate(activePause.startDate)}</strong> al{' '}
            <strong className="capitalize">{formatShortDate(activePause.endDate)}</strong>. Estos días no arrastran tus medias semanales ni mensuales.
          </p>
          <button
            type="button"
            onClick={() => {
              onEndPause(activePause.id);
              onClose();
            }}
            className="w-full py-2.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 text-[#DCE5D8]" />
            Reanudar rutina ahora (terminar pausa)
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#6F6A61] mb-2">
            Motivo de la pausa
          </label>
          <div className="grid grid-cols-2 gap-2">
            {PAUSE_REASONS.map((r) => {
              const active = reasonId === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setReasonId(r.id)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-2xl border text-xs font-extrabold transition-all ${
                    active
                      ? 'bg-[#1F201D] text-white border-[#1F201D]'
                      : 'bg-white text-[#1F201D] border-[#E6DFD3]'
                  }`}
                >
                  <span>{r.emoji}</span>
                  <span className="truncate">{r.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#6F6A61] mb-2">
            Duración rápida desde hoy
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {[2, 3, 5, 7].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => applyDurationDays(d)}
                className="py-2 rounded-xl bg-white border border-[#E6DFD3] text-xs font-extrabold text-[#1F201D] active:scale-95 transition-transform"
              >
                {d} días
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-[#6F6A61] mb-1">
              Desde
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl bg-white border border-[#E6DFD3] text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#6F6A61] mb-1">
              Hasta (incluido)
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl bg-white border border-[#E6DFD3] text-xs font-bold"
            />
          </div>
        </div>

        <p className="text-[11px] text-[#7B756C] leading-relaxed">
          Durante los días en pausa puedes seguir registrando hábitos si te apetece, pero tus medias no bajarán si descansas.
        </p>

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-bold text-sm flex items-center justify-center gap-2"
        >
          <PauseCircle className="w-4 h-4 text-[#DCE4EC]" />
          Activar modo pausa
        </button>
      </form>
    </ModalShell>
  );
}

export function WeeklyWrappedModal({
  wrappedData,
  currentBet = '',
  isWeeklyBetLocked = false,
  onSaveToJarAndNewBet,
  onClose,
}) {
  const [nextBet, setNextBet] = useState(currentBet || '');
  const [voucherTitle, setVoucherTitle] = useState(REWARD_VOUCHER_PRESETS[0]);
  const [claimed, setClaimed] = useState(false);

  if (!wrappedData) return null;

  const unlockedSuperVoucher = Boolean(
    wrappedData.myAvg > 8.5 && wrappedData.partnerAvg > 8.5
  );

  const handleConfirm = async (e) => {
    e.preventDefault();
    await onSaveToJarAndNewBet({
      savePrize: !claimed && Boolean(wrappedData.bet && wrappedData.winnerUid),
      nextBet: isWeeklyBetLocked ? currentBet : nextBet.trim(),
      unlockVoucher: !claimed && unlockedSuperVoucher,
      voucherTitle: voucherTitle.trim() || REWARD_VOUCHER_PRESETS[0],
    });
    setClaimed(true);
    onClose();
  };

  return (
    <ModalShell
      title="Resumen de la semana 🏆"
      subtitle={`Semana (${wrappedData.rangeLabel})`}
      bg="#F6E6A8"
      onClose={onClose}
    >
      <div className="bg-[#1F201D] text-white rounded-3xl p-5 mb-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#F6E6A8]">
            Ganador de la semana
          </span>
          <Trophy className="w-5 h-5 text-[#F6E6A8]" />
        </div>
        <p className="text-xl font-extrabold">{wrappedData.winnerHeadline}</p>
        <div className="grid grid-cols-3 gap-2 pt-2">
          <div className="bg-white/10 rounded-2xl p-2.5 text-center">
            <p className="text-[10px] text-[#C7C2B8]">Tu media</p>
            <p className="text-base font-extrabold">{wrappedData.myAvg.toFixed(1)}</p>
          </div>
          <div className="bg-white/10 rounded-2xl p-2.5 text-center">
            <p className="text-[10px] text-[#C7C2B8]">{wrappedData.partnerName}</p>
            <p className="text-base font-extrabold">
              {wrappedData.partnerAvg.toFixed(1)}
            </p>
          </div>
          <div className="bg-white/10 rounded-2xl p-2.5 text-center">
            <p className="text-[10px] text-[#C7C2B8]">Caprichos</p>
            <p className="text-base font-extrabold">{wrappedData.totalSlips}</p>
          </div>
        </div>
      </div>

      {/* Vale de Recompensa Semanal desbloqueado cuando ambos > 8,5 */}
      {unlockedSuperVoucher && (
        <div className="bg-[#F6E6A8]/90 border-2 border-dashed border-[#C9A842] rounded-3xl p-4 mb-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Ticket className="w-4 h-4 text-[#7A6017] shrink-0" />
            <p className="text-xs font-extrabold text-[#1F201D]">
              🎟️ ¡Vale de Recompensa Semanal desbloqueado!
            </p>
          </div>
          <p className="text-[11px] text-[#5B460B] leading-snug">
            Ambos habéis superado el <strong>8,5 de media</strong>. Elegid vuestro vale canjeable en la vida real (se guardará en Pique y Perfil):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {REWARD_VOUCHER_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setVoucherTitle(preset)}
                className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition-colors ${
                  voucherTitle === preset
                    ? 'bg-[#1F201D] text-white border-[#1F201D]'
                    : 'bg-white/85 text-[#1F201D] border-[#DFC76C]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <input
            type="text"
            maxLength={60}
            value={voucherTitle}
            onChange={(e) => setVoucherTitle(e.target.value)}
            placeholder="O personaliza vuestro vale..."
            className="w-full px-3 py-2 rounded-xl bg-white border border-[#DFC76C] text-xs font-bold focus:outline-none focus:border-[#1F201D]"
          />
        </div>
      )}

      {wrappedData.bet && wrappedData.winnerUid && (
        <div className="bg-[#DCE5D8]/70 border border-[#C6D6C0] rounded-2xl p-3.5 mb-4 text-xs text-[#1F201D]">
          🎁 Reto en juego: <strong>{wrappedData.bet}</strong> → se guardará en{' '}
          <strong>RETOS por cumplir</strong> (ganado por {wrappedData.winnerName}).
        </div>
      )}

      <form onSubmit={handleConfirm} className="space-y-3">
        {isWeeklyBetLocked ? (
          <div className="bg-[#FAF7F2] border border-[#EAE3D7] rounded-2xl p-3 text-xs text-[#6F6A61] flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0 text-[#8E7324]" />
            <span>
              El reto de esta semana ya está aceptado y bloqueado hasta el lunes.
            </span>
          </div>
        ) : (
          <div>
            <label className="block text-xs font-bold text-[#6F6A61] mb-1.5">
              Reto para la nueva semana
            </label>
            <input
              type="text"
              maxLength={85}
              value={nextBet}
              onChange={(e) => setNextBet(e.target.value)}
              placeholder="Ej. Quien pierda invita a cenar sushi"
              className="w-full px-3.5 py-3 rounded-2xl bg-white border border-[#E6DFD3] text-xs font-semibold focus:outline-none focus:border-[#1F201D]"
            />
          </div>
        )}
        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-bold text-sm"
        >
          {isWeeklyBetLocked ? 'Guardar y cerrar semana ✓' : 'Empezar nueva semana 🚀'}
        </button>
      </form>
    </ModalShell>
  );
}

export function CheerModal({
  partnerName,
  cheerPresets,
  onSendCheer,
  onSavePresets,
  onClose,
}) {
  const presets = cheerPresets?.length ? cheerPresets : DEFAULT_CHEER_MESSAGES;
  const [customText, setCustomText] = useState('');
  const [editing, setEditing] = useState(false);
  const [newPreset, setNewPreset] = useState('');

  const handleSendCustom = (e) => {
    e.preventDefault();
    if (!customText.trim()) return;
    onSendCheer(customText.trim());
    onClose();
  };

  const handleAddPreset = () => {
    const clean = newPreset.trim();
    if (!clean) return;
    onSavePresets([...presets, clean]);
    setNewPreset('');
  };

  const handleRemovePreset = (idx) => {
    const next = presets.filter((_, i) => i !== idx);
    onSavePresets(next.length ? next : DEFAULT_CHEER_MESSAGES);
  };

  return (
    <ModalShell
      title={partnerName ? `Animar a ${partnerName}` : 'Enviar ánimo'}
      subtitle="Escribe algo vuestro o elige una frase rápida"
      bg="#EDD5E2"
      onClose={onClose}
    >
      <form onSubmit={handleSendCustom} className="flex gap-2 mb-4">
        <input
          type="text"
          maxLength={120}
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          placeholder="Escribe un mensaje personalizado..."
          className="flex-1 px-3.5 py-3 rounded-2xl bg-white border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#1F201D]"
        />
        <button
          type="submit"
          className="px-4 py-3 rounded-2xl bg-[#1F201D] text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Send className="w-3.5 h-3.5" />
          Enviar
        </button>
      </form>

      <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC]">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-[#1F201D] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#8C5374]" />
            Frases rápidas
          </span>
          <button
            type="button"
            onClick={() => setEditing(!editing)}
            className="text-[11px] font-bold text-[#8C5374]"
          >
            {editing ? 'Listo' : 'Editar frases'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {presets.map((msg, idx) => (
            <div key={idx} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => {
                  if (!editing) {
                    onSendCheer(msg);
                    onClose();
                  }
                }}
                className="text-xs font-semibold px-3 py-2 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] flex items-center gap-1.5 active:scale-95 transition-transform"
              >
                <span>{msg}</span>
                {editing ? (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemovePreset(idx);
                    }}
                    className="w-4 h-4 rounded-full bg-[#FCE8E6] text-[#9E2A2B] flex items-center justify-center"
                  >
                    <X className="w-3 h-3" />
                  </span>
                ) : (
                  <Send className="w-3 h-3 text-[#8C877E]" />
                )}
              </button>
            </div>
          ))}
        </div>

        {editing && (
          <div className="flex gap-2 mt-3 pt-3 border-t border-[#F0EAE0]">
            <input
              type="text"
              maxLength={60}
              value={newPreset}
              onChange={(e) => setNewPreset(e.target.value)}
              placeholder="Añadir broma o frase vuestra..."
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
      </div>
    </ModalShell>
  );
}

export function PhotoViewerModal({ proof, onClose }) {
  if (!proof) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#1F201D] rounded-[30px] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 text-white">
          <div>
            <p className="text-sm font-extrabold">{proof.senderName}</p>
            <p className="text-[11px] text-[#C7C2B8]">{proof.caption}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/15 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatHoursRemaining(proof.expiresAt)}
            </span>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <img
          src={proof.imageData}
          alt={proof.caption}
          className="w-full max-h-[70vh] object-contain bg-black"
        />
      </div>
    </div>
  );
}

export function PartnerRingModal({
  partnerProfile,
  partnerLog = {},
  partnerGoals = {},
  partnerCustomHabits = [],
  partnerScoreObj = {
    score: 0,
    completed: 0,
    total: 5,
    isRestDay: false,
    isPausedDay: false,
    bonusPoints: 0,
  },
  partnerPause = null,
  partnerFineSteps = 0,
  dayLabel = 'hoy',
  onClose,
}) {
  if (!partnerProfile) return null;

  const size = 196;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = CORE_HABITS;
  const gap = 8;
  const segLen = circumference / segments.length - gap;
  const eatProg = getEatProgress(partnerLog);
  const isRestDay = Boolean(partnerScoreObj.isRestDay);
  const isPaused = Boolean(partnerPause || partnerScoreObj.isPausedDay);
  const sharedHabits = partnerCustomHabits.filter((h) => h.shared);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF7F2] rounded-t-[32px] sm:rounded-[32px] p-5 pb-8 safe-bottom max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-[#DDD6C9] rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <UserAvatar profile={partnerProfile} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-lg font-extrabold text-[#1F201D] truncate">
                  {partnerProfile.firstName}
                </h3>
                {partnerLog?.period && (
                  <span title="Semana de regla 🌸" className="text-sm leading-none">
                    🌸
                  </span>
                )}
              </div>
              <p className="text-xs text-[#7B756C]">
                {isPaused
                  ? `Refugio (${partnerPause?.reason || 'Pausa'}) ⏸️`
                  : isRestDay
                  ? 'Día libre protegido 🏖️'
                  : `${partnerScoreObj.completed} de ${partnerScoreObj.total} hábitos completados ${dayLabel}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#EFEAE0] flex items-center justify-center text-[#1F201D] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-white/90 rounded-[28px] p-5 border border-[#EDE7DC] flex flex-col items-center">
          {(partnerLog?.recoveryMode || partnerScoreObj.bonusPoints > 0) && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 mb-2">
              {partnerLog?.recoveryMode && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#DCE4EC] text-[#2B4764]">
                  🛡️ Refugio suave
                </span>
              )}
              {partnerScoreObj.bonusPoints > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#DCE5D8] text-[#3D6A37]">
                  <Sparkles className="w-3 h-3" />+
                  {partnerScoreObj.bonusPoints.toFixed(1)} bonus
                </span>
              )}
            </div>
          )}

          {/* Anillo ampliado de la pareja */}
          <div className="relative flex items-center justify-center my-1">
            <svg width={size} height={size} className="-rotate-90">
              {segments.map((seg, index) => {
                const ratio =
                  isPaused || isRestDay
                    ? 1
                    : getHabitCompletionRatio(
                        seg.id,
                        partnerLog,
                        partnerGoals,
                        seg.id === 'steps' ? partnerFineSteps : 0
                      );
                const offset = -(index * (circumference / segments.length));
                const fillLen = segLen * ratio;
                return (
                  <g key={seg.id}>
                    <circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke="#EFEAE0"
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeDasharray={`${segLen} ${circumference - segLen}`}
                      strokeDashoffset={offset}
                    />
                    {ratio > 0 && (
                      <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke={
                          isPaused
                            ? '#9BB8D3'
                            : isRestDay
                            ? '#EAD07A'
                            : seg.ringColor
                        }
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeDasharray={`${fillLen} ${circumference - fillLen}`}
                        strokeDashoffset={offset}
                        className="transition-all duration-500"
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              {isPaused ? (
                <>
                  <span className="text-2xl mb-1">
                    {partnerPause?.emoji || '⏸️'}
                  </span>
                  <span className="text-base font-extrabold text-[#1F201D]">
                    En pausa
                  </span>
                  <span className="text-[11px] font-medium text-[#8C877E]">
                    Sin penalizar
                  </span>
                </>
              ) : isRestDay ? (
                <>
                  <span className="text-2xl mb-1">🏖️</span>
                  <span className="text-base font-extrabold text-[#1F201D]">
                    Día libre
                  </span>
                  <span className="text-[11px] font-medium text-[#8C877E]">
                    Media a salvo
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[46px] leading-none font-extrabold tracking-tight text-[#1F201D]">
                    {partnerScoreObj.score.toFixed(1)}
                  </span>
                  <span className="text-xs font-medium text-[#8C877E] mt-1">
                    Health Score
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Chips de hábitos */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
            {segments.map((seg) => {
              const ratio = getHabitCompletionRatio(
                seg.id,
                partnerLog,
                partnerGoals,
                seg.id === 'steps' ? partnerFineSteps : 0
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
                  className={`text-[11px] px-2.5 py-1 rounded-full font-medium ${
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
        </div>

        {/* Desglose rápido de hábitos de la pareja */}
        <div className="mt-4 space-y-2">
          <p className="text-xs font-extrabold text-[#1F201D] px-1">
            Hábitos de {partnerProfile.firstName} ({dayLabel})
          </p>
          <div className="grid grid-cols-2 gap-2">
            {segments.map((seg) => {
              const done = isHabitDone(
                seg.id,
                partnerLog,
                partnerGoals,
                seg.id === 'steps' ? partnerFineSteps : 0
              );
              let detail = done ? 'Completado ✓' : 'Pendiente';
              if (seg.id === 'eat') {
                detail = `${eatProg.count}/${eatProg.total} comidas${eatProg.isComplete ? ' ✓' : ''}`;
              } else if (seg.id === 'sport' && partnerLog?.sport?.done) {
                detail = `${partnerLog.sport.type} · ${partnerLog.sport.minutes}m ✓`;
              } else if (seg.id === 'steps') {
                const stepsProg = getStepsProgress(
                  partnerLog,
                  partnerGoals,
                  partnerFineSteps
                );
                detail =
                  stepsProg.count > 0 && !done
                    ? `${stepsProg.count.toLocaleString('es-ES')} (${stepsProg.percent}%)`
                    : `${stepsProg.count.toLocaleString('es-ES')} / ${stepsProg.goal.toLocaleString('es-ES')}`;
              } else if (seg.id === 'sleep') {
                const sleepProg = getSleepProgress(partnerLog, partnerGoals);
                if (partnerLog?.sleep?.hours > 0) {
                  const dur = formatSleepDuration(partnerLog.sleep.hours);
                  detail = done ? `${dur} ✓` : `${dur} (${sleepProg.percent}%)`;
                } else if (partnerLog?.sleep?.checkedInAt) {
                  detail = `Dormir ${partnerLog.sleep.checkedInAt}${done ? ' ✓' : ''}`;
                }
              }

              return (
                <div
                  key={seg.id}
                  className="rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2"
                  style={{ backgroundColor: seg.bg }}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#1F201D] truncate">
                      {seg.title}
                    </p>
                    <p className="text-[10px] font-medium text-[#524E47] truncate">
                      {detail}
                    </p>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-[#1F201D] text-white'
                        : 'bg-white/65 text-transparent'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                  </span>
                </div>
              );
            })}

            {sharedHabits.map((h) => {
              const done = Boolean(partnerLog?.custom?.[h.id]);
              return (
                <div
                  key={h.id}
                  className="rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2"
                  style={{ backgroundColor: h.bg || '#F6E6A8' }}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#1F201D] truncate">
                      {h.title}
                    </p>
                    <p className="text-[10px] font-medium text-[#524E47] truncate">
                      {done ? 'Hecho ✓' : 'Pendiente'}
                    </p>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-[#1F201D] text-white'
                        : 'bg-white/65 text-transparent'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
