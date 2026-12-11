import { useEffect, useRef, useState } from 'react';
import { extractSpeakableWords } from '../utils/scriptParser';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

export function useVoiceScroll({
  enabled,
  scriptText,
  onProgressRatio,
}: {
  enabled: boolean;
  scriptText: string;
  onProgressRatio: (ratio: number) => void;
}) {
  const [isListening, setIsListening] = useState(false);
  const [lastHeard, setLastHeard] = useState('');
  const [error, setError] = useState<string | null>(null);

  const SpeechRec =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : undefined;
  const isSupported = Boolean(SpeechRec);

  const wordsRef = useRef<string[]>([]);
  const cursorRef = useRef(0);
  const onProgressRef = useRef(onProgressRatio);
  onProgressRef.current = onProgressRatio;

  useEffect(() => {
    wordsRef.current = extractSpeakableWords(scriptText);
    cursorRef.current = 0;
  }, [scriptText]);

  useEffect(() => {
    if (!enabled || !SpeechRec) {
      setIsListening(false);
      return;
    }

    let stoppedByCleanup = false;
    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += ' ' + event.results[i][0].transcript;
      }
      const spokenWords = transcript
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s']/gu, ' ')
        .split(/\s+/)
        .filter(Boolean);

      if (spokenWords.length === 0) return;
      setLastHeard(spokenWords.slice(-4).join(' '));

      const scriptWords = wordsRef.current;
      if (scriptWords.length === 0) return;

      // Look ahead in a sliding window from current cursor to avoid jumping to distant duplicates
      const tailSpoken = spokenWords.slice(-3);
      const searchStart = Math.max(0, cursorRef.current - 2);
      const searchEnd = Math.min(scriptWords.length, cursorRef.current + 35);

      for (const word of tailSpoken) {
        if (word.length < 2) continue;
        for (let idx = searchStart; idx < searchEnd; idx++) {
          if (scriptWords[idx] === word) {
            cursorRef.current = idx + 1;
            onProgressRef.current(cursorRef.current / scriptWords.length);
            break;
          }
        }
      }
    };

    recognition.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setError('Microphone permission denied');
        setIsListening(false);
      } else if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
        setError(`Voice error: ${ev.error}`);
      }
    };

    recognition.onend = () => {
      if (!stoppedByCleanup && enabled) {
        try {
          recognition.start();
        } catch {
          setIsListening(false);
        }
      } else {
        setIsListening(false);
      }
    };

    try {
      setError(null);
      recognition.start();
      setIsListening(true);
    } catch {
      setError('Could not start voice recognition');
      setIsListening(false);
    }

    return () => {
      stoppedByCleanup = true;
      try {
        recognition.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    };
  }, [enabled, SpeechRec]);

  const resetVoiceCursor = (ratio = 0) => {
    cursorRef.current = Math.floor(ratio * wordsRef.current.length);
  };

  return {
    isSupported,
    isListening,
    lastHeard,
    error,
    resetVoiceCursor,
  };
}
