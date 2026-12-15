import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Sender from './pages/Sender';
import Receiver from './pages/Receiver';
import SecurityCentre from './pages/SecurityCentre';
import EmergencyHistory from './pages/EmergencyHistory';
import SettingsPage from './pages/SettingsPage';
import AboutPage from './pages/AboutPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="sender" element={<Sender />} />
            <Route path="receiver" element={<Receiver />} />
            <Route path="security" element={<SecurityCentre />} />
            <Route path="history" element={<EmergencyHistory />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="about" element={<AboutPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
