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
  Zap,
  RotateCcw,
  BookOpen,
  Pencil,
  Scale,
} from 'lucide-react';
import { auth, db } from './firebase';
import {
  getTodayKey,
  getYesterdayKey,
  getTomorrowKey,
  getDaysAgoKey,
  getWeekKeysForDate,
  getPreviousWeekKeys,
  formatNiceToday,
  formatShortDate,
  formatTimeHHMM,
  formatHoursRemaining,
  generateShortcutToken,
} from './utils/dates';
import {
  CORE_HABITS,
  MEAL_SLOTS,
  DEFAULT_GOALS,
  FINE_LEVELS,
  resolveCoupleChartColors,
  getPlayerColor,
  extractSlipLabel,
  getEatProgress,
  isHabitDone,
  calculateDayScore,
  getHabitWeeklyProgress,
  hasUsedRestDayThisWeek,
  getFineStepsForUserOnDate,
  isTimeBeforeOrEqualTarget,
} from './utils/habits';
import { sendPushNotification } from './utils/push';
import AuthScreen from './components/AuthScreen';
import MoodSelector from './components/MoodSelector';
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
  FlashChallengeModal,
  WeeklyWrappedModal,
  PhotoViewerModal,
} from './components/HabitModals';

const HABIT_ICONS = {
  eat: Utensils,
  sport: Dumbbell,
  steps: Footprints,
  screen: Smartphone,
  sleep: Moon,
};

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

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

  const [rawNotifications, setRawNotifications] = useState([]);
  const [fines, setFines] = useState([]);
  const [proofs, setProofs] = useState([]);
  const [flashChallenges, setFlashChallenges] = useState([]);

  const [tab, setTab] = useState('today');
  const [activeModal, setActiveModal] = useState(null);
  const [viewerProof, setViewerProof] = useState(null);
  const [toast, setToast] = useState('');
  const [editingYesterday, setEditingYesterday] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [editingNote, setEditingNote] = useState(false);
  const [wrappedShownForWeek, setWrappedShownForWeek] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [lastSeenFeedAt, setLastSeenFeedAt] = useState(() => {
    return Number(localStorage.getItem('hd_last_seen_feed') || 0);
  });

  const [todayKey, setTodayKey] = useState(() => getTodayKey());
  useEffect(() => {
    const refreshDateAndClock = () => {
      setNowTick(Date.now());
      const latest = getTodayKey();
      setTodayKey((prev) => {
        if (prev !== latest) {
          setEditingYesterday(false);
          return latest;
        }
        return prev;
      });
    };
    document.addEventListener('visibilitychange', refreshDateAndClock);
    const interval = setInterval(refreshDateAndClock, 60000);
    return () => {
      document.removeEventListener('visibilitychange', refreshDateAndClock);
      clearInterval(interval);
    };
  }, []);

  const yesterdayKey = useMemo(() => getYesterdayKey(todayKey), [todayKey]);
  const tomorrowKey = useMemo(() => getTomorrowKey(todayKey), [todayKey]);
  const activeDayKey = editingYesterday ? yesterdayKey : todayKey;
  const activeDayLabel = editingYesterday ? 'ayer' : 'hoy';
  const currentWeekKeys = useMemo(() => getWeekKeysForDate(todayKey), [todayKey]);
  const currentWeekId = currentWeekKeys[0];

  const shortcutHandledRef = useRef(false);
  const lookbackStartKey = useMemo(() => getDaysAgoKey(40), [todayKey]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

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

  useEffect(() => {
    if (!user || !myProfile) return;
    const ensureToken = async () => {
      let tok = myProfile.shortcutToken;
      if (!tok) {
        tok = generateShortcutToken();
        await updateDoc(doc(db, 'users', user.uid), {
          shortcutToken: tok,
        }).catch(() => {});
      }
      await setDoc(
        doc(db, 'shortcutTokens', tok),
        {
          uid: user.uid,
          firstName: myProfile.firstName || 'Usuario',
          stepsGoal: myProfile.goals?.stepsGoal || 10000,
          partnerPushJson: partnerProfile?.pushSubscription
            ? JSON.stringify(partnerProfile.pushSubscription)
            : '',
        },
        { merge: true }
      ).catch(() => {});
    };
    ensureToken();
  }, [
    user,
    myProfile?.shortcutToken,
    myProfile?.firstName,
    myProfile?.goals?.stepsGoal,
    partnerProfile?.pushSubscription,
  ]);

  useEffect(() => {
    if (!user || !myProfile?.shortcutToken) return;
    const unsub = onSnapshot(
      doc(db, 'shortcutTokens', myProfile.shortcutToken),
      async (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (data.lastDate && typeof data.lastSteps === 'number') {
          const existing = myLogs[data.lastDate]?.steps?.count || 0;
          if (data.lastSteps > existing) {
            const extraFine = getFineStepsForUserOnDate(
              fines,
              user.uid,
              data.lastDate
            );
            const goal = (myProfile.goals?.stepsGoal || 10000) + extraFine;
            await setDoc(
              doc(db, 'users', user.uid, 'dailyLogs', data.lastDate),
              {
                date: data.lastDate,
                steps: { count: data.lastSteps, done: data.lastSteps >= goal },
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            ).catch(() => {});
          }
        }
      }
    );
    return () => unsub();
  }, [user, myProfile?.shortcutToken, myLogs, fines]);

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

  useEffect(() => {
    if (!couple?.id) {
      setRawNotifications([]);
      return;
    }
    const q = query(
      collection(db, 'couples', couple.id, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const unsub = onSnapshot(q, (snap) => {
      const now = Date.now();
      const cutoff = now - TWENTY_FOUR_HOURS_MS;
      const active = [];
      snap.docs.forEach((d) => {
        const data = d.data();
        const tsMs =
          typeof data.createdAtMs === 'number'
            ? data.createdAtMs
            : data.createdAt?.toMillis
            ? data.createdAt.toMillis()
            : now;
        const isExpired =
          (typeof data.expiresAt === 'number' && data.expiresAt <= now) ||
          tsMs < cutoff;

        if (isExpired) {
          deleteDoc(doc(db, 'couples', couple.id, 'notifications', d.id)).catch(
            () => {}
          );
        } else {
          active.push({ id: d.id, ...data, _tsMs: tsMs });
        }
      });
      setRawNotifications(active);
    });
    return () => unsub();
  }, [couple?.id]);

  const notifications = useMemo(() => {
    const cutoff = nowTick - TWENTY_FOUR_HOURS_MS;
    return rawNotifications.filter((n) => {
      if (typeof n.expiresAt === 'number' && n.expiresAt <= nowTick) return false;
      const tsMs = n._tsMs || n.createdAtMs || nowTick;
      return tsMs >= cutoff;
    });
  }, [rawNotifications, nowTick]);

  // Pecados pendientes de juicio (para tarjeta superior en Hoy)
  const pendingSlips = useMemo(() => {
    if (!user) return [];
    return notifications.filter(
      (n) =>
        n.type === 'slip' &&
        n.senderUid !== user.uid &&
        !n.resolution
    );
  }, [notifications, user]);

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
      setFlashChallenges([]);
      return;
    }
    const q = query(
      collection(db, 'couples', couple.id, 'flashChallenges'),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const unsub = onSnapshot(q, (snap) => {
      setFlashChallenges(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [couple?.id]);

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
          deleteDoc(doc(db, 'couples', couple.id, 'proofs', d.id)).catch(() => {});
        }
      });
      setProofs(active);
    });
    return () => unsub();
  }, [couple?.id]);

  const activeLog = myLogs[activeDayKey] || {};
  const partnerActiveLog = partnerLogs[activeDayKey] || {};

  useEffect(() => {
    setNoteDraft(activeLog.note || '');
    setEditingNote(false);
  }, [activeDayKey, activeLog.note]);

  const weeklyBetAcceptedBy = useMemo(() => {
    if (!couple || couple.weeklyBetWeekId !== currentWeekId) return [];
    return Array.isArray(couple.weeklyBetAcceptedBy)
      ? couple.weeklyBetAcceptedBy
      : [];
  }, [couple, currentWeekId]);

  const isWeeklyBetLocked = useMemo(() => {
    if (!couple?.weeklyBet?.trim() || !user?.uid || !partnerUid) return false;
    return (
      couple.weeklyBetWeekId === currentWeekId &&
      weeklyBetAcceptedBy.includes(user.uid) &&
      weeklyBetAcceptedBy.includes(partnerUid)
    );
  }, [couple, currentWeekId, weeklyBetAcceptedBy, user?.uid, partnerUid]);

  const pushNotification = async (message, type = 'habit', extra = {}) => {
    if (!couple?.id || !user || !message) return;
    const senderName = myProfile?.firstName || 'Tu pareja';
    const now = Date.now();
    try {
      await addDoc(collection(db, 'couples', couple.id, 'notifications'), {
        senderUid: user.uid,
        senderName,
        message,
        type,
        dateKey: activeDayKey,
        reactions: {},
        createdAtMs: now,
        expiresAt: now + TWENTY_FOUR_HOURS_MS,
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
            : type === 'flash'
            ? 'HealthDuo ⚡'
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

  const savePhotoProof = async (habitId, imageData, caption) => {
    if (!imageData || !couple?.id || !user) return null;
    try {
      const expiresAt = Date.now() + TWENTY_FOUR_HOURS_MS;
      const ref = await addDoc(collection(db, 'couples', couple.id, 'proofs'), {
        senderUid: user.uid,
        senderName: myProfile?.firstName || 'Tú',
        habitId,
        caption,
        imageData,
        dateKey: activeDayKey,
        expiresAt,
        createdAt: serverTimestamp(),
      });
      return ref.id;
    } catch (e) {
      console.error('Error guardando prueba:', e);
      return null;
    }
  };

  const updateDayField = async (
    field,
    value,
    notifyMessage,
    photoData = null,
    notifType = 'habit',
    notifExtra = {}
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

    const logRef = doc(db, 'users', user.uid, 'dailyLogs', activeDayKey);
    await setDoc(
      logRef,
      {
        date: activeDayKey,
        [field]: value,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    if (notifyMessage) {
      const suffix = editingYesterday ? ' (ayer)' : '';
      await pushNotification(
        `${notifyMessage}${suffix}`,
        notifType,
        {
          ...notifExtra,
          ...(proofId ? { proofId } : {}),
        }
      );
      showToast('¡Guardado y avisado a tu pareja!');
    }
  };

  const handleSaveSlip = async (nextEatValue, slipText) => {
    await updateDayField(
      'eat',
      nextEatValue,
      `confesó un pecado: "${slipText}" 🍪`,
      null,
      'slip',
      { slipText }
    );
  };

  const handleGoodnightCheckIn = async (timeHHMM) => {
    if (!user) return;
    const bedtime = myGoals.sleepBedtime || '23:30';
    const onTime = isTimeBeforeOrEqualTarget(timeHHMM, bedtime);
    const currentSleep = activeLog.sleep || {};

    await setDoc(
      doc(db, 'users', user.uid, 'dailyLogs', activeDayKey),
      {
        date: activeDayKey,
        sleep: {
          ...currentSleep,
          done: onTime ? true : Boolean(currentSleep.done),
          checkedInAt: timeHHMM,
        },
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    const partnerChecked = partnerActiveLog.sleep?.checkedInAt;
    const partnerOnTime = partnerChecked
      ? isTimeBeforeOrEqualTarget(
          partnerChecked,
          partnerGoals.sleepBedtime || '23:30'
        )
      : false;

    if (onTime && partnerOnTime) {
      await pushNotification(
        `se va a dormir (${timeHHMM}) · ¡habéis activado el +0.5 bonus de pareja! 🌙✨`,
        'cheer'
      );
      showToast('Buenas noches 🌙 · ¡+0.5 bonus de pareja activado!');
    } else {
      await pushNotification(
        `se va a dormir (${timeHHMM}) · ¡buenas noches! 🌙💤`,
        'cheer'
      );
      showToast(`Buenas noches registradas (${timeHHMM}) 🌙`);
    }
  };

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
      setDoc(
        doc(db, 'users', user.uid, 'dailyLogs', todayKey),
        {
          date: todayKey,
          steps: { count: num, done: num >= goal },
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).then(() => {
        showToast(`Pasos guardados: ${num.toLocaleString('es-ES')}`);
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

  const myGoals = myProfile?.goals || DEFAULT_GOALS;
  const partnerGoals = partnerProfile?.goals || DEFAULT_GOALS;

  const myActiveFineSteps = useMemo(
    () => getFineStepsForUserOnDate(fines, user?.uid, activeDayKey),
    [fines, user?.uid, activeDayKey]
  );
  const myTomorrowFineSteps = useMemo(
    () => getFineStepsForUserOnDate(fines, user?.uid, tomorrowKey),
    [fines, user?.uid, tomorrowKey]
  );
  const partnerActiveFineSteps = useMemo(
    () => getFineStepsForUserOnDate(fines, partnerUid, activeDayKey),
    [fines, partnerUid, activeDayKey]
  );

  const myScoreObj = calculateDayScore(activeLog, myCustomHabits, myGoals, {
    allLogs: myLogs,
    dateKey: activeDayKey,
    fines,
    uid: user?.uid,
    partnerLog: partnerActiveLog,
    partnerGoals,
    flashChallenges,
  });
  const partnerScoreObj = calculateDayScore(
    partnerActiveLog,
    partnerCustomHabits,
    partnerGoals,
    {
      allLogs: partnerLogs,
      dateKey: activeDayKey,
      fines,
      uid: partnerUid,
      partnerLog: activeLog,
      partnerGoals: myGoals,
      flashChallenges,
    }
  );

  const restWeekStatus = useMemo(
    () => hasUsedRestDayThisWeek(myLogs, activeDayKey),
    [myLogs, activeDayKey]
  );

  const myFlashUsedThisWeek = useMemo(() => {
    if (!user) return 0;
    return flashChallenges.filter(
      (c) =>
        c.senderUid === user.uid && currentWeekKeys.includes(c.createdDateKey)
    ).length;
  }, [flashChallenges, user, currentWeekKeys]);

  const activeIncomingFlash = useMemo(() => {
    if (!user) return null;
    return (
      flashChallenges.find(
        (c) =>
          c.targetUid === user.uid &&
          !c.completed &&
          c.expiresAt &&
          c.expiresAt > nowTick
      ) || null
    );
  }, [flashChallenges, user, nowTick]);

  const activeOutgoingFlash = useMemo(() => {
    if (!user) return null;
    return (
      flashChallenges.find(
        (c) =>
          c.senderUid === user.uid &&
          !c.completed &&
          c.expiresAt &&
          c.expiresAt > nowTick
      ) || null
    );
  }, [flashChallenges, user, nowTick]);

  const wrappedData = useMemo(() => {
    if (!partnerProfile || !user) return null;
    const now = new Date();
    const dow = now.getDay();
    const targetKeys =
      dow === 0 ? getWeekKeysForDate(todayKey) : getPreviousWeekKeys(todayKey);

    let mySum = 0;
    let partnerSum = 0;
    let totalSlips = 0;

    for (const k of targetKeys) {
      const mRes = calculateDayScore(myLogs[k], myCustomHabits, myGoals, {
        allLogs: myLogs,
        dateKey: k,
        fines,
        uid: user.uid,
        partnerLog: partnerLogs[k],
        partnerGoals,
        flashChallenges,
      });
      const pRes = calculateDayScore(
        partnerLogs[k],
        partnerCustomHabits,
        partnerGoals,
        {
          allLogs: partnerLogs,
          dateKey: k,
          fines,
          uid: partnerUid,
          partnerLog: myLogs[k],
          partnerGoals: myGoals,
          flashChallenges,
        }
      );
      mySum += mRes.score;
      partnerSum += pRes.score;
      totalSlips +=
        (myLogs[k]?.eat?.slips?.length || 0) +
        (partnerLogs[k]?.eat?.slips?.length || 0);
    }

    const myAvg = mySum / 7;
    const partnerAvg = partnerSum / 7;
    let winnerUid = null;
    let winnerName = 'Empate';
    let winnerHeadline = '¡Empate total esta semana!';

    if (myAvg > partnerAvg + 0.05) {
      winnerUid = user.uid;
      winnerName = myProfile?.firstName || 'Tú';
      winnerHeadline = `🏆 ¡Has ganado la semana (${myAvg.toFixed(1)} vs ${partnerAvg.toFixed(1)})!`;
    } else if (partnerAvg > myAvg + 0.05) {
      winnerUid = partnerUid;
      winnerName = partnerProfile.firstName;
      winnerHeadline = `🏆 ¡${partnerProfile.firstName} ha ganado (${partnerAvg.toFixed(1)} vs ${myAvg.toFixed(1)})!`;
    }

    return {
      weekId: targetKeys[0],
      rangeLabel: `${formatShortDate(targetKeys[0])} – ${formatShortDate(targetKeys[6])}`,
      myAvg,
      partnerAvg,
      partnerName: partnerProfile.firstName,
      totalSlips,
      bet: couple?.weeklyBet || '',
      winnerUid,
      winnerName,
      winnerHeadline,
    };
  }, [
    partnerProfile,
    user,
    todayKey,
    myLogs,
    partnerLogs,
    myCustomHabits,
    partnerCustomHabits,
    myGoals,
    partnerGoals,
    fines,
    flashChallenges,
    partnerUid,
    myProfile?.firstName,
    couple?.weeklyBet,
  ]);

  useEffect(() => {
    if (!wrappedData || wrappedShownForWeek) return;
    const now = new Date();
    const dow = now.getDay();
    const hour = now.getHours();
    const isSundayNight = dow === 0 && hour >= 19;
    const isMonday = dow === 1;
    if (!isSundayNight && !isMonday) return;

    const seenKey = `hd_wrapped_${wrappedData.weekId}`;
    if (!localStorage.getItem(seenKey)) {
      localStorage.setItem(seenKey, '1');
      setWrappedShownForWeek(true);
      setActiveModal('wrapped');
    }
  }, [wrappedData, wrappedShownForWeek]);

  const unreadCount = useMemo(() => {
    if (!user) return 0;
    return notifications.filter((n) => {
      if (n.senderUid === user.uid) return false;
      const ts = n._tsMs || n.createdAtMs || 0;
      return ts > lastSeenFeedAt;
    }).length;
  }, [notifications, user, lastSeenFeedAt]);

  const openFeedTab = () => {
    setTab('feed');
    const now = Date.now();
    setLastSeenFeedAt(now);
    localStorage.setItem('hd_last_seen_feed', String(now));
  };

  const handleSelectMood = async (moodId) => {
    if (!user) return;
    await setDoc(
      doc(db, 'users', user.uid, 'dailyLogs', activeDayKey),
      {
        date: activeDayKey,
        mood: moodId,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    showToast('Estado de ánimo guardado');
  };

  const handleTogglePeriod = async () => {
    if (!user) return;
    const next = !activeLog.period;
    await setDoc(
      doc(db, 'users', user.uid, 'dailyLogs', activeDayKey),
      {
        date: activeDayKey,
        period: next,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    if (next && !editingYesterday) {
      await pushNotification('ha marcado semana de menstruación 🌸', 'habit');
    }
    showToast(
      next ? 'Semana de regla marcada 🌸' : 'Semana de regla desmarcada'
    );
  };

  const handleSaveDayNote = async (e) => {
    e.preventDefault();
    if (!user) return;
    const clean = noteDraft.trim();
    await setDoc(
      doc(db, 'users', user.uid, 'dailyLogs', activeDayKey),
      {
        date: activeDayKey,
        note: clean,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    setEditingNote(false);
    showToast(clean ? 'Nota del día guardada 📝' : 'Nota borrada');
  };

  const handleDeleteDayNote = async () => {
    if (!user) return;
    setNoteDraft('');
    await setDoc(
      doc(db, 'users', user.uid, 'dailyLogs', activeDayKey),
      {
        date: activeDayKey,
        note: '',
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    setEditingNote(false);
    showToast('Nota borrada');
  };

  const handleLaunchFlashChallenge = async (title) => {
    if (!couple?.id || !user || !partnerUid) return;
    const expiresAt = Date.now() + TWENTY_FOUR_HOURS_MS;
    await addDoc(collection(db, 'couples', couple.id, 'flashChallenges'), {
      title,
      senderUid: user.uid,
      senderName: myProfile?.firstName || 'Tu pareja',
      targetUid: partnerUid,
      createdDateKey: todayKey,
      expiresAt,
      completed: false,
      createdAt: serverTimestamp(),
    });
    await pushNotification(
      `te ha lanzado un reto flash 24h (+1 pt): "${title}" ⚡`,
      'flash'
    );
    showToast('¡Reto flash lanzado! ⚡');
  };

  const handleCompleteFlashChallenge = async (challenge) => {
    if (!couple?.id || !user) return;
    await updateDoc(
      doc(db, 'couples', couple.id, 'flashChallenges', challenge.id),
      {
        completed: true,
        completedDateKey: activeDayKey,
        completedAt: serverTimestamp(),
      }
    );
    await pushNotification(
      `¡ha completado tu reto flash "${challenge.title}" (+1.0 pt)! ⚡🔥`,
      'flash'
    );
    showToast('¡Reto flash completado! +1.0 punto extra ⚡');
  };

  const handleToggleRestDay = async () => {
    if (!user) return;
    const currentlyRest = Boolean(activeLog.restDay);

    if (!currentlyRest && restWeekStatus.used && !restWeekStatus.isToday) {
      showToast('Ya usaste tu comodín de día libre esa semana');
      return;
    }

    await setDoc(
      doc(db, 'users', user.uid, 'dailyLogs', activeDayKey),
      {
        date: activeDayKey,
        restDay: !currentlyRest,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    if (!currentlyRest) {
      await pushNotification(
        `ha activado su comodín de día libre (${activeDayLabel}) 🏖️`,
        'rest'
      );
      showToast('Comodín activado: media a salvo 🏖️');
    } else {
      showToast('Comodín desactivado');
    }
  };

  const handleSaveWeeklyBet = async (text) => {
    if (!couple?.id || !user) return;
    if (isWeeklyBetLocked) {
      showToast('El reto ya está bloqueado hasta el lunes 🔒');
      return;
    }
    await updateDoc(doc(db, 'couples', couple.id), {
      weeklyBet: text,
      weeklyBetWeekId: currentWeekId,
      weeklyBetAcceptedBy: text ? [user.uid] : [],
      weeklyBetUpdatedAt: serverTimestamp(),
    });
    if (text) {
      await pushNotification(
        `propuso el reto de esta semana: "${text}". ¡Acéptalo para bloquearlo! 🏆`,
        'cheer'
      );
    }
    showToast('Reto propuesto — falta que lo acepte tu pareja 🏆');
  };

  const handleAcceptWeeklyBet = async () => {
    if (!couple?.id || !user || !couple.weeklyBet?.trim()) return;
    if (isWeeklyBetLocked) return;

    const currentAccepted =
      couple.weeklyBetWeekId === currentWeekId &&
      Array.isArray(couple.weeklyBetAcceptedBy)
        ? couple.weeklyBetAcceptedBy
        : [];
    if (currentAccepted.includes(user.uid)) return;

    const nextAccepted = [...currentAccepted, user.uid];
    const nowLocked = Boolean(partnerUid && nextAccepted.includes(partnerUid));

    await updateDoc(doc(db, 'couples', couple.id), {
      weeklyBetWeekId: currentWeekId,
      weeklyBetAcceptedBy: nextAccepted,
      weeklyBetUpdatedAt: serverTimestamp(),
    });

    if (nowLocked) {
      await pushNotification(
        `ha aceptado el reto de esta semana ("${couple.weeklyBet}"). ¡Trato cerrado y bloqueado hasta el lunes! 🔒🏆`,
        'cheer'
      );
      showToast('¡Trato cerrado! Reto bloqueado toda la semana 🔒');
    } else {
      await pushNotification(
        `ha aceptado el reto de esta semana ("${couple.weeklyBet}"). ¡Acéptalo tú para bloquearlo! 🤝`,
        'cheer'
      );
      showToast('Reto aceptado — esperando a tu pareja 🤝');
    }
  };

  const handleSaveToJarAndNewBet = async ({ savePrize, nextBet }) => {
    if (!couple?.id || !user) return;
    const currentJar = Array.isArray(couple.betJar) ? [...couple.betJar] : [];
    if (savePrize && wrappedData?.bet && wrappedData?.winnerUid) {
      const exists = currentJar.some((j) => j.weekId === wrappedData.weekId);
      if (!exists) {
        currentJar.unshift({
          id: `bet_${Date.now()}`,
          weekId: wrappedData.weekId,
          weekLabel: wrappedData.rangeLabel,
          prize: wrappedData.bet,
          winnerUid: wrappedData.winnerUid,
          winnerName: wrappedData.winnerName,
          confirmedBy: [],
          redeemed: false,
        });
      }
    }

    const updatePayload = { betJar: currentJar };
    if (!isWeeklyBetLocked) {
      updatePayload.weeklyBet = nextBet;
      updatePayload.weeklyBetWeekId = currentWeekId;
      updatePayload.weeklyBetAcceptedBy = nextBet ? [user.uid] : [];
      updatePayload.weeklyBetUpdatedAt = serverTimestamp();
    }

    await updateDoc(doc(db, 'couples', couple.id), updatePayload);
    if (!isWeeklyBetLocked && nextBet) {
      await pushNotification(
        `ha propuesto el reto de la nueva semana: "${nextBet}" 🏆`,
        'cheer'
      );
    }
    showToast(
      isWeeklyBetLocked
        ? 'Guardado en RETOS por cumplir ✓'
        : '¡Nueva semana iniciada! 🚀'
    );
  };

  const handleToggleChallengeDone = async (itemId) => {
    if (!couple?.id || !user) return;
    const currentJar = Array.isArray(couple.betJar) ? [...couple.betJar] : [];
    const target = currentJar.find((item) => item.id === itemId);
    if (!target) return;

    const currentConfirmed = Array.isArray(target.confirmedBy)
      ? [...target.confirmedBy]
      : [];
    const idx = currentConfirmed.indexOf(user.uid);
    let nextConfirmed;
    if (idx >= 0) {
      currentConfirmed.splice(idx, 1);
      nextConfirmed = currentConfirmed;
    } else {
      nextConfirmed = [...currentConfirmed, user.uid];
    }

    const bothConfirmed = Boolean(
      partnerUid &&
        nextConfirmed.includes(user.uid) &&
        nextConfirmed.includes(partnerUid)
    );

    if (bothConfirmed) {
      const filtered = currentJar.filter((item) => item.id !== itemId);
      await updateDoc(doc(db, 'couples', couple.id), { betJar: filtered });
      await pushNotification(
        `confirmó el reto cumplido: "${target.prize}" ✅`,
        'cheer'
      );
      showToast('¡Confirmado por los dos! Reto eliminado ✅');
    } else {
      const updated = currentJar.map((item) =>
        item.id === itemId ? { ...item, confirmedBy: nextConfirmed } : item
      );
      await updateDoc(doc(db, 'couples', couple.id), { betJar: updated });
      if (idx < 0) {
        await pushNotification(
          `ha tachado el reto "${target.prize}". Confírmalo para eliminarlo ✓`,
          'cheer'
        );
        showToast('Reto tachado — esperando confirmación de tu pareja');
      } else {
        showToast('Reto destachado');
      }
    }
  };

  const handleSaveCustomCheers = async (list) => {
    if (!couple?.id) return;
    await updateDoc(doc(db, 'couples', couple.id), {
      customCheers: list,
    });
    showToast('Frases de ánimo actualizadas');
  };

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

  // Resolución de pecados v10: Perdonar / Nivel 1 (+1.500) / Nivel 2 (+3.000) + corte 18:00
  const handleResolveSlip = async (notif, action) => {
    if (!couple?.id || !user || !myProfile || !notif) return;
    const byName = myProfile.firstName || 'Tu pareja';

    if (action === 'forgive') {
      await updateDoc(doc(db, 'couples', couple.id, 'notifications', notif.id), {
        resolution: {
          type: 'forgive',
          byName,
          steps: 0,
          at: Date.now(),
        },
      });
      await pushNotification('ha perdonado tu pecado 😇💚', 'cheer');
      showToast('Pecado perdonado 😇');
      return;
    }

    const levelMeta =
      FINE_LEVELS.find((l) => l.action === action) || FINE_LEVELS[0];
    const currentHour = new Date().getHours();
    const slipDate = notif.dateKey || todayKey;
    const isForToday = currentHour < 18 && slipDate === todayKey;
    const targetDate = isForToday ? todayKey : getTomorrowKey(todayKey);
    const whenLabel = isForToday ? 'hoy' : 'mañana';

    await updateDoc(doc(db, 'couples', couple.id, 'notifications', notif.id), {
      resolution: {
        type: 'fine',
        level: levelMeta.level,
        byName,
        steps: levelMeta.steps,
        targetDate,
        whenLabel,
        at: Date.now(),
      },
    });

    await addDoc(collection(db, 'couples', couple.id, 'fines'), {
      date: targetDate,
      targetUid: notif.senderUid,
      steps: levelMeta.steps,
      level: levelMeta.level,
      whenLabel,
      byUid: user.uid,
      byName,
      createdAt: serverTimestamp(),
    });

    const stepsFormatted = levelMeta.steps.toLocaleString('es-ES');
    await pushNotification(
      `te ha puesto una multa Nivel ${levelMeta.level} (+${stepsFormatted} pasos para ${whenLabel}) por el pecado ${levelMeta.flag}👟`,
      'fine'
    );
    showToast(
      `Multa Nivel ${levelMeta.level} (+${stepsFormatted} pasos para ${whenLabel}) aplicada 🚩`
    );
  };

  const handleLinkPartner = async (code) => {
    if (!user || !myProfile) {
      return { ok: false, message: 'Espera un momento a que cargue tu perfil.' };
    }
    if (code === myProfile.inviteCode) {
      return {
        ok: false,
        message: 'Ese es tu propio código. Introduce el de tu pareja.',
      };
    }
    try {
      const codeRef = doc(db, 'inviteCodes', code);
      const snap = await getDoc(codeRef);
      if (!snap.exists()) {
        return { ok: false, message: 'Código no encontrado. Revísalo bien.' };
      }
      const data = snap.data();
      if (data.used) {
        return {
          ok: false,
          message: 'Ese código ya está enlazado a otra pareja.',
        };
      }

      const coupleDoc = await addDoc(collection(db, 'couples'), {
        members: [data.uid, user.uid],
        weeklyBet: 'Quien pierda paga el café ☕',
        weeklyBetWeekId: currentWeekId,
        weeklyBetAcceptedBy: [],
        betJar: [],
        createdAt: serverTimestamp(),
      });

      await updateDoc(codeRef, { used: true });
      if (myProfile.inviteCode) {
        await updateDoc(doc(db, 'inviteCodes', myProfile.inviteCode), {
          used: true,
        }).catch(() => {});
      }

      const now = Date.now();
      await addDoc(collection(db, 'couples', coupleDoc.id, 'notifications'), {
        senderUid: user.uid,
        senderName: myProfile.firstName,
        message: 'se ha unido a la pareja. ¡Empieza el pique sano! 💚',
        type: 'cheer',
        reactions: {},
        createdAtMs: now,
        expiresAt: now + TWENTY_FOUR_HOURS_MS,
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
    if (myProfile?.goalsLockedWeekId === currentWeekId) {
      showToast('Tus objetivos están bloqueados hasta el lunes 🔒');
      return;
    }
    await updateDoc(doc(db, 'users', user.uid), { goals: newGoals });
    showToast('Objetivos actualizados ✓');
  };

  const handleLockGoalsForWeek = async (newGoals) => {
    if (!user) return;
    if (myProfile?.goalsLockedWeekId === currentWeekId) return;
    await updateDoc(doc(db, 'users', user.uid), {
      goals: newGoals,
      goalsLockedWeekId: currentWeekId,
    });
    showToast('Objetivos fijados hasta el lunes 🔒');
  };

  const handleTogglePeriodTracker = async (nextVal) => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), {
      'goals.showPeriodTracker': Boolean(nextVal),
    });
    showToast(
      nextVal
        ? 'Botón «Regla 🌸» activado'
        : 'Botón «Regla 🌸» ocultado'
    );
  };

  const handleSaveAvatar = async (avatarValue) => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), {
      avatar: avatarValue,
    });
    showToast(
      avatarValue?.type === 'photo'
        ? 'Foto de perfil guardada ✓'
        : avatarValue?.type === 'preset'
        ? 'Avatar actualizado ✓'
        : 'Avatar restablecido a iniciales'
    );
  };

  const handleSaveChartColor = async (colorId) => {
    if (!user) return;
    const { partnerColor } = resolveCoupleChartColors(myProfile, partnerProfile);
    if (partnerProfile && partnerColor.id === colorId) {
      showToast(`Ese color ya lo usa ${partnerProfile.firstName}`);
      return;
    }
    await updateDoc(doc(db, 'users', user.uid), { chartColor: colorId });
    const chosen = getPlayerColor(colorId);
    showToast(`Color de gráficas: ${chosen.name}`);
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
    const current = Boolean(activeLog.custom?.[habit.id]);
    const nextCustom = { ...(activeLog.custom || {}), [habit.id]: !current };
    await updateDayField(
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

  const myEatProg = getEatProgress(activeLog);
  const partnerEatProg = getEatProgress(partnerActiveLog);
  const savedNote = activeLog.note || '';
  const currentHour = new Date(nowTick).getHours();

  const getCoreStatusText = (id) => {
    if (id === 'eat') {
      const slips = activeLog.eat?.slips?.length || 0;
      const base = `${myEatProg.count}/${myEatProg.total} comidas${myEatProg.isComplete ? ' ✓' : ''}`;
      return slips ? `${base} · ${slips} 🍪` : base;
    }
    if (id === 'sport') {
      if (activeLog.sport?.done)
        return `${activeLog.sport.type} · ${activeLog.sport.minutes}m ✓`;
      return 'Sin registrar';
    }
    if (id === 'steps') {
      const count = activeLog.steps?.count || 0;
      const goal = (myGoals.stepsGoal || 10000) + myActiveFineSteps;
      return `${count.toLocaleString('es-ES')} / ${goal.toLocaleString('es-ES')}`;
    }
    if (id === 'screen') {
      if (activeLog.screen?.done) return `≤ ${myGoals.screenLimitHours}h cumplido ✓`;
      if (activeLog.screen?.hours) return `${activeLog.screen.hours}h`;
      return `Máx. ${myGoals.screenLimitHours}h/día`;
    }
    if (id === 'sleep') {
      const goalHrs = Number(myGoals.sleepHoursGoal) || 8;
      if (
        activeLog.sleep?.hours !== undefined &&
        activeLog.sleep?.hours !== null &&
        activeLog.sleep?.hours !== ''
      ) {
        const met = Number(activeLog.sleep.hours) >= goalHrs;
        return `${activeLog.sleep.hours}h / ${goalHrs}h${met ? ' ✓' : ''}`;
      }
      if (activeLog.sleep?.checkedInAt)
        return `Dormir ${activeLog.sleep.checkedInAt}${activeLog.sleep.done ? ' ✓' : ''}`;
      if (activeLog.sleep?.done) return 'Cumplido ✓';
      return `Meta ${myGoals.sleepBedtime} · ${goalHrs}h`;
    }
    return '';
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F201D]">
      <div className="max-w-md mx-auto px-4 safe-top">
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#1F201D] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg whitespace-nowrap max-w-[92vw] truncate">
            {toast}
          </div>
        )}

        {/* Cabecera superior */}
        <header className="flex items-center justify-between pt-2 pb-3 gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C877E] capitalize">
              {editingYesterday
                ? `Editando ayer · ${formatShortDate(yesterdayKey)}`
                : formatNiceToday()}
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-[#1F201D] truncate">
              Hola, {myProfile?.firstName || 'HealthDuo'}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {tab === 'today' && (
              <button
                type="button"
                onClick={() => setEditingYesterday((prev) => !prev)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 border transition-colors ${
                  editingYesterday
                    ? 'bg-[#1F201D] text-white border-[#1F201D]'
                    : 'bg-white text-[#5E5951] border-[#E6DFD3]'
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                {editingYesterday ? 'Volver a hoy' : 'Cerrar ayer'}
              </button>
            )}

            {tab === 'feed' && (
              <button
                onClick={() =>
                  partnerProfile
                    ? setActiveModal('cheer')
                    : (setTab('profile'),
                      showToast('Enlaza tu cuenta con tu pareja primero'))
                }
                className="px-3.5 py-2 rounded-full bg-[#EDD5E2] text-[#1F201D] text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-transform"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#8C5374]" />
                Animar
              </button>
            )}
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
          <main className="space-y-3.5 pb-28">
            {/* Tarjeta destacada: ⚖️ Juicio pendiente (v10) */}
            {pendingSlips.length > 0 && (
              <div className="bg-[#FDF4F3] border border-[#EFCBC6] rounded-[28px] p-4 shadow-[0_6px_22px_rgba(158,42,43,0.07)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-[#9E2A2B]" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#9E2A2B]">
                      ⚖️ Juicio pendiente
                    </span>
                  </div>
                  {pendingSlips.length > 1 && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#9E2A2B] text-white">
                      {pendingSlips.length}
                    </span>
                  )}
                </div>

                <div className="space-y-2.5">
                  {pendingSlips.map((slip) => {
                    const tsMs = slip._tsMs || slip.createdAtMs || nowTick;
                    const slipTime = formatTimeHHMM(tsMs);
                    const slipLabel = extractSlipLabel(slip);
                    const fineAppliesTomorrow =
                      currentHour >= 18 ||
                      (Boolean(slip.dateKey) && slip.dateKey !== todayKey);

                    return (
                      <div
                        key={slip.id}
                        className="bg-white/90 rounded-2xl p-3 border border-[#F2D5D1] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-[#1F201D] leading-snug">
                            <span className="font-extrabold">
                              {slip.senderName}
                            </span>{' '}
                            confesó «{slipLabel}»
                            {slipTime ? ` (${slipTime})` : ''}
                          </p>
                          <span className="text-[10px] font-semibold text-[#8C877E] shrink-0">
                            {formatHoursRemaining(slip.expiresAt)}
                          </span>
                        </div>

                        <p className="text-[10px] font-semibold text-[#7B756C]">
                          {fineAppliesTomorrow
                            ? 'Pasadas las 18:00 (o de ayer): la multa suma mañana.'
                            : 'Antes de las 18:00: la multa suma a los pasos de hoy.'}
                        </p>

                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleResolveSlip(slip, 'forgive')}
                            className="py-2 px-2 rounded-xl bg-[#E6EFE3] text-[#3D6A37] text-[11px] font-extrabold active:scale-95 transition-transform"
                          >
                            Perdonar 😇
                          </button>
                          {FINE_LEVELS.map((lvl) => (
                            <button
                              key={lvl.action}
                              type="button"
                              onClick={() => handleResolveSlip(slip, lvl.action)}
                              className={`py-2 px-1.5 rounded-xl text-[11px] font-extrabold active:scale-95 transition-transform ${
                                lvl.level === 1
                                  ? 'bg-[#FCE8E6] text-[#9E2A2B]'
                                  : 'bg-[#9E2A2B] text-white'
                              }`}
                            >
                              +{lvl.steps.toLocaleString('es-ES')} {lvl.flag}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <MoodSelector
              selectedMood={activeLog.mood}
              onSelectMood={handleSelectMood}
              dayLabel={activeDayLabel}
              partnerName={partnerProfile?.firstName}
              partnerMood={partnerActiveLog.mood}
            />

            <WellnessRing
              score={myScoreObj.score}
              completed={myScoreObj.completed}
              total={myScoreObj.total}
              isRestDay={myScoreObj.isRestDay}
              bonusPoints={myScoreObj.bonusPoints}
              dayLabel={activeDayLabel}
              todayLog={activeLog}
              goals={myGoals}
              todayFineSteps={myActiveFineSteps}
              partnerProfile={partnerProfile}
              partnerName={partnerProfile?.firstName}
              partnerScore={partnerScoreObj.score}
              partnerIsRestDay={partnerScoreObj.isRestDay}
              partnerMood={partnerActiveLog.mood}
              partnerPeriod={Boolean(partnerActiveLog.period)}
              weeklyBet={couple?.weeklyBet}
              isWeeklyBetLocked={isWeeklyBetLocked}
              onOpenBet={() => setTab('week')}
            />

            {activeIncomingFlash && (
              <div className="bg-[#F6E6A8]/85 border border-[#DFC76C] rounded-3xl p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7A6017] flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" />
                    Reto flash de {activeIncomingFlash.senderName} (+1.0 pt) ·{' '}
                    {formatHoursRemaining(activeIncomingFlash.expiresAt)}
                  </p>
                  <p className="text-sm font-extrabold text-[#1F201D] truncate mt-0.5">
                    {activeIncomingFlash.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCompleteFlashChallenge(activeIncomingFlash)}
                  className="px-3.5 py-2 rounded-2xl bg-[#1F201D] text-white text-xs font-bold shrink-0 active:scale-95 transition-transform"
                >
                  ¡Hecho! ✓
                </button>
              </div>
            )}

            {activeOutgoingFlash && !activeIncomingFlash && (
              <div className="bg-white/90 border border-[#EDE7DC] rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#5E5951] truncate">
                  ⚡ Reto enviado a {partnerProfile?.firstName}:{' '}
                  <strong className="text-[#1F201D]">
                    {activeOutgoingFlash.title}
                  </strong>
                </span>
                <span className="text-[10px] font-bold text-[#8C877E] shrink-0 ml-2">
                  {formatHoursRemaining(activeOutgoingFlash.expiresAt)}
                </span>
              </div>
            )}

            {proofs.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-extrabold text-[#1F201D] px-1">
                  Pruebas!
                </p>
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
                          {proof.senderUid === user.uid ? 'Tu prueba' : proof.senderName}
                        </p>
                        <p className="text-[10px] text-[#7B756C] flex items-center gap-0.5">
                          <Camera className="w-2.5 h-2.5" />
                          {proof.caption}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between px-1 mb-2 gap-1.5">
                <h2 className="text-sm font-extrabold text-[#1F201D]">
                  Hábitos de {activeDayLabel}
                </h2>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {myGoals.showPeriodTracker !== false && (
                    <button
                      type="button"
                      onClick={handleTogglePeriod}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition-all ${
                        activeLog.period
                          ? 'bg-[#EDD5E2] text-[#7A395D]'
                          : 'bg-white border border-[#E6DFD3] text-[#6F6A61]'
                      }`}
                    >
                      {activeLog.period ? 'Regla 🌸 ✓' : 'Regla 🌸'}
                    </button>
                  )}

                  {partnerProfile && (
                    <button
                      type="button"
                      onClick={() => setActiveModal('flash')}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F6E6A8]/80 text-[#7A6017] flex items-center gap-1"
                    >
                      <Zap className="w-3 h-3" />
                      Reto 24h
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleRestDay}
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 transition-all ${
                      activeLog.restDay
                        ? 'bg-[#F6E6A8] text-[#6E5611]'
                        : restWeekStatus.used
                        ? 'bg-[#EFEAE0] text-[#9A948A]'
                        : 'bg-white border border-[#E6DFD3] text-[#5E5951]'
                    }`}
                  >
                    <Coffee className="w-3 h-3" />
                    {activeLog.restDay
                      ? 'Día libre ✓'
                      : restWeekStatus.used
                      ? 'Comodín usado'
                      : 'Día libre'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {CORE_HABITS.map((habit) => {
                  const Icon = HABIT_ICONS[habit.id];
                  const extraFine = habit.id === 'steps' ? myActiveFineSteps : 0;
                  const done = isHabitDone(habit.id, activeLog, myGoals, extraFine);
                  const partnerDone = partnerProfile
                    ? isHabitDone(
                        habit.id,
                        partnerActiveLog,
                        partnerGoals,
                        habit.id === 'steps' ? partnerActiveFineSteps : 0
                      )
                    : false;
                  const weekProg = getHabitWeeklyProgress(
                    habit,
                    myLogs,
                    myGoals,
                    activeDayKey,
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

                        {habit.id === 'eat' && (
                          <div className="flex items-center gap-1 mt-1.5">
                            {MEAL_SLOTS.map((m) => (
                              <span
                                key={m.id}
                                title={m.optional ? `${m.label} (opcional)` : m.label}
                                className={`w-5 h-5 rounded-full text-[9px] font-extrabold flex items-center justify-center transition-colors ${
                                  myEatProg.meals[m.id]
                                    ? 'bg-[#5B7A56] text-white'
                                    : m.optional
                                    ? 'bg-white/35 border border-dashed border-[#8EA38A] text-[#7A8A76]'
                                    : 'bg-white/65 text-[#7A8A76]'
                                }`}
                              >
                                {m.short}
                              </span>
                            ))}
                          </div>
                        )}

                        {habit.id === 'steps' && myActiveFineSteps > 0 && (
                          <span className="inline-block mt-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#FCE8E6] text-[#9E2A2B]">
                            +{myActiveFineSteps.toLocaleString('es-ES')} multa 🚩
                          </span>
                        )}

                        {habit.id === 'steps' &&
                          myActiveFineSteps === 0 &&
                          !editingYesterday &&
                          myTomorrowFineSteps > 0 && (
                            <span className="inline-block mt-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#FAF0C8] text-[#7A6017]">
                              Mañana +{myTomorrowFineSteps.toLocaleString('es-ES')} 🚩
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
                                habit.id === 'eat'
                                  ? partnerEatProg.count > 0
                                    ? 'bg-[#4E8048]'
                                    : 'bg-[#B9B2A6]'
                                  : partnerDone
                                  ? 'bg-[#4E8048]'
                                  : 'bg-[#B9B2A6]'
                              }`}
                            />
                            {partnerProfile.firstName}:{' '}
                            {habit.id === 'eat'
                              ? `${partnerEatProg.count}/${partnerEatProg.total}`
                              : partnerDone
                              ? 'hecho'
                              : 'pendiente'}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}

                {myCustomHabits.map((habit) => {
                  const done = isHabitDone(habit.id, activeLog, myGoals);
                  const partnerDone =
                    habit.shared && partnerProfile
                      ? isHabitDone(habit.id, partnerActiveLog, partnerGoals)
                      : false;
                  const weekProg = getHabitWeeklyProgress(
                    habit,
                    myLogs,
                    myGoals,
                    activeDayKey,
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

            {/* Recuadro de Nota del día */}
            <div className="bg-[#F4ECE1]/85 rounded-[26px] p-4 border border-[#E6DAC9] shadow-[0_4px_18px_rgba(31,32,29,0.03)]">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-white/80 flex items-center justify-center text-[#8A6F4E]">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-[#1F201D] leading-tight">
                      Nota de {activeDayLabel}
                    </h3>
                    <p className="text-[10px] font-medium text-[#7B756C]">
                      Se guarda en tu mapa mensual
                    </p>
                  </div>
                </div>

                {!editingNote && (
                  <button
                    type="button"
                    onClick={() => setEditingNote(true)}
                    className="px-2.5 py-1 rounded-full bg-white/85 border border-[#E4D7C5] text-[11px] font-bold text-[#1F201D] flex items-center gap-1 active:scale-95 transition-transform"
                  >
                    <Pencil className="w-3 h-3" />
                    {savedNote ? 'Editar' : 'Escribir'}
                  </button>
                )}
              </div>

              {editingNote ? (
                <form onSubmit={handleSaveDayNote} className="space-y-2.5 mt-2">
                  <textarea
                    rows={2}
                    maxLength={140}
                    autoFocus
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder={`¿Cómo fue ${activeDayLabel}? (ej. Reventada pero cumplí)`}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white/95 border border-[#DFD2BF] text-xs font-medium text-[#1F201D] placeholder:text-[#A39D93] focus:outline-none focus:border-[#1F201D] resize-none leading-relaxed"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-[#8C877E] pl-1">
                      {noteDraft.length}/140
                    </span>
                    <div className="flex items-center gap-1.5">
                      {savedNote && (
                        <button
                          type="button"
                          onClick={handleDeleteDayNote}
                          className="px-3 py-1.5 rounded-xl bg-white/80 text-[#9E2A2B] text-[11px] font-bold"
                        >
                          Borrar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setNoteDraft(savedNote);
                          setEditingNote(false);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white/80 text-[#6F6A61] text-[11px] font-bold"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-xl bg-[#1F201D] text-white text-[11px] font-bold"
                      >
                        Guardar
                      </button>
                    </div>
                  </div>
                </form>
              ) : savedNote ? (
                <button
                  type="button"
                  onClick={() => setEditingNote(true)}
                  className="w-full text-left bg-white/75 rounded-2xl px-3.5 py-2.5 text-xs font-medium text-[#3E3B35] leading-relaxed italic"
                >
                  «{savedNote}»
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingNote(true)}
                  className="w-full text-left bg-white/55 border border-dashed border-[#D8CBB8] rounded-2xl px-3.5 py-2.5 text-xs text-[#8C877E]"
                >
                  Añade un apunte rápido sobre {activeDayLabel}...
                </button>
              )}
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
            flashChallenges={flashChallenges}
            betJar={couple?.betJar || []}
            weeklyBet={couple?.weeklyBet || ''}
            weeklyBetAcceptedBy={weeklyBetAcceptedBy}
            isWeeklyBetLocked={isWeeklyBetLocked}
            todayKey={todayKey}
            onSaveWeeklyBet={handleSaveWeeklyBet}
            onAcceptWeeklyBet={handleAcceptWeeklyBet}
            onToggleChallengeDone={handleToggleChallengeDone}
            onOpenWrapped={() => setActiveModal('wrapped')}
            onSaveChartColor={handleSaveChartColor}
          />
        )}

        {tab === 'feed' && (
          <FeedView
            notifications={notifications}
            proofs={proofs}
            myUid={user.uid}
            todayKey={todayKey}
            nowTick={nowTick}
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
            shortcutToken={myProfile?.shortcutToken || ''}
            currentWeekId={currentWeekId}
            onLinkPartner={handleLinkPartner}
            onSaveGoals={handleSaveGoals}
            onLockGoalsForWeek={handleLockGoalsForWeek}
            onTogglePeriodTracker={handleTogglePeriodTracker}
            onSaveAvatar={handleSaveAvatar}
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
          log={activeLog}
          onSave={(val, msg, photo) => updateDayField('eat', val, msg, photo, 'habit')}
          onSaveSlip={handleSaveSlip}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'sport' && (
        <SportModal
          log={activeLog}
          onSave={(val, msg, photo) => updateDayField('sport', val, msg, photo, 'habit')}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'steps' && (
        <StepsModal
          log={activeLog}
          goals={myGoals}
          fineSteps={myActiveFineSteps}
          tomorrowFineSteps={editingYesterday ? 0 : myTomorrowFineSteps}
          shortcutToken={myProfile?.shortcutToken || ''}
          onSave={(val, msg) => updateDayField('steps', val, msg)}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'screen' && (
        <ScreenModal
          log={activeLog}
          goals={myGoals}
          onSave={(val, msg) => updateDayField('screen', val, msg)}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'sleep' && (
        <SleepModal
          log={activeLog}
          goals={myGoals}
          onGoodnightCheckIn={handleGoodnightCheckIn}
          onSave={(val, msg) => updateDayField('sleep', val, msg)}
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
      {activeModal === 'flash' && (
        <FlashChallengeModal
          partnerName={partnerProfile?.firstName}
          usedThisWeek={myFlashUsedThisWeek}
          onLaunch={handleLaunchFlashChallenge}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'wrapped' && (
        <WeeklyWrappedModal
          wrappedData={wrappedData}
          currentBet={couple?.weeklyBet || ''}
          isWeeklyBetLocked={isWeeklyBetLocked}
          onSaveToJarAndNewBet={handleSaveToJarAndNewBet}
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
