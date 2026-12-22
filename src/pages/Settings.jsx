
import { useEffect, useState } from 'react';
import {
  Settings as SettingsIcon,
  User,
  Bell,
  Clock,
  ShieldCheck,
  Save,
  RotateCcw,
} from 'lucide-react';
import { apiRequest } from '../services/api';

const DEFAULT_SETTINGS = {
  closingTime: '17:15',
  workingDays:
    'MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY,SATURDAY',
  notificationsEnabled: true,
};

const WORKING_DAY_OPTIONS = [
  {
    label: 'Monday–Saturday',
    value:
      'MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY,SATURDAY',
  },
  {
    label: 'Monday–Friday',
    value: 'MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY',
  },
  {
    label: 'All days',
    value:
      'MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY,SATURDAY,SUNDAY',
  },
];

export default function Settings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadSettings() {
      try {
        setError('');

        const data = await apiRequest('/api/settings');

        setSettings({
          closingTime: data.closingTime?.slice(0, 5) || '17:15',
          workingDays:
            data.workingDays || DEFAULT_SETTINGS.workingDays,
          notificationsEnabled:
            data.notificationsEnabled ?? true,
        });
      } catch (err) {
        setError(
          err.message ||
            'Unable to load settings. Check your backend and login.'
        );
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  function updateSetting(name, value) {
    setSettings((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage('');
    setError('');
  }

  async function saveSettings(event) {
    event.preventDefault();

    setSaving(true);
    setMessage('');
    setError('');

    try {
      const payload = {
        closingTime: `${settings.closingTime}:00`,
        workingDays: settings.workingDays,
        notificationsEnabled: settings.notificationsEnabled,
      };

      const data = await apiRequest('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      setSettings({
        closingTime: data.closingTime.slice(0, 5),
        workingDays: data.workingDays,
        notificationsEnabled: data.notificationsEnabled,
      });

      setMessage('Settings saved successfully to the database.');
    } catch (err) {
      setError(
        err.message ||
          'Unable to save settings. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function resetSettings() {
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const payload = {
        closingTime: `${DEFAULT_SETTINGS.closingTime}:00`,
        workingDays: DEFAULT_SETTINGS.workingDays,
        notificationsEnabled:
          DEFAULT_SETTINGS.notificationsEnabled,
      };

      const data = await apiRequest('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      setSettings({
        closingTime: data.closingTime.slice(0, 5),
        workingDays: data.workingDays,
        notificationsEnabled: data.notificationsEnabled,
      });

      setMessage('Default settings restored in the database.');
    } catch (err) {
      setError(
        err.message ||
          'Unable to reset settings. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 p-8 text-slate-300">
        Loading settings...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-slate-100 sm:p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <div className="mb-2 flex items-center gap-3">
            <SettingsIcon size={30} className="text-blue-400" />
            <h1 className="text-3xl font-bold">Settings</h1>
          </div>

          <p className="text-slate-400">
            Manage your attendance application preferences.
          </p>
        </div>

        <form onSubmit={saveSettings} className="space-y-6">
          <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-5 flex items-center gap-3">
              <User className="text-blue-400" />

              <div>
                <h2 className="text-lg font-semibold">Account</h2>
                <p className="text-sm text-slate-400">
                  Application account and access
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-slate-800/70 p-4">
              <p className="font-medium">
                Student Attendance Management System
              </p>

              <p className="mt-1 text-sm text-slate-400">
                Your account is managed through the existing login system.
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-5 flex items-center gap-3">
              <Bell className="text-blue-400" />

              <div>
                <h2 className="text-lg font-semibold">Notifications</h2>
                <p className="text-sm text-slate-400">
                  Choose your application preferences.
                </p>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <p className="font-medium">
                  Enable notifications preference
                </p>
                <p className="text-sm text-slate-400">
                  Save your notification preference.
                </p>
              </div>

              <input
                type="checkbox"
                checked={settings.notificationsEnabled}
                onChange={(event) =>
                  updateSetting(
                    'notificationsEnabled',
                    event.target.checked
                  )
                }
                className="h-5 w-5 accent-blue-500"
              />
            </label>
          </section>

          <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-5 flex items-center gap-3">
              <Clock className="text-blue-400" />

              <div>
                <h2 className="text-lg font-semibold">
                  Automatic Attendance
                </h2>
                <p className="text-sm text-slate-400">
                  Configure automatic absence marking.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="closingTime"
                  className="mb-2 block text-sm font-medium"
                >
                  Attendance closing time
                </label>

                <input
                  id="closingTime"
                  type="time"
                  required
                  value={settings.closingTime}
                  onChange={(event) =>
                    updateSetting('closingTime', event.target.value)
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="workingDays"
                  className="mb-2 block text-sm font-medium"
                >
                  Working days
                </label>

                <select
                  id="workingDays"
                  value={settings.workingDays}
                  onChange={(event) =>
                    updateSetting('workingDays', event.target.value)
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white"
                >
                  {WORKING_DAY_OPTIONS.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <p className="mt-4 text-sm text-slate-400">
              These attendance settings are saved in your backend database.
            </p>
          </section>

          <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <div className="flex items-center gap-3">
              <ShieldCheck className="text-blue-400" />

              <div>
                <h2 className="font-semibold">Security</h2>
                <p className="text-sm text-slate-400">
                  Your existing authentication and JWT security remain unchanged.
                </p>
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={18} />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>

            <button
              type="button"
              onClick={resetSettings}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-5 py-3 font-medium hover:bg-slate-800 disabled:opacity-60"
            >
              <RotateCcw size={18} />
              Reset
            </button>
          </div>

          {message && (
            <p role="status" className="text-sm text-emerald-400">
              {message}
            </p>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
