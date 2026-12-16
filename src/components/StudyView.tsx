import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { BookOpen, Pause, Play, Plus, RotateCcw, Square, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatMinutesAsHours,
  getLastNDates,
  getShortDayLabel,
  getTodayDateStr,
} from '../lib/dateUtils.ts';
import type { AccentColor, StudyMode, StudySession, Subject } from '../types/lifeos.ts';

interface StudyViewProps {
  subjects: Subject[];
  studySessions: StudySession[];
  studyGoalHours: number;
  onCreateSubject: (input: Omit<Subject, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteSubject: (id: string) => Promise<void>;
  onCreateSession: (input: Omit<StudySession, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  onDeleteSession: (id: string) => Promise<void>;
  onPomodoroNotify?: (message: string) => void;
}

const PALETTE: Record<AccentColor, string> = {
  violet: '#8B5CF6',
  cyan: '#06B6D4',
  emerald: '#22C55E',
  amber: '#F59E0B',
  pink: '#EC4899',
};

const FOCUS_SEC = 25 * 60;
const BREAK_SEC = 5 * 60;

export function StudyView({
  subjects,
  studySessions,
  studyGoalHours,
  onCreateSubject,
  onDeleteSubject,
  onCreateSession,
  onDeleteSession,
  onPomodoroNotify,
}: StudyViewProps) {
  const today = getTodayDateStr();
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id || '');
  const [timerMode, setTimerMode] = useState<'pomodoro' | 'timer'>('pomodoro');
  const [pomodoroPhase, setPomodoroPhase] = useState<'focus' | 'break'>('focus');
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SEC);
  const [elapsedSec, setElapsedSec] = useState(0);

  // New subject form
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState<AccentColor>('violet');
  const [newSubjectTarget, setNewSubjectTarget] = useState('6');

  // Manual log form
  const [manualMinutes, setManualMinutes] = useState('45');
  const [manualDate, setManualDate] = useState(today);
  const [manualNotes, setManualNotes] = useState('');
  const [reportRange, setReportRange] = useState<'weekly' | 'monthly'>('weekly');

  const activeSubject =
    subjects.find((s) => s.id === selectedSubjectId) || subjects[0] || null;

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!selectedSubjectId && subjects[0]?.id) {
      setSelectedSubjectId(subjects[0].id);
    }
  }, [selectedSubjectId, subjects]);

  useEffect(() => {
    if (!running) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }

    timerRef.current = window.setInterval(() => {
      if (timerMode === 'pomodoro') {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            if (pomodoroPhase === 'focus') {
              if (activeSubject) {
                onCreateSession({
                  subjectId: activeSubject.id,
                  subjectName: activeSubject.name,
                  date: getTodayDateStr(),
                  durationMinutes: 25,
                  mode: 'pomodoro',
                  notes: 'Completed 25m Pomodoro focus block',
                }).catch(console.error);
              }
              onPomodoroNotify?.('25-minute focus complete! Take a 5-minute break.');
              setPomodoroPhase('break');
              return BREAK_SEC;
            } else {
              onPomodoroNotify?.('Break finished! Ready for your next focus block.');
              setPomodoroPhase('focus');
              setRunning(false);
              return FOCUS_SEC;
            }
          }
          return prev - 1;
        });
      } else {
        setElapsedSec((prev) => prev + 1);
      }
    }, 1000);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [activeSubject, onCreateSession, onPomodoroNotify, pomodoroPhase, running, timerMode]);

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleStopAndSaveTimer = async () => {
    setRunning(false);
    const mins =
      timerMode === 'pomodoro'
        ? Math.max(1, Math.round((FOCUS_SEC - secondsLeft) / 60))
        : Math.max(1, Math.round(elapsedSec / 60));

    if (activeSubject && mins >= 1 && (timerMode === 'timer' ? elapsedSec >= 30 : FOCUS_SEC - secondsLeft >= 30)) {
      await onCreateSession({
        subjectId: activeSubject.id,
        subjectName: activeSubject.name,
        date: getTodayDateStr(),
        durationMinutes: mins,
        mode: timerMode,
        notes: `${timerMode === 'pomodoro' ? 'Pomodoro' : 'Stopwatch'} session`,
      });
    }
    setElapsedSec(0);
    setPomodoroPhase('focus');
    setSecondsLeft(FOCUS_SEC);
  };

  const handleAddSubject = async (e: FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    await onCreateSubject({
      name: newSubjectName.trim(),
      color: newSubjectColor,
      targetHoursPerWeek: Math.max(0, Number(newSubjectTarget) || 5),
    });
    setNewSubjectName('');
  };

  const handleManualLog = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeSubject) return;
    const mins = Math.max(1, Number(manualMinutes) || 30);
    await onCreateSession({
      subjectId: activeSubject.id,
      subjectName: activeSubject.name,
      date: manualDate,
      durationMinutes: mins,
      mode: 'manual',
      notes: manualNotes.trim(),
    });
    setManualNotes('');
  };

  const todayMinutes = useMemo(
    () =>
      studySessions
        .filter((s) => s.date === today)
        .reduce((acc, s) => acc + s.durationMinutes, 0),
    [studySessions, today]
  );

  const subjectBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; minutes: number; color: string }>();
    studySessions.forEach((s) => {
      const sub = subjects.find((x) => x.id === s.subjectId);
      const col = sub ? PALETTE[sub.color] : '#8B5CF6';
      const existing = map.get(s.subjectName) || { name: s.subjectName, minutes: 0, color: col };
      existing.minutes += s.durationMinutes;
      map.set(s.subjectName, existing);
    });
    return Array.from(map.values()).map((item) => ({
      ...item,
      hours: Math.round((item.minutes / 60) * 10) / 10,
    }));
  }, [studySessions, subjects]);

  const studyReportChart = useMemo(() => {
    const dates = getLastNDates(reportRange === 'weekly' ? 7 : 30);
    return dates.map((d) => {
      const mins = studySessions
        .filter((s) => s.date === d)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      return {
        label: reportRange === 'weekly' ? getShortDayLabel(d) : d.slice(5),
        hours: Math.round((mins / 60) * 100) / 100,
      };
    });
  }, [reportRange, studySessions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Study &amp; Focus</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Today: <span className="font-mono tabular-nums text-violet-600 dark:text-violet-300">{formatMinutesAsHours(todayMinutes)}</span>{' '}
            of {studyGoalHours}h daily target
          </p>
        </div>
      </div>

      {/* Timer + Subject Management */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Focus / Pomodoro Timer */}
        <div className="lg:col-span-6 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setTimerMode('pomodoro');
                    setPomodoroPhase('focus');
                    setSecondsLeft(FOCUS_SEC);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    timerMode === 'pomodoro'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Pomodoro 25/5
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setTimerMode('timer');
                    setElapsedSec(0);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    timerMode === 'timer'
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Free Timer
                </button>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {timerMode === 'pomodoro'
                  ? pomodoroPhase === 'focus'
                    ? 'Focus Block'
                    : '5m Break'
                  : 'Stopwatch'}
              </span>
            </div>

            <div className="mb-5">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1.5">Active Subject</label>
              <select
                value={activeSubject?.id || ''}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              >
                {subjects.length === 0 ? (
                  <option value="">Create a subject first</option>
                ) : (
                  subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="py-6 text-center rounded-2xl bg-slate-100 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 mb-5">
              <p className="font-mono tabular-nums text-5xl sm:text-6xl font-bold tracking-tight text-slate-900 dark:text-white">
                {timerMode === 'pomodoro' ? formatTimer(secondsLeft) : formatTimer(elapsedSec)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                {activeSubject ? activeSubject.name : 'Select or add a subject'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={!activeSubject}
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white text-sm font-medium disabled:opacity-40"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {running ? 'Pause' : 'Start'}
            </button>

            <button
              type="button"
              disabled={!activeSubject}
              onClick={handleStopAndSaveTimer}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 dark:bg-emerald-600/20 border border-emerald-500/40 text-emerald-700 dark:text-emerald-200 hover:bg-emerald-500/25 dark:hover:bg-emerald-600/30 text-sm font-medium disabled:opacity-40"
            >
              <Square className="w-4 h-4" />
              Stop &amp; Save
            </button>

            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setPomodoroPhase('focus');
                setSecondsLeft(FOCUS_SEC);
                setElapsedSec(0);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-transparent text-slate-700 dark:text-slate-300 text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
        </div>

        {/* Subjects & Manual Log */}
        <div className="lg:col-span-6 space-y-6">
          <form
            onSubmit={handleAddSubject}
            className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 space-y-3"
          >
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Subjects</h2>
            <div className="flex flex-wrap gap-2">
              {subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-slate-200"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: PALETTE[sub.color] || '#8B5CF6' }}
                  />
                  <span>{sub.name}</span>
                  <button
                    type="button"
                    onClick={() => onDeleteSubject(sub.id)}
                    aria-label={`Remove ${sub.name}`}
                    className="text-slate-400 hover:text-rose-500 dark:text-slate-500 dark:hover:text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2">
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="Add new subject"
                maxLength={80}
                className="sm:col-span-6 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              />
              <select
                value={newSubjectColor}
                onChange={(e) => setNewSubjectColor(e.target.value as AccentColor)}
                className="sm:col-span-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              >
                <option value="violet">Violet</option>
                <option value="cyan">Cyan</option>
                <option value="emerald">Emerald</option>
                <option value="amber">Amber</option>
                <option value="pink">Pink</option>
              </select>
              <button
                type="submit"
                className="sm:col-span-3 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
          </form>

          <form
            onSubmit={handleManualLog}
            className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 space-y-3"
          >
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Log Study Session Manually</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Date</label>
                <input
                  type="date"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Duration (minutes)</label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={manualMinutes}
                  onChange={(e) => setManualMinutes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <input
              type="text"
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              placeholder="Topic covered or chapter notes"
              maxLength={300}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={!activeSubject}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-transparent text-slate-800 dark:text-white text-sm font-medium disabled:opacity-40"
            >
              Record Study Session
            </button>
          </form>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Study Hours Report</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setReportRange('weekly')}
                className={`px-3 py-1 rounded-lg text-xs font-medium ${
                  reportRange === 'weekly'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setReportRange('monthly')}
                className={`px-3 py-1 rounded-lg text-xs font-medium ${
                  reportRange === 'monthly'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studyReportChart} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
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
                <Bar dataKey="hours" name="Hours" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">Subject Breakdown</h2>
          {subjectBreakdown.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
              <BookOpen className="w-6 h-6 mx-auto mb-2 text-violet-500 dark:text-violet-400 opacity-60" />
              Complete a study block to visualize subject distribution.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={subjectBreakdown}
                    dataKey="hours"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {subjectBreakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--chart-tooltip-bg)',
                      borderColor: 'var(--chart-tooltip-border)',
                      borderRadius: '12px',
                      color: 'var(--chart-tooltip-text)',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Session Log */}
      <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">Recorded Study Sessions</h2>
        {studySessions.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">No study sessions logged yet.</p>
        ) : (
          <div className="divide-y divide-slate-200/70 dark:divide-white/5">
            {studySessions.slice(0, 15).map((s) => (
              <div key={s.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{s.subjectName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {s.date} · {s.mode} {s.notes ? `· ${s.notes}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono tabular-nums text-sm font-semibold text-cyan-600 dark:text-cyan-400">
                    {s.durationMinutes}m
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(s.id)}
                    aria-label="Delete study session"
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
  );
}
