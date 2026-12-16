import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import {
  ACTIVITY_TYPES,
  DIFFICULTY_LEVELS,
  MUSCLE_GROUPS,
  SPORT_INTENSITIES,
  YOGA_TYPES,
  calcPaceMinPerKm,
  calcSpeedKmh,
  calcStrengthVolumeKg,
  roundTo,
} from './fitnessUtils.js';

const clampStr = (val, max) => String(val ?? '').trim().slice(0, max);
const clampNum = (val, min, max) => Math.min(max, Math.max(min, Number(val) || 0));

function sanitizeGpsRoute(route) {
  if (!Array.isArray(route)) return [];
  return route
    .map((pt) => clampStr(pt, 60))
    .filter(Boolean)
    .slice(0, 50);
}

export function sanitizeActivityPayload(input) {
  const activityType = ACTIVITY_TYPES.includes(input?.activityType)
    ? input.activityType
    : 'walking';
  const date = clampStr(input?.date, 10);
  const duration = clampNum(Math.round(Number(input?.duration) || 0), 0, 1440);
  const notes = clampStr(input?.notes || '', 500);
  const raw = input?.details || {};

  let details = {};

  if (activityType === 'walking') {
    const steps = clampNum(Math.round(Number(raw.steps) || 0), 0, 200000);
    const distanceKm = clampNum(roundTo(raw.distanceKm, 2), 0, 500);
    details = {
      steps,
      distanceKm,
      avgSpeedKmh: clampNum(calcSpeedKmh(distanceKm, duration), 0, 100),
      gpsEnabled: Boolean(raw.gpsEnabled),
      gpsRoute: sanitizeGpsRoute(raw.gpsRoute),
      gpsSummary: clampStr(raw.gpsSummary || '', 160),
    };
  } else if (activityType === 'running') {
    const distanceKm = clampNum(roundTo(raw.distanceKm, 2), 0, 500);
    details = {
      distanceKm,
      avgPaceMinPerKm: clampNum(calcPaceMinPerKm(distanceKm, duration), 0, 120),
      avgSpeedKmh: clampNum(calcSpeedKmh(distanceKm, duration), 0, 100),
      steps: clampNum(Math.round(Number(raw.steps) || 0), 0, 200000),
      gpsEnabled: Boolean(raw.gpsEnabled),
      gpsRoute: sanitizeGpsRoute(raw.gpsRoute),
      gpsSummary: clampStr(raw.gpsSummary || '', 160),
    };
  } else if (activityType === 'strength') {
    const rawGroups = Array.isArray(raw.muscleGroups)
      ? raw.muscleGroups.filter((g) => MUSCLE_GROUPS.includes(g))
      : [];
    const muscleGroups = rawGroups.length > 0 ? rawGroups.slice(0, 7) : ['Chest'];

    const rawExercises = Array.isArray(raw.exercises) ? raw.exercises : [];
    const exercises = rawExercises
      .map((ex) => {
        const name = clampStr(ex?.name, 100);
        const sets = (Array.isArray(ex?.sets) ? ex.sets : [])
          .map((s) => ({
            weightKg: clampNum(roundTo(s?.weightKg, 2), 0, 2000),
            reps: clampNum(Math.round(Number(s?.reps) || 1), 1, 500),
          }))
          .slice(0, 30);
        return { name, sets };
      })
      .filter((ex) => ex.name.length >= 1 && ex.sets.length >= 1)
      .slice(0, 30);

    const safeExercises =
      exercises.length > 0
        ? exercises
        : [{ name: 'Strength Exercise', sets: [{ weightKg: 0, reps: 10 }] }];

    details = {
      workoutName: clampStr(raw.workoutName, 100) || 'Strength Workout',
      muscleGroups,
      exercises: safeExercises,
      restDurationSec: clampNum(Math.round(Number(raw.restDurationSec) || 0), 0, 600),
      totalVolumeKg: clampNum(calcStrengthVolumeKg(safeExercises), 0, 1000000),
    };
  } else if (activityType === 'yoga') {
    const yogaType = YOGA_TYPES.includes(raw.yogaType) ? raw.yogaType : 'Hatha';
    const difficulty = DIFFICULTY_LEVELS.includes(raw.difficulty) ? raw.difficulty : 'Beginner';
    const posesCompleted = (Array.isArray(raw.posesCompleted) ? raw.posesCompleted : [])
      .map((p) => clampStr(p, 80))
      .filter(Boolean)
      .slice(0, 40);

    details = {
      yogaType,
      difficulty,
      posesCompleted,
    };
  } else if (activityType === 'cycling') {
    const distanceKm = clampNum(roundTo(raw.distanceKm, 2), 0, 1000);
    details = {
      distanceKm,
      avgSpeedKmh: clampNum(calcSpeedKmh(distanceKm, duration), 0, 150),
      maxSpeedKmh: clampNum(roundTo(raw.maxSpeedKmh, 1), 0, 200),
      elevationGainM: clampNum(Math.round(Number(raw.elevationGainM) || 0), 0, 20000),
      gpsEnabled: Boolean(raw.gpsEnabled),
      gpsRoute: sanitizeGpsRoute(raw.gpsRoute),
      gpsSummary: clampStr(raw.gpsSummary || '', 160),
    };
  } else if (activityType === 'hiit') {
    const exercises = (Array.isArray(raw.exercises) ? raw.exercises : [])
      .map((m) => clampStr(m, 80))
      .filter(Boolean)
      .slice(0, 30);

    details = {
      workoutName: clampStr(raw.workoutName, 100) || 'HIIT Session',
      exercises: exercises.length > 0 ? exercises : ['HIIT Circuit'],
      workIntervalSec: clampNum(Math.round(Number(raw.workIntervalSec) || 30), 5, 600),
      restIntervalSec: clampNum(Math.round(Number(raw.restIntervalSec) || 15), 0, 600),
      rounds: clampNum(Math.round(Number(raw.rounds) || 1), 1, 100),
      difficulty: DIFFICULTY_LEVELS.includes(raw.difficulty) ? raw.difficulty : 'Intermediate',
    };
  } else if (activityType === 'sports') {
    const sportStats = (Array.isArray(raw.sportStats) ? raw.sportStats : [])
      .map((st) => ({
        label: clampStr(st?.label, 50),
        value: clampStr(st?.value, 60),
      }))
      .filter((st) => st.label.length >= 1)
      .slice(0, 12);

    details = {
      sportType: clampStr(raw.sportType, 60) || 'Sports',
      intensity: SPORT_INTENSITIES.includes(raw.intensity) ? raw.intensity : 'Moderate',
      sportStats,
      score: clampStr(raw.score || '', 80),
    };
  }

  return {
    date,
    activityType,
    duration,
    notes,
    details,
  };
}

export async function createMultiActivityLog(userId, input) {
  const path = `users/${userId}/activityLogs`;
  try {
    const sanitized = sanitizeActivityPayload(input);
    const data = {
      userId,
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'users', userId, 'activityLogs'), data);
    return { ...sanitized, userId, id: ref.id };
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMultiActivityLog(userId, logId, input) {
  const path = `users/${userId}/activityLogs/${logId}`;
  try {
    const ref = doc(db, 'users', userId, 'activityLogs', logId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Activity log not found.');
    }
    const existingData = snap.data();
    const sanitized = sanitizeActivityPayload(input);
    await setDoc(ref, {
      userId: existingData.userId || userId,
      ...sanitized,
      createdAt: existingData.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...sanitized, userId, id: logId };
  } catch (error) {
    return handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMultiActivityLog(userId, logId) {
  const path = `users/${userId}/activityLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'activityLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
