import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Radio, ShieldCheck, ShieldAlert, AlertCircle } from 'lucide-react';
import { AcousticReceiver } from '../audio/acousticReceiver';
import { apiService } from '../services/api';
import { useApp } from '../context/useApp';

export default function Receiver() {
  const { mode, backendOnline, settings } = useApp();
  const [isListening, setIsListening] = useState(false);
  const [micPermission, setMicPermission] = useState('Prompt / Unknown');
  const [statusText, setStatusText] = useState('Idle — Click "Start Listening" to begin');
  const [signalDetected, setSignalDetected] = useState(false);
  const [decodedAlert, setDecodedAlert] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const canvasRef = useRef(null);
  const receiverRef = useRef(null);

  useEffect(() => {
    return () => {
      receiverRef.current?.stop();
    };
  }, []);

  const drawWaveform = (dataArray) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;

    ctx.fillStyle = '#F4F7FF';
    ctx.fillRect(0, 0, width, height);

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#6F9FE8';
    ctx.beginPath();

    const sliceWidth = width / dataArray.length;
    let x = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const v = dataArray[i] / 128.0;
      const y = (v * height) / 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      x += sliceWidth;
    }
    ctx.lineTo(width, height / 2);
    ctx.stroke();
  };

  const handleStartListening = async () => {
    setErrorMsg('');
    setDecodedAlert(null);

    const bitMs = Math.max(20, Math.round(1000 / Number(settings.baud_rate || 28)));
    const maxSkew = Number(settings.max_timestamp_skew_sec || 300);

    const receiver = new AcousticReceiver({
      bitDurationMs: bitMs,
      maxSkewSec: maxSkew,
      onWaveform: drawWaveform,
      onStatusChange: setStatusText,
      onSignalDetected: setSignalDetected,
      onError: (msg) => {
        setErrorMsg(msg);
        setMicPermission('Denied / Unavailable');
        setIsListening(false);
      },
      onFrameDecoded: async (result) => {
        setDecodedAlert(result);
        setStatusText(
          result.valid
            ? 'Valid emergency alert decoded and verified!'
            : `Signal rejected: ${result.authentication_status}`
        );

        if (mode === 'real' && backendOnline && result.message_id) {
          try {
            await apiService.createAlert({
              message_id: result.message_id || 'UNKNOWN',
              category: result.category || 'SOS',
              message: result.message || result.reason,
              timestamp: result.timestamp || Math.floor(Date.now() / 1000),
              direction: 'received',
              transmission_status: result.valid ? 'decoded' : 'rejected',
              authentication_status: result.authentication_status,
            });
          } catch {
            // Offline reception still works
          }
        }
      },
    });

    try {
      await receiver.start();
      receiverRef.current = receiver;
      setMicPermission('Granted');
      setIsListening(true);
    } catch {
      // Error already handled by onError
    }
  };

  const handleStopListening = () => {
    receiverRef.current?.stop();
    receiverRef.current = null;
    setIsListening(false);
    setSignalDetected(false);
  };

  return (
    <div className="space-y-6">
      <div className="soft-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] flex items-center justify-center">
              <Mic className="w-5 h-5 text-[#6F9FE8]" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#263653]">Receiver Module (Phone B)</h2>
              <p className="text-xs text-[#74839B]">
                Capture microphone audio, detect BFSK signals, decode, and verify authenticity.
              </p>
            </div>
          </div>

          <div className="flex gap-2.5">
            {!isListening ? (
              <button
                onClick={handleStartListening}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6F9FE8] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition"
              >
                <Mic className="w-4 h-4" />
                Start Listening
              </button>
            ) : (
              <button
                onClick={handleStopListening}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFF1E8] text-amber-900 border border-amber-200 text-sm font-semibold transition"
              >
                <MicOff className="w-4 h-4" />
                Stop Listening
              </button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#FFF1E8] border border-amber-200 text-sm text-amber-900 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* Waveform */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-[#74839B] mb-2">
            <span>Live Audio Waveform</span>
            <span className="flex items-center gap-1.5 font-semibold">
              <Radio
                className={`w-3.5 h-3.5 ${
                  signalDetected ? 'text-emerald-600 animate-pulse' : 'text-[#74839B]'
                }`}
              />
              {signalDetected ? 'Signal Detected' : 'Waiting for Signal'}
            </span>
          </div>
          <canvas
            ref={canvasRef}
            width={700}
            height={120}
            className="w-full h-28 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5]"
          />
        </div>

        {/* Status Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
          <div className="p-3.5 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5]">
            <div className="text-xs text-[#74839B]">Microphone Permission</div>
            <div className="text-sm font-semibold text-[#263653] mt-0.5">{micPermission}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F4F7FF] border border-[#DCE6F5]">
            <div className="text-xs text-[#74839B]">Receiver Status</div>
            <div className="text-sm font-semibold text-[#263653] mt-0.5">{statusText}</div>
          </div>
        </div>
      </div>

      {/* Decoded Emergency Notification */}
      {decodedAlert && (
        <div
          className={`soft-card p-6 border ${
            decodedAlert.valid
              ? 'bg-[#DDF4EA] border-emerald-200'
              : 'bg-[#FFF1E8] border-amber-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {decodedAlert.valid ? (
              <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-[#263653]">
                  {decodedAlert.valid
                    ? 'Verified Emergency Alert Received'
                    : 'Rejected / Invalid Acoustic Signal'}
                </h3>
                {decodedAlert.category && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white border border-[#DCE6F5]">
                    {decodedAlert.category}
                  </span>
                )}
              </div>

              {decodedAlert.message && (
                <p className="text-sm font-medium text-[#263653] mt-2 bg-white/80 p-3 rounded-xl border border-[#DCE6F5]">
                  {decodedAlert.message}
                </p>
              )}

              <div className="mt-3 text-xs text-[#263653] space-y-1">
                <div>
                  <strong>Authentication Result:</strong> {decodedAlert.authentication_status}
                </div>
                <div>
                  <strong>Details:</strong> {decodedAlert.reason}
                </div>
                {decodedAlert.message_id && (
                  <div>
                    <strong>Message ID:</strong>{' '}
                    <span className="font-mono">{decodedAlert.message_id}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
