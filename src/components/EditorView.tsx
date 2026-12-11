import React, { useRef, useState } from 'react';
import {
  Bold,
  Copy,
  Download,
  FileText,
  FolderOpen,
  Highlighter,
  Pause,
  Play,
  Plus,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Trash2,
  Upload,
  Wind,
  X,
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
  const [showMobileScripts, setShowMobileScripts] = useState(false);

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
      setShowMobileScripts(false);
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

  const renderScriptsList = (closeOnSelect = false) => (
    <>
      <div className="flex items-center justify-between border-b border-zinc-800/70 px-3.5 py-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          Scripts ({scripts.length})
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200 active:scale-[0.96]"
            title="Import .txt or .md"
          >
            <Upload className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              onCreateScript();
              if (closeOnSelect) setShowMobileScripts(false);
            }}
            className="flex min-h-[34px] items-center gap-1 rounded-lg bg-zinc-800 px-2.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700 active:scale-[0.97]"
            title="New Script"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {scripts.map((doc) => {
          const isActive = doc.id === activeScript.id;
          const words = countSpeakableWords(doc.content);
          return (
            <div
              key={doc.id}
              onClick={() => {
                onSelectScript(doc.id);
                if (closeOnSelect) setShowMobileScripts(false);
              }}
              className={`group flex cursor-pointer items-start justify-between gap-2 rounded-lg border px-2.5 py-2.5 transition ${
                isActive
                  ? 'border-amber-500/40 bg-amber-500/10 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <FileText
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive ? 'text-amber-400' : 'text-zinc-500'
                    }`}
                  />
                  <span className="truncate text-xs font-medium">
                    {doc.title || 'Untitled Script'}
                  </span>
                </div>
                <div className="mt-1 pl-5 font-mono text-[11px] text-zinc-500">
                  {words} words
                </div>
              </div>
              <div className="flex items-center gap-0.5 md:opacity-0 md:transition md:group-hover:opacity-100">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicateScript(doc.id);
                  }}
                  className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                  title="Duplicate"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                {scripts.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteScript(doc.id);
                    }}
                    className="rounded-md p-1.5 text-zinc-400 hover:bg-red-950/60 hover:text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );

  return (
    <div
      className="flex h-[100dvh] flex-col bg-[#09090b] text-zinc-100"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,text/plain"
        onChange={handleFileImport}
        className="hidden"
      />

      {/* Top Header */}
      <header className="flex items-center justify-between gap-2 border-b border-zinc-800/80 bg-[#09090b]/95 px-3 py-2.5 backdrop-blur sm:px-5 sm:py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setShowMobileScripts(true)}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:bg-zinc-800 active:scale-[0.96] md:hidden"
            title="Open Scripts"
          >
            <FolderOpen className="h-4 w-4 text-amber-400" />
          </button>

          <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400 sm:flex">
            <Sparkles className="h-4 w-4" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold tracking-tight text-zinc-100 sm:text-base">
                CueFlow
              </h1>
              <span className="hidden rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline-block">
                {settings.speedMode === 'wpm' ? `${settings.wpm} WPM` : `${settings.pxPerSec} px/s`}
              </span>
            </div>
            <p className="hidden truncate text-xs text-zinc-500 sm:block">
              Sub-pixel teleprompter with calibrated WPM &amp; voice scroll
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowMobileSettings(true)}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 active:scale-[0.97] lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4 text-amber-400" />
            <span className="hidden xs:inline sm:inline">Controls</span>
          </button>

          <button
            type="button"
            onClick={onLaunch}
            className="flex min-h-[40px] items-center gap-2 rounded-xl bg-amber-500 px-3.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 active:scale-[0.97] sm:px-4 sm:text-sm"
            title="Launch Teleprompter (Ctrl/Cmd + Enter)"
          >
            <Play className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4" />
            <span>Prompt</span>
            <span className="hidden sm:inline">Now</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Left Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-800/80 bg-[#09090b] md:flex">
          {renderScriptsList(false)}
        </aside>

        {/* Center: Script Editor */}
        <main className="flex min-w-0 flex-1 flex-col bg-[#09090b]">
          {/* Title & Quick Cue Toolbar */}
          <div className="border-b border-zinc-800/70 px-4 py-3 space-y-2.5 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <input
                type="text"
                value={activeScript.title}
                onChange={(e) => onUpdateScript(activeScript.id, { title: e.target.value })}
                placeholder="Script title..."
                className="w-full bg-transparent text-base font-semibold tracking-tight text-zinc-100 placeholder:text-zinc-600 focus:outline-none sm:text-lg"
              />
              <button
                type="button"
                onClick={handleExport}
                className="flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-xs text-zinc-300 transition hover:bg-zinc-800 active:scale-[0.97]"
                title="Export script as .txt"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
            </div>

            {/* Horizontally scrollable cue bar on mobile */}
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="shrink-0 text-[11px] font-medium text-zinc-500 mr-1">Cue:</span>
              <button
                type="button"
                onClick={() => insertAtCursor('\n\n[PAUSE 2s]\n\n')}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-[11px] font-medium text-amber-300 transition hover:bg-zinc-800 active:scale-[0.97]"
              >
                <Pause className="h-3 w-3" />
                Pause 2s
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('\n\n[BREATHE]\n\n')}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-[11px] font-medium text-sky-300 transition hover:bg-zinc-800 active:scale-[0.97]"
              >
                <Wind className="h-3 w-3" />
                Breathe
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('\n\n[SMILE]\n\n')}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-[11px] font-medium text-emerald-300 transition hover:bg-zinc-800 active:scale-[0.97]"
              >
                <Smile className="h-3 w-3" />
                Smile
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('**emphasis**', ['**', '**'])}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-[11px] font-medium text-zinc-200 transition hover:bg-zinc-800 active:scale-[0.97]"
              >
                <Bold className="h-3 w-3" />
                Bold
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('==highlight==', ['==', '=='])}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-[11px] font-medium text-yellow-300 transition hover:bg-zinc-800 active:scale-[0.97]"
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
              className="h-full w-full resize-none bg-transparent p-4 text-[15px] leading-relaxed text-zinc-200 placeholder:text-zinc-600 focus:outline-none sm:p-6 sm:text-base"
              spellCheck
            />
          </div>

          {/* Bottom Stats Bar */}
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 bg-[#09090b] px-4 py-2.5 text-xs text-zinc-400 sm:px-6">
            <div className="flex items-center gap-3 font-mono sm:gap-4">
              <span>
                <strong className="text-zinc-200 tabular-nums">{wordCount}</strong>{' '}
                <span className="font-sans text-zinc-500">words</span>
              </span>
              <span className="hidden sm:inline">
                <strong className="text-zinc-200 tabular-nums">{charCount}</strong>{' '}
                <span className="font-sans text-zinc-500">chars</span>
              </span>
              <span>
                <span className="font-sans text-zinc-500">Est. </span>
                <strong className="text-amber-400 tabular-nums">
                  {formatDuration(estSeconds)}
                </strong>
                {settings.speedMode === 'wpm' && (
                  <span className="text-zinc-500"> @ {settings.wpm}wpm</span>
                )}
              </span>
            </div>
            <div className="hidden text-zinc-500 sm:block">
              <kbd className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                ⌘/Ctrl + Enter
              </kbd>{' '}
              to prompt
            </div>
          </footer>
        </main>

        {/* Desktop Right Calibration Panel */}
        <aside className="hidden w-84 shrink-0 flex-col border-l border-zinc-800/80 bg-[#09090b] lg:flex">
          <div className="flex-1 overflow-y-auto p-4">
            <SettingsControls
              settings={settings}
              onChange={onUpdateSettings}
              voiceSupported={voiceSupported}
            />
          </div>
        </aside>
      </div>

      {/* Mobile Scripts Drawer */}
      {showMobileScripts && (
        <div
          onClick={() => setShowMobileScripts(false)}
          className="fixed inset-0 z-50 flex bg-black/70 backdrop-blur-sm md:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-76 max-w-[85vw] flex-col border-r border-zinc-800 bg-[#09090b] shadow-2xl"
            style={{
              paddingTop: 'env(safe-area-inset-top)',
              paddingBottom: 'env(safe-area-inset-bottom)',
            }}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
              <span className="text-sm font-semibold text-zinc-100">Your Scripts</span>
              <button
                type="button"
                onClick={() => setShowMobileScripts(false)}
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col">{renderScriptsList(true)}</div>
          </div>
        </div>
      )}

      {/* Mobile & Tablet Settings Drawer */}
      {showMobileSettings && (
        <div
          onClick={() => setShowMobileSettings(false)}
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-84 max-w-[90vw] flex-col border-l border-zinc-800 bg-[#09090b] shadow-2xl"
            style={{
              paddingTop: 'env(safe-area-inset-top)',
              paddingBottom: 'env(safe-area-inset-bottom)',
            }}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
              <span className="text-sm font-semibold text-zinc-100">Teleprompter Controls</span>
              <button
                type="button"
                onClick={() => setShowMobileSettings(false)}
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <SettingsControls
                settings={settings}
                onChange={onUpdateSettings}
                voiceSupported={voiceSupported}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
