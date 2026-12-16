import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  limit,
  orderBy,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import { getTodayDateStr } from './dateUtils.ts';
import type {
  ActivityLog,
  Habit,
  HabitLog,
  NotificationPreference,
  Reminder,
  SleepLog,
  StudySession,
  Subject,
  Transaction,
  UserProfile,
} from '../types/lifeos.ts';

const clampStr = (val: string, max: number) => val.trim().slice(0, max);
const clampNum = (val: number, min: number, max: number) => Math.min(max, Math.max(min, Number(val) || 0));

const DEFAULT_HABITS: Array<Omit<Habit, 'id' | 'userId'>> = [
  { title: 'Wake up early', category: 'Health', frequency: 'daily', customDays: [], targetValue: 1, unit: 'check-in', color: 'amber', archived: false },
  { title: 'Drink water', category: 'Health', frequency: 'daily', customDays: [], targetValue: 8, unit: 'glasses', color: 'cyan', archived: false },
  { title: 'Walking', category: 'Fitness', frequency: 'daily', customDays: [], targetValue: 8000, unit: 'steps', color: 'emerald', archived: false },
  { title: 'Studying', category: 'Learning', frequency: 'daily', customDays: [], targetValue: 2, unit: 'hours', color: 'violet', archived: false },
  { title: 'Coding', category: 'Focus', frequency: 'daily', customDays: [], targetValue: 1, unit: 'session', color: 'cyan', archived: false },
  { title: 'Reading', category: 'Learning', frequency: 'daily', customDays: [], targetValue: 20, unit: 'pages', color: 'pink', archived: false },
  { title: 'Workout', category: 'Fitness', frequency: 'daily', customDays: [], targetValue: 45, unit: 'minutes', color: 'emerald', archived: false },
  { title: 'Sleep on time', category: 'Mindfulness', frequency: 'daily', customDays: [], targetValue: 1, unit: 'night', color: 'violet', archived: false },
];

const DEFAULT_REMINDERS = (today: string): Array<Omit<Reminder, 'id' | 'userId'>> => [
  { title: 'Wake up at 6:00 AM', description: 'Start the morning routine hydrated and energized.', dueDate: today, dueTime: '06:00', recurrence: 'daily', completed: false, notifiedAt: '' },
  { title: 'Drink water every 2 hours', description: 'Stay hydrated with a full glass of water.', dueDate: today, dueTime: '10:00', recurrence: 'interval_2h', completed: false, notifiedAt: '' },
  { title: 'Study at 9:00 AM', description: 'Deep focus study block without distractions.', dueDate: today, dueTime: '09:00', recurrence: 'daily', completed: false, notifiedAt: '' },
  { title: 'Go for a walk at 5:00 PM', description: 'Evening outdoor walk to hit your daily step target.', dueDate: today, dueTime: '17:00', recurrence: 'daily', completed: false, notifiedAt: '' },
  { title: 'Sleep at 11:00 PM', description: 'Wind down screens and prepare for restful sleep.', dueDate: today, dueTime: '23:00', recurrence: 'daily', completed: false, notifiedAt: '' },
];

const DEFAULT_SUBJECTS: Array<Omit<Subject, 'id' | 'userId'>> = [
  { name: 'System Design & Coding', color: 'violet', targetHoursPerWeek: 10 },
  { name: 'Mathematics & Logic', color: 'cyan', targetHoursPerWeek: 6 },
  { name: 'Reading & Research', color: 'pink', targetHoursPerWeek: 5 },
];

export async function ensureUserWorkspace(
  userId: string,
  name: string,
  email: string
): Promise<{ profile: UserProfile; notifications: NotificationPreference }> {
  const userPath = `users/${userId}`;
  const prefPath = `users/${userId}/preferences/notifications`;
  try {
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);

    let profile: UserProfile;
    if (!snap.exists()) {
      const cleanName = clampStr(name || email.split('@')[0] || 'Explorer', 100);
      const cleanEmail = clampStr(email || 'user@lifeos.app', 200);
      profile = {
        userId,
        name: cleanName,
        email: cleanEmail,
        currency: 'INR',
        theme: 'midnight',
        dailyStepGoal: 8000,
        dailySleepGoalHours: 8,
        dailyStudyGoalHours: 3,
        monthlyBudget: 30000,
        seededDefaults: false,
      };
      await setDoc(userRef, {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      profile = snap.data() as UserProfile;
    }

    // Seed starter habits, subjects & reminders exactly once
    if (!profile.seededDefaults) {
      const batch = writeBatch(db);
      const today = getTodayDateStr();

      for (const h of DEFAULT_HABITS) {
        const hRef = doc(collection(db, 'users', userId, 'habits'));
        batch.set(hRef, {
          ...h,
          userId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const s of DEFAULT_SUBJECTS) {
        const sRef = doc(collection(db, 'users', userId, 'subjects'));
        batch.set(sRef, {
          ...s,
          userId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const r of DEFAULT_REMINDERS(today)) {
        const rRef = doc(collection(db, 'users', userId, 'reminders'));
        batch.set(rRef, {
          ...r,
          userId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.update(userRef, {
        seededDefaults: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      profile.seededDefaults = true;
    }

    const prefRef = doc(db, 'users', userId, 'preferences', 'notifications');
    const prefSnap = await getDoc(prefRef);
    let notifications: NotificationPreference;
    if (!prefSnap.exists()) {
      notifications = {
        userId,
        inAppEnabled: true,
        browserPushEnabled: false,
        soundEnabled: true,
        quietHoursStart: '23:30',
        quietHoursEnd: '06:00',
        habitReminders: true,
        sleepReminders: true,
        studyAlerts: true,
      };
      await setDoc(prefRef, {
        ...notifications,
        updatedAt: serverTimestamp(),
      });
    } else {
      notifications = prefSnap.data() as NotificationPreference;
    }

    return { profile, notifications };
  } catch (error) {
    return handleFirestoreError(error, OperationType.GET, `${userPath} | ${prefPath}`);
  }
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<
    Pick<
      UserProfile,
      'name' | 'currency' | 'theme' | 'dailyStepGoal' | 'dailySleepGoalHours' | 'dailyStudyGoalHours' | 'monthlyBudget'
    >
  >
) {
  const path = `users/${userId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = clampStr(updates.name, 100) || 'Explorer';
    if (updates.currency !== undefined) payload.currency = updates.currency;
    if (updates.theme !== undefined) payload.theme = updates.theme;
    if (updates.dailyStepGoal !== undefined) payload.dailyStepGoal = clampNum(updates.dailyStepGoal, 500, 100000);
    if (updates.dailySleepGoalHours !== undefined) payload.dailySleepGoalHours = clampNum(updates.dailySleepGoalHours, 3, 14);
    if (updates.dailyStudyGoalHours !== undefined) payload.dailyStudyGoalHours = clampNum(updates.dailyStudyGoalHours, 0.5, 16);
    if (updates.monthlyBudget !== undefined) payload.monthlyBudget = clampNum(updates.monthlyBudget, 0, 100000000);
    await updateDoc(doc(db, 'users', userId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateNotificationPreferences(
  userId: string,
  updates: Partial<Omit<NotificationPreference, 'userId' | 'updatedAt'>>
) {
  const path = `users/${userId}/preferences/notifications`;
  try {
    await updateDoc(doc(db, 'users', userId, 'preferences', 'notifications'), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Generic bounded subcollection loader ---
async function fetchCollection<T>(userId: string, subcol: string, maxRows = 200, orderField = 'createdAt'): Promise<T[]> {
  const path = `users/${userId}/${subcol}`;
  try {
    const q = query(collection(db, 'users', userId, subcol), orderBy(orderField, 'desc'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllUserData(userId: string) {
  const [habits, habitLogs, sleepLogs, activityLogs, subjects, studySessions, transactions, reminders] =
    await Promise.all([
      fetchCollection<Habit>(userId, 'habits', 100),
      fetchCollection<HabitLog>(userId, 'habitLogs', 400, 'date'),
      fetchCollection<SleepLog>(userId, 'sleepLogs', 120, 'date'),
      fetchCollection<ActivityLog>(userId, 'activityLogs', 120, 'date'),
      fetchCollection<Subject>(userId, 'subjects', 60),
      fetchCollection<StudySession>(userId, 'studySessions', 250, 'date'),
      fetchCollection<Transaction>(userId, 'transactions', 300, 'date'),
      fetchCollection<Reminder>(userId, 'reminders', 150, 'dueDate'),
    ]);

  return {
    habits,
    habitLogs,
    sleepLogs,
    activityLogs,
    subjects,
    studySessions,
    transactions,
    reminders,
  };
}

// --- Habits & Habit Logs ---
export async function createHabit(
  userId: string,
  input: Omit<Habit, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<Habit> {
  const path = `users/${userId}/habits`;
  try {
    const data = {
      userId,
      title: clampStr(input.title, 100),
      category: input.category,
      frequency: input.frequency,
      customDays: input.customDays.slice(0, 7),
      targetValue: clampNum(input.targetValue, 1, 10000),
      unit: clampStr(input.unit, 30) || 'times',
      color: input.color,
      archived: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'users', userId, 'habits'), data);
    return { ...data, id: ref.id };
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateHabit(
  userId: string,
  habitId: string,
  updates: Partial<Omit<Habit, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
) {
  const path = `users/${userId}/habits/${habitId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.title !== undefined) payload.title = clampStr(updates.title, 100);
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.frequency !== undefined) payload.frequency = updates.frequency;
    if (updates.customDays !== undefined) payload.customDays = updates.customDays.slice(0, 7);
    if (updates.targetValue !== undefined) payload.targetValue = clampNum(updates.targetValue, 1, 10000);
    if (updates.unit !== undefined) payload.unit = clampStr(updates.unit, 30);
    if (updates.color !== undefined) payload.color = updates.color;
    if (updates.archived !== undefined) payload.archived = updates.archived;
    await updateDoc(doc(db, 'users', userId, 'habits', habitId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeHabit(userId: string, habitId: string) {
  const path = `users/${userId}/habits/${habitId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'habits', habitId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleHabitLog(
  userId: string,
  habitId: string,
  date: string,
  completed: boolean,
  value: number
): Promise<HabitLog> {
  const logId = `${habitId}_${date}`;
  const path = `users/${userId}/habitLogs/${logId}`;
  try {
    const ref = doc(db, 'users', userId, 'habitLogs', logId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        completed,
        value: clampNum(value, 0, 10000),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId,
        habitId,
        date,
        completed,
        value: clampNum(value, 0, 10000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { id: logId, userId, habitId, date, completed, value };
  } catch (error) {
    return handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Sleep Logs ---
export async function createSleepLog(
  userId: string,
  input: Omit<SleepLog, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<SleepLog> {
  const path = `users/${userId}/sleepLogs`;
  try {
    const data = {
      userId,
      date: input.date,
      bedtime: clampStr(input.bedtime, 40),
      wakeTime: clampStr(input.wakeTime, 40),
      durationHours: clampNum(input.durationHours, 0.25, 24),
      quality: clampNum(input.quality, 1, 5),
      notes: clampStr(input.notes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'users', userId, 'sleepLogs'), data);
    return { ...data, id: ref.id };
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeSleepLog(userId: string, logId: string) {
  const path = `users/${userId}/sleepLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'sleepLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Activity / Walking & Fitness Logs ---
export async function createActivityLog(
  userId: string,
  input: Omit<ActivityLog, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<ActivityLog> {
  const path = `users/${userId}/activityLogs`;
  try {
    const data = {
      userId,
      date: input.date,
      steps: clampNum(input.steps ?? 0, 0, 200000),
      distanceKm: clampNum(input.distanceKm ?? 0, 0, 500),
      workoutMinutes: clampNum(input.workoutMinutes ?? 0, 0, 1440),
      workoutType: clampStr(input.workoutType ?? '', 80),
      caloriesBurned: clampNum(input.caloriesBurned ?? 0, 0, 20000),
      notes: clampStr(input.notes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'users', userId, 'activityLogs'), data);
    return { ...data, id: ref.id };
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeActivityLog(userId: string, logId: string) {
  const path = `users/${userId}/activityLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'activityLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Subjects & Study Sessions ---
export async function createSubject(
  userId: string,
  input: Omit<Subject, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<Subject> {
  const path = `users/${userId}/subjects`;
  try {
    const data = {
      userId,
      name: clampStr(input.name, 80),
      color: input.color,
      targetHoursPerWeek: clampNum(input.targetHoursPerWeek, 0, 100),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'users', userId, 'subjects'), data);
    return { ...data, id: ref.id };
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeSubject(userId: string, subjectId: string) {
  const path = `users/${userId}/subjects/${subjectId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'subjects', subjectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createStudySession(
  userId: string,
  input: Omit<StudySession, 'id' | 'userId' | 'createdAt'>
): Promise<StudySession> {
  const path = `users/${userId}/studySessions`;
  try {
    const data = {
      userId,
      subjectId: input.subjectId,
      subjectName: clampStr(input.subjectName, 80),
      date: input.date,
      durationMinutes: clampNum(input.durationMinutes, 1, 1440),
      mode: input.mode,
      notes: clampStr(input.notes, 300),
      createdAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'users', userId, 'studySessions'), data);
    return { ...data, id: ref.id };
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeStudySession(userId: string, sessionId: string) {
  const path = `users/${userId}/studySessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'studySessions', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Transactions ---
export async function createTransaction(
  userId: string,
  input: Omit<Transaction, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<Transaction> {
  const path = `users/${userId}/transactions`;
  try {
    const data = {
      userId,
      type: input.type,
      amount: clampNum(input.amount, 0.01, 100000000),
      category: input.category,
      title: clampStr(input.title, 120),
      date: input.date,
      notes: clampStr(input.notes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'users', userId, 'transactions'), data);
    return { ...data, id: ref.id };
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTransaction(
  userId: string,
  txId: string,
  updates: Partial<Omit<Transaction, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
) {
  const path = `users/${userId}/transactions/${txId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.type !== undefined) payload.type = updates.type;
    if (updates.amount !== undefined) payload.amount = clampNum(updates.amount, 0.01, 100000000);
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.title !== undefined) payload.title = clampStr(updates.title, 120);
    if (updates.date !== undefined) payload.date = updates.date;
    if (updates.notes !== undefined) payload.notes = clampStr(updates.notes, 300);
    await updateDoc(doc(db, 'users', userId, 'transactions', txId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeTransaction(userId: string, txId: string) {
  const path = `users/${userId}/transactions/${txId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'transactions', txId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Reminders ---
export async function createReminder(
  userId: string,
  input: Omit<Reminder, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<Reminder> {
  const path = `users/${userId}/reminders`;
  try {
    const data = {
      userId,
      title: clampStr(input.title, 120),
      description: clampStr(input.description, 400),
      dueDate: input.dueDate,
      dueTime: input.dueTime,
      recurrence: input.recurrence,
      completed: input.completed,
      notifiedAt: clampStr(input.notifiedAt || '', 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'users', userId, 'reminders'), data);
    return { ...data, id: ref.id };
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateReminder(
  userId: string,
  reminderId: string,
  updates: Partial<Omit<Reminder, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
) {
  const path = `users/${userId}/reminders/${reminderId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.title !== undefined) payload.title = clampStr(updates.title, 120);
    if (updates.description !== undefined) payload.description = clampStr(updates.description, 400);
    if (updates.dueDate !== undefined) payload.dueDate = updates.dueDate;
    if (updates.dueTime !== undefined) payload.dueTime = updates.dueTime;
    if (updates.recurrence !== undefined) payload.recurrence = updates.recurrence;
    if (updates.completed !== undefined) payload.completed = updates.completed;
    if (updates.notifiedAt !== undefined) payload.notifiedAt = clampStr(updates.notifiedAt, 40);
    await updateDoc(doc(db, 'users', userId, 'reminders', reminderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeReminder(userId: string, reminderId: string) {
  const path = `users/${userId}/reminders/${reminderId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'reminders', reminderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
