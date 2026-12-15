# PROJECT ECHO+ Architecture

## Overview
PROJECT ECHO+ is an **Offline Acoustic Emergency Communication System** designed for two-device smartphone communication without internet, Wi-Fi, Bluetooth, or cellular connectivity.

## System Layers
1. **Frontend (React + Vite + Tailwind CSS)**
   - **Web Audio API**: Synthesizes BFSK audio signals on the Sender (Phone A) and captures/demodulates microphone audio on the Receiver (Phone B) using the Goertzel algorithm.
   - **Web Crypto API**: Performs local HMAC-SHA256 signing and verification.
   - **Offline-First**: Acoustic encoding, decoding, and security verification run 100% locally in the browser.

2. **Backend (Python + Flask + SQLAlchemy + SQLite)**
   - Provides local REST API endpoints (`/api/health`, `/api/alerts`, `/api/security/events`, `/api/statistics`, `/api/settings`) for persistent logging and analytics.
   - Automatically initializes `echo_plus.db` with `ALERTS`, `SECURITY_EVENTS`, and `SETTINGS` tables.
