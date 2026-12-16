import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Edit3, Flame, Plus, Trash2, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeHabitStreak,
  getLastNDates,
  getShortDayLabel,
  getTodayDateStr,
  isHabitDueOnDate,
} from '../lib/dateUtils.ts';
import type {
  AccentColor,
  Habit,
  HabitCategory,
  HabitFrequency,
  HabitLog,
} from '../types/lifeos.ts';

interface HabitsViewProps {
  habits: Habit[];
  habitLogs: HabitLog[];
  onCreateHabit: (input: Omit<Habit, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateHabit: (habitId: string, updates: Partial<Omit<Habit, 'id' | 'userId'>>) => Promise<void>;
  onDeleteHabit: (habitId: string) => Promise<void>;
  onToggleLog: (habit: Habit, date: string) => Promise<void>;
}

const CATEGORIES: HabitCategory[] = ['Health', 'Focus', 'Fitness', 'Mindfulness', 'Learning'];
const COLORS: AccentColor[] = ['violet', 'cyan', 'emerald', 'amber', 'pink'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function HabitsView({
  habits,
  habitLogs,
  onCreateHabit,
  onUpdateHabit,
  onDeleteHabit,
  onToggleLog,
}: HabitsViewProps) {
  const [selectedDate, setSelectedDate] = useState(getTodayDateStr());
  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Health');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [customDays, setCustomDays] = useState<number[]>([1, 3, 5]);
  const [targetValue, setTargetValue] = useState('1');
  const [unit, setUnit] = useState('times');
  const [color, setColor] = useState<AccentColor>('violet');
  const [saving, setSaving] = useState(false);

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const calendarDates = useMemo(() => getLastNDates(35), []);

  const completedMap = useMemo(() => {
    const map = new Map<string, boolean>();
    habitLogs.forEach((l) => {
      if (l.completed) {
        map.set(`${l.habitId}_${l.date}`, true);
      }
    });
    return map;
  }, [habitLogs]);

  const weeklyPerformance = useMemo(() => {
    return getLastNDates(7).map((d) => {
      const due = activeHabits.filter((h) => isHabitDueOnDate(h, d));
      const done = due.filter((h) => completedMap.get(`${h.id}_${d}`)).length;
      const pct = due.length > 0 ? Math.round((done / due.length) * 100) : 0;
      return { day: getShortDayLabel(d), rate: pct, completed: done };
    });
  }, [activeHabits, completedMap]);

  const monthlyPerformance = useMemo(() => {
    const last30 = getLastNDates(30);
    let totalDue = 0;
    let totalDone = 0;
    last30.forEach((d) => {
      const due = activeHabits.filter((h) => isHabitDueOnDate(h, d));
      totalDue += due.length;
      totalDone += due.filter((h) => completedMap.get(`${h.id}_${d}`)).length;
    });
    return totalDue > 0 ? Math.round((totalDone / totalDue) * 100) : 0;
  }, [activeHabits, completedMap]);

  const openCreate = () => {
    setEditingHabit(null);
    setTitle('');
    setCategory('Health');
    setFrequency('daily');
    setCustomDays([1, 3, 5]);
    setTargetValue('1');
    setUnit('times');
    setColor('violet');
    setFormOpen(true);
  };

  const openEdit = (habit: Habit) => {
    setEditingHabit(habit);
    setTitle(habit.title);
    setCategory(habit.category);
    setFrequency(habit.frequency);
    setCustomDays(habit.customDays.length ? habit.customDays : [1, 3, 5]);
    setTargetValue(String(habit.targetValue));
    setUnit(habit.unit);
    setColor(habit.color);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        category,
        frequency,
        customDays: frequency === 'daily' ? [] : customDays,
        targetValue: Math.max(1, Number(targetValue) || 1),
        unit: unit.trim() || 'times',
        color,
        archived: false,
      };
      if (editingHabit) {
        await onUpdateHabit(editingHabit.id, payload);
      } else {
        await onCreateHabit(payload);
      }
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const toggleDay = (dayIdx: number) => {
    setCustomDays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx].sort()
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Habit Tracker</h1>
          <p className="text-sm text-slate-400">
            30-day consistency: <span className="font-mono tabular-nums text-cyan-400">{monthlyPerformance}%</span> ·{' '}
            {activeHabits.length} active habits
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Select habit tracking date"
            className="px-3 py-2 rounded-xl bg-[#11182E] border border-white/10 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-violet-500"
          />
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Habit
          </button>
        </div>
      </div>

      {/* Create/Edit Habit Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#11182E] border border-violet-500/30 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">
              {editingHabit ? 'Edit Habit' : 'Create Custom Habit'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-300 mb-1">Habit Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={100}
                placeholder="e.g., Meditate for 15 minutes"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as HabitCategory)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Frequency</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="custom">Custom Days</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Target Value</label>
              <input
                type="number"
                min={1}
                max={10000}
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                maxLength={30}
                placeholder="minutes, glasses, pages"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Accent</label>
              <select
                value={color}
                onChange={(e) => setColor(e.target.value as AccentColor)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
              >
                {COLORS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {frequency !== 'daily' && (
            <div>
              <p className="text-xs text-slate-300 mb-2">Active Days</p>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      customDays.includes(idx)
                        ? 'bg-violet-600 border-violet-500 text-white'
                        : 'bg-slate-900 border-white/10 text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl bg-white/5 text-slate-300 text-sm hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingHabit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      )}

      {/* Habits Grid */}
      {activeHabits.length === 0 ? (
        <div className="rounded-2xl bg-[#11182E]/86 border border-white/10 p-10 text-center">
          <p className="text-slate-300 mb-4">You haven’t added any habits yet.</p>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-violet-600 text-white text-sm font-medium"
          >
            Create Your First Habit
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeHabits.map((habit) => {
            const done = completedMap.get(`${habit.id}_${selectedDate}`) || false;
            const streak = computeHabitStreak(habit.id, habitLogs);
            const due = isHabitDueOnDate(habit, selectedDate);
            return (
              <div
                key={habit.id}
                className={`rounded-2xl bg-[#11182E]/88 border p-5 flex items-center justify-between gap-4 transition-colors ${
                  done ? 'border-emerald-500/40' : 'border-white/10'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onToggleLog(habit, selectedDate)}
                    aria-label={`Mark ${habit.title} as ${done ? 'incomplete' : 'complete'}`}
                    className={`mt-0.5 p-1.5 rounded-xl border transition-colors shrink-0 ${
                      done
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                        : 'bg-slate-900 border-white/15 text-slate-400 hover:border-violet-500/50'
                    }`}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </button>
                  <div className="min-w-0">
                    <h3
                      className={`font-medium text-base truncate ${
                        done ? 'text-slate-300 line-through' : 'text-white'
                      }`}
                    >
                      {habit.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {habit.category} · {habit.targetValue} {habit.unit} · {habit.frequency}
                      {!due ? ' · Rest day' : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-xs text-amber-400 mr-1">
                    <Flame className="w-3.5 h-3.5" />
                    {streak}d
                  </span>
                  <button
                    type="button"
                    onClick={() => openEdit(habit)}
                    aria-label={`Edit ${habit.title}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHabit(habit.id)}
                    aria-label={`Delete ${habit.title}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Analytics + 35-Day Completion Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-[#11182E]/88 border border-white/10 p-6">
          <h2 className="font-display text-lg font-semibold text-white mb-1">Weekly Habit Rate</h2>
          <p className="text-xs text-slate-400 mb-4">Daily completion percentage across the past 7 days</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyPerformance} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={12} domain={[0, 100]} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: 'rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="rate" name="Completion %" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#11182E]/88 border border-white/10 p-6">
          <h2 className="font-display text-lg font-semibold text-white mb-1">35-Day Completion Grid</h2>
          <p className="text-xs text-slate-400 mb-4">Click any day to inspect or update logs</p>
          <div className="grid grid-cols-7 gap-2">
            {calendarDates.map((d) => {
              const due = activeHabits.filter((h) => isHabitDueOnDate(h, d));
              const done = due.filter((h) => completedMap.get(`${h.id}_${d}`)).length;
              const ratio = due.length > 0 ? done / due.length : 0;
              const isSelected = d === selectedDate;
              let bg = 'bg-slate-800/80';
              if (ratio > 0 && ratio < 0.5) bg = 'bg-violet-900/70';
              else if (ratio >= 0.5 && ratio < 1) bg = 'bg-violet-600/80';
              else if (ratio >= 1 && due.length > 0) bg = 'bg-emerald-500';
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDate(d)}
                  title={`${d}: ${done}/${due.length} completed`}
                  className={`aspect-square rounded-lg text-[11px] font-mono tabular-nums flex items-center justify-center transition-transform ${bg} ${
                    isSelected ? 'ring-2 ring-cyan-400 text-white font-semibold' : 'text-slate-200'
                  }`}
                >
                  {d.slice(8)}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-4 pt-3 border-t border-white/10">
            <span>Selected: {selectedDate}</span>
            <span>Less → Complete</span>
          </div>
        </div>
      </div>
    </div>
  );
}
