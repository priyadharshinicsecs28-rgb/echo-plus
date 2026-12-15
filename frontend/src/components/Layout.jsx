import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  Mic,
  ShieldCheck,
  History,
  Settings,
  Info,
  Menu,
  X,
  WifiOff,
  Database,
  FlaskConical,
  Waves,
} from 'lucide-react';
import { useApp } from '../context/useApp';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/sender', label: 'Sender Module', icon: Radio },
  { to: '/receiver', label: 'Receiver Module', icon: Mic },
  { to: '/security', label: 'Security Centre', icon: ShieldCheck },
  { to: '/history', label: 'Emergency History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/about', label: 'About Project', icon: Info },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { mode, setMode, backendOnline } = useApp();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#EAF2FF] text-[#263653]">
      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-[#DCE6F5] sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#6F9FE8] flex items-center justify-center text-white shadow-sm">
            <Waves className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight text-[#263653]">PROJECT ECHO+</h1>
            <p className="text-[11px] text-[#74839B]">Hear the Signal. Respond Offline.</p>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg bg-[#F4F7FF] text-[#263653] border border-[#DCE6F5]"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'fixed inset-0 z-40 flex' : 'hidden'
        } lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#DCE6F5]`}
      >
        <div className="flex flex-col flex-1 min-h-0 p-5">
          {/* Brand */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#6F9FE8] flex items-center justify-center text-white shadow-sm">
                <Waves className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-bold text-lg leading-tight text-[#263653]">PROJECT ECHO+</h1>
                <p className="text-xs text-[#74839B]">Acoustic Emergency</p>
              </div>
            </div>
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#74839B]"
              aria-label="Close Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mode Switcher */}
          <div className="mb-5 p-3 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#74839B] mb-2">
              Operation Mode
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setMode('real')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 ${
                  mode === 'real'
                    ? 'bg-[#6F9FE8] text-white shadow-sm'
                    : 'bg-white text-[#74839B] border border-[#DCE6F5]'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                Real Mode
              </button>
              <button
                onClick={() => setMode('demo')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 ${
                  mode === 'demo'
                    ? 'bg-[#EAE4FF] text-[#263653] border border-[#A9C8F5] shadow-sm'
                    : 'bg-white text-[#74839B] border border-[#DCE6F5]'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                Demo Mode
              </button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#EAF2FF] text-[#263653] font-semibold border border-[#A9C8F5]'
                      : 'text-[#74839B] hover:bg-[#F4F7FF] hover:text-[#263653]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0 text-[#6F9FE8]" />
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Status Footer */}
          <div className="mt-4 pt-4 border-t border-[#DCE6F5] space-y-2">
            <div className="flex items-center justify-between text-xs px-2 py-1.5 rounded-lg bg-[#DDF4EA] text-[#263653]">
              <span className="flex items-center gap-1.5 font-medium">
                <WifiOff className="w-3.5 h-3.5" />
                Acoustic Offline Ready
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <div
              className={`flex items-center justify-between text-xs px-2 py-1.5 rounded-lg ${
                backendOnline ? 'bg-[#F4F7FF] text-[#263653]' : 'bg-[#FFF1E8] text-[#263653]'
              }`}
            >
              <span className="flex items-center gap-1.5 font-medium">
                <Database className="w-3.5 h-3.5" />
                {backendOnline ? 'Local DB Connected' : 'Local DB Offline'}
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  backendOnline ? 'bg-[#6F9FE8]' : 'bg-amber-500'
                }`}
              />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:pl-72 min-w-0">
        {mode === 'demo' && (
          <div className="bg-[#EAE4FF] border-b border-[#DCE6F5] px-4 lg:px-8 py-2 text-xs font-medium text-[#263653] flex items-center justify-between">
            <span>
              <strong>DEMO MODE ACTIVE:</strong> Displaying simulated sample alerts and security
              events. Real acoustic records are kept separate.
            </span>
            <button
              onClick={() => setMode('real')}
              className="underline font-semibold ml-3 shrink-0"
            >
              Switch to Real Mode
            </button>
          </div>
        )}
        <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
