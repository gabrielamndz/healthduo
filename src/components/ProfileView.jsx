import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  Heart,
  LogOut,
  Save,
  Link2,
  UserCheck,
  Bell,
  BellRing,
  Send,
  Loader2,
  Calendar,
  ChevronDown,
  ChevronUp,
  Footprints,
} from 'lucide-react';
import {
  CORE_HABITS,
  DEFAULT_GOALS,
  getHabitWeeklyTarget,
} from '../utils/habits';
import { subscribeDeviceToPush } from '../utils/push';

export default function ProfileView({
  myProfile,
  partnerProfile,
  myCustomHabits = [],
  shortcutToken = '',
  onLinkPartner,
  onSaveGoals,
  onSavePushSubscription,
  onTestPush,
  onLogout,
}) {
  const [partnerCode, setPartnerCode] = useState('');
  const [linking, setLinking] = useState(false);
  const [linkMsg, setLinkMsg] = useState({ type: '', text: '' });
  const [copied, setCopied] = useState(false);
  const [copiedShortcut, setCopiedShortcut] = useState(false);

  const hasPush = Boolean(myProfile?.pushSubscription?.endpoint);
  const partnerHasPush = Boolean(partnerProfile?.pushSubscription?.endpoint);

  const [pushLoading, setPushLoading] = useState(false);
  const [pushMsg, setPushMsg] = useState({ type: '', text: '' });
  const [testLoading, setTestLoading] = useState(false);
  const [showPushSettings, setShowPushSettings] = useState(!hasPush);

  useEffect(() => {
    if (!hasPush) {
      setShowPushSettings(true);
    }
  }, [hasPush]);

  const goals = myProfile?.goals || DEFAULT_GOALS;
  const [stepsGoal, setStepsGoal] = useState(goals.stepsGoal || 10000);
  const [screenLimitHours, setScreenLimitHours] = useState(
    goals.screenLimitHours ?? 4
  );
  const [sleepBedtime, setSleepBedtime] = useState(
    goals.sleepBedtime || '23:30'
  );
  const [sleepHoursGoal, setSleepHoursGoal] = useState(
    goals.sleepHoursGoal || 8
  );
  const [showPeriodTracker, setShowPeriodTracker] = useState(
    goals.showPeriodTracker !== false
  );
  const [weeklyFreq, setWeeklyFreq] = useState(() => {
    const init = {};
    for (const h of CORE_HABITS) {
      init[h.id] = getHabitWeeklyTarget(h, goals);
    }
    return init;
  });
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (myProfile?.goals) {
      const g = myProfile.goals;
      setStepsGoal(g.stepsGoal || 10000);
      setScreenLimitHours(g.screenLimitHours ?? 4);
      setSleepBedtime(g.sleepBedtime || '23:30');
      setSleepHoursGoal(g.sleepHoursGoal || 8);
      setShowPeriodTracker(g.showPeriodTracker !== false);
      const nextFreq = {};
      for (const h of [...CORE_HABITS, ...myCustomHabits]) {
        nextFreq[h.id] = getHabitWeeklyTarget(h, g);
      }
      setWeeklyFreq(nextFreq);
    }
  }, [myProfile, myCustomHabits]);

  const handleCopy = () => {
    if (!myProfile?.inviteCode) return;
    navigator.clipboard?.writeText(myProfile.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const appOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://healthduo.vercel.app';
  const shortcutApiUrl = `${appOrigin}/api/steps?token=${shortcutToken || 'TU_TOKEN'}&pasos=`;

  const handleCopyShortcut = () => {
    navigator.clipboard?.writeText(shortcutApiUrl);
    setCopiedShortcut(true);
    setTimeout(() => setCopiedShortcut(false), 2000);
  };

  const handleLinkSubmit = async (e) => {
    e.preventDefault();
    if (!partnerCode.trim()) return;
    setLinking(true);
    setLinkMsg({ type: '', text: '' });
    const res = await onLinkPartner(partnerCode.trim().toUpperCase());
    setLinkMsg({
      type: res.ok ? 'ok' : 'err',
      text: res.message,
    });
    if (res.ok) setPartnerCode('');
    setLinking(false);
  };

  const handleEnablePush = async () => {
    setPushLoading(true);
    setPushMsg({ type: '', text: '' });
    try {
      const res = await subscribeDeviceToPush();
      if (!res.ok) {
        setPushMsg({ type: 'err', text: res.message });
      } else {
        await onSavePushSubscription(res.subscription);
        setPushMsg({
          type: 'ok',
          text: '¡Notificaciones activadas en este iPhone! Pulsa "Probar" para comprobarlo.',
        });
      }
    } catch (err) {
      setPushMsg({
        type: 'err',
        text: err.message || 'Error activando notificaciones.',
      });
    } finally {
      setPushLoading(false);
    }
  };

  const handleTestPush = async () => {
    setTestLoading(true);
    setPushMsg({ type: '', text: '' });
    const res = await onTestPush();
    setPushMsg({
      type: res.ok ? 'ok' : 'err',
      text: res.ok
        ? 'Aviso de prueba enviado. Debería saltarte en el iPhone ahora mismo.'
        : res.error ||
          'No se pudo enviar el aviso de prueba. Pulsa "Reactivar" primero.',
    });
    setTestLoading(false);
  };

  const handleGoalsSubmit = async (e) => {
    e.preventDefault();
    await onSaveGoals({
      stepsGoal: Math.max(1000, Number(stepsGoal) || 10000),
      screenLimitHours: Math.max(0.5, Number(screenLimitHours) || 4),
      sleepBedtime: sleepBedtime || '23:30',
      sleepHoursGoal: Math.max(4, Number(sleepHoursGoal) || 8),
      showPeriodTracker,
      weeklyFreq,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  const allHabitsForFreq = [...CORE_HABITS, ...myCustomHabits];

  return (
    <div className="space-y-4 pb-28">
      {/* 1. Datos de cuenta */}
      <div className="bg-white/90 rounded-[28px] p-5 border border-[#EDE7DC] flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-[#1F201D] text-white font-extrabold text-xl flex items-center justify-center shrink-0">
          {(myProfile?.firstName?.[0] || 'H').toUpperCase()}
          {(myProfile?.lastName?.[0] || 'D').toUpperCase()}
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-extrabold text-[#1F201D] truncate">
            {myProfile?.firstName} {myProfile?.lastName}
          </h3>
          <p className="text-xs text-[#7B756C] truncate">{myProfile?.email}</p>
        </div>
      </div>

      {/* 2. Enlace de pareja */}
      <div className="bg-[#EDD5E2]/55 rounded-[28px] p-5 border border-[#E5C5D6]">
        <div className="flex items-center gap-2 mb-3">
          <Heart className="w-4 h-4 text-[#8C5374]" />
          <h3 className="text-sm font-extrabold text-[#1F201D]">
            Mi pareja en HealthDuo
          </h3>
        </div>

        {partnerProfile ? (
          <div className="bg-white/85 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#DCE5D8] flex items-center justify-center text-[#5B7A56]">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#1F201D]">
                {partnerProfile.firstName} {partnerProfile.lastName}
              </p>
              <p className="text-xs text-[#6F6A61]">
                Enlazados en tiempo real 💚
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white/85 rounded-2xl p-3.5">
              <p className="text-[11px] font-semibold text-[#7B756C] mb-1">
                Tu código de invitación (compártelo con tu pareja):
              </p>
              <div className="flex items-center justify-between">
                <span className="text-xl font-extrabold tracking-widest text-[#1F201D]">
                  {myProfile?.inviteCode || '...'}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-3 py-1.5 rounded-xl bg-[#1F201D] text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copiar
                    </>
                  )}
                </button>
              </div>
            </div>

            <form onSubmit={handleLinkSubmit} className="space-y-2.5">
              <label className="block text-xs font-bold text-[#5E4452]">
                ¿Ya tienes el código de tu pareja?
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={partnerCode}
                  onChange={(e) => setPartnerCode(e.target.value)}
                  placeholder="Ej. HD-4829"
                  className="flex-1 px-3.5 py-2.5 rounded-2xl bg-white border border-[#DFC2D2] text-sm font-bold uppercase tracking-wider focus:outline-none focus:border-[#1F201D]"
                />
                <button
                  type="submit"
                  disabled={linking}
                  className="px-4 py-2.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Enlazar
                </button>
              </div>
              {linkMsg.text && (
                <p
                  className={`text-xs font-semibold ${
                    linkMsg.type === 'ok' ? 'text-[#3D6A37]' : 'text-[#9E2A2B]'
                  }`}
                >
                  {linkMsg.text}
                </p>
              )}
            </form>
          </div>
        )}
      </div>

      {/* 3. Objetivos personales + Frecuencia semanal + Seguimiento menstrual */}
      <form
        onSubmit={handleGoalsSubmit}
        className="bg-white/90 rounded-[28px] p-5 border border-[#EDE7DC] space-y-4"
      >
        <h3 className="text-sm font-extrabold text-[#1F201D]">
          Mis objetivos personales
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#6F6A61] mb-1">
              Límite pantalla (h/día)
            </label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="16"
              value={screenLimitHours}
              onChange={(e) => setScreenLimitHours(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#6F6A61] mb-1">
              Pasos diarios
            </label>
            <input
              type="number"
              step="500"
              min="1000"
              value={stepsGoal}
              onChange={(e) => setStepsGoal(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#6F6A61] mb-1">
              Hora de acostarse
            </label>
            <input
              type="time"
              value={sleepBedtime}
              onChange={(e) => setSleepBedtime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#6F6A61] mb-1">
              Horas de sueño
            </label>
            <input
              type="number"
              step="0.5"
              min="4"
              max="12"
              value={sleepHoursGoal}
              onChange={(e) => setSleepHoursGoal(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm font-bold"
            />
          </div>
        </div>

        {/* Opción seguimiento semana de menstruación */}
        <div className="bg-[#FAF7F2] rounded-2xl p-3.5 border border-[#EDE7DC] flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-[#1F201D]">
              Mostrar botón «Semana de regla 🌸»
            </p>
            <p className="text-[11px] text-[#8C877E]">
              Permite marcarla en Hoy y suaviza el umbral de racha
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPeriodTracker(!showPeriodTracker)}
            className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 ${
              showPeriodTracker ? 'bg-[#1F201D]' : 'bg-[#DDD6C9]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                showPeriodTracker ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Frecuencia semanal individual */}
        <div className="pt-3 border-t border-[#F0EAE0] space-y-2.5">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#5B7A56]" />
            <h4 className="text-xs font-extrabold text-[#1F201D]">
              Mi frecuencia semanal (días / semana)
            </h4>
          </div>
          <p className="text-[11px] text-[#8C877E] leading-snug">
            Si eliges menos de 7 días (ej. deporte 4/7), tus días de descanso no te bajarán la puntuación.
          </p>

          <div className="space-y-2">
            {allHabitsForFreq.map((h) => {
              const val = weeklyFreq[h.id] ?? getHabitWeeklyTarget(h, goals);
              return (
                <div
                  key={h.id}
                  className="flex items-center justify-between bg-[#FAF7F2] px-3 py-2 rounded-2xl border border-[#EDE7DC]"
                >
                  <span className="text-xs font-bold text-[#1F201D] truncate pr-2">
                    {h.title}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() =>
                          setWeeklyFreq((prev) => ({ ...prev, [h.id]: n }))
                        }
                        className={`w-6 h-6 rounded-lg text-[10px] font-extrabold transition-colors ${
                          val === n
                            ? 'bg-[#1F201D] text-white'
                            : 'bg-white text-[#7B756C] border border-[#E6DFD3]'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-2xl bg-[#1F201D] text-white text-xs font-bold flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" />
          {savedToast ? '¡Objetivos guardados! ✓' : 'Guardar mis objetivos'}
        </button>
      </form>

      {/* 4. Token personal para Atajo automático de Apple Salud (23:55) */}
      <div className="bg-white/90 rounded-[28px] p-5 border border-[#EDE7DC] space-y-2.5">
        <div className="flex items-center gap-2">
          <Footprints className="w-4 h-4 text-[#4F6E8E]" />
          <h3 className="text-sm font-extrabold text-[#1F201D]">
            Automatización pasos Apple Salud (23:55)
          </h3>
        </div>
        <p className="text-[11px] text-[#6F6A61] leading-relaxed">
          Copia esta URL con tu token personal y úsala en Atajos con la acción <strong>Obtener contenido de URL</strong> para mandar tus pasos en segundo plano sin abrir la app:
        </p>
        <div className="flex items-center gap-2 bg-[#FAF7F2] p-2.5 rounded-2xl border border-[#E6DFD3]">
          <code className="text-[10px] flex-1 truncate font-mono text-[#1F201D]">
            {shortcutApiUrl}
          </code>
          <button
            type="button"
            onClick={handleCopyShortcut}
            className="px-3 py-1.5 rounded-xl bg-[#1F201D] text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
          >
            <Copy className="w-3 h-3" />
            {copiedShortcut ? 'Copiada' : 'Copiar URL'}
          </button>
        </div>
      </div>

      {/* 5. Notificaciones Push (al final y plegable una vez configuradas) */}
      <div className="bg-[#DCE4EC]/55 rounded-[28px] border border-[#CBD8E4] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowPushSettings((prev) => !prev)}
          className="w-full px-5 py-4 flex items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {hasPush ? (
              <BellRing className="w-4 h-4 text-[#4F6E8E] shrink-0" />
            ) : (
              <Bell className="w-4 h-4 text-[#4F6E8E] shrink-0" />
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-[#1F201D]">
                Notificaciones en el móvil
              </h3>
              {hasPush && !showPushSettings && (
                <p className="text-[11px] text-[#4C5C6E] truncate">
                  Configuradas · pulsa para probar o reactivar
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                hasPush
                  ? 'bg-[#DCE5D8] text-[#3D6A37]'
                  : 'bg-white/80 text-[#7B756C]'
              }`}
            >
              {hasPush ? 'Activas' : 'Desactivadas'}
            </span>
            {showPushSettings ? (
              <ChevronUp className="w-4 h-4 text-[#4F6E8E]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#4F6E8E]" />
            )}
          </div>
        </button>

        {showPushSettings && (
          <div className="px-5 pb-5 space-y-3 border-t border-[#CBD8E4]/60 pt-3">
            <p className="text-xs text-[#4C5C6E] leading-relaxed">
              Recibe un aviso en la pantalla bloqueada cada vez que tu pareja complete un hábito, confiese un capricho, ponga una multa o te envíe ánimos.
            </p>

            {partnerProfile && (
              <p className="text-[11px] font-semibold text-[#4F6E8E]">
                Estado de {partnerProfile.firstName}:{' '}
                {partnerHasPush
                  ? 'notificaciones activadas ✓'
                  : 'aún no las ha activado en su móvil'}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleEnablePush}
                disabled={pushLoading}
                className="flex-1 py-3 px-4 rounded-2xl bg-[#1F201D] text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {pushLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Bell className="w-3.5 h-3.5" />
                    {hasPush
                      ? 'Reactivar en este móvil'
                      : 'Activar notificaciones'}
                  </>
                )}
              </button>

              {hasPush && (
                <button
                  type="button"
                  onClick={handleTestPush}
                  disabled={testLoading}
                  className="py-3 px-4 rounded-2xl bg-white text-[#1F201D] border border-[#CBD8E4] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {testLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Probar
                    </>
                  )}
                </button>
              )}
            </div>

            {pushMsg.text && (
              <p
                className={`text-xs font-semibold ${
                  pushMsg.type === 'ok' ? 'text-[#3D6A37]' : 'text-[#9E2A2B]'
                }`}
              >
                {pushMsg.text}
              </p>
            )}
          </div>
        )}
      </div>

      {/* 6. Cerrar sesión */}
      <button
        onClick={onLogout}
        className="w-full py-3.5 rounded-2xl bg-white border border-[#E6DFD3] text-[#9E2A2B] text-xs font-bold flex items-center justify-center gap-2"
      >
        <LogOut className="w-4 h-4" />
        Cerrar sesión
      </button>
    </div>
  );
}
