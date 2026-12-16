import { useMemo, useState, type FormEvent } from 'react';
import { Moon, Plus, Trash2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  calculateSleepDuration,
  computeSleepConsistency,
  getLastNDates,
  getShortDayLabel,
  getTodayDateStr,
} from '../lib/dateUtils.ts';
import type { SleepLog } from '../types/lifeos.ts';

interface SleepViewProps {
  sleepLogs: SleepLog[];
  sleepGoalHours: number;
  onUpdateSleepGoal: (hours: number) => Promise<void>;
  onCreateSleepLog: (input: Omit<SleepLog, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteSleepLog: (id: string) => Promise<void>;
}

export function SleepView({
  sleepLogs,
  sleepGoalHours,
  onUpdateSleepGoal,
  onCreateSleepLog,
  onDeleteSleepLog,
}: SleepViewProps) {
  const [date, setDate] = useState(getTodayDateStr());
  const [bedtime, setBedtime] = useState('23:00');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [quality, setQuality] = useState('4');
  const [notes, setNotes] = useState('');
  const [goalInput, setGoalInput] = useState(String(sleepGoalHours));
  const [range, setRange] = useState<'weekly' | 'monthly'>('weekly');
  const [saving, setSaving] = useState(false);

  const previewDuration = useMemo(
    () => calculateSleepDuration(bedtime, wakeTime),
    [bedtime, wakeTime]
  );

  const consistency = useMemo(() => computeSleepConsistency(sleepLogs), [sleepLogs]);

  const avgDuration = useMemo(() => {
    if (sleepLogs.length === 0) return 0;
    const recent = sleepLogs.slice(0, range === 'weekly' ? 7 : 30);
    const sum = recent.reduce((acc, s) => acc + s.durationHours, 0);
    return Math.round((sum / recent.length) * 10) / 10;
  }, [range, sleepLogs]);

  const chartData = useMemo(() => {
    const days = getLastNDates(range === 'weekly' ? 7 : 30);
    return days.map((d) => {
      const log = sleepLogs.find((s) => s.date === d);
      return {
        label: range === 'weekly' ? getShortDayLabel(d) : d.slice(5),
        hours: log ? log.durationHours : 0,
        quality: log ? log.quality : 0,
      };
    });
  }, [range, sleepLogs]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (previewDuration <= 0) return;
    setSaving(true);
    try {
      await onCreateSleepLog({
        date,
        bedtime,
        wakeTime,
        durationHours: previewDuration,
        quality: Number(quality) || 4,
        notes: notes.trim(),
      });
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  const handleGoalSave = async () => {
    const val = Math.min(14, Math.max(3, Number(goalInput) || 8));
    await onUpdateSleepGoal(val);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Sleep Tracker</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Average rest: <span className="font-mono tabular-nums text-cyan-600 dark:text-cyan-400">{avgDuration}h</span> ·
            Consistency: <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">{consistency}%</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-600 dark:text-slate-400" htmlFor="sleep-goal">
            Target (h)
          </label>
          <input
            id="sleep-goal"
            type="number"
            step="0.5"
            min={3}
            max={14}
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            className="w-20 px-3 py-1.5 rounded-xl bg-white dark:bg-[#11182E] border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={handleGoalSave}
            className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-transparent text-xs font-medium text-slate-800 dark:text-white"
          >
            Update Goal
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Log Sleep Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Record Sleep</h2>
            <span className="font-mono tabular-nums text-sm font-semibold text-cyan-600 dark:text-cyan-400">
              {previewDuration}h calculated
            </span>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Wake-up Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Bedtime</label>
              <input
                type="time"
                value={bedtime}
                onChange={(e) => setBedtime(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Wake Time</label>
              <input
                type="time"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Sleep Quality (1–5)</label>
            <div className="grid grid-cols-5 gap-2">
              {['1', '2', '3', '4', '5'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuality(q)}
                  className={`py-2 rounded-xl text-sm font-mono tabular-nums border transition-colors ${
                    quality === q
                      ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:bg-cyan-500/20 dark:border-cyan-400 dark:text-cyan-200 font-semibold'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-white/10 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={300}
              placeholder="Restful sleep, no caffeine late"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-500 hover:to-violet-500 text-white text-sm font-medium disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving...' : 'Log Sleep Session'}
          </button>
        </form>

        {/* Sleep Chart */}
        <div className="lg:col-span-7 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Sleep Duration Trend</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Target line at {sleepGoalHours}h</p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setRange('weekly')}
                className={`px-3 py-1 rounded-lg text-xs font-medium ${
                  range === 'weekly' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                7 Days
              </button>
              <button
                type="button"
                onClick={() => setRange('monthly')}
                className={`px-3 py-1 rounded-lg text-xs font-medium ${
                  range === 'monthly' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                30 Days
              </button>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="sleepAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={12} domain={[0, 12]} tickLine={false} axisLine={false} />
                <ReferenceLine y={sleepGoalHours} stroke="#22C55E" strokeDasharray="4 4" />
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
                  dataKey="hours"
                  name="Sleep Hours"
                  stroke="#06B6D4"
                  strokeWidth={2.5}
                  fill="url(#sleepAreaGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Sleep History Table */}
      <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">Sleep History</h2>
        {sleepLogs.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            <Moon className="w-6 h-6 mx-auto mb-2 text-cyan-600 dark:text-cyan-400 opacity-60" />
            No sleep logs recorded yet. Log your first bedtime and wake time above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Bedtime</th>
                  <th className="py-2.5 pr-4">Wake Time</th>
                  <th className="py-2.5 pr-4 text-right">Duration</th>
                  <th className="py-2.5 pr-4 text-right">Quality</th>
                  <th className="py-2.5 pr-4">Notes</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/5">
                {sleepLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-mono tabular-nums text-slate-900 dark:text-white">{log.date}</td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">{log.bedtime}</td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">{log.wakeTime}</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-cyan-600 dark:text-cyan-400 font-medium">
                      {log.durationHours}h
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400">
                      {log.quality}/5
                    </td>
                    <td className="py-3 pr-4 text-slate-500 dark:text-slate-400 max-w-xs truncate">{log.notes || '—'}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteSleepLog(log.id)}
                        aria-label="Delete sleep log"
                        className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
