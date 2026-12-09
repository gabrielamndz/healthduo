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
  Palette,
} from 'lucide-react';
import {
  CORE_HABITS,
  DEFAULT_GOALS,
  PROFILE_THEMES,
  getProfileTheme,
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
  onSaveProfileColor,
  onSavePushSubscription,
  onTestPush,
  onLogout,
}) {
  const [partnerCode, setPartnerCode] = useState('');
  const [linking, setLinking] = useState(false);
  const [linkMsg, setLinkMsg] = useState({ type: '', text: '' });
  const [copied, setCopied] = useState(false);
  const [copiedShortcut, setCopiedShortcut] = useState(false);

  const theme = getProfileTheme(myProfile?.profileColor);
  const partnerTheme = getProfileTheme(partnerProfile?.profileColor);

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
      {/* 1. Datos de cuenta + Selector personal de color de perfil */}
      <div
        className="rounded-[28px] p-5 border space-y-4 transition-colors duration-300"
        style={{
          backgroundColor: theme.cardBg,
          borderColor: theme.cardBorder,
        }}
      >
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl font-extrabold text-xl flex items-center justify-center shrink-0 shadow-sm transition-colors duration-300"
            style={{
              backgroundColor: theme.accentBg,
              color: theme.accentText,
            }}
          >
            {(myProfile?.firstName?.[0] || 'H').toUpperCase()}
            {(myProfile?.lastName?.[0] || 'D').toUpperCase()}
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-[#1F201D] truncate">
              {myProfile?.firstName} {myProfile?.lastName}
            </h3>
            <p className="text-xs text-[#6F6A61] truncate">{myProfile?.email}</p>
          </div>
        </div>

        {/* Selector de color de perfil */}
        <div className="pt-3 border-t border-black/5">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F6A61] flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" style={{ color: theme.accentBg }} />
              Color de mi perfil
            </span>
            <span
              className="text-[11px] font-bold"
              style={{ color: theme.softText }}
            >
              {theme.name}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            {PROFILE_THEMES.map((t) => {
              const selected = theme.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSaveProfileColor(t.id)}
                  title={t.name}
                  aria-label={`Color ${t.name}`}
                  className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-transform active:scale-95 ${
                    selected ? 'scale-110 shadow-sm' : 'border-black/10'
                  }`}
                  style={{
                    backgroundColor: t.swatch,
                    borderColor: selected ? t.accentBg : undefined,
                  }}
                >
                  {selected && (
                    <Check
                      className="w-4 h-4 stroke-[2.8]"
                      style={{ color: t.accentBg }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Enlace de pareja */}
      <div
        className="rounded-[28px] p-5 border transition-colors duration-300"
        style={{
          backgroundColor: theme.id === 'classic' ? '#EDD5E28C' : `${theme.swatch}99`,
          borderColor: theme.cardBorder,
        }}
      >
        <div className="flex items-center gap-2 mb-3">
          <Heart className="w-4 h-4" style={{ color: theme.accentBg }} />
          <h3 className="text-sm font-extrabold text-[#1F201D]">
            Mi pareja en HealthDuo
          </h3>
        </div>

        {partnerProfile ? (
          <div className="bg-white/85 rounded-2xl p-4 flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: partnerTheme.swatch,
                color: partnerTheme.accentBg,
              }}
            >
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
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                  style={{
                    backgroundColor: theme.accentBg,
                    color: theme.accentText,
                  }}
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
                  className="px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
                  style={{
                    backgroundColor: theme.accentBg,
                    color: theme.accentText,
                  }}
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
        className="bg-white/90 rounded-[28px] p-5 border space-y-4"
        style={{ borderColor: theme.cardBorder }}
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
              className="w-full px-3 py-2.5 rounded-2xl border text-sm font-bold"
              style={{ backgroundColor: theme.softBg, borderColor: theme.cardBorder }}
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
              className="w-full px-3 py-2.5 rounded-2xl border text-sm font-bold"
              style={{ backgroundColor: theme.softBg, borderColor: theme.cardBorder }}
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
              className="w-full px-3 py-2.5 rounded-2xl border text-sm font-bold"
              style={{ backgroundColor: theme.softBg, borderColor: theme.cardBorder }}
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
              className="w-full px-3 py-2.5 rounded-2xl border text-sm font-bold"
              style={{ backgroundColor: theme.softBg, borderColor: theme.cardBorder }}
            />
          </div>
        </div>

        {/* Opción seguimiento semana de menstruación */}
        <div
          className="rounded-2xl p-3.5 border flex items-center justify-between"
          style={{ backgroundColor: theme.softBg, borderColor: theme.cardBorder }}
        >
          <div>
            <p className="text-xs font-bold text-[#1F201D]">
              Mostrar botón «Semana de regla 🌸»
            </p>
            <p className="text-[11px] text-[#8C877E]">
              Permite marcarla en Hoy y verla en el mapa mensual
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPeriodTracker(!showPeriodTracker)}
            className="w-12 h-7 rounded-full transition-colors p-1 shrink-0"
            style={{
              backgroundColor: showPeriodTracker ? theme.accentBg : '#DDD6C9',
            }}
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
            <Calendar className="w-3.5 h-3.5" style={{ color: theme.accentBg }} />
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
                  className="flex items-center justify-between px-3 py-2 rounded-2xl border"
                  style={{
                    backgroundColor: theme.softBg,
                    borderColor: theme.cardBorder,
                  }}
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
                            ? ''
                            : 'bg-white text-[#7B756C] border border-[#E6DFD3]'
                        }`}
                        style={
                          val === n
                            ? {
                                backgroundColor: theme.accentBg,
                                color: theme.accentText,
                              }
                            : undefined
                        }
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
          className="w-full py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          style={{
            backgroundColor: theme.accentBg,
            color: theme.accentText,
          }}
        >
          <Save className="w-4 h-4" />
          {savedToast ? '¡Objetivos guardados! ✓' : 'Guardar mis objetivos'}
        </button>
      </form>

      {/* 4. Token personal para Atajo automático de Apple Salud (23:55) */}
      <div
        className="bg-white/90 rounded-[28px] p-5 border space-y-2.5"
        style={{ borderColor: theme.cardBorder }}
      >
        <div className="flex items-center gap-2">
          <Footprints className="w-4 h-4" style={{ color: theme.accentBg }} />
          <h3 className="text-sm font-extrabold text-[#1F201D]">
            Automatización pasos Apple Salud (23:55)
          </h3>
        </div>
        <p className="text-[11px] text-[#6F6A61] leading-relaxed">
          Copia esta URL con tu token personal y úsala en Atajos con la acción <strong>Obtener contenido de URL</strong> para mandar tus pasos en segundo plano sin abrir la app:
        </p>
        <div
          className="flex items-center gap-2 p-2.5 rounded-2xl border"
          style={{ backgroundColor: theme.softBg, borderColor: theme.cardBorder }}
        >
          <code className="text-[10px] flex-1 truncate font-mono text-[#1F201D]">
            {shortcutApiUrl}
          </code>
          <button
            type="button"
            onClick={handleCopyShortcut}
            className="px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0"
            style={{
              backgroundColor: theme.accentBg,
              color: theme.accentText,
            }}
          >
            <Copy className="w-3 h-3" />
            {copiedShortcut ? 'Copiada' : 'Copiar URL'}
          </button>
        </div>
      </div>

      {/* 5. Notificaciones Push (al final y plegable una vez configuradas) */}
      <div
        className="rounded-[28px] border overflow-hidden transition-colors"
        style={{
          backgroundColor: theme.id === 'classic' ? '#DCE4EC8C' : theme.cardBg,
          borderColor: theme.id === 'classic' ? '#CBD8E4' : theme.cardBorder,
        }}
      >
        <button
          type="button"
          onClick={() => setShowPushSettings((prev) => !prev)}
          className="w-full px-5 py-4 flex items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {hasPush ? (
              <BellRing className="w-4 h-4 shrink-0" style={{ color: theme.accentBg }} />
            ) : (
              <Bell className="w-4 h-4 shrink-0" style={{ color: theme.accentBg }} />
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
              <ChevronUp className="w-4 h-4" style={{ color: theme.accentBg }} />
            ) : (
              <ChevronDown className="w-4 h-4" style={{ color: theme.accentBg }} />
            )}
          </div>
        </button>

        {showPushSettings && (
          <div className="px-5 pb-5 space-y-3 border-t border-black/5 pt-3">
            <p className="text-xs text-[#4C5C6E] leading-relaxed">
              Recibe un aviso en la pantalla bloqueada cada vez que tu pareja complete un hábito, confiese un capricho, ponga una multa o te envíe ánimos.
            </p>

            {partnerProfile && (
              <p className="text-[11px] font-semibold" style={{ color: theme.softText }}>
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
                className="flex-1 py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                style={{
                  backgroundColor: theme.accentBg,
                  color: theme.accentText,
                }}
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
                  className="py-3 px-4 rounded-2xl bg-white text-[#1F201D] border text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
                  style={{ borderColor: theme.cardBorder }}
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
