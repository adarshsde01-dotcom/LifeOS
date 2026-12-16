import type { CurrencyCode, Habit, HabitLog, SleepLog } from '../types/lifeos.ts';

export function getTodayDateStr(): string {
  const now = new Date();
  return formatDateYMD(now);
}

export function formatDateYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLastNDates(n: number): string[] {
  const result: string[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    result.push(formatDateYMD(d));
  }
  return result;
}

export function getShortDayLabel(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

export function getReadableDate(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getMonthKey(ymd: string): string {
  return ymd.slice(0, 7);
}

export function calculateSleepDuration(bedtime: string, wakeTime: string): number {
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  if (Number.isNaN(bh) || Number.isNaN(bm) || Number.isNaN(wh) || Number.isNaN(wm)) {
    return 0;
  }
  let startMin = bh * 60 + bm;
  let endMin = wh * 60 + wm;
  if (endMin <= startMin) {
    endMin += 24 * 60;
  }
  const hours = (endMin - startMin) / 60;
  return Math.round(hours * 100) / 100;
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const localeMap: Record<CurrencyCode, string> = {
    INR: 'en-IN',
    USD: 'en-US',
    EUR: 'de-DE',
    GBP: 'en-GB',
  };
  try {
    return new Intl.NumberFormat(localeMap[currency] || 'en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `₹${amount.toLocaleString('en-IN')}`;
  }
}

export function formatMinutesAsHours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function isHabitDueOnDate(habit: Habit, ymd: string): boolean {
  if (habit.archived) return false;
  if (habit.frequency === 'daily') return true;
  const [y, m, d] = ymd.split('-').map(Number);
  const dayOfWeek = new Date(y, m - 1, d).getDay();
  if (habit.frequency === 'weekly') {
    if (habit.customDays.length > 0) {
      return habit.customDays.includes(dayOfWeek);
    }
    return dayOfWeek === 0 || dayOfWeek === 6 || dayOfWeek === 1;
  }
  if (habit.frequency === 'custom') {
    return habit.customDays.length === 0 ? true : habit.customDays.includes(dayOfWeek);
  }
  return true;
}

export function computeHabitStreak(habitId: string, logs: HabitLog[]): number {
  const completedDates = new Set(
    logs.filter((l) => l.habitId === habitId && l.completed).map((l) => l.date)
  );
  if (completedDates.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  const todayStr = formatDateYMD(cursor);

  // If not completed today yet, start checking from yesterday
  if (!completedDates.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let i = 0; i < 365; i++) {
    const key = formatDateYMD(cursor);
    if (completedDates.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function computeOverallHabitStreak(habits: Habit[], logs: HabitLog[]): number {
  const activeHabits = habits.filter((h) => !h.archived);
  if (activeHabits.length === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  const todayStr = formatDateYMD(cursor);
  const hasAnyToday = logs.some((l) => l.date === todayStr && l.completed);
  if (!hasAnyToday) {
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let i = 0; i < 365; i++) {
    const key = formatDateYMD(cursor);
    const anyCompleted = logs.some((l) => l.date === key && l.completed);
    if (anyCompleted) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function computeSleepConsistency(sleepLogs: SleepLog[]): number {
  if (sleepLogs.length < 2) return sleepLogs.length === 1 ? 100 : 0;
  const durations = sleepLogs.slice(0, 14).map((s) => s.durationHours);
  const mean = durations.reduce((a, b) => a + b, 0) / durations.length;
  const variance = durations.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / durations.length;
  const stdDev = Math.sqrt(variance);
  const score = Math.max(0, Math.min(100, Math.round(100 - stdDev * 25)));
  return score;
}

export function getNextRecurrenceDate(dueDate: string, dueTime: string, recurrence: string): { dueDate: string; dueTime: string } {
  const [y, m, d] = dueDate.split('-').map(Number);
  const [hh, mm] = dueTime.split(':').map(Number);
  const dt = new Date(y, m - 1, d, hh, mm);

  if (recurrence === 'interval_2h') {
    dt.setHours(dt.getHours() + 2);
  } else if (recurrence === 'daily') {
    dt.setDate(dt.getDate() + 1);
  } else if (recurrence === 'weekly') {
    dt.setDate(dt.getDate() + 7);
  } else {
    dt.setDate(dt.getDate() + 1);
  }

  return {
    dueDate: formatDateYMD(dt),
    dueTime: `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`,
  };
}
