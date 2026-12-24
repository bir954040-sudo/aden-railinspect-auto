import { Mic, MicOff, Radio, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LINE_MAP, LINES } from '../data/constants';
import { UI_TEXT } from '../data/i18n';
import type { LanguageMode, LineKey } from '../types';
import { parseVoiceTranscript, type VoiceParseResult } from '../utils/voiceParser';

interface VoiceFabProps {
  targetLine: LineKey;
  onTargetLineChange: (lk: LineKey) => void;
  fallbackKm: string;
  lang: LanguageMode;
  onCommitVoicePoint: (parsed: VoiceParseResult, line: LineKey) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: unknown) => void) | null;
  onerror: ((e: unknown) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceFab({
  targetLine,
  onTargetLineChange,
  fallbackKm,
  lang,
  onCommitVoicePoint,
}: VoiceFabProps) {
  const t = UI_TEXT[lang];
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechLang, setSpeechLang] = useState<'hi-IN' | 'en-IN'>(lang === 'hi' ? 'hi-IN' : 'en-IN');
  const [continuous, setContinuous] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [lastError, setLastError] = useState('');
  const [lastSaved, setLastSaved] = useState('');
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const contRef = useRef(continuous);
  const lineRef = useRef(targetLine);
  const openRef = useRef(open);

  useEffect(() => {
    contRef.current = continuous;
  }, [continuous]);

  useEffect(() => {
    lineRef.current = targetLine;
  }, [targetLine]);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const startListening = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setLastError('SpeechRecognition not supported in this browser. Use Chrome/Edge or type directly.');
      return;
    }

    setLastError('');
    try {
      const rec = new Rec();
      rec.lang = speechLang;
      rec.continuous = continuous;
      rec.interimResults = true;

      rec.onresult = (evt: unknown) => {
        const e = evt as {
          resultIndex: number;
          results: { length: number; [i: number]: { isFinal: boolean; 0: { transcript: string } } };
        };
        let finalChunk = '';
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) {
            finalChunk += res[0].transcript + ' ';
          } else {
            interim += res[0].transcript;
          }
        }
        if (interim) setTranscript(interim);
        if (finalChunk.trim()) {
          const txt = finalChunk.trim();
          setTranscript(txt);
          const parsed = parseVoiceTranscript(txt, fallbackKm);
          onCommitVoicePoint(parsed, lineRef.current);
          setLastSaved(`Logged to ${LINE_MAP[lineRef.current].shortLabel}: ${parsed.location}`);
          window.setTimeout(() => setLastSaved(''), 3000);
          if (!contRef.current) {
            rec.stop();
          }
        }
      };

      rec.onerror = (evt: unknown) => {
        const e = evt as { error?: string };
        setLastError(e.error ? `Mic error: ${e.error}` : 'Microphone permission denied.');
        setListening(false);
      };

      rec.onend = () => {
        if (contRef.current && openRef.current) {
          try {
            rec.start();
            return;
          } catch {
            // fall through
          }
        }
        setListening(false);
      };

      recRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setLastError('Could not start microphone.');
      setListening(false);
    }
  };

  const stopListening = () => {
    setContinuous(false);
    contRef.current = false;
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  };

  const handleManualParse = () => {
    if (!transcript.trim()) return;
    const parsed = parseVoiceTranscript(transcript.trim(), fallbackKm);
    onCommitVoicePoint(parsed, targetLine);
    setLastSaved(`Logged to ${LINE_MAP[targetLine].shortLabel}: ${parsed.location}`);
    setTranscript('');
    window.setTimeout(() => setLastSaved(''), 3000);
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 no-print flex flex-col items-end gap-2">
      {open && (
        <div
          className="w-[315px] sm:w-[355px] rounded-2xl shadow-2xl border-2 p-3 space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: listening ? '#dc2626' : LINE_MAP[targetLine].hex,
            color: 'var(--text-main)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Radio className={`w-4 h-4 ${listening ? 'text-red-600 animate-pulse' : 'text-blue-600'}`} />
              <span className="text-xs font-extrabold">{t.voiceTitle}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSpeechLang((l) => (l === 'hi-IN' ? 'en-IN' : 'hi-IN'))}
                className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-400 text-slate-950 cursor-pointer"
              >
                {speechLang === 'hi-IN' ? 'हिं (hi-IN)' : 'EN (en-IN)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopListening();
                  setOpen(false);
                }}
                className="p-1 rounded-md hover:bg-slate-200/40 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Target Line Quick Selector */}
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[10px] font-bold opacity-70">{t.saveTo}:</span>
            {LINES.map((ln) => (
              <button
                key={ln.key}
                type="button"
                onClick={() => onTargetLineChange(ln.key)}
                className="px-1.5 py-0.5 rounded text-[10px] font-extrabold cursor-pointer"
                style={{
                  backgroundColor: targetLine === ln.key ? ln.hex : 'var(--bg-surface-2)',
                  color: targetLine === ln.key ? '#fff' : 'var(--text-main)',
                }}
              >
                {ln.shortLabel}
              </button>
            ))}
          </div>

          {/* Transcript / Quick Simulator Box */}
          <textarea
            rows={2}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder='Say or test: "Km 1498/6 loose packing" or "Km 1502/4 गिट्टी की कमी"'
            className="w-full px-2.5 py-1.5 rounded-xl border text-xs font-medium"
            style={{
              backgroundColor: 'var(--bg-surface-2)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-main)',
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={continuous}
                onChange={(e) => setContinuous(e.target.checked)}
                className="accent-red-600"
              />
              <span>{t.continuous}</span>
            </label>

            <div className="flex items-center gap-1.5">
              {transcript.trim() && (
                <button
                  type="button"
                  onClick={handleManualParse}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-emerald-600 text-white cursor-pointer"
                >
                  Parse & Log
                </button>
              )}
              <button
                type="button"
                onClick={listening ? stopListening : startListening}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold text-white flex items-center gap-1 cursor-pointer ${
                  listening ? 'bg-red-600' : 'bg-blue-700'
                }`}
              >
                {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{listening ? 'Stop' : 'Speak'}</span>
              </button>
            </div>
          </div>

          {lastSaved && (
            <div className="text-[10.5px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg">
              {lastSaved}
            </div>
          )}
          {lastError && (
            <div className="text-[10.5px] font-semibold text-red-700 bg-red-50 border border-red-200 px-2 py-1 rounded-lg">
              {lastError}
            </div>
          )}
        </div>
      )}

      {/* Floating Mic Trigger */}
      <button
        id="voice-fab-btn"
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Voice Dictation (Hindi & English)"
        className={`w-14 h-14 rounded-full text-white shadow-xl flex items-center justify-center transition active:scale-95 cursor-pointer border-2 border-white ${
          listening ? 'bg-red-600 mic-recording' : 'bg-gradient-to-br from-rose-600 via-red-600 to-amber-500 hover:brightness-110'
        }`}
      >
        {listening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
      </button>
    </div>
  );
}
