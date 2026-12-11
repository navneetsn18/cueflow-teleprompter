import React from 'react';
import {
  Eye,
  FlipHorizontal2,
  FlipVertical2,
  Gauge,
  Mic,
  Minus,
  Plus,
  Timer,
  Type,
  Video,
} from 'lucide-react';
import { PrompterFont, PrompterSettings, PrompterTheme } from '../types';

interface SettingsControlsProps {
  settings: PrompterSettings;
  onChange: (patch: Partial<PrompterSettings>) => void;
  compact?: boolean;
  voiceSupported?: boolean;
}

const WPM_PRESETS = [
  { label: 'Crawl', value: 75 },
  { label: 'Slow', value: 95 },
  { label: 'Natural', value: 115 },
  { label: 'Brisk', value: 145 },
  { label: 'Fast', value: 180 },
];

const PX_PRESETS = [
  { label: 'Crawl', value: 15 },
  { label: 'Slow', value: 25 },
  { label: 'Natural', value: 36 },
  { label: 'Brisk', value: 60 },
  { label: 'Fast', value: 95 },
];

const THEMES: { id: PrompterTheme; label: string; swatch: string }[] = [
  { id: 'oled', label: 'Studio Black', swatch: 'bg-[#050506] border-zinc-700' },
  { id: 'charcoal', label: 'Charcoal', swatch: 'bg-zinc-900 border-zinc-700' },
  { id: 'amber', label: 'Amber Night', swatch: 'bg-[#120d05] border-amber-800' },
  { id: 'light', label: 'Paper Light', swatch: 'bg-stone-100 border-stone-300' },
];

const FONTS: { id: PrompterFont; label: string }[] = [
  { id: 'sans', label: 'Geist Sans' },
  { id: 'serif', label: 'Newsreader' },
  { id: 'mono', label: 'JetBrains' },
];

export const SettingsControls: React.FC<SettingsControlsProps> = ({
  settings,
  onChange,
  compact = false,
  voiceSupported = true,
}) => {
  const isWpm = settings.speedMode === 'wpm';

  const adjustSpeed = (delta: number) => {
    if (isWpm) {
      onChange({ wpm: Math.min(260, Math.max(40, settings.wpm + delta)) });
    } else {
      onChange({ pxPerSec: Math.min(220, Math.max(5, settings.pxPerSec + delta)) });
    }
  };

  return (
    <div className={`divide-y divide-zinc-800/80 ${compact ? 'text-sm' : ''}`}>
      {/* Speed Control Section */}
      <section className="pb-5">
        <div className="mb-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Gauge className="h-3.5 w-3.5 text-amber-400" />
            <span>Scroll Speed</span>
          </div>
          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onChange({ speedMode: 'wpm' })}
              className={`rounded-md px-2.5 py-1 font-medium transition active:scale-[0.97] ${
                isWpm ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              WPM
            </button>
            <button
              type="button"
              onClick={() => onChange({ speedMode: 'manual' })}
              className={`rounded-md px-2.5 py-1 font-medium transition active:scale-[0.97] ${
                !isWpm ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              px/sec
            </button>
          </div>
        </div>

        {/* Fine-grained value + +/- controls */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => adjustSpeed(isWpm ? -5 : -3)}
              className="min-h-[38px] min-w-[38px] rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-xs font-mono font-medium text-zinc-200 transition hover:bg-zinc-800 active:scale-[0.96]"
              title={isWpm ? 'Slower (-5 WPM)' : 'Slower (-3 px/s)'}
            >
              {isWpm ? '-5' : '-3'}
            </button>
            <button
              type="button"
              onClick={() => adjustSpeed(-1)}
              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200 transition hover:bg-zinc-800 active:scale-[0.96]"
              title="Micro slower (-1)"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="text-center">
            <span className="font-mono text-2xl font-semibold tabular-nums text-amber-400">
              {isWpm ? settings.wpm : settings.pxPerSec}
            </span>
            <span className="ml-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              {isWpm ? 'wpm' : 'px/s'}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => adjustSpeed(1)}
              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200 transition hover:bg-zinc-800 active:scale-[0.96]"
              title="Micro faster (+1)"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => adjustSpeed(isWpm ? 5 : 3)}
              className="min-h-[38px] min-w-[38px] rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-xs font-mono font-medium text-zinc-200 transition hover:bg-zinc-800 active:scale-[0.96]"
              title={isWpm ? 'Faster (+5 WPM)' : 'Faster (+3 px/s)'}
            >
              {isWpm ? '+5' : '+3'}
            </button>
          </div>
        </div>

        <input
          type="range"
          min={isWpm ? 40 : 5}
          max={isWpm ? 260 : 220}
          step={1}
          value={isWpm ? settings.wpm : settings.pxPerSec}
          onChange={(e) =>
            isWpm
              ? onChange({ wpm: Number(e.target.value) })
              : onChange({ pxPerSec: Number(e.target.value) })
          }
          className="h-6 w-full cursor-pointer"
        />

        {/* Quick presets */}
        <div className="mt-2.5 grid grid-cols-5 gap-1">
          {(isWpm ? WPM_PRESETS : PX_PRESETS).map((preset) => {
            const active = isWpm
              ? settings.wpm === preset.value
              : settings.pxPerSec === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  isWpm
                    ? onChange({ wpm: preset.value })
                    : onChange({ pxPerSec: preset.value })
                }
                className={`min-h-[34px] rounded-md text-[11px] font-medium transition active:scale-[0.97] ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/50'
                    : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Typography */}
      <section className="py-5 space-y-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Type className="h-3.5 w-3.5 text-amber-400" />
          <span>Typography &amp; Layout</span>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs text-zinc-400">
            <span>Font Size</span>
            <span className="font-mono tabular-nums text-zinc-200">{settings.fontSize}px</span>
          </div>
          <input
            type="range"
            min={24}
            max={112}
            step={2}
            value={settings.fontSize}
            onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
            className="h-6 w-full cursor-pointer"
          />
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs text-zinc-400">
            <span>Line Height</span>
            <span className="font-mono tabular-nums text-zinc-200">
              {settings.lineHeight.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={1.2}
            max={2.2}
            step={0.05}
            value={settings.lineHeight}
            onChange={(e) => onChange({ lineHeight: Number(e.target.value) })}
            className="h-6 w-full cursor-pointer"
          />
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs text-zinc-400">
            <span>Side Margins</span>
            <span className="font-mono tabular-nums text-zinc-200">{settings.marginPercent}%</span>
          </div>
          <input
            type="range"
            min={4}
            max={38}
            step={1}
            value={settings.marginPercent}
            onChange={(e) => onChange({ marginPercent: Number(e.target.value) })}
            className="h-6 w-full cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {FONTS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onChange({ fontFamily: f.id })}
              className={`min-h-[38px] rounded-lg border px-2 text-xs font-medium transition active:scale-[0.97] ${
                settings.fontFamily === f.id
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                  : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* Display, Mirror & Eye-Line Guide */}
      <section className="py-5 space-y-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Eye className="h-3.5 w-3.5 text-amber-400" />
          <span>Display, Mirror &amp; Eye-Line</span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange({ theme: t.id })}
              className={`flex min-h-[38px] items-center gap-2 rounded-lg border px-2.5 text-xs font-medium transition active:scale-[0.97] ${
                settings.theme === t.id
                  ? 'border-amber-500/70 bg-zinc-900 text-zinc-100'
                  : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span className={`h-3 w-3 shrink-0 rounded-full border ${t.swatch}`} />
              <span className="truncate">{t.label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChange({ mirrorH: !settings.mirrorH })}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition active:scale-[0.97] ${
              settings.mirrorH
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                : 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            <FlipHorizontal2 className="h-3.5 w-3.5" />
            Mirror H
          </button>
          <button
            type="button"
            onClick={() => onChange({ mirrorV: !settings.mirrorV })}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition active:scale-[0.97] ${
              settings.mirrorV
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                : 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            <FlipVertical2 className="h-3.5 w-3.5" />
            Flip V
          </button>
        </div>

        <div className="space-y-3 pt-1">
          <label className="flex min-h-[36px] cursor-pointer items-center justify-between text-xs text-zinc-300">
            <span>Reading Eye-Line Guide</span>
            <input
              type="checkbox"
              checked={settings.guideEnabled}
              onChange={(e) => onChange({ guideEnabled: e.target.checked })}
              className="h-4 w-4 rounded accent-amber-500"
            />
          </label>

          {settings.guideEnabled && (
            <div>
              <div className="mb-1 flex justify-between text-xs text-zinc-400">
                <span>Guide Position (from top)</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {settings.guidePosition}%
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={60}
                step={1}
                value={settings.guidePosition}
                onChange={(e) => onChange({ guidePosition: Number(e.target.value) })}
                className="h-6 w-full cursor-pointer"
              />
            </div>
          )}

          <label className="flex min-h-[36px] cursor-pointer items-center justify-between text-xs text-zinc-300">
            <span>Dim Text Outside Focus</span>
            <input
              type="checkbox"
              checked={settings.dimOutsideGuide}
              onChange={(e) => onChange({ dimOutsideGuide: e.target.checked })}
              className="h-4 w-4 rounded accent-amber-500"
            />
          </label>
        </div>
      </section>

      {/* Recording Aids */}
      <section className="pt-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Timer className="h-3.5 w-3.5 text-amber-400" />
          <span>Recording Aids</span>
        </div>

        <div>
          <span className="mb-1.5 block text-xs text-zinc-400">Pre-Roll Countdown</span>
          <div className="grid grid-cols-4 gap-1.5">
            {([0, 3, 5, 10] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onChange({ countdownSec: sec })}
                className={`min-h-[36px] rounded-lg border font-mono text-xs font-medium transition active:scale-[0.97] ${
                  settings.countdownSec === sec
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                    : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {sec === 0 ? 'Off' : `${sec}s`}
              </button>
            ))}
          </div>
        </div>

        <label className="flex min-h-[36px] cursor-pointer items-center justify-between text-xs text-zinc-300">
          <span>Auto-pause on [PAUSE] cues</span>
          <input
            type="checkbox"
            checked={settings.autoPauseOnCues}
            onChange={(e) => onChange({ autoPauseOnCues: e.target.checked })}
            className="h-4 w-4 rounded accent-amber-500"
          />
        </label>

        <label className="flex min-h-[36px] cursor-pointer items-center justify-between text-xs text-zinc-300">
          <span className="flex items-center gap-1.5">
            <Video className="h-3.5 w-3.5 text-zinc-400" />
            Webcam Eye-Line PiP
          </span>
          <input
            type="checkbox"
            checked={settings.showWebcam}
            onChange={(e) => onChange({ showWebcam: e.target.checked })}
            className="h-4 w-4 rounded accent-amber-500"
          />
        </label>

        <label
          className={`flex min-h-[36px] items-center justify-between text-xs ${
            voiceSupported ? 'cursor-pointer text-zinc-300' : 'cursor-not-allowed text-zinc-500'
          }`}
          title={
            voiceSupported
              ? 'Follow your voice using Web Speech API'
              : 'Voice Scroll requires Chrome or Edge'
          }
        >
          <span className="flex items-center gap-1.5">
            <Mic className="h-3.5 w-3.5 text-zinc-400" />
            Voice-Activated Scroll
            {!voiceSupported && <span className="text-[10px] text-zinc-500">(Chrome/Edge)</span>}
          </span>
          <input
            type="checkbox"
            disabled={!voiceSupported}
            checked={settings.voiceScroll && voiceSupported}
            onChange={(e) => onChange({ voiceScroll: e.target.checked })}
            className="h-4 w-4 rounded accent-amber-500"
          />
        </label>
      </section>
    </div>
  );
};
