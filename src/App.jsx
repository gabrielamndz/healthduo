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
  Coffee,
  Camera,
  Clock,
} from 'lucide-react';
import { auth, db } from './firebase';
import {
  getTodayKey,
  getDaysAgoKey,
  formatNiceToday,
  formatHoursRemaining,
} from './utils/dates';
import {
  CORE_HABITS,
  DEFAULT_GOALS,
  ENERGY_LEVELS,
  getEnergyMeta,
  isHabitDone,
  calculateDayScore,
  calculateSharedStreak,
  getHabitWeeklyProgress,
  hasUsedRestDayThisWeek,
  getFineStepsForUserOnDate,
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
  CheerModal,
  PhotoViewerModal,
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

  const [myLogs, setMyLogs] = useState({});
  const [partnerLogs, setPartnerLogs] = useState({});

  const [myPersonalHabits, setMyPersonalHabits] = useState([]);
  const [sharedHabits, setSharedHabits] = useState([]);
  const [partnerPersonalHabits, setPartnerPersonalHabits] = useState([]);

  const [notifications, setNotifications] = useState([]);
  const [fines, setFines] = useState([]);
  const [proofs, setProofs] = useState([]);

  const [tab, setTab] = useState('today');
  const [activeModal, setActiveModal] = useState(null);
  const [viewerProof, setViewerProof] = useState(null);
  const [toast, setToast] = useState('');
  const [lastSeenFeedAt, setLastSeenFeedAt] = useState(() => {
    return Number(localStorage.getItem('hd_last_seen_feed') || 0);
  });

  // Auto-actualizar todayKey al cambiar de día (evita bug de fecha congelada en PWA de iPhone)
  const [todayKey, setTodayKey] = useState(() => getTodayKey());
  useEffect(() => {
    const refreshDate = () => {
      const latest = getTodayKey();
      setTodayKey((prev) => (prev !== latest ? latest : prev));
    };
    document.addEventListener('visibilitychange', refreshDate);
    const interval = setInterval(refreshDate, 60000);
    return () => {
      document.removeEventListener('visibilitychange', refreshDate);
      clearInterval(interval);
    };
  }, []);

  const shortcutHandledRef = useRef(false);
  const lookbackStartKey = useMemo(() => getDaysAgoKey(40), [todayKey]);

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

  // 5. Escuchar mis registros de los últimos 40 días (racha + heatmap mensual)
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'users', user.uid, 'dailyLogs'),
      where('date', '>=', lookbackStartKey)
    );
    const unsub = onSnapshot(q, (snap) => {
      const map = {};
      snap.forEach((d) => {
        map[d.id] = d.data();
      });
      setMyLogs(map);
    });
    return () => unsub();
  }, [user, lookbackStartKey]);

  // 6. Escuchar registros de mi pareja de los últimos 40 días
  useEffect(() => {
    if (!partnerUid) {
      setPartnerLogs({});
      return;
    }
    const q = query(
      collection(db, 'users', partnerUid, 'dailyLogs'),
      where('date', '>=', lookbackStartKey)
    );
    const unsub = onSnapshot(q, (snap) => {
      const map = {};
      snap.forEach((d) => {
        map[d.id] = d.data();
      });
      setPartnerLogs(map);
    });
    return () => unsub();
  }, [partnerUid, lookbackStartKey]);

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

  // 8. Escuchar notificaciones, multas y fotos-prueba (24h)
  useEffect(() => {
    if (!couple?.id) {
      setNotifications([]);
      return;
    }
    const q = query(
      collection(db, 'couples', couple.id, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(45)
    );
    const unsub = onSnapshot(q, (snap) => {
      setNotifications(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [couple?.id]);

  useEffect(() => {
    if (!couple?.id) {
      setFines([]);
      return;
    }
    const q = query(
      collection(db, 'couples', couple.id, 'fines'),
      where('date', '>=', lookbackStartKey)
    );
    const unsub = onSnapshot(q, (snap) => {
      setFines(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [couple?.id, lookbackStartKey]);

  useEffect(() => {
    if (!couple?.id) {
      setProofs([]);
      return;
    }
    const q = query(
      collection(db, 'couples', couple.id, 'proofs'),
      orderBy('createdAt', 'desc'),
      limit(15)
    );
    const unsub = onSnapshot(q, (snap) => {
      const now = Date.now();
      const active = [];
      snap.docs.forEach((d) => {
        const data = d.data();
        if (data.expiresAt && data.expiresAt > now) {
          active.push({ id: d.id, ...data });
        } else if (data.expiresAt && data.expiresAt <= now) {
          // Limpieza automática de fotos caducadas > 24h
          deleteDoc(doc(db, 'couples', couple.id, 'proofs', d.id)).catch(() => {});
        }
      });
      setProofs(active);
    });
    return () => unsub();
  }, [couple?.id]);

  // Enviar notificación en app + Push real al iPhone de la pareja
  const pushNotification = async (message, type = 'habit', extra = {}) => {
    if (!couple?.id || !user || !message) return;
    const senderName = myProfile?.firstName || 'Tu pareja';
    try {
      await addDoc(collection(db, 'couples', couple.id, 'notifications'), {
        senderUid: user.uid,
        senderName,
        message,
        type,
        dateKey: todayKey,
        reactions: {},
        ...extra,
        createdAt: serverTimestamp(),
      });

      if (partnerProfile?.pushSubscription?.endpoint) {
        const title =
          type === 'cheer'
            ? 'HealthDuo 💌'
            : type === 'fine'
            ? 'HealthDuo 🚩'
            : type === 'slip'
            ? 'HealthDuo 🍪'
            : 'HealthDuo 💚';
        sendPushNotification({
          subscription: partnerProfile.pushSubscription,
          title,
          body: `${senderName} ${message}`,
          url: '/',
        });
      }
    } catch (e) {
      console.error('Error enviando aviso:', e);
    }
  };

  // Subir foto-prueba efímera (24 horas)
  const savePhotoProof = async (habitId, imageData, caption) => {
    if (!imageData || !couple?.id || !user) return null;
    try {
      const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
      const ref = await addDoc(collection(db, 'couples', couple.id, 'proofs'), {
        senderUid: user.uid,
        senderName: myProfile?.firstName || 'Tú',
        habitId,
        caption,
        imageData,
        dateKey: todayKey,
        expiresAt,
        createdAt: serverTimestamp(),
      });
      return ref.id;
    } catch (e) {
      console.error('Error guardando foto-prueba:', e);
      return null;
    }
  };

  // Guardar campo de hábito de hoy (con soporte opcional de foto-prueba 24h)
  const updateTodayField = async (
    field,
    value,
    notifyMessage,
    photoData = null,
    notifType = 'habit'
  ) => {
    if (!user) return;
    let proofId = null;
    if (photoData) {
      const caption =
        field === 'sport'
          ? `${value.type || 'Deporte'} (${value.minutes || 30} min)`
          : 'Comida saludable';
      proofId = await savePhotoProof(field, photoData, caption);
    }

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
      await pushNotification(
        notifyMessage,
        notifType,
        proofId ? { proofId } : {}
      );
      showToast('¡Guardado y avisado a tu pareja!');
    }
  };

  // Confesar capricho (type = 'slip' para activar botones Perdonar / Multa)
  const handleSaveSlip = async (nextEatValue, slipText) => {
    await updateTodayField(
      'eat',
      nextEatValue,
      `confesó un capricho: "${slipText}" 🍪`,
      null,
      'slip'
    );
  };

  // 9. Soporte automático para Atajo de Apple Salud (?pasos=10420)
  useEffect(() => {
    if (!user || !myProfile || shortcutHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const rawSteps = params.get('pasos');
    if (rawSteps !== null) {
      shortcutHandledRef.current = true;
      const num = Math.max(0, Math.round(Number(rawSteps) || 0));
      const baseGoal = myProfile.goals?.stepsGoal || 10000;
      const extraFine = getFineStepsForUserOnDate(fines, user.uid, todayKey);
      const goal = baseGoal + extraFine;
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
  }, [user, myProfile, fines, todayKey]);

  const myCustomHabits = useMemo(
    () => [...sharedHabits, ...myPersonalHabits],
    [sharedHabits, myPersonalHabits]
  );

  const partnerCustomHabits = useMemo(
    () => [...sharedHabits, ...partnerPersonalHabits],
    [sharedHabits, partnerPersonalHabits]
  );

  const todayLog = myLogs[todayKey] || {};
  const partnerTodayLog = partnerLogs[todayKey] || {};
  const myGoals = myProfile?.goals || DEFAULT_GOALS;
  const partnerGoals = partnerProfile?.goals || DEFAULT_GOALS;

  const myTodayFineSteps = useMemo(
    () => getFineStepsForUserOnDate(fines, user?.uid, todayKey),
    [fines, user?.uid, todayKey]
  );
  const partnerTodayFineSteps = useMemo(
    () => getFineStepsForUserOnDate(fines, partnerUid, todayKey),
    [fines, partnerUid, todayKey]
  );

  const myScoreObj = calculateDayScore(todayLog, myCustomHabits, myGoals, {
    allLogs: myLogs,
    dateKey: todayKey,
    fines,
    uid: user?.uid,
  });
  const partnerScoreObj = calculateDayScore(
    partnerTodayLog,
    partnerCustomHabits,
    partnerGoals,
    {
      allLogs: partnerLogs,
      dateKey: todayKey,
      fines,
      uid: partnerUid,
    }
  );

  const streakMinScore = couple?.streakMinScore || 6;
  const sharedStreakInfo = useMemo(
    () =>
      calculateSharedStreak({
        myLogs,
        partnerLogs,
        myCustomHabits,
        partnerCustomHabits,
        myGoals,
        partnerGoals,
        fines,
        myUid: user?.uid,
        partnerUid,
        todayKey,
        minScore: streakMinScore,
      }),
    [
      myLogs,
      partnerLogs,
      myCustomHabits,
      partnerCustomHabits,
      myGoals,
      partnerGoals,
      fines,
      user?.uid,
      partnerUid,
      todayKey,
      streakMinScore,
    ]
  );

  const restWeekStatus = useMemo(
    () => hasUsedRestDayThisWeek(myLogs, todayKey),
    [myLogs, todayKey]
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

  // Energía diaria (baja / normal / a tope)
  const handleCycleEnergy = async () => {
    if (!user) return;
    const order = ['low', 'normal', 'high'];
    const curIdx = order.indexOf(todayLog.energy);
    const nextEnergy = order[(curIdx + 1) % order.length];
    const meta = getEnergyMeta(nextEnergy);

    await setDoc(
      doc(db, 'users', user.uid, 'dailyLogs', todayKey),
      {
        date: todayKey,
        energy: nextEnergy,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    showToast(`Energía de hoy: ${meta.emoji} ${meta.label}`);
  };

  // Comodín de día libre (1 por semana)
  const handleToggleRestDay = async () => {
    if (!user) return;
    const currentlyRest = Boolean(todayLog.restDay);

    if (!currentlyRest && restWeekStatus.used && !restWeekStatus.isToday) {
      showToast('Ya usaste tu comodín de día libre esta semana');
      return;
    }

    await setDoc(
      doc(db, 'users', user.uid, 'dailyLogs', todayKey),
      {
        date: todayKey,
        restDay: !currentlyRest,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    if (!currentlyRest) {
      await pushNotification(
        'ha activado su comodín de día libre esta semana 🏖️',
        'rest'
      );
      showToast('Comodín activado: hoy tu media está a salvo 🏖️');
    } else {
      showToast('Comodín desactivado');
    }
  };

  // Apuesta semanal editable
  const handleSaveWeeklyBet = async (text) => {
    if (!couple?.id) return;
    await updateDoc(doc(db, 'couples', couple.id), {
      weeklyBet: text,
      weeklyBetUpdatedAt: serverTimestamp(),
    });
    if (text) {
      await pushNotification(`cambió la apuesta de la semana: "${text}" 🏆`, 'cheer');
    }
    showToast('Apuesta semanal guardada 🏆');
  };

  // Frases de ánimo editables
  const handleSaveCustomCheers = async (list) => {
    if (!couple?.id) return;
    await updateDoc(doc(db, 'couples', couple.id), {
      customCheers: list,
    });
    showToast('Frases de ánimo actualizadas');
  };

  // Reacciones rápidas en el feed
  const handleToggleReaction = async (notifId, emoji) => {
    if (!couple?.id || !user) return;
    const notif = notifications.find((n) => n.id === notifId);
    if (!notif) return;

    const currentReactions = { ...(notif.reactions || {}) };
    const list = Array.isArray(currentReactions[emoji])
      ? [...currentReactions[emoji]]
      : [];
    const idx = list.indexOf(user.uid);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push(user.uid);
    }
    currentReactions[emoji] = list;

    await updateDoc(doc(db, 'couples', couple.id, 'notifications', notifId), {
      reactions: currentReactions,
    });
  };

  // Perdonar capricho o poner multa de +2.000 pasos
  const handleResolveSlip = async (notif, action) => {
    if (!couple?.id || !user || !myProfile) return;
    const byName = myProfile.firstName || 'Tu pareja';

    await updateDoc(doc(db, 'couples', couple.id, 'notifications', notif.id), {
      resolution: {
        type: action,
        byName,
        steps: action === 'fine' ? 2000 : 0,
        at: Date.now(),
      },
    });

    if (action === 'fine') {
      const targetDate = notif.dateKey || todayKey;
      await addDoc(collection(db, 'couples', couple.id, 'fines'), {
        date: targetDate,
        targetUid: notif.senderUid,
        steps: 2000,
        byUid: user.uid,
        byName,
        createdAt: serverTimestamp(),
      });
      await pushNotification(
        'te ha puesto una multa de +2.000 pasos por el capricho 🚩👟',
        'fine'
      );
      showToast('Multa de +2.000 pasos aplicada 🚩');
    } else {
      await pushNotification('ha perdonado tu capricho de hoy 😇💚', 'cheer');
      showToast('Capricho perdonado 😇');
    }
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
        weeklyBet: 'Quien pierda paga el café ☕',
        streakMinScore: 6,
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
        reactions: {},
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

  const myEnergyMeta = getEnergyMeta(todayLog.energy);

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
      const goal = (myGoals.stepsGoal || 10000) + myTodayFineSteps;
      return `${count.toLocaleString('es-ES')} / ${goal.toLocaleString('es-ES')}`;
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

        {/* Cabecera superior con estado de energía diario */}
        <header className="flex items-center justify-between pt-2 pb-4 gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C877E] capitalize">
              {formatNiceToday()}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <h1 className="text-xl font-extrabold tracking-tight text-[#1F201D] truncate">
                Hola, {myProfile?.firstName || 'HealthDuo'}
              </h1>
              <button
                type="button"
                onClick={handleCycleEnergy}
                title="Pulsa para cambiar tu nivel de energía hoy"
                className="px-2 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 border border-[#E6DFD3] active:scale-95 transition-transform shrink-0"
                style={{
                  backgroundColor: myEnergyMeta ? myEnergyMeta.bg : '#FFFFFF',
                  color: myEnergyMeta ? myEnergyMeta.text : '#7B756C',
                }}
              >
                <span>{myEnergyMeta ? myEnergyMeta.emoji : '🔋'}</span>
                <span>{myEnergyMeta ? myEnergyMeta.label : 'Energía'}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() =>
                partnerProfile
                  ? setActiveModal('cheer')
                  : (setTab('profile'), showToast('Enlaza tu cuenta con tu pareja primero'))
              }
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
              isRestDay={myScoreObj.isRestDay}
              todayLog={todayLog}
              goals={myGoals}
              todayFineSteps={myTodayFineSteps}
              partnerName={partnerProfile?.firstName}
              partnerScore={partnerScoreObj.score}
              partnerIsRestDay={partnerScoreObj.isRestDay}
              partnerEnergy={partnerTodayLog.energy}
              sharedStreak={sharedStreakInfo.streak}
              weeklyBet={couple?.weeklyBet}
              onOpenBet={() => setTab('week')}
            />

            {/* Tira rápida de fotos-prueba (24h) si hay alguna hoy */}
            {proofs.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                {proofs.slice(0, 6).map((proof) => (
                  <button
                    key={proof.id}
                    type="button"
                    onClick={() => setViewerProof(proof)}
                    className="flex items-center gap-2 bg-white/90 border border-[#EDE7DC] rounded-2xl p-1.5 pr-3 shrink-0 active:scale-95 transition-transform"
                  >
                    <img
                      src={proof.imageData}
                      alt={proof.caption}
                      className="w-9 h-9 rounded-xl object-cover"
                    />
                    <div className="text-left">
                      <p className="text-[11px] font-extrabold text-[#1F201D] leading-tight">
                        {proof.senderUid === user.uid ? 'Tu foto' : proof.senderName}
                      </p>
                      <p className="text-[10px] text-[#7B756C] flex items-center gap-0.5">
                        <Camera className="w-2.5 h-2.5" />
                        {proof.caption}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Grid de hábitos */}
            <div>
              <div className="flex items-center justify-between px-1 mb-2.5">
                <h2 className="text-sm font-extrabold text-[#1F201D]">
                  Hábitos de hoy
                </h2>
                <button
                  type="button"
                  onClick={handleToggleRestDay}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 transition-all ${
                    todayLog.restDay
                      ? 'bg-[#F6E6A8] text-[#6E5611]'
                      : restWeekStatus.used
                      ? 'bg-[#EFEAE0] text-[#9A948A]'
                      : 'bg-white border border-[#E6DFD3] text-[#5E5951]'
                  }`}
                >
                  <Coffee className="w-3 h-3" />
                  {todayLog.restDay
                    ? 'Día libre activo 🏖️'
                    : restWeekStatus.used
                    ? 'Comodín usado'
                    : 'Comodín día libre'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {CORE_HABITS.map((habit) => {
                  const Icon = HABIT_ICONS[habit.id];
                  const extraFine = habit.id === 'steps' ? myTodayFineSteps : 0;
                  const done = isHabitDone(habit.id, todayLog, myGoals, extraFine);
                  const partnerDone = partnerProfile
                    ? isHabitDone(
                        habit.id,
                        partnerTodayLog,
                        partnerGoals,
                        habit.id === 'steps' ? partnerTodayFineSteps : 0
                      )
                    : false;
                  const weekProg = getHabitWeeklyProgress(
                    habit,
                    myLogs,
                    myGoals,
                    todayKey,
                    fines,
                    user.uid
                  );

                  return (
                    <button
                      key={habit.id}
                      onClick={() => setActiveModal(habit.id)}
                      className="text-left rounded-[26px] p-4 flex flex-col justify-between min-h-[154px] active:scale-[0.98] transition-transform relative overflow-hidden"
                      style={{ backgroundColor: habit.bg }}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="w-9 h-9 rounded-2xl bg-white/65 flex items-center justify-center">
                          <Icon
                            className="w-4 h-4"
                            style={{ color: habit.accent }}
                          />
                        </div>
                        <div className="flex items-center gap-1">
                          {weekProg.target < 7 && (
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white/70 text-[#1F201D]">
                              {weekProg.doneCount}/{weekProg.target}
                            </span>
                          )}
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
                      </div>

                      <div className="mt-3">
                        <h3 className="text-sm font-extrabold text-[#1F201D] leading-tight">
                          {habit.title}
                        </h3>
                        <p className="text-[11px] font-medium text-[#524E47] mt-0.5">
                          {getCoreStatusText(habit.id)}
                        </p>

                        {habit.id === 'steps' && myTodayFineSteps > 0 && (
                          <span className="inline-block mt-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#FCE8E6] text-[#9E2A2B]">
                            +{myTodayFineSteps.toLocaleString('es-ES')} multa 🚩
                          </span>
                        )}

                        {weekProg.isFlexibleRest && !done && (
                          <p className="text-[10px] font-semibold text-[#5B7A56] mt-0.5">
                            {weekProg.weeklyGoalMet
                              ? 'Meta semanal cumplida ✓'
                              : 'Descanso sin penalizar'}
                          </p>
                        )}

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
                  const weekProg = getHabitWeeklyProgress(
                    habit,
                    myLogs,
                    myGoals,
                    todayKey,
                    fines,
                    user.uid
                  );

                  return (
                    <div
                      key={habit.id}
                      onClick={() => handleToggleCustomHabit(habit)}
                      role="button"
                      tabIndex={0}
                      className="text-left rounded-[26px] p-4 flex flex-col justify-between min-h-[154px] active:scale-[0.98] transition-transform cursor-pointer"
                      style={{ backgroundColor: habit.bg || '#F6E6A8' }}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-white/65 text-[#1F201D]">
                            {habit.shared ? 'Pareja' : 'Mío'}
                          </span>
                          {weekProg.target < 7 && (
                            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-white/65 text-[#1F201D]">
                              {weekProg.doneCount}/{weekProg.target}
                            </span>
                          )}
                        </div>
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

                      <div className="mt-3">
                        <h3 className="text-sm font-extrabold text-[#1F201D] leading-tight">
                          {habit.title}
                        </h3>
                        <p className="text-[11px] font-medium text-[#524E47] mt-0.5 line-clamp-1">
                          {habit.subtitle}
                        </p>
                        {weekProg.isFlexibleRest && !done && (
                          <p className="text-[10px] font-semibold text-[#5B7A56] mt-0.5">
                            {weekProg.weeklyGoalMet
                              ? 'Meta semanal ✓'
                              : 'Descanso ok'}
                          </p>
                        )}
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
            myUid={user.uid}
            partnerUid={partnerUid}
            myLogs={myLogs}
            partnerLogs={partnerLogs}
            myCustomHabits={myCustomHabits}
            partnerCustomHabits={partnerCustomHabits}
            fines={fines}
            weeklyBet={couple?.weeklyBet || ''}
            streakMinScore={streakMinScore}
            sharedStreakInfo={sharedStreakInfo}
            todayKey={todayKey}
            onSaveWeeklyBet={handleSaveWeeklyBet}
          />
        )}

        {tab === 'feed' && (
          <FeedView
            notifications={notifications}
            proofs={proofs}
            myUid={user.uid}
            partnerProfile={partnerProfile}
            cheerPresets={couple?.customCheers}
            onSendCheer={handleQuickCheer}
            onSavePresets={handleSaveCustomCheers}
            onToggleReaction={handleToggleReaction}
            onResolveSlip={handleResolveSlip}
            onOpenPhoto={setViewerProof}
          />
        )}

        {tab === 'profile' && (
          <ProfileView
            myProfile={myProfile}
            partnerProfile={partnerProfile}
            myCustomHabits={myCustomHabits}
            onLinkPartner={handleLinkPartner}
            onSaveGoals={handleSaveGoals}
            onSavePushSubscription={handleSavePushSubscription}
            onTestPush={handleTestPush}
            onLogout={() => signOut(auth)}
          />
        )}
      </div>

      {/* Barra inferior flotante */}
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
            <span className="text-[10px] font-semibold">Resumen</span>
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

      {/* Modales */}
      {activeModal === 'eat' && (
        <EatModal
          log={todayLog}
          onSave={(val, msg, photo) => updateTodayField('eat', val, msg, photo, 'habit')}
          onSaveSlip={handleSaveSlip}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'sport' && (
        <SportModal
          log={todayLog}
          onSave={(val, msg, photo) => updateTodayField('sport', val, msg, photo, 'habit')}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'steps' && (
        <StepsModal
          log={todayLog}
          goals={myGoals}
          fineSteps={myTodayFineSteps}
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
      {activeModal === 'cheer' && (
        <CheerModal
          partnerName={partnerProfile?.firstName}
          cheerPresets={couple?.customCheers}
          onSendCheer={handleQuickCheer}
          onSavePresets={handleSaveCustomCheers}
          onClose={() => setActiveModal(null)}
        />
      )}
      {viewerProof && (
        <PhotoViewerModal
          proof={viewerProof}
          onClose={() => setViewerProof(null)}
        />
      )}
    </div>
  );
}
