import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Compass,
  Loader2,
  MapPin,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { getTodayDateStr } from '../../lib/dateUtils.ts';
import {
  ACTIVITY_CONFIGS,
  ACTIVITY_TYPES,
  DIFFICULTY_LEVELS,
  MUSCLE_GROUPS,
  SPORTS_STAT_TEMPLATES,
  SPORT_INTENSITIES,
  SPORT_TYPES,
  YOGA_TYPES,
  calcHiitDurationMinutes,
  calcPaceMinPerKm,
  calcSpeedKmh,
  calcStrengthVolumeKg,
  captureCurrentPosition,
  formatPaceMinPerKm,
  normalizeActivityLog,
  roundTo,
} from '../../lib/fitnessUtils.js';
import { ActivityIcon } from './ActivityIcon.jsx';

const COMMON_YOGA_POSES = [
  'Sun Salutation',
  'Downward Dog',
  'Warrior II',
  'Tree Pose',
  'Cobra Pose',
  "Child's Pose",
  'Bridge Pose',
  'Shavasana',
];

function createDefaultFormState(today, initialActivity = null) {
  const norm = initialActivity ? normalizeActivityLog(initialActivity) : null;
  const activityType = norm?.activityType || 'walking';
  const d = norm?.details || {};

  const sportRaw = d.sportType || 'Cricket';
  const isPresetSport = SPORT_TYPES.includes(sportRaw) && sportRaw !== 'Other';

  return {
    activityType,
    date: norm?.date || today,
    notes: norm?.notes || '',
    // Walking
    walkSteps: activityType === 'walking' ? String(d.steps ?? 5000) : '5000',
    walkDistanceKm: activityType === 'walking' ? String(d.distanceKm ?? 3.8) : '3.8',
    walkDuration: activityType === 'walking' ? String(norm?.duration ?? 45) : '45',
    walkGpsEnabled: activityType === 'walking' ? Boolean(d.gpsEnabled) : false,
    walkGpsRoute: activityType === 'walking' && Array.isArray(d.gpsRoute) ? d.gpsRoute : [],
    walkGpsSummary: activityType === 'walking' ? d.gpsSummary || '' : '',
    // Running
    runDistanceKm: activityType === 'running' ? String(d.distanceKm ?? 5) : '5',
    runDuration: activityType === 'running' ? String(norm?.duration ?? 30) : '30',
    runSteps: activityType === 'running' && d.steps ? String(d.steps) : '',
    runGpsEnabled: activityType === 'running' ? Boolean(d.gpsEnabled) : false,
    runGpsRoute: activityType === 'running' && Array.isArray(d.gpsRoute) ? d.gpsRoute : [],
    runGpsSummary: activityType === 'running' ? d.gpsSummary || '' : '',
    // Strength
    strengthWorkoutName:
      activityType === 'strength' ? d.workoutName || 'Upper Body Strength' : 'Upper Body Strength',
    strengthMuscleGroups:
      activityType === 'strength' && Array.isArray(d.muscleGroups) && d.muscleGroups.length > 0
        ? d.muscleGroups
        : ['Chest', 'Triceps'],
    strengthExercises:
      activityType === 'strength' && Array.isArray(d.exercises) && d.exercises.length > 0
        ? d.exercises.map((ex) => ({
            name: ex.name || '',
            sets: Array.isArray(ex.sets) && ex.sets.length > 0
              ? ex.sets.map((s) => ({
                  weightKg: String(s.weightKg ?? 0),
                  reps: String(s.reps ?? 10),
                }))
              : [{ weightKg: '20', reps: '12' }],
          }))
        : [
            {
              name: 'Bench Press',
              sets: [
                { weightKg: '20', reps: '12' },
                { weightKg: '30', reps: '10' },
                { weightKg: '35', reps: '8' },
              ],
            },
          ],
    strengthRestSec: activityType === 'strength' ? String(d.restDurationSec ?? 90) : '90',
    strengthDuration: activityType === 'strength' ? String(norm?.duration ?? 50) : '50',
    // Yoga
    yogaType: activityType === 'yoga' ? d.yogaType || 'Vinyasa' : 'Vinyasa',
    yogaDuration: activityType === 'yoga' ? String(norm?.duration ?? 30) : '30',
    yogaDifficulty: activityType === 'yoga' ? d.difficulty || 'Beginner' : 'Beginner',
    yogaPoses:
      activityType === 'yoga' && Array.isArray(d.posesCompleted) ? d.posesCompleted : [],
    // Cycling
    cycleDistanceKm: activityType === 'cycling' ? String(d.distanceKm ?? 15) : '15',
    cycleDuration: activityType === 'cycling' ? String(norm?.duration ?? 45) : '45',
    cycleMaxSpeedKmh: activityType === 'cycling' && d.maxSpeedKmh ? String(d.maxSpeedKmh) : '',
    cycleElevationM: activityType === 'cycling' && d.elevationGainM ? String(d.elevationGainM) : '',
    cycleGpsEnabled: activityType === 'cycling' ? Boolean(d.gpsEnabled) : false,
    cycleGpsRoute: activityType === 'cycling' && Array.isArray(d.gpsRoute) ? d.gpsRoute : [],
    cycleGpsSummary: activityType === 'cycling' ? d.gpsSummary || '' : '',
    // HIIT
    hiitWorkoutName: activityType === 'hiit' ? d.workoutName || 'Tabata Conditioning' : 'Tabata Conditioning',
    hiitExercises:
      activityType === 'hiit' && Array.isArray(d.exercises) && d.exercises.length > 0
        ? d.exercises
        : ['Burpees', 'Mountain Climbers', 'Jump Squats'],
    hiitWorkSec: activityType === 'hiit' ? String(d.workIntervalSec ?? 40) : '40',
    hiitRestSec: activityType === 'hiit' ? String(d.restIntervalSec ?? 20) : '20',
    hiitRounds: activityType === 'hiit' ? String(d.rounds ?? 4) : '4',
    hiitDuration: activityType === 'hiit' ? String(norm?.duration ?? 12) : '12',
    hiitAutoDuration: activityType !== 'hiit',
    hiitDifficulty: activityType === 'hiit' ? d.difficulty || 'Intermediate' : 'Intermediate',
    // Sports
    sportSelect: activityType === 'sports' ? (isPresetSport ? sportRaw : 'Other') : 'Cricket',
    sportCustomName: activityType === 'sports' && !isPresetSport ? sportRaw : '',
    sportDuration: activityType === 'sports' ? String(norm?.duration ?? 60) : '60',
    sportIntensity: activityType === 'sports' ? d.intensity || 'High' : 'High',
    sportStats:
      activityType === 'sports' && Array.isArray(d.sportStats) && d.sportStats.length > 0
        ? d.sportStats
        : SPORTS_STAT_TEMPLATES.Cricket.map((label) => ({ label, value: '' })),
    sportScore: activityType === 'sports' ? d.score || '' : '',
  };
}

export function DynamicActivityForm({
  initialActivity = null,
  onSubmit,
  onCancelEdit = null,
}) {
  const today = getTodayDateStr();
  const isEditing = Boolean(initialActivity);
  const [form, setForm] = useState(() => createDefaultFormState(today, initialActivity));
  const [poseInput, setPoseInput] = useState('');
  const [hiitMoveInput, setHiitMoveInput] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [walkDistManual, setWalkDistManual] = useState(false);

  useEffect(() => {
    setForm(createDefaultFormState(today, initialActivity));
    setFormError('');
    setGpsError('');
    setWalkDistManual(Boolean(initialActivity));
  }, [initialActivity, today]);

  const activeConfig = ACTIVITY_CONFIGS[form.activityType] || ACTIVITY_CONFIGS.walking;

  // Live auto-calculations
  const walkAvgSpeed = useMemo(
    () => calcSpeedKmh(form.walkDistanceKm, form.walkDuration),
    [form.walkDistanceKm, form.walkDuration]
  );

  const runAvgSpeed = useMemo(
    () => calcSpeedKmh(form.runDistanceKm, form.runDuration),
    [form.runDistanceKm, form.runDuration]
  );

  const runAvgPace = useMemo(
    () => calcPaceMinPerKm(form.runDistanceKm, form.runDuration),
    [form.runDistanceKm, form.runDuration]
  );

  const cycleAvgSpeed = useMemo(
    () => calcSpeedKmh(form.cycleDistanceKm, form.cycleDuration),
    [form.cycleDistanceKm, form.cycleDuration]
  );

  const strengthParsedExercises = useMemo(
    () =>
      form.strengthExercises.map((ex) => ({
        name: ex.name.trim(),
        sets: ex.sets.map((s) => ({
          weightKg: Math.max(0, Number(s.weightKg) || 0),
          reps: Math.max(1, Math.round(Number(s.reps) || 0)),
        })),
      })),
    [form.strengthExercises]
  );

  const strengthTotalVolume = useMemo(
    () => calcStrengthVolumeKg(strengthParsedExercises),
    [strengthParsedExercises]
  );

  const estimatedHiitDuration = useMemo(
    () =>
      calcHiitDurationMinutes(
        form.hiitWorkSec,
        form.hiitRestSec,
        form.hiitRounds,
        form.hiitExercises.length
      ),
    [form.hiitWorkSec, form.hiitRestSec, form.hiitRounds, form.hiitExercises.length]
  );

  useEffect(() => {
    if (form.activityType === 'hiit' && form.hiitAutoDuration) {
      setForm((prev) => ({ ...prev, hiitDuration: String(estimatedHiitDuration) }));
    }
  }, [estimatedHiitDuration, form.activityType, form.hiitAutoDuration]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFormError('');
  };

  const handleCaptureGps = async (routeKey, summaryKey, enabledKey) => {
    setGpsLoading(true);
    setGpsError('');
    try {
      const coord = await captureCurrentPosition();
      setForm((prev) => {
        const existingRoute = Array.isArray(prev[routeKey]) ? prev[routeKey] : [];
        const nextRoute = [...existingRoute, coord].slice(-50);
        const summary =
          nextRoute.length === 1
            ? `Start: ${nextRoute[0]}`
            : `${nextRoute.length} GPS points (${nextRoute[0]} → ${nextRoute[nextRoute.length - 1]})`;
        return {
          ...prev,
          [enabledKey]: true,
          [routeKey]: nextRoute,
          [summaryKey]: summary,
        };
      });
    } catch (err) {
      setGpsError(err instanceof Error ? err.message : 'Unable to capture GPS location.');
    } finally {
      setGpsLoading(false);
    }
  };

  // Strength helpers
  const toggleMuscleGroup = (group) => {
    setForm((prev) => {
      const exists = prev.strengthMuscleGroups.includes(group);
      const next = exists
        ? prev.strengthMuscleGroups.filter((g) => g !== group)
        : [...prev.strengthMuscleGroups, group];
      return { ...prev, strengthMuscleGroups: next };
    });
    setFormError('');
  };

  const addStrengthExercise = () => {
    setForm((prev) => ({
      ...prev,
      strengthExercises: [
        ...prev.strengthExercises,
        { name: '', sets: [{ weightKg: '20', reps: '10' }] },
      ],
    }));
  };

  const removeStrengthExercise = (exIdx) => {
    setForm((prev) => ({
      ...prev,
      strengthExercises: prev.strengthExercises.filter((_, idx) => idx !== exIdx),
    }));
  };

  const updateExerciseName = (exIdx, name) => {
    setForm((prev) => ({
      ...prev,
      strengthExercises: prev.strengthExercises.map((ex, idx) =>
        idx === exIdx ? { ...ex, name } : ex
      ),
    }));
    setFormError('');
  };

  const addSetToExercise = (exIdx) => {
    setForm((prev) => ({
      ...prev,
      strengthExercises: prev.strengthExercises.map((ex, idx) => {
        if (idx !== exIdx) return ex;
        const lastSet = ex.sets[ex.sets.length - 1] || { weightKg: '20', reps: '10' };
        return { ...ex, sets: [...ex.sets, { ...lastSet }] };
      }),
    }));
  };

  const removeSetFromExercise = (exIdx, setIdx) => {
    setForm((prev) => ({
      ...prev,
      strengthExercises: prev.strengthExercises.map((ex, idx) =>
        idx === exIdx ? { ...ex, sets: ex.sets.filter((_, sIdx) => sIdx !== setIdx) } : ex
      ),
    }));
  };

  const updateSetField = (exIdx, setIdx, field, val) => {
    setForm((prev) => ({
      ...prev,
      strengthExercises: prev.strengthExercises.map((ex, idx) => {
        if (idx !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, sIdx) => (sIdx === setIdx ? { ...s, [field]: val } : s)),
        };
      }),
    }));
  };

  // Yoga helpers
  const toggleYogaPose = (pose) => {
    const clean = pose.trim().slice(0, 80);
    if (!clean) return;
    setForm((prev) => {
      const exists = prev.yogaPoses.includes(clean);
      return {
        ...prev,
        yogaPoses: exists
          ? prev.yogaPoses.filter((p) => p !== clean)
          : [...prev.yogaPoses, clean].slice(0, 40),
      };
    });
  };

  // HIIT helpers
  const addHiitExercise = () => {
    const clean = hiitMoveInput.trim().slice(0, 80);
    if (!clean) return;
    setForm((prev) => ({
      ...prev,
      hiitExercises: [...prev.hiitExercises, clean].slice(0, 30),
    }));
    setHiitMoveInput('');
    setFormError('');
  };

  const removeHiitExercise = (idx) => {
    setForm((prev) => ({
      ...prev,
      hiitExercises: prev.hiitExercises.filter((_, i) => i !== idx),
    }));
  };

  // Sports helpers
  const handleSportChange = (sport) => {
    const template = SPORTS_STAT_TEMPLATES[sport] || SPORTS_STAT_TEMPLATES.Other;
    setForm((prev) => ({
      ...prev,
      sportSelect: sport,
      sportStats: template.map((label) => ({ label, value: '' })),
    }));
    setFormError('');
  };

  const updateSportStat = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      sportStats: prev.sportStats.map((row, i) => (i === idx ? { ...row, [field]: val } : row)),
    }));
  };

  const addSportStatRow = () => {
    setForm((prev) => ({
      ...prev,
      sportStats: [...prev.sportStats, { label: '', value: '' }].slice(0, 12),
    }));
  };

  const removeSportStatRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      sportStats: prev.sportStats.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const type = form.activityType;
    let payload = null;

    if (type === 'walking') {
      const steps = Math.min(200000, Math.max(0, Math.round(Number(form.walkSteps) || 0)));
      const distanceKm = Math.min(500, Math.max(0, roundTo(form.walkDistanceKm, 2)));
      const duration = Math.min(1440, Math.max(1, Math.round(Number(form.walkDuration) || 0)));
      if (steps <= 0 && distanceKm <= 0) {
        setFormError('Enter your walking steps or distance in km.');
        return;
      }
      payload = {
        date: form.date,
        activityType: 'walking',
        duration,
        notes: form.notes.trim().slice(0, 500),
        details: {
          steps,
          distanceKm,
          avgSpeedKmh: calcSpeedKmh(distanceKm, duration),
          gpsEnabled: Boolean(form.walkGpsEnabled),
          gpsRoute: form.walkGpsRoute.slice(0, 50),
          gpsSummary: form.walkGpsSummary.slice(0, 160),
        },
      };
    } else if (type === 'running') {
      const distanceKm = Math.min(500, Math.max(0, roundTo(form.runDistanceKm, 2)));
      const duration = Math.min(1440, Math.max(1, Math.round(Number(form.runDuration) || 0)));
      if (distanceKm <= 0) {
        setFormError('Enter running distance in km.');
        return;
      }
      payload = {
        date: form.date,
        activityType: 'running',
        duration,
        notes: form.notes.trim().slice(0, 500),
        details: {
          distanceKm,
          avgPaceMinPerKm: calcPaceMinPerKm(distanceKm, duration),
          avgSpeedKmh: calcSpeedKmh(distanceKm, duration),
          steps: Math.min(200000, Math.max(0, Math.round(Number(form.runSteps) || 0))),
          gpsEnabled: Boolean(form.runGpsEnabled),
          gpsRoute: form.runGpsRoute.slice(0, 50),
          gpsSummary: form.runGpsSummary.slice(0, 160),
        },
      };
    } else if (type === 'strength') {
      const workoutName = form.strengthWorkoutName.trim().slice(0, 100);
      if (!workoutName) {
        setFormError('Enter a workout name (e.g. Push Day).');
        return;
      }
      if (form.strengthMuscleGroups.length === 0) {
        setFormError('Select at least one muscle group.');
        return;
      }
      const cleanedExercises = strengthParsedExercises.filter(
        (ex) => ex.name.length > 0 && ex.sets.length > 0
      );
      if (cleanedExercises.length === 0) {
        setFormError('Add at least one exercise with a name and at least one set.');
        return;
      }
      const duration = Math.min(1440, Math.max(1, Math.round(Number(form.strengthDuration) || 0)));
      payload = {
        date: form.date,
        activityType: 'strength',
        duration,
        notes: form.notes.trim().slice(0, 500),
        details: {
          workoutName,
          muscleGroups: form.strengthMuscleGroups.slice(0, 7),
          exercises: cleanedExercises.slice(0, 30),
          restDurationSec: Math.min(600, Math.max(0, Math.round(Number(form.strengthRestSec) || 0))),
          totalVolumeKg: calcStrengthVolumeKg(cleanedExercises),
        },
      };
    } else if (type === 'yoga') {
      const duration = Math.min(1440, Math.max(1, Math.round(Number(form.yogaDuration) || 0)));
      payload = {
        date: form.date,
        activityType: 'yoga',
        duration,
        notes: form.notes.trim().slice(0, 500),
        details: {
          yogaType: form.yogaType,
          difficulty: form.yogaDifficulty,
          posesCompleted: form.yogaPoses.slice(0, 40),
        },
      };
    } else if (type === 'cycling') {
      const distanceKm = Math.min(1000, Math.max(0, roundTo(form.cycleDistanceKm, 2)));
      const duration = Math.min(1440, Math.max(1, Math.round(Number(form.cycleDuration) || 0)));
      if (distanceKm <= 0) {
        setFormError('Enter cycling distance in km.');
        return;
      }
      payload = {
        date: form.date,
        activityType: 'cycling',
        duration,
        notes: form.notes.trim().slice(0, 500),
        details: {
          distanceKm,
          avgSpeedKmh: calcSpeedKmh(distanceKm, duration),
          maxSpeedKmh: Math.min(200, Math.max(0, roundTo(form.cycleMaxSpeedKmh, 1))),
          elevationGainM: Math.min(20000, Math.max(0, Math.round(Number(form.cycleElevationM) || 0))),
          gpsEnabled: Boolean(form.cycleGpsEnabled),
          gpsRoute: form.cycleGpsRoute.slice(0, 50),
          gpsSummary: form.cycleGpsSummary.slice(0, 160),
        },
      };
    } else if (type === 'hiit') {
      const workoutName = form.hiitWorkoutName.trim().slice(0, 100);
      if (!workoutName) {
        setFormError('Enter a HIIT workout name.');
        return;
      }
      if (form.hiitExercises.length === 0) {
        setFormError('Add at least one HIIT exercise.');
        return;
      }
      const duration = Math.min(1440, Math.max(1, Math.round(Number(form.hiitDuration) || 1)));
      payload = {
        date: form.date,
        activityType: 'hiit',
        duration,
        notes: form.notes.trim().slice(0, 500),
        details: {
          workoutName,
          exercises: form.hiitExercises.slice(0, 30),
          workIntervalSec: Math.min(600, Math.max(5, Math.round(Number(form.hiitWorkSec) || 30))),
          restIntervalSec: Math.min(600, Math.max(0, Math.round(Number(form.hiitRestSec) || 15))),
          rounds: Math.min(100, Math.max(1, Math.round(Number(form.hiitRounds) || 1))),
          difficulty: form.hiitDifficulty,
        },
      };
    } else if (type === 'sports') {
      const sportType =
        form.sportSelect === 'Other'
          ? form.sportCustomName.trim().slice(0, 60)
          : form.sportSelect;
      if (!sportType) {
        setFormError('Enter the sport name.');
        return;
      }
      const duration = Math.min(1440, Math.max(1, Math.round(Number(form.sportDuration) || 0)));
      const cleanedStats = form.sportStats
        .filter((row) => row.label.trim() && row.value.trim())
        .map((row) => ({
          label: row.label.trim().slice(0, 50),
          value: row.value.trim().slice(0, 60),
        }))
        .slice(0, 12);

      payload = {
        date: form.date,
        activityType: 'sports',
        duration,
        notes: form.notes.trim().slice(0, 500),
        details: {
          sportType,
          intensity: form.sportIntensity,
          sportStats: cleanedStats,
          score: form.sportScore.trim().slice(0, 80),
        },
      };
    }

    if (!payload) return;
    setSaving(true);
    try {
      await onSubmit(payload);
      if (!isEditing) {
        setForm((prev) => ({
          ...createDefaultFormState(today, null),
          activityType: prev.activityType,
          date: prev.date,
        }));
        setWalkDistManual(false);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {isEditing ? `Edit ${activeConfig.shortLabel} Activity` : `Log ${activeConfig.shortLabel}`}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{activeConfig.description}</p>
        </div>
        {isEditing && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 dark:bg-white/5 dark:hover:bg-white/10 text-xs text-slate-700 dark:text-slate-300"
          >
            <X className="w-3.5 h-3.5" />
            Cancel Edit
          </button>
        )}
      </div>

      {/* Activity Selector Pills */}
      <div>
        <label className="block text-xs text-slate-500 dark:text-slate-400 mb-2">Select Activity Type</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-4 gap-2">
          {ACTIVITY_TYPES.map((typeKey) => {
            const cfg = ACTIVITY_CONFIGS[typeKey];
            const selected = form.activityType === typeKey;
            return (
              <button
                key={typeKey}
                type="button"
                onClick={() => updateField('activityType', typeKey)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                  selected
                    ? cfg.activeTabClass
                    : 'bg-slate-50 dark:bg-slate-900/70 border-slate-300 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-white/25 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <ActivityIcon activityType={typeKey} className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{cfg.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Shared Date Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Date</label>
          <input
            type="date"
            value={form.date}
            onChange={(e) => updateField('date', e.target.value)}
            required
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
          />
        </div>

        {/* Contextual quick primary input in 2nd column depending on activity */}
        {form.activityType === 'walking' && (
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Duration (minutes)</label>
            <input
              type="number"
              min={1}
              max={1440}
              value={form.walkDuration}
              onChange={(e) => updateField('walkDuration', e.target.value)}
              required
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
            />
          </div>
        )}

        {form.activityType === 'running' && (
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Duration (minutes)</label>
            <input
              type="number"
              min={1}
              max={1440}
              value={form.runDuration}
              onChange={(e) => updateField('runDuration', e.target.value)}
              required
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
            />
          </div>
        )}

        {form.activityType === 'strength' && (
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Workout Name</label>
            <input
              type="text"
              maxLength={100}
              value={form.strengthWorkoutName}
              onChange={(e) => updateField('strengthWorkoutName', e.target.value)}
              placeholder="e.g. Push Day, Lower Body"
              required
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            />
          </div>
        )}

        {form.activityType === 'yoga' && (
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Yoga Type</label>
            <select
              value={form.yogaType}
              onChange={(e) => updateField('yogaType', e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            >
              {YOGA_TYPES.map((yt) => (
                <option key={yt} value={yt}>
                  {yt}
                </option>
              ))}
            </select>
          </div>
        )}

        {form.activityType === 'cycling' && (
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Duration (minutes)</label>
            <input
              type="number"
              min={1}
              max={1440}
              value={form.cycleDuration}
              onChange={(e) => updateField('cycleDuration', e.target.value)}
              required
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
            />
          </div>
        )}

        {form.activityType === 'hiit' && (
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Workout Name</label>
            <input
              type="text"
              maxLength={100}
              value={form.hiitWorkoutName}
              onChange={(e) => updateField('hiitWorkoutName', e.target.value)}
              placeholder="e.g. Tabata Full Body"
              required
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            />
          </div>
        )}

        {form.activityType === 'sports' && (
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Sport Type</label>
            <select
              value={form.sportSelect}
              onChange={(e) => handleSportChange(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            >
              {SPORT_TYPES.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 1. WALKING FIELDS */}
      {form.activityType === 'walking' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Steps</label>
              <input
                type="number"
                min={0}
                max={200000}
                value={form.walkSteps}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    walkSteps: val,
                    walkDistanceKm: walkDistManual
                      ? prev.walkDistanceKm
                      : String(roundTo((Number(val) || 0) * 0.00076, 2)),
                  }));
                }}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Distance (km)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={500}
                value={form.walkDistanceKm}
                onChange={(e) => {
                  setWalkDistManual(true);
                  updateField('walkDistanceKm', e.target.value);
                }}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-emerald-700 dark:text-emerald-200">Calculated Average Speed</span>
            <span className="font-mono tabular-nums text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              {walkAvgSpeed > 0 ? `${walkAvgSpeed} km/h` : '—'}
            </span>
          </div>

          {/* GPS Tracking Option */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.walkGpsEnabled}
                  onChange={(e) => updateField('walkGpsEnabled', e.target.checked)}
                  className="rounded border-slate-300 dark:border-white/20 bg-white dark:bg-slate-800 text-emerald-500"
                />
                <Compass className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Enable GPS Tracking
              </label>
              <button
                type="button"
                disabled={gpsLoading}
                onClick={() => handleCaptureGps('walkGpsRoute', 'walkGpsSummary', 'walkGpsEnabled')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 disabled:opacity-50"
              >
                {gpsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
                Capture GPS Point
              </button>
            </div>
            {form.walkGpsSummary && (
              <p className="text-xs font-mono text-slate-600 dark:text-slate-300">{form.walkGpsSummary}</p>
            )}
            {gpsError && <p className="text-xs text-amber-600 dark:text-amber-300">{gpsError}</p>}
          </div>
        </div>
      )}

      {/* 2. RUNNING FIELDS */}
      {form.activityType === 'running' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Distance (km)</label>
              <input
                type="number"
                step="0.01"
                min={0.1}
                max={500}
                value={form.runDistanceKm}
                onChange={(e) => updateField('runDistanceKm', e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Steps (optional)</label>
              <input
                type="number"
                min={0}
                max={200000}
                placeholder="Optional"
                value={form.runSteps}
                onChange={(e) => updateField('runSteps', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/25 px-3.5 py-2.5">
              <p className="text-[11px] text-cyan-700 dark:text-cyan-200/80">Average Pace</p>
              <p className="font-mono tabular-nums text-sm font-semibold text-cyan-700 dark:text-cyan-300 mt-0.5">
                {formatPaceMinPerKm(runAvgPace)}
              </p>
            </div>
            <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/25 px-3.5 py-2.5">
              <p className="text-[11px] text-cyan-700 dark:text-cyan-200/80">Average Speed</p>
              <p className="font-mono tabular-nums text-sm font-semibold text-cyan-700 dark:text-cyan-300 mt-0.5">
                {runAvgSpeed > 0 ? `${runAvgSpeed} km/h` : '—'}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.runGpsEnabled}
                  onChange={(e) => updateField('runGpsEnabled', e.target.checked)}
                  className="rounded border-slate-300 dark:border-white/20 bg-white dark:bg-slate-800 text-cyan-500"
                />
                <Compass className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                GPS Route Tracking
              </label>
              <button
                type="button"
                disabled={gpsLoading}
                onClick={() => handleCaptureGps('runGpsRoute', 'runGpsSummary', 'runGpsEnabled')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-xs text-cyan-700 dark:text-cyan-300 disabled:opacity-50"
              >
                {gpsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
                Add GPS Waypoint
              </button>
            </div>
            {form.runGpsSummary && (
              <p className="text-xs font-mono text-slate-600 dark:text-slate-300">{form.runGpsSummary}</p>
            )}
            {gpsError && <p className="text-xs text-amber-600 dark:text-amber-300">{gpsError}</p>}
          </div>
        </div>
      )}

      {/* 3. STRENGTH TRAINING / GYM FIELDS */}
      {form.activityType === 'strength' && (
        <div className="space-y-4">
          {/* Muscle Groups Multi-select */}
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-2">Muscle Groups</label>
            <div className="flex flex-wrap gap-1.5">
              {MUSCLE_GROUPS.map((group) => {
                const active = form.strengthMuscleGroups.includes(group);
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => toggleMuscleGroup(group)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                      active
                        ? 'bg-violet-500/15 dark:bg-violet-600/30 border-violet-500/60 dark:border-violet-400/60 text-violet-700 dark:text-violet-100'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {active && <Check className="w-3 h-3 text-violet-600 dark:text-violet-300" />}
                    {group}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Multi-Exercise & Sets Builder */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                Exercises &amp; Sets ({form.strengthExercises.length})
              </label>
              <button
                type="button"
                onClick={addStrengthExercise}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 dark:bg-violet-500/20 dark:hover:bg-violet-500/30 border border-violet-500/30 text-xs font-medium text-violet-700 dark:text-violet-200"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Exercise
              </button>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {form.strengthExercises.map((ex, exIdx) => {
                const exVol = calcStrengthVolumeKg([
                  {
                    sets: ex.sets.map((s) => ({
                      weightKg: Number(s.weightKg) || 0,
                      reps: Number(s.reps) || 0,
                    })),
                  },
                ]);
                return (
                  <div
                    key={exIdx}
                    className="rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={100}
                        value={ex.name}
                        onChange={(e) => updateExerciseName(exIdx, e.target.value)}
                        placeholder={`Exercise ${exIdx + 1} (e.g. Bench Press)`}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0B1020] border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
                      />
                      <span className="font-mono tabular-nums text-[11px] text-violet-600 dark:text-violet-300 shrink-0">
                        {exVol.toLocaleString()} kg
                      </span>
                      {form.strengthExercises.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeStrengthExercise(exIdx)}
                          aria-label="Remove exercise"
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      {ex.sets.map((setItem, setIdx) => (
                        <div key={setIdx} className="flex items-center gap-2">
                          <span className="w-12 text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                            Set {setIdx + 1}
                          </span>
                          <div className="flex-1 flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              max={2000}
                              step="0.5"
                              value={setItem.weightKg}
                              onChange={(e) => updateSetField(exIdx, setIdx, 'weightKg', e.target.value)}
                              className="w-full px-2.5 py-1 rounded-lg bg-white dark:bg-[#0B1020] border border-slate-300 dark:border-white/10 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                              aria-label="Weight in kg"
                            />
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">kg</span>
                          </div>
                          <span className="text-xs text-slate-400 dark:text-slate-500">×</span>
                          <div className="flex-1 flex items-center gap-1.5">
                            <input
                              type="number"
                              min={1}
                              max={500}
                              value={setItem.reps}
                              onChange={(e) => updateSetField(exIdx, setIdx, 'reps', e.target.value)}
                              className="w-full px-2.5 py-1 rounded-lg bg-white dark:bg-[#0B1020] border border-slate-300 dark:border-white/10 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                              aria-label="Reps"
                            />
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">reps</span>
                          </div>
                          {ex.sets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeSetFromExercise(exIdx, setIdx)}
                              aria-label="Remove set"
                              className="p-1 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-300"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => addSetToExercise(exIdx)}
                      className="text-xs font-medium text-violet-600 dark:text-violet-300 hover:text-violet-700 dark:hover:text-violet-200 inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Add Set
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Rest Duration (sec)</label>
              <input
                type="number"
                min={0}
                max={600}
                value={form.strengthRestSec}
                onChange={(e) => updateField('strengthRestSec', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Total Duration (min)</label>
              <input
                type="number"
                min={1}
                max={1440}
                value={form.strengthDuration}
                onChange={(e) => updateField('strengthDuration', e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="rounded-xl bg-violet-500/10 border border-violet-500/25 px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-violet-700 dark:text-violet-200">Total Volume Lifted (Auto-calculated)</span>
            <span className="font-mono tabular-nums text-base font-bold text-violet-700 dark:text-violet-300">
              {strengthTotalVolume.toLocaleString()} kg
            </span>
          </div>
        </div>
      )}

      {/* 4. YOGA FIELDS (No steps or distance!) */}
      {form.activityType === 'yoga' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Duration (minutes)</label>
              <input
                type="number"
                min={1}
                max={1440}
                value={form.yogaDuration}
                onChange={(e) => updateField('yogaDuration', e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Difficulty Level</label>
              <select
                value={form.yogaDifficulty}
                onChange={(e) => updateField('yogaDifficulty', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              >
                {DIFFICULTY_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-2">Yoga Poses Completed</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                maxLength={80}
                value={poseInput}
                onChange={(e) => setPoseInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (poseInput.trim()) {
                      if (!form.yogaPoses.includes(poseInput.trim())) {
                        toggleYogaPose(poseInput);
                      }
                      setPoseInput('');
                    }
                  }
                }}
                placeholder="Add pose name (e.g. Crow Pose)"
                className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (poseInput.trim()) {
                    if (!form.yogaPoses.includes(poseInput.trim())) {
                      toggleYogaPose(poseInput);
                    }
                    setPoseInput('');
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 dark:bg-pink-500/20 dark:hover:bg-pink-500/30 border border-pink-500/30 text-xs font-medium text-pink-700 dark:text-pink-200"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_YOGA_POSES.map((pose) => {
                const selected = form.yogaPoses.includes(pose);
                return (
                  <button
                    key={pose}
                    type="button"
                    onClick={() => toggleYogaPose(pose)}
                    className={`px-2.5 py-1 rounded-lg border text-xs transition-colors ${
                      selected
                        ? 'bg-pink-500/15 dark:bg-pink-500/25 border-pink-500/50 dark:border-pink-400/50 text-pink-700 dark:text-pink-100 font-medium'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {pose}
                  </button>
                );
              })}
              {form.yogaPoses
                .filter((p) => !COMMON_YOGA_POSES.includes(p))
                .map((customPose) => (
                  <button
                    key={customPose}
                    type="button"
                    onClick={() => toggleYogaPose(customPose)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border bg-pink-500/15 dark:bg-pink-500/25 border-pink-500/50 dark:border-pink-400/50 text-xs text-pink-700 dark:text-pink-100"
                  >
                    {customPose}
                    <X className="w-3 h-3" />
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. CYCLING FIELDS */}
      {form.activityType === 'cycling' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Distance (km)</label>
              <input
                type="number"
                step="0.1"
                min={0.1}
                max={1000}
                value={form.cycleDistanceKm}
                onChange={(e) => updateField('cycleDistanceKm', e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Max Speed (km/h)</label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={200}
                placeholder="Optional"
                value={form.cycleMaxSpeedKmh}
                onChange={(e) => updateField('cycleMaxSpeedKmh', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Elevation Gain (m)</label>
              <input
                type="number"
                min={0}
                max={20000}
                placeholder="Optional"
                value={form.cycleElevationM}
                onChange={(e) => updateField('cycleElevationM', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-amber-700 dark:text-amber-200">Calculated Average Speed</span>
            <span className="font-mono tabular-nums text-sm font-semibold text-amber-700 dark:text-amber-300">
              {cycleAvgSpeed > 0 ? `${cycleAvgSpeed} km/h` : '—'}
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.cycleGpsEnabled}
                  onChange={(e) => updateField('cycleGpsEnabled', e.target.checked)}
                  className="rounded border-slate-300 dark:border-white/20 bg-white dark:bg-slate-800 text-amber-500"
                />
                <Compass className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                GPS Route Tracking
              </label>
              <button
                type="button"
                disabled={gpsLoading}
                onClick={() => handleCaptureGps('cycleGpsRoute', 'cycleGpsSummary', 'cycleGpsEnabled')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300 disabled:opacity-50"
              >
                {gpsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
                Capture GPS Point
              </button>
            </div>
            {form.cycleGpsSummary && (
              <p className="text-xs font-mono text-slate-600 dark:text-slate-300">{form.cycleGpsSummary}</p>
            )}
            {gpsError && <p className="text-xs text-amber-600 dark:text-amber-300">{gpsError}</p>}
          </div>
        </div>
      )}

      {/* 6. HIIT FIELDS */}
      {form.activityType === 'hiit' && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1.5">
              Circuit Exercises ({form.hiitExercises.length})
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                maxLength={80}
                value={hiitMoveInput}
                onChange={(e) => setHiitMoveInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addHiitExercise();
                  }
                }}
                placeholder="Add HIIT move (e.g. Kettlebell Swings)"
                className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={addHiitExercise}
                className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 dark:bg-rose-500/20 dark:hover:bg-rose-500/30 border border-rose-500/30 text-xs font-medium text-rose-700 dark:text-rose-200"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {form.hiitExercises.map((move, idx) => (
                <span
                  key={`${move}_${idx}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-100"
                >
                  {move}
                  <button
                    type="button"
                    onClick={() => removeHiitExercise(idx)}
                    aria-label="Remove HIIT move"
                    className="text-rose-600 dark:text-rose-300 hover:text-rose-900 dark:hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Work (sec)</label>
              <input
                type="number"
                min={5}
                max={600}
                value={form.hiitWorkSec}
                onChange={(e) => updateField('hiitWorkSec', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Rest (sec)</label>
              <input
                type="number"
                min={0}
                max={600}
                value={form.hiitRestSec}
                onChange={(e) => updateField('hiitRestSec', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Rounds</label>
              <input
                type="number"
                min={1}
                max={100}
                value={form.hiitRounds}
                onChange={(e) => updateField('hiitRounds', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-slate-600 dark:text-slate-300">Total Duration (min)</label>
                {!form.hiitAutoDuration && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        hiitAutoDuration: true,
                        hiitDuration: String(estimatedHiitDuration),
                      }))
                    }
                    className="text-[11px] text-rose-600 dark:text-rose-300 hover:underline"
                  >
                    Use Auto ({estimatedHiitDuration}m)
                  </button>
                )}
              </div>
              <input
                type="number"
                min={1}
                max={1440}
                value={form.hiitDuration}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    hiitAutoDuration: false,
                    hiitDuration: e.target.value,
                  }))
                }
                required
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Difficulty Level</label>
              <select
                value={form.hiitDifficulty}
                onChange={(e) => updateField('hiitDifficulty', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              >
                {DIFFICULTY_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* 7. SPORTS FIELDS (No steps or distance forced!) */}
      {form.activityType === 'sports' && (
        <div className="space-y-4">
          {form.sportSelect === 'Other' && (
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Custom Sport Name</label>
              <input
                type="text"
                maxLength={60}
                value={form.sportCustomName}
                onChange={(e) => updateField('sportCustomName', e.target.value)}
                placeholder="e.g. Squash, Boxing"
                required
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Duration (minutes)</label>
              <input
                type="number"
                min={1}
                max={1440}
                value={form.sportDuration}
                onChange={(e) => updateField('sportDuration', e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Intensity</label>
              <select
                value={form.sportIntensity}
                onChange={(e) => updateField('sportIntensity', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              >
                {SPORT_INTENSITIES.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Match Score / Result (optional)</label>
            <input
              type="text"
              maxLength={80}
              value={form.sportScore}
              onChange={(e) => updateField('sportScore', e.target.value)}
              placeholder="e.g. Won 21-17, 21-15 or 148/5"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-slate-600 dark:text-slate-300">
                Performance Stats ({form.sportSelect})
              </label>
              <button
                type="button"
                onClick={addSportStatRow}
                className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-300 hover:text-blue-700 dark:hover:text-blue-200"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Stat
              </button>
            </div>
            <div className="space-y-2">
              {form.sportStats.map((row, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={50}
                    value={row.label}
                    onChange={(e) => updateSportStat(idx, 'label', e.target.value)}
                    placeholder="Metric (e.g. Goals)"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    maxLength={60}
                    value={row.value}
                    onChange={(e) => updateSportStat(idx, 'value', e.target.value)}
                    placeholder="Value"
                    className="w-28 sm:w-32 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-xs font-mono text-slate-900 dark:text-white"
                  />
                  {form.sportStats.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSportStatRow(idx)}
                      aria-label="Remove stat"
                      className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Shared Notes Field */}
      <div>
        <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Notes</label>
        <input
          type="text"
          value={form.notes}
          onChange={(e) => updateField('notes', e.target.value)}
          maxLength={500}
          placeholder={`How did this ${activeConfig.shortLabel.toLowerCase()} session feel?`}
          className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
        />
      </div>

      {formError && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2 text-xs text-rose-700 dark:text-rose-200">
          {formError}
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-white text-sm font-medium transition-colors disabled:opacity-50 ${activeConfig.buttonClass}`}
      >
        {isEditing ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        {saving
          ? isEditing
            ? 'Updating...'
            : 'Saving...'
          : isEditing
          ? activeConfig.updateLabel
          : activeConfig.saveLabel}
      </button>
    </form>
  );
}
