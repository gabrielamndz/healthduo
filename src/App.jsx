import React, { useEffect, useState, useMemo, useRef } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  deleteDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import {
  Home,
  BarChart3,
  Bell,
  User,
  Plus,
  Sparkles,
  Check,
  ArrowUpRight,
  Utensils,
  Dumbbell,
  Footprints,
  Smartphone,
  Moon,
  Trash2,
  Heart,
} from 'lucide-react';
import { auth, db } from './firebase';
import {
  getTodayKey,
  getLast7Days,
  formatNiceToday,
} from './utils/dates';
import {
  CORE_HABITS,
  DEFAULT_GOALS,
  isHabitDone,
  calculateDayScore,
} from './utils/habits';
import { sendPushNotification } from './utils/push';
import AuthScreen from './components/AuthScreen';
import WellnessRing from './components/WellnessRing';
import WeeklyView from './components/WeeklyView';
import FeedView from './components/FeedView';
import ProfileView from './components/ProfileView';
import {
  EatModal,
  SportModal,
  StepsModal,
  ScreenModal,
  SleepModal,
  AddHabitModal,
} from './components/HabitModals';

const HABIT_ICONS = {
  eat: Utensils,
  sport: Dumbbell,
  steps: Footprints,
  screen: Smartphone,
  sleep: Moon,
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [myProfile, setMyProfile] = useState(null);

  const [couple, setCouple] = useState(null);
  const [partnerProfile, setPartnerProfile] = useState(null);

  const [myWeekLogs, setMyWeekLogs] = useState({});
  const [partnerWeekLogs, setPartnerWeekLogs] = useState({});

  const [myPersonalHabits, setMyPersonalHabits] = useState([]);
  const [sharedHabits, setSharedHabits] = useState([]);
  const [partnerPersonalHabits, setPartnerPersonalHabits] = useState([]);

  const [notifications, setNotifications] = useState([]);
  const [tab, setTab] = useState('today');
  const [activeModal, setActiveModal] = useState(null);
  const [toast, setToast] = useState('');
  const [lastSeenFeedAt, setLastSeenFeedAt] = useState(() => {
    return Number(localStorage.getItem('hd_last_seen_feed') || 0);
  });

  const shortcutHandledRef = useRef(false);
  const todayKey = getTodayKey();
  const sevenDaysAgoKey = useMemo(() => getLast7Days()[0].key, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // 1. Verificar sesión guardada con Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // 2. Escuchar mi perfil en tiempo real
  useEffect(() => {
    if (!user) {
      setMyProfile(null);
      setCouple(null);
      setPartnerProfile(null);
      return;
    }
    const unsub = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) {
        setMyProfile(snap.data());
      }
    });
    return () => unsub();
  }, [user]);

  // 3. Detectar mi pareja en tiempo real
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'couples'),
      where('members', 'array-contains', user.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        const d = snap.docs[0];
        setCouple({ id: d.id, ...d.data() });
      } else {
        setCouple(null);
        setPartnerProfile(null);
      }
    });
    return () => unsub();
  }, [user]);

  const partnerUid = useMemo(() => {
    if (!couple || !user) return null;
    return (couple.members || []).find((m) => m !== user.uid) || null;
  }, [couple, user]);

  // 4. Escuchar perfil de mi pareja
  useEffect(() => {
    if (!partnerUid) {
      setPartnerProfile(null);
      return;
    }
    const unsub = onSnapshot(doc(db, 'users', partnerUid), (snap) => {
      if (snap.exists()) setPartnerProfile(snap.data());
    });
    return () => unsub();
  }, [partnerUid]);

  // 5. Escuchar mis registros de los últimos 7 días
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'users', user.uid, 'dailyLogs'),
      where('date', '>=', sevenDaysAgoKey)
    );
    const unsub = onSnapshot(q, (snap) => {
      const map = {};
      snap.forEach((d) => {
        map[d.id] = d.data();
      });
      setMyWeekLogs(map);
    });
    return () => unsub();
  }, [user, sevenDaysAgoKey]);

  // 6. Escuchar registros de mi pareja de los últimos 7 días
  useEffect(() => {
    if (!partnerUid) {
      setPartnerWeekLogs({});
      return;
    }
    const q = query(
      collection(db, 'users', partnerUid, 'dailyLogs'),
      where('date', '>=', sevenDaysAgoKey)
    );
    const unsub = onSnapshot(q, (snap) => {
      const map = {};
      snap.forEach((d) => {
        map[d.id] = d.data();
      });
      setPartnerWeekLogs(map);
    });
    return () => unsub();
  }, [partnerUid, sevenDaysAgoKey]);

  // 7. Escuchar hábitos personalizados
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(
      collection(db, 'users', user.uid, 'customHabits'),
      (snap) => {
        setMyPersonalHabits(
          snap.docs.map((d) => ({ id: d.id, ...d.data(), shared: false }))
        );
      }
    );
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!partnerUid) {
      setPartnerPersonalHabits([]);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'users', partnerUid, 'customHabits'),
      (snap) => {
        setPartnerPersonalHabits(
          snap.docs.map((d) => ({ id: d.id, ...d.data(), shared: false }))
        );
      }
    );
    return () => unsub();
  }, [partnerUid]);

  useEffect(() => {
    if (!couple?.id) {
      setSharedHabits([]);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'couples', couple.id, 'sharedHabits'),
      (snap) => {
        setSharedHabits(
          snap.docs.map((d) => ({ id: d.id, ...d.data(), shared: true }))
        );
      }
    );
    return () => unsub();
  }, [couple?.id]);

  // 8. Escuchar notificaciones en tiempo real
  useEffect(() => {
    if (!couple?.id) {
      setNotifications([]);
      return;
    }
    const q = query(
      collection(db, 'couples', couple.id, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const unsub = onSnapshot(q, (snap) => {
      setNotifications(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [couple?.id]);

  // Enviar notificación en la app + Push real al iPhone de la pareja
  const pushNotification = async (message, type = 'habit') => {
    if (!couple?.id || !user || !message) return;
    const senderName = myProfile?.firstName || 'Tu pareja';
    try {
      await addDoc(collection(db, 'couples', couple.id, 'notifications'), {
        senderUid: user.uid,
        senderName,
        message,
        type,
        createdAt: serverTimestamp(),
      });

      if (partnerProfile?.pushSubscription?.endpoint) {
        sendPushNotification({
          subscription: partnerProfile.pushSubscription,
          title: type === 'cheer' ? 'HealthDuo 💌' : 'HealthDuo 💚',
          body: `${senderName} ${message}`,
          url: '/',
        });
      }
    } catch (e) {
      console.error('Error enviando aviso:', e);
    }
  };

  // Guardar campo de hábito de hoy
  const updateTodayField = async (field, value, notifyMessage) => {
    if (!user) return;
    const logRef = doc(db, 'users', user.uid, 'dailyLogs', todayKey);
    await setDoc(
      logRef,
      {
        date: todayKey,
        [field]: value,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    if (notifyMessage) {
      await pushNotification(notifyMessage, 'habit');
      showToast('¡Guardado y avisado a tu pareja!');
    }
  };

  // 9. Soporte automático para Atajo de Apple Salud (?pasos=10420)
  useEffect(() => {
    if (!user || !myProfile || shortcutHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const rawSteps = params.get('pasos');
    if (rawSteps !== null) {
      shortcutHandledRef.current = true;
      const num = Math.max(0, Math.round(Number(rawSteps) || 0));
      const goal = myProfile.goals?.stepsGoal || 10000;
      updateTodayField(
        'steps',
        { count: num, done: num >= goal },
        num >= goal
          ? `¡ha llegado a ${num.toLocaleString('es-ES')} pasos desde Apple Salud! 👟🔥`
          : `ha sincronizado ${num.toLocaleString('es-ES')} pasos desde Apple Salud 👟`
      ).then(() => {
        showToast(`Pasos de Apple Salud guardados: ${num.toLocaleString('es-ES')}`);
        window.history.replaceState({}, document.title, window.location.pathname);
      });
    }
  }, [user, myProfile]);

  const myCustomHabits = useMemo(
    () => [...sharedHabits, ...myPersonalHabits],
    [sharedHabits, myPersonalHabits]
  );

  const partnerCustomHabits = useMemo(
    () => [...sharedHabits, ...partnerPersonalHabits],
    [sharedHabits, partnerPersonalHabits]
  );

  const todayLog = myWeekLogs[todayKey] || {};
  const partnerTodayLog = partnerWeekLogs[todayKey] || {};
  const myGoals = myProfile?.goals || DEFAULT_GOALS;
  const partnerGoals = partnerProfile?.goals || DEFAULT_GOALS;

  const myScoreObj = calculateDayScore(todayLog, myCustomHabits, myGoals);
  const partnerScoreObj = calculateDayScore(
    partnerTodayLog,
    partnerCustomHabits,
    partnerGoals
  );

  const unreadCount = useMemo(() => {
    if (!user) return 0;
    return notifications.filter((n) => {
      if (n.senderUid === user.uid) return false;
      const ts = n.createdAt?.toMillis ? n.createdAt.toMillis() : 0;
      return ts > lastSeenFeedAt;
    }).length;
  }, [notifications, user, lastSeenFeedAt]);

  const openFeedTab = () => {
    setTab('feed');
    const now = Date.now();
    setLastSeenFeedAt(now);
    localStorage.setItem('hd_last_seen_feed', String(now));
  };

  // Enlazar pareja mediante código
  const handleLinkPartner = async (code) => {
    if (!user || !myProfile) {
      return { ok: false, message: 'Espera un momento a que cargue tu perfil.' };
    }
    if (code === myProfile.inviteCode) {
      return { ok: false, message: 'Ese es tu propio código. Introduce el de tu pareja.' };
    }
    try {
      const codeRef = doc(db, 'inviteCodes', code);
      const snap = await getDoc(codeRef);
      if (!snap.exists()) {
        return { ok: false, message: 'Código no encontrado. Revísalo bien.' };
      }
      const data = snap.data();
      if (data.used) {
        return { ok: false, message: 'Ese código ya está enlazado a otra pareja.' };
      }

      const coupleDoc = await addDoc(collection(db, 'couples'), {
        members: [data.uid, user.uid],
        createdAt: serverTimestamp(),
      });

      await updateDoc(codeRef, { used: true });
      if (myProfile.inviteCode) {
        await updateDoc(doc(db, 'inviteCodes', myProfile.inviteCode), {
          used: true,
        }).catch(() => {});
      }

      await addDoc(collection(db, 'couples', coupleDoc.id, 'notifications'), {
        senderUid: user.uid,
        senderName: myProfile.firstName,
        message: 'se ha unido a la pareja. ¡Empieza el pique sano! 💚',
        type: 'cheer',
        createdAt: serverTimestamp(),
      });

      return { ok: true, message: `¡Enlazados con ${data.firstName}! 💚` };
    } catch (err) {
      console.error(err);
      return {
        ok: false,
        message: 'Error al enlazar. Revisa las reglas de Firestore.',
      };
    }
  };

  const handleSaveGoals = async (newGoals) => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), { goals: newGoals });
    showToast('Objetivos actualizados ✓');
  };

  const handleSavePushSubscription = async (subscription) => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), {
      pushSubscription: subscription,
      pushUpdatedAt: serverTimestamp(),
    });
    showToast('Notificaciones guardadas ✓');
  };

  const handleTestPush = async () => {
    if (!myProfile?.pushSubscription?.endpoint) {
      return { ok: false, error: 'Primero activa las notificaciones.' };
    }
    return await sendPushNotification({
      subscription: myProfile.pushSubscription,
      title: 'HealthDuo 💚',
      body: '¡Funcionan! Así te llegarán los avisos de tu pareja.',
      url: '/',
    });
  };

  const handleCreateCustomHabit = async (habit) => {
    if (!user) return;
    if (habit.shared && couple?.id) {
      await addDoc(collection(db, 'couples', couple.id, 'sharedHabits'), {
        ...habit,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      });
      await pushNotification(`añadió un hábito en pareja: "${habit.title}" ✨`);
    } else {
      await addDoc(collection(db, 'users', user.uid, 'customHabits'), {
        ...habit,
        createdAt: serverTimestamp(),
      });
    }
    showToast(`Hábito "${habit.title}" añadido`);
  };

  const handleToggleCustomHabit = async (habit) => {
    const current = Boolean(todayLog.custom?.[habit.id]);
    const nextCustom = { ...(todayLog.custom || {}), [habit.id]: !current };
    await updateTodayField(
      'custom',
      nextCustom,
      !current ? `ha completado "${habit.title}" ✨` : null
    );
  };

  const handleDeleteCustomHabit = async (habit, e) => {
    e.stopPropagation();
    if (!user) return;
    if (habit.shared && couple?.id) {
      await deleteDoc(doc(db, 'couples', couple.id, 'sharedHabits', habit.id));
    } else {
      await deleteDoc(doc(db, 'users', user.uid, 'customHabits', habit.id));
    }
    showToast('Hábito eliminado');
  };

  const handleQuickCheer = async (msg) => {
    if (!partnerProfile) {
      setTab('profile');
      showToast('Enlaza tu cuenta con tu pareja primero');
      return;
    }
    const text = msg || '¡Vamos, a tope hoy! 🔥';
    await pushNotification(`te envió ánimo: "${text}"`, 'cheer');
    showToast(`Ánimo enviado a ${partnerProfile.firstName} 💌`);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-2xl bg-[#1F201D] flex items-center justify-center animate-pulse">
          <div className="flex -space-x-1">
            <span className="w-3.5 h-3.5 rounded-full bg-[#DCE5D8]" />
            <span className="w-3.5 h-3.5 rounded-full bg-[#EDD5E2]" />
          </div>
        </div>
        <p className="text-xs font-semibold text-[#8C877E] mt-3">
          Verificando sesión...
        </p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const getCoreStatusText = (id) => {
    if (id === 'eat') {
      const slips = todayLog.eat?.slips?.length || 0;
      if (todayLog.eat?.done) return slips ? `Cumplido (${slips} capricho)` : 'Día limpio ✓';
      return slips ? `${slips} capricho hoy` : 'Pendiente hoy';
    }
    if (id === 'sport') {
      if (todayLog.sport?.done)
        return `${todayLog.sport.type} · ${todayLog.sport.minutes}m ✓`;
      return 'Sin registrar';
    }
    if (id === 'steps') {
      const count = todayLog.steps?.count || 0;
      return `${count.toLocaleString('es-ES')} / ${(myGoals.stepsGoal || 10000).toLocaleString('es-ES')}`;
    }
    if (id === 'screen') {
      if (todayLog.screen?.done) return `≤ ${myGoals.screenLimitHours}h cumplido ✓`;
      if (todayLog.screen?.hours) return `${todayLog.screen.hours}h hoy`;
      return `Máx. ${myGoals.screenLimitHours}h/día`;
    }
    if (id === 'sleep') {
      if (todayLog.sleep?.done)
        return todayLog.sleep.hours ? `${todayLog.sleep.hours}h dormidas ✓` : 'Cumplido ✓';
      return `Meta ${myGoals.sleepBedtime}`;
    }
    return '';
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F201D]">
      <div className="max-w-md mx-auto px-4 safe-top">
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#1F201D] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg whitespace-nowrap">
            {toast}
          </div>
        )}

        <header className="flex items-center justify-between pt-2 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C877E] capitalize">
              {formatNiceToday()}
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-[#1F201D]">
              Hola, {myProfile?.firstName || 'HealthDuo'}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleQuickCheer()}
              className="px-3.5 py-2 rounded-full bg-[#EDD5E2] text-[#1F201D] text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#8C5374]" />
              Animar
            </button>
            <button
              onClick={openFeedTab}
              className="relative w-9 h-9 rounded-full bg-white border border-[#E6DFD3] flex items-center justify-center"
              aria-label="Notificaciones"
            >
              <Bell className="w-4 h-4 text-[#1F201D]" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#D95D5D] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {!partnerProfile && tab === 'today' && (
          <button
            onClick={() => setTab('profile')}
            className="w-full mb-4 bg-[#EDD5E2]/60 border border-[#E5C5D6] rounded-3xl p-3.5 flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-white/80 flex items-center justify-center text-[#8C5374]">
                <Heart className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#1F201D]">
                  Enlaza tu cuenta con tu pareja
                </p>
                <p className="text-[11px] text-[#6B5461]">
                  Tu código es <strong>{myProfile?.inviteCode}</strong> · Pulsa aquí
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#8C5374] shrink-0" />
          </button>
        )}

        {tab === 'today' && (
          <main className="space-y-4 pb-28">
            <WellnessRing
              score={myScoreObj.score}
              completed={myScoreObj.completed}
              total={myScoreObj.total}
              todayLog={todayLog}
              goals={myGoals}
              partnerName={partnerProfile?.firstName}
              partnerScore={partnerScoreObj.score}
            />

            <div>
              <div className="flex items-center justify-between px-1 mb-2.5">
                <h2 className="text-sm font-extrabold text-[#1F201D]">
                  Hábitos de hoy
                </h2>
                <span className="text-[11px] font-semibold text-[#8C877E]">
                  Pulsa para registrar
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {CORE_HABITS.map((habit) => {
                  const Icon = HABIT_ICONS[habit.id];
                  const done = isHabitDone(habit.id, todayLog, myGoals);
                  const partnerDone = partnerProfile
                    ? isHabitDone(habit.id, partnerTodayLog, partnerGoals)
                    : false;

                  return (
                    <button
                      key={habit.id}
                      onClick={() => setActiveModal(habit.id)}
                      className="text-left rounded-[26px] p-4 flex flex-col justify-between min-h-[148px] active:scale-[0.98] transition-transform relative overflow-hidden"
                      style={{ backgroundColor: habit.bg }}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="w-9 h-9 rounded-2xl bg-white/65 flex items-center justify-center">
                          <Icon
                            className="w-4 h-4"
                            style={{ color: habit.accent }}
                          />
                        </div>
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                            done
                              ? 'bg-[#1F201D] text-white'
                              : 'bg-white/65 text-[#1F201D]'
                          }`}
                        >
                          {done ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          )}
                        </div>
                      </div>

                      <div className="mt-4">
                        <h3 className="text-sm font-extrabold text-[#1F201D] leading-tight">
                          {habit.title}
                        </h3>
                        <p className="text-[11px] font-medium text-[#524E47] mt-0.5">
                          {getCoreStatusText(habit.id)}
                        </p>

                        {partnerProfile && (
                          <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/65 text-[#1F201D]">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                partnerDone ? 'bg-[#4E8048]' : 'bg-[#B9B2A6]'
                              }`}
                            />
                            {partnerProfile.firstName}:{' '}
                            {partnerDone ? 'hecho' : 'pendiente'}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}

                {myCustomHabits.map((habit) => {
                  const done = isHabitDone(habit.id, todayLog, myGoals);
                  const partnerDone =
                    habit.shared && partnerProfile
                      ? isHabitDone(habit.id, partnerTodayLog, partnerGoals)
                      : false;

                  return (
                    <div
                      key={habit.id}
                      onClick={() => handleToggleCustomHabit(habit)}
                      role="button"
                      tabIndex={0}
                      className="text-left rounded-[26px] p-4 flex flex-col justify-between min-h-[148px] active:scale-[0.98] transition-transform cursor-pointer"
                      style={{ backgroundColor: habit.bg || '#F6E6A8' }}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-white/65 text-[#1F201D]">
                          {habit.shared ? 'Pareja' : 'Mío'}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => handleDeleteCustomHabit(habit, e)}
                            className="w-7 h-7 rounded-full bg-white/50 flex items-center justify-center text-[#6F6A61]"
                            aria-label="Eliminar hábito"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center ${
                              done
                                ? 'bg-[#1F201D] text-white'
                                : 'bg-white/65 text-[#1F201D]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      </div>

                      <div className="mt-4">
                        <h3 className="text-sm font-extrabold text-[#1F201D] leading-tight">
                          {habit.title}
                        </h3>
                        <p className="text-[11px] font-medium text-[#524E47] mt-0.5 line-clamp-1">
                          {habit.subtitle}
                        </p>
                        {habit.shared && partnerProfile && (
                          <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/65 text-[#1F201D]">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                partnerDone ? 'bg-[#4E8048]' : 'bg-[#B9B2A6]'
                              }`}
                            />
                            {partnerProfile.firstName}:{' '}
                            {partnerDone ? 'hecho' : 'pendiente'}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </main>
        )}

        {tab === 'week' && (
          <WeeklyView
            myProfile={myProfile}
            partnerProfile={partnerProfile}
            myWeekLogs={myWeekLogs}
            partnerWeekLogs={partnerWeekLogs}
            myCustomHabits={myCustomHabits}
            partnerCustomHabits={partnerCustomHabits}
          />
        )}

        {tab === 'feed' && (
          <FeedView
            notifications={notifications}
            myUid={user.uid}
            partnerProfile={partnerProfile}
            onSendCheer={handleQuickCheer}
          />
        )}

        {tab === 'profile' && (
          <ProfileView
            myProfile={myProfile}
            partnerProfile={partnerProfile}
            onLinkPartner={handleLinkPartner}
            onSaveGoals={handleSaveGoals}
            onSavePushSubscription={handleSavePushSubscription}
            onTestPush={handleTestPush}
            onLogout={() => signOut(auth)}
          />
        )}
      </div>

      <div className="fixed bottom-0 inset-x-0 z-40 px-4 pb-4 safe-bottom pointer-events-none">
        <nav className="max-w-md mx-auto bg-[#1F201D] text-white rounded-[30px] px-4 py-2.5 flex items-center justify-between shadow-[0_12px_34px_rgba(31,32,29,0.28)] pointer-events-auto">
          <button
            onClick={() => setTab('today')}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition-colors ${
              tab === 'today' ? 'text-white' : 'text-[#8C877E]'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Hoy</span>
          </button>

          <button
            onClick={() => setTab('week')}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition-colors ${
              tab === 'week' ? 'text-white' : 'text-[#8C877E]'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Semana</span>
          </button>

          <button
            onClick={() => setActiveModal('add')}
            className="w-12 h-12 -mt-6 rounded-full bg-[#EDD5E2] text-[#1F201D] flex items-center justify-center shadow-lg border-4 border-[#FAF7F2] active:scale-95 transition-transform"
            aria-label="Añadir hábito"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>

          <button
            onClick={openFeedTab}
            className={`relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition-colors ${
              tab === 'feed' ? 'text-white' : 'text-[#8C877E]'
            }`}
          >
            <Bell className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Pique</span>
            {unreadCount > 0 && (
              <span className="absolute top-0.5 right-2 w-2 h-2 rounded-full bg-[#E57373]" />
            )}
          </button>

          <button
            onClick={() => setTab('profile')}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition-colors ${
              tab === 'profile' ? 'text-white' : 'text-[#8C877E]'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Perfil</span>
          </button>
        </nav>
      </div>

      {activeModal === 'eat' && (
        <EatModal
          log={todayLog}
          onSave={(val, msg) => updateTodayField('eat', val, msg)}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'sport' && (
        <SportModal
          log={todayLog}
          onSave={(val, msg) => updateTodayField('sport', val, msg)}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'steps' && (
        <StepsModal
          log={todayLog}
          goals={myGoals}
          onSave={(val, msg) => updateTodayField('steps', val, msg)}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'screen' && (
        <ScreenModal
          log={todayLog}
          goals={myGoals}
          onSave={(val, msg) => updateTodayField('screen', val, msg)}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'sleep' && (
        <SleepModal
          log={todayLog}
          goals={myGoals}
          onSave={(val, msg) => updateTodayField('sleep', val, msg)}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'add' && (
        <AddHabitModal
          hasPartner={Boolean(partnerProfile)}
          onCreate={handleCreateCustomHabit}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
