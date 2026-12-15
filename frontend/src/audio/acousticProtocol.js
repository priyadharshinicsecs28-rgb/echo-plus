/**
 * PROJECT ECHO+ Acoustic Protocol (BFSK + Frame Encoding/Decoding)
 *
 * Frame Layout:
 * [Wakeup Tone: 250ms @ 1500Hz]
 * [Sync Preamble: 2 bytes (0xAA, 0x55)]
 * [Frame ID: 1 byte (0xE1)]
 * [Category: 1 byte (0x01 - 0x05)]
 * [Message ID: 6 bytes (ASCII)]
 * [Timestamp: 4 bytes (uint32 big-endian)]
 * [Payload Length: 1 byte (0..120)]
 * [Payload: N bytes (UTF-8)]
 * [HMAC-SHA256 Tag: 8 bytes]
 * [CRC-16/CCITT: 2 bytes]
 */

import { computeHmacTag } from '../utils/security.js';

export const PROTOCOL_CONFIG = {
  WAKEUP_FREQ: 1500,
  FREQ_0: 1850,
  FREQ_1: 2450,
  WAKEUP_DURATION_MS: 250,
  BIT_DURATION_MS: 35,
  FRAME_ID: 0xe1,
  SYNC_BYTES: [0xaa, 0x55],
  MAX_PAYLOAD_BYTES: 120,
};

export const CATEGORIES = [
  { code: 0x01, id: 'Medical', label: 'Medical Emergency' },
  { code: 0x02, id: 'Fire', label: 'Fire / Smoke' },
  { code: 0x03, id: 'Natural Disaster', label: 'Natural Disaster' },
  { code: 0x04, id: 'Security', label: 'Security Threat' },
  { code: 0x05, id: 'SOS', label: 'General SOS' },
];

export function getCategoryCode(categoryId) {
  const found = CATEGORIES.find((c) => c.id === categoryId);
  return found ? found.code : 0x05;
}

export function getCategoryName(code) {
  const found = CATEGORIES.find((c) => c.code === code);
  return found ? found.id : 'SOS';
}

export function computeCrc16(bytes) {
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] << 8;
    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc;
}

/**
 * Build a complete authenticated binary frame ready for BFSK modulation.
 */
export async function buildAcousticFrame({ messageId, category, message, timestamp }) {
  const encoder = new TextEncoder();
  const payloadBytes = encoder.encode(message).slice(0, PROTOCOL_CONFIG.MAX_PAYLOAD_BYTES);
  const idBytes = encoder.encode(messageId.padEnd(6, '0').slice(0, 6));
  const catCode = getCategoryCode(category);

  // Body = FrameID(1) + Cat(1) + MsgID(6) + Timestamp(4) + Len(1) + Payload(N)
  const bodyLen = 1 + 1 + 6 + 4 + 1 + payloadBytes.length;
  const body = new Uint8Array(bodyLen);
  let offset = 0;

  body[offset++] = PROTOCOL_CONFIG.FRAME_ID;
  body[offset++] = catCode;
  body.set(idBytes, offset);
  offset += 6;

  // Timestamp uint32 big-endian
  body[offset++] = (timestamp >>> 24) & 0xff;
  body[offset++] = (timestamp >>> 16) & 0xff;
  body[offset++] = (timestamp >>> 8) & 0xff;
  body[offset++] = timestamp & 0xff;

  body[offset++] = payloadBytes.length;
  body.set(payloadBytes, offset);

  const hmacTag = await computeHmacTag(body);

  // FrameData = Body + HMAC(8)
  const frameData = new Uint8Array(body.length + hmacTag.length);
  frameData.set(body, 0);
  frameData.set(hmacTag, body.length);

  const crc = computeCrc16(frameData);

  // FullFrame = Sync(2) + FrameData + CRC(2)
  const fullFrame = new Uint8Array(2 + frameData.length + 2);
  fullFrame[0] = PROTOCOL_CONFIG.SYNC_BYTES[0];
  fullFrame[1] = PROTOCOL_CONFIG.SYNC_BYTES[1];
  fullFrame.set(frameData, 2);
  fullFrame[2 + frameData.length] = (crc >>> 8) & 0xff;
  fullFrame[2 + frameData.length + 1] = crc & 0xff;

  return fullFrame;
}

/**
 * Convert byte array to array of bits (MSB first).
 */
export function bytesToBits(bytes) {
  const bits = [];
  for (let i = 0; i < bytes.length; i++) {
    for (let b = 7; b >= 0; b--) {
      bits.push((bytes[i] >> b) & 1);
    }
  }
  return bits;
}

/**
 * Synthesize AudioBuffer from a binary frame using Web Audio API.
 */
export function synthesizeAcousticBuffer(audioCtx, frameBytes, bitDurationMs = PROTOCOL_CONFIG.BIT_DURATION_MS) {
  const sampleRate = audioCtx.sampleRate;
  const bits = bytesToBits(frameBytes);

  const wakeupSamples = Math.floor((PROTOCOL_CONFIG.WAKEUP_DURATION_MS / 1000) * sampleRate);
  const bitSamples = Math.floor((bitDurationMs / 1000) * sampleRate);
  const totalSamples = wakeupSamples + bits.length * bitSamples;

  const buffer = audioCtx.createBuffer(1, totalSamples, sampleRate);
  const channel = buffer.getChannelData(0);

  // 1. Wake-up tone
  for (let i = 0; i < wakeupSamples; i++) {
    const t = i / sampleRate;
    const env = Math.min(1, i / 200, (wakeupSamples - i) / 200);
    channel[i] = 0.8 * env * Math.sin(2 * Math.PI * PROTOCOL_CONFIG.WAKEUP_FREQ * t);
  }

  // 2. BFSK modulated bits
  let sampleIdx = wakeupSamples;
  for (let b = 0; b < bits.length; b++) {
    const freq = bits[b] === 1 ? PROTOCOL_CONFIG.FREQ_1 : PROTOCOL_CONFIG.FREQ_0;
    for (let i = 0; i < bitSamples; i++) {
      const t = i / sampleRate;
      const env = Math.min(1, i / 40, (bitSamples - i) / 40);
      channel[sampleIdx++] = 0.8 * env * Math.sin(2 * Math.PI * freq * t);
    }
  }

  return {
    buffer,
    durationSec: totalSamples / sampleRate,
    bitCount: bits.length,
  };
}
