import { useMemo, useRef, useState } from 'react';
import {
  Clock,
  Edit3,
  Eye,
  Footprints,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ProgressRing } from './ProgressRing.tsx';
import { ActivityDetailsModal } from './fitness/ActivityDetailsModal.jsx';
import { ActivityIcon } from './fitness/ActivityIcon.jsx';
import { DynamicActivityForm } from './fitness/DynamicActivityForm.jsx';
import {
  getLastNDates,
  getShortDayLabel,
  getTodayDateStr,
} from '../lib/dateUtils.ts';
import {
  ACTIVITY_CONFIGS,
  ACTIVITY_TYPES,
  computeFitnessSummary,
  getActivityHighlights,
  getActivityPrimaryTitle,
  normalizeActivityLog,
  roundTo,
} from '../lib/fitnessUtils.js';

const CHART_METRIC_META = {
  all: { label: 'Active Duration (min)', color: '#8B5CF6', unit: 'min' },
  walking: { label: 'Walking Steps', color: '#22C55E', unit: 'steps' },
  running: { label: 'Running Distance (km)', color: '#06B6D4', unit: 'km' },
  strength: { label: 'Strength Volume (kg)', color: '#8B5CF6', unit: 'kg' },
  yoga: { label: 'Yoga Duration (min)', color: '#EC4899', unit: 'min' },
  cycling: { label: 'Cycling Distance (km)', color: '#F59E0B', unit: 'km' },
  hiit: { label: 'HIIT Duration (min)', color: '#F43F5E', unit: 'min' },
  sports: { label: 'Sports Duration (min)', color: '#3B82F6', unit: 'min' },
};

/**
 * @param {{
 *   activityLogs?: any[];
 *   stepGoal: number;
 *   onUpdateStepGoal: (steps: number) => Promise<void>;
 *   onCreateActivityLog: (input: any) => Promise<void>;
 *   onUpdateActivityLog: (id: string, input: any) => Promise<void>;
 *   onDeleteActivityLog: (id: string) => Promise<void>;
 * }} props
 */
export function FitnessView({
  activityLogs = [],
  stepGoal,
  onUpdateStepGoal,
  onCreateActivityLog,
  onUpdateActivityLog,
  onDeleteActivityLog,
}) {
  const today = getTodayDateStr();
  const formRef = useRef(null);

  const [goalInput, setGoalInput] = useState(String(stepGoal));
  const [summaryScope, setSummaryScope] = useState('all'); // 'today' | '7d' | '30d' | 'all'
  const [chartPeriod, setChartPeriod] = useState('7d'); // '7d' | '30d'
  const [chartActivityFilter, setChartActivityFilter] = useState('all');
  const [historyFilter, setHistoryFilter] = useState('all');
  const [editingActivity, setEditingActivity] = useState(null);
  const [viewingActivity, setViewingActivity] = useState(null);

  const normalizedLogs = useMemo(
    () =>
      activityLogs
        .map((log) => normalizeActivityLog(log))
        .filter(Boolean)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [activityLogs]
  );

  // Today's pure walking stats for the Step Goal ring
  const todayStats = useMemo(() => {
    const todays = normalizedLogs.filter((l) => l.date === today);
    const walkingLogs = todays.filter((l) => l.activityType === 'walking');
    const walkingSteps = walkingLogs.reduce((acc, l) => acc + (Number(l.details?.steps) || 0), 0);
    const walkingDistanceKm = roundTo(
      walkingLogs.reduce((acc, l) => acc + (Number(l.details?.distanceKm) || 0), 0),
      2
    );
    const activeMinutes = todays.reduce((acc, l) => acc + (Number(l.duration) || 0), 0);
    return {
      walkingSteps,
      walkingDistanceKm,
      activeMinutes,
      sessions: todays.length,
    };
  }, [normalizedLogs, today]);

  const stepProgress =
    stepGoal > 0 ? Math.min(100, Math.round((todayStats.walkingSteps / stepGoal) * 100)) : 0;

  // Scoped logs for the activity-specific KPI dashboard
  const scopedLogs = useMemo(() => {
    if (summaryScope === 'all') return normalizedLogs;
    if (summaryScope === 'today') return normalizedLogs.filter((l) => l.date === today);
    const dateSet = new Set(getLastNDates(summaryScope === '7d' ? 7 : 30));
    return normalizedLogs.filter((l) => dateSet.has(l.date));
  }, [normalizedLogs, summaryScope, today]);

  const summary = useMemo(() => computeFitnessSummary(scopedLogs), [scopedLogs]);

  // Weekly / Monthly Chart with Activity Filter
  const chartData = useMemo(() => {
    const dates = getLastNDates(chartPeriod === '7d' ? 7 : 30);
    return dates.map((d) => {
      const dayLogs = normalizedLogs.filter((l) => l.date === d);
      const filtered =
        chartActivityFilter === 'all'
          ? dayLogs
          : dayLogs.filter((l) => l.activityType === chartActivityFilter);

      let metric = 0;
      if (chartActivityFilter === 'all') {
        metric = filtered.reduce((acc, l) => acc + (Number(l.duration) || 0), 0);
      } else if (chartActivityFilter === 'walking') {
        metric = filtered.reduce((acc, l) => acc + (Number(l.details?.steps) || 0), 0);
      } else if (chartActivityFilter === 'running' || chartActivityFilter === 'cycling') {
        metric = roundTo(
          filtered.reduce((acc, l) => acc + (Number(l.details?.distanceKm) || 0), 0),
          2
        );
      } else if (chartActivityFilter === 'strength') {
        metric = roundTo(
          filtered.reduce((acc, l) => acc + (Number(l.details?.totalVolumeKg) || 0), 0),
          1
        );
      } else {
        metric = filtered.reduce((acc, l) => acc + (Number(l.duration) || 0), 0);
      }

      return {
        label: chartPeriod === '7d' ? getShortDayLabel(d) : d.slice(5),
        metric,
      };
    });
  }, [chartActivityFilter, chartPeriod, normalizedLogs]);

  const activeChartMeta = CHART_METRIC_META[chartActivityFilter] || CHART_METRIC_META.all;

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return normalizedLogs;
    return normalizedLogs.filter((l) => l.activityType === historyFilter);
  }, [historyFilter, normalizedLogs]);

  const handleSaveGoal = async () => {
    const val = Math.min(100000, Math.max(500, Number(goalInput) || 8000));
    await onUpdateStepGoal(val);
  };

  const handleFormSubmit = async (payload) => {
    if (editingActivity) {
      await onUpdateActivityLog(editingActivity.id, payload);
      setEditingActivity(null);
    } else {
      await onCreateActivityLog(payload);
    }
  };

  const handleStartEdit = (log) => {
    setEditingActivity(log);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-6">
      {/* Header & Step Goal Control */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Walking &amp; Fitness</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Multi-activity fitness intelligence · Dynamic tracking for Walking, Running, Strength, Yoga, Cycling, HIIT &amp; Sports
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-600 dark:text-slate-400" htmlFor="step-goal">
            Daily Walking Step Goal
          </label>
          <input
            id="step-goal"
            type="number"
            min={500}
            max={100000}
            step={500}
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            className="w-24 px-3 py-1.5 rounded-xl bg-white dark:bg-[#11182E] border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={handleSaveGoal}
            className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-transparent text-xs font-medium text-slate-800 dark:text-white"
          >
            Save
          </button>
        </div>
      </div>

      {/* Today's Walking Ring + Activity-Specific Dashboard Scope */}
      <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="flex items-center gap-5">
          <ProgressRing
            value={stepProgress}
            size={88}
            strokeWidth={8}
            strokeHex="#22C55E"
            label={`${stepProgress}%`}
            sublabel="Walk"
          />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Today’s Walking Progress</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              {todayStats.walkingSteps.toLocaleString()} / {stepGoal.toLocaleString()} steps
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Walk Distance:{' '}
              <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {todayStats.walkingDistanceKm} km
              </span>{' '}
              · Total Active Today:{' '}
              <span className="font-mono tabular-nums text-cyan-600 dark:text-cyan-400">
                {todayStats.activeMinutes} min
              </span>{' '}
              ({todayStats.sessions} {todayStats.sessions === 1 ? 'session' : 'sessions'})
            </p>
          </div>
        </div>

        {/* Summary Timeframe Switch */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-white/10 self-start lg:self-auto">
          {[
            { id: 'today', label: 'Today' },
            { id: '7d', label: '7 Days' },
            { id: '30d', label: '30 Days' },
            { id: 'all', label: 'All Time' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSummaryScope(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                summaryScope === opt.id
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Activity-Specific Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Walking Steps</span>
            <ActivityIcon activityType="walking" className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
            {summary.walkingSteps.toLocaleString()}
          </p>
          <p className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {summary.walkingDistanceKm} km walked
          </p>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Running Distance</span>
            <ActivityIcon activityType="running" className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
            {summary.runningDistanceKm} km
          </p>
          <p className="text-[11px] font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
            {summary.runningSteps > 0 ? `${summary.runningSteps.toLocaleString()} steps` : 'Run distance'}
          </p>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Cycling Distance</span>
            <ActivityIcon activityType="cycling" className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
            {summary.cyclingDistanceKm} km
          </p>
          <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">Road &amp; trail rides</p>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Strength Training</span>
            <ActivityIcon activityType="strength" className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
            {summary.strengthTotalVolumeKg.toLocaleString()} kg
          </p>
          <p className="text-[11px] font-mono tabular-nums text-violet-600 dark:text-violet-300 mt-1">
            {summary.strengthSessions} {summary.strengthSessions === 1 ? 'session' : 'sessions'}
          </p>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Yoga Hours</span>
            <ActivityIcon activityType="yoga" className="w-4 h-4 text-pink-600 dark:text-pink-400" />
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
            {summary.yogaHours}h
          </p>
          <p className="text-[11px] font-mono tabular-nums text-pink-600 dark:text-pink-300 mt-1">
            {summary.yogaMinutes} mins mindfulness
          </p>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>HIIT Sessions</span>
            <ActivityIcon activityType="hiit" className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
            {summary.hiitSessions}
          </p>
          <p className="text-[11px] text-rose-600 dark:text-rose-300 mt-1">High-intensity circuits</p>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Sports Hours</span>
            <ActivityIcon activityType="sports" className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
            {summary.sportsHours}h
          </p>
          <p className="text-[11px] font-mono tabular-nums text-blue-600 dark:text-blue-300 mt-1">
            {summary.sportsMinutes} mins play
          </p>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Total Active Time</span>
            <Clock className="w-4 h-4 text-slate-500 dark:text-slate-300" />
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
            {roundTo(summary.totalDurationMinutes / 60, 1)}h
          </p>
          <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
            {summary.totalSessions} total workouts
          </p>
        </div>
      </div>

      {/* Main Split: Dynamic Activity Form + Analytics Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div ref={formRef} className="lg:col-span-5">
          <DynamicActivityForm
            initialActivity={editingActivity}
            onSubmit={handleFormSubmit}
            onCancelEdit={() => setEditingActivity(null)}
          />
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {activeChartMeta.label}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {chartPeriod === '7d' ? 'Weekly (last 7 days)' : 'Monthly (last 30 days)'} breakdown
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                aria-label="Filter chart by activity"
                value={chartActivityFilter}
                onChange={(e) => setChartActivityFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-xs text-slate-900 dark:text-white"
              >
                <option value="all">All Activities (Minutes)</option>
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {ACTIVITY_CONFIGS[t].label}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setChartPeriod('7d')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                    chartPeriod === '7d' ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  7D
                </button>
                <button
                  type="button"
                  onClick={() => setChartPeriod('30d')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                    chartPeriod === '30d' ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  30D
                </button>
              </div>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value) => [`${value} ${activeChartMeta.unit}`, activeChartMeta.label]}
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    borderColor: 'var(--chart-tooltip-border)',
                    borderRadius: '12px',
                    color: 'var(--chart-tooltip-text)',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="metric"
                  name={activeChartMeta.label}
                  fill={activeChartMeta.color}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Activity History Table */}
      <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Activity History ({filteredHistory.length})
          </h2>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setHistoryFilter('all')}
              className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                historyFilter === 'all'
                  ? 'bg-violet-600 border-violet-500 text-white'
                  : 'bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All
            </button>
            {ACTIVITY_TYPES.map((t) => {
              const cfg = ACTIVITY_CONFIGS[t];
              const active = historyFilter === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setHistoryFilter(t)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                    active
                      ? cfg.activeTabClass
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <ActivityIcon activityType={t} className="w-3.5 h-3.5" />
                  {cfg.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            <Footprints className="w-6 h-6 mx-auto mb-2 text-emerald-600 dark:text-emerald-400 opacity-60" />
            No fitness logs found for this filter. Log your activity using the form above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Activity</th>
                  <th className="py-2.5 pr-4">Session</th>
                  <th className="py-2.5 pr-4">Duration</th>
                  <th className="py-2.5 pr-4">Key Metrics</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/5">
                {filteredHistory.map((log) => {
                  const cfg = ACTIVITY_CONFIGS[log.activityType] || ACTIVITY_CONFIGS.walking;
                  const highlights = getActivityHighlights(log);
                  return (
                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                      <td className="py-3 pr-4 font-mono tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                        {log.date}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${cfg.badgeClass}`}
                        >
                          <ActivityIcon activityType={log.activityType} className="w-3.5 h-3.5" />
                          {cfg.shortLabel}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-slate-800 dark:text-slate-200 font-medium">
                        {getActivityPrimaryTitle(log)}
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-cyan-600 dark:text-cyan-300 whitespace-nowrap">
                        {log.duration} min
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-1.5">
                          {highlights.map((item, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingActivity(log)}
                            aria-label="View activity details"
                            title="View Details"
                            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-cyan-500/10"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEdit(log)}
                            aria-label="Edit activity log"
                            title="Edit"
                            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-300 hover:bg-violet-500/10"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteActivityLog(log.id)}
                            aria-label="Delete activity log"
                            title="Delete"
                            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Activity Details Modal */}
      {viewingActivity && (
        <ActivityDetailsModal
          activity={viewingActivity}
          onClose={() => setViewingActivity(null)}
          onEdit={(act) => handleStartEdit(act)}
          onDelete={onDeleteActivityLog}
        />
      )}
    </div>
  );
}
