# PROJECT ECHO+

**Offline Acoustic Emergency Communication System**  
*Hear the Signal. Respond Offline.*

PROJECT ECHO+ enables nearby smartphones to transmit and verify authenticated emergency alerts using sound waves—without internet, Wi-Fi, Bluetooth, or cellular connectivity.

## Features
- **Real Acoustic Communication**: BFSK modulation (1850 Hz / 2450 Hz) with 1500 Hz wake-up tone, Goertzel demodulation, and live waveform visualization.
- **Security Centre**: HMAC-SHA256 authentication, CRC-16 integrity checks, timestamp freshness validation, and replay protection.
- **Offline-First**: Encoding, decoding, and verification run 100% locally in the browser via Web Audio API and Web Crypto API.
- **Local Persistence**: Python Flask + SQLAlchemy + SQLite backend for alert history, security events, and settings.
- **Real Mode & Demo Mode**: Clearly separated live acoustic mode and simulated demo mode.

## Technology Stack
- **Frontend**: React, Vite, Tailwind CSS, React Router, Lucide React, Web Audio API, Web Crypto API
- **Backend**: Python, Flask, Flask-CORS, Flask-SQLAlchemy
- **Database**: SQLite

## Quick Start

### 1. Backend Startup
```bash
cd backend
pip install -r requirements.txt
python app.py
```
The Flask API runs on `http://127.0.0.1:5000` and automatically initializes `echo_plus.db`.

### 2. Frontend Startup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 3. Running Tests
```bash
cd backend
pytest -v
```

## Known Limitations
- Acoustic range and reliability depend on device speaker/microphone quality and ambient noise.
- Browser microphone access (`getUserMedia`) requires a secure context (`https://` or `http://localhost`).
