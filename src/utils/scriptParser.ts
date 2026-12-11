export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'highlight'; value: string }
  | { type: 'cue'; value: string; pauseSeconds?: number };

const CUE_REGEX = /\[([A-Z0-9 _-]+(?:\s+\d+(?:\.\d+)?s?)?)\]/g;

export function countSpeakableWords(text: string): number {
  const withoutCues = text.replace(CUE_REGEX, ' ');
  const matches = withoutCues.trim().match(/\S+/g);
  return matches ? matches.length : 0;
}

export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '0:00';
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function extractPauseSeconds(cueLabel: string): number | undefined {
  const upper = cueLabel.trim().toUpperCase();
  if (!upper.startsWith('PAUSE')) return undefined;
  const match = upper.match(/PAUSE(?:\s+(\d+(?:\.\d+)?)S?)?/);
  if (!match) return undefined;
  return match[1] ? Math.min(30, Math.max(0.5, parseFloat(match[1]))) : 2;
}

export function parseLineTokens(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  // Combined regex for [CUE], **bold**, ==highlight==
  const tokenRegex = /(\[[A-Z0-9 _-]+(?:\s+\d+(?:\.\d+)?s?)?\]|\*\*[^*]+\*\*|==[^=]+==)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: line.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('[') && raw.endsWith(']')) {
      const inner = raw.slice(1, -1).trim();
      tokens.push({
        type: 'cue',
        value: inner,
        pauseSeconds: extractPauseSeconds(inner),
      });
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('==') && raw.endsWith('==')) {
      tokens.push({ type: 'highlight', value: raw.slice(2, -2) });
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'text', value: line.slice(lastIndex) });
  }

  return tokens;
}

export function extractSpeakableWords(text: string): string[] {
  const withoutCues = text
    .replace(CUE_REGEX, ' ')
    .replace(/\*\*|==/g, '');
  return withoutCues
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}
