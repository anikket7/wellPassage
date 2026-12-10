import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

const SPEECH_LOCALE = {
  en: 'en-IN',
  hi: 'hi-IN',
  pa: 'pa-IN',
};

export function VoiceInputButton({ onTranscript, className, label = 'Voice input' }) {
  const { i18n } = useTranslation();
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isSupported = Boolean(SpeechRecognition);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggle = () => {
    if (!isSupported) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    const langCode = (i18n.resolvedLanguage || i18n.language || 'en').slice(0, 2);
    recognition.lang = SPEECH_LOCALE[langCode] || 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript && onTranscript) {
        onTranscript(transcript);
      }
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  if (!isSupported) {
    return (
      <button
        type="button"
        disabled
        aria-label={`${label} (unsupported in this browser)`}
        title="Voice input not supported in this browser"
        className={cn(
          'inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-md border border-line bg-surface-muted text-ink-muted opacity-50',
          className
        )}
      >
        <MicOff className="h-4 w-4" aria-hidden="true" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={listening}
      aria-label={listening ? 'Stop voice input' : label}
      className={cn(
        'inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-md border transition-colors',
        listening
          ? 'border-rose-600 bg-rose-50 text-rose-800 ring-2 ring-rose-500/30 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-200'
          : 'border-line-strong bg-surface-elevated text-ink hover:bg-surface-muted',
        className
      )}
    >
      <Mic className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

export default VoiceInputButton;
