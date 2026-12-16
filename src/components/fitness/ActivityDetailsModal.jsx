import { Edit3, MapPin, Trash2, X } from 'lucide-react';
import {
  ACTIVITY_CONFIGS,
  formatPaceMinPerKm,
  normalizeActivityLog,
  roundTo,
} from '../../lib/fitnessUtils.js';
import { ActivityIcon } from './ActivityIcon.jsx';

export function ActivityDetailsModal({ activity, onClose, onEdit, onDelete }) {
  const norm = normalizeActivityLog(activity);
  if (!norm) return null;

  const cfg = ACTIVITY_CONFIGS[norm.activityType] || ACTIVITY_CONFIGS.walking;
  const d = norm.details || {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-label="Activity Details"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#11182E] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`p-2.5 rounded-xl border ${cfg.badgeClass}`}>
              <ActivityIcon activityType={norm.activityType} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white truncate">
                {norm.activityType === 'strength' || norm.activityType === 'hiit'
                  ? d.workoutName || cfg.label
                  : norm.activityType === 'sports'
                  ? d.sportType || cfg.label
                  : cfg.label}
              </h3>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {norm.date} · {norm.duration} min
                {norm.isLegacy ? ' · Imported legacy record' : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {/* Walking Details */}
          {norm.activityType === 'walking' && (
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Steps</p>
                <p className="font-mono tabular-nums text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {(Number(d.steps) || 0).toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Distance</p>
                <p className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {roundTo(d.distanceKm, 2)} km
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Avg Speed</p>
                <p className="font-mono tabular-nums text-lg font-bold text-cyan-600 dark:text-cyan-300 mt-0.5">
                  {d.avgSpeedKmh > 0 ? `${roundTo(d.avgSpeedKmh, 1)} km/h` : '—'}
                </p>
              </div>
            </div>
          )}

          {/* Running Details */}
          {norm.activityType === 'running' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Distance</p>
                <p className="font-mono tabular-nums text-lg font-bold text-cyan-600 dark:text-cyan-300 mt-0.5">
                  {roundTo(d.distanceKm, 2)} km
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Avg Pace</p>
                <p className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatPaceMinPerKm(d.avgPaceMinPerKm)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Avg Speed</p>
                <p className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {d.avgSpeedKmh > 0 ? `${roundTo(d.avgSpeedKmh, 1)} km/h` : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Steps</p>
                <p className="font-mono tabular-nums text-lg font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                  {d.steps > 0 ? Number(d.steps).toLocaleString() : '—'}
                </p>
              </div>
            </div>
          )}

          {/* Strength Details */}
          {norm.activityType === 'strength' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Total Volume</p>
                  <p className="font-mono tabular-nums text-lg font-bold text-violet-600 dark:text-violet-300 mt-0.5">
                    {(Number(d.totalVolumeKg) || 0).toLocaleString()} kg
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Rest Interval</p>
                  <p className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {d.restDurationSec || 0}s
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Muscles</p>
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-200 mt-1">
                    {Array.isArray(d.muscleGroups) ? d.muscleGroups.join(', ') : '—'}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Exercise Breakdown</p>
                {(d.exercises || []).map((ex, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5"
                  >
                    <p className="font-medium text-slate-900 dark:text-white mb-2">{ex.name}</p>
                    <div className="flex flex-wrap gap-2">
                      {(ex.sets || []).map((s, sIdx) => (
                        <span
                          key={sIdx}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#0B1020] border border-slate-200 dark:border-white/10 font-mono tabular-nums text-xs text-slate-800 dark:text-slate-200"
                        >
                          Set {sIdx + 1}: {s.weightKg} kg × {s.reps}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Yoga Details */}
          {norm.activityType === 'yoga' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Style</p>
                  <p className="text-base font-bold text-pink-600 dark:text-pink-300 mt-0.5">{d.yogaType || 'Yoga'}</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Difficulty</p>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{d.difficulty || 'Beginner'}</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Duration</p>
                  <p className="font-mono tabular-nums text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {norm.duration} min
                  </p>
                </div>
              </div>
              {Array.isArray(d.posesCompleted) && d.posesCompleted.length > 0 && (
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Poses Completed</p>
                  <div className="flex flex-wrap gap-1.5">
                    {d.posesCompleted.map((pose) => (
                      <span
                        key={pose}
                        className="px-2.5 py-1 rounded-lg bg-pink-500/15 border border-pink-500/25 text-xs text-pink-700 dark:text-pink-200"
                      >
                        {pose}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Cycling Details */}
          {norm.activityType === 'cycling' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Distance</p>
                <p className="font-mono tabular-nums text-lg font-bold text-amber-600 dark:text-amber-300 mt-0.5">
                  {roundTo(d.distanceKm, 2)} km
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Avg Speed</p>
                <p className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {d.avgSpeedKmh > 0 ? `${roundTo(d.avgSpeedKmh, 1)} km/h` : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Max Speed</p>
                <p className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {d.maxSpeedKmh > 0 ? `${roundTo(d.maxSpeedKmh, 1)} km/h` : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Elevation</p>
                <p className="font-mono tabular-nums text-lg font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                  {d.elevationGainM > 0 ? `${d.elevationGainM} m` : '—'}
                </p>
              </div>
            </div>
          )}

          {/* HIIT Details */}
          {norm.activityType === 'hiit' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Work</p>
                  <p className="font-mono tabular-nums text-lg font-bold text-rose-600 dark:text-rose-300 mt-0.5">
                    {d.workIntervalSec}s
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Rest</p>
                  <p className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {d.restIntervalSec}s
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Rounds</p>
                  <p className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {d.rounds}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Difficulty</p>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1">{d.difficulty}</p>
                </div>
              </div>
              {Array.isArray(d.exercises) && d.exercises.length > 0 && (
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Circuit Moves</p>
                  <div className="flex flex-wrap gap-1.5">
                    {d.exercises.map((move, idx) => (
                      <span
                        key={`${move}_${idx}`}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/25 text-xs text-rose-700 dark:text-rose-200"
                      >
                        {move}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Sports Details */}
          {norm.activityType === 'sports' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Sport</p>
                  <p className="text-base font-bold text-blue-600 dark:text-blue-300 mt-0.5">{d.sportType}</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Intensity</p>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{d.intensity}</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Score</p>
                  <p className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200 mt-1">
                    {d.score || '—'}
                  </p>
                </div>
              </div>
              {Array.isArray(d.sportStats) && d.sportStats.length > 0 && (
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Performance Statistics</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {d.sportStats.map((st, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3"
                      >
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{st.label}</p>
                        <p className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                          {st.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* GPS Info */}
          {d.gpsEnabled && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-cyan-700 dark:text-cyan-300">
                <MapPin className="w-3.5 h-3.5" />
                GPS Route Tracking Enabled
              </div>
              <p className="text-xs font-mono text-slate-600 dark:text-slate-300">
                {d.gpsSummary || 'No GPS waypoints recorded'}
              </p>
            </div>
          )}

          {/* Legacy calories metadata if present */}
          {norm.isLegacy && norm.legacyMeta?.caloriesBurned > 0 && (
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Legacy Calories Logged: {norm.legacyMeta.caloriesBurned} kcal
            </p>
          )}

          {/* Notes */}
          {norm.notes && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 p-3.5">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Notes</p>
              <p className="text-sm text-slate-800 dark:text-slate-200">{norm.notes}</p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => {
              onEdit(activity);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-transparent text-xs font-medium text-slate-800 dark:text-white"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Activity
          </button>
          <button
            type="button"
            onClick={async () => {
              await onDelete(activity.id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 dark:bg-rose-500/20 dark:hover:bg-rose-500/30 border border-rose-500/30 text-xs font-medium text-rose-700 dark:text-rose-200"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
