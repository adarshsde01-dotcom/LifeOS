import { useMemo, useState, type FormEvent } from 'react';
import { Footprints, Plus, Trash2 } from 'lucide-react';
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
import { getLastNDates, getShortDayLabel, getTodayDateStr } from '../lib/dateUtils.ts';
import type { ActivityLog } from '../types/lifeos.ts';

interface FitnessViewProps {
  activityLogs: ActivityLog[];
  stepGoal: number;
  onUpdateStepGoal: (steps: number) => Promise<void>;
  onCreateActivityLog: (input: Omit<ActivityLog, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteActivityLog: (id: string) => Promise<void>;
}

const WORKOUT_TYPES = ['Walking', 'Running', 'Strength Training', 'Cycling', 'Yoga', 'HIIT', 'Sports'];

export function FitnessView({
  activityLogs,
  stepGoal,
  onUpdateStepGoal,
  onCreateActivityLog,
  onDeleteActivityLog,
}: FitnessViewProps) {
  const today = getTodayDateStr();
  const [date, setDate] = useState(today);
  const [steps, setSteps] = useState('5000');
  const [distanceKm, setDistanceKm] = useState('3.8');
  const [workoutMinutes, setWorkoutMinutes] = useState('30');
  const [workoutType, setWorkoutType] = useState('Walking');
  const [caloriesBurned, setCaloriesBurned] = useState('220');
  const [notes, setNotes] = useState('');
  const [goalInput, setGoalInput] = useState(String(stepGoal));
  const [saving, setSaving] = useState(false);

  const todayStats = useMemo(() => {
    const todays = activityLogs.filter((l) => l.date === today);
    return {
      steps: todays.reduce((a, b) => a + b.steps, 0),
      distanceKm: todays.reduce((a, b) => a + b.distanceKm, 0),
      workoutMinutes: todays.reduce((a, b) => a + b.workoutMinutes, 0),
    };
  }, [activityLogs, today]);

  const stepProgress = stepGoal > 0 ? Math.min(100, Math.round((todayStats.steps / stepGoal) * 100)) : 0;

  const weeklyChart = useMemo(() => {
    return getLastNDates(7).map((d) => {
      const dayLogs = activityLogs.filter((l) => l.date === d);
      return {
        day: getShortDayLabel(d),
        steps: dayLogs.reduce((a, b) => a + b.steps, 0),
        workoutMinutes: dayLogs.reduce((a, b) => a + b.workoutMinutes, 0),
      };
    });
  }, [activityLogs]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreateActivityLog({
        date,
        steps: Math.max(0, Number(steps) || 0),
        distanceKm: Math.max(0, Number(distanceKm) || 0),
        workoutMinutes: Math.max(0, Number(workoutMinutes) || 0),
        workoutType,
        caloriesBurned: Math.max(0, Number(caloriesBurned) || 0),
        notes: notes.trim(),
      });
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveGoal = async () => {
    const val = Math.min(100000, Math.max(500, Number(goalInput) || 8000));
    await onUpdateStepGoal(val);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Walking &amp; Fitness</h1>
          <p className="text-sm text-slate-400">
            Manual activity journal · Log daily steps, walking distance in km, and workouts
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-400" htmlFor="step-goal">
            Daily Step Goal
          </label>
          <input
            id="step-goal"
            type="number"
            min={500}
            max={100000}
            step={500}
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            className="w-24 px-3 py-1.5 rounded-xl bg-[#11182E] border border-white/10 text-sm font-mono tabular-nums text-white"
          />
          <button
            type="button"
            onClick={handleSaveGoal}
            className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
          >
            Save
          </button>
        </div>
      </div>

      {/* Today's Progress Summary */}
      <div className="rounded-2xl bg-[#11182E]/88 border border-white/10 p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <ProgressRing
            value={stepProgress}
            size={88}
            strokeWidth={8}
            strokeHex="#22C55E"
            label={`${stepProgress}%`}
            sublabel="Steps"
          />
          <div>
            <p className="text-xs text-slate-400">Today’s Activity</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-white mt-0.5">
              {todayStats.steps.toLocaleString()} / {stepGoal.toLocaleString()} steps
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Distance: <span className="font-mono tabular-nums text-emerald-400">{todayStats.distanceKm.toFixed(2)} km</span> · Workout:{' '}
              <span className="font-mono tabular-nums text-cyan-400">{todayStats.workoutMinutes} min</span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Manual Log Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-[#11182E]/88 border border-white/10 p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-white">Log Walking / Workout</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono tabular-nums text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Workout Type</label>
              <select
                value={workoutType}
                onChange={(e) => setWorkoutType(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
              >
                {WORKOUT_TYPES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Steps</label>
              <input
                type="number"
                min={0}
                max={200000}
                value={steps}
                onChange={(e) => {
                  setSteps(e.target.value);
                  const estimatedKm = Math.round(((Number(e.target.value) || 0) * 0.00076) * 10) / 10;
                  setDistanceKm(String(estimatedKm));
                }}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono tabular-nums text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Distance (km)</label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={500}
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono tabular-nums text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Workout Duration (min)</label>
              <input
                type="number"
                min={0}
                max={1440}
                value={workoutMinutes}
                onChange={(e) => setWorkoutMinutes(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono tabular-nums text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Calories (kcal)</label>
              <input
                type="number"
                min={0}
                max={20000}
                value={caloriesBurned}
                onChange={(e) => setCaloriesBurned(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono tabular-nums text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={300}
              placeholder="Evening park walk"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Logging...' : 'Save Activity'}
          </button>
        </form>

        {/* Weekly Activity Chart */}
        <div className="lg:col-span-7 rounded-2xl bg-[#11182E]/88 border border-white/10 p-6">
          <h2 className="font-display text-lg font-semibold text-white mb-1">Weekly Steps</h2>
          <p className="text-xs text-slate-400 mb-4">Manual step logs over the last 7 days</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChart} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: 'rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="steps" name="Steps" fill="#22C55E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Historical Records */}
      <div className="rounded-2xl bg-[#11182E]/88 border border-white/10 p-6">
        <h2 className="font-display text-lg font-semibold text-white mb-4">Activity History</h2>
        {activityLogs.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            <Footprints className="w-6 h-6 mx-auto mb-2 text-emerald-400 opacity-60" />
            No fitness logs recorded yet. Log your steps or workout above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4 text-right">Steps</th>
                  <th className="py-2.5 pr-4 text-right">Distance</th>
                  <th className="py-2.5 pr-4 text-right">Workout</th>
                  <th className="py-2.5 pr-4 text-right">Calories</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {activityLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-mono tabular-nums text-white">{log.date}</td>
                    <td className="py-3 pr-4 text-slate-300">{log.workoutType}</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-emerald-400">
                      {log.steps.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-slate-300">
                      {log.distanceKm.toFixed(1)} km
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-cyan-400">
                      {log.workoutMinutes}m
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-slate-300">
                      {log.caloriesBurned}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteActivityLog(log.id)}
                        aria-label="Delete activity log"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10"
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
