import React, { useEffect, useState } from 'react';
import { ShieldCheck, KeyRound, AlertTriangle, CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { useApp } from '../context/useApp';
import { DEMO_SECURITY_EVENTS } from '../context/demoData';
import { apiService } from '../services/api';
import {
  getPassphraseFingerprint,
  setSharedPassphrase,
  clearSeenMessageIds,
} from '../utils/security';

export default function SecurityCentre() {
  const { mode, backendOnline } = useApp();
  const [events, setEvents] = useState([]);
  const [passphraseInput, setPassphraseInput] = useState('');
  const [fingerprint, setFingerprint] = useState(getPassphraseFingerprint());
  const [keyStatus, setKeyStatus] = useState('');

  useEffect(() => {
    if (mode === 'demo') return;
    let cancelled = false;
    async function load() {
      try {
        const res = await apiService.getSecurityEvents({ limit: 50 });
        if (!cancelled) setEvents(res.events || []);
      } catch {
        // Offline
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [mode, backendOnline]);

  const displayedEvents = mode === 'demo' ? DEMO_SECURITY_EVENTS : events;

  const handleUpdatePassphrase = (e) => {
    e.preventDefault();
    if (setSharedPassphrase(passphraseInput)) {
      setFingerprint(getPassphraseFingerprint());
      setPassphraseInput('');
      setKeyStatus('Shared pairing key updated in memory for this session.');
    } else {
      setKeyStatus('Passphrase must be at least 8 characters.');
    }
  };

  const handleClearReplayCache = () => {
    clearSeenMessageIds();
    setKeyStatus('Local replay protection cache cleared.');
  };

  return (
    <div className="space-y-6">
      <div className="soft-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-[#6F9FE8]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#263653]">Security Centre</h2>
            <p className="text-xs text-[#74839B]">
              HMAC-SHA256 authentication, integrity checks, timestamp freshness, and replay
              protection.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { title: 'Authentication', desc: 'HMAC-SHA256 (64-bit tag)', icon: ShieldCheck },
            { title: 'Integrity', desc: 'CRC-16 + HMAC verification', icon: CheckCircle2 },
            { title: 'Timestamp', desc: 'Freshness window (±300s)', icon: Clock },
            { title: 'Replay Protection', desc: 'Unique Message ID cache', icon: RefreshCw },
          ].map(({ title, desc, icon: Icon }) => (
            <div key={title} className="p-4 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5]">
              <Icon className="w-4 h-4 text-[#6F9FE8] mb-1.5" />
              <div className="text-sm font-bold text-[#263653]">{title}</div>
              <div className="text-xs text-[#74839B] mt-0.5">{desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Shared Secret Provisioning */}
      <div className="soft-card p-6">
        <div className="flex items-center gap-2 mb-2">
          <KeyRound className="w-4 h-4 text-[#6F9FE8]" />
          <h3 className="text-base font-bold text-[#263653]">
            Device Pairing Key (In-Memory Only)
          </h3>
        </div>
        <p className="text-xs text-[#74839B] mb-3">
          Active Key Fingerprint:{' '}
          <span className="font-mono font-semibold text-[#263653]">{fingerprint}</span>. Both
          Phone A and Phone B must use the same pairing passphrase. Never stored in the database.
        </p>

        <form onSubmit={handleUpdatePassphrase} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="password"
            value={passphraseInput}
            onChange={(e) => setPassphraseInput(e.target.value)}
            placeholder="Enter shared pairing passphrase (min 8 chars)"
            className="flex-1 px-3.5 py-2 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5] text-sm text-[#263653]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#6F9FE8] text-white text-sm font-semibold"
          >
            Set Key
          </button>
          <button
            type="button"
            onClick={handleClearReplayCache}
            className="px-4 py-2 rounded-xl bg-[#F4F7FF] text-[#263653] border border-[#DCE6F5] text-sm font-semibold"
          >
            Clear Replay Cache
          </button>
        </form>
        {keyStatus && <p className="text-xs text-[#6F9FE8] font-medium mt-2">{keyStatus}</p>}
      </div>

      {/* Security Event History */}
      <div className="soft-card p-6">
        <h3 className="text-base font-bold text-[#263653] mb-4">
          Security Event History {mode === 'demo' && '(Simulated)'}
        </h3>

        {displayedEvents.length === 0 ? (
          <div className="text-center py-8 bg-[#F4F7FF] rounded-xl border border-[#DCE6F5] text-sm text-[#74839B]">
            No security events logged yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayedEvents.map((ev) => (
              <div
                key={ev.id}
                className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  ev.validation_status === 'valid'
                    ? 'bg-[#DDF4EA]/60 border-emerald-200'
                    : 'bg-[#FFF1E8] border-amber-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    {ev.validation_status === 'valid' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-700" />
                    )}
                    <span className="text-xs font-bold text-[#263653]">{ev.event_type}</span>
                    <span className="text-xs font-mono text-[#74839B]">ID: {ev.message_id}</span>
                  </div>
                  <p className="text-xs text-[#263653] mt-1">{ev.description}</p>
                </div>
                <span className="text-[11px] font-semibold uppercase px-2.5 py-1 rounded-full bg-white border border-[#DCE6F5] self-start sm:self-center">
                  {ev.validation_status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
