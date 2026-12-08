import React, { useState } from 'react';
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
} from 'lucide-react';
import {
  SPORTS_LIST,
  SLIP_PRESETS,
  CUSTOM_COLORS,
  DEFAULT_CHEER_MESSAGES,
} from '../utils/habits';
import { compressImageToDataUrl } from '../utils/images';
import { formatHoursRemaining } from '../utils/dates';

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
          Foto-prueba rápida (opcional · 24h)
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
            alt="Foto prueba"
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

export function EatModal({ log, onSave, onSaveSlip, onClose }) {
  const eat = log?.eat || { done: false, slips: [] };
  const [slipText, setSlipText] = useState('');
  const [photoData, setPhotoData] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const handleToggleClean = () => {
    const nextDone = !eat.done;
    onSave(
      { ...eat, done: nextDone },
      nextDone
        ? photoData
          ? 'ha cumplido hoy comiendo bien (con foto-prueba 📸) 🥗'
          : 'ha cumplido hoy comiendo bien 🥗'
        : null,
      nextDone ? photoData : null
    );
    onClose();
  };

  const handleUploadOnlyPhoto = () => {
    if (!photoData) return;
    onSave(
      { ...eat, done: true },
      'subió foto-prueba de su comida saludable 📸🥗',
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
    const nextSlips = [...(eat.slips || []), { text: clean, time: now }];
    onSaveSlip({ ...eat, slips: nextSlips }, clean);
    setSlipText('');
  };

  const handleRemoveSlip = (idx) => {
    const nextSlips = (eat.slips || []).filter((_, i) => i !== idx);
    onSave({ ...eat, slips: nextSlips }, null, null);
  };

  return (
    <ModalShell
      title="Comer bien"
      subtitle="Marca tu día limpio, sube foto-prueba o confiesa un picoteo"
      bg="#DCE5D8"
      onClose={onClose}
    >
      <PhotoProofPicker
        photoData={photoData}
        onPhotoChange={setPhotoData}
        busy={photoBusy}
        setBusy={setPhotoBusy}
      />

      {eat.done && photoData ? (
        <button
          onClick={handleUploadOnlyPhoto}
          disabled={photoBusy}
          className="w-full py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 mb-3 bg-[#1F201D] text-white"
        >
          <Camera className="w-4 h-4" />
          Enviar foto-prueba de hoy
        </button>
      ) : null}

      <button
        onClick={handleToggleClean}
        disabled={photoBusy}
        className={`w-full py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 mb-5 transition-all ${
          eat.done ? 'bg-[#5B7A56] text-white' : 'bg-[#1F201D] text-white'
        }`}
      >
        <Check className="w-4 h-4" />
        {eat.done
          ? 'Día limpio cumplido (pulsa para quitar)'
          : photoData
          ? 'Marcar día limpio + enviar foto ✓'
          : 'Marcar día comiendo bien ✓'}
      </button>

      <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC]">
        <div className="flex items-center gap-2 mb-3">
          <Cookie className="w-4 h-4 text-[#9C6245]" />
          <p className="text-xs font-bold uppercase tracking-wider text-[#6F6A61]">
            ¿Has picado algo? Confiésalo
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mb-3">
          {SLIP_PRESETS.map((preset) => (
            <button
              key={preset}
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
            onClick={() => handleAddSlip(slipText)}
            className="px-4 py-2.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold"
          >
            Avisar
          </button>
        </div>

        {(eat.slips || []).length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#F0EAE0] space-y-2">
            <p className="text-[11px] font-semibold text-[#8C877E]">
              Caprichos de hoy:
            </p>
            {eat.slips.map((s, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs bg-[#FAF7F2] px-3 py-2 rounded-xl"
              >
                <span>
                  🍪 <strong>{s.text}</strong>{' '}
                  <span className="text-[#8C877E]">({s.time})</span>
                </span>
                <button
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
  const sport = log?.sport || { done: false, type: 'Gym', minutes: 45 };
  const [selected, setSelected] = useState(sport.type || 'Gym');
  const [minutes, setMinutes] = useState(sport.minutes || 45);
  const [photoData, setPhotoData] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const handleSave = () => {
    onSave(
      { done: true, type: selected, minutes: Number(minutes) || 30 },
      photoData
        ? `ha hecho deporte: ${selected} (${minutes} min) con foto-prueba 📸💪`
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
      subtitle="Da igual el deporte, lo importante es moverse"
      bg="#EFE5D8"
      onClose={onClose}
    >
      <p className="text-xs font-bold text-[#6F6A61] mb-2">Elige actividad</p>
      <div className="flex flex-wrap gap-2 mb-4">
        {SPORTS_LIST.map((item) => (
          <button
            key={item}
            onClick={() => setSelected(item)}
            className={`px-3.5 py-2 rounded-2xl text-xs font-semibold transition-all ${
              selected === item
                ? 'bg-[#1F201D] text-white'
                : 'bg-white border border-[#E6DFD3] text-[#1F201D]'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <p className="text-xs font-bold text-[#6F6A61] mb-2">Duración (minutos)</p>
      <div className="flex gap-2 mb-4">
        {[20, 30, 45, 60, 90].map((m) => (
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
          ? `Registrar ${selected} + foto 📸`
          : `Registrar ${selected} (${minutes} min)`}
      </button>

      {sport.done && (
        <button
          onClick={handleUndo}
          className="w-full mt-2.5 py-2.5 rounded-2xl text-xs font-semibold text-[#8C877E]"
        >
          Desmarcar deporte de hoy
        </button>
      )}
    </ModalShell>
  );
}

export function StepsModal({ log, goals, fineSteps = 0, onSave, onClose }) {
  const baseGoal = goals?.stepsGoal || 10000;
  const totalGoal = baseGoal + fineSteps;
  const current = log?.steps?.count || 0;
  const [val, setVal] = useState(String(current));
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const appOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://tu-app.vercel.app';
  const shortcutUrlTemplate = `${appOrigin}/?pasos=`;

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
    navigator.clipboard?.writeText(shortcutUrlTemplate);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const pct = Math.min(100, Math.round(((Number(val) || 0) / totalGoal) * 100));

  return (
    <ModalShell
      title={`${totalGoal.toLocaleString('es-ES')} pasos diarios`}
      subtitle={
        fineSteps > 0
          ? `Base ${baseGoal.toLocaleString('es-ES')} + ${fineSteps.toLocaleString('es-ES')} por multa 🚩`
          : 'Registra tus pasos o conéctalo con Apple Salud'
      }
      bg="#DCE4EC"
      onClose={onClose}
    >
      {fineSteps > 0 && (
        <div className="mb-3 bg-[#FCE8E6] border border-[#F5C6C2] rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#9E2A2B]">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Tienes una multa activa de +{fineSteps.toLocaleString('es-ES')} pasos hoy por un capricho.
        </div>
      )}

      <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC] mb-4">
        <div className="flex items-end justify-between mb-2">
          <span className="text-3xl font-extrabold text-[#1F201D]">
            {(Number(val) || 0).toLocaleString('es-ES')}
          </span>
          <span className="text-xs font-bold text-[#4F6E8E]">{pct}%</span>
        </div>
        <div className="h-3 bg-[#EFEAE0] rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-[#7FA1C3] rounded-full transition-all duration-300"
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
            onClick={() => setVal(String((Number(val) || 0) + 1000))}
            className="py-2 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-xs font-bold"
          >
            +1.000
          </button>
          <button
            type="button"
            onClick={() => setVal(String((Number(val) || 0) + 2500))}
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
        Guardar pasos
      </button>

      <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC]">
        <button
          type="button"
          onClick={() => setShowGuide(!showGuide)}
          className="w-full flex items-center justify-between text-left"
        >
          <span className="text-xs font-bold text-[#1F201D] flex items-center gap-2">
            <ExternalLink className="w-4 h-4 text-[#4F6E8E]" />
            Sincronizar con Apple Salud (Atajo iPhone)
          </span>
          <span className="text-xs font-semibold text-[#4F6E8E]">
            {showGuide ? 'Ocultar' : 'Cómo hacerlo'}
          </span>
        </button>

        {showGuide && (
          <div className="mt-3 pt-3 border-t border-[#F0EAE0] text-xs text-[#5E5951] space-y-2 leading-relaxed">
            <p>
              Crea un atajo de 3 pasos en la app <strong>Atajos</strong> de tu iPhone para enviar tus pasos de Salud con un toque (o cada noche automáticamente):
            </p>
            <ol className="list-decimal pl-4 space-y-1">
              <li>
                Añade acción <strong>"Buscar muestras de Salud"</strong> → Tipo: <em>Pasos</em>, Fecha de inicio: <em>es hoy</em>.
              </li>
              <li>
                Añade acción <strong>"Calcular estadísticas"</strong> → <em>Suma</em> de las muestras de Salud.
              </li>
              <li>
                Añade acción <strong>"Abrir URL"</strong> con esta dirección seguida de la variable <em>Estadísticas</em>:
              </li>
            </ol>
            <div className="flex items-center gap-2 bg-[#FAF7F2] p-2.5 rounded-xl border border-[#E6DFD3]">
              <code className="text-[11px] flex-1 truncate font-mono text-[#1F201D]">
                {shortcutUrlTemplate}[Suma]
              </code>
              <button
                onClick={handleCopyUrl}
                className="px-2.5 py-1 rounded-lg bg-[#1F201D] text-white text-[11px] font-semibold flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                {copiedUrl ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <p className="text-[11px] text-[#8C877E]">
              Al abrirse ese enlace, HealthDuo guarda automáticamente tus pasos del día y avisa a tu pareja si pasas de {totalGoal.toLocaleString('es-ES')}.
            </p>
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
        ? `lleva ${parsed}h de pantalla hoy (límite ${limit}h) 📱`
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
          ¿Cuántas horas llevas hoy? (opcional)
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
          Puedes cambiar tu límite diario en cualquier momento desde la pestaña <strong>Perfil</strong>.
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
          Registrar {hours}h (me pasé hoy)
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

export function SleepModal({ log, goals, onSave, onClose }) {
  const bedtime = goals?.sleepBedtime || '23:30';
  const sleepGoal = goals?.sleepHoursGoal || 8;
  const sleep = log?.sleep || { done: false, hours: '' };
  const [hours, setHours] = useState(
    sleep.hours !== undefined && sleep.hours !== '' ? String(sleep.hours) : ''
  );

  const handleSave = (done) => {
    const parsed = hours === '' ? null : Number(hours);
    onSave(
      { done, hours: parsed },
      done
        ? `ha cumplido su horario de sueño${parsed ? ` (${parsed}h)` : ''} 🌙`
        : null
    );
    onClose();
  };

  return (
    <ModalShell
      title="Horario de sueño"
      subtitle={`Tu objetivo: dormir antes de las ${bedtime} (${sleepGoal}h)`}
      bg="#EDD5E2"
      onClose={onClose}
    >
      <div className="bg-white rounded-3xl p-4 border border-[#EDE7DC] mb-4">
        <label className="block text-xs font-bold text-[#6F6A61] mb-2">
          Horas dormidas (opcional)
        </label>
        <input
          type="number"
          step="0.5"
          min="0"
          max="16"
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          placeholder={`Ej. ${sleepGoal}`}
          className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-base font-bold focus:outline-none focus:border-[#1F201D]"
        />
      </div>

      <button
        onClick={() => handleSave(!sleep.done)}
        className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-bold text-sm flex items-center justify-center gap-2"
      >
        <Moon className="w-4 h-4" />
        {sleep.done ? 'Desmarcar horario de sueño' : 'Cumplí mi horario de sueño ✓'}
      </button>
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

        {/* Frecuencia semanal */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-[#6F6A61]">
              Frecuencia semanal
            </label>
            <span className="text-xs font-extrabold text-[#1F201D]">
              {weeklyTarget === 7 ? 'Todos los días (7/7)' : `${weeklyTarget} días / semana`}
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
          <p className="text-[11px] text-[#8C877E] mt-1.5">
            Si pones menos de 7 días, descansar no te bajará la nota. Cada uno puede ajustar su frecuencia en Perfil.
          </p>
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
