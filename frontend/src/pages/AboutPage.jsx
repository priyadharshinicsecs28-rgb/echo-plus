import React from 'react';
import { Info, Cpu, Shield, Waves, Layers } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <div className="soft-card p-6">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] flex items-center justify-center">
            <Info className="w-5 h-5 text-[#6F9FE8]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#263653]">About PROJECT ECHO+</h2>
            <p className="text-xs text-[#74839B]">
              Offline Acoustic Emergency Communication System — Hear the Signal. Respond Offline.
            </p>
          </div>
        </div>
        <p className="text-sm text-[#263653] leading-relaxed">
          PROJECT ECHO+ enables nearby smartphones to transmit and verify authenticated emergency
          alerts using sound waves alone—requiring zero internet, Wi-Fi, Bluetooth, or cellular
          connectivity.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="soft-card p-5">
          <h3 className="text-sm font-bold text-[#263653] flex items-center gap-2 mb-2">
            <Waves className="w-4 h-4 text-[#6F9FE8]" /> Problem Statement
          </h3>
          <p className="text-xs text-[#74839B] leading-relaxed">
            During natural disasters, power outages, or underground emergencies, cellular towers,
            Wi-Fi routers, and internet backhauls often fail. Nearby devices lose the ability to
            coordinate or broadcast structured alerts.
          </p>
        </div>

        <div className="soft-card p-5">
          <h3 className="text-sm font-bold text-[#263653] flex items-center gap-2 mb-2">
            <Shield className="w-4 h-4 text-[#6F9FE8]" /> Proposed Solution
          </h3>
          <p className="text-xs text-[#74839B] leading-relaxed">
            Use standard smartphone speakers and microphones with Binary Frequency Shift Keying
            (BFSK) and HMAC-SHA256 authentication to broadcast compact, tamper-evident emergency
            frames over the air.
          </p>
        </div>

        <div className="soft-card p-5">
          <h3 className="text-sm font-bold text-[#263653] flex items-center gap-2 mb-2">
            <Cpu className="w-4 h-4 text-[#6F9FE8]" /> Technology Stack
          </h3>
          <ul className="text-xs text-[#74839B] space-y-1 list-disc list-inside">
            <li>Frontend: React, Vite, Tailwind CSS, Web Audio API, Web Crypto API</li>
            <li>Backend: Python, Flask, Flask-CORS, SQLAlchemy ORM</li>
            <li>Database: SQLite (Alerts, Security Events, Settings)</li>
            <li>Security: HMAC-SHA256, CRC-16, Timestamp Freshness, Replay Protection</li>
          </ul>
        </div>

        <div className="soft-card p-5">
          <h3 className="text-sm font-bold text-[#263653] flex items-center gap-2 mb-2">
            <Layers className="w-4 h-4 text-[#6F9FE8]" /> Future Enhancements
          </h3>
          <ul className="text-xs text-[#74839B] space-y-1 list-disc list-inside">
            <li>Multi-hop acoustic mesh relaying between devices</li>
            <li>Forward Error Correction (Reed-Solomon) for noisy environments</li>
            <li>Ultrasonic / near-ultrasonic frequency profiles</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
