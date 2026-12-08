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
} from 'lucide-react';
import {
  SPORTS_LIST,
  SLIP_PRESETS,
  CUSTOM_COLORS,
} from '../utils/habits';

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

export function EatModal({ log, onSave, onClose }) {
  const eat = log?.eat || { done: false, slips: [] };
  const [slipText, setSlipText] = useState('');

  const handleToggleClean = () => {
    onSave(
      { ...eat, done: !eat.done },
      !eat.done ? 'ha cumplido hoy comiendo bien 🥗' : null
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
    onSave(
      { ...eat, slips: nextSlips },
      `confesó un capricho: "${clean}" 🍪`
    );
    setSlipText('');
  };

  const handleRemoveSlip = (idx) => {
    const nextSlips = (eat.slips || []).filter((_, i) => i !== idx);
    onSave({ ...eat, slips: nextSlips }, null);
  };

  return (
    <ModalShell
      title="Comer bien"
      subtitle="Marca tu día limpio o confiesa un picoteo"
      bg="#DCE5D8"
      onClose={onClose}
    >
      <button
        onClick={handleToggleClean}
        className={`w-full py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 mb-5 transition-all ${
          eat.done
            ? 'bg-[#5B7A56] text-white'
            : 'bg-[#1F201D] text-white'
        }`}
      >
        <Check className="w-4 h-4" />
        {eat.done ? 'Día limpio cumplido (pulsa para quitar)' : 'Marcar día comiendo bien ✓'}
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

  const handleSave = () => {
    onSave(
      { done: true, type: selected, minutes: Number(minutes) || 30 },
      `ha hecho deporte: ${selected} (${minutes} min) 💪`
    );
    onClose();
  };

  const handleUndo = () => {
    onSave({ done: false, type: '', minutes: 0 }, null);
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
      <div className="flex flex-wrap gap-2 mb-5">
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
      <div className="flex gap-2 mb-5">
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

      <button
        onClick={handleSave}
        className="w-full py-3.5 rounded-2xl bg-[#1F201D] text-white font-bold text-sm flex items-center justify-center gap-2"
      >
        <Dumbbell className="w-4 h-4" />
        Registrar {selected} ({minutes} min)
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

export function StepsModal({ log, goals, onSave, onClose }) {
  const goal = goals?.stepsGoal || 10000;
  const current = log?.steps?.count || 0;
  const [val, setVal] = useState(String(current));
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const appOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://tu-app.vercel.app';
  const shortcutUrlTemplate = `${appOrigin}/?pasos=`;

  const applySteps = (num) => {
    const clean = Math.max(0, Math.round(Number(num) || 0));
    const justHitGoal = current < goal && clean >= goal;
    onSave(
      { count: clean, done: clean >= goal },
      justHitGoal
        ? `¡ha completado los ${goal.toLocaleString('es-ES')} pasos diarios! 👟🔥`
        : null
    );
    onClose();
  };

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(shortcutUrlTemplate);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const pct = Math.min(100, Math.round(((Number(val) || 0) / goal) * 100));

  return (
    <ModalShell
      title={`${goal.toLocaleString('es-ES')} pasos diarios`}
      subtitle="Registra tus pasos o conéctalo con Apple Salud"
      bg="#DCE4EC"
      onClose={onClose}
    >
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
            onClick={() => setVal(String(goal))}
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

      {/* Guía real de Apple Salud vía Atajos (iOS Shortcuts) */}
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
              Al abrirse ese enlace, HealthDuo guarda automáticamente tus pasos del día y avisa a tu pareja si pasas de {goal.toLocaleString('es-ES')}.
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
      shared: hasPartner ? shared : false,
    });
    onClose();
  };

  return (
    <ModalShell
      title="Nuevo hábito"
      subtitle="Personaliza vuestra rutina diaria"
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
