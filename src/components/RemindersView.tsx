import { useMemo, useState, type FormEvent } from 'react';
import { Bell, BellRing, CheckCircle2, Clock, Edit3, Plus, Trash2, X } from 'lucide-react';
import { getTodayDateStr } from '../lib/dateUtils.ts';
import type { Reminder, ReminderRecurrence } from '../types/lifeos.ts';

interface RemindersViewProps {
  reminders: Reminder[];
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestPermission: () => Promise<void>;
  onSendTestNotification: () => void;
  onCreateReminder: (input: Omit<Reminder, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateReminder: (id: string, updates: Partial<Omit<Reminder, 'id' | 'userId'>>) => Promise<void>;
  onCompleteReminder: (reminder: Reminder) => Promise<void>;
  onDeleteReminder: (id: string) => Promise<void>;
}

const RECURRENCE_OPTIONS: Array<{ value: ReminderRecurrence; label: string }> = [
  { value: 'none', label: 'One-time' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'interval_2h', label: 'Every 2 hours' },
  { value: 'custom', label: 'Custom repeat' },
];

export function RemindersView({
  reminders,
  notificationPermission,
  onRequestPermission,
  onSendTestNotification,
  onCreateReminder,
  onUpdateReminder,
  onCompleteReminder,
  onDeleteReminder,
}: RemindersViewProps) {
  const today = getTodayDateStr();
  const [filter, setFilter] = useState<'upcoming' | 'overdue' | 'completed'>('upcoming');
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [dueTime, setDueTime] = useState('09:00');
  const [recurrence, setRecurrence] = useState<ReminderRecurrence>('daily');
  const [saving, setSaving] = useState(false);

  const nowStr = useMemo(() => {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${getTodayDateStr()}T${hh}:${mm}`;
  }, []);

  const categorized = useMemo(() => {
    const overdue: Reminder[] = [];
    const upcoming: Reminder[] = [];
    const completed: Reminder[] = [];

    reminders.forEach((r) => {
      if (r.completed) {
        completed.push(r);
      } else if (`${r.dueDate}T${r.dueTime}` < nowStr) {
        overdue.push(r);
      } else {
        upcoming.push(r);
      }
    });

    const sortFn = (a: Reminder, b: Reminder) =>
      `${a.dueDate}T${a.dueTime}`.localeCompare(`${b.dueDate}T${b.dueTime}`);
    overdue.sort(sortFn);
    upcoming.sort(sortFn);
    return { overdue, upcoming, completed };
  }, [nowStr, reminders]);

  const activeList =
    filter === 'overdue'
      ? categorized.overdue
      : filter === 'completed'
      ? categorized.completed
      : categorized.upcoming;

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setDueDate(today);
    setDueTime('09:00');
    setRecurrence('daily');
  };

  const startEdit = (r: Reminder) => {
    setEditing(r);
    setTitle(r.title);
    setDescription(r.description);
    setDueDate(r.dueDate);
    setDueTime(r.dueTime);
    setRecurrence(r.recurrence);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        dueDate,
        dueTime,
        recurrence,
        completed: false,
        notifiedAt: '',
      };
      if (editing) {
        await onUpdateReminder(editing.id, payload);
      } else {
        await onCreateReminder(payload);
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Reminders &amp; Notifications</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {categorized.upcoming.length} upcoming · {categorized.overdue.length} overdue ·{' '}
            {categorized.completed.length} completed
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
            <button
              type="button"
              onClick={onRequestPermission}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/40 text-amber-700 dark:text-amber-200 hover:bg-amber-500/25 dark:hover:bg-amber-500/30 text-xs font-medium"
            >
              <BellRing className="w-4 h-4" />
              Enable Browser Notifications
            </button>
          )}
          <button
            type="button"
            onClick={onSendTestNotification}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-transparent text-xs font-medium text-slate-800 dark:text-white"
          >
            <Bell className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            Test Alert
          </button>
        </div>
      </div>

      {/* Browser & Background Push Status Info */}
      <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Browser Push Status:{' '}
            <span
              className={
                notificationPermission === 'granted'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : notificationPermission === 'denied'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-amber-600 dark:text-amber-400'
              }
            >
              {notificationPermission === 'granted'
                ? 'Active (Notifications API + Service Worker)'
                : notificationPermission === 'denied'
                ? 'Blocked in browser settings'
                : notificationPermission === 'unsupported'
                ? 'Unsupported in this browser'
                : 'Permission pending'}
            </span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Reminders sync in Firestore and trigger live in-app + browser Service Worker notifications. For closed-tab push delivery, deploy the included Firebase Cloud Scheduler function in docs.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create / Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {editing ? 'Edit Reminder' : 'Create Reminder'}
            </h2>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={120}
              placeholder="e.g., Drink water or Study at 9:00 AM"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={400}
              placeholder="Optional context or checklist details"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Time</label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Recurrence</label>
            <select
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as ReminderRecurrence)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            >
              {RECURRENCE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving...' : editing ? 'Save Reminder' : 'Schedule Reminder'}
          </button>
        </form>

        {/* Reminder List */}
        <div className="lg:col-span-7 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setFilter('upcoming')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  filter === 'upcoming' ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Upcoming ({categorized.upcoming.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('overdue')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  filter === 'overdue' ? 'bg-amber-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Overdue ({categorized.overdue.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('completed')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  filter === 'completed' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Completed ({categorized.completed.length})
              </button>
            </div>
          </div>

          {activeList.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              <Clock className="w-6 h-6 mx-auto mb-2 text-slate-400 dark:text-slate-500" />
              No {filter} reminders right now.
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-white/5">
              {activeList.map((rem) => (
                <div key={rem.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onCompleteReminder(rem)}
                      aria-label={`Mark ${rem.title} complete`}
                      className={`mt-0.5 p-1.5 rounded-lg border transition-colors shrink-0 ${
                        rem.completed
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-white/15 text-slate-400 hover:border-emerald-500 dark:hover:border-emerald-400'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          rem.completed ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {rem.title}
                      </p>
                      {rem.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{rem.description}</p>
                      )}
                      <p className="text-xs font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
                        {rem.dueDate} · {rem.dueTime} · {rem.recurrence}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(rem)}
                      aria-label={`Edit ${rem.title}`}
                      className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteReminder(rem.id)}
                      aria-label={`Delete ${rem.title}`}
                      className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
