export const ACTIVITY_TYPES = ['walking', 'running', 'strength', 'yoga', 'cycling', 'hiit', 'sports'];

export const ACTIVITY_CONFIGS = {
  walking: {
    id: 'walking',
    label: 'Walking',
    shortLabel: 'Walking',
    color: '#22C55E',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    activeTabClass: 'bg-emerald-600 text-white border-emerald-500 dark:border-emerald-400/50',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-500',
    saveLabel: 'Save Walking Activity',
    updateLabel: 'Update Walking Activity',
    description: 'Steps, distance, pace & optional GPS route',
  },
  running: {
    id: 'running',
    label: 'Running',
    shortLabel: 'Running',
    color: '#06B6D4',
    badgeClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    activeTabClass: 'bg-cyan-600 text-white border-cyan-500 dark:border-cyan-400/50',
    buttonClass: 'bg-cyan-600 hover:bg-cyan-500',
    saveLabel: 'Save Running Session',
    updateLabel: 'Update Running Session',
    description: 'Distance, pace (min/km), speed & GPS route',
  },
  strength: {
    id: 'strength',
    label: 'Strength Training / Gym',
    shortLabel: 'Strength',
    color: '#8B5CF6',
    badgeClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    activeTabClass: 'bg-violet-600 text-white border-violet-500 dark:border-violet-400/50',
    buttonClass: 'bg-violet-600 hover:bg-violet-500',
    saveLabel: 'Save Strength Workout',
    updateLabel: 'Update Strength Workout',
    description: 'Exercises, sets, reps, weight & total volume',
  },
  yoga: {
    id: 'yoga',
    label: 'Yoga',
    shortLabel: 'Yoga',
    color: '#EC4899',
    badgeClass: 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/30',
    activeTabClass: 'bg-pink-600 text-white border-pink-500 dark:border-pink-400/50',
    buttonClass: 'bg-pink-600 hover:bg-pink-500',
    saveLabel: 'Save Yoga Session',
    updateLabel: 'Update Yoga Session',
    description: 'Style, difficulty, duration & poses completed',
  },
  cycling: {
    id: 'cycling',
    label: 'Cycling',
    shortLabel: 'Cycling',
    color: '#F59E0B',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    activeTabClass: 'bg-amber-600 text-white border-amber-500 dark:border-amber-400/50',
    buttonClass: 'bg-amber-600 hover:bg-amber-500',
    saveLabel: 'Save Cycling Ride',
    updateLabel: 'Update Cycling Ride',
    description: 'Distance, speed, elevation gain & GPS route',
  },
  hiit: {
    id: 'hiit',
    label: 'HIIT',
    shortLabel: 'HIIT',
    color: '#F43F5E',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    activeTabClass: 'bg-rose-600 text-white border-rose-500 dark:border-rose-400/50',
    buttonClass: 'bg-rose-600 hover:bg-rose-500',
    saveLabel: 'Save HIIT Workout',
    updateLabel: 'Update HIIT Workout',
    description: 'Work/rest intervals, rounds & circuits',
  },
  sports: {
    id: 'sports',
    label: 'Sports',
    shortLabel: 'Sports',
    color: '#3B82F6',
    badgeClass: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
    activeTabClass: 'bg-blue-600 text-white border-blue-500 dark:border-blue-400/50',
    buttonClass: 'bg-blue-600 hover:bg-blue-500',
    saveLabel: 'Save Sports Session',
    updateLabel: 'Update Sports Session',
    description: 'Sport type, intensity, match stats & score',
  },
};

export const MUSCLE_GROUPS = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Abs'];
export const YOGA_TYPES = ['Hatha', 'Vinyasa', 'Power Yoga', 'Meditation'];
export const DIFFICULTY_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const SPORT_INTENSITIES = ['Low', 'Moderate', 'High', 'Peak'];

export const SPORT_TYPES = [
  'Cricket',
  'Football',
  'Basketball',
  'Badminton',
  'Tennis',
  'Swimming',
  'Table Tennis',
  'Volleyball',
  'Other',
];

export const SPORTS_STAT_TEMPLATES = {
  Cricket: ['Runs Scored', 'Wickets Taken', 'Overs Bowled'],
  Football: ['Goals', 'Assists', 'Shots on Target'],
  Basketball: ['Points', 'Rebounds', 'Assists'],
  Badminton: ['Games Won', 'Smashes', 'Rallies Won'],
  Tennis: ['Sets Won', 'Aces', 'Winners'],
  Swimming: ['Laps', 'Pool Length (m)', 'Stroke'],
  'Table Tennis': ['Games Won', 'Points Scored', 'Aces'],
  Volleyball: ['Sets Won', 'Spikes', 'Blocks'],
  Other: ['Key Metric 1', 'Key Metric 2', 'Key Metric 3'],
};

export function roundTo(value, decimals = 2) {
  const num = Number(value) || 0;
  const factor = 10 ** decimals;
  return Math.round(num * factor) / factor;
}

export function calcSpeedKmh(distanceKm, durationMinutes) {
  const dist = Number(distanceKm) || 0;
  const mins = Number(durationMinutes) || 0;
  if (dist <= 0 || mins <= 0) return 0;
  return roundTo(dist / (mins / 60), 2);
}

export function calcPaceMinPerKm(distanceKm, durationMinutes) {
  const dist = Number(distanceKm) || 0;
  const mins = Number(durationMinutes) || 0;
  if (dist <= 0 || mins <= 0) return 0;
  return roundTo(mins / dist, 2);
}

export function formatPaceMinPerKm(paceDecimal) {
  const val = Number(paceDecimal) || 0;
  if (val <= 0) return '—';
  const mins = Math.floor(val);
  const secs = Math.round((val - mins) * 60);
  if (secs === 60) {
    return `${mins + 1}:00 /km`;
  }
  return `${mins}:${String(secs).padStart(2, '0')} /km`;
}

export function calcStrengthVolumeKg(exercises = []) {
  return roundTo(
    exercises.reduce((total, ex) => {
      const sets = Array.isArray(ex?.sets) ? ex.sets : [];
      const exVol = sets.reduce(
        (sum, s) => sum + (Math.max(0, Number(s?.weightKg) || 0) * Math.max(0, Number(s?.reps) || 0)),
        0
      );
      return total + exVol;
    }, 0),
    1
  );
}

export function calcHiitDurationMinutes(workIntervalSec, restIntervalSec, rounds, exerciseCount = 1) {
  const work = Math.max(0, Number(workIntervalSec) || 0);
  const rest = Math.max(0, Number(restIntervalSec) || 0);
  const r = Math.max(1, Number(rounds) || 1);
  const ex = Math.max(1, Number(exerciseCount) || 1);
  const totalSec = (work + rest) * r * ex;
  return Math.max(1, Math.round(totalSec / 60));
}

function mapLegacyWorkoutType(workoutType) {
  const raw = String(workoutType || '').toLowerCase();
  if (raw.includes('walk')) return 'walking';
  if (raw.includes('run') || raw.includes('jog')) return 'running';
  if (raw.includes('strength') || raw.includes('gym') || raw.includes('weight')) return 'strength';
  if (raw.includes('cycl') || raw.includes('bike')) return 'cycling';
  if (raw.includes('yoga') || raw.includes('meditat')) return 'yoga';
  if (raw.includes('hiit') || raw.includes('interval')) return 'hiit';
  if (raw.includes('sport') || raw.includes('cricket') || raw.includes('football') || raw.includes('tennis') || raw.includes('badminton') || raw.includes('basketball')) {
    return 'sports';
  }
  return 'walking';
}

export function normalizeActivityLog(log) {
  if (!log) return null;

  if (log.activityType && ACTIVITY_CONFIGS[log.activityType] && log.details) {
    return {
      ...log,
      duration: Number(log.duration) || 0,
      notes: log.notes || '',
      isLegacy: false,
    };
  }

  const inferredType = mapLegacyWorkoutType(log.workoutType);
  const duration = Number(log.workoutMinutes) || 0;
  const steps = Number(log.steps) || 0;
  const distanceKm = Number(log.distanceKm) || 0;
  const caloriesBurned = Number(log.caloriesBurned) || 0;

  let details = {};
  if (inferredType === 'walking') {
    details = {
      steps,
      distanceKm,
      avgSpeedKmh: calcSpeedKmh(distanceKm, duration),
      gpsEnabled: false,
      gpsRoute: [],
      gpsSummary: '',
    };
  } else if (inferredType === 'running') {
    details = {
      distanceKm,
      avgPaceMinPerKm: calcPaceMinPerKm(distanceKm, duration),
      avgSpeedKmh: calcSpeedKmh(distanceKm, duration),
      steps,
      gpsEnabled: false,
      gpsRoute: [],
      gpsSummary: '',
    };
  } else if (inferredType === 'cycling') {
    details = {
      distanceKm,
      avgSpeedKmh: calcSpeedKmh(distanceKm, duration),
      maxSpeedKmh: 0,
      elevationGainM: 0,
      gpsEnabled: false,
      gpsRoute: [],
      gpsSummary: '',
    };
  } else if (inferredType === 'strength') {
    details = {
      workoutName: log.workoutType || 'Strength Session',
      muscleGroups: ['Chest'],
      exercises: [{ name: log.workoutType || 'Workout', sets: [{ weightKg: 0, reps: 10 }] }],
      restDurationSec: 60,
      totalVolumeKg: 0,
    };
  } else if (inferredType === 'yoga') {
    details = {
      yogaType: 'Hatha',
      difficulty: 'Beginner',
      posesCompleted: [],
    };
  } else if (inferredType === 'hiit') {
    details = {
      workoutName: log.workoutType || 'HIIT Session',
      exercises: ['Circuit'],
      workIntervalSec: 40,
      restIntervalSec: 20,
      rounds: 5,
      difficulty: 'Intermediate',
    };
  } else {
    details = {
      sportType: log.workoutType || 'Other',
      intensity: 'Moderate',
      sportStats: [],
      score: '',
    };
  }

  return {
    id: log.id,
    userId: log.userId,
    date: log.date,
    activityType: inferredType,
    duration,
    notes: log.notes || '',
    details,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
    isLegacy: true,
    legacyMeta: {
      steps,
      distanceKm,
      workoutMinutes: duration,
      workoutType: log.workoutType || 'Walking',
      caloriesBurned,
    },
  };
}

export function getWalkingStepsFromLog(rawLog) {
  const norm = normalizeActivityLog(rawLog);
  if (!norm) return 0;
  if (norm.activityType === 'walking') {
    return Number(norm.details?.steps) || 0;
  }
  return 0;
}

export function getAllCardioStepsFromLog(rawLog) {
  const norm = normalizeActivityLog(rawLog);
  if (!norm) return 0;
  if (norm.activityType === 'walking' || norm.activityType === 'running') {
    return Number(norm.details?.steps) || 0;
  }
  return 0;
}

export function getDistanceKmFromLog(rawLog) {
  const norm = normalizeActivityLog(rawLog);
  if (!norm) return 0;
  if (norm.activityType === 'walking' || norm.activityType === 'running' || norm.activityType === 'cycling') {
    return Number(norm.details?.distanceKm) || 0;
  }
  return 0;
}

export function computeFitnessSummary(rawLogs = []) {
  const summary = {
    walkingSteps: 0,
    walkingDistanceKm: 0,
    runningDistanceKm: 0,
    runningSteps: 0,
    cyclingDistanceKm: 0,
    strengthSessions: 0,
    strengthTotalVolumeKg: 0,
    yogaMinutes: 0,
    yogaHours: 0,
    hiitSessions: 0,
    sportsMinutes: 0,
    sportsHours: 0,
    totalDurationMinutes: 0,
    totalSessions: 0,
  };

  rawLogs.forEach((raw) => {
    const log = normalizeActivityLog(raw);
    if (!log) return;
    summary.totalSessions += 1;
    summary.totalDurationMinutes += Number(log.duration) || 0;

    const d = log.details || {};
    if (log.activityType === 'walking') {
      summary.walkingSteps += Number(d.steps) || 0;
      summary.walkingDistanceKm += Number(d.distanceKm) || 0;
    } else if (log.activityType === 'running') {
      summary.runningDistanceKm += Number(d.distanceKm) || 0;
      summary.runningSteps += Number(d.steps) || 0;
    } else if (log.activityType === 'cycling') {
      summary.cyclingDistanceKm += Number(d.distanceKm) || 0;
    } else if (log.activityType === 'strength') {
      summary.strengthSessions += 1;
      summary.strengthTotalVolumeKg += Number(d.totalVolumeKg) || 0;
    } else if (log.activityType === 'yoga') {
      summary.yogaMinutes += Number(log.duration) || 0;
    } else if (log.activityType === 'hiit') {
      summary.hiitSessions += 1;
    } else if (log.activityType === 'sports') {
      summary.sportsMinutes += Number(log.duration) || 0;
    }
  });

  summary.walkingDistanceKm = roundTo(summary.walkingDistanceKm, 2);
  summary.runningDistanceKm = roundTo(summary.runningDistanceKm, 2);
  summary.cyclingDistanceKm = roundTo(summary.cyclingDistanceKm, 2);
  summary.strengthTotalVolumeKg = roundTo(summary.strengthTotalVolumeKg, 1);
  summary.yogaHours = roundTo(summary.yogaMinutes / 60, 1);
  summary.sportsHours = roundTo(summary.sportsMinutes / 60, 1);

  return summary;
}

export function getActivityPrimaryTitle(rawLog) {
  const log = normalizeActivityLog(rawLog);
  if (!log) return 'Activity';
  const d = log.details || {};
  switch (log.activityType) {
    case 'walking':
      return `${(Number(d.steps) || 0).toLocaleString()} steps walk`;
    case 'running':
      return `${roundTo(d.distanceKm, 2)} km run`;
    case 'strength':
      return d.workoutName || 'Strength Workout';
    case 'yoga':
      return `${d.yogaType || 'Yoga'} Session`;
    case 'cycling':
      return `${roundTo(d.distanceKm, 2)} km ride`;
    case 'hiit':
      return d.workoutName || 'HIIT Circuit';
    case 'sports':
      return d.sportType || 'Sports';
    default:
      return ACTIVITY_CONFIGS[log.activityType]?.label || 'Activity';
  }
}

export function getActivityHighlights(rawLog) {
  const log = normalizeActivityLog(rawLog);
  if (!log) return [];
  const d = log.details || {};

  switch (log.activityType) {
    case 'walking': {
      const items = [
        `${(Number(d.steps) || 0).toLocaleString()} steps`,
        `${roundTo(d.distanceKm, 2)} km`,
      ];
      if (d.avgSpeedKmh > 0) items.push(`${roundTo(d.avgSpeedKmh, 1)} km/h`);
      if (d.gpsEnabled) items.push('GPS');
      return items;
    }
    case 'running': {
      const items = [`${roundTo(d.distanceKm, 2)} km`];
      if (d.avgPaceMinPerKm > 0) items.push(formatPaceMinPerKm(d.avgPaceMinPerKm));
      if (d.avgSpeedKmh > 0) items.push(`${roundTo(d.avgSpeedKmh, 1)} km/h`);
      if (d.steps > 0) items.push(`${Number(d.steps).toLocaleString()} steps`);
      if (d.gpsEnabled) items.push('GPS');
      return items;
    }
    case 'strength': {
      const exCount = Array.isArray(d.exercises) ? d.exercises.length : 0;
      const items = [
        `${exCount} ${exCount === 1 ? 'exercise' : 'exercises'}`,
        `${(Number(d.totalVolumeKg) || 0).toLocaleString()} kg volume`,
      ];
      if (Array.isArray(d.muscleGroups) && d.muscleGroups.length > 0) {
        items.push(d.muscleGroups.slice(0, 3).join(', '));
      }
      return items;
    }
    case 'yoga': {
      const posesCount = Array.isArray(d.posesCompleted) ? d.posesCompleted.length : 0;
      const items = [d.yogaType || 'Yoga', d.difficulty || 'Beginner'];
      if (posesCount > 0) items.push(`${posesCount} poses`);
      return items;
    }
    case 'cycling': {
      const items = [`${roundTo(d.distanceKm, 2)} km`];
      if (d.avgSpeedKmh > 0) items.push(`${roundTo(d.avgSpeedKmh, 1)} km/h avg`);
      if (d.elevationGainM > 0) items.push(`${Math.round(d.elevationGainM)}m elev`);
      if (d.gpsEnabled) items.push('GPS');
      return items;
    }
    case 'hiit': {
      const exCount = Array.isArray(d.exercises) ? d.exercises.length : 0;
      return [
        `${d.workIntervalSec || 0}s/${d.restIntervalSec || 0}s`,
        `${d.rounds || 1} rounds`,
        `${exCount} ${exCount === 1 ? 'move' : 'moves'}`,
        d.difficulty || 'Intermediate',
      ];
    }
    case 'sports': {
      const items = [d.sportType || 'Sport', `${d.intensity || 'Moderate'} intensity`];
      if (d.score) items.push(`Score: ${d.score}`);
      return items;
    }
    default:
      return [];
  }
}

export function captureCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = roundTo(pos.coords.latitude, 5);
        const lng = roundTo(pos.coords.longitude, 5);
        resolve(`${lat},${lng}`);
      },
      (err) => {
        reject(new Error(err.message || 'Unable to capture GPS coordinates.'));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );
  });
}
