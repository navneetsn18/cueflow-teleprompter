# CueFlow — Precision Web Teleprompter

A distraction-free, client-side teleprompter web app built with React, TypeScript, and Tailwind CSS — engineered specifically so scrolling is **never too fast** and stays buttery smooth on any display.

## Key Features

- **Frame-Rate Independent Sub-Pixel Scrolling**: Uses `requestAnimationFrame` delta-time (`dt`) + GPU `translate3d` so 60Hz, 120Hz ProMotion, and 144Hz monitors scroll at the exact same speed without 1px stair-step jitter.
- **Dual Speed Calibration**:
  - **WPM Mode (40–260 WPM)**: Automatically calibrates pixel velocity to your script's word count and rendered text height. Default is an unhurried **115 WPM**.
  - **Manual Mode (5–220 px/sec)**: Fine-grained crawl-to-fast control with 1 px/s increments and presets (*Crawl*, *Slow*, *Natural*, *Brisk*, *Fast*).
  - **Live Speed Nudge**: Adjust speed on the fly with `↑` / `↓` arrow keys or dock `+` / `-` buttons.
- **Voice-Activated Scrolling (Chrome/Edge)**: Uses the Web Speech API to follow your spoken words and scroll automatically as you speak.
- **Beam-Splitter Mirror Mode**: 1-click Horizontal (`M`) and Vertical flip.
- **Eye-Line Guide & Focal Mask**: Adjustable reading bar + dimmed peripheral text to keep your eyes locked near the camera lens.
- **Smart Inline Cues**: Insert `[PAUSE 2s]` (auto-pauses and resumes!), `[BREATHE]`, `[SMILE]`, `**bold**`, and `==highlight==`.
- **Webcam Eye-Line PiP**: Optional mirrored camera preview to check framing while rehearsing.
- **Local Script Library**: Save, duplicate, import (`.txt`/`.md`), and export scripts — stored 100% locally in `localStorage`.

## Development

```bash
npm install
npm run dev
npm run build
```
