import React, { useState, useRef } from 'react';
import { Radio, Volume2, Square, Sparkles, CheckCircle2, Clock, Hash } from 'lucide-react';
import {
  CATEGORIES,
  buildAcousticFrame,
  synthesizeAcousticBuffer,
} from '../audio/acousticProtocol';
import { generateMessageId } from '../utils/security';
import { apiService } from '../services/api';
import { useApp } from '../context/useApp';

export default function Sender() {
  const { mode, backendOnline, settings } = useApp();
  const [category, setCategory] = useState('Medical');
  const [message, setMessage] = useState('');
  const [messageId, setMessageId] = useState('');
  const [timestamp, setTimestamp] = useState(null);
  const [audioStatus, setAudioStatus] = useState('Idle — Ready to encode');
  const [transmissionResult, setTransmissionResult] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasBuffer, setHasBuffer] = useState(false);

  const audioCtxRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const bufferRef = useRef(null);
  const metaRef = useRef(null);

  const handleGenerateAudio = async (e) => {
    e.preventDefault();
    if (!message.trim()) {
      setAudioStatus('Please enter an emergency message.');
      return;
    }

    const newId = generateMessageId();
    const ts = Math.floor(Date.now() / 1000);
    setMessageId(newId);
    setTimestamp(ts);
    setTransmissionResult(null);
    setAudioStatus('Encoding & signing frame with HMAC-SHA256...');

    try {
      const frame = await buildAcousticFrame({
        messageId: newId,
        category,
        message: message.trim(),
        timestamp: ts,
      });

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      const bitMs = Math.max(20, Math.round(1000 / Number(settings.baud_rate || 28)));
      const { buffer, durationSec, bitCount } = synthesizeAcousticBuffer(
        audioCtxRef.current,
        frame,
        bitMs
      );

      bufferRef.current = buffer;
      metaRef.current = { messageId: newId, category, message: message.trim(), timestamp: ts };
      setHasBuffer(true);
      setAudioStatus(
        `Audio ready (${bitCount} bits, ${durationSec.toFixed(1)}s). Click "Play Signal" to transmit.`
      );
    } catch (err) {
      setAudioStatus(`Encoding error: ${err.message}`);
    }
  };

  const handlePlaySignal = async () => {
    if (!bufferRef.current || !audioCtxRef.current) return;
    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume();
    }

    const source = audioCtxRef.current.createBufferSource();
    source.buffer = bufferRef.current;

    const gainNode = audioCtxRef.current.createGain();
    gainNode.gain.value = Number(settings.signal_volume || 0.85);

    source.connect(gainNode);
    gainNode.connect(audioCtxRef.current.destination);

    sourceNodeRef.current = source;
    setIsPlaying(true);
    setAudioStatus('Transmitting acoustic signal via speaker...');

    source.onended = async () => {
      setIsPlaying(false);
      setAudioStatus('Transmission complete.');
      const meta = metaRef.current;
      if (meta) {
        setTransmissionResult({
          status: 'Transmitted',
          message_id: meta.messageId,
          timestamp: meta.timestamp,
          mode,
        });

        if (mode === 'real' && backendOnline) {
          try {
            await apiService.createAlert({
              message_id: meta.messageId,
              category: meta.category,
              message: meta.message,
              timestamp: meta.timestamp,
              direction: 'sent',
              transmission_status: 'transmitted',
              authentication_status: 'verified',
            });
          } catch {
            // Offline acoustic transmission still succeeded
          }
        }
      }
    };

    source.start();
  };

  const handleStopTransmission = () => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
      sourceNodeRef.current = null;
    }
    setIsPlaying(false);
    setAudioStatus('Transmission stopped by user.');
  };

  return (
    <div className="space-y-6">
      <div className="soft-card p-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] flex items-center justify-center">
            <Radio className="w-5 h-5 text-[#6F9FE8]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#263653]">Sender Module (Phone A)</h2>
            <p className="text-xs text-[#74839B]">
              Encode, HMAC-sign, and broadcast an emergency alert over sound waves.
            </p>
          </div>
        </div>

        <form onSubmit={handleGenerateAudio} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#263653] mb-1.5">
              Emergency Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setCategory(cat.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    category === cat.id
                      ? 'bg-[#6F9FE8] text-white border-[#6F9FE8] shadow-sm'
                      : 'bg-[#F4F7FF] text-[#263653] border-[#DCE6F5] hover:bg-[#EAF2FF]'
                  }`}
                >
                  {cat.id}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#263653] mb-1.5">
              Emergency Message (max 120 bytes)
            </label>
            <textarea
              rows={3}
              maxLength={120}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g., Medical emergency at Building A, Floor 2. Need assistance."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5] text-sm text-[#263653] focus:outline-none focus:border-[#6F9FE8]"
            />
            <div className="text-right text-[11px] text-[#74839B] mt-1">
              {message.length}/120 characters
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6F9FE8] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition"
            >
              <Sparkles className="w-4 h-4" />
              Generate Audio
            </button>

            <button
              type="button"
              disabled={!hasBuffer || isPlaying}
              onClick={handlePlaySignal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#DDF4EA] text-emerald-900 border border-emerald-200 text-sm font-semibold disabled:opacity-50 transition"
            >
              <Volume2 className="w-4 h-4" />
              Play Signal
            </button>

            <button
              type="button"
              disabled={!isPlaying}
              onClick={handleStopTransmission}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFF1E8] text-amber-900 border border-amber-200 text-sm font-semibold disabled:opacity-50 transition"
            >
              <Square className="w-4 h-4" />
              Stop Transmission
            </button>
          </div>
        </form>
      </div>

      {/* Status & Metadata */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="soft-card p-4">
          <div className="text-xs text-[#74839B] font-medium">Audio Status</div>
          <div className="text-sm font-semibold text-[#263653] mt-1">{audioStatus}</div>
        </div>
        <div className="soft-card p-4">
          <div className="text-xs text-[#74839B] font-medium flex items-center gap-1">
            <Hash className="w-3.5 h-3.5" /> Message ID
          </div>
          <div className="text-sm font-mono font-bold text-[#263653] mt-1">
            {messageId || '—'}
          </div>
        </div>
        <div className="soft-card p-4">
          <div className="text-xs text-[#74839B] font-medium flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Timestamp (Unix)
          </div>
          <div className="text-sm font-mono font-semibold text-[#263653] mt-1">
            {timestamp ? `${timestamp} (${new Date(timestamp * 1000).toLocaleTimeString()})` : '—'}
          </div>
        </div>
      </div>

      {transmissionResult && (
        <div className="soft-card p-4 bg-[#DDF4EA] border-emerald-200 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
          <div className="text-sm text-emerald-950">
            <strong>Transmission Result:</strong> Signal {transmissionResult.message_id} played
            successfully through speaker.
          </div>
        </div>
      )}
    </div>
  );
}
