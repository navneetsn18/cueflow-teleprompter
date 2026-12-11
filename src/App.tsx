import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, PrompterSettings, SAMPLE_SCRIPTS, ScriptDoc } from './types';
import { EditorView } from './components/EditorView';
import { PrompterView } from './components/PrompterView';

const STORAGE_SCRIPTS_KEY = 'cueflow_scripts_v1';
const STORAGE_ACTIVE_KEY = 'cueflow_active_script_v1';
const STORAGE_SETTINGS_KEY = 'cueflow_settings_v1';

function loadScripts(): ScriptDoc[] {
  try {
    const raw = localStorage.getItem(STORAGE_SCRIPTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return SAMPLE_SCRIPTS;
}

function loadSettings(): PrompterSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

export function App() {
  const [scripts, setScripts] = useState<ScriptDoc[]>(loadScripts);
  const [activeId, setActiveId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_ACTIVE_KEY);
    return saved || scripts[0]?.id || SAMPLE_SCRIPTS[0].id;
  });
  const [settings, setSettings] = useState<PrompterSettings>(loadSettings);
  const [mode, setMode] = useState<'editor' | 'prompter'>('editor');

  const voiceSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SCRIPTS_KEY, JSON.stringify(scripts));
    } catch {
      // ignore
    }
  }, [scripts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_KEY, activeId);
    } catch {
      // ignore
    }
  }, [activeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  const activeScript = scripts.find((s) => s.id === activeId) || scripts[0];

  const handleUpdateSettings = (patch: Partial<PrompterSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleCreateScript = () => {
    const newDoc: ScriptDoc = {
      id: `script-${Date.now()}`,
      title: `New Script ${scripts.length + 1}`,
      content: '',
      updatedAt: Date.now(),
    };
    setScripts((prev) => [newDoc, ...prev]);
    setActiveId(newDoc.id);
  };

  const handleDuplicateScript = (id: string) => {
    const source = scripts.find((s) => s.id === id);
    if (!source) return;
    const copy: ScriptDoc = {
      ...source,
      id: `script-${Date.now()}`,
      title: `${source.title} (Copy)`,
      updatedAt: Date.now(),
    };
    setScripts((prev) => [copy, ...prev]);
    setActiveId(copy.id);
  };

  const handleDeleteScript = (id: string) => {
    if (scripts.length <= 1) return;
    setScripts((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (activeId === id && next[0]) {
        setActiveId(next[0].id);
      }
      return next;
    });
  };

  const handleUpdateScript = (id: string, patch: Partial<ScriptDoc>) => {
    setScripts((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: Date.now() } : s))
    );
  };

  const handleImportScript = (title: string, content: string) => {
    const imported: ScriptDoc = {
      id: `script-${Date.now()}`,
      title,
      content,
      updatedAt: Date.now(),
    };
    setScripts((prev) => [imported, ...prev]);
    setActiveId(imported.id);
  };

  if (mode === 'prompter') {
    return (
      <PrompterView
        script={activeScript}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onExit={() => setMode('editor')}
      />
    );
  }

  return (
    <EditorView
      scripts={scripts}
      activeScript={activeScript}
      settings={settings}
      voiceSupported={voiceSupported}
      onSelectScript={setActiveId}
      onCreateScript={handleCreateScript}
      onDuplicateScript={handleDuplicateScript}
      onDeleteScript={handleDeleteScript}
      onUpdateScript={handleUpdateScript}
      onImportScript={handleImportScript}
      onUpdateSettings={handleUpdateSettings}
      onLaunch={() => setMode('prompter')}
    />
  );
}

export default App;
