import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { motion } from 'framer-motion';
import { Bell, X } from 'lucide-react';
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnalyticsView } from './components/AnalyticsView.tsx';
import { AuthGate } from './components/AuthGate.jsx';
import { DashboardView } from './components/DashboardView.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { FitnessView } from './components/FitnessView.jsx';
import { HabitsView } from './components/HabitsView.tsx';
import { LayoutShell } from './components/LayoutShell.jsx';
import { MoneyView } from './components/MoneyView.tsx';
import { RemindersView } from './components/RemindersView.tsx';
import {
  ProtectedRoute,
  PublicOnlyRoute,
  RouteLoadingScreen,
  VerificationRoute,
} from './components/RouteGuards.jsx';
import { Scene3DBackground } from './components/Scene3DBackground.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { SleepView } from './components/SleepView.tsx';
import { StudyView } from './components/StudyView.tsx';
import { VerifyEmailView } from './components/VerifyEmailView.jsx';
import { getNextRecurrenceDate, getTodayDateStr } from './lib/dateUtils.ts';
import { auth, isUserVerified, logOutUser, testFirestoreConnection } from './lib/firebase.js';
import {
  createMultiActivityLog,
  deleteMultiActivityLog,
  updateMultiActivityLog,
} from './lib/fitnessService.js';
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
import { ROUTES, getRoutePathForSection } from './lib/routes.js';
import { ColorModeProvider, useColorMode } from './lib/themeContext.tsx';

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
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

function WorkspaceShell({
  dataLoading,
  loadError,
  profile,
  notifPrefs,
  inAppNotifications,
  onMarkAllRead,
  onClearNotification,
  onLogout,
}) {
  const location = useLocation();

  if (dataLoading || !profile || !notifPrefs) {
    return (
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
    );
  }

  return (
    <LayoutShell
      profile={profile}
      notifications={inAppNotifications}
      onMarkAllRead={onMarkAllRead}
      onClearNotification={onClearNotification}
      onLogout={onLogout}
    >
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16 }}
      >
        <Outlet />
      </motion.div>
    </LayoutShell>
  );
}

function LifeOSApp() {
  const { colorMode } = useColorMode();
  const navigate = useNavigate();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const [profile, setProfile] = useState(null);
  const [notifPrefs, setNotifPrefs] = useState(null);

  const [habits, setHabits] = useState([]);
  const [habitLogs, setHabitLogs] = useState([]);
  const [sleepLogs, setSleepLogs] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [studySessions, setStudySessions] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [reminders, setReminders] = useState([]);

  const [inAppNotifications, setInAppNotifications] = useState([]);
  const [toastAlert, setToastAlert] = useState(null);
  const [notifPermission, setNotifPermission] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const swRegRef = useRef(null);

  const isVerifiedUser = Boolean(user && emailVerified);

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

  // Auth listener — preserves session across direct route loads and refreshes
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setEmailVerified(isUserVerified(fbUser));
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

  // Load workspace on verified sign-in without altering current route URL
  useEffect(() => {
    if (!authReady || !user || !isVerifiedUser) return;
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
  }, [authReady, isVerifiedUser, user]);

  const dispatchNotification = useCallback(
    (title, description, kind, reminderId = 'system') => {
      const item = {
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
    if (!isVerifiedUser || !user || reminders.length === 0) return;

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
  const handleToggleHabit = async (habit, date) => {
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

  const handleCompleteReminder = async (reminder) => {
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

  const handleVerifiedComplete = useCallback((reloadedUser) => {
    const activeUser = reloadedUser || auth.currentUser;
    if (activeUser) {
      setUser(activeUser);
      setEmailVerified(Boolean(activeUser.emailVerified));
    }
  }, []);

  const handleLogout = async () => {
    await logOutUser();
    setEmailVerified(false);
    navigate(ROUTES.LOGIN, { replace: true, state: null });
  };

  const handleNavigateSection = (section) => {
    navigate(getRoutePathForSection(section));
  };

  if (!authReady) {
    return <RouteLoadingScreen />;
  }

  return (
    <div className="min-h-screen bg-[#F4F7FC] dark:bg-[#0B1020] text-slate-900 dark:text-slate-100 relative overflow-x-hidden">
      <Scene3DBackground theme={profile?.theme || 'midnight'} colorMode={colorMode} />

      <Routes>
        <Route
          path={ROUTES.HOME}
          element={
            <Navigate
              to={
                user
                  ? isVerifiedUser
                    ? ROUTES.DASHBOARD
                    : ROUTES.VERIFY_EMAIL
                  : ROUTES.LOGIN
              }
              replace
            />
          }
        />

        <Route
          path={ROUTES.LOGIN}
          element={
            <PublicOnlyRoute authReady={authReady} user={user} isVerified={isVerifiedUser}>
              <AuthGate />
            </PublicOnlyRoute>
          }
        />

        <Route
          path={ROUTES.VERIFY_EMAIL}
          element={
            <VerificationRoute authReady={authReady} user={user} isVerified={isVerifiedUser}>
              <VerifyEmailView
                user={user}
                onVerifiedComplete={handleVerifiedComplete}
                onLogout={handleLogout}
              />
            </VerificationRoute>
          }
        />

        <Route
          element={
            <ProtectedRoute authReady={authReady} user={user} isVerified={isVerifiedUser}>
              <WorkspaceShell
                dataLoading={dataLoading}
                loadError={loadError}
                profile={profile}
                notifPrefs={notifPrefs}
                inAppNotifications={inAppNotifications}
                onMarkAllRead={() =>
                  setInAppNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                }
                onClearNotification={(id) =>
                  setInAppNotifications((prev) => prev.filter((n) => n.id !== id))
                }
                onLogout={handleLogout}
              />
            </ProtectedRoute>
          }
        >
          <Route
            path={ROUTES.DASHBOARD}
            element={
              <DashboardView
                profile={profile}
                habits={habits}
                habitLogs={habitLogs}
                sleepLogs={sleepLogs}
                activityLogs={activityLogs}
                studySessions={studySessions}
                transactions={transactions}
                reminders={reminders}
                onNavigate={handleNavigateSection}
                onToggleHabitToday={(h) => handleToggleHabit(h, getTodayDateStr())}
                onCompleteReminder={handleCompleteReminder}
              />
            }
          />

          <Route
            path={ROUTES.HABITS}
            element={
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
            }
          />

          <Route
            path={ROUTES.SLEEP}
            element={
              <SleepView
                sleepLogs={sleepLogs}
                sleepGoalHours={profile?.dailySleepGoalHours ?? 8}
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
            }
          />

          <Route
            path={ROUTES.FITNESS}
            element={
              <FitnessView
                activityLogs={activityLogs}
                stepGoal={profile?.dailyStepGoal ?? 8000}
                onUpdateStepGoal={async (steps) => {
                  await updateUserProfile(user.uid, { dailyStepGoal: steps });
                  setProfile((prev) => (prev ? { ...prev, dailyStepGoal: steps } : prev));
                }}
                onCreateActivityLog={async (input) => {
                  const created = await createMultiActivityLog(user.uid, input);
                  setActivityLogs((prev) => [created, ...prev]);
                }}
                onUpdateActivityLog={async (id, input) => {
                  const updated = await updateMultiActivityLog(user.uid, id, input);
                  setActivityLogs((prev) =>
                    prev.map((a) => (a.id === id ? updated : a))
                  );
                }}
                onDeleteActivityLog={async (id) => {
                  await deleteMultiActivityLog(user.uid, id);
                  setActivityLogs((prev) => prev.filter((a) => a.id !== id));
                }}
              />
            }
          />

          <Route
            path={ROUTES.STUDY}
            element={
              <StudyView
                subjects={subjects}
                studySessions={studySessions}
                studyGoalHours={profile?.dailyStudyGoalHours ?? 3}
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
            }
          />

          <Route
            path={ROUTES.MONEY}
            element={
              <MoneyView
                transactions={transactions}
                currency={profile?.currency ?? 'INR'}
                monthlyBudget={profile?.monthlyBudget ?? 0}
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
            }
          />

          <Route
            path={ROUTES.REMINDERS}
            element={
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
            }
          />

          <Route
            path={ROUTES.ANALYTICS}
            element={
              <AnalyticsView
                profile={profile}
                habits={habits}
                habitLogs={habitLogs}
                sleepLogs={sleepLogs}
                activityLogs={activityLogs}
                studySessions={studySessions}
                transactions={transactions}
              />
            }
          />

          <Route
            path={ROUTES.SETTINGS}
            element={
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
                onLogout={handleLogout}
              />
            }
          />
        </Route>

        {/* Invalid routes redirect cleanly based on auth + verification state */}
        <Route
          path="*"
          element={
            <Navigate
              to={
                user
                  ? isVerifiedUser
                    ? ROUTES.DASHBOARD
                    : ROUTES.VERIFY_EMAIL
                  : ROUTES.LOGIN
              }
              replace
            />
          }
        />
      </Routes>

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
