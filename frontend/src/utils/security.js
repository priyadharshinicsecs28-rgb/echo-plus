/**
 * PROJECT ECHO+ Security Module
 * Implements HMAC-SHA256 authentication, timestamp freshness validation,
 * replay protection, and message ID generation using Web Crypto API.
 * Works 100% offline without backend or internet.
 */

const SEEN_IDS_STORAGE_KEY = 'echo_plus_seen_message_ids';
const DEFAULT_PAIRING_PASSPHRASE = 'ECHO-PLUS-PROTOTYPE-KEY-2026';

let activePassphrase = DEFAULT_PAIRING_PASSPHRASE;

export function setSharedPassphrase(passphrase) {
  if (typeof passphrase === 'string' && passphrase.trim().length >= 8) {
    activePassphrase = passphrase.trim();
    return true;
  }
  return false;
}

export function getPassphraseFingerprint() {
  // Never expose the raw secret; return a masked fingerprint for UI display
  if (!activePassphrase) return 'NOT-SET';
  const len = activePassphrase.length;
  return `${activePassphrase.slice(0, 4)}••••${activePassphrase.slice(-2)} (${len} chars)`;
}

export function generateMessageId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  window.crypto.getRandomValues(bytes);
  let id = '';
  for (let i = 0; i < 6; i++) {
    id += chars[bytes[i] % chars.length];
  }
  return id;
}

async function getHmacKey() {
  const enc = new TextEncoder();
  const keyData = enc.encode(activePassphrase);
  return window.crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

/**
 * Compute truncated 8-byte (64-bit) HMAC-SHA256 tag over frame bytes.
 */
export async function computeHmacTag(dataBytes) {
  const key = await getHmacKey();
  const signature = await window.crypto.subtle.sign('HMAC', key, dataBytes);
  return new Uint8Array(signature).slice(0, 8);
}

/**
 * Verify truncated 8-byte HMAC-SHA256 tag in constant-time-like comparison.
 */
export async function verifyHmacTag(dataBytes, expectedTag) {
  const actualTag = await computeHmacTag(dataBytes);
  if (actualTag.length !== expectedTag.length) return false;
  let diff = 0;
  for (let i = 0; i < actualTag.length; i++) {
    diff |= actualTag[i] ^ expectedTag[i];
  }
  return diff === 0;
}

/**
 * Validate timestamp freshness against maxSkewSec (default 300s).
 */
export function validateTimestamp(msgTimestampSec, maxSkewSec = 300) {
  const nowSec = Math.floor(Date.now() / 1000);
  const skew = Math.abs(nowSec - msgTimestampSec);
  return {
    valid: skew <= maxSkewSec,
    skewSec: skew,
    nowSec,
  };
}

/**
 * Replay protection: check and record seen message IDs locally.
 */
export function isReplayMessage(messageId) {
  try {
    const raw = localStorage.getItem(SEEN_IDS_STORAGE_KEY);
    const seen = raw ? JSON.parse(raw) : [];
    return seen.includes(messageId);
  } catch {
    return false;
  }
}

export function markMessageIdSeen(messageId) {
  try {
    const raw = localStorage.getItem(SEEN_IDS_STORAGE_KEY);
    const seen = raw ? JSON.parse(raw) : [];
    if (!seen.includes(messageId)) {
      seen.push(messageId);
      // Keep last 500 IDs
      const trimmed = seen.slice(-500);
      localStorage.setItem(SEEN_IDS_STORAGE_KEY, JSON.stringify(trimmed));
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function clearSeenMessageIds() {
  try {
    localStorage.removeItem(SEEN_IDS_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
