import { useState, type FormEvent } from 'react';
import { Download, KeyRound, LogOut, Moon, Save, Sun } from 'lucide-react';
import { changeUserPassword } from '../lib/firebase.ts';
import { useColorMode } from '../lib/themeContext.tsx';
import type {
  CurrencyCode,
  NotificationPreference,
  ThemeStyle,
  UserProfile,
} from '../types/lifeos.ts';

interface SettingsViewProps {
  profile: UserProfile;
  notifPrefs: NotificationPreference;
  onSaveProfile: (
    updates: Partial<
      Pick<
        UserProfile,
        'name' | 'currency' | 'theme' | 'dailyStepGoal' | 'dailySleepGoalHours' | 'dailyStudyGoalHours' | 'monthlyBudget'
      >
    >
  ) => Promise<void>;
  onSaveNotifPrefs: (updates: Partial<Omit<NotificationPreference, 'userId' | 'updatedAt'>>) => Promise<void>;
  onExportData: () => void;
  onLogout: () => void;
}

export function SettingsView({
  profile,
  notifPrefs,
  onSaveProfile,
  onSaveNotifPrefs,
  onExportData,
  onLogout,
}: SettingsViewProps) {
  const { colorMode, setColorMode } = useColorMode();
  const [name, setName] = useState(profile.name);
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [theme, setTheme] = useState<ThemeStyle>(profile.theme);
  const [dailyStepGoal, setDailyStepGoal] = useState(String(profile.dailyStepGoal));
  const [dailySleepGoalHours, setDailySleepGoalHours] = useState(String(profile.dailySleepGoalHours));
  const [dailyStudyGoalHours, setDailyStudyGoalHours] = useState(String(profile.dailyStudyGoalHours));
  const [monthlyBudget, setMonthlyBudget] = useState(String(profile.monthlyBudget));

  const [inAppEnabled, setInAppEnabled] = useState(notifPrefs.inAppEnabled);
  const [browserPushEnabled, setBrowserPushEnabled] = useState(notifPrefs.browserPushEnabled);
  const [soundEnabled, setSoundEnabled] = useState(notifPrefs.soundEnabled);
  const [quietStart, setQuietStart] = useState(notifPrefs.quietHoursStart);
  const [quietEnd, setQuietEnd] = useState(notifPrefs.quietHoursEnd);

  const [newPassword, setNewPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await onSaveProfile({
        name: name.trim() || profile.name,
        currency,
        theme,
        dailyStepGoal: Number(dailyStepGoal) || 8000,
        dailySleepGoalHours: Number(dailySleepGoalHours) || 8,
        dailyStudyGoalHours: Number(dailyStudyGoalHours) || 3,
        monthlyBudget: Number(monthlyBudget) || 0,
      });
      await onSaveNotifPrefs({
        inAppEnabled,
        browserPushEnabled,
        soundEnabled,
        quietHoursStart: quietStart,
        quietHoursEnd: quietEnd,
      });
      setStatusMsg('Settings and preferences saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    try {
      await changeUserPassword(newPassword);
      setNewPassword('');
      setStatusMsg('Password updated successfully.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Re-authenticate recently to change your password, or manage it via your Google account.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Settings &amp; Profile
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{profile.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExportData}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-transparent text-slate-800 dark:text-white text-xs font-medium"
          >
            <Download className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            Export JSON Backup
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs font-medium"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-200">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleProfileSave}
          className="lg:col-span-7 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 space-y-5"
        >
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Profile, Goals &amp; Preferences
          </h2>

          {/* Appearance Mode Switcher */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">Appearance Mode</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Switch the entire LIFEOS workspace between Light and Dark themes
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#0B1020] rounded-xl border border-slate-200 dark:border-white/10 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setColorMode('light')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  colorMode === 'light'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setColorMode('dark')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  colorMode === 'dark'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={100}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              >
                <option value="INR">Indian Rupee (₹ INR)</option>
                <option value="USD">US Dollar ($ USD)</option>
                <option value="EUR">Euro (€ EUR)</option>
                <option value="GBP">British Pound (£ GBP)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">3D Ambient Theme</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as ThemeStyle)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              >
                <option value="midnight">Midnight Violet</option>
                <option value="aurora">Aurora Cyan</option>
                <option value="slate">Obsidian Slate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Monthly Budget</label>
              <input
                type="number"
                min={0}
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Daily Step Goal</label>
              <input
                type="number"
                min={500}
                max={100000}
                value={dailyStepGoal}
                onChange={(e) => setDailyStepGoal(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Daily Sleep Goal (hours)</label>
              <input
                type="number"
                step="0.5"
                min={3}
                max={14}
                value={dailySleepGoalHours}
                onChange={(e) => setDailySleepGoalHours(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">Daily Study Goal (hours)</label>
              <input
                type="number"
                step="0.5"
                min={0.5}
                max={16}
                value={dailyStudyGoalHours}
                onChange={(e) => setDailyStudyGoalHours(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-white/10 pt-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Notification Preferences</h3>
            <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <span>In-app reminder alerts</span>
              <input
                type="checkbox"
                checked={inAppEnabled}
                onChange={(e) => setInAppEnabled(e.target.checked)}
                className="w-4 h-4 accent-violet-500"
              />
            </label>
            <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <span>Browser push notifications</span>
              <input
                type="checkbox"
                checked={browserPushEnabled}
                onChange={(e) => setBrowserPushEnabled(e.target.checked)}
                className="w-4 h-4 accent-violet-500"
              />
            </label>
            <label className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <span>Subtle chime on alert</span>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setSoundEnabled(e.target.checked)}
                className="w-4 h-4 accent-violet-500"
              />
            </label>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Quiet Hours Start</label>
                <input
                  type="time"
                  value={quietStart}
                  onChange={(e) => setQuietStart(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Quiet Hours End</label>
                <input
                  type="time"
                  value={quietEnd}
                  onChange={(e) => setQuietEnd(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>

        {/* Account Security */}
        <form
          onSubmit={handlePasswordChange}
          className="lg:col-span-5 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Change Password</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Available for Email/Password accounts. If you signed in with Google, password management is handled through your Google account.
          </p>
          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">New Password</label>
            <input
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-transparent text-slate-800 dark:text-white text-sm font-medium"
          >
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
