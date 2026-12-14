import React, { useState, useEffect, useRef } from 'react';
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
  Unlock,
  Camera,
  Sparkles,
  PauseCircle,
  Ticket,
} from 'lucide-react';
import {
  CORE_HABITS,
  DEFAULT_GOALS,
  AVATAR_PRESETS,
  getHabitWeeklyTarget,
} from '../utils/habits';
import { formatShortDate } from '../utils/dates';
import { compressImageToDataUrl } from '../utils/images';
import { subscribeDeviceToPush } from '../utils/push';
import UserAvatar from './UserAvatar';
import { RewardVoucherCard } from './FeedView';

export default function ProfileView({
  myProfile,
  partnerProfile,
  myCustomHabits = [],
  rewardVouchers = [],
  shortcutToken = '',
  currentWeekId = '',
  todayKey = '',
  activePause = null,
  onOpenPauseModal,
  onLinkPartner,
  onSaveGoals,
  onLockWeeklyGoals,
  onToggleVoucherRedeemed,
  onUpdateVoucherTitle,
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

  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarErr, setAvatarErr] = useState('');

  const [lockVibrating, setLockVibrating] = useState(false);
  const vibrateTimerRef = useRef(null);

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

  useEffect(() => {
    return () => clearTimeout(vibrateTimerRef.current);
  }, []);

  const triggerLockVibration = () => {
    setLockVibrating(true);
    clearTimeout(vibrateTimerRef.current);
    vibrateTimerRef.current = setTimeout(() => {
      setLockVibrating(false);
    }, 650);
  };

  const isMondayToday = Boolean(currentWeekId && todayKey === currentWeekId);
  const isGoalsLocked = Boolean(
    currentWeekId &&
      (myProfile?.goalsLockedWeekId === currentWeekId ||
        (todayKey && todayKey > currentWeekId))
  );
  const isAutoLockedFromLastWeek = Boolean(
    isGoalsLocked && myProfile?.goalsAutoLockedWeekId === currentWeekId
  );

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
  const [softReminder2130, setSoftReminder2130] = useState(
    goals.softReminder2130 !== false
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
      setSoftReminder2130(g.softReminder2130 !== false);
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

  const handleAvatarFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarErr('');
    setAvatarBusy(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 240, 0.72);
      await onSaveAvatar({ type: 'photo', value: dataUrl });
      setShowAvatarPicker(false);
    } catch (err) {
      setAvatarErr(err.message || 'No se pudo procesar la foto.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handlePickPresetAvatar = async (preset) => {
    setAvatarErr('');
    await onSaveAvatar({
      type: 'preset',
      emoji: preset.emoji,
      bg: preset.bg,
    });
    setShowAvatarPicker(false);
  };

  const handleResetInitialsAvatar = async () => {
    setAvatarErr('');
    await onSaveAvatar({ type: 'initials' });
    setShowAvatarPicker(false);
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

  const buildGoalsPayload = () => ({
    stepsGoal: Math.max(1000, Number(stepsGoal) || 10000),
    screenLimitHours: Math.max(0.5, Number(screenLimitHours) || 4),
    sleepBedtime: sleepBedtime || '23:30',
    sleepHoursGoal: Math.max(4, Number(sleepHoursGoal) || 8),
    showPeriodTracker,
    softReminder2130,
    weeklyFreq,
  });

  const handleGoalsSubmit = async (e) => {
    e.preventDefault();
    if (isGoalsLocked) return;
    await onSaveGoals(buildGoalsPayload());
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  const handleLockGoalsClick = async () => {
    if (isGoalsLocked) return;
    await onLockWeeklyGoals(buildGoalsPayload());
  };

  const handleTogglePeriodSetting = async () => {
    const nextVal = !showPeriodTracker;
    setShowPeriodTracker(nextVal);
    if (isGoalsLocked) {
      await onSaveGoals({
        ...goals,
        showPeriodTracker: nextVal,
      });
    }
  };

  const handleToggleSoftReminder = async () => {
    const nextVal = !softReminder2130;
    setSoftReminder2130(nextVal);
    await onSaveGoals({
      ...goals,
      softReminder2130: nextVal,
    });
  };

  const allHabitsForFreq = [...CORE_HABITS, ...myCustomHabits];
  const currentAvatar = myProfile?.avatar;

  return (
    <div className="space-y-4 pb-28">
      <style>{`
        @keyframes hdLockWiggle {
          0%, 100% { transform: rotate(0deg) scale(1); }
          20% { transform: rotate(-14deg) scale(1.12); }
          40% { transform: rotate(12deg) scale(1.12); }
          60% { transform: rotate(-8deg) scale(1.06); }
          80% { transform: rotate(6deg) scale(1.04); }
        }
        .hd-lock-wiggle {
          animation: hdLockWiggle 520ms cubic-bezier(0.22, 1, 0.36, 1);
        }
      `}</style>

      {/* 1. Datos de cuenta + Foto de perfil / Avatar */}
      <div className="bg-white/90 rounded-[28px] p-5 border border-[#EDE7DC] space-y-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setShowAvatarPicker((prev) => !prev)}
            className="relative shrink-0 group active:scale-95 transition-transform"
            aria-label="Cambiar foto o avatar"
          >
            <UserAvatar profile={myProfile} size="lg" />
            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#1F201D] text-white border-2 border-white flex items-center justify-center shadow-sm">
              <Camera className="w-3 h-3" />
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <h3 className="text-base font-extrabold text-[#1F201D] truncate">
              {myProfile?.firstName} {myProfile?.lastName}
            </h3>
            <p className="text-xs text-[#6F6A61] truncate">{myProfile?.email}</p>
            <button
              type="button"
              onClick={() => setShowAvatarPicker((prev) => !prev)}
              className="mt-1.5 text-[11px] font-bold text-[#5B7A56] inline-flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              {showAvatarPicker ? 'Cerrar selector' : 'Cambiar foto o avatar'}
            </button>
          </div>
        </div>

        {showAvatarPicker && (
          <div className="pt-3 border-t border-[#F0EAE0] space-y-3">
            <label className="w-full py-2.5 px-3.5 rounded-2xl bg-[#FAF7F2] border border-dashed border-[#CFC7B9] text-xs font-bold text-[#1F201D] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] transition-transform">
              {avatarBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Subiendo foto...
                </>
              ) : (
                <>
                  <Camera className="w-4 h-4 text-[#5B7A56]" />
                  Subir foto de perfil
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarFile}
                className="hidden"
                disabled={avatarBusy}
              />
            </label>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#6F6A61]">
                  O elige un avatar pastel
                </span>
                <button
                  type="button"
                  onClick={handleResetInitialsAvatar}
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                    !currentAvatar || currentAvatar.type === 'initials'
                      ? 'bg-[#1F201D] text-white border-[#1F201D]'
                      : 'bg-[#FAF7F2] text-[#6F6A61] border-[#E6DFD3]'
                  }`}
                >
                  Iniciales
                </button>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {AVATAR_PRESETS.map((preset) => {
                  const selected =
                    currentAvatar?.type === 'preset' &&
                    currentAvatar?.emoji === preset.emoji;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePickPresetAvatar(preset)}
                      title={preset.label}
                      className={`h-11 rounded-2xl flex items-center justify-center text-xl border-2 transition-transform active:scale-95 ${
                        selected
                          ? 'border-[#1F201D] scale-105 shadow-sm'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: preset.bg }}
                    >
                      {preset.emoji}
                    </button>
                  );
                })}
              </div>
            </div>

            {avatarErr && (
              <p className="text-[11px] font-semibold text-[#9E2A2B]">
                {avatarErr}
              </p>
            )}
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
          <div className="bg-white/85 rounded-2xl p-4 flex items-center gap-3">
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

      {/* Vales de Recompensa Semanal (> 8,5 ambos) */}
      {rewardVouchers.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 px-1">
            <Ticket className="w-4 h-4 text-[#7A6017]" />
            <h3 className="text-sm font-extrabold text-[#1F201D]">
              Vales de Recompensa Semanal
            </h3>
          </div>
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

      {/* 2b. Refugio · Modo pausa (viajes, exámenes o enfermedad) */}
      <div className="bg-white/90 rounded-[28px] p-5 border border-[#EDE7DC] flex items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-[#DCE4EC] flex items-center justify-center text-[#4F6E8E] shrink-0">
            <PauseCircle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-[#1F201D]">
              Refugio · Modo pausa (viajes, exámenes, salud)
            </h3>
            <p className="text-[11px] text-[#6F6A61] mt-0.5 leading-snug">
              {activePause
                ? `${activePause.emoji} Activo (${activePause.reason}) hasta el ${formatShortDate(activePause.endDate)}`
                : 'Congela varios días seguidos sin arrastrar medias bajas'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenPauseModal}
          className={`px-3.5 py-2 rounded-2xl text-xs font-bold shrink-0 ${
            activePause
              ? 'bg-[#1F201D] text-white'
              : 'bg-[#FAF7F2] border border-[#E6DFD3] text-[#1F201D]'
          }`}
        >
          {activePause ? 'Gestionar' : 'Programar'}
        </button>
      </div>

      {/* 3. Objetivos personales + Candado de Objetivos de los Lunes */}
      <form
        onSubmit={handleGoalsSubmit}
        className="bg-white/90 rounded-[28px] p-5 border border-[#EDE7DC] space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#1F201D]">
            Mis objetivos personales
          </h3>
          <span
            className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full inline-flex items-center gap-1 shrink-0 transition-all duration-500 ${
              isGoalsLocked
                ? 'bg-[#1F201D] text-white'
                : 'bg-[#F6E6A8] border border-[#DFC76C] text-[#5B460B]'
            }`}
          >
            {isGoalsLocked ? (
              <>
                <Lock className="w-3 h-3 text-[#F6E6A8]" />
                Bloqueados hasta el lunes
              </>
            ) : (
              <>
                <Unlock
                  className={`w-3 h-3 text-[#7A6017] ${
                    lockVibrating ? 'hd-lock-wiggle' : ''
                  }`}
                />
                Lunes · Candado abierto
              </>
            )}
          </span>
        </div>

        {/* Banda de candado de los lunes en mantequilla (#F6E6A8) que vibra al editar */}
        {!isGoalsLocked && (
          <div className="bg-[#F6E6A8]/90 border border-[#DFC76C] rounded-2xl p-3 flex items-center gap-2.5 text-[11px] text-[#5B460B] leading-relaxed transition-all duration-500">
            <div
              className={`w-8 h-8 rounded-xl bg-white/85 flex items-center justify-center shrink-0 text-[#7A6017] ${
                lockVibrating ? 'hd-lock-wiggle' : ''
              }`}
            >
              <Unlock className="w-4 h-4" />
            </div>
            <p>
              <strong>{isMondayToday ? 'Hoy es lunes:' : 'Edición abierta:'}</strong>{' '}
              ajusta tus metas y pulsa <strong>Fijar objetivos</strong> para cerrar el candado. Si no los cambias hoy, mañana se cerrará automáticamente con los de la semana anterior.
            </p>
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
              onChange={(e) => {
                setScreenLimitHours(e.target.value);
                triggerLockVibration();
              }}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm font-bold disabled:opacity-60 disabled:cursor-not-allowed"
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
              onChange={(e) => {
                setStepsGoal(e.target.value);
                triggerLockVibration();
              }}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm font-bold disabled:opacity-60 disabled:cursor-not-allowed"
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
              onChange={(e) => {
                setSleepBedtime(e.target.value);
                triggerLockVibration();
              }}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm font-bold disabled:opacity-60 disabled:cursor-not-allowed"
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
              onChange={(e) => {
                setSleepHoursGoal(e.target.value);
                triggerLockVibration();
              }}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-sm font-bold disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>
        </div>

        {/* Opción seguimiento semana de menstruación (siempre editable) */}
        <div className="bg-[#FAF7F2] rounded-2xl p-3.5 border border-[#EDE7DC] flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-[#1F201D]">
              Mostrar botón «Semana de regla 🌸»
            </p>
            <p className="text-[11px] text-[#8C877E]">
              Permite marcarla en Hoy y activar el Refugio suave
            </p>
          </div>
          <button
            type="button"
            onClick={handleTogglePeriodSetting}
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
                        onClick={() => {
                          setWeeklyFreq((prev) => ({ ...prev, [h.id]: n }));
                          triggerLockVibration();
                        }}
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

        {isGoalsLocked ? (
          <div className="bg-[#FAF7F2] border border-[#E6DFD3] rounded-2xl p-3 text-xs font-semibold text-[#6F6A61] flex items-center gap-2 transition-all duration-500">
            <Lock className="w-4 h-4 shrink-0 text-[#8E7324]" />
            <span>
              {isAutoLockedFromLastWeek
                ? 'Candado cerrado automáticamente con los objetivos de la semana anterior. Se abrirá el próximo lunes.'
                : 'Candado cerrado esta semana. Se abrirá automáticamente el lunes.'}
            </span>
          </div>
        ) : (
          <div className="space-y-2 pt-1">
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-[#1F201D] text-white text-xs font-bold flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              {savedToast ? '¡Objetivos guardados! ✓' : 'Guardar mis objetivos'}
            </button>

            <button
              type="button"
              onClick={handleLockGoalsClick}
              className="w-full py-3 rounded-2xl bg-[#F6E6A8]/85 border border-[#DFC76C] text-[#5B460B] text-xs font-extrabold flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
            >
              <Lock className="w-3.5 h-3.5" />
              Cerrar candado y fijar semana 🔒
            </button>
          </div>
        )}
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

      {/* 5. Notificaciones Push + Recordatorio suave 21:30 */}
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
          <div className="px-5 pb-5 space-y-3 border-t border-[#CBD8E4]/70 pt-3">
            <p className="text-xs text-[#4C5C6E] leading-relaxed">
              Recibe un aviso en la pantalla bloqueada cada vez que tu pareja complete un hábito, confiese un capricho o proponga un juicio.
            </p>

            {/* Interruptor recordatorio suave 21:30 */}
            <div className="bg-white/80 rounded-2xl p-3 border border-[#CBD8E4] flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#1F201D]">
                  Recordatorio suave a las 21:30 🌙
                </p>
                <p className="text-[11px] text-[#5E6D7E]">
                  Solo avisa si te quedan hábitos sin registrar hoy
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleSoftReminder}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                  softReminder2130 ? 'bg-[#1F201D]' : 'bg-[#CBD5E0]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    softReminder2130 ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {partnerProfile && (
              <p className="text-[11px] font-semibold text-[#5E6D7E]">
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
