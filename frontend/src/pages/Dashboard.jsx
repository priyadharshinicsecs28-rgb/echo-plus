import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Send,
  Mic,
  ShieldCheck,
  AlertTriangle,
  WifiOff,
  Activity,
  ArrowRight,
  Radio,
} from 'lucide-react';
import { useApp } from '../context/useApp';
import { DEMO_ALERTS } from '../context/demoData';
import { apiService } from '../services/api';

export default function Dashboard() {
  const { mode, backendOnline } = useApp();
  const [stats, setStats] = useState({
    total_sent: 0,
    total_received: 0,
    verified_alerts: 0,
    rejected_alerts: 0,
    recent_activity: [],
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (mode === 'demo') return;

    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await apiService.getStatistics();
        if (!cancelled) setStats(data);
      } catch {
        // Backend offline: keep zeroed local stats
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [mode, backendOnline]);

  const displayedStats =
    mode === 'demo'
      ? {
          total_sent: DEMO_ALERTS.filter((a) => a.direction === 'sent').length,
          total_received: DEMO_ALERTS.filter((a) => a.direction === 'received').length,
          verified_alerts: DEMO_ALERTS.filter((a) => a.authentication_status === 'verified')
            .length,
          rejected_alerts: DEMO_ALERTS.filter((a) => a.authentication_status !== 'verified')
            .length,
          recent_activity: DEMO_ALERTS,
        }
      : stats;

  const statCards = [
    {
      label: 'Total Alerts Sent',
      value: displayedStats.total_sent,
      icon: Send,
      bg: 'bg-[#F4F7FF]',
      accent: 'text-[#6F9FE8]',
    },
    {
      label: 'Total Alerts Received',
      value: displayedStats.total_received,
      icon: Mic,
      bg: 'bg-[#F4F7FF]',
      accent: 'text-[#6F9FE8]',
    },
    {
      label: 'Verified Alerts',
      value: displayedStats.verified_alerts,
      icon: ShieldCheck,
      bg: 'bg-[#DDF4EA]',
      accent: 'text-emerald-700',
    },
    {
      label: 'Rejected Alerts',
      value: displayedStats.rejected_alerts,
      icon: AlertTriangle,
      bg: 'bg-[#FFF1E8]',
      accent: 'text-amber-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="soft-card p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAF2FF] text-[#263653] text-xs font-semibold mb-3">
            <WifiOff className="w-3.5 h-3.5 text-[#6F9FE8]" />
            Offline Acoustic Mode Ready — No Internet Required
          </div>
          <h2 className="text-2xl font-bold text-[#263653]">
            Welcome to PROJECT ECHO+
          </h2>
          <p className="text-sm text-[#74839B] mt-1">
            Hear the Signal. Respond Offline. Transmit and verify authenticated emergency alerts
            between nearby smartphones using sound waves.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/sender"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6F9FE8] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition"
          >
            <Radio className="w-4 h-4" />
            Open Sender
          </Link>
          <Link
            to="/receiver"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F4F7FF] text-[#263653] border border-[#DCE6F5] text-sm font-semibold hover:bg-[#EAF2FF] transition"
          >
            <Mic className="w-4 h-4 text-[#6F9FE8]" />
            Open Receiver
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, bg, accent }) => (
          <div key={label} className="soft-card p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#74839B]">{label}</p>
              <p className="text-2xl font-bold text-[#263653] mt-1">
                {loading ? '...' : value}
              </p>
            </div>
            <div className={`w-11 h-11 rounded-xl ${bg} flex items-center justify-center`}>
              <Icon className={`w-5 h-5 ${accent}`} />
            </div>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="soft-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#6F9FE8]" />
            <h3 className="text-base font-bold text-[#263653]">
              Recent Activity {mode === 'demo' && '(Simulated)'}
            </h3>
          </div>
          <Link
            to="/history"
            className="text-xs font-semibold text-[#6F9FE8] hover:underline inline-flex items-center gap-1"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {displayedStats.recent_activity.length === 0 ? (
          <div className="text-center py-8 bg-[#F4F7FF] rounded-xl border border-[#DCE6F5]">
            <p className="text-sm text-[#74839B]">
              No emergency alerts recorded yet. Use the Sender or Receiver module to begin.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayedStats.recent_activity.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white border border-[#DCE6F5]">
                      {item.message_id}
                    </span>
                    <span className="text-xs font-semibold text-[#6F9FE8]">
                      {item.category}
                    </span>
                    <span className="text-xs text-[#74839B] capitalize">
                      • {item.direction}
                    </span>
                  </div>
                  <p className="text-sm text-[#263653] mt-1 truncate">{item.message}</p>
                </div>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 self-start sm:self-center ${
                    item.authentication_status === 'verified'
                      ? 'bg-[#DDF4EA] text-emerald-800'
                      : 'bg-[#FFF1E8] text-amber-800'
                  }`}
                >
                  {item.authentication_status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
