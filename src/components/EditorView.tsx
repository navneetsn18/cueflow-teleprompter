import React, { useRef, useState } from 'react';
import {
  Copy,
  Download,
  FileText,
  Highlighter,
  Pause,
  Play,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Wind,
  Smile,
  Bold,
} from 'lucide-react';
import { PrompterSettings, ScriptDoc } from '../types';
import { countSpeakableWords, formatDuration } from '../utils/scriptParser';
import { SettingsControls } from './SettingsControls';

interface EditorViewProps {
  scripts: ScriptDoc[];
  activeScript: ScriptDoc;
  settings: PrompterSettings;
  voiceSupported: boolean;
  onSelectScript: (id: string) => void;
  onCreateScript: () => void;
  onDuplicateScript: (id: string) => void;
  onDeleteScript: (id: string) => void;
  onUpdateScript: (id: string, patch: Partial<ScriptDoc>) => void;
  onImportScript: (title: string, content: string) => void;
  onUpdateSettings: (patch: Partial<PrompterSettings>) => void;
  onLaunch: () => void;
}

export const EditorView: React.FC<EditorViewProps> = ({
  scripts,
  activeScript,
  settings,
  voiceSupported,
  onSelectScript,
  onCreateScript,
  onDuplicateScript,
  onDeleteScript,
  onUpdateScript,
  onImportScript,
  onUpdateSettings,
  onLaunch,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showMobileSettings, setShowMobileSettings] = useState(false);

  const wordCount = countSpeakableWords(activeScript.content);
  const charCount = activeScript.content.length;
  const estSeconds =
    settings.speedMode === 'wpm'
      ? (wordCount / Math.max(1, settings.wpm)) * 60
      : (wordCount / 120) * 60;

  const insertAtCursor = (snippet: string, wrapSelection?: [string, string]) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const text = activeScript.content;

    let nextText = '';
    let nextCursor = start;

    if (wrapSelection && start !== end) {
      const selected = text.slice(start, end);
      const wrapped = `${wrapSelection[0]}${selected}${wrapSelection[1]}`;
      nextText = text.slice(0, start) + wrapped + text.slice(end);
      nextCursor = start + wrapped.length;
    } else {
      nextText = text.slice(0, start) + snippet + text.slice(end);
      nextCursor = start + snippet.length;
    }

    onUpdateScript(activeScript.id, { content: nextText });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextCursor, nextCursor);
    });
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const cleanTitle = file.name.replace(/\.(txt|md)$/i, '') || 'Imported Script';
      onImportScript(cleanTitle, text);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExport = () => {
    const blob = new Blob([activeScript.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeScript.title || 'script').replace(/[^a-z0-9-_]+/gi, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onLaunch();
    }
  };

  return (
    <div className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
      {/* Top Header */}
      <header className="flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-zinc-100">
              CueFlow <span className="text-xs font-normal text-zinc-500">Studio</span>
            </h1>
            <p className="text-xs text-zinc-400 hidden sm:block">
              Precision sub-pixel teleprompter with calibrated WPM &amp; voice scroll
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMobileSettings((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4 text-amber-400" />
            <span>Controls</span>
          </button>

          <button
            type="button"
            onClick={onLaunch}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 active:scale-[0.99]"
            title="Launch Teleprompter (Ctrl/Cmd + Enter)"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Launch Teleprompter</span>
          </button>
        </div>
      </header>

      {/* Main 3-Column Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar: Scripts */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-800/80 bg-zinc-950 md:flex">
          <div className="flex items-center justify-between border-b border-zinc-800/60 px-3 py-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Scripts ({scripts.length})
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                title="Import .txt or .md"
              >
                <Upload className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onCreateScript}
                className="flex items-center gap-1 rounded-md bg-zinc-800 px-2 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
                title="New Script"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New</span>
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,text/plain"
              onChange={handleFileImport}
              className="hidden"
            />
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {scripts.map((doc) => {
              const isActive = doc.id === activeScript.id;
              const words = countSpeakableWords(doc.content);
              return (
                <div
                  key={doc.id}
                  onClick={() => onSelectScript(doc.id)}
                  className={`group cursor-pointer rounded-lg border p-2.5 transition ${
                    isActive
                      ? 'border-amber-500/40 bg-amber-500/10 text-zinc-100'
                      : 'border-transparent bg-transparent text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isActive ? 'text-amber-400' : 'text-zinc-500'
                        }`}
                      />
                      <span className="truncate text-xs font-medium">
                        {doc.title || 'Untitled Script'}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateScript(doc.id);
                        }}
                        className="rounded p-1 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                        title="Duplicate"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      {scripts.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteScript(doc.id);
                          }}
                          className="rounded p-1 hover:bg-red-950/60 text-zinc-400 hover:text-red-400"
                          title="Delete"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-1 pl-5 text-[11px] text-zinc-500">
                    {words} words
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center: Script Editor */}
        <main className="flex min-w-0 flex-1 flex-col bg-zinc-950">
          {/* Title & Quick Cue Toolbar */}
          <div className="border-b border-zinc-800/70 px-4 py-3 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <input
                type="text"
                value={activeScript.title}
                onChange={(e) => onUpdateScript(activeScript.id, { title: e.target.value })}
                placeholder="Script title..."
                className="w-full bg-transparent text-lg font-semibold text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleExport}
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
                title="Export script as .txt"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
            </div>

            {/* Quick Insert Cues */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-zinc-500 mr-1">Insert Cue:</span>
              <button
                type="button"
                onClick={() => insertAtCursor('\n\n[PAUSE 2s]\n\n')}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-zinc-800"
              >
                <Pause className="h-3 w-3" />
                Pause 2s
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('\n\n[BREATHE]\n\n')}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-sky-300 hover:bg-zinc-800"
              >
                <Wind className="h-3 w-3" />
                Breathe
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('\n\n[SMILE]\n\n')}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-zinc-800"
              >
                <Smile className="h-3 w-3" />
                Smile
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('**emphasis**', ['**', '**'])}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800"
              >
                <Bold className="h-3 w-3" />
                Bold
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('==highlight==', ['==', '=='])}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-yellow-300 hover:bg-zinc-800"
              >
                <Highlighter className="h-3 w-3" />
                Highlight
              </button>
            </div>
          </div>

          {/* Textarea */}
          <div className="relative flex-1 overflow-hidden">
            <textarea
              ref={textareaRef}
              value={activeScript.content}
              onChange={(e) => onUpdateScript(activeScript.id, { content: e.target.value })}
              onKeyDown={handleKeyDown}
              placeholder="Paste or write your script here...&#10;&#10;Tip: Use [PAUSE 2s], [BREATHE], **bold**, or ==highlight== for visual cues."
              className="h-full w-full resize-none bg-transparent p-5 text-base leading-relaxed text-zinc-200 placeholder:text-zinc-600 focus:outline-none sm:p-6"
              spellCheck
            />
          </div>

          {/* Bottom Stats Bar */}
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 bg-zinc-950 px-5 py-2.5 text-xs text-zinc-400">
            <div className="flex items-center gap-4">
              <span>
                <strong className="text-zinc-200 tabular-nums">{wordCount}</strong> words
              </span>
              <span>
                <strong className="text-zinc-200 tabular-nums">{charCount}</strong> chars
              </span>
              <span>
                Est. read time:{' '}
                <strong className="text-amber-400 tabular-nums">
                  {formatDuration(estSeconds)}
                </strong>
                {settings.speedMode === 'wpm' && (
                  <span className="text-zinc-500"> @ {settings.wpm} WPM</span>
                )}
              </span>
            </div>
            <div className="hidden sm:block text-zinc-500">
              Press <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">Ctrl/⌘ + Enter</kbd> to launch
            </div>
          </footer>
        </main>

        {/* Right Panel: Calibration & Settings */}
        <aside
          className={`${
            showMobileSettings ? 'fixed inset-0 z-40 flex bg-zinc-950/95 p-4' : 'hidden'
          } w-full shrink-0 flex-col border-l border-zinc-800/80 bg-zinc-950 lg:static lg:flex lg:w-84 lg:p-0`}
        >
          {showMobileSettings && (
            <div className="mb-3 flex items-center justify-between lg:hidden">
              <span className="text-sm font-semibold">Teleprompter Controls</span>
              <button
                type="button"
                onClick={() => setShowMobileSettings(false)}
                className="rounded-lg bg-zinc-800 px-3 py-1 text-xs font-medium"
              >
                Done
              </button>
            </div>
          )}
          <div className="flex-1 overflow-y-auto p-4">
            <SettingsControls
              settings={settings}
              onChange={onUpdateSettings}
              voiceSupported={voiceSupported}
            />
          </div>
        </aside>
      </div>
    </div>
  );
};
