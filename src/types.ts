export type SpeedMode = 'wpm' | 'manual';
export type PrompterTheme = 'oled' | 'charcoal' | 'amber' | 'light';
export type PrompterFont = 'sans' | 'serif' | 'mono';

export interface ScriptDoc {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface PrompterSettings {
  speedMode: SpeedMode;
  wpm: number; // 40 - 260
  pxPerSec: number; // 5 - 220
  fontSize: number; // 24 - 112
  lineHeight: number; // 1.2 - 2.2
  marginPercent: number; // 5 - 40
  mirrorH: boolean;
  mirrorV: boolean;
  theme: PrompterTheme;
  fontFamily: PrompterFont;
  guideEnabled: boolean;
  guidePosition: number; // 15 - 60 (% from top)
  dimOutsideGuide: boolean;
  countdownSec: 0 | 3 | 5 | 10;
  autoPauseOnCues: boolean;
  showWebcam: boolean;
  voiceScroll: boolean;
}

export const DEFAULT_SETTINGS: PrompterSettings = {
  speedMode: 'wpm',
  wpm: 115, // Comfortable, unhurried speaking pace
  pxPerSec: 36, // Gentle manual speed
  fontSize: 52,
  lineHeight: 1.55,
  marginPercent: 20,
  mirrorH: false,
  mirrorV: false,
  theme: 'oled',
  fontFamily: 'sans',
  guideEnabled: true,
  guidePosition: 32,
  dimOutsideGuide: true,
  countdownSec: 3,
  autoPauseOnCues: true,
  showWebcam: false,
  voiceScroll: false,
};

export const SAMPLE_SCRIPTS: ScriptDoc[] = [
  {
    id: 'welcome-script',
    title: 'Welcome to CueFlow (Demo Script)',
    updatedAt: Date.now(),
    content: `Welcome to CueFlow — a precision teleprompter built so your script never races ahead of you.

[BREATHE]

Notice how comfortable the default pace is. At **115 words per minute**, you have plenty of room to ==speak naturally==, make eye contact with the lens, and let your key points land.

[PAUSE 2s]

Need it even slower? Press the **Down Arrow** key or tap minus to drop down to 60 words per minute — or switch to **Manual px/s** mode for sub-pixel crawl control down to 5 pixels per second.

[SMILE]

You can also enable **Mirror Mode** for beam-splitter glass, turn on the **Eye-Line Guide** to keep your gaze locked near the camera, or try **Voice Scroll** to let the script follow your voice automatically.

[PAUSE 2s]

Whenever you're ready, head back to the editor, paste your own script, and hit **Launch Teleprompter**. Happy recording!`,
  },
  {
    id: 'product-demo',
    title: '60-Second Product Pitch',
    updatedAt: Date.now() - 3600_000,
    content: `Hey everyone — today I want to show you something we've been building for the past three months.

[PAUSE 2s]

If you've ever recorded a video using a browser teleprompter, you know the #1 frustration: ==the slowest speed is still way too fast==. You end up rushing your words, losing your breath, and sounding like you're reading a disclaimer.

[BREATHE]

So we built **CueFlow** with frame-rate independent sub-pixel scrolling, true **WPM calibration**, and live arrow-key nudges so you stay in complete control from start to finish.

[SLIDE]

Let's take a quick look at how it works.`,
  },
];
