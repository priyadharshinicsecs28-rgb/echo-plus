/**
 * PROJECT ECHO+ Acoustic Receiver
 * Captures microphone audio via Web Audio API, visualizes waveform,
 * detects wake-up tone + BFSK bits using Goertzel algorithm,
 * and decodes + verifies the emergency frame.
 */

import {
  PROTOCOL_CONFIG,
  computeCrc16,
  getCategoryName,
} from './acousticProtocol.js';
import {
  verifyHmacTag,
  validateTimestamp,
  isReplayMessage,
  markMessageIdSeen,
} from '../utils/security.js';

/**
 * Goertzel power calculation for a target frequency over a sample block.
 */
function goertzelPower(samples, targetFreq, sampleRate) {
  const k = Math.round((samples.length * targetFreq) / sampleRate);
  const omega = (2 * Math.PI * k) / samples.length;
  const coeff = 2 * Math.cos(omega);
  let q0 = 0;
  let q1 = 0;
  let q2 = 0;

  for (let i = 0; i < samples.length; i++) {
    q0 = coeff * q1 - q2 + samples[i];
    q2 = q1;
    q1 = q0;
  }
  return q1 * q1 + q2 * q2 - q1 * q2 * coeff;
}

export class AcousticReceiver {
  constructor({
    onWaveform,
    onStatusChange,
    onSignalDetected,
    onFrameDecoded,
    onError,
    bitDurationMs = PROTOCOL_CONFIG.BIT_DURATION_MS,
    maxSkewSec = 300,
  }) {
    this.onWaveform = onWaveform;
    this.onStatusChange = onStatusChange;
    this.onSignalDetected = onSignalDetected;
    this.onFrameDecoded = onFrameDecoded;
    this.onError = onError;
    this.bitDurationMs = bitDurationMs;
    this.maxSkewSec = maxSkewSec;

    this.audioCtx = null;
    this.stream = null;
    this.analyser = null;
    this.processor = null;
    this.isListening = false;
    this.animFrameId = null;

    this.state = 'IDLE'; // IDLE | WAKEUP_LOCKED | RECEIVING
    this.sampleBuffer = [];
    this.bitBuffer = [];
    this.wakeupHits = 0;
  }

  async start() {
    if (!window.isSecureContext) {
      const msg = 'Microphone access requires a secure context (HTTPS or localhost).';
      this.onError?.(msg);
      throw new Error(msg);
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg = 'Web Audio / MediaDevices API is not supported in this browser.';
      this.onError?.(msg);
      throw new Error(msg);
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: true,
        },
      });
    } catch (err) {
      const msg =
        err.name === 'NotAllowedError'
          ? 'Microphone permission denied. Please allow microphone access.'
          : `Microphone error: ${err.message}`;
      this.onError?.(msg);
      throw new Error(msg);
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.audioCtx = new AudioCtx();
    const source = this.audioCtx.createMediaStreamSource(this.stream);

    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 1024;
    source.connect(this.analyser);

    this.processor = this.audioCtx.createScriptProcessor(1024, 1, 1);
    this.silentGain = this.audioCtx.createGain();
    this.silentGain.gain.value = 0;
    source.connect(this.processor);
    this.processor.connect(this.silentGain);
    this.silentGain.connect(this.audioCtx.destination);

    this.isListening = true;
    this.state = 'IDLE';
    this.sampleBuffer = [];
    this.bitBuffer = [];
    this.wakeupHits = 0;

    this.onStatusChange?.('Listening for acoustic signal...');

    this.processor.onaudioprocess = (e) => {
      if (!this.isListening) return;
      const input = e.inputBuffer.getChannelData(0);
      this._processSamples(input);
    };

    this._renderWaveformLoop();
  }

  stop() {
    this.isListening = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.analyser) {
      this.analyser.disconnect();
      this.analyser = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.state = 'IDLE';
    this.onStatusChange?.('Stopped');
  }

  _renderWaveformLoop() {
    if (!this.isListening || !this.analyser) return;
    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteTimeDomainData(dataArray);
    this.onWaveform?.(dataArray);
    this.animFrameId = requestAnimationFrame(() => this._renderWaveformLoop());
  }

  _processSamples(input) {
    const sampleRate = this.audioCtx.sampleRate;
    const bitSamples = Math.floor((this.bitDurationMs / 1000) * sampleRate);

    for (let i = 0; i < input.length; i++) {
      this.sampleBuffer.push(input[i]);
    }

    while (this.sampleBuffer.length >= bitSamples) {
      const block = this.sampleBuffer.slice(0, bitSamples);
      this.sampleBuffer = this.sampleBuffer.slice(bitSamples);

      const pWake = goertzelPower(block, PROTOCOL_CONFIG.WAKEUP_FREQ, sampleRate);
      const p0 = goertzelPower(block, PROTOCOL_CONFIG.FREQ_0, sampleRate);
      const p1 = goertzelPower(block, PROTOCOL_CONFIG.FREQ_1, sampleRate);

      if (this.state === 'IDLE') {
        if (pWake > p0 * 2.5 && pWake > p1 * 2.5 && pWake > 0.5) {
          this.wakeupHits++;
          if (this.wakeupHits >= 3) {
            this.state = 'WAKEUP_LOCKED';
            this.bitBuffer = [];
            this.onSignalDetected?.(true);
            this.onStatusChange?.('Wake-up tone detected! Receiving frame...');
          }
        } else {
          this.wakeupHits = Math.max(0, this.wakeupHits - 1);
        }
      } else if (this.state === 'WAKEUP_LOCKED') {
        // Wait for wake-up tone to end and data tones to begin
        if (pWake < Math.max(p0, p1)) {
          this.state = 'RECEIVING';
          this.bitBuffer.push(p1 > p0 ? 1 : 0);
        }
      } else if (this.state === 'RECEIVING') {
        this.bitBuffer.push(p1 > p0 ? 1 : 0);

        // Max possible frame = (2 + 13 + 120 + 8 + 2) * 8 = 1160 bits
        // Check if we have enough bits to read header (2 + 13 bytes = 15 bytes = 120 bits)
        if (this.bitBuffer.length >= 120 && this.bitBuffer.length % 8 === 0) {
          const bytes = this._bitsToBytes(this.bitBuffer);
          // Sync check
          if (
            bytes[0] !== PROTOCOL_CONFIG.SYNC_BYTES[0] ||
            bytes[1] !== PROTOCOL_CONFIG.SYNC_BYTES[1]
          ) {
            this._resetToIdle('Invalid sync preamble detected.');
            return;
          }

          const payloadLen = bytes[14];
          const expectedTotalBytes = 2 + 13 + payloadLen + 8 + 2;
          if (payloadLen > PROTOCOL_CONFIG.MAX_PAYLOAD_BYTES) {
            this._resetToIdle('Invalid payload length in frame.');
            return;
          }

          if (bytes.length >= expectedTotalBytes) {
            const frameBytes = bytes.slice(0, expectedTotalBytes);
            this._resetToIdle('Frame received. Verifying...');
            this._decodeAndVerify(frameBytes);
            return;
          }
        }

        if (this.bitBuffer.length > 1200) {
          this._resetToIdle('Signal timeout / incomplete frame.');
        }
      }
    }
  }

  _resetToIdle(statusMsg) {
    this.state = 'IDLE';
    this.bitBuffer = [];
    this.wakeupHits = 0;
    this.onSignalDetected?.(false);
    if (statusMsg) this.onStatusChange?.(statusMsg);
  }

  _bitsToBytes(bits) {
    const byteCount = Math.floor(bits.length / 8);
    const bytes = new Uint8Array(byteCount);
    for (let i = 0; i < byteCount; i++) {
      let val = 0;
      for (let b = 0; b < 8; b++) {
        val = (val << 1) | bits[i * 8 + b];
      }
      bytes[i] = val;
    }
    return bytes;
  }

  async _decodeAndVerify(fullFrame) {
    const frameData = fullFrame.slice(2, fullFrame.length - 2);
    const rxCrc = (fullFrame[fullFrame.length - 2] << 8) | fullFrame[fullFrame.length - 1];
    const calcCrc = computeCrc16(frameData);

    if (rxCrc !== calcCrc) {
      this.onFrameDecoded?.({
        valid: false,
        authentication_status: 'invalid_frame',
        reason: 'CRC-16 checksum mismatch (acoustic interference or corrupted frame).',
      });
      return;
    }

    const body = frameData.slice(0, frameData.length - 8);
    const rxHmac = frameData.slice(frameData.length - 8);

    const frameId = body[0];
    if (frameId !== PROTOCOL_CONFIG.FRAME_ID) {
      this.onFrameDecoded?.({
        valid: false,
        authentication_status: 'invalid_frame',
        reason: `Unknown frame identifier: 0x${frameId.toString(16)}`,
      });
      return;
    }

    const catCode = body[1];
    const decoder = new TextDecoder();
    const messageId = decoder.decode(body.slice(2, 8)).replace(/\0/g, '').trim();
    const timestamp =
      ((body[8] << 24) | (body[9] << 16) | (body[10] << 8) | body[11]) >>> 0;
    const payloadLen = body[12];
    const message = decoder.decode(body.slice(13, 13 + payloadLen));
    const category = getCategoryName(catCode);

    // 1. Verify HMAC-SHA256
    const hmacValid = await verifyHmacTag(body, rxHmac);
    if (!hmacValid) {
      this.onFrameDecoded?.({
        valid: false,
        message_id: messageId,
        category,
        message,
        timestamp,
        authentication_status: 'invalid_hmac',
        reason: 'HMAC-SHA256 authentication failed. Message may be forged or tampered.',
      });
      return;
    }

    // 2. Verify Timestamp Freshness
    const tsCheck = validateTimestamp(timestamp, this.maxSkewSec);
    if (!tsCheck.valid) {
      this.onFrameDecoded?.({
        valid: false,
        message_id: messageId,
        category,
        message,
        timestamp,
        authentication_status: 'expired_timestamp',
        reason: `Timestamp expired (skew: ${tsCheck.skewSec}s > ${this.maxSkewSec}s).`,
      });
      return;
    }

    // 3. Replay Protection
    if (isReplayMessage(messageId)) {
      this.onFrameDecoded?.({
        valid: false,
        message_id: messageId,
        category,
        message,
        timestamp,
        authentication_status: 'replay_detected',
        reason: `Replay attack blocked: Message ID ${messageId} was already processed.`,
      });
      return;
    }

    markMessageIdSeen(messageId);

    this.onFrameDecoded?.({
      valid: true,
      message_id: messageId,
      category,
      message,
      timestamp,
      authentication_status: 'verified',
      reason: 'HMAC-SHA256, timestamp, and replay checks passed.',
    });
  }
}
