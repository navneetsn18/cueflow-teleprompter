import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  FlipHorizontal2,
  Gauge,
  HelpCircle,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { PrompterSettings, ScriptDoc } from '../types';
import { countSpeakableWords, formatDuration, parseLineTokens } from '../utils/scriptParser';
import { useVoiceScroll } from '../hooks/useVoiceScroll';
import { SettingsControls } from './SettingsControls';

interface PrompterViewProps {
  script: ScriptDoc;
  settings: PrompterSettings;
  onUpdateSettings: (patch: Partial<PrompterSettings>) => void;
  onExit: () => void;
}

const THEME_CLASSES: Record<
  PrompterSettings['theme'],
  { bg: string; text: string; guideBg: string; cueBg: string }
> = {
  oled: {
    bg: 'bg-[#050506]',
    text: 'text-zinc-100',
    guideBg: 'border-amber-400/35 bg-amber-400/[0.06]',
    cueBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  charcoal: {
    bg: 'bg-zinc-900',
    text: 'text-zinc-100',
    guideBg: 'border-amber-400/35 bg-amber-400/[0.07]',
    cueBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  amber: {
    bg: 'bg-[#100a02]',
    text: 'text-amber-200',
    guideBg: 'border-amber-500/40 bg-amber-500/[0.08]',
    cueBg: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
  },
  light: {
    bg: 'bg-stone-100',
    text: 'text-stone-900',
    guideBg: 'border-amber-600/40 bg-amber-500/10',
    cueBg: 'bg-amber-600/15 text-amber-900 border-amber-600/30',
  },
};

const FONT_CLASS: Record<PrompterSettings['fontFamily'], string> = {
  sans: 'font-["Geist",sans-serif]',
  serif: 'font-["Newsreader",Georgia,serif]',
  mono: 'font-["JetBrains_Mono",monospace]',
};

export const PrompterView: React.FC<PrompterViewProps> = ({
  script,
  settings,
  onUpdateSettings,
  onExit,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const contentBlockRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [cuePauseRemaining, setCuePauseRemaining] = useState<number | null>(null);
  const [scrollY, setScrollY] = useState(0);
  const [maxScroll, setMaxScroll] = useState(1);
  const [contentHeight, setContentHeight] = useState(1000);
  const [viewportHeight, setViewportHeight] = useState(800);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [speedHudText, setSpeedHudText] = useState<string | null>(null);
  const [webcamError, setWebcamError] = useState<string | null>(null);

  const scrollYRef = useRef(0);
  const voiceTargetYRef = useRef<number | null>(null);
  const triggeredCuesRef = useRef<Set<string>>(new Set());
  const hideTimerRef = useRef<number | null>(null);
  const speedHudTimerRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchMovedRef = useRef(false);

  const wordCount = useMemo(() => countSpeakableWords(script.content), [script.content]);
  const lines = useMemo(() => script.content.split('\n'), [script.content]);

  // Responsive font size cap on narrow mobile screens so text never overflows
  const responsiveFontSize = useMemo(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      return Math.min(settings.fontSize, 46);
    }
    return settings.fontSize;
  }, [settings.fontSize]);

  const effectivePxPerSec = useMemo(() => {
    if (settings.speedMode === 'manual') {
      return settings.pxPerSec;
    }
    const totalSeconds = Math.max(1, (wordCount / Math.max(1, settings.wpm)) * 60);
    return Math.max(4, contentHeight / totalSeconds);
  }, [settings.speedMode, settings.pxPerSec, settings.wpm, wordCount, contentHeight]);

  // Voice Scroll hook
  const handleVoiceProgress = useCallback(
    (ratio: number) => {
      voiceTargetYRef.current = Math.min(maxScroll, Math.max(0, ratio * maxScroll));
    },
    [maxScroll]
  );

  const {
    isSupported: voiceSupported,
    isListening,
    lastHeard,
    error: voiceError,
    resetVoiceCursor,
  } = useVoiceScroll({
    enabled: settings.voiceScroll,
    scriptText: script.content,
    onProgressRatio: handleVoiceProgress,
  });

  // Screen Wake Lock for mobile/tablet rigs
  useEffect(() => {
    let wakeLock: { release: () => Promise<void> } | null = null;
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          const nav = navigator as Navigator & {
            wakeLock: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
          };
          wakeLock = await nav.wakeLock.request('screen');
        }
      } catch {
        // Ignore if browser denies wake lock
      }
    };
    requestWakeLock();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      wakeLock?.release().catch(() => {});
    };
  }, []);

  // Measure viewport & content height
  useEffect(() => {
    const updateSizes = () => {
      if (stageRef.current) {
        setViewportHeight(stageRef.current.clientHeight);
      }
      if (contentBlockRef.current) {
        const h = contentBlockRef.current.scrollHeight;
        setContentHeight(Math.max(100, h));
        setMaxScroll(Math.max(1, h));
      }
    };
    updateSizes();
    const ro = new ResizeObserver(updateSizes);
    if (stageRef.current) ro.observe(stageRef.current);
    if (contentBlockRef.current) ro.observe(contentBlockRef.current);
    return () => ro.disconnect();
  }, [script.content, responsiveFontSize, settings.lineHeight, settings.marginPercent, settings.fontFamily]);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      if (isPlaying && !showSettings && !showShortcuts) {
        setControlsVisible(false);
      }
    }, 2800);
  }, [isPlaying, showSettings, showShortcuts]);

  useEffect(() => {
    revealControls();
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [revealControls]);

  const flashSpeedHud = useCallback((label: string) => {
    setSpeedHudText(label);
    if (speedHudTimerRef.current) window.clearTimeout(speedHudTimerRef.current);
    speedHudTimerRef.current = window.setTimeout(() => setSpeedHudText(null), 1200);
  }, []);

  const nudgeSpeed = useCallback(
    (delta: number) => {
      if (settings.speedMode === 'wpm') {
        const next = Math.min(260, Math.max(40, settings.wpm + delta));
        onUpdateSettings({ wpm: next });
        flashSpeedHud(`${next} WPM`);
      } else {
        const next = Math.min(220, Math.max(5, settings.pxPerSec + delta));
        onUpdateSettings({ pxPerSec: next });
        flashSpeedHud(`${next} px/s`);
      }
    },
    [settings.speedMode, settings.wpm, settings.pxPerSec, onUpdateSettings, flashSpeedHud]
  );

  const startPlayback = useCallback(() => {
    if (scrollYRef.current >= maxScroll - 2) {
      scrollYRef.current = 0;
      setScrollY(0);
      triggeredCuesRef.current.clear();
    }
    if (settings.countdownSec > 0 && scrollYRef.current < 4) {
      setCountdown(settings.countdownSec);
    } else {
      setIsPlaying(true);
    }
  }, [maxScroll, settings.countdownSec]);

  const togglePlay = useCallback(() => {
    if (countdown !== null) {
      setCountdown(null);
      return;
    }
    if (cuePauseRemaining !== null) {
      setCuePauseRemaining(null);
      setIsPlaying(true);
      return;
    }
    if (isPlaying) {
      setIsPlaying(false);
      setControlsVisible(true);
    } else {
      startPlayback();
    }
  }, [countdown, cuePauseRemaining, isPlaying, startPlayback]);

  const handleRestart = useCallback(() => {
    setIsPlaying(false);
    setCountdown(null);
    setCuePauseRemaining(null);
    scrollYRef.current = 0;
    voiceTargetYRef.current = null;
    triggeredCuesRef.current.clear();
    resetVoiceCursor(0);
    setScrollY(0);
  }, [resetVoiceCursor]);

  const jumpSeconds = useCallback(
    (secDelta: number) => {
      const next = Math.min(
        maxScroll,
        Math.max(0, scrollYRef.current + secDelta * effectivePxPerSec)
      );
      scrollYRef.current = next;
      setScrollY(next);
      resetVoiceCursor(next / maxScroll);
    },
    [maxScroll, effectivePxPerSec, resetVoiceCursor]
  );

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      setIsPlaying(true);
      return;
    }
    const id = window.setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => window.clearTimeout(id);
  }, [countdown]);

  useEffect(() => {
    if (cuePauseRemaining === null) return;
    if (cuePauseRemaining <= 0) {
      setCuePauseRemaining(null);
      setIsPlaying(true);
      return;
    }
    const id = window.setTimeout(
      () => setCuePauseRemaining((prev) => (prev !== null ? Math.max(0, prev - 0.1) : null)),
      100
    );
    return () => window.clearTimeout(id);
  }, [cuePauseRemaining]);

  // Sub-pixel requestAnimationFrame scroll loop
  useEffect(() => {
    let rafId: number;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (settings.voiceScroll && voiceTargetYRef.current !== null) {
        const diff = voiceTargetYRef.current - scrollYRef.current;
        if (Math.abs(diff) > 0.3) {
          scrollYRef.current += diff * Math.min(1, dt * 6);
          setScrollY(scrollYRef.current);
        }
      } else if (isPlaying) {
        const nextY = scrollYRef.current + effectivePxPerSec * dt;
        if (nextY >= maxScroll) {
          scrollYRef.current = maxScroll;
          setScrollY(maxScroll);
          setIsPlaying(false);
          setControlsVisible(true);
        } else {
          scrollYRef.current = nextY;
          setScrollY(nextY);

          if (settings.autoPauseOnCues && contentBlockRef.current) {
            const guideY = (settings.guidePosition / 100) * viewportHeight;
            const cueEls = contentBlockRef.current.querySelectorAll<HTMLElement>('[data-pause-seconds]');
            for (const el of cueEls) {
              const id = el.dataset.cueId || '';
              if (triggeredCuesRef.current.has(id)) continue;
              const rect = el.getBoundingClientRect();
              const center = rect.top + rect.height / 2;
              if (center <= guideY + 12 && center >= guideY - 24) {
                triggeredCuesRef.current.add(id);
                const pauseSec = parseFloat(el.dataset.pauseSeconds || '2');
                setIsPlaying(false);
                setCuePauseRemaining(pauseSec);
                break;
              }
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    isPlaying,
    effectivePxPerSec,
    maxScroll,
    settings.voiceScroll,
    settings.autoPauseOnCues,
    settings.guidePosition,
    viewportHeight,
  ]);

  // Webcam PiP
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (!settings.showWebcam) {
      setWebcamError(null);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setWebcamError('Camera API unavailable');
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user', width: 320, height: 180 }, audio: false })
      .then((s) => {
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
        setWebcamError(null);
      })
      .catch(() => {
        setWebcamError('Camera access denied');
      });

    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [settings.showWebcam]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      stageRef.current?.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      revealControls();
      switch (e.key) {
        case ' ':
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowUp':
          e.preventDefault();
          nudgeSpeed(settings.speedMode === 'wpm' ? 5 : 3);
          break;
        case 'ArrowDown':
          e.preventDefault();
          nudgeSpeed(settings.speedMode === 'wpm' ? -5 : -3);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          jumpSeconds(-5);
          break;
        case 'ArrowRight':
          e.preventDefault();
          jumpSeconds(5);
          break;
        case 'r':
        case 'R':
          handleRestart();
          break;
        case 'm':
        case 'M':
          onUpdateSettings({ mirrorH: !settings.mirrorH });
          break;
        case 'f':
        case 'F':
          toggleFullscreen();
          break;
        case 'v':
        case 'V':
          if (voiceSupported) onUpdateSettings({ voiceScroll: !settings.voiceScroll });
          break;
        case 'h':
        case 'H':
          setControlsVisible((v) => !v);
          break;
        case '?':
          setShowShortcuts((v) => !v);
          break;
        case 'Escape':
          if (showShortcuts) setShowShortcuts(false);
          else if (showSettings) setShowSettings(false);
          else onExit();
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    revealControls,
    togglePlay,
    nudgeSpeed,
    jumpSeconds,
    handleRestart,
    onUpdateSettings,
    toggleFullscreen,
    onExit,
    settings.speedMode,
    settings.mirrorH,
    settings.voiceScroll,
    voiceSupported,
    showShortcuts,
    showSettings,
  ]);

  const handleWheel = (e: React.WheelEvent) => {
    revealControls();
    const next = Math.min(maxScroll, Math.max(0, scrollYRef.current + e.deltaY * 0.8));
    scrollYRef.current = next;
    setScrollY(next);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0].clientY;
    touchMovedRef.current = false;
    revealControls();
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const dy = touchStartYRef.current - e.touches[0].clientY;
    if (Math.abs(dy) > 4) touchMovedRef.current = true;
    touchStartYRef.current = e.touches[0].clientY;
    const next = Math.min(maxScroll, Math.max(0, scrollYRef.current + dy));
    scrollYRef.current = next;
    setScrollY(next);
  };

  const handleStageTap = (e: React.MouseEvent) => {
    if (touchMovedRef.current) return;
    if ((e.target as HTMLElement).closest('button, input, [data-dock]')) return;
    revealControls();
  };

  const theme = THEME_CLASSES[settings.theme];
  const remainingSec = Math.max(0, (maxScroll - scrollY) / Math.max(1, effectivePxPerSec));
  const elapsedSec = scrollY / Math.max(1, effectivePxPerSec);
  const isAtEnd = maxScroll > 10 && scrollY >= maxScroll - 2 && !isPlaying;

  const mirrorTransform = `${settings.mirrorH ? 'scaleX(-1)' : ''} ${
    settings.mirrorV ? 'scaleY(-1)' : ''
  }`.trim();

  return (
    <div
      ref={stageRef}
      onMouseMove={revealControls}
      onClick={handleStageTap}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      className={`relative h-[100dvh] w-screen overflow-hidden touch-none select-none ${theme.bg} ${theme.text}`}
    >
      {/* Mirrored / Script Viewport */}
      <div
        className="relative h-full w-full overflow-hidden"
        style={{ transform: mirrorTransform || undefined }}
      >
        <div
          style={{
            transform: `translate3d(0, ${-scrollY}px, 0)`,
            willChange: 'transform',
          }}
        >
          <div style={{ height: `${settings.guidePosition}vh` }} />

          <div
            ref={contentBlockRef}
            className={`${FONT_CLASS[settings.fontFamily]} mx-auto`}
            style={{
              fontSize: `${responsiveFontSize}px`,
              lineHeight: settings.lineHeight,
              paddingLeft: `${Math.min(settings.marginPercent, 18)}%`,
              paddingRight: `${Math.min(settings.marginPercent, 18)}%`,
            }}
          >
            {lines.map((line, lineIdx) => {
              if (!line.trim()) {
                return <div key={lineIdx} style={{ height: `${responsiveFontSize * 0.75}px` }} />;
              }
              const tokens = parseLineTokens(line);
              return (
                <p key={lineIdx} className="mb-[0.45em]">
                  {tokens.map((tok, tokIdx) => {
                    if (tok.type === 'cue') {
                      const cueId = `${lineIdx}-${tokIdx}`;
                      return (
                        <span
                          key={tokIdx}
                          data-cue-id={cueId}
                          data-pause-seconds={tok.pauseSeconds}
                          className={`mx-1 inline-flex items-center rounded-lg border px-2.5 py-0.5 align-middle font-sans font-semibold tracking-wide ${theme.cueBg}`}
                          style={{
                            fontSize: `${Math.max(13, Math.round(responsiveFontSize * 0.42))}px`,
                          }}
                        >
                          {tok.value}
                        </span>
                      );
                    }
                    if (tok.type === 'bold') {
                      return (
                        <strong key={tokIdx} className="font-bold text-amber-400">
                          {tok.value}
                        </strong>
                      );
                    }
                    if (tok.type === 'highlight') {
                      return (
                        <mark
                          key={tokIdx}
                          className="rounded bg-amber-400/25 px-1.5 py-0.5 text-inherit"
                        >
                          {tok.value}
                        </mark>
                      );
                    }
                    return <React.Fragment key={tokIdx}>{tok.value}</React.Fragment>;
                  })}
                </p>
              );
            })}
          </div>

          <div style={{ height: `${100 - settings.guidePosition}vh` }} />
        </div>
      </div>

      {/* Focal Mask */}
      {settings.dimOutsideGuide && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              settings.theme === 'light'
                ? `linear-gradient(to bottom, rgba(245,245,244,0.82) 0%, rgba(245,245,244,0) ${Math.max(
                    8,
                    settings.guidePosition - 14
                  )}%, rgba(245,245,244,0) ${Math.min(
                    92,
                    settings.guidePosition + 22
                  )}%, rgba(245,245,244,0.85) 100%)`
                : `linear-gradient(to bottom, rgba(5,5,6,0.82) 0%, rgba(5,5,6,0) ${Math.max(
                    8,
                    settings.guidePosition - 14
                  )}%, rgba(5,5,6,0) ${Math.min(
                    92,
                    settings.guidePosition + 22
                  )}%, rgba(5,5,6,0.86) 100%)`,
          }}
        />
      )}

      {/* Eye-Line Reading Guide */}
      {settings.guideEnabled && (
        <div
          className={`pointer-events-none absolute left-0 right-0 border-y ${theme.guideBg} transition-all`}
          style={{
            top: `${settings.guidePosition}vh`,
            height: `${Math.round(responsiveFontSize * settings.lineHeight * 1.15)}px`,
            transform: 'translateY(-35%)',
          }}
        >
          <ChevronRight className="absolute left-1.5 top-1/2 h-5 w-5 -translate-y-1/2 text-amber-400/80 sm:left-2 sm:h-6 sm:w-6" />
          <ChevronRight className="absolute right-1.5 top-1/2 h-5 w-5 -translate-y-1/2 rotate-180 text-amber-400/80 sm:right-2 sm:h-6 sm:w-6" />
        </div>
      )}

      {/* Webcam Eye-Line PiP */}
      {settings.showWebcam && (
        <div
          className="studio-glass absolute right-3 top-3 z-20 overflow-hidden rounded-xl sm:right-4 sm:top-4"
          style={{ marginTop: 'env(safe-area-inset-top)' }}
        >
          {webcamError ? (
            <div className="px-3 py-2 text-xs text-red-400">{webcamError}</div>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-24 w-36 object-cover scale-x-[-1] sm:h-28 sm:w-44"
            />
          )}
        </div>
      )}

      {/* Voice Listening Pill */}
      {settings.voiceScroll && (
        <div
          className="studio-glass absolute left-3 top-3 z-20 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs text-zinc-200 sm:left-4 sm:top-4"
          style={{ marginTop: 'env(safe-area-inset-top)' }}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isListening ? 'animate-pulse bg-emerald-400' : 'bg-red-400'
            }`}
          />
          <span>{voiceError || (isListening ? 'Voice Active' : 'Voice Idle')}</span>
          {lastHeard && <span className="max-w-28 truncate text-zinc-400">“{lastHeard}”</span>}
        </div>
      )}

      {/* Cue Auto-Pause Pill */}
      {cuePauseRemaining !== null && (
        <div className="studio-glass absolute left-1/2 top-6 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2 text-xs font-medium text-amber-300 sm:text-sm">
          <Pause className="h-3.5 w-3.5" />
          <span className="font-mono tabular-nums">
            Cue pause · {cuePauseRemaining.toFixed(1)}s
          </span>
          <button
            type="button"
            onClick={togglePlay}
            className="rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 active:scale-[0.96]"
          >
            Resume
          </button>
        </div>
      )}

      {/* End of Script Pill */}
      {isAtEnd && (
        <div className="studio-glass absolute left-1/2 top-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-full px-5 py-2.5 text-sm text-zinc-200">
          <span>End of script</span>
          <button
            type="button"
            onClick={handleRestart}
            className="flex items-center gap-1.5 rounded-full bg-amber-500 px-3.5 py-1 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 active:scale-[0.96]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
        </div>
      )}

      {/* Speed Nudge HUD */}
      {speedHudText && (
        <div className="studio-glass pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 rounded-2xl px-6 py-3 font-mono text-2xl font-semibold tabular-nums text-amber-400">
          {speedHudText}
        </div>
      )}

      {/* Pre-roll Countdown Overlay */}
      {countdown !== null && (
        <div
          onClick={togglePlay}
          className="absolute inset-0 z-40 flex cursor-pointer flex-col items-center justify-center bg-black/80 backdrop-blur-sm"
        >
          <div className="font-mono text-8xl font-bold tabular-nums text-amber-400">
            {countdown}
          </div>
          <p className="mt-3 text-xs text-zinc-400 sm:text-sm">
            Tap anywhere or press Space to cancel
          </p>
        </div>
      )}

      {/* Floating Auto-Hiding Studio Control Dock */}
      <div
        data-dock="true"
        style={{
          marginBottom: 'env(safe-area-inset-bottom)',
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className={`studio-glass absolute bottom-3 left-1/2 z-30 w-[min(95vw,860px)] -translate-x-1/2 rounded-2xl p-2.5 text-zinc-100 transition-all duration-300 sm:bottom-5 sm:p-3 ${
          controlsVisible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
        }`}
      >
        {/* Progress Scrubber */}
        <div className="mb-2 flex items-center gap-2.5 px-1 sm:mb-2.5 sm:gap-3">
          <span className="w-10 text-right font-mono text-[11px] tabular-nums text-zinc-400">
            {formatDuration(elapsedSec)}
          </span>
          <input
            type="range"
            min={0}
            max={maxScroll}
            step={1}
            value={scrollY}
            onChange={(e) => {
              const v = Number(e.target.value);
              scrollYRef.current = v;
              setScrollY(v);
              resetVoiceCursor(v / maxScroll);
            }}
            className="h-4 flex-1 cursor-pointer"
          />
          <span className="w-11 font-mono text-[11px] tabular-nums text-zinc-400">
            -{formatDuration(remainingSec)}
          </span>
        </div>

        {/* Main Controls Row */}
        <div className="flex items-center justify-between gap-1.5 sm:gap-2">
          {/* Left: Back & Playback */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={onExit}
              className="flex min-h-[42px] min-w-[42px] items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 px-2.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 active:scale-[0.96]"
              title="Back to Editor (Esc)"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden md:inline">Editor</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/90 text-zinc-300 transition hover:bg-zinc-800 active:scale-[0.96]"
              title="Restart (R)"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => jumpSeconds(-5)}
              className="hidden min-h-[42px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/90 px-2.5 font-mono text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 active:scale-[0.96] sm:flex"
              title="Back 5s (Left Arrow)"
            >
              -5s
            </button>

            <button
              type="button"
              onClick={togglePlay}
              className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 active:scale-[0.96] sm:px-4"
              title="Play / Pause (Space)"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={() => jumpSeconds(5)}
              className="hidden min-h-[42px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/90 px-2.5 font-mono text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 active:scale-[0.96] sm:flex"
              title="Forward 5s (Right Arrow)"
            >
              +5s
            </button>
          </div>

          {/* Center: Inline Speed Control */}
          <div className="flex min-h-[42px] items-center gap-0.5 rounded-xl border border-zinc-800 bg-zinc-900/90 px-1.5 sm:gap-1 sm:px-2">
            <Gauge className="hidden h-3.5 w-3.5 text-amber-400 md:block" />
            <button
              type="button"
              onClick={() => nudgeSpeed(settings.speedMode === 'wpm' ? -5 : -3)}
              className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg text-zinc-300 transition hover:bg-zinc-800 active:scale-[0.95]"
              title="Slower (Down Arrow)"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[54px] text-center font-mono text-[11px] font-semibold tabular-nums text-amber-400 sm:min-w-[66px] sm:text-xs">
              {settings.speedMode === 'wpm' ? `${settings.wpm}wpm` : `${settings.pxPerSec}px/s`}
            </span>
            <button
              type="button"
              onClick={() => nudgeSpeed(settings.speedMode === 'wpm' ? 5 : 3)}
              className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg text-zinc-300 transition hover:bg-zinc-800 active:scale-[0.95]"
              title="Faster (Up Arrow)"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Right: Quick Rig Toggles */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onUpdateSettings({ mirrorH: !settings.mirrorH })}
              className={`flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border transition active:scale-[0.96] ${
                settings.mirrorH
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : 'border-zinc-800 bg-zinc-900/90 text-zinc-400 hover:text-zinc-200'
              }`}
              title="Mirror Horizontal (M)"
            >
              <FlipHorizontal2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={!voiceSupported}
              onClick={() => onUpdateSettings({ voiceScroll: !settings.voiceScroll })}
              className={`hidden min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border transition active:scale-[0.96] sm:flex ${
                settings.voiceScroll && voiceSupported
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-800 bg-zinc-900/90 text-zinc-400 hover:text-zinc-200 disabled:opacity-40'
              }`}
              title={voiceSupported ? 'Voice Scroll (V)' : 'Voice Scroll requires Chrome/Edge'}
            >
              {settings.voiceScroll ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ showWebcam: !settings.showWebcam })}
              className={`hidden min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border transition active:scale-[0.96] md:flex ${
                settings.showWebcam
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : 'border-zinc-800 bg-zinc-900/90 text-zinc-400 hover:text-zinc-200'
              }`}
              title="Webcam Eye-Line PiP"
            >
              {settings.showWebcam ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowSettings((v) => !v)}
              className={`flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border transition active:scale-[0.96] ${
                showSettings
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : 'border-zinc-800 bg-zinc-900/90 text-zinc-400 hover:text-zinc-200'
              }`}
              title="Settings"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="hidden min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/90 text-zinc-400 transition hover:text-zinc-200 active:scale-[0.96] sm:flex"
              title="Fullscreen (F)"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowShortcuts((v) => !v)}
              className="hidden min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/90 text-zinc-400 transition hover:text-zinc-200 active:scale-[0.96] lg:flex"
              title="Keyboard Shortcuts (?)"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Slide-over Settings Drawer */}
      {showSettings && (
        <div
          onClick={() => setShowSettings(false)}
          className="fixed inset-0 z-40 flex justify-end bg-black/50 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-80 max-w-[90vw] flex-col border-l border-zinc-800 bg-[#09090b]/95 text-zinc-100 shadow-2xl backdrop-blur-md"
            style={{
              paddingTop: 'env(safe-area-inset-top)',
              paddingBottom: 'env(safe-area-inset-bottom)',
            }}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
              <span className="text-sm font-semibold">Live Prompter Settings</span>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <SettingsControls
                settings={settings}
                onChange={onUpdateSettings}
                compact
                voiceSupported={voiceSupported}
              />
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && (
        <div
          onClick={() => setShowShortcuts(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="studio-glass w-full max-w-md rounded-2xl p-5 text-zinc-100"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">Keyboard Shortcuts</h2>
              <button
                type="button"
                onClick={() => setShowShortcuts(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                ['Space', 'Play / Pause'],
                ['↑ / ↓', 'Increase / Decrease Speed'],
                ['← / →', 'Jump Back / Forward 5s'],
                ['R', 'Restart from Top'],
                ['M', 'Toggle Mirror Horizontal'],
                ['V', 'Toggle Voice-Activated Scroll'],
                ['F', 'Toggle Fullscreen'],
                ['H', 'Show / Hide Controls'],
                ['Esc', 'Exit to Script Editor'],
              ].map(([key, desc]) => (
                <div
                  key={key}
                  className="flex items-center justify-between border-b border-zinc-800/70 pb-1.5"
                >
                  <span className="text-zinc-400">{desc}</span>
                  <kbd className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                    {key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
