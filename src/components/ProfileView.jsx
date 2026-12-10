import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  Heart,
  LogOut,
  Save,
  Link2,
  Bell,
  BellRing,
  Send,
  Loader2,
  Calendar,
  ChevronDown,
  ChevronUp,
  Footprints,
  Lock,
  Camera,
  RotateCcw,
} from 'lucide-react';
import {
  CORE_HABITS,
  DEFAULT_GOALS,
  AVATAR_PRESETS,
  getHabitWeeklyTarget,
} from '../utils/habits';
import { subscribeDeviceToPush } from '../utils/push';
import { compressImageToDataUrl } from '../utils/images';
import UserAvatar from './UserAvatar';

export default function ProfileView({
  myProfile,
  partnerProfile,
  myCustomHabits = [],
  shortcutToken = '',
  currentWeekId = '',
  onLinkPartner,
  onSaveGoals,
  onLockGoalsForWeek,
  onTogglePeriodTracker,
  onSaveAvatar,
  onSavePushSubscription,
  onTestPush,
  onLogout,
}) {
  const [partnerCode, setPartnerCode] = useState('');
  const [linking, setLinking] = useState(false);
  const [linkMsg, setLinkMsg] = useState({ type: '', text: '' });
  const [copied, setCopied] = useState(false);
  const [copiedShortcut, setCopiedShortcut] = useState(false);

  // Selector de foto / avatar
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarErr, setAvatarErr] = useState('');

  // Confirmación de bloqueo semanal
  const [confirmLockOpen, setConfirmLockOpen] = useState(false);

  const isGoalsLocked = Boolean(
    currentWeekId && myProfile?.goalsLockedWeekId === currentWeekId
  );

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
  const showPeriodTracker = goals.showPeriodTracker !== false;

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
      const nextFreq = {};
      for (const h of [...CORE_HABITS, ...myCustomHabits]) {
        nextFreq[h.id] = getHabitWeeklyTarget(h, g);
      }
      setWeeklyFreq(nextFreq);
    }
  }, [myProfile, myCustomHabits]);

  const buildGoalsPayload = () => ({
    stepsGoal: Math.max(1000, Number(stepsGoal) || 10000),
    screenLimitHours: Math.max(0.5, Number(screenLimitHours) || 4),
    sleepBedtime: sleepBedtime || '23:30',
    sleepHoursGoal: Math.max(4, Number(sleepHoursGoal) || 8),
    showPeriodTracker,
    weeklyFreq,
  });

  const handleAvatarFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setAvatarErr('');
    try {
      const dataUrl = await compressImageToDataUrl(file, 240, 0.72);
      await onSaveAvatar({ type: 'photo', value: dataUrl });
      setAvatarPickerOpen(false);
    } catch (err) {
      console.error('Error comprimiendo avatar:', err);
      setAvatarErr('No se pudo procesar la foto. Prueba con otra imagen.');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSelectPresetAvatar = async (preset) => {
    await onSaveAvatar({
      type: 'preset',
      emoji: preset.emoji,
      bg: preset.bg,
    });
    setAvatarPickerOpen(false);
  };

  const handleResetAvatar = async () => {
    await onSaveAvatar(null);
    setAvatarPickerOpen(false);
  };

  const handleCopy = () => {
    if (!myProfile?.inviteCode) return;
    navigator.clipboard?.writeText(myProfile.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const appOrigin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://healthduo.vercel.app';
  const shortcutApiUrl = `${appOrigin}/api/steps?token=${
    shortcutToken || 'TU_TOKEN'
  }&pasos=`;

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
    if (isGoalsLocked) return;
    await onSaveGoals(buildGoalsPayload());
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  const handleConfirmLockGoals = async () => {
    if (isGoalsLocked) return;
    await onLockGoalsForWeek(buildGoalsPayload());
    setConfirmLockOpen(false);
  };

  const allHabitsForFreq = [...CORE_HABITS, ...myCustomHabits];

  return (
    <div className="space-y-4 pb-28">
      {/* 1. Datos de cuenta + Foto de perfil o Avatar */}
      <div className="bg-white/95 rounded-[28px] p-5 border border-[#EDE7DC] space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => setAvatarPickerOpen((v) => !v)}
              className="relative group shrink-0 active:scale-95 transition-transform"
              aria-label="Cambiar foto o avatar"
            >
              <UserAvatar profile={myProfile} size="lg" />
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#1F201D] text-white border-2 border-white flex items-center justify-center shadow-sm">
                <Camera className="w-3 h-3" />
              </span>
            </button>
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-[#1F201D] truncate">
                {myProfile?.firstName} {myProfile?.lastName}
              </h3>
              <p className="text-xs text-[#6F6A61] truncate">
                {myProfile?.email}
              </p>
              <button
                type="button"
                onClick={() => setAvatarPickerOpen((v) => !v)}
                className="text-[11px] font-bold text-[#8A6F4E] mt-1 inline-flex items-center gap-1"
              >
                {avatarPickerOpen ? 'Cerrar selector' : 'Cambiar foto / avatar'}
              </button>
            </div>
          </div>
        </div>

        {/* Drawer para subir foto o elegir avatar */}
        {avatarPickerOpen && (
          <div className="pt-3.5 border-t border-[#F0EAE0] space-y-3.5">
            <div className="flex items-center gap-2">
              <label className="flex-1 py-2.5 px-3.5 rounded-2xl bg-[#1F201D] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] transition-transform">
                {uploadingAvatar ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Comprimiendo...
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4" />
                    Subir foto de perfil
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileChange}
                  disabled={uploadingAvatar}
                  className="hidden"
                />
              </label>

              {myProfile?.avatar && (
                <button
                  type="button"
                  onClick={handleResetAvatar}
                  className="py-2.5 px-3 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-[11px] font-bold text-[#5E5951] flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Iniciales
                </button>
              )}
            </div>

            {avatarErr && (
              <p className="text-xs font-semibold text-[#9E2A2B]">{avatarErr}</p>
            )}

            <div>
              <p className="text-[11px] font-bold text-[#6F6A61] mb-2">
                O elige un avatar
              </p>
              <div className="grid grid-cols-5 gap-2">
                {AVATAR_PRESETS.map((preset) => {
                  const selected =
                    myProfile?.avatar?.type === 'preset' &&
                    myProfile?.avatar?.emoji === preset.emoji;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPresetAvatar(preset)}
                      className={`h-11 rounded-2xl flex items-center justify-center text-xl border-2 transition-transform active:scale-95 ${
                        selected
                          ? 'border-[#1F201D] scale-105 shadow-sm'
                          : 'border-black/5'
                      }`}
                      style={{ backgroundColor: preset.bg }}
                    >
                      {preset.emoji}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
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
          <div className="bg-white/90 rounded-2xl p-3.5 flex items-center gap-3">
            <UserAvatar profile={partnerProfile} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#1F201D] truncate">
                {partnerProfile.firstName} {partnerProfile.lastName}
              </p>
              <p className="text-xs text-[#6F6A61]">
                Enlazados en tiempo real 💚
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white/90 rounded-2xl p-3.5">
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

      {/* 3. Objetivos personales + Frecuencia semanal (bloqueables por semana) */}
      <form
        onSubmit={handleGoalsSubmit}
        className="bg-white/95 rounded-[28px] p-5 border border-[#EDE7DC] space-y-4"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-sm font-extrabold text-[#1F201D]">
            Mis objetivos personales
          </h3>
          {isGoalsLocked && (
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-[#E6EFE3] text-[#3D6A37]">
              <Lock className="w-3 h-3" />
              Bloqueados hasta el lunes
            </span>
          )}
        </div>

        {isGoalsLocked && (
          <div className="rounded-2xl p-3 bg-[#FAF7F2] border border-[#EDE7DC] text-[11px] text-[#5E5951] leading-relaxed">
            Tus objetivos están fijados para esta semana y se desbloquearán automáticamente el lunes. Durante la semana solo pueden variar por <strong>multas de pasos</strong> o <strong>retos 24h</strong>.
          </div>
        )}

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
              disabled={isGoalsLocked}
              value={screenLimitHours}
              onChange={(e) => setScreenLimitHours(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#EDE7DC] text-sm font-bold disabled:opacity-60 disabled:cursor-not-allowed"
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
              disabled={isGoalsLocked}
              value={stepsGoal}
              onChange={(e) => setStepsGoal(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#EDE7DC] text-sm font-bold disabled:opacity-60 disabled:cursor-not-allowed"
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
              disabled={isGoalsLocked}
              value={sleepBedtime}
              onChange={(e) => setSleepBedtime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#EDE7DC] text-sm font-bold disabled:opacity-60 disabled:cursor-not-allowed"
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
              disabled={isGoalsLocked}
              value={sleepHoursGoal}
              onChange={(e) => setSleepHoursGoal(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#EDE7DC] text-sm font-bold disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>
        </div>

        {/* Frecuencia semanal individual */}
        <div className="pt-3 border-t border-[#F0EAE0] space-y-2.5">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#1F201D]" />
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
                  className="flex items-center justify-between px-3 py-2 rounded-2xl bg-[#FAF7F2] border border-[#EDE7DC]"
                >
                  <span className="text-xs font-bold text-[#1F201D] truncate pr-2">
                    {h.title}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <button
                        key={n}
                        type="button"
                        disabled={isGoalsLocked}
                        onClick={() =>
                          setWeeklyFreq((prev) => ({ ...prev, [h.id]: n }))
                        }
                        className={`w-6 h-6 rounded-lg text-[10px] font-extrabold transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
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

        {/* Botones de guardar y fijar (solo visibles mientras no estén bloqueados) */}
        {!isGoalsLocked && (
          <div className="space-y-2 pt-1">
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-[#FAF7F2] border border-[#DDD6C9] text-[#1F201D] text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
            >
              <Save className="w-4 h-4" />
              {savedToast ? '¡Cambios guardados! ✓' : 'Guardar cambios'}
            </button>

            {!confirmLockOpen ? (
              <button
                type="button"
                onClick={() => setConfirmLockOpen(true)}
                className="w-full py-3 rounded-2xl bg-[#1F201D] text-white text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
              >
                <Lock className="w-3.5 h-3.5" />
                Fijar objetivos de la semana 🔒
              </button>
            ) : (
              <div className="rounded-2xl p-3.5 bg-[#FAF0C8]/75 border border-[#E9D793] space-y-2.5">
                <p className="text-xs font-bold text-[#6E5611] leading-snug">
                  Se guardarán estos valores y quedarán bloqueados hasta el próximo lunes sin opción de desbloqueo. ¿Confirmar?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmLockOpen(false)}
                    className="px-3.5 py-2 rounded-xl bg-white text-[#6F6A61] text-xs font-bold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmLockGoals}
                    className="flex-1 py-2 rounded-xl bg-[#1F201D] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Sí, fijar hasta el lunes
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </form>

      {/* 4. Preferencia de seguimiento menstrual (siempre editable aunque los objetivos estén bloqueados) */}
      <div className="bg-white/95 rounded-[28px] p-4 border border-[#EDE7DC] flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold text-[#1F201D]">
            Mostrar botón «Semana de regla 🌸»
          </p>
          <p className="text-[11px] text-[#8C877E]">
            Siempre editable · permite marcarla en Hoy y verla en el mapa mensual
          </p>
        </div>
        <button
          type="button"
          onClick={() => onTogglePeriodTracker(!showPeriodTracker)}
          className="w-12 h-7 rounded-full transition-colors p-1 shrink-0"
          style={{
            backgroundColor: showPeriodTracker ? '#1F201D' : '#DDD6C9',
          }}
          aria-label="Activar o desactivar seguimiento menstrual"
        >
          <span
            className={`block w-5 h-5 rounded-full bg-white transition-transform ${
              showPeriodTracker ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* 5. Token personal para Atajo automático de Apple Salud (23:55) */}
      <div className="bg-white/95 rounded-[28px] p-5 border border-[#EDE7DC] space-y-2.5">
        <div className="flex items-center gap-2">
          <Footprints className="w-4 h-4 text-[#1F201D]" />
          <h3 className="text-sm font-extrabold text-[#1F201D]">
            Automatización pasos Apple Salud (23:55)
          </h3>
        </div>
        <p className="text-[11px] text-[#6F6A61] leading-relaxed">
          Copia esta URL con tu token personal y úsala en Atajos con la acción{' '}
          <strong>Obtener contenido de URL</strong> para mandar tus pasos en segundo plano sin abrir la app:
        </p>
        <div className="flex items-center gap-2 p-2.5 rounded-2xl bg-[#FAF7F2] border border-[#EDE7DC]">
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

      {/* 6. Notificaciones Push (al final y plegable una vez configuradas) */}
      <div className="bg-[#DCE4EC]/55 rounded-[28px] border border-[#CBD8E4] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowPushSettings((prev) => !prev)}
          className="w-full px-5 py-4 flex items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {hasPush ? (
              <BellRing className="w-4 h-4 shrink-0 text-[#1F201D]" />
            ) : (
              <Bell className="w-4 h-4 shrink-0 text-[#1F201D]" />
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
              <ChevronUp className="w-4 h-4 text-[#1F201D]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#1F201D]" />
            )}
          </div>
        </button>

        {showPushSettings && (
          <div className="px-5 pb-5 space-y-3 border-t border-black/5 pt-3">
            <p className="text-xs text-[#4C5C6E] leading-relaxed">
              Recibe un aviso en la pantalla bloqueada cada vez que tu pareja complete un hábito, confiese un capricho, ponga una multa o te envíe ánimos.
            </p>

            {partnerProfile && (
              <p className="text-[11px] font-semibold text-[#4C5C6E]">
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

      {/* 7. Cerrar sesión */}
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
