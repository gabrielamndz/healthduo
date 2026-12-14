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
  Zap,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  Sprout,
  PauseCircle,
  Info,
  X,
  ChevronRight,
  Stamp,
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
  formatHoursRemaining,
  generateShortcutToken,
} from './utils/dates';
import {
  CORE_HABITS,
  MEAL_SLOTS,
  REST_DAY_STAMPS,
  REWARD_VOUCHER_PRESETS,
  DEFAULT_GOALS,
  getPlayerColor,
  getEatProgress,
  getStepsProgress,
  getSleepProgress,
  formatSleepDuration,
  getEffectiveStepsGoal,
  getPauseForDate,
  getPendingHabitsForDay,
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
import FeedView, { ScratchCardOverlay } from './components/FeedView';
import ProfileView from './components/ProfileView';
import {
  EatModal,
  SportModal,
  StepsModal,
  ScreenModal,
  SleepModal,
  AddHabitModal,
  FlashChallengeModal,
  WeeklyWrappedModal,
  PhotoViewerModal,
  PartnerRingModal,
  RecoveryPromptModal,
  RepairHabitModal,
  PauseModeModal,
} from './components/HabitModals';

const HABIT_ICONS = {
  eat: Utensils,
  sport: Dumbbell,
  steps: Footprints,
  screen: Smartphone,
  sleep: Moon,
};

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * TWENTY_FOUR_HOURS_MS;

function SwipeableBinaryCard({
  done,
  bg,
  onSwipeComplete,
  onTap,
  children,
}) {
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef(0);
  const movedRef = useRef(false);

  const canSwipe = !done && Boolean(onSwipeComplete);

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    startXRef.current = e.clientX;
    movedRef.current = false;
    if (canSwipe) {
      setDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const handlePointerMove = (e) => {
    if (!dragging || !canSwipe) return;
    const dx = e.clientX - startXRef.current;
    if (Math.abs(dx) > 7) movedRef.current = true;
    const clamped = Math.max(0, Math.min(96, dx));
    setDragX(clamped);
  };

  const handlePointerUp = () => {
    if (dragging) {
      setDragging(false);
      if (dragX >= 56 && canSwipe) {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // Ignore
          }
        }
        setDragX(0);
        onSwipeComplete();
        return;
      }
      setDragX(0);
    }
    if (!movedRef.current && onTap) {
      onTap();
    }
  };

  const handlePointerCancel = () => {
    setDragging(false);
    setDragX(0);
  };

  return (
    <div className="relative rounded-[26px] overflow-hidden select-none touch-pan-y">
      {/* Pista salvia (#DCE5D8) descubierta al deslizar hacia la derecha */}
      {canSwipe && (
        <div
          className="absolute inset-0 bg-[#DCE5D8] flex items-center pl-4 gap-1.5 text-[#2F5329] font-extrabold text-xs"
          style={{ opacity: dragX > 4 ? Math.min(1, dragX / 48) : 0 }}
        >
          <span className="w-7 h-7 rounded-full bg-[#1F201D] text-white flex items-center justify-center">
            <Check className="w-4 h-4" />
          </span>
          <span>¡Hecho!</span>
        </div>
      )}

      <div
        role="button"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        style={{
          backgroundColor: bg,
          transform: `translateX(${dragX}px)`,
          transition: dragging
            ? 'none'
            : 'transform 440ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
        className="relative text-left rounded-[26px] p-4 flex flex-col justify-between min-h-[164px] cursor-pointer active:scale-[0.99]"
      >
        {children}
      </div>
    </div>
  );
}

function SyncGoodnightHoldCard({
  partnerName,
  partnerTime,
  onConfirmSyncGoodnight,
}) {
  const [progress, setProgress] = useState(0); // 0..1
  const [holding, setHolding] = useState(false);
  const rafRef = useRef(null);
  const startTsRef = useRef(0);
  const halfwayVibratedRef = useRef(false);
  const completedRef = useRef(false);

  const HOLD_DURATION_MS = 2000;

  const stopHold = () => {
    setHolding(false);
    cancelAnimationFrame(rafRef.current);
    if (!completedRef.current) {
      setProgress(0);
    }
  };

  const startHold = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    completedRef.current = false;
    halfwayVibratedRef.current = false;
    setHolding(true);
    startTsRef.current = performance.now();

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(14);
      } catch {
        // Ignore
      }
    }

    const tick = (now) => {
      const elapsed = now - startTsRef.current;
      const pct = Math.min(1, elapsed / HOLD_DURATION_MS);
      setProgress(pct);

      if (pct >= 0.5 && !halfwayVibratedRef.current) {
        halfwayVibratedRef.current = true;
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(12);
          } catch {
            // Ignore
          }
        }
      }

      if (pct >= 1 && !completedRef.current) {
        completedRef.current = true;
        setHolding(false);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate([25, 45, 35]);
          } catch {
            // Ignore
          }
        }
        onConfirmSyncGoodnight();
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const ringSize = 84;
  const stroke = 6;
  const r = (ringSize - stroke) / 2;
  const circ = 2 * Math.PI * r;

  return (
    <div className="bg-[#F6E6A8]/95 border border-[#E2CA6E] rounded-[28px] p-4 shadow-[0_8px_24px_rgba(142,115,36,0.12)] flex items-center justify-between gap-3">
      <div className="min-w-0 flex-1">
        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/80 text-[#6E5611]">
          🌙 Sincronía nocturna · +0,5 pts
        </span>
        <p className="text-sm font-extrabold text-[#1F201D] leading-snug mt-1.5">
          {partnerName} se fue a dormir en hora ({partnerTime})
        </p>
        <p className="text-[11px] text-[#5B460B] mt-0.5 leading-snug">
          Mantén pulsado el círculo <strong>2 segundos</strong> para confirmar tus buenas noches y sumar +0,5 ambos.
        </p>
      </div>

      <button
        type="button"
        onPointerDown={startHold}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        aria-label="Mantén pulsado 2 segundos para buenas noches sincronizadas"
        className="relative w-[84px] h-[84px] rounded-full flex items-center justify-center shrink-0 select-none touch-none active:scale-95 transition-transform"
      >
        <svg width={ringSize} height={ringSize} className="-rotate-90">
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={r}
            fill="rgba(255,255,255,0.85)"
            stroke="#DFC76C"
            strokeWidth={stroke}
          />
          {progress > 0 && (
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={r}
              fill="none"
              stroke="#1F201D"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - progress)}
            />
          )}
        </svg>

        {/* Relleno progresivo en carbón (#1F201D) */}
        <span
          className="absolute rounded-full bg-[#1F201D] pointer-events-none transition-transform duration-75"
          style={{
            width: 68,
            height: 68,
            transform: `scale(${progress})`,
            opacity: progress > 0 ? 0.96 : 0,
          }}
        />

        <span
          className={`relative z-10 flex flex-col items-center justify-center text-center pointer-events-none transition-colors ${
            progress > 0.45 ? 'text-white' : 'text-[#1F201D]'
          }`}
        >
          <Moon className="w-5 h-5 mb-0.5" />
          <span className="text-[9px] font-extrabold uppercase tracking-tight">
            {holding ? `${Math.ceil((1 - progress) * 2)}s` : 'Mantén 2s'}
          </span>
        </span>
      </button>
    </div>
  );
}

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
  const [repairs, setRepairs] = useState([]);

  const [tab, setTab] = useState('today');
  const [activeModal, setActiveModal] = useState(null);
  const [recoveryPrompt, setRecoveryPrompt] = useState(null);
  const [repairTargetNotif, setRepairTargetNotif] = useState(null);
  const [viewerProof, setViewerProof] = useState(null);
  const [toast, setToast] = useState('');
  const [editingYesterday, setEditingYesterday] = useState(false);
  const [wrappedShownForWeek, setWrappedShownForWeek] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [dismissedReminderDate, setDismissedReminderDate] = useState('');
  const [dismissedMondayGoalsWeek, setDismissedMondayGoalsWeek] = useState('');
  const [dismissedSleepSyncBannerKey, setDismissedSleepSyncBannerKey] =
    useState('');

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
  const activeDayKey = editingYesterday ? yesterdayKey : todayKey;
  const activeDayLabel = editingYesterday ? 'ayer' : 'hoy';
  const prevNightKey = useMemo(
    () => getYesterdayKey(activeDayKey),
    [activeDayKey]
  );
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
            const targetLog = myLogs[data.lastDate] || {};
            const goal = getEffectiveStepsGoal(myProfile.goals, targetLog, 0);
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
  }, [user, myProfile?.shortcutToken, myLogs]);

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
      limit(80)
    );
    const unsub = onSnapshot(q, (snap) => {
      const now = Date.now();
      const cutoff24h = now - TWENTY_FOUR_HOURS_MS;
      const cutoff7d = now - SEVEN_DAYS_MS;
      const active = [];
      snap.docs.forEach((d) => {
        const data = d.data();
        const tsMs =
          typeof data.createdAtMs === 'number'
            ? data.createdAtMs
            : data.createdAt?.toMillis
            ? data.createdAt.toMillis()
            : now;

        const isUnresolvedSlip = data.type === 'slip' && !data.resolution;
        const isExpired = isUnresolvedSlip
          ? tsMs < cutoff7d
          : (typeof data.expiresAt === 'number' && data.expiresAt <= now) ||
            tsMs < cutoff24h;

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
      if (n.type === 'slip' && !n.resolution) return true;
      if (typeof n.expiresAt === 'number' && n.expiresAt <= nowTick) return false;
      const tsMs = n._tsMs || n.createdAtMs || nowTick;
      return tsMs >= cutoff;
    });
  }, [rawNotifications, nowTick]);

  const allSlips = useMemo(() => {
    return rawNotifications.filter((n) => n.type === 'slip');
  }, [rawNotifications]);

  const pendingSlips = useMemo(() => {
    if (!user) return [];
    const cutoff = nowTick - TWENTY_FOUR_HOURS_MS;
    return rawNotifications.filter((n) => {
      if (n.type !== 'slip' || n.senderUid === user.uid || n.resolution) {
        return false;
      }
      const tsMs = n._tsMs || n.createdAtMs || nowTick;
      return tsMs >= cutoff;
    });
  }, [rawNotifications, user, nowTick]);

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
      setRepairs([]);
      return;
    }
    const q = query(
      collection(db, 'couples', couple.id, 'repairs'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const unsub = onSnapshot(q, (snap) => {
      setRepairs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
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
            : type === 'care'
            ? 'HealthDuo 🤍'
            : type === 'fine'
            ? 'HealthDuo 🚩'
            : type === 'repair'
            ? 'HealthDuo 🌱'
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

  const removeHabitNotification = async (habitKey, fallbackTitle = '') => {
    if (!couple?.id || !user || !habitKey) return;
    const toDelete = rawNotifications.filter((n) => {
      if (n.senderUid !== user.uid) return false;
      if (n.dateKey && n.dateKey !== activeDayKey) return false;
      if (n.habitKey === habitKey) return true;
      if (
        !n.habitKey &&
        fallbackTitle &&
        typeof n.message === 'string' &&
        n.message.includes(`"${fallbackTitle}"`)
      ) {
        return true;
      }
      return false;
    });

    await Promise.all(
      toDelete.map((n) =>
        deleteDoc(doc(db, 'couples', couple.id, 'notifications', n.id)).catch(
          () => {}
        )
      )
    );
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
    extraNotif = {}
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

    const habitKey = extraNotif.habitKey || field;
    const isUnmarking =
      !notifyMessage &&
      notifType === 'habit' &&
      (field === 'sport' ||
        field === 'screen' ||
        field === 'sleep' ||
        (field === 'steps' && !value?.done) ||
        (field === 'eat' &&
          (!value?.meals || Object.values(value.meals).every((v) => !v))));

    if (notifyMessage) {
      if (notifType === 'habit' && habitKey !== 'eat') {
        await removeHabitNotification(habitKey);
      }
      const suffix = editingYesterday ? ' (ayer)' : '';
      await pushNotification(`${notifyMessage}${suffix}`, notifType, {
        habitKey,
        ...(proofId ? { proofId } : {}),
        ...extraNotif,
      });
      showToast('¡Guardado y avisado a tu pareja!');
    } else if (isUnmarking) {
      await removeHabitNotification(habitKey);
    } else {
      showToast('Guardado ✓');
    }
  };

  const handleSaveSlip = async (nextEatValue, slipText) => {
    const slipTime = new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });
    await updateDayField(
      'eat',
      nextEatValue,
      `confesó un pecado: "${slipText}" 🍪`,
      null,
      'slip',
      { slipText, slipTime }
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
        'cheer',
        { habitKey: 'sleep' }
      );
      showToast('Buenas noches 🌙 · ¡+0.5 bonus de pareja activado!');
    } else {
      await pushNotification(
        `se va a dormir (${timeHHMM}) · ¡buenas noches! 🌙💤`,
        'cheer',
        { habitKey: 'sleep' }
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
      const extraFine = getFineStepsForUserOnDate(fines, user.uid, todayKey);
      const goal = getEffectiveStepsGoal(
        myProfile.goals,
        myLogs[todayKey],
        extraFine
      );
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
  }, [user, myProfile, fines, todayKey, myLogs]);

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

  const myActivePause = useMemo(
    () => getPauseForDate(myProfile?.pausePeriods, activeDayKey),
    [myProfile?.pausePeriods, activeDayKey]
  );
  const myTodayPause = useMemo(
    () => getPauseForDate(myProfile?.pausePeriods, todayKey),
    [myProfile?.pausePeriods, todayKey]
  );
  const partnerActivePause = useMemo(
    () => getPauseForDate(partnerProfile?.pausePeriods, activeDayKey),
    [partnerProfile?.pausePeriods, activeDayKey]
  );

  const myActiveFineSteps = useMemo(
    () => getFineStepsForUserOnDate(fines, user?.uid, activeDayKey),
    [fines, user?.uid, activeDayKey]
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
    repairs,
    pauseInfo: myActivePause,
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
      repairs,
      pauseInfo: partnerActivePause,
    }
  );

  // Check-in Nocturno por Pulsación Sincronizada: pareja ya hizo check-in en hora y yo aún no
  const showSyncGoodnightCard = useMemo(() => {
    if (!partnerProfile || activeLog.sleep?.checkedInAt) return false;
    const pTime = partnerActiveLog.sleep?.checkedInAt;
    if (!pTime) return false;
    return isTimeBeforeOrEqualTarget(
      pTime,
      partnerGoals.sleepBedtime || '23:30'
    );
  }, [
    partnerProfile,
    activeLog.sleep?.checkedInAt,
    partnerActiveLog.sleep?.checkedInAt,
    partnerGoals.sleepBedtime,
  ]);

  // Banner Matinal de Sincronía de Sueño: ambos registraron sueño óptimo la noche anterior
  const morningSleepSyncInfo = useMemo(() => {
    if (!partnerProfile || !prevNightKey) return null;
    const myPrevLog = myLogs[prevNightKey];
    const partnerPrevLog = partnerLogs[prevNightKey];
    if (!myPrevLog || !partnerPrevLog) return null;

    const mySleepOk = isHabitDone('sleep', myPrevLog, myGoals, 0);
    const partnerSleepOk = isHabitDone(
      'sleep',
      partnerPrevLog,
      partnerGoals,
      0
    );
    if (!mySleepOk || !partnerSleepOk) return null;

    const myH = Number(myPrevLog.sleep?.hours) || 0;
    const pH = Number(partnerPrevLog.sleep?.hours) || 0;
    let avgHoursLabel = '';
    if (myH > 0 && pH > 0) {
      avgHoursLabel = formatSleepDuration((myH + pH) / 2);
    } else if (myH > 0) {
      avgHoursLabel = formatSleepDuration(myH);
    } else if (pH > 0) {
      avgHoursLabel = formatSleepDuration(pH);
    }

    return {
      key: `${activeDayKey}_${prevNightKey}`,
      avgHoursLabel,
    };
  }, [
    partnerProfile,
    prevNightKey,
    activeDayKey,
    myLogs,
    partnerLogs,
    myGoals,
    partnerGoals,
  ]);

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

  const activeIncomingRepairs = useMemo(() => {
    if (!user) return [];
    return repairs.filter(
      (r) =>
        r.targetUid === user.uid &&
        !r.completed &&
        r.targetDate === activeDayKey
    );
  }, [repairs, user, activeDayKey]);

  const pendingTodayHabits = useMemo(() => {
    if (!user) return [];
    if (myTodayPause || myLogs[todayKey]?.restDay) return [];
    return getPendingHabitsForDay(
      myLogs[todayKey] || {},
      myLogs,
      myCustomHabits,
      myGoals,
      todayKey,
      fines,
      user.uid
    );
  }, [user, myTodayPause, myLogs, todayKey, myCustomHabits, myGoals, fines]);

  const isAfter2130 = useMemo(() => {
    const dt = new Date(nowTick);
    const h = dt.getHours();
    const m = dt.getMinutes();
    return h > 21 || (h === 21 && m >= 30);
  }, [nowTick]);

  const showSoft2130Reminder = Boolean(
    user &&
      myGoals.softReminder2130 !== false &&
      isAfter2130 &&
      pendingTodayHabits.length > 0 &&
      dismissedReminderDate !== todayKey
  );

  useEffect(() => {
    if (!showSoft2130Reminder || !user) return;
    const storageKey = `hd_soft_2130_notified_${user.uid}_${todayKey}`;
    if (localStorage.getItem(storageKey)) return;
    localStorage.setItem(storageKey, '1');

    const names = pendingTodayHabits.map((h) => h.title).join(', ');
    const bodyText = `Aún te quedan por registrar hoy: ${names} 🌙`;

    if (myProfile?.pushSubscription?.endpoint) {
      sendPushNotification({
        subscription: myProfile.pushSubscription,
        title: 'HealthDuo · Recordatorio suave 🌙',
        body: bodyText,
        url: '/',
      });
    } else if (
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification('HealthDuo · Recordatorio suave 🌙', {
          body: bodyText,
        });
      } catch {
        // Ignore
      }
    }
  }, [
    showSoft2130Reminder,
    user,
    todayKey,
    pendingTodayHabits,
    myProfile?.pushSubscription,
  ]);

  const isMondayToday = Boolean(currentWeekId && todayKey === currentWeekId);

  useEffect(() => {
    if (!user || !myProfile || !currentWeekId) return;
    if (todayKey > currentWeekId && myProfile.goalsLockedWeekId !== currentWeekId) {
      updateDoc(doc(db, 'users', user.uid), {
        goalsLockedWeekId: currentWeekId,
        goalsAutoLockedWeekId: currentWeekId,
      }).catch(() => {});
    }
  }, [user, myProfile, currentWeekId, todayKey]);

  const showMondayGoalsReminder = Boolean(
    user &&
      myProfile &&
      isMondayToday &&
      myProfile.goalsLockedWeekId !== currentWeekId &&
      dismissedMondayGoalsWeek !== currentWeekId
  );

  useEffect(() => {
    if (!showMondayGoalsReminder || !user || !currentWeekId) return;
    const storageKey = `hd_monday_goals_reminded_${user.uid}_${currentWeekId}`;
    if (localStorage.getItem(storageKey)) return;
    localStorage.setItem(storageKey, '1');

    const titleText = 'HealthDuo · Objetivos de la semana 📅';
    const bodyText =
      'Hoy es lunes: revisa y bloquea tus objetivos. Si no los cambias hoy, se fijarán automáticamente con los de la semana anterior.';

    if (myProfile?.pushSubscription?.endpoint) {
      sendPushNotification({
        subscription: myProfile.pushSubscription,
        title: titleText,
        body: bodyText,
        url: '/',
      });
    } else if (
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(titleText, { body: bodyText });
      } catch {
        // Ignore
      }
    }
  }, [showMondayGoalsReminder, user, currentWeekId, myProfile?.pushSubscription]);

  const wrappedData = useMemo(() => {
    if (!partnerProfile || !user) return null;
    const now = new Date();
    const dow = now.getDay();
    const targetKeys =
      dow === 0 ? getWeekKeysForDate(todayKey) : getPreviousWeekKeys(todayKey);

    let mySum = 0;
    let myCount = 0;
    let partnerSum = 0;
    let partnerCount = 0;
    let totalSlips = 0;

    for (const k of targetKeys) {
      const mPause = getPauseForDate(myProfile?.pausePeriods, k);
      const pPause = getPauseForDate(partnerProfile?.pausePeriods, k);

      const mRes = calculateDayScore(myLogs[k], myCustomHabits, myGoals, {
        allLogs: myLogs,
        dateKey: k,
        fines,
        uid: user.uid,
        partnerLog: partnerLogs[k],
        partnerGoals,
        flashChallenges,
        repairs,
        pauseInfo: mPause,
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
          repairs,
          pauseInfo: pPause,
        }
      );
      if (!mPause) {
        mySum += mRes.score;
        myCount += 1;
      }
      if (!pPause) {
        partnerSum += pRes.score;
        partnerCount += 1;
      }
      totalSlips +=
        (myLogs[k]?.eat?.slips?.length || 0) +
        (partnerLogs[k]?.eat?.slips?.length || 0);
    }

    const myAvg = myCount > 0 ? mySum / myCount : 0;
    const partnerAvg = partnerCount > 0 ? partnerSum / partnerCount : 0;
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
    repairs,
    partnerUid,
    myProfile?.firstName,
    myProfile?.pausePeriods,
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

  const handleSetRecoveryMode = async (enabled) => {
    if (!user) return;
    await setDoc(
      doc(db, 'users', user.uid, 'dailyLogs', activeDayKey),
      {
        date: activeDayKey,
        recoveryMode: Boolean(enabled),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    showToast(
      enabled
        ? 'Refugio suave activado (-25% pasos y movimiento suave) 🛡️'
        : 'Modo normal restaurado'
    );
  };

  const handleSendCareGesture = async (gesture) => {
    if (!couple?.id || !user || !gesture) return;
    await pushNotification(gesture.message, 'care');
    showToast(`Gesto de cuidado enviado (${gesture.emoji}) 🤍`);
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

    if ((moodId === 'awful' || moodId === 'bad') && !activeLog.recoveryMode) {
      setRecoveryPrompt({
        reasonLabel: moodId === 'awful' ? 'ánimo "Fatal"' : 'ánimo "Mal"',
      });
      setActiveModal('recoveryPrompt');
    }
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
    if (next) {
      if (!editingYesterday) {
        await pushNotification('ha marcado semana de menstruación 🌸', 'habit', {
          habitKey: 'period',
        });
      }
      showToast('Semana de regla marcada 🌸');
      if (!activeLog.recoveryMode) {
        setRecoveryPrompt({ reasonLabel: 'Semana de regla 🌸' });
        setActiveModal('recoveryPrompt');
      }
    } else {
      await removeHabitNotification('period');
      showToast('Semana de regla desmarcada');
    }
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
      scratchedAt: null,
      completed: false,
      createdAt: serverTimestamp(),
    });
    await pushNotification(
      'te ha enviado un reto sorpresa para rascar (+1 pt) 🎟️⚡',
      'flash'
    );
    showToast('¡Reto sorpresa enviado! ⚡');
  };

  const handleScratchFlashChallenge = async (challenge) => {
    if (!couple?.id || !user || challenge.scratchedAt) return;
    const now = Date.now();
    await updateDoc(
      doc(db, 'couples', couple.id, 'flashChallenges', challenge.id),
      {
        scratchedAt: now,
        expiresAt: now + TWENTY_FOUR_HOURS_MS,
      }
    ).catch(() => {});
    showToast('¡Reto descubierto! Tienes 24h para cumplirlo ⚡');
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
        ...(!currentlyRest ? {} : { restStamp: '' }),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    if (!currentlyRest) {
      await pushNotification(
        `ha activado su Pasaporte de Día Libre (${activeDayLabel}) 🏖️`,
        'rest',
        { habitKey: 'rest' }
      );
      showToast('Pasaporte de Día Libre activado 🏖️');
    } else {
      await removeHabitNotification('rest');
      showToast('Día libre desactivado');
    }
  };

  const handleSelectRestStamp = async (stamp) => {
    if (!user || !activeLog.restDay) return;
    const nextStamp = activeLog.restStamp === stamp.label ? '' : stamp.label;
    await setDoc(
      doc(db, 'users', user.uid, 'dailyLogs', activeDayKey),
      {
        date: activeDayKey,
        restStamp: nextStamp,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    if (nextStamp) {
      await removeHabitNotification('rest');
      await pushNotification(
        `selló su Día Libre como «${stamp.emoji} ${stamp.label}» (${activeDayLabel})`,
        'rest',
        { habitKey: 'rest' }
      );
      showToast(`Sello «${stamp.emoji} ${stamp.label}» estampado`);
    }
  };

  const handleSavePause = async ({ startDate, endDate, reason, emoji }) => {
    if (!user) return;
    const existing = Array.isArray(myProfile?.pausePeriods)
      ? myProfile.pausePeriods
      : [];
    const newPause = {
      id: `pause_${Date.now()}`,
      startDate,
      endDate,
      reason,
      emoji,
    };
    const updated = [newPause, ...existing].slice(0, 15);
    await updateDoc(doc(db, 'users', user.uid), {
      pausePeriods: updated,
    });
    await pushNotification(
      `ha activado Refugio (${emoji} ${reason}, del ${formatShortDate(startDate)} al ${formatShortDate(endDate)}) 🛡️`,
      'rest'
    );
    showToast(`Refugio activado (${emoji} ${reason}) 🛡️`);
  };

  const handleEndPause = async (pauseId) => {
    if (!user) return;
    const existing = Array.isArray(myProfile?.pausePeriods)
      ? myProfile.pausePeriods
      : [];
    const updated = existing
      .map((p) => {
        if (p.id !== pauseId) return p;
        if (p.startDate >= todayKey) return null;
        return { ...p, endDate: yesterdayKey };
      })
      .filter(Boolean);

    await updateDoc(doc(db, 'users', user.uid), {
      pausePeriods: updated,
    });
    showToast('Pausa finalizada · ¡de vuelta a la rutina! 🚀');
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

  const handleSaveToJarAndNewBet = async ({
    savePrize,
    nextBet,
    unlockVoucher,
    voucherTitle,
  }) => {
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

    const currentVouchers = Array.isArray(couple.rewardVouchers)
      ? [...couple.rewardVouchers]
      : [];
    if (unlockVoucher && wrappedData) {
      const alreadyExists = currentVouchers.some(
        (v) => v.weekId === wrappedData.weekId
      );
      if (!alreadyExists) {
        currentVouchers.unshift({
          id: `voucher_${Date.now()}`,
          weekId: wrappedData.weekId,
          weekLabel: wrappedData.rangeLabel,
          title: voucherTitle || REWARD_VOUCHER_PRESETS[0],
          myAvg: wrappedData.myAvg,
          partnerAvg: wrappedData.partnerAvg,
          redeemed: false,
          createdAtMs: Date.now(),
        });
      }
    }

    const updatePayload = {
      betJar: currentJar,
      rewardVouchers: currentVouchers,
    };
    if (!isWeeklyBetLocked) {
      updatePayload.weeklyBet = nextBet;
      updatePayload.weeklyBetWeekId = currentWeekId;
      updatePayload.weeklyBetAcceptedBy = nextBet ? [user.uid] : [];
      updatePayload.weeklyBetUpdatedAt = serverTimestamp();
    }

    await updateDoc(doc(db, 'couples', couple.id), updatePayload);
    if (unlockVoucher) {
      await pushNotification(
        `¡habéis desbloqueado un Vale de Recompensa Semanal (> 8,5): "${voucherTitle}" 🎟️✨!`,
        'cheer'
      );
    } else if (!isWeeklyBetLocked && nextBet) {
      await pushNotification(
        `ha propuesto el reto de la nueva semana: "${nextBet}" 🏆`,
        'cheer'
      );
    }
    showToast(
      unlockVoucher
        ? '¡Vale de Recompensa desbloqueado! 🎟️'
        : isWeeklyBetLocked
        ? 'Guardado en RETOS por cumplir ✓'
        : '¡Nueva semana iniciada! 🚀'
    );
  };

  const handleToggleVoucherRedeemed = async (voucherId) => {
    if (!couple?.id || !user) return;
    const currentVouchers = Array.isArray(couple.rewardVouchers)
      ? [...couple.rewardVouchers]
      : [];
    const target = currentVouchers.find((v) => v.id === voucherId);
    if (!target) return;

    const nextRedeemed = !target.redeemed;
    const updated = currentVouchers.map((v) =>
      v.id === voucherId ? { ...v, redeemed: nextRedeemed } : v
    );
    await updateDoc(doc(db, 'couples', couple.id), {
      rewardVouchers: updated,
    });
    if (nextRedeemed) {
      await pushNotification(
        `ha canjeado el vale «${target.title}» 🎟️💚`,
        'cheer'
      );
      showToast('¡Vale marcado como canjeado! 🎟️');
    } else {
      showToast('Vale reactivado');
    }
  };

  const handleUpdateVoucherTitle = async (voucherId, newTitle) => {
    if (!couple?.id || !user) return;
    const currentVouchers = Array.isArray(couple.rewardVouchers)
      ? [...couple.rewardVouchers]
      : [];
    const updated = currentVouchers.map((v) =>
      v.id === voucherId ? { ...v, title: newTitle } : v
    );
    await updateDoc(doc(db, 'couples', couple.id), {
      rewardVouchers: updated,
    });
    showToast('Vale actualizado ✓');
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

  const handleResolveSlip = async (notif, action) => {
    if (!couple?.id || !user || !myProfile) return;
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

    const level = action === 'fine2' ? 2 : 1;
    const fineSteps = level === 2 ? 3000 : 1500;
    const targetDate = getTodayKey();
    const whenLabel = 'hoy';

    await updateDoc(doc(db, 'couples', couple.id, 'notifications', notif.id), {
      resolution: {
        type: 'fine',
        level,
        byName,
        steps: fineSteps,
        targetDate,
        whenLabel,
        at: Date.now(),
      },
    });

    await addDoc(collection(db, 'couples', couple.id, 'fines'), {
      date: targetDate,
      targetUid: notif.senderUid,
      steps: fineSteps,
      level,
      byUid: user.uid,
      byName,
      createdAt: serverTimestamp(),
    });

    await pushNotification(
      `te ha puesto una Multa Nivel ${level} (+${fineSteps.toLocaleString('es-ES')} pasos para ${whenLabel}) por el pecado 🚩👟`,
      'fine'
    );
    showToast(
      `Multa Nivel ${level} (+${fineSteps.toLocaleString('es-ES')} pasos para ${whenLabel}) aplicada 🚩`
    );
  };

  const handleCancelOwnSlip = async (notif) => {
    if (!couple?.id || !user || notif.senderUid !== user.uid || notif.resolution) {
      return;
    }
    await deleteDoc(doc(db, 'couples', couple.id, 'notifications', notif.id)).catch(
      () => {}
    );
    const targetDate = notif.dateKey || activeDayKey;
    const logForDate = myLogs[targetDate];
    if (logForDate?.eat?.slips?.length) {
      const idx = logForDate.eat.slips.findIndex(
        (s) =>
          s.text === notif.slipText &&
          (!notif.slipTime || s.time === notif.slipTime)
      );
      if (idx >= 0) {
        const nextSlips = logForDate.eat.slips.filter((_, i) => i !== idx);
        await setDoc(
          doc(db, 'users', user.uid, 'dailyLogs', targetDate),
          {
            date: targetDate,
            eat: {
              ...logForDate.eat,
              slips: nextSlips,
            },
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => {});
      }
    }
    showToast('Confesión retirada');
  };

  const handleOpenRepairModal = (notif) => {
    setRepairTargetNotif(notif);
    setActiveModal('repair');
  };

  const handleConfirmRepair = async (notif, habitTitle, when = 'today') => {
    if (!couple?.id || !user || !myProfile) return;
    const byName = myProfile.firstName || 'Tu pareja';
    const currentTodayKey = getTodayKey();
    const targetDate =
      when === 'today' ? currentTodayKey : getTomorrowKey(currentTodayKey);
    const whenLabel = when === 'today' ? 'hoy' : 'mañana';

    await updateDoc(doc(db, 'couples', couple.id, 'notifications', notif.id), {
      resolution: {
        type: 'repair',
        byName,
        habitTitle,
        targetDate,
        whenLabel,
        completed: false,
        at: Date.now(),
      },
    });

    await addDoc(collection(db, 'couples', couple.id, 'repairs'), {
      notifId: notif.id,
      senderUid: user.uid,
      byName,
      targetUid: notif.senderUid,
      habitTitle,
      targetDate,
      whenLabel,
      completed: false,
      createdAt: serverTimestamp(),
    });

    await pushNotification(
      `te ha propuesto una reparación positiva para ${whenLabel}: "${habitTitle}" 🌱✨`,
      'repair'
    );
    showToast(`Reparación positiva propuesta para ${whenLabel} 🌱`);
  };

  const handleCompleteRepair = async (repair) => {
    if (!couple?.id || !user) return;
    await updateDoc(doc(db, 'couples', couple.id, 'repairs', repair.id), {
      completed: true,
      completedDateKey: activeDayKey,
      completedAt: serverTimestamp(),
    });

    if (repair.notifId) {
      await updateDoc(
        doc(db, 'couples', couple.id, 'notifications', repair.notifId),
        {
          'resolution.completed': true,
        }
      ).catch(() => {});
    }

    await pushNotification(
      `¡ha completado su reparación positiva "${repair.habitTitle}" (+0.5 pt)! 🌱💚`,
      'repair'
    );
    showToast('¡Reparación positiva cumplida! +0.5 pt 🌱');
  };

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
        weeklyBetWeekId: currentWeekId,
        weeklyBetAcceptedBy: [],
        betJar: [],
        rewardVouchers: [],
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
    const isGoalsLocked = Boolean(
      currentWeekId &&
        (myProfile?.goalsLockedWeekId === currentWeekId ||
          todayKey > currentWeekId)
    );
    if (isGoalsLocked) {
      await updateDoc(doc(db, 'users', user.uid), {
        'goals.showPeriodTracker': Boolean(newGoals.showPeriodTracker),
        'goals.softReminder2130': newGoals.softReminder2130 !== false,
      });
      showToast('Preferencia actualizada ✓');
      return;
    }
    await updateDoc(doc(db, 'users', user.uid), { goals: newGoals });
    showToast('Objetivos actualizados ✓');
  };

  const handleLockWeeklyGoals = async (goalsToLock) => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), {
      goals: goalsToLock || myGoals,
      goalsLockedWeekId: currentWeekId,
      goalsAutoLockedWeekId: '',
    });
    showToast('Candado cerrado · Objetivos fijados esta semana 🔒');
  };

  const handleSaveChartColor = async (colorId) => {
    if (!user) return;
    if (partnerProfile?.chartColor === colorId) {
      showToast('Ese color ya lo lleva tu pareja');
      return;
    }
    await updateDoc(doc(db, 'users', user.uid), { chartColor: colorId });
    const chosen = getPlayerColor(colorId);
    if (chosen) {
      showToast(`Color en gráficas: ${chosen.name}`);
    }
  };

  const handleSaveAvatar = async (avatarObj) => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), { avatar: avatarObj });
    showToast('Avatar actualizado ✓');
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

  const handleToggleCustomHabit = async (habit, forceDone = null) => {
    const current = Boolean(activeLog.custom?.[habit.id]);
    const nextDone = typeof forceDone === 'boolean' ? forceDone : !current;
    if (nextDone === current) return;
    const nextCustom = { ...(activeLog.custom || {}), [habit.id]: nextDone };
    const hKey = `custom_${habit.id}`;

    if (nextDone) {
      await updateDayField(
        'custom',
        nextCustom,
        `ha completado "${habit.title}" ✨`,
        null,
        'habit',
        { habitKey: hKey }
      );
    } else {
      await updateDayField('custom', nextCustom, null, null, 'habit', {
        habitKey: hKey,
      });
      await removeHabitNotification(hKey, habit.title);
      showToast(`"${habit.title}" desmarcado`);
    }
  };

  const handleSwipeCompleteBinary = async (habitId) => {
    if (habitId === 'sport') {
      const isRec = Boolean(activeLog.recoveryMode);
      const sportType = isRec ? 'Paseo suave' : 'Deporte';
      const sportMins = isRec ? 20 : 45;
      await updateDayField(
        'sport',
        { done: true, type: sportType, minutes: sportMins },
        `ha hecho deporte: ${sportType} (${sportMins} min) 💪`,
        null,
        'habit'
      );
      return;
    }
    if (habitId === 'screen') {
      const limitH = myGoals?.screenLimitHours ?? 4;
      await updateDayField(
        'screen',
        { done: true, hours: activeLog.screen?.hours ?? null },
        `ha respetado su límite de pantalla (≤ ${limitH}h) 📵`,
        null,
        'habit'
      );
    }
  };

  const handleDeleteCustomHabit = async (habit, e) => {
    e.stopPropagation();
    if (!user) return;
    if (habit.shared && couple?.id) {
      await deleteDoc(doc(db, 'couples', couple.id, 'sharedHabits', habit.id));
    } else {
      await deleteDoc(doc(db, 'users', user.uid, 'customHabits', habit.id));
    }
    await removeHabitNotification(`custom_${habit.id}`, habit.title);
    showToast('Hábito eliminado');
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

  const getCoreStatusText = (id) => {
    if (id === 'eat') {
      const slips = activeLog.eat?.slips?.length || 0;
      const base = `${myEatProg.count}/${myEatProg.total} comidas${myEatProg.isComplete ? ' ✓' : ''}`;
      return slips ? `${base} · ${slips} 🍪` : base;
    }
    if (id === 'sport') {
      if (activeLog.sport?.done)
        return `${activeLog.sport.type} · ${activeLog.sport.minutes}m ✓`;
      return activeLog.recoveryMode ? 'Paseo / estiramiento 🌿' : 'Desliza → o toca';
    }
    if (id === 'steps') {
      const prog = getStepsProgress(activeLog, myGoals, myActiveFineSteps);
      if (prog.isComplete) {
        return `${prog.count.toLocaleString('es-ES')} / ${prog.goal.toLocaleString('es-ES')} ✓`;
      }
      if (prog.count > 0) {
        return `${prog.count.toLocaleString('es-ES')} / ${prog.goal.toLocaleString('es-ES')} (${prog.percent}%)`;
      }
      return `0 / ${prog.goal.toLocaleString('es-ES')}`;
    }
    if (id === 'screen') {
      if (activeLog.screen?.done) return `≤ ${myGoals.screenLimitHours}h cumplido ✓`;
      if (activeLog.screen?.hours) return `${activeLog.screen.hours}h`;
      return `Máx. ${myGoals.screenLimitHours}h · desliza →`;
    }
    if (id === 'sleep') {
      const prog = getSleepProgress(activeLog, myGoals);
      if (activeLog.sleep?.done) {
        if (activeLog.sleep?.hours > 0) {
          return `${formatSleepDuration(activeLog.sleep.hours)} dormidas ✓`;
        }
        if (activeLog.sleep?.checkedInAt) {
          return `Dormir ${activeLog.sleep.checkedInAt} ✓`;
        }
        return 'Cumplido ✓';
      }
      if (activeLog.sleep?.hours > 0) {
        return `${formatSleepDuration(activeLog.sleep.hours)} / ${myGoals.sleepHoursGoal || 8}h (${prog.percent}%)`;
      }
      if (activeLog.sleep?.checkedInAt) {
        return `Dormir ${activeLog.sleep.checkedInAt}`;
      }
      return `Meta ${myGoals.sleepBedtime} · ${myGoals.sleepHoursGoal || 8}h`;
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
            {/* Banner Matinal de Sincronía de Sueño (cielo #DCE4EC) */}
            {morningSleepSyncInfo &&
              dismissedSleepSyncBannerKey !== morningSleepSyncInfo.key && (
                <div className="bg-[#DCE4EC]/85 border border-[#B8CCE0] rounded-3xl px-4 py-3 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-lg leading-none shrink-0">☁️🌙</span>
                    <p className="text-xs text-[#233E59] leading-snug">
                      <strong>Sincronía de sueño anoche:</strong>{' '}
                      {morningSleepSyncInfo.avgHoursLabel ? (
                        <>
                          media de{' '}
                          <strong>{morningSleepSyncInfo.avgHoursLabel}</strong>{' '}
                          dormidas en equipo con {partnerProfile.firstName}.
                        </>
                      ) : (
                        <>
                          ambos cumplisteis vuestro descanso óptimo con{' '}
                          {partnerProfile.firstName}.
                        </>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDismissedSleepSyncBannerKey(morningSleepSyncInfo.key)
                    }
                    className="w-7 h-7 rounded-full bg-white/75 flex items-center justify-center text-[#233E59] shrink-0"
                    aria-label="Cerrar banner de sueño"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

            {/* Recordatorio de lunes para revisar y bloquear objetivos semanales */}
            {showMondayGoalsReminder && !editingYesterday && (
              <div className="bg-[#FAF0C8]/95 border border-[#E2CA6E] rounded-3xl p-4 space-y-2.5 shadow-[0_4px_16px_rgba(142,115,36,0.08)]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E5611] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      Lunes · Objetivos de la semana
                    </p>
                    <p className="text-xs text-[#3E3B35] mt-1 leading-snug">
                      Revisa y fija tus objetivos hoy. Si no los cambias, mañana se bloquearán automáticamente con los de la semana anterior.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDismissedMondayGoalsWeek(currentWeekId)}
                    className="w-7 h-7 rounded-full bg-white/75 flex items-center justify-center text-[#6E5611] shrink-0"
                    aria-label="Cerrar recordatorio de lunes"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('profile')}
                    className="py-2 px-3 rounded-2xl bg-white border border-[#DFC76C] text-[#1F201D] text-xs font-extrabold active:scale-95 transition-transform"
                  >
                    Revisar objetivos
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLockWeeklyGoals(myGoals)}
                    className="py-2 px-3 rounded-2xl bg-[#1F201D] text-white text-xs font-extrabold active:scale-95 transition-transform"
                  >
                    Bloquear ya 🔒
                  </button>
                </div>
              </div>
            )}

            {/* Recordatorio suave a las 21:30 si quedan hábitos sin registrar */}
            {showSoft2130Reminder && !editingYesterday && (
              <div className="bg-[#FAF0C8]/90 border border-[#E7D382] rounded-3xl p-3.5 flex items-start justify-between gap-2.5 shadow-[0_4px_16px_rgba(142,115,36,0.08)]">
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold text-[#6E5611] flex items-center gap-1.5">
                    🌙 Recordatorio suave (21:30)
                  </p>
                  <p className="text-xs text-[#3E3B35] mt-0.5 leading-snug">
                    Aún te quedan por registrar:{' '}
                    <strong className="text-[#1F201D]">
                      {pendingTodayHabits.map((h) => h.title).join(', ')}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedReminderDate(todayKey)}
                  className="w-7 h-7 rounded-full bg-white/75 flex items-center justify-center text-[#6E5611] shrink-0"
                  aria-label="Cerrar recordatorio"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Banner de Refugio / Modo Pausa activo */}
            {myActivePause && (
              <div className="bg-[#DCE4EC]/85 border border-[#B8CCE0] rounded-3xl p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3B5672] flex items-center gap-1.5">
                    <PauseCircle className="w-3.5 h-3.5" />
                    Refugio activo · {myActivePause.emoji}{' '}
                    {myActivePause.reason}
                  </p>
                  <p className="text-xs text-[#1F201D] mt-0.5">
                    Hasta el{' '}
                    <strong className="capitalize">
                      {formatShortDate(myActivePause.endDate)}
                    </strong>{' '}
                    · Tus medias están protegidas
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal('pause')}
                  className="px-3 py-1.5 rounded-2xl bg-white text-[#1F201D] border border-[#CBD8E4] text-[11px] font-bold shrink-0"
                >
                  Gestionar
                </button>
              </div>
            )}

            {/* Pasaporte de Día Libre con sellos rápidos */}
            {activeLog.restDay && (
              <div className="bg-gradient-to-r from-[#DCE4EC]/90 via-[#FAF7F2] to-[#F6E6A8]/90 border border-[#C3D3E2] rounded-[28px] p-4 space-y-2.5 shadow-[0_4px_18px_rgba(31,32,29,0.04)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-2xl bg-white/85 flex items-center justify-center text-[#3B5672]">
                      <Stamp className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-[#1F201D]">
                        Pasaporte de Día Libre 🏖️
                      </p>
                      <p className="text-[10px] font-semibold text-[#524E47]">
                        Elige un sello rápido para estampar tu día
                      </p>
                    </div>
                  </div>
                  {activeLog.restStamp && (
                    <span className="font-mono text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-[#1F201D] text-[#F6E6A8] -rotate-2">
                      {activeLog.restStamp.toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {REST_DAY_STAMPS.map((s) => {
                    const active = activeLog.restStamp === s.label;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectRestStamp(s)}
                        className={`py-2 px-2 rounded-2xl text-[11px] font-extrabold flex items-center justify-center gap-1 border transition-all active:scale-95 ${
                          active
                            ? 'bg-[#1F201D] text-white border-[#1F201D]'
                            : 'bg-white/85 text-[#1F201D] border-[#D8D1C5]'
                        }`}
                      >
                        <span>{s.emoji}</span>
                        <span className="truncate">{s.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Check-in Nocturno por Pulsación Sincronizada (2 segundos) */}
            {showSyncGoodnightCard && (
              <SyncGoodnightHoldCard
                partnerName={partnerProfile.firstName}
                partnerTime={partnerActiveLog.sleep.checkedInAt}
                onConfirmSyncGoodnight={() => {
                  const nowHHMM = new Date().toLocaleTimeString('es-ES', {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  handleGoodnightCheckIn(nowHHMM);
                }}
              />
            )}

            {/* Tarjetas destacadas de Juicio pendiente tipo Ticket Editorial */}
            {pendingSlips.map((slipNotif) => {
              const slipTimeStr =
                slipNotif.slipTime ||
                new Date(
                  slipNotif._tsMs || slipNotif.createdAtMs || Date.now()
                ).toLocaleTimeString('es-ES', {
                  hour: '2-digit',
                  minute: '2-digit',
                });
              const isFromYesterday =
                slipNotif.dateKey && slipNotif.dateKey !== todayKey;

              return (
                <div
                  key={slipNotif.id}
                  className="bg-[#FAF7F2] border-2 border-dashed border-[#D8C7BC] rounded-[28px] p-4 shadow-[0_6px_24px_rgba(31,32,29,0.05)] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#E2D6CE] pb-2">
                    <span className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#8A4422]">
                      ⚖️ TICKET DE JUICIO · {slipNotif.senderName}
                    </span>
                    <span className="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#F2DDD0]/70 text-[#6E361B] inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {isFromYesterday ? `ayer · ${slipTimeStr}` : slipTimeStr} ·{' '}
                      {formatHoursRemaining(slipNotif.expiresAt)}
                    </span>
                  </div>

                  <p className="font-mono text-xs font-bold text-[#1F201D] leading-snug">
                    🍪{' '}
                    {slipNotif.slipText
                      ? `"${slipNotif.slipText}"`
                      : slipNotif.message}
                  </p>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleResolveSlip(slipNotif, 'forgive')}
                      className="py-2 px-2 rounded-2xl bg-[#DCE4EC]/85 border border-[#B8CCE0] text-[#1F201D] text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#3B5672] shrink-0" />
                      <span>Perdonar 😇</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenRepairModal(slipNotif)}
                      className="py-2 px-2 rounded-2xl bg-[#DCE5D8] border border-[#B5CCB0] text-[#1F201D] text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
                    >
                      <Sprout className="w-3.5 h-3.5 text-[#3D6A37] shrink-0" />
                      <span>Reparación 🌱</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleResolveSlip(slipNotif, 'fine1')}
                      className="py-2 px-2 rounded-2xl bg-[#F2DDD0] border border-[#E2BCA6] text-[#1F201D] text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
                    >
                      <span>Nivel 1</span>
                      <span className="text-[10px] font-extrabold text-[#8A4422]">
                        +1.500 🚩
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleResolveSlip(slipNotif, 'fine2')}
                      className="py-2 px-2 rounded-2xl bg-[#1F201D] text-white text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition-transform"
                    >
                      <AlertTriangle className="w-3 h-3 text-[#F6E6A8] shrink-0" />
                      <span>Nivel 2</span>
                      <span className="text-[10px] font-bold text-[#F2DDD0]">
                        +3.000 🚩🚩
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Reparaciones positivas pendientes para hoy/ayer */}
            {activeIncomingRepairs.map((repair) => (
              <div
                key={repair.id}
                className="bg-[#DCE5D8]/85 border-2 border-[#A6C49F] rounded-[28px] p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#3D6A37] flex items-center gap-1">
                    <Sprout className="w-3.5 h-3.5" />
                    Reparación positiva de {repair.byName} (+0.5 pt)
                  </p>
                  <p className="text-sm font-extrabold text-[#1F201D] truncate mt-0.5">
                    {repair.habitTitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCompleteRepair(repair)}
                  className="px-3.5 py-2 rounded-2xl bg-[#1F201D] text-white text-xs font-bold shrink-0 active:scale-95 transition-transform"
                >
                  ¡Hecho! ✓
                </button>
              </div>
            ))}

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
              activePause={myActivePause}
              recoveryMode={Boolean(activeLog.recoveryMode)}
              bonusPoints={myScoreObj.bonusPoints}
              dayLabel={activeDayLabel}
              todayLog={activeLog}
              goals={myGoals}
              todayFineSteps={myActiveFineSteps}
              partnerProfile={partnerProfile}
              partnerName={partnerProfile?.firstName}
              partnerScore={partnerScoreObj.score}
              partnerBonusPoints={partnerScoreObj.bonusPoints}
              partnerIsRestDay={partnerScoreObj.isRestDay}
              partnerPause={partnerActivePause}
              partnerRecoveryMode={Boolean(partnerActiveLog.recoveryMode)}
              partnerMood={partnerActiveLog.mood}
              partnerPeriod={Boolean(partnerActiveLog.period)}
              weeklyBet={couple?.weeklyBet}
              isWeeklyBetLocked={isWeeklyBetLocked}
              onOpenBet={() => setTab('week')}
              onOpenPartnerRing={() => setActiveModal('partnerRing')}
              onSendCareGesture={handleSendCareGesture}
            />

            {/* Reto Flash 24h recibido con Efecto Rasca y Gana si aún no se ha descubierto */}
            {activeIncomingFlash && (
              <div className="relative bg-[#F6E6A8]/85 border border-[#DFC76C] rounded-3xl p-4 flex items-center justify-between gap-3 overflow-hidden min-h-[82px]">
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

                {!activeIncomingFlash.scratchedAt && (
                  <ScratchCardOverlay
                    label="Rasca para descubrir el reto"
                    onReveal={() =>
                      handleScratchFlashChallenge(activeIncomingFlash)
                    }
                  />
                )}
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
                  {activeOutgoingFlash.scratchedAt
                    ? formatHoursRemaining(activeOutgoingFlash.expiresAt)
                    : 'Sin rascar'}
                </span>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between px-1 mb-2.5 gap-2">
                <h2 className="text-sm font-extrabold text-[#1F201D]">
                  Hábitos de {activeDayLabel}
                </h2>
                <div className="flex items-center gap-1.5 shrink-0">
                  {activeLog.recoveryMode && (
                    <button
                      type="button"
                      onClick={() => handleSetRecoveryMode(false)}
                      title="Pulsa para desactivar Refugio suave"
                      className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#DCE4EC] text-[#2B4764]"
                    >
                      🛡️ Refugio ✓
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveModal('pause')}
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 transition-all ${
                      myActivePause
                        ? 'bg-[#DCE4EC] text-[#3B5672]'
                        : 'bg-white border border-[#E6DFD3] text-[#5E5951]'
                    }`}
                  >
                    <PauseCircle className="w-3 h-3" />
                    {myActivePause ? 'En pausa' : 'Pausa'}
                  </button>
                </div>
              </div>

              {/* Bloque superior: Reto 24h grande a la izquierda + Regla y Día libre (1/semana) apilados a la derecha */}
              <div className="grid grid-cols-2 gap-2.5 mb-3 items-stretch">
                <button
                  type="button"
                  onClick={() => {
                    if (partnerProfile) {
                      setActiveModal('flash');
                    } else {
                      setTab('profile');
                    }
                  }}
                  className="w-full rounded-[22px] px-3.5 py-3 bg-[#F6E6A8]/90 hover:bg-[#F6E6A8] border border-[#E2CA6E] flex items-center gap-2.5 text-left active:scale-[0.98] transition-all shadow-[0_3px_12px_rgba(142,115,36,0.08)]"
                >
                  <div className="w-9 h-9 rounded-2xl bg-white/80 flex items-center justify-center shrink-0">
                    <Zap className="w-4 h-4 text-[#8E7324]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#1F201D] leading-tight">
                      Reto 24h
                    </p>
                    <p className="text-[10px] font-bold text-[#7A6017] truncate mt-0.5">
                      {partnerProfile
                        ? `A ${partnerProfile.firstName} · ${Math.max(
                            0,
                            2 - myFlashUsedThisWeek
                          )}/2`
                        : 'Enlaza pareja'}
                    </p>
                  </div>
                </button>

                <div className="flex flex-col justify-between gap-1.5">
                  {myGoals.showPeriodTracker !== false && (
                    <button
                      type="button"
                      onClick={handleTogglePeriod}
                      className={`w-full flex-1 py-1.5 px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all active:scale-[0.98] ${
                        activeLog.period
                          ? 'bg-[#EDD5E2] border-[#DFC0D1] text-[#7A395D]'
                          : 'bg-white border-[#E6DFD3] text-[#5E5951]'
                      }`}
                    >
                      <span>{activeLog.period ? 'Regla 🌸 ✓' : 'Regla 🌸'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleRestDay}
                    title="Máximo 1 día libre por semana"
                    className={`w-full flex-1 py-1.5 px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all active:scale-[0.98] ${
                      activeLog.restDay
                        ? 'bg-[#F6E6A8] border-[#DFC76C] text-[#6E5611]'
                        : restWeekStatus.used
                        ? 'bg-[#EFEAE0] border-[#E2DDD3] text-[#9A948A]'
                        : 'bg-white border-[#E6DFD3] text-[#5E5951]'
                    }`}
                  >
                    <Coffee className="w-3 h-3 shrink-0" />
                    <span>
                      {activeLog.restDay
                        ? 'Día libre ✓'
                        : restWeekStatus.used
                        ? 'Día libre (1/1)'
                        : 'Día libre'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Tarjetas Bento: Vasos Medidores (proporcionales) + Swipe iOS (binarios) */}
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

                  const isProportional =
                    habit.id === 'eat' ||
                    habit.id === 'steps' ||
                    habit.id === 'sleep';

                  if (isProportional) {
                    const stepsProg =
                      habit.id === 'steps'
                        ? getStepsProgress(activeLog, myGoals, myActiveFineSteps)
                        : null;
                    const sleepProg =
                      habit.id === 'sleep'
                        ? getSleepProgress(activeLog, myGoals)
                        : null;

                    const fillRatio =
                      habit.id === 'eat'
                        ? myEatProg.ratio
                        : habit.id === 'steps'
                        ? stepsProg.ratio
                        : sleepProg.ratio;
                    const fillPct = Math.min(100, Math.round(fillRatio * 100));
                    const hasFineSegment =
                      habit.id === 'steps' && myActiveFineSteps > 0;
                    const fineCleared = Boolean(
                      hasFineSegment && stepsProg?.isComplete
                    );

                    return (
                      <button
                        key={habit.id}
                        type="button"
                        onClick={() => setActiveModal(habit.id)}
                        className="text-left rounded-[26px] p-4 flex flex-col justify-between min-h-[164px] active:scale-[0.98] transition-transform relative overflow-hidden bg-white/95 border border-[#EDE7DC]"
                      >
                        {/* Vaso Medidor: relleno pastel desde abajo según % logrado */}
                        <div
                          className="pointer-events-none absolute inset-x-0 bottom-0"
                          style={{
                            height: `${fillPct}%`,
                            backgroundColor: habit.bg,
                            transition:
                              'height 600ms cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                        />

                        {/* Tramo extra de multa en Pasos: melocotón (#F2DDD0) con banderita -> salvia (#DCE5D8) al superarlo */}
                        {hasFineSegment && (
                          <div
                            className="pointer-events-none absolute inset-x-0 top-0 h-5 flex items-center justify-center text-[9px] font-extrabold transition-colors duration-500 border-b border-black/5"
                            style={{
                              backgroundColor: fineCleared
                                ? '#DCE5D8'
                                : '#F2DDD0',
                              color: fineCleared ? '#2F5329' : '#7D472D',
                            }}
                          >
                            🚩 +{myActiveFineSteps.toLocaleString('es-ES')}{' '}
                            {fineCleared ? '✓' : 'multa'}
                          </div>
                        )}

                        <div
                          className={`relative z-10 flex items-center justify-between w-full ${
                            hasFineSegment ? 'pt-2.5' : ''
                          }`}
                        >
                          <div
                            className="w-9 h-9 rounded-2xl flex items-center justify-center"
                            style={{ backgroundColor: habit.bg }}
                          >
                            <Icon
                              className="w-4 h-4"
                              style={{ color: habit.accent }}
                            />
                          </div>
                          <div className="flex items-center gap-1">
                            {weekProg.target < 7 && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white/80 text-[#1F201D]">
                                {weekProg.doneCount}/{weekProg.target}
                              </span>
                            )}
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                                done
                                  ? 'bg-[#1F201D] text-white'
                                  : 'bg-white/80 border border-black/5 text-[#1F201D]'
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

                        <div className="relative z-10 mt-3">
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
                                  title={
                                    m.optional
                                      ? `${m.label} (opcional)`
                                      : m.label
                                  }
                                  className={`w-5 h-5 rounded-full text-[9px] font-extrabold flex items-center justify-center transition-colors ${
                                    myEatProg.meals[m.id]
                                      ? 'bg-[#5B7A56] text-white'
                                      : m.optional
                                      ? 'bg-white/60 border border-dashed border-[#DFC76C] text-[#7A6017]'
                                      : 'bg-white/75 text-[#7A8A76]'
                                  }`}
                                >
                                  {m.short}
                                </span>
                              ))}
                            </div>
                          )}

                          {habit.id === 'steps' && activeLog.recoveryMode && (
                            <span className="inline-block mt-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white/80 text-[#2B4764]">
                              -25% Refugio 🛡️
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
                            <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80 text-[#1F201D]">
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
                  }

                  // Hábitos binarios todo-o-nada (Deporte, Límite de pantalla) con Swipe iOS
                  return (
                    <SwipeableBinaryCard
                      key={habit.id}
                      done={done}
                      bg={habit.bg}
                      onSwipeComplete={() => handleSwipeCompleteBinary(habit.id)}
                      onTap={() => setActiveModal(habit.id)}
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
                              <ChevronRight className="w-3.5 h-3.5" />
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
                    </SwipeableBinaryCard>
                  );
                })}

                {/* Hábitos personalizados binarios con Swipe iOS */}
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
                    <SwipeableBinaryCard
                      key={habit.id}
                      done={done}
                      bg={habit.bg || '#F6E6A8'}
                      onSwipeComplete={() => handleToggleCustomHabit(habit, true)}
                      onTap={() => handleToggleCustomHabit(habit)}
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
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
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
                            {done ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5" />
                            )}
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
                    </SwipeableBinaryCard>
                  );
                })}
              </div>
            </div>

            {/* Leyenda de cómo se evalúan los hábitos */}
            <div className="bg-white/85 rounded-[28px] p-4 border border-[#EDE7DC] space-y-2.5 text-[11px] text-[#524E47]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1F201D]">
                <Info className="w-3.5 h-3.5 text-[#5B7A56]" />
                <span>¿Cómo se evalúa tu Health Score?</span>
              </div>

              <div className="space-y-1.5 leading-relaxed">
                <p>
                  <strong className="text-[#1F201D]">📊 Vasos medidores proporcionales (hasta 1,0):</strong>{' '}
                  <strong>Comer bien</strong> (3 comidas principales = 100%, merienda satélite opcional),{' '}
                  <strong>Pasos</strong> (porcentaje sobre tu meta diaria + tramo extra si hay multa) y{' '}
                  <strong>Horario de sueño</strong> (porcentaje sobre tus horas objetivo, o 100% si haces check-in antes de tu hora).
                </p>
                <p>
                  <strong className="text-[#1F201D]">👉 Desliza → o toca (todo o nada · 1,0):</strong>{' '}
                  <strong>Deporte</strong>, <strong>Límite de pantalla</strong> y{' '}
                  <strong>hábitos personalizados</strong>. Si configuras menos de 7 días/semana, tus días de descanso no penalizan.
                </p>
                <p>
                  <strong className="text-[#1F201D]">✨ Sintonía, extras y refugio:</strong>{' '}
                  <strong>+0,5</strong> sueño sincronizado · <strong>+0,5</strong> reparación positiva ·{' '}
                  <strong>+1,0</strong> reto flash 24h · <em>Día libre</em> y <em>Refugio</em> protegen la media.
                </p>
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
            flashChallenges={flashChallenges}
            repairs={repairs}
            betJar={couple?.betJar || []}
            weeklyBet={couple?.weeklyBet || ''}
            weeklyBetAcceptedBy={weeklyBetAcceptedBy}
            isWeeklyBetLocked={isWeeklyBetLocked}
            todayKey={todayKey}
            onSaveWeeklyBet={handleSaveWeeklyBet}
            onAcceptWeeklyBet={handleAcceptWeeklyBet}
            onToggleChallengeDone={handleToggleChallengeDone}
            onSaveChartColor={handleSaveChartColor}
            onOpenWrapped={() => setActiveModal('wrapped')}
          />
        )}

        {tab === 'feed' && (
          <FeedView
            notifications={notifications}
            allSlips={allSlips}
            proofs={proofs}
            flashChallenges={flashChallenges}
            repairs={repairs}
            rewardVouchers={couple?.rewardVouchers || []}
            myUid={user.uid}
            partnerUid={partnerUid}
            myName={myProfile?.firstName || 'Tú'}
            partnerName={partnerProfile?.firstName || 'tu pareja'}
            myTodayLog={myLogs[todayKey] || {}}
            partnerTodayLog={partnerLogs[todayKey] || {}}
            myGoals={myGoals}
            partnerGoals={partnerGoals}
            onToggleReaction={handleToggleReaction}
            onResolveSlip={handleResolveSlip}
            onConfirmRepair={handleConfirmRepair}
            onCancelOwnSlip={handleCancelOwnSlip}
            onOpenRepair={handleOpenRepairModal}
            onScratchFlashChallenge={handleScratchFlashChallenge}
            onToggleVoucherRedeemed={handleToggleVoucherRedeemed}
            onUpdateVoucherTitle={handleUpdateVoucherTitle}
            onOpenPhoto={setViewerProof}
          />
        )}

        {tab === 'profile' && (
          <ProfileView
            myProfile={myProfile}
            partnerProfile={partnerProfile}
            myCustomHabits={myCustomHabits}
            rewardVouchers={couple?.rewardVouchers || []}
            shortcutToken={myProfile?.shortcutToken || ''}
            currentWeekId={currentWeekId}
            todayKey={todayKey}
            activePause={myTodayPause}
            onOpenPauseModal={() => setActiveModal('pause')}
            onLinkPartner={handleLinkPartner}
            onSaveGoals={handleSaveGoals}
            onLockWeeklyGoals={handleLockWeeklyGoals}
            onToggleVoucherRedeemed={handleToggleVoucherRedeemed}
            onUpdateVoucherTitle={handleUpdateVoucherTitle}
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
      {activeModal === 'recoveryPrompt' && recoveryPrompt && (
        <RecoveryPromptModal
          reasonLabel={recoveryPrompt.reasonLabel}
          dayLabel={activeDayLabel}
          baseSteps={myGoals.stepsGoal || 10000}
          onAccept={() => handleSetRecoveryMode(true)}
          onClose={() => {
            setRecoveryPrompt(null);
            setActiveModal(null);
          }}
        />
      )}
      {activeModal === 'repair' && repairTargetNotif && (
        <RepairHabitModal
          slipNotif={repairTargetNotif}
          onConfirmRepair={handleConfirmRepair}
          onClose={() => {
            setRepairTargetNotif(null);
            setActiveModal(null);
          }}
        />
      )}
      {activeModal === 'pause' && (
        <PauseModeModal
          todayKey={activeDayKey}
          activePause={myActivePause || myTodayPause}
          onSavePause={handleSavePause}
          onEndPause={handleEndPause}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'partnerRing' && (
        <PartnerRingModal
          partnerProfile={partnerProfile}
          partnerLog={partnerActiveLog}
          partnerGoals={partnerGoals}
          partnerCustomHabits={partnerCustomHabits}
          partnerScoreObj={partnerScoreObj}
          partnerPause={partnerActivePause}
          partnerFineSteps={partnerActiveFineSteps}
          dayLabel={activeDayLabel}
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
