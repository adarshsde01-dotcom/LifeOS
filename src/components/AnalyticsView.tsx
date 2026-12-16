import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatCurrency,
  getLastNDates,
  getMonthKey,
  getShortDayLabel,
  isHabitDueOnDate,
} from '../lib/dateUtils.ts';
import { getDistanceKmFromLog, getWalkingStepsFromLog } from '../lib/fitnessUtils.js';
import type {
  ActivityLog,
  Habit,
  HabitLog,
  SleepLog,
  StudySession,
  Transaction,
  UserProfile,
} from '../types/lifeos.ts';

interface AnalyticsViewProps {
  profile: UserProfile;
  habits: Habit[];
  habitLogs: HabitLog[];
  sleepLogs: SleepLog[];
  activityLogs: ActivityLog[];
  studySessions: StudySession[];
  transactions: Transaction[];
}

export function AnalyticsView({
  profile,
  habits,
  habitLogs,
  sleepLogs,
  activityLogs,
  studySessions,
  transactions,
}: AnalyticsViewProps) {
  const [period, setPeriod] = useState<'7d' | '30d'>('7d');

  const dailySeries = useMemo(() => {
    const dates = getLastNDates(period === '7d' ? 7 : 30);
    return dates.map((d) => {
      const dueHabits = habits.filter((h) => isHabitDueOnDate(h, d));
      const doneHabits = habitLogs.filter((l) => l.date === d && l.completed).length;
      const habitRate =
        dueHabits.length > 0 ? Math.min(100, Math.round((doneHabits / dueHabits.length) * 100)) : 0;

      const sleepEntry = sleepLogs.find((s) => s.date === d);
      const sleepHours = sleepEntry ? sleepEntry.durationHours : 0;

      const studyMin = studySessions
        .filter((s) => s.date === d)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      const studyHours = Math.round((studyMin / 60) * 10) / 10;

      const dayActivity = activityLogs.filter((a) => a.date === d);
      const distanceKm =
        Math.round(dayActivity.reduce((acc, a) => acc + getDistanceKmFromLog(a), 0) * 10) / 10;
      const steps = dayActivity.reduce((acc, a) => acc + getWalkingStepsFromLog(a), 0);

      const studyScore =
        profile.dailyStudyGoalHours > 0
          ? Math.min(100, (studyHours / profile.dailyStudyGoalHours) * 100)
          : 0;
      const stepScore =
        profile.dailyStepGoal > 0 ? Math.min(100, (steps / profile.dailyStepGoal) * 100) : 0;
      const productivityScore = Math.round(habitRate * 0.5 + studyScore * 0.3 + stepScore * 0.2);

      return {
        label: period === '7d' ? getShortDayLabel(d) : d.slice(5),
        productivityScore,
        habitRate,
        sleepHours,
        studyHours,
        distanceKm,
      };
    });
  }, [activityLogs, habitLogs, habits, period, profile.dailyStepGoal, profile.dailyStudyGoalHours, sleepLogs, studySessions]);

  const monthlyExpenses = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        const m = getMonthKey(t.date);
        map.set(m, (map.get(m) || 0) + t.amount);
      });
    return Array.from(map.entries())
      .map(([month, total]) => ({ month, total: Math.round(total) }))
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
  }, [transactions]);

  const summary = useMemo(() => {
    const len = dailySeries.length || 1;
    const avgProd = Math.round(
      dailySeries.reduce((a, b) => a + b.productivityScore, 0) / len
    );
    const avgHabit = Math.round(dailySeries.reduce((a, b) => a + b.habitRate, 0) / len);
    const totalStudy =
      Math.round(dailySeries.reduce((a, b) => a + b.studyHours, 0) * 10) / 10;
    const totalKm =
      Math.round(dailySeries.reduce((a, b) => a + b.distanceKm, 0) * 10) / 10;
    return { avgProd, avgHabit, totalStudy, totalKm };
  }, [dailySeries]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Analytics</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Cross-domain life telemetry computed directly from your stored logs
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#11182E] rounded-xl border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none self-start">
          <button
            type="button"
            onClick={() => setPeriod('7d')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium ${
              period === '7d'
                ? 'bg-violet-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Weekly (7d)
          </button>
          <button
            type="button"
            onClick={() => setPeriod('30d')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium ${
              period === '30d'
                ? 'bg-violet-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Monthly (30d)
          </button>
        </div>
      </div>

      {/* Period Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Avg Productivity Score</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-violet-600 dark:text-violet-400 mt-1">
            {summary.avgProd}%
          </p>
        </div>
        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Habit Completion Rate</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {summary.avgHabit}%
          </p>
        </div>
        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Study Hours</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1">
            {summary.totalStudy}h
          </p>
        </div>
        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Cardio Distance</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-pink-600 dark:text-pink-400 mt-1">
            {summary.totalKm} km
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Daily Productivity &amp; Habit Rate
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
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
                <Area type="monotone" dataKey="productivityScore" name="Productivity %" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.2} />
                <Area type="monotone" dataKey="habitRate" name="Habits %" stroke="#22C55E" fill="#22C55E" fillOpacity={0.12} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Sleep Trends &amp; Study Hours
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailySeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    borderColor: 'var(--chart-tooltip-border)',
                    borderRadius: '12px',
                    color: 'var(--chart-tooltip-text)',
                    fontSize: '12px',
                  }}
                />
                <Line type="monotone" dataKey="sleepHours" name="Sleep (h)" stroke="#06B6D4" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="studyHours" name="Study (h)" stroke="#F59E0B" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Cardio Distance (km)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    borderColor: 'var(--chart-tooltip-border)',
                    borderRadius: '12px',
                    color: 'var(--chart-tooltip-text)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="distanceKm" name="Distance (km)" fill="#22C55E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Monthly Expenses ({profile.currency})
          </h2>
          {monthlyExpenses.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              No expense records available yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyExpenses} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="month" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(val) => formatCurrency(Number(val), profile.currency)}
                    contentStyle={{
                      backgroundColor: 'var(--chart-tooltip-bg)',
                      borderColor: 'var(--chart-tooltip-border)',
                      borderRadius: '12px',
                      color: 'var(--chart-tooltip-text)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="total" name="Expenses" fill="#EC4899" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
