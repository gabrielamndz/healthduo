import React, { useState } from 'react';
import {
  X,
  Check,
  Camera,
  Loader2,
  Moon,
  Sparkles,
  Zap,
  Trophy,
  Plus,
  Trash2,
  Lock,
  Footprints,
  Smartphone,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  MEAL_SLOTS,
  SLIP_PRESETS,
  SPORTS_LIST,
  CUSTOM_COLORS,
  FLASH_CHALLENGE_PRESETS,
  DEFAULT_CHEER_MESSAGES,
  computeEatProgressFromMeals,
  getEatProgress,
  isTimeBeforeOrEqualTarget,
} from '../utils/habits';
import { formatHoursRemaining } from '../utils/dates';
import { compressImageToDataUrl } from '../utils/images';

function ModalShell({ title, subtitle, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF7F2] rounded-t-[32px] sm:rounded-[32px] p-5 pb-7 max-h-[90vh] overflow-y-auto shadow-2xl border border-[#EDE7DC]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-extrabold text-[#1F201D]">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[#7B756C] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white border border-[#EDE7DC] flex items-center justify-center text-[#5E5951] shrink-0"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EatModal({ log, onSave, onSaveSlip, onClose }) {
  const initialProg = getEatProgress(log);
  const [meals, setMeals] = useState(initialProg.meals);
  const [slips, setSlips] = useState(log?.eat?.slips || []);
  const [customSlip, setCustomSlip] = useState('');
  const [photoData, setPhotoData] = useState(null);
  const [compressing, setCompressing] = useState(false);

  const prog = computeEatProgressFromMeals(meals);

  const toggleMeal = (id) => {
    setMeals((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 900, 0.75);
      setPhotoData(dataUrl);
    } catch (err) {
      console.error('Error comprimiendo foto:', err);
    } finally {
      setCompressing(false);
    }
  };

  const handleConfessSlip = async (text) => {
    const clean = text.trim();
    if (!clean) return;
    const nextSlips = [...slips, { text: clean, at: Date.now() }];
    setSlips(nextSlips);
    setCustomSlip('');
    const nextEat = {
      done: prog.isComplete,
      meals,
      slips: nextSlips,
    };
    await onSaveSlip(nextEat, clean);
  };

  const handleSave = async () => {
    const nextEat = {
      done: prog.isComplete,
      meals,
      slips,
    };
    const msg = prog.isComplete
      ? `ha completado sus comidas bien (${prog.count}/${prog.total}) 🥗`
      : prog.count > 0
      ? `registró ${prog.count}/${prog.total} comidas saludables 🥗`
      : null;
    await onSave(nextEat, msg, photoData);
    onClose();
  };

  return (
    <ModalShell
      title="Comer bien"
      subtitle={`Progreso: ${prog.count}/${prog.total} comidas${prog.isComplete ? ' · ¡Completado!' : ''}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2.5">
          {MEAL_SLOTS.map((slot) => {
            const active = Boolean(meals[slot.id]);
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => toggleMeal(slot.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between ${
                  active
                    ? 'bg-[#DCE5D8] border-[#8FB289] text-[#1F201D]'
                    : 'bg-white border-[#EDE7DC] text-[#5E5951]'
                }`}
              >
                <div>
                  <span className="text-base block leading-none">{slot.emoji}</span>
                  <span className="text-xs font-extrabold block mt-1.5">
                    {slot.label}
                  </span>
                  {slot.optional && (
                    <span className="text-[10px] text-[#7B756C]">Opcional</span>
                  )}
                </div>
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center ${
                    active ? 'bg-[#1F201D] text-white' : 'bg-[#FAF7F2] border border-[#E6DFD3]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Foto prueba opcional */}
        <div className="bg-white rounded-2xl p-3 border border-[#EDE7DC] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1F201D] flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-[#5B7A56]" />
              Subir foto ¡Prueba! (24h)
            </span>
            <label className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-[11px] font-bold text-[#1F201D] cursor-pointer">
              {compressing ? 'Procesando...' : photoData ? 'Cambiar foto' : 'Elegir foto'}
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
          </div>
          {photoData && (
            <div className="relative">
              <img
                src={photoData}
                alt="Vista previa"
                className="w-full h-36 object-cover rounded-xl"
              />
              <button
                type="button"
                onClick={() => setPhotoData(null)}
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Confesionario de pecados */}
        <div className="bg-[#FDF4F3] rounded-2xl p-3.5 border border-[#EFCBC6] space-y-2.5">
          <div>
            <p className="text-xs font-extrabold text-[#9E2A2B]">
              🍪 Confesionario de pecados
            </p>
            <p className="text-[11px] text-[#7D4B4B]">
              Al confesar, tu pareja recibirá un «Juicio pendiente» para perdonarte o multarte (+1.500 / +3.000 pasos).
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SLIP_PRESETS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleConfessSlip(item)}
                className="px-2.5 py-1.5 rounded-xl bg-white border border-[#EFCBC6] text-[11px] font-bold text-[#7D3232] active:scale-95 transition-transform"
              >
                + {item}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={customSlip}
              onChange={(e) => setCustomSlip(e.target.value)}
              placeholder="Otro capricho..."
              className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#EFCBC6] text-xs font-semibold focus:outline-none focus:border-[#9E2A2B]"
            />
            <button
              type="button"
              onClick={() => handleConfessSlip(customSlip)}
              disabled={!customSlip.trim()}
              className="px-3.5 py-2 rounded-xl bg-[#9E2A2B] text-white text-xs font-bold disabled:opacity-50"
            >
              Confesar
            </button>
          </div>

          {slips.length > 0 && (
            <div className="pt-1 flex flex-wrap gap-1.5">
              {slips.map((s, idx) => (
                <span
                  key={`${s.at || idx}-${idx}`}
                  className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white text-[#9E2A2B] border border-[#EFCBC6]"
                >
                  🍪 {typeof s === 'string' ? s : s.text}
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={compressing}
          className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {compressing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          Guardar comidas
        </button>
      </div>
    </ModalShell>
  );
}

export function SportModal({ log, onSave, onClose }) {
  const [done, setDone] = useState(Boolean(log?.sport?.done ?? true));
  const [type, setType] = useState(log?.sport?.type || 'Gym');
  const [minutes, setMinutes] = useState(log?.sport?.minutes || 45);
  const [photoData, setPhotoData] = useState(null);
  const [compressing, setCompressing] = useState(false);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 900, 0.75);
      setPhotoData(dataUrl);
    } catch (err) {
      console.error('Error comprimiendo foto:', err);
    } finally {
      setCompressing(false);
    }
  };

  const handleSave = async () => {
    const mins = Math.max(5, Number(minutes) || 30);
    await onSave(
      { done, type, minutes: mins },
      done ? `ha hecho ${type} (${mins} min) 💪` : null,
      done ? photoData : null
    );
    onClose();
  };

  return (
    <ModalShell
      title="Hacer deporte"
      subtitle="Cualquier disciplina suma"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {SPORTS_LIST.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => {
                setType(sp);
                setDone(true);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                type === sp
                  ? 'bg-[#1F201D] text-white border-[#1F201D]'
                  : 'bg-white text-[#5E5951] border-[#EDE7DC]'
              }`}
            >
              {sp}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#6F6A61] mb-1">
            Duración (minutos)
          </label>
          <input
            type="number"
            min="5"
            max="300"
            step="5"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#EDE7DC] text-sm font-bold"
          />
        </div>

        <div className="bg-white rounded-2xl p-3 border border-[#EDE7DC] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1F201D] flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-[#8A6F4E]" />
              Subir foto ¡Prueba! (24h)
            </span>
            <label className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-[11px] font-bold text-[#1F201D] cursor-pointer">
              {compressing ? 'Procesando...' : photoData ? 'Cambiar foto' : 'Elegir foto'}
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
          </div>
          {photoData && (
            <div className="relative">
              <img
                src={photoData}
                alt="Vista previa"
                className="w-full h-36 object-cover rounded-xl"
              />
              <button
                type="button"
                onClick={() => setPhotoData(null)}
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          {log?.sport?.done && (
            <button
              type="button"
              onClick={async () => {
                await onSave({ done: false, type, minutes: Number(minutes) || 0 }, null);
                onClose();
              }}
              className="px-4 py-3.5 rounded-2xl bg-white border border-[#E6DFD3] text-[#9E2A2B] text-xs font-bold"
            >
              Quitar
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={compressing}
            className="flex-1 py-3.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold"
          >
            Guardar deporte
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function StepsModal({
  log,
  goals,
  fineSteps = 0,
  tomorrowFineSteps = 0,
  onSave,
  onClose,
}) {
  const baseGoal = goals?.stepsGoal || 10000;
  const totalGoal = baseGoal + fineSteps;
  const [count, setCount] = useState(log?.steps?.count || 0);

  const numeric = Math.max(0, Math.round(Number(count) || 0));
  const pct = Math.min(100, Math.round((numeric / totalGoal) * 100));
  const achieved = numeric >= totalGoal;

  const handleSave = async () => {
    await onSave(
      { count: numeric, done: achieved },
      achieved
        ? `superó su objetivo de pasos (${numeric.toLocaleString('es-ES')}) 👟🔥`
        : null
    );
    onClose();
  };

  return (
    <ModalShell
      title="Pasos diarios"
      subtitle={`Objetivo: ${totalGoal.toLocaleString('es-ES')} pasos`}
      onClose={onClose}
    >
      <div className="space-y-4">
        {fineSteps > 0 && (
          <div className="bg-[#FCE8E6] border border-[#EFCBC6] rounded-2xl p-3 text-xs font-bold text-[#9E2A2B]">
            🚩 Objetivo base {baseGoal.toLocaleString('es-ES')} +{' '}
            {fineSteps.toLocaleString('es-ES')} pasos de multa activa.
          </div>
        )}

        {tomorrowFineSteps > 0 && (
          <div className="bg-[#FAF0C8]/75 border border-[#E9D793] rounded-2xl p-3 text-xs font-bold text-[#7A6017]">
            ⏰ Aviso: mañana tendrás +{tomorrowFineSteps.toLocaleString('es-ES')} pasos de multa pendientes.
          </div>
        )}

        <div className="bg-white rounded-2xl p-4 border border-[#EDE7DC] space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5 text-[#4F6E8E]">
              <Footprints className="w-4 h-4" />
              {numeric.toLocaleString('es-ES')} pasos
            </span>
            <span className={achieved ? 'text-[#3D6A37]' : 'text-[#7B756C]'}>
              {pct}%
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-[#EFEAE0] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${pct}%`,
                backgroundColor: achieved ? '#5B7A56' : '#82A4C7',
              }}
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#6F6A61] mb-1">
            Pasos registrados
          </label>
          <input
            type="number"
            min="0"
            step="100"
            value={count}
            onChange={(e) => setCount(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#EDE7DC] text-base font-extrabold"
          />
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {[1000, 2500, 5000].map((inc) => (
            <button
              key={inc}
              type="button"
              onClick={() => setCount(numeric + inc)}
              className="py-2 rounded-xl bg-white border border-[#EDE7DC] text-[11px] font-bold text-[#1F201D]"
            >
              +{inc.toLocaleString('es-ES')}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCount(totalGoal)}
            className="py-2 rounded-xl bg-[#DCE4EC] text-[11px] font-extrabold text-[#3B5672]"
          >
            Meta ✓
          </button>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold"
        >
          Guardar pasos
        </button>
      </div>
    </ModalShell>
  );
}

export function ScreenModal({ log, goals, onSave, onClose }) {
  const limit = Number(goals?.screenLimitHours) || 4;
  const [hours, setHours] = useState(
    log?.screen?.hours !== undefined && log?.screen?.hours !== null
      ? String(log.screen.hours)
      : ''
  );

  const parsed = hours === '' ? null : Math.max(0, Number(hours));
  const meets = parsed !== null && !Number.isNaN(parsed) ? parsed <= limit : null;

  const handleSave = async () => {
    if (parsed !== null && !Number.isNaN(parsed)) {
      const done = parsed <= limit;
      await onSave(
        { hours: parsed, done },
        done ? `respetó su límite de pantalla (${parsed}h / ${limit}h) 📵` : null
      );
      onClose();
    }
  };

  return (
    <ModalShell
      title="Límite de pantalla"
      subtitle={`Tu objetivo: máximo ${limit}h al día`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="bg-white rounded-2xl p-4 border border-[#EDE7DC] space-y-2.5">
          <label className="block text-[11px] font-bold text-[#6F6A61]">
            Horas de pantalla hoy
          </label>
          <input
            type="number"
            step="0.25"
            min="0"
            max="24"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder={`Ej. ${Math.max(1, limit - 0.5)}`}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#EDE7DC] text-base font-extrabold"
          />
          {meets !== null && (
            <p
              className={`text-xs font-bold flex items-center gap-1.5 ${
                meets ? 'text-[#3D6A37]' : 'text-[#9E2A2B]'
              }`}
            >
              {meets ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  ¡Dentro del límite ({parsed}h ≤ {limit}h)!
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4" />
                  Supera tu límite ({parsed}h &gt; {limit}h)
                </>
              )}
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              await onSave(
                { hours: parsed ?? limit, done: true },
                `cumplió su límite de pantalla (≤ ${limit}h) 📵`
              );
              onClose();
            }}
            className="flex-1 py-3 rounded-2xl bg-[#F2DDD0] text-[#7A442A] text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <Smartphone className="w-3.5 h-3.5" />
            Cumplido ✓
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={hours === ''}
            className="flex-1 py-3 rounded-2xl bg-[#1F201D] text-white text-xs font-bold disabled:opacity-50"
          >
            Guardar horas
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function SleepModal({ log, goals, onGoodnightCheckIn, onSave, onClose }) {
  const bedtime = goals?.sleepBedtime || '23:30';
  const sleepGoal = Number(goals?.sleepHoursGoal) || 8;
  const [hours, setHours] = useState(
    log?.sleep?.hours !== undefined && log?.sleep?.hours !== null
      ? String(log.sleep.hours)
      : ''
  );

  const now = new Date();
  const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const isNowOnTime = isTimeBeforeOrEqualTarget(nowHHMM, bedtime);

  const parsedHours = hours === '' ? null : Number(hours);
  const hasValidHours = parsedHours !== null && !Number.isNaN(parsedHours);
  const meetsSleepGoal = hasValidHours ? parsedHours >= sleepGoal : null;

  const quickPresets = [
    Math.max(4, sleepGoal - 1.5),
    Math.max(4, sleepGoal - 1),
    Math.max(4, sleepGoal - 0.5),
    sleepGoal,
    sleepGoal + 0.5,
  ];

  const handleGoodnight = async () => {
    await onGoodnightCheckIn(nowHHMM);
    onClose();
  };

  const handleSaveHours = async () => {
    if (!hasValidHours) return;
    const cleanHours = Math.max(0, parsedHours);
    const done = cleanHours >= sleepGoal;
    const nextSleep = {
      ...(log?.sleep || {}),
      hours: cleanHours,
      done,
    };
    await onSave(
      nextSleep,
      done
        ? `durmió ${cleanHours}h y cumplió su meta de ${sleepGoal}h 🌙✨`
        : `registró ${cleanHours}h de sueño (meta ${sleepGoal}h) 🌙`
    );
    onClose();
  };

  return (
    <ModalShell
      title="Horario de sueño"
      subtitle={`Meta: acostarse ≤ ${bedtime} · dormir ≥ ${sleepGoal}h`}
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Bloque 1: Check-in nocturno en directo */}
        <div className="bg-[#EDD5E2]/55 border border-[#DFC0D1] rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#5E334B] flex items-center gap-1.5">
              <Moon className="w-4 h-4" />
              Check-in nocturno (+0.5 bonus en pareja)
            </span>
          </div>
          <p className="text-[11px] text-[#6B4A5D] leading-relaxed">
            Si los dos pulsáis «Me voy a dormir» antes de vuestra hora objetivo ({bedtime}), sumáis <strong>+0.5 puntos extra</strong> hoy.
          </p>

          {log?.sleep?.checkedInAt && (
            <p className="text-[11px] font-extrabold text-[#5E334B] bg-white/80 rounded-xl px-3 py-1.5 inline-block">
              ✓ Registrado a las {log.sleep.checkedInAt}
            </p>
          )}

          <button
            type="button"
            onClick={handleGoodnight}
            className="w-full py-3 rounded-2xl bg-[#1F201D] text-white text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <Moon className="w-3.5 h-3.5" />
            Me voy a dormir ahora ({nowHHMM}) {isNowOnTime ? '✓ en hora' : ''}
          </button>
        </div>

        {/* Bloque 2: Validación automática de horas dormidas */}
        <div className="bg-white rounded-2xl p-4 border border-[#EDE7DC] space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold text-[#1F201D]">
              Horas dormidas
            </label>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAF7F2] border border-[#EDE7DC] text-[#5E5951]">
              Tu objetivo: {sleepGoal}h
            </span>
          </div>

          <input
            type="number"
            step="0.5"
            min="0"
            max="16"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder={`Ej. ${sleepGoal}`}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#EDE7DC] text-base font-extrabold"
          />

          <div className="flex flex-wrap gap-1.5">
            {quickPresets.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setHours(String(val))}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                  String(val) === hours
                    ? 'bg-[#1F201D] text-white border-[#1F201D]'
                    : 'bg-[#FAF7F2] text-[#5E5951] border-[#EDE7DC]'
                }`}
              >
                {val}h
              </button>
            ))}
          </div>

          {hasValidHours && (
            <div
              className={`rounded-xl px-3 py-2 text-xs font-bold flex items-center gap-2 ${
                meetsSleepGoal
                  ? 'bg-[#E6EFE3] text-[#3D6A37]'
                  : 'bg-[#FCE8E6] text-[#9E2A2B]'
              }`}
            >
              {meetsSleepGoal ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Cumples tu objetivo de {sleepGoal}h ({parsedHours}h dormidas) ✓
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    Por debajo de tu meta de {sleepGoal}h ({parsedHours}h) — no contará como cumplido
                  </span>
                </>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleSaveHours}
            disabled={!hasValidHours}
            className="w-full py-3 rounded-2xl bg-[#8C5374] text-white text-xs font-bold disabled:opacity-45"
          >
            Guardar horas de sueño
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function AddHabitModal({ hasPartner, onCreate, onClose }) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [shared, setShared] = useState(hasPartner);
  const [weeklyTarget, setWeeklyTarget] = useState(7);
  const [colorIdx, setColorIdx] = useState(0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const c = CUSTOM_COLORS[colorIdx] || CUSTOM_COLORS[0];
    await onCreate({
      title: title.trim(),
      subtitle: subtitle.trim() || 'Hábito personalizado',
      shared: hasPartner ? shared : false,
      weeklyTarget,
      bg: c.bg,
      accent: c.accent,
    });
    onClose();
  };

  return (
    <ModalShell
      title="Nuevo hábito"
      subtitle="Personalízalo para ti o para los dos"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[11px] font-bold text-[#6F6A61] mb-1">
            Nombre del hábito
          </label>
          <input
            type="text"
            maxLength={40}
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Leer 15 min, Crema solar..."
            className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#EDE7DC] text-sm font-bold"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#6F6A61] mb-1">
            Detalle breve (opcional)
          </label>
          <input
            type="text"
            maxLength={50}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Ej. Antes de dormir"
            className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#EDE7DC] text-xs font-medium"
          />
        </div>

        {hasPartner && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShared(true)}
              className={`py-2.5 rounded-2xl text-xs font-bold border ${
                shared
                  ? 'bg-[#1F201D] text-white border-[#1F201D]'
                  : 'bg-white text-[#5E5951] border-[#EDE7DC]'
              }`}
            >
              En pareja 💚
            </button>
            <button
              type="button"
              onClick={() => setShared(false)}
              className={`py-2.5 rounded-2xl text-xs font-bold border ${
                !shared
                  ? 'bg-[#1F201D] text-white border-[#1F201D]'
                  : 'bg-white text-[#5E5951] border-[#EDE7DC]'
              }`}
            >
              Solo mío
            </button>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-bold text-[#6F6A61] mb-1.5">
            Frecuencia semanal (días / semana)
          </label>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setWeeklyTarget(n)}
                className={`flex-1 py-2 rounded-xl text-xs font-extrabold border ${
                  weeklyTarget === n
                    ? 'bg-[#1F201D] text-white border-[#1F201D]'
                    : 'bg-white text-[#5E5951] border-[#EDE7DC]'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#6F6A61] mb-1.5">
            Color de tarjeta
          </label>
          <div className="flex items-center gap-2.5">
            {CUSTOM_COLORS.map((c, idx) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setColorIdx(idx)}
                className={`w-9 h-9 rounded-full border-2 flex items-center justify-center ${
                  colorIdx === idx ? 'border-[#1F201D] scale-110' : 'border-black/10'
                }`}
                style={{ backgroundColor: c.bg }}
              >
                {colorIdx === idx && <Check className="w-4 h-4 text-[#1F201D]" />}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold"
        >
          Añadir hábito
        </button>
      </form>
    </ModalShell>
  );
}

export function CheerModal({
  partnerName = 'tu pareja',
  cheerPresets,
  onSendCheer,
  onSavePresets,
  onClose,
}) {
  const initialList =
    Array.isArray(cheerPresets) && cheerPresets.length > 0
      ? cheerPresets
      : DEFAULT_CHEER_MESSAGES;

  const [presets, setPresets] = useState(initialList);
  const [customMsg, setCustomMsg] = useState('');
  const [editing, setEditing] = useState(false);
  const [newPreset, setNewPreset] = useState('');

  const handleSend = async (msg) => {
    const clean = msg.trim();
    if (!clean) return;
    await onSendCheer(clean);
    onClose();
  };

  const handleAddPreset = async () => {
    const clean = newPreset.trim();
    if (!clean) return;
    const next = [...presets, clean];
    setPresets(next);
    setNewPreset('');
    await onSavePresets(next);
  };

  const handleRemovePreset = async (idx) => {
    const next = presets.filter((_, i) => i !== idx);
    setPresets(next);
    await onSavePresets(next);
  };

  return (
    <ModalShell
      title={`Animar a ${partnerName}`}
      subtitle="Llega como notificación push al instante"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-[#7B756C]">
            Frases rápidas
          </span>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="text-[11px] font-bold text-[#8C5374]"
          >
            {editing ? 'Terminar edición' : 'Editar frases'}
          </button>
        </div>

        <div className="space-y-2">
          {presets.map((msg, idx) => (
            <div key={`${msg}-${idx}`} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => !editing && handleSend(msg)}
                className="flex-1 text-left px-3.5 py-2.5 rounded-2xl bg-white border border-[#EDE7DC] text-xs font-bold text-[#1F201D] active:scale-[0.99] transition-transform"
              >
                {msg}
              </button>
              {editing && (
                <button
                  type="button"
                  onClick={() => handleRemovePreset(idx)}
                  className="w-9 h-9 rounded-xl bg-[#FCE8E6] text-[#9E2A2B] flex items-center justify-center shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        {editing && (
          <div className="flex gap-2">
            <input
              type="text"
              value={newPreset}
              onChange={(e) => setNewPreset(e.target.value)}
              placeholder="Nueva frase rápida..."
              className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#EDE7DC] text-xs font-semibold"
            />
            <button
              type="button"
              onClick={handleAddPreset}
              className="px-3.5 py-2 rounded-xl bg-[#1F201D] text-white text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Añadir
            </button>
          </div>
        )}

        <div className="pt-2 border-t border-[#EDE7DC] flex gap-2">
          <input
            type="text"
            value={customMsg}
            onChange={(e) => setCustomMsg(e.target.value)}
            placeholder="Escribe un mensaje personalizado..."
            className="flex-1 px-3.5 py-2.5 rounded-2xl bg-white border border-[#EDE7DC] text-xs font-semibold"
          />
          <button
            type="button"
            onClick={() => handleSend(customMsg)}
            disabled={!customMsg.trim()}
            className="px-4 py-2.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Enviar
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function FlashChallengeModal({
  partnerName = 'tu pareja',
  usedThisWeek = 0,
  onLaunch,
  onClose,
}) {
  const remaining = Math.max(0, 2 - usedThisWeek);
  const [title, setTitle] = useState('');

  const handleSubmit = async (text) => {
    const clean = text.trim();
    if (!clean || remaining <= 0) return;
    await onLaunch(clean);
    onClose();
  };

  return (
    <ModalShell
      title="Lanzar reto flash 24h ⚡"
      subtitle={`Si ${partnerName} lo cumple en 24h gana +1.0 pt · Te quedan ${remaining}/2 esta semana`}
      onClose={onClose}
    >
      <div className="space-y-4">
        {remaining <= 0 ? (
          <div className="bg-[#FAF0C8] border border-[#E9D793] rounded-2xl p-4 text-xs font-bold text-[#7A6017]">
            Ya has lanzado tus 2 retos flash de esta semana. El lunes se renuevan.
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              {FLASH_CHALLENGE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleSubmit(preset)}
                  className="w-full text-left px-3.5 py-2.5 rounded-2xl bg-white border border-[#EDE7DC] text-xs font-bold text-[#1F201D] flex items-center justify-between active:scale-[0.99]"
                >
                  <span>{preset}</span>
                  <Zap className="w-3.5 h-3.5 text-[#8E7324] shrink-0" />
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                maxLength={70}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="O escribe tu propio reto..."
                className="flex-1 px-3.5 py-2.5 rounded-2xl bg-white border border-[#EDE7DC] text-xs font-semibold"
              />
              <button
                type="button"
                onClick={() => handleSubmit(title)}
                disabled={!title.trim()}
                className="px-4 py-2.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold disabled:opacity-50"
              >
                Lanzar
              </button>
            </div>
          </>
        )}
      </div>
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
  const [savePrize, setSavePrize] = useState(Boolean(wrappedData?.bet && wrappedData?.winnerUid));
  const [nextBet, setNextBet] = useState(currentBet || '');

  if (!wrappedData) return null;

  const handleConfirm = async () => {
    await onSaveToJarAndNewBet({ savePrize, nextBet: nextBet.trim() });
    onClose();
  };

  return (
    <ModalShell
      title="Resumen semanal 🏆"
      subtitle={wrappedData.rangeLabel}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="bg-[#FAF0C8]/75 border border-[#E9D793] rounded-3xl p-4 text-center space-y-2">
          <Trophy className="w-7 h-7 text-[#8E7324] mx-auto" />
          <p className="text-sm font-extrabold text-[#1F201D]">
            {wrappedData.winnerHeadline}
          </p>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <div className="bg-white/85 rounded-2xl p-2.5">
              <p className="text-[10px] font-bold text-[#7B756C]">Tú</p>
              <p className="text-lg font-extrabold text-[#1F201D]">
                {wrappedData.myAvg.toFixed(1)}
              </p>
            </div>
            <div className="bg-white/85 rounded-2xl p-2.5">
              <p className="text-[10px] font-bold text-[#7B756C]">
                {wrappedData.partnerName}
              </p>
              <p className="text-lg font-extrabold text-[#1F201D]">
                {wrappedData.partnerAvg.toFixed(1)}
              </p>
            </div>
          </div>
          <p className="text-[11px] font-semibold text-[#6F6A61]">
            Pecados confesados entre los dos: {wrappedData.totalSlips} 🍪
          </p>
        </div>

        {wrappedData.bet && wrappedData.winnerUid && (
          <label className="flex items-start gap-2.5 bg-white rounded-2xl p-3.5 border border-[#EDE7DC] cursor-pointer">
            <input
              type="checkbox"
              checked={savePrize}
              onChange={(e) => setSavePrize(e.target.checked)}
              className="mt-0.5 accent-[#1F201D]"
            />
            <span className="text-xs text-[#1F201D] leading-snug">
              Guardar <strong>«{wrappedData.bet}»</strong> en{' '}
              <strong>RETOS por cumplir</strong> para {wrappedData.winnerName}.
            </span>
          </label>
        )}

        {!isWeeklyBetLocked ? (
          <div>
            <label className="block text-[11px] font-bold text-[#6F6A61] mb-1">
              Proponer reto para la nueva semana
            </label>
            <input
              type="text"
              value={nextBet}
              onChange={(e) => setNextBet(e.target.value)}
              placeholder="Ej. Quien pierda invita a cenar"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#EDE7DC] text-xs font-bold"
            />
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs font-bold text-[#4A6B46] bg-[#E6EFE3] rounded-2xl p-3">
            <Lock className="w-4 h-4 shrink-0" />
            El reto de esta semana ya está bloqueado hasta el lunes.
          </div>
        )}

        <button
          type="button"
          onClick={handleConfirm}
          className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold"
        >
          Confirmar y seguir
        </button>
      </div>
    </ModalShell>
  );
}

export function PhotoViewerModal({ proof, onClose }) {
  if (!proof) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex flex-col items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between text-white px-1">
          <div>
            <p className="text-sm font-extrabold">{proof.senderName}</p>
            <p className="text-xs text-white/75">
              {proof.caption} · caduca en {formatHoursRemaining(proof.expiresAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <img
          src={proof.imageData}
          alt={proof.caption}
          className="w-full max-h-[75vh] object-contain rounded-3xl bg-black"
        />
      </div>
    </div>
  );
}
