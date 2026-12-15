import React, { useEffect, useState } from 'react';
import { History, Search } from 'lucide-react';
import { useApp } from '../context/useApp';
import { DEMO_ALERTS } from '../context/demoData';
import { apiService } from '../services/api';

export default function EmergencyHistory() {
  const { mode, backendOnline } = useApp();
  const [alerts, setAlerts] = useState([]);
  const [search, setSearch] = useState('');
  const [directionFilter, setDirectionFilter] = useState('');
  const [authFilter, setAuthFilter] = useState('');

  useEffect(() => {
    if (mode === 'demo') return;

    let cancelled = false;
    async function load() {
      try {
        const res = await apiService.getAlerts({
          search,
          direction: directionFilter,
          authentication_status: authFilter,
        });
        if (!cancelled) setAlerts(res.alerts || []);
      } catch {
        // Offline
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [mode, backendOnline, search, directionFilter, authFilter]);

  const displayedAlerts =
    mode === 'demo'
      ? DEMO_ALERTS.filter((a) => {
          if (directionFilter && a.direction !== directionFilter) return false;
          if (authFilter && a.authentication_status !== authFilter) return false;
          if (
            search &&
            !a.message.toLowerCase().includes(search.toLowerCase()) &&
            !a.message_id.toLowerCase().includes(search.toLowerCase())
          ) {
            return false;
          }
          return true;
        })
      : alerts;

  return (
    <div className="space-y-6">
      <div className="soft-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] flex items-center justify-center">
            <History className="w-5 h-5 text-[#6F9FE8]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#263653]">
              Emergency History {mode === 'demo' && '(Simulated)'}
            </h2>
            <p className="text-xs text-[#74839B]">
              Search and filter all sent and received acoustic emergency alerts.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#74839B] absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search message or ID..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5] text-sm"
            />
          </div>
          <select
            value={directionFilter}
            onChange={(e) => setDirectionFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5] text-sm"
          >
            <option value="">All Directions</option>
            <option value="sent">Sent</option>
            <option value="received">Received</option>
          </select>
          <select
            value={authFilter}
            onChange={(e) => setAuthFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5] text-sm"
          >
            <option value="">All Auth Statuses</option>
            <option value="verified">Verified</option>
            <option value="invalid_hmac">Invalid HMAC</option>
            <option value="expired_timestamp">Expired Timestamp</option>
            <option value="replay_detected">Replay Detected</option>
          </select>
        </div>
      </div>

      <div className="soft-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F4F7FF] border-b border-[#DCE6F5] text-xs font-semibold text-[#74839B]">
                <th className="py-3 px-4">Alert ID</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Message</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Direction</th>
                <th className="py-3 px-4">Auth Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE6F5] text-sm">
              {displayedAlerts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#74839B]">
                    No matching alerts found.
                  </td>
                </tr>
              ) : (
                displayedAlerts.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F4F7FF]/60">
                    <td className="py-3 px-4 font-mono font-bold text-xs">{a.message_id}</td>
                    <td className="py-3 px-4 font-medium text-[#6F9FE8]">{a.category}</td>
                    <td className="py-3 px-4 max-w-xs truncate">{a.message}</td>
                    <td className="py-3 px-4 text-xs text-[#74839B]">
                      {new Date(a.timestamp * 1000).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 capitalize text-xs font-semibold">{a.direction}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          a.authentication_status === 'verified'
                            ? 'bg-[#DDF4EA] text-emerald-800'
                            : 'bg-[#FFF1E8] text-amber-800'
                        }`}
                      >
                        {a.authentication_status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
