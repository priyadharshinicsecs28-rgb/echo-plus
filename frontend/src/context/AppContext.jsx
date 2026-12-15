import React, { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/api';
import { AppContext } from './useApp';

export function AppProvider({ children }) {
  const [mode, setMode] = useState('real'); // 'real' | 'demo'
  const [backendOnline, setBackendOnline] = useState(false);
  const [settings, setSettings] = useState({
    signal_volume: '0.85',
    baud_rate: '28',
    max_timestamp_skew_sec: '300',
    auto_save_alerts: 'true',
    sound_feedback: 'true',
  });

  const checkBackend = useCallback(async () => {
    try {
      await apiService.getHealth();
      setBackendOnline(true);
      const res = await apiService.getSettings();
      if (res?.settings) {
        setSettings((prev) => ({ ...prev, ...res.settings }));
      }
    } catch {
      setBackendOnline(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function poll() {
      try {
        await apiService.getHealth();
        if (!cancelled) setBackendOnline(true);
        const res = await apiService.getSettings();
        if (!cancelled && res?.settings) {
          setSettings((prev) => ({ ...prev, ...res.settings }));
        }
      } catch {
        if (!cancelled) setBackendOnline(false);
      }
    }
    poll();
    const timer = setInterval(poll, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return (
    <AppContext.Provider
      value={{
        mode,
        setMode,
        backendOnline,
        checkBackend,
        settings,
        setSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
