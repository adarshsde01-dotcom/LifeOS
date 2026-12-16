export type NavSection =
  | 'dashboard'
  | 'habits'
  | 'sleep'
  | 'fitness'
  | 'study'
  | 'money'
  | 'reminders'
  | 'analytics'
  | 'settings';

export type AccentColor = 'violet' | 'cyan' | 'emerald' | 'amber' | 'pink';
export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';
export type ThemeStyle = 'midnight' | 'aurora' | 'slate';

export type HabitCategory = 'Health' | 'Focus' | 'Fitness' | 'Mindfulness' | 'Learning';
export type HabitFrequency = 'daily' | 'weekly' | 'custom';

export type TransactionType = 'income' | 'expense';
export type TransactionCategory =
  | 'Food'
  | 'Travel'
  | 'Shopping'
  | 'Education'
  | 'Bills'
  | 'Entertainment'
  | 'Salary'
  | 'Freelance'
  | 'Investments'
  | 'Others';

export type ReminderRecurrence = 'none' | 'daily' | 'weekly' | 'interval_2h' | 'custom';
export type StudyMode = 'timer' | 'pomodoro' | 'manual';

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  currency: CurrencyCode;
  theme: ThemeStyle;
  dailyStepGoal: number;
  dailySleepGoalHours: number;
  dailyStudyGoalHours: number;
  monthlyBudget: number;
  seededDefaults: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Habit {
  id: string;
  userId: string;
  title: string;
  category: HabitCategory;
  frequency: HabitFrequency;
  customDays: number[]; // 0 = Sun .. 6 = Sat
  targetValue: number;
  unit: string;
  color: AccentColor;
  archived: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HabitLog {
  id: string;
  userId: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  value: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SleepLog {
  id: string;
  userId: string;
  date: string;
  bedtime: string;
  wakeTime: string;
  durationHours: number;
  quality: number; // 1..5
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type FitnessActivityType =
  | 'walking'
  | 'running'
  | 'strength'
  | 'yoga'
  | 'cycling'
  | 'hiit'
  | 'sports';

export interface ActivityLog {
  id: string;
  userId: string;
  date: string;
  activityType?: FitnessActivityType;
  duration?: number;
  details?: Record<string, unknown>;
  // Legacy optional fields preserved for backward compatibility
  steps?: number;
  distanceKm?: number;
  workoutMinutes?: number;
  workoutType?: string;
  caloriesBurned?: number;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Subject {
  id: string;
  userId: string;
  name: string;
  color: AccentColor;
  targetHoursPerWeek: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudySession {
  id: string;
  userId: string;
  subjectId: string;
  subjectName: string;
  date: string;
  durationMinutes: number;
  mode: StudyMode;
  notes: string;
  createdAt?: unknown;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  title: string;
  date: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Reminder {
  id: string;
  userId: string;
  title: string;
  description: string;
  dueDate: string;
  dueTime: string;
  recurrence: ReminderRecurrence;
  completed: boolean;
  notifiedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationPreference {
  userId: string;
  inAppEnabled: boolean;
  browserPushEnabled: boolean;
  soundEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  habitReminders: boolean;
  sleepReminders: boolean;
  studyAlerts: boolean;
  updatedAt?: unknown;
}

export interface InAppNotification {
  id: string;
  reminderId: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  kind: 'due' | 'overdue' | 'pomodoro' | 'info';
}
