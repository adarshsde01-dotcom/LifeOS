import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Edit3, Flame, Plus, Trash2, X } from 'lucide-react';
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
  formatDateYMD,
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
  const todayStr = getTodayDateStr();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const [y, m] = todayStr.split('-').map(Number);
    return { year: y, month: m - 1 };
  });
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

  useEffect(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    if (!Number.isNaN(y) && !Number.isNaN(m)) {
      setCalendarMonth({ year: y, month: m - 1 });
    }
  }, [selectedDate]);

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  const calendarMonthMeta = useMemo(() => {
    const { year, month } = calendarMonth;
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const label = new Date(year, month, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    const days = Array.from({ length: daysInMonth }, (_, idx) => {
      const dayNum = idx + 1;
      const ymd = formatDateYMD(new Date(year, month, dayNum));
      return { dayNum, ymd };
    });
    return { label, firstDayOfWeek, days };
  }, [calendarMonth]);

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
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Habit Tracker</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            30-day consistency: <span className="font-mono tabular-nums text-cyan-600 dark:text-cyan-400">{monthlyPerformance}%</span> ·{' '}
            {activeHabits.length} active habits
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Select habit tracking date"
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#11182E] border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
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
          className="rounded-2xl bg-white/95 dark:bg-[#11182E] border border-violet-500/30 shadow-sm dark:shadow-none p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {editingHabit ? 'Edit Habit' : 'Create Custom Habit'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Habit Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={100}
                placeholder="e.g., Meditate for 15 minutes"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as HabitCategory)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Frequency</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="custom">Custom Days</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Target Value</label>
              <input
                type="number"
                min={1}
                max={10000}
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                maxLength={30}
                placeholder="minutes, glasses, pages"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Accent</label>
              <select
                value={color}
                onChange={(e) => setColor(e.target.value as AccentColor)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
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
              <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">Active Days</p>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      customDays.includes(idx)
                        ? 'bg-violet-600 border-violet-500 text-white'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-white/10 text-slate-600 dark:text-slate-400'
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
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 text-sm hover:bg-slate-200 dark:hover:bg-white/10"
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
        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/86 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-10 text-center">
          <p className="text-slate-600 dark:text-slate-300 mb-4">You haven’t added any habits yet.</p>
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
                className={`rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border shadow-sm dark:shadow-none p-5 flex items-center justify-between gap-4 transition-colors ${
                  done ? 'border-emerald-500/40' : 'border-slate-200 dark:border-white/10'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onToggleLog(habit, selectedDate)}
                    aria-label={`Mark ${habit.title} as ${done ? 'incomplete' : 'complete'}`}
                    className={`mt-0.5 p-1.5 rounded-xl border transition-colors shrink-0 ${
                      done
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-600 dark:text-emerald-400'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-white/15 text-slate-400 hover:border-violet-500/50'
                    }`}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </button>
                  <div className="min-w-0">
                    <h3
                      className={`font-medium text-base truncate ${
                        done ? 'text-slate-400 dark:text-slate-300 line-through' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {habit.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {habit.category} · {habit.targetValue} {habit.unit} · {habit.frequency}
                      {!due ? ' · Rest day' : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-xs text-amber-600 dark:text-amber-400 mr-1">
                    <Flame className="w-3.5 h-3.5" />
                    {streak}d
                  </span>
                  <button
                    type="button"
                    onClick={() => openEdit(habit)}
                    aria-label={`Edit ${habit.title}`}
                    className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHabit(habit.id)}
                    aria-label={`Delete ${habit.title}`}
                    className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Analytics + Real Monthly Completion Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-1">Weekly Habit Rate</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Daily completion percentage across the past 7 days</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyPerformance} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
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
                <Bar dataKey="rate" name="Completion %" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {calendarMonthMeta.label}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth((prev) =>
                    prev.month === 0
                      ? { year: prev.year - 1, month: 11 }
                      : { year: prev.year, month: prev.month - 1 }
                  )
                }
                aria-label="Previous month"
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth((prev) =>
                    prev.month === 11
                      ? { year: prev.year + 1, month: 0 }
                      : { year: prev.year, month: prev.month + 1 }
                  )
                }
                aria-label="Next month"
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Click any day to inspect or update logs</p>

          <div className="grid grid-cols-7 gap-1.5 mb-1.5">
            {WEEKDAYS.map((dayName) => (
              <div
                key={dayName}
                className="text-center text-[11px] font-medium text-slate-500 dark:text-slate-400 py-1"
              >
                {dayName}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: calendarMonthMeta.firstDayOfWeek }).map((_, idx) => (
              <div key={`empty_${idx}`} aria-hidden="true" className="aspect-square" />
            ))}
            {calendarMonthMeta.days.map(({ dayNum, ymd }) => {
              const due = activeHabits.filter((h) => isHabitDueOnDate(h, ymd));
              const done = due.filter((h) => completedMap.get(`${h.id}_${ymd}`)).length;
              const ratio = due.length > 0 ? done / due.length : 0;
              const isSelected = ymd === selectedDate;
              const isToday = ymd === todayStr;
              const isFuture = ymd > todayStr;

              let bg = 'bg-slate-200/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-300/70 dark:hover:bg-white/15';
              if (ratio > 0 && ratio < 0.5) {
                bg = 'bg-violet-200 dark:bg-violet-900/70 text-violet-900 dark:text-slate-100 hover:bg-violet-300/80 dark:hover:bg-violet-800/80';
              } else if (ratio >= 0.5 && ratio < 1) {
                bg = 'bg-violet-500 dark:bg-violet-600/80 text-white hover:bg-violet-600';
              } else if (ratio >= 1 && due.length > 0) {
                bg = 'bg-emerald-500 text-white hover:bg-emerald-600';
              }

              return (
                <button
                  key={ymd}
                  type="button"
                  onClick={() => setSelectedDate(ymd)}
                  title={`${ymd}: ${done}/${due.length} completed`}
                  className={`aspect-square rounded-lg text-xs font-mono tabular-nums flex items-center justify-center transition-colors ${bg} ${
                    isFuture && ratio === 0 ? 'opacity-50' : ''
                  } ${
                    isSelected
                      ? 'ring-2 ring-cyan-500 dark:ring-cyan-400 font-semibold'
                      : isToday
                      ? 'border border-cyan-500 dark:border-cyan-400/60 font-semibold'
                      : ''
                  }`}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-4 pt-3 border-t border-slate-200 dark:border-white/10">
            <span className="font-mono tabular-nums">Selected: {selectedDate}</span>
            <div className="flex items-center gap-1.5">
              <span>Less</span>
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-200 dark:bg-slate-800/80 inline-block" />
              <span className="w-2.5 h-2.5 rounded-sm bg-violet-200 dark:bg-violet-900/70 inline-block" />
              <span className="w-2.5 h-2.5 rounded-sm bg-violet-500 dark:bg-violet-600/80 inline-block" />
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
              <span>Done</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
