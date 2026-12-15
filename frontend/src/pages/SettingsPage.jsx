import React, { useState } from 'react';
import { Settings, Mic, Save, Trash2 } from 'lucide-react';
import { useApp } from '../context/useApp';
import { apiService } from '../services/api';
import { clearSeenMessageIds } from '../utils/security';

export default function SettingsPage() {
  const { settings, setSettings, backendOnline } = useApp();
  const [statusMsg, setStatusMsg] = useState('');
  const [micTestMsg, setMicTestMsg] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    if (backendOnline) {
      try {
        await apiService.updateSettings(settings);
        setStatusMsg('Settings saved to local SQLite database.');
      } catch (err) {
        setStatusMsg(`Save failed: ${err.message}`);
      }
    } else {
      setStatusMsg('Backend offline — settings applied for current session.');
    }
  };

  const handleTestMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicTestMsg('Microphone permission granted and hardware ready.');
    } catch (err) {
      setMicTestMsg(`Microphone check failed: ${err.message}`);
    }
  };

  const handleClearLocalData = () => {
    clearSeenMessageIds();
    setStatusMsg('Local replay-protection cache cleared.');
  };

  return (
    <div className="space-y-6">
      <div className="soft-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] flex items-center justify-center">
            <Settings className="w-5 h-5 text-[#6F9FE8]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#263653]">Settings</h2>
            <p className="text-xs text-[#74839B]">
              Configure audio modulation, microphone permissions, and local preferences.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#263653] mb-1">
                Signal Volume (0.1 – 1.0)
              </label>
              <input
                type="number"
                step="0.05"
                min="0.1"
                max="1.0"
                value={settings.signal_volume || '0.85'}
                onChange={(e) => setSettings({ ...settings, signal_volume: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#263653] mb-1">
                Baud Rate (bits/sec)
              </label>
              <input
                type="number"
                min="10"
                max="40"
                value={settings.baud_rate || '28'}
                onChange={(e) => setSettings({ ...settings, baud_rate: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#263653] mb-1">
                Max Timestamp Skew (seconds)
              </label>
              <input
                type="number"
                min="30"
                max="3600"
                value={settings.max_timestamp_skew_sec || '300'}
                onChange={(e) =>
                  setSettings({ ...settings, max_timestamp_skew_sec: e.target.value })
                }
                className="w-full px-3.5 py-2 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5] text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6F9FE8] text-white text-sm font-semibold"
            >
              <Save className="w-4 h-4" />
              Save Settings
            </button>

            <button
              type="button"
              onClick={handleTestMic}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F4F7FF] text-[#263653] border border-[#DCE6F5] text-sm font-semibold"
            >
              <Mic className="w-4 h-4 text-[#6F9FE8]" />
              Test Microphone Permission
            </button>

            <button
              type="button"
              onClick={handleClearLocalData}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFF1E8] text-amber-900 border border-amber-200 text-sm font-semibold"
            >
              <Trash2 className="w-4 h-4" />
              Clear Local Replay Cache
            </button>
          </div>
        </form>

        {statusMsg && <p className="text-xs font-semibold text-[#6F9FE8] mt-3">{statusMsg}</p>}
        {micTestMsg && <p className="text-xs font-semibold text-emerald-700 mt-2">{micTestMsg}</p>}
      </div>
    </div>
  );
}
