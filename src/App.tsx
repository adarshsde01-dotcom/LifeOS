import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, X } from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView.tsx';
import { AuthGate } from './components/AuthGate.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { FitnessView } from './components/FitnessView.jsx';
import { HabitsView } from './components/HabitsView.tsx';
import { LayoutShell } from './components/LayoutShell.tsx';
import { MoneyView } from './components/MoneyView.tsx';
import { RemindersView } from './components/RemindersView.tsx';
import { Scene3DBackground } from './components/Scene3DBackground.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { SleepView } from './components/SleepView.tsx';
import { StudyView } from './components/StudyView.tsx';
import { getNextRecurrenceDate, getTodayDateStr } from './lib/dateUtils.ts';
import { auth, logOutUser, testFirestoreConnection } from './lib/firebase.ts';
import {
  createMultiActivityLog,
  deleteMultiActivityLog,
  updateMultiActivityLog,
} from './lib/fitnessService.js';
import { ColorModeProvider, useColorMode } from './lib/themeContext.tsx';
import {
  createHabit,
  createReminder,
  createSleepLog,
  createStudySession,
  createSubject,
  createTransaction,
  ensureUserWorkspace,
  loadAllUserData,
  removeHabit,
  removeReminder,
  removeSleepLog,
  removeStudySession,
  removeSubject,
  removeTransaction,
  toggleHabitLog,
  updateHabit,
  updateNotificationPreferences,
  updateReminder,
  updateTransaction,
  updateUserProfile,
} from './lib/firestoreService.ts';
import type {
  ActivityLog,
  Habit,
  HabitLog,
  InAppNotification,
  NavSection,
  NotificationPreference,
  Reminder,
  SleepLog,
  StudySession,
  Subject,
  Transaction,
  UserProfile,
} from './types/lifeos.ts';

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore audio context restrictions before user gesture
  }
}

function LifeOSApp() {
  const { colorMode } = useColorMode();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreference | null>(null);

  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);

  const [inAppNotifications, setInAppNotifications] = useState<InAppNotification[]>([]);
  const [toastAlert, setToastAlert] = useState<InAppNotification | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const swRegRef = useRef<ServiceWorkerRegistration | null>(null);

  // Boot connection probe & Service Worker registration
  useEffect(() => {
    testFirestoreConnection();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          swRegRef.current = reg;
        })
        .catch(() => {
          // Service worker optional in restricted iframes
        });
    }
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (!fbUser) {
        setProfile(null);
        setNotifPrefs(null);
        setHabits([]);
        setHabitLogs([]);
        setSleepLogs([]);
        setActivityLogs([]);
        setSubjects([]);
        setStudySessions([]);
        setTransactions([]);
        setReminders([]);
      }
    });
    return unsub;
  }, []);

  // Load workspace on sign-in
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    const hydrate = async () => {
      setDataLoading(true);
      setLoadError(null);
      try {
        const ws = await ensureUserWorkspace(
          user.uid,
          user.displayName || user.email?.split('@')[0] || 'Explorer',
          user.email || 'user@lifeos.app'
        );
        const all = await loadAllUserData(user.uid);
        if (cancelled) return;
        setProfile(ws.profile);
        setNotifPrefs(ws.notifications);
        setHabits(all.habits);
        setHabitLogs(all.habitLogs);
        setSleepLogs(all.sleepLogs);
        setActivityLogs(all.activityLogs);
        setSubjects(all.subjects);
        setStudySessions(all.studySessions);
        setTransactions(all.transactions);
        setReminders(all.reminders);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load your LIFEOS data.');
        }
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    };

    hydrate();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const dispatchNotification = useCallback(
    (title: string, description: string, kind: InAppNotification['kind'], reminderId = 'system') => {
      const item: InAppNotification = {
        id: `${reminderId}_${Date.now()}`,
        reminderId,
        title,
        description,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
        kind,
      };
      if (!notifPrefs || notifPrefs.inAppEnabled) {
        setInAppNotifications((prev) => [item, ...prev].slice(0, 30));
        setToastAlert(item);
      }
      if (notifPrefs?.soundEnabled) {
        playSoftChime();
      }
      if (
        notifPrefs?.browserPushEnabled &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        if (swRegRef.current?.active) {
          swRegRef.current.active.postMessage({
            type: 'SHOW_NOTIFICATION',
            payload: { title, body: description, tag: reminderId },
          });
        } else {
          new Notification(title, { body: description, tag: reminderId });
        }
      }
    },
    [notifPrefs]
  );

  // Reminder Scheduler Loop (checks due reminders every 30 seconds while active)
  useEffect(() => {
    if (!user || reminders.length === 0) return;

    const checkDue = () => {
      const now = new Date();
      const todayStr = getTodayDateStr();
      const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const currentStamp = `${todayStr}T${hm}`;

      reminders.forEach((rem) => {
        if (rem.completed) return;
        const dueStamp = `${rem.dueDate}T${rem.dueTime}`;
        if (dueStamp <= currentStamp && rem.notifiedAt !== dueStamp) {
          dispatchNotification(rem.title, rem.description || 'Scheduled reminder due', 'due', rem.id);
          setReminders((prev) =>
            prev.map((r) => (r.id === rem.id ? { ...r, notifiedAt: dueStamp } : r))
          );
          updateReminder(user.uid, rem.id, { notifiedAt: dueStamp }).catch(console.error);
        }
      });
    };

    checkDue();
    const interval = window.setInterval(checkDue, 30000);
    return () => window.clearInterval(interval);
  }, [dispatchNotification, reminders, user]);

  // Auto-dismiss toast after 6s
  useEffect(() => {
    if (!toastAlert) return;
    const t = window.setTimeout(() => setToastAlert(null), 6000);
    return () => window.clearTimeout(t);
  }, [toastAlert]);

  const handleRequestPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const result = await Notification.requestPermission();
    setNotifPermission(result);
    if (user && result === 'granted') {
      await updateNotificationPreferences(user.uid, { browserPushEnabled: true });
      setNotifPrefs((prev) => (prev ? { ...prev, browserPushEnabled: true } : prev));
    }
  };

  // --- Domain Action Handlers ---
  const handleToggleHabit = async (habit: Habit, date: string) => {
    if (!user) return;
    const existing = habitLogs.find((l) => l.habitId === habit.id && l.date === date);
    const nextCompleted = !(existing?.completed ?? false);
    const updated = await toggleHabitLog(
      user.uid,
      habit.id,
      date,
      nextCompleted,
      nextCompleted ? habit.targetValue : 0
    );
    setHabitLogs((prev) => {
      const idx = prev.findIndex((l) => l.id === updated.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = updated;
        return copy;
      }
      return [updated, ...prev];
    });
  };

  const handleCompleteReminder = async (reminder: Reminder) => {
    if (!user) return;
    if (!reminder.completed && reminder.recurrence !== 'none') {
      const next = getNextRecurrenceDate(reminder.dueDate, reminder.dueTime, reminder.recurrence);
      await updateReminder(user.uid, reminder.id, {
        dueDate: next.dueDate,
        dueTime: next.dueTime,
        notifiedAt: '',
      });
      setReminders((prev) =>
        prev.map((r) =>
          r.id === reminder.id
            ? { ...r, dueDate: next.dueDate, dueTime: next.dueTime, notifiedAt: '' }
            : r
        )
      );
    } else {
      const nextVal = !reminder.completed;
      await updateReminder(user.uid, reminder.id, { completed: nextVal });
      setReminders((prev) =>
        prev.map((r) => (r.id === reminder.id ? { ...r, completed: nextVal } : r))
      );
    }
  };

  const handleExportData = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      profile,
      habits,
      habitLogs,
      sleepLogs,
      activityLogs,
      subjects,
      studySessions,
      transactions,
      reminders,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifeos-backup-${getTodayDateStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F7FC] dark:bg-[#0B1020] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 mx-auto animate-spin" />
          <p className="text-sm text-slate-600 dark:text-slate-400">Initializing LIFEOS...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FC] dark:bg-[#0B1020] text-slate-900 dark:text-slate-100 relative overflow-x-hidden">
      <Scene3DBackground theme={profile?.theme || 'midnight'} colorMode={colorMode} />

      {!user ? (
        <AuthGate />
      ) : dataLoading || !profile || !notifPrefs ? (
        <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl bg-white/90 dark:bg-[#11182E]/90 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-8 text-center space-y-3">
            {loadError ? (
              <>
                <p className="text-sm text-rose-600 dark:text-rose-300">{loadError}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-medium"
                >
                  Retry
                </button>
              </>
            ) : (
              <>
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 mx-auto" />
                <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Syncing your LIFEOS workspace
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Loading habits, sleep logs, study blocks, and finances...
                </p>
              </>
            )}
          </div>
        </div>
      ) : (
        <LayoutShell
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          profile={profile}
          notifications={inAppNotifications}
          onMarkAllRead={() =>
            setInAppNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
          onClearNotification={(id) =>
            setInAppNotifications((prev) => prev.filter((n) => n.id !== id))
          }
          onLogout={logOutUser}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
            >
              {activeSection === 'dashboard' && (
                <DashboardView
                  profile={profile}
                  habits={habits}
                  habitLogs={habitLogs}
                  sleepLogs={sleepLogs}
                  activityLogs={activityLogs}
                  studySessions={studySessions}
                  transactions={transactions}
                  reminders={reminders}
                  onNavigate={setActiveSection}
                  onToggleHabitToday={(h) => handleToggleHabit(h, getTodayDateStr())}
                  onCompleteReminder={handleCompleteReminder}
                />
              )}

              {activeSection === 'habits' && (
                <HabitsView
                  habits={habits}
                  habitLogs={habitLogs}
                  onCreateHabit={async (input) => {
                    const created = await createHabit(user.uid, input);
                    setHabits((prev) => [created, ...prev]);
                  }}
                  onUpdateHabit={async (id, updates) => {
                    await updateHabit(user.uid, id, updates);
                    setHabits((prev) =>
                      prev.map((h) => (h.id === id ? { ...h, ...updates } : h))
                    );
                  }}
                  onDeleteHabit={async (id) => {
                    await removeHabit(user.uid, id);
                    setHabits((prev) => prev.filter((h) => h.id !== id));
                  }}
                  onToggleLog={handleToggleHabit}
                />
              )}

              {activeSection === 'sleep' && (
                <SleepView
                  sleepLogs={sleepLogs}
                  sleepGoalHours={profile.dailySleepGoalHours}
                  onUpdateSleepGoal={async (hours) => {
                    await updateUserProfile(user.uid, { dailySleepGoalHours: hours });
                    setProfile((prev) => (prev ? { ...prev, dailySleepGoalHours: hours } : prev));
                  }}
                  onCreateSleepLog={async (input) => {
                    const created = await createSleepLog(user.uid, input);
                    setSleepLogs((prev) => [created, ...prev]);
                  }}
                  onDeleteSleepLog={async (id) => {
                    await removeSleepLog(user.uid, id);
                    setSleepLogs((prev) => prev.filter((s) => s.id !== id));
                  }}
                />
              )}

              {activeSection === 'fitness' && (
                <FitnessView
                  activityLogs={activityLogs}
                  stepGoal={profile.dailyStepGoal}
                  onUpdateStepGoal={async (steps: number) => {
                    await updateUserProfile(user.uid, { dailyStepGoal: steps });
                    setProfile((prev) => (prev ? { ...prev, dailyStepGoal: steps } : prev));
                  }}
                  onCreateActivityLog={async (input: Record<string, unknown>) => {
                    const created = (await createMultiActivityLog(user.uid, input)) as ActivityLog;
                    setActivityLogs((prev) => [created, ...prev]);
                  }}
                  onUpdateActivityLog={async (id: string, input: Record<string, unknown>) => {
                    const updated = (await updateMultiActivityLog(user.uid, id, input)) as ActivityLog;
                    setActivityLogs((prev) =>
                      prev.map((a) => (a.id === id ? updated : a))
                    );
                  }}
                  onDeleteActivityLog={async (id: string) => {
                    await deleteMultiActivityLog(user.uid, id);
                    setActivityLogs((prev) => prev.filter((a) => a.id !== id));
                  }}
                />
              )}

              {activeSection === 'study' && (
                <StudyView
                  subjects={subjects}
                  studySessions={studySessions}
                  studyGoalHours={profile.dailyStudyGoalHours}
                  onCreateSubject={async (input) => {
                    const created = await createSubject(user.uid, input);
                    setSubjects((prev) => [created, ...prev]);
                  }}
                  onDeleteSubject={async (id) => {
                    await removeSubject(user.uid, id);
                    setSubjects((prev) => prev.filter((s) => s.id !== id));
                  }}
                  onCreateSession={async (input) => {
                    const created = await createStudySession(user.uid, input);
                    setStudySessions((prev) => [created, ...prev]);
                  }}
                  onDeleteSession={async (id) => {
                    await removeStudySession(user.uid, id);
                    setStudySessions((prev) => prev.filter((s) => s.id !== id));
                  }}
                  onPomodoroNotify={(msg) =>
                    dispatchNotification('Study Timer', msg, 'pomodoro', 'pomodoro')
                  }
                />
              )}

              {activeSection === 'money' && (
                <MoneyView
                  transactions={transactions}
                  currency={profile.currency}
                  monthlyBudget={profile.monthlyBudget}
                  onUpdateBudget={async (budget) => {
                    await updateUserProfile(user.uid, { monthlyBudget: budget });
                    setProfile((prev) => (prev ? { ...prev, monthlyBudget: budget } : prev));
                  }}
                  onCreateTransaction={async (input) => {
                    const created = await createTransaction(user.uid, input);
                    setTransactions((prev) => [created, ...prev]);
                  }}
                  onUpdateTransaction={async (id, updates) => {
                    await updateTransaction(user.uid, id, updates);
                    setTransactions((prev) =>
                      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
                    );
                  }}
                  onDeleteTransaction={async (id) => {
                    await removeTransaction(user.uid, id);
                    setTransactions((prev) => prev.filter((t) => t.id !== id));
                  }}
                />
              )}

              {activeSection === 'reminders' && (
                <RemindersView
                  reminders={reminders}
                  notificationPermission={notifPermission}
                  onRequestPermission={handleRequestPermission}
                  onSendTestNotification={() =>
                    dispatchNotification(
                      'LIFEOS Reminder Test',
                      'Your in-app and browser alert pipeline is active.',
                      'info',
                      'test'
                    )
                  }
                  onCreateReminder={async (input) => {
                    const created = await createReminder(user.uid, input);
                    setReminders((prev) => [created, ...prev]);
                  }}
                  onUpdateReminder={async (id, updates) => {
                    await updateReminder(user.uid, id, updates);
                    setReminders((prev) =>
                      prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
                    );
                  }}
                  onCompleteReminder={handleCompleteReminder}
                  onDeleteReminder={async (id) => {
                    await removeReminder(user.uid, id);
                    setReminders((prev) => prev.filter((r) => r.id !== id));
                  }}
                />
              )}

              {activeSection === 'analytics' && (
                <AnalyticsView
                  profile={profile}
                  habits={habits}
                  habitLogs={habitLogs}
                  sleepLogs={sleepLogs}
                  activityLogs={activityLogs}
                  studySessions={studySessions}
                  transactions={transactions}
                />
              )}

              {activeSection === 'settings' && (
                <SettingsView
                  profile={profile}
                  notifPrefs={notifPrefs}
                  onSaveProfile={async (updates) => {
                    await updateUserProfile(user.uid, updates);
                    setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
                  }}
                  onSaveNotifPrefs={async (updates) => {
                    await updateNotificationPreferences(user.uid, updates);
                    setNotifPrefs((prev) => (prev ? { ...prev, ...updates } : prev));
                  }}
                  onExportData={handleExportData}
                  onLogout={logOutUser}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </LayoutShell>
      )}

      {/* Live In-App Notification Toast */}
      {toastAlert && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 max-w-sm w-full rounded-2xl bg-white dark:bg-[#131C38] border border-cyan-500/40 p-4 shadow-2xl flex items-start gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{toastAlert.title}</p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{toastAlert.description}</p>
          </div>
          <button
            type="button"
            onClick={() => setToastAlert(null)}
            aria-label="Dismiss toast"
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ColorModeProvider>
        <LifeOSApp />
      </ColorModeProvider>
    </ErrorBoundary>
  );
}
