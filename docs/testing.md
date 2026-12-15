# PROJECT ECHO+ Testing Guide

## Backend Automated Tests
Run from `backend/`:
```bash
pytest -v
```
Covers `/api/health`, `/api/alerts`, `/api/statistics`, `/api/security/events`, and `/api/settings` secret-rejection rules.

## Frontend Build Verification
Run from `frontend/`:
```bash
npm run build
```

## Two-Phone Acoustic Testing
1. Start the frontend (`npm run dev -- --host`) on a secure origin (HTTPS or `localhost` via USB port-forwarding).
2. Open **Sender Module** on Phone A and **Receiver Module** on Phone B.
3. Ensure both devices use the same pairing passphrase in **Security Centre**.
4. Click **Start Listening** on Phone B, then **Generate Audio** and **Play Signal** on Phone A.
5. Verify Phone B decodes the alert, passes HMAC-SHA256, timestamp, and replay checks, and displays the verified emergency notification.
