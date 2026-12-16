import { useMemo } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bell,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Flame,
  Footprints,
  IndianRupee,
  Moon,
  Plus,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ProgressRing } from './ProgressRing.tsx';
import {
  computeOverallHabitStreak,
  formatCurrency,
  formatMinutesAsHours,
  getLastNDates,
  getShortDayLabel,
  getTodayDateStr,
  isHabitDueOnDate,
} from '../lib/dateUtils.ts';
import {
  ACTIVITY_CONFIGS,
  getActivityPrimaryTitle,
  getDistanceKmFromLog,
  getWalkingStepsFromLog,
  normalizeActivityLog,
  roundTo,
} from '../lib/fitnessUtils.js';
import type {
  ActivityLog,
  Habit,
  HabitLog,
  NavSection,
  Reminder,
  SleepLog,
  StudySession,
  Transaction,
  UserProfile,
} from '../types/lifeos.ts';

interface DashboardViewProps {
  profile: UserProfile;
  habits: Habit[];
  habitLogs: HabitLog[];
  sleepLogs: SleepLog[];
  activityLogs: ActivityLog[];
  studySessions: StudySession[];
  transactions: Transaction[];
  reminders: Reminder[];
  onNavigate: (section: NavSection) => void;
  onToggleHabitToday: (habit: Habit) => void;
  onCompleteReminder: (reminder: Reminder) => void;
}

export function DashboardView({
  profile,
  habits,
  habitLogs,
  sleepLogs,
  activityLogs,
  studySessions,
  transactions,
  reminders,
  onNavigate,
  onToggleHabitToday,
  onCompleteReminder,
}: DashboardViewProps) {
  const today = getTodayDateStr();
  const nowDisplay = useMemo(() => {
    const d = new Date();
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, []);

  const dueHabitsToday = useMemo(
    () => habits.filter((h) => isHabitDueOnDate(h, today)),
    [habits, today]
  );

  const completedHabitsToday = useMemo(() => {
    const set = new Set(
      habitLogs.filter((l) => l.date === today && l.completed).map((l) => l.habitId)
    );
    return dueHabitsToday.filter((h) => set.has(h.id));
  }, [dueHabitsToday, habitLogs, today]);

  const habitPct =
    dueHabitsToday.length > 0
      ? Math.round((completedHabitsToday.length / dueHabitsToday.length) * 100)
      : 0;

  const todaySleepHours = useMemo(() => {
    const log = sleepLogs.find((s) => s.date === today) || sleepLogs[0];
    return log ? log.durationHours : 0;
  }, [sleepLogs, today]);

  const todayActivity = useMemo(() => {
    const logs = activityLogs.filter((a) => a.date === today);
    return {
      steps: logs.reduce((acc, l) => acc + getWalkingStepsFromLog(l), 0),
      workoutMinutes: logs.reduce((acc, l) => acc + (normalizeActivityLog(l)?.duration || 0), 0),
      distanceKm: roundTo(logs.reduce((acc, l) => acc + getDistanceKmFromLog(l), 0), 2),
    };
  }, [activityLogs, today]);

  const todayStudyMinutes = useMemo(
    () =>
      studySessions
        .filter((s) => s.date === today)
        .reduce((acc, s) => acc + s.durationMinutes, 0),
    [studySessions, today]
  );

  const todayExpense = useMemo(
    () =>
      transactions
        .filter((t) => t.date === today && t.type === 'expense')
        .reduce((acc, t) => acc + t.amount, 0),
    [transactions, today]
  );

  const habitStreak = useMemo(
    () => computeOverallHabitStreak(habits, habitLogs),
    [habits, habitLogs]
  );

  // Daily completion composite score (real metrics only)
  const dailyCompletionPct = useMemo(() => {
    const components: number[] = [];
    if (dueHabitsToday.length > 0) {
      components.push(habitPct);
    }
    if (profile.dailyStepGoal > 0) {
      components.push(Math.min(100, (todayActivity.steps / profile.dailyStepGoal) * 100));
    }
    if (profile.dailyStudyGoalHours > 0) {
      components.push(
        Math.min(100, (todayStudyMinutes / 60 / profile.dailyStudyGoalHours) * 100)
      );
    }
    if (profile.dailySleepGoalHours > 0 && todaySleepHours > 0) {
      components.push(Math.min(100, (todaySleepHours / profile.dailySleepGoalHours) * 100));
    }
    if (components.length === 0) return 0;
    return Math.round(components.reduce((a, b) => a + b, 0) / components.length);
  }, [
    dueHabitsToday.length,
    habitPct,
    profile.dailySleepGoalHours,
    profile.dailyStepGoal,
    profile.dailyStudyGoalHours,
    todayActivity.steps,
    todaySleepHours,
    todayStudyMinutes,
  ]);

  // Weekly Productivity Chart Data
  const weeklyChartData = useMemo(() => {
    const dates = getLastNDates(7);
    return dates.map((d) => {
      const due = habits.filter((h) => isHabitDueOnDate(h, d));
      const doneCount = habitLogs.filter((l) => l.date === d && l.completed).length;
      const habitScore = due.length > 0 ? Math.min(100, Math.round((doneCount / due.length) * 100)) : 0;

      const dayStudyMin = studySessions
        .filter((s) => s.date === d)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      const studyScore =
        profile.dailyStudyGoalHours > 0
          ? Math.min(100, Math.round((dayStudyMin / 60 / profile.dailyStudyGoalHours) * 100))
          : 0;

      const daySteps = activityLogs
        .filter((a) => a.date === d)
        .reduce((acc, a) => acc + getWalkingStepsFromLog(a), 0);
      const stepScore =
        profile.dailyStepGoal > 0
          ? Math.min(100, Math.round((daySteps / profile.dailyStepGoal) * 100))
          : 0;

      const score = Math.round((habitScore * 0.5) + (studyScore * 0.3) + (stepScore * 0.2));

      return {
        day: getShortDayLabel(d),
        score,
        habits: habitScore,
        studyHours: Math.round((dayStudyMin / 60) * 10) / 10,
      };
    });
  }, [activityLogs, habitLogs, habits, profile.dailyStepGoal, profile.dailyStudyGoalHours, studySessions]);

  const upcomingReminders = useMemo(
    () =>
      reminders
        .filter((r) => !r.completed)
        .sort((a, b) => `${a.dueDate}T${a.dueTime}`.localeCompare(`${b.dueDate}T${b.dueTime}`))
        .slice(0, 5),
    [reminders]
  );

  const recentActivities = useMemo(() => {
    const items: Array<{ id: string; title: string; meta: string; sortKey: string; section: NavSection }> = [];
    habitLogs
      .filter((l) => l.completed)
      .slice(0, 4)
      .forEach((l) => {
        const habit = habits.find((h) => h.id === l.habitId);
        if (habit) {
          items.push({
            id: `hl_${l.id}`,
            title: `Completed "${habit.title}"`,
            meta: `Habit · ${l.date}`,
            sortKey: l.date,
            section: 'habits',
          });
        }
      });
    studySessions.slice(0, 4).forEach((s) => {
      items.push({
        id: `st_${s.id}`,
        title: `Studied ${s.subjectName} (${s.durationMinutes}m)`,
        meta: `Study · ${s.date}`,
        sortKey: s.date,
        section: 'study',
      });
    });
    transactions.slice(0, 4).forEach((t) => {
      items.push({
        id: `tx_${t.id}`,
        title: `${t.type === 'income' ? 'Received' : 'Spent'} ${formatCurrency(t.amount, profile.currency)} — ${t.title}`,
        meta: `${t.category} · ${t.date}`,
        sortKey: t.date,
        section: 'money',
      });
    });
    activityLogs.slice(0, 3).forEach((a) => {
      const norm = normalizeActivityLog(a);
      const typeLabel = norm
        ? ACTIVITY_CONFIGS[norm.activityType as keyof typeof ACTIVITY_CONFIGS]?.shortLabel || 'Fitness'
        : 'Fitness';
      items.push({
        id: `ac_${a.id}`,
        title: `${getActivityPrimaryTitle(a)} (${norm?.duration || 0}m)`,
        meta: `${typeLabel} · ${a.date}`,
        sortKey: a.date,
        section: 'fitness',
      });
    });
    return items.sort((a, b) => b.sortKey.localeCompare(a.sortKey)).slice(0, 6);
  }, [activityLogs, habitLogs, habits, profile.currency, studySessions, transactions]);

  const completedTodayIds = useMemo(
    () => new Set(completedHabitsToday.map((h) => h.id)),
    [completedHabitsToday]
  );

  return (
    <div className="space-y-6">
      {/* Hero Greeting + Daily Completion Ring + Quick Actions */}
      <section className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="flex items-center gap-5">
          <ProgressRing
            value={dailyCompletionPct}
            size={92}
            strokeWidth={8}
            strokeHex="#8B5CF6"
            label={`${dailyCompletionPct}%`}
            sublabel="Daily"
          />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{nowDisplay}</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
              Welcome back, {profile.name.split(' ')[0]}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {completedHabitsToday.length} of {dueHabitsToday.length} habits completed today ·{' '}
              <span className="text-amber-600 dark:text-amber-400 font-mono tabular-nums font-medium">
                {habitStreak}d streak
              </span>
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('habits')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Habit
          </button>
          <button
            type="button"
            onClick={() => onNavigate('money')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <IndianRupee className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Add Expense
          </button>
          <button
            type="button"
            onClick={() => onNavigate('study')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            Start Study
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reminders')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Bell className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            Add Reminder
          </button>
        </div>
      </section>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('habits')}
          className="text-left rounded-2xl bg-white/90 dark:bg-[#11182E]/86 border border-slate-200 dark:border-white/10 hover:border-violet-500/40 shadow-sm dark:shadow-none p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium mb-3">
            <span>Habits Completed</span>
            <CheckSquare className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
              {completedHabitsToday.length}/{dueHabitsToday.length}
            </span>
            <span className="font-mono tabular-nums text-xs text-violet-600 dark:text-violet-300">{habitPct}%</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            Current streak: <span className="text-amber-600 dark:text-amber-400 font-mono tabular-nums">{habitStreak} days</span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('sleep')}
          className="text-left rounded-2xl bg-white/90 dark:bg-[#11182E]/86 border border-slate-200 dark:border-white/10 hover:border-cyan-500/40 shadow-sm dark:shadow-none p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium mb-3">
            <span>Sleep Duration</span>
            <Moon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
              {todaySleepHours > 0 ? `${todaySleepHours}h` : '—'}
            </span>
            <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
              Goal {profile.dailySleepGoalHours}h
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            {todaySleepHours > 0 ? 'Latest recorded rest' : 'Log last night’s sleep'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('fitness')}
          className="text-left rounded-2xl bg-white/90 dark:bg-[#11182E]/86 border border-slate-200 dark:border-white/10 hover:border-emerald-500/40 shadow-sm dark:shadow-none p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium mb-3">
            <span>Steps &amp; Workout</span>
            <Footprints className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
              {todayActivity.steps.toLocaleString()}
            </span>
            <span className="font-mono tabular-nums text-xs text-emerald-600 dark:text-emerald-300">
              {todayActivity.workoutMinutes}m
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            Target {profile.dailyStepGoal.toLocaleString()} steps · {todayActivity.distanceKm.toFixed(1)} km
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('money')}
          className="text-left rounded-2xl bg-white/90 dark:bg-[#11182E]/86 border border-slate-200 dark:border-white/10 hover:border-pink-500/40 shadow-sm dark:shadow-none p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium mb-3">
            <span>Study &amp; Spend Today</span>
            <Activity className="w-4 h-4 text-pink-600 dark:text-pink-400" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
              {formatMinutesAsHours(todayStudyMinutes)}
            </span>
            <span className="font-mono tabular-nums text-sm font-semibold text-pink-600 dark:text-pink-300">
              {formatCurrency(todayExpense, profile.currency)}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            Study target {profile.dailyStudyGoalHours}h · Spent today
          </p>
        </button>
      </section>

      {/* Main Split: Weekly Productivity Chart + Today's Habit Checklist */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Productivity Chart */}
        <div className="lg:col-span-7 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Weekly Productivity</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Composite index from daily habits, study hours, and step goals
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-600 hover:text-cyan-700 dark:text-cyan-400 dark:hover:text-cyan-300 whitespace-nowrap"
            >
              Full Analytics
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyChartData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="lifeosScoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="day" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={12} domain={[0, 100]} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    borderColor: 'var(--chart-tooltip-border)',
                    borderRadius: '12px',
                    color: 'var(--chart-tooltip-text)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  name="Productivity %"
                  stroke="#8B5CF6"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#lifeosScoreGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Today's Quick Habit Check-off */}
        <div className="lg:col-span-5 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Today’s Habits</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Tap to mark complete for {today}</p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-amber-600 dark:text-amber-400">
              <Flame className="w-4 h-4" />
              <span>{habitStreak}d</span>
            </div>
          </div>

          <div className="flex-1 space-y-2 max-h-64 overflow-y-auto pr-1">
            {dueHabitsToday.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">No habits scheduled for today.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('habits')}
                  className="px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-medium"
                >
                  Create Habit
                </button>
              </div>
            ) : (
              dueHabitsToday.map((habit) => {
                const done = completedTodayIds.has(habit.id);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => onToggleHabitToday(habit)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
                      done
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-100'
                        : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-violet-500/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${done ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}
                      />
                      <span className={`text-sm truncate ${done ? 'line-through text-slate-500 dark:text-slate-400' : ''}`}>
                        {habit.title}
                      </span>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {habit.targetValue} {habit.unit}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Bottom Split: Upcoming Reminders + Recent Activities */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Upcoming Reminders</h2>
            <button
              type="button"
              onClick={() => onNavigate('reminders')}
              className="text-xs font-medium text-cyan-600 hover:text-cyan-700 dark:text-cyan-400 dark:hover:text-cyan-300"
            >
              Manage all
            </button>
          </div>
          {upcomingReminders.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              All reminders completed. Add a new schedule in Reminders.
            </p>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-white/5">
              {upcomingReminders.map((rem) => (
                <div key={rem.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{rem.title}</p>
                    <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                      {rem.dueDate} · {rem.dueTime} · {rem.recurrence}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCompleteReminder(rem)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-emerald-500/20 border border-slate-200 dark:border-white/10 hover:border-emerald-500/40 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors shrink-0"
                  >
                    Done
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">Recent Activity</h2>
          {recentActivities.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              Your recent habits, study sessions, workouts, and expenses will appear here.
            </p>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-white/5">
              {recentActivities.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onNavigate(act.section)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors rounded-lg px-1"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-slate-800 dark:text-slate-100 truncate">{act.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{act.meta}</p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
