# PROJECT ECHO+ Security Model

## Cryptographic & Protocol Controls
1. **HMAC-SHA256 Authentication**: Every frame is signed with a shared pairing key using `window.crypto.subtle` (Web Crypto API).
2. **Integrity Verification**: CRC-16/CCITT detects acoustic bit corruption (`invalid_frame`), and HMAC-SHA256 detects tampering or forgery (`invalid_hmac`).
3. **Timestamp Freshness**: Messages outside the configured skew window (default ±300 seconds) are rejected (`expired_timestamp`).
4. **Replay Protection**: Seen `message_id` values are cached locally (`localStorage`) so replayed recordings are rejected (`replay_detected`).

## Secret Provisioning
- The shared pairing passphrase is kept **in-memory only** and is never stored in the `SETTINGS` database table or exposed in API responses.
- The backend `POST /api/settings` endpoint explicitly rejects any key containing `secret`, `password`, `token`, `private_key`, or `hmac_key`.
