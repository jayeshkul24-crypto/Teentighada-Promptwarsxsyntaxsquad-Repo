import React, { useEffect, useRef } from 'react';
import { Check, Moon, Palette, Sparkles, Sun } from 'lucide-react';
import { THEME_LIST, type ThemeId, type ThemeMode } from '../themes/themes';

interface ThemePickerProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  themeId: ThemeId;
  mode: ThemeMode;
  autoTheme: boolean;
  onSelectTheme: (id: ThemeId) => void;
  onToggleAutoTheme: (enabled: boolean) => void;
  onToggleMode: (next: ThemeMode) => void;
}

export const ThemePicker: React.FC<ThemePickerProps> = ({
  isOpen,
  onToggleOpen,
  onClose,
  themeId,
  mode,
  autoTheme,
  onSelectTheme,
  onToggleAutoTheme,
  onToggleMode,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        aria-label="Open theme picker (T)"
        title="Theme & Mode (T)"
        className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-300/70 dark:border-slate-700 bg-white/75 dark:bg-slate-900/75 text-xs font-semibold hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
        style={{ color: 'var(--tt-text)' }}
      >
        <Palette className="w-4 h-4" style={{ color: 'var(--tt-primary)' }} />
        <span className="hidden sm:inline">Theme</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Theme Picker"
          className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] z-50 rounded-2xl border p-4 shadow-2xl space-y-3.5"
          style={{
            backgroundColor: 'var(--tt-surface-solid)',
            borderColor: 'var(--tt-border)',
            color: 'var(--tt-text)',
          }}
        >
          {/* Header + Separate Light/Dark Mode Toggle */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b" style={{ borderColor: 'var(--tt-border)' }}>
            <div>
              <h4 className="font-display text-xs font-bold">Appearance &amp; Theme</h4>
              <p className="text-[11px]" style={{ color: 'var(--tt-muted)' }}>
                Instant switch · Logo stays classic
              </p>
            </div>

            <div
              className="inline-flex rounded-lg p-0.5 border"
              style={{ borderColor: 'var(--tt-border)' }}
              role="group"
              aria-label="Light or Dark mode"
            >
              <button
                type="button"
                onClick={() => onToggleMode('light')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                  mode === 'light' ? 'tt-btn-primary' : ''
                }`}
              >
                <Sun className="w-3 h-3" />
                Light
              </button>
              <button
                type="button"
                onClick={() => onToggleMode('dark')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                  mode === 'dark' ? 'tt-btn-primary' : ''
                }`}
              >
                <Moon className="w-3 h-3" />
                Dark
              </button>
            </div>
          </div>

          {/* Auto-Theme Toggle */}
          <label className="flex items-center justify-between gap-3 p-2.5 rounded-xl border cursor-pointer" style={{ borderColor: 'var(--tt-border)' }}>
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--tt-secondary)' }} />
              <div>
                <span className="block text-xs font-semibold">Auto-theme by event</span>
                <span className="block text-[10px]" style={{ color: 'var(--tt-muted)' }}>
                  Fest → Neon · Mela → Birthday/Wedding
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={autoTheme}
              onChange={(e) => onToggleAutoTheme(e.target.checked)}
              className="w-4 h-4 cursor-pointer"
              style={{ accentColor: 'var(--tt-primary)' }}
            />
          </label>

          {/* 6 Theme Swatches */}
          <div className="grid grid-cols-1 gap-1.5">
            {THEME_LIST.map((theme) => {
              const selected = themeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSelectTheme(theme.id)}
                  className="w-full flex items-center justify-between gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer hover:opacity-95"
                  style={{
                    borderColor: selected ? 'var(--tt-primary)' : 'var(--tt-border)',
                    backgroundColor: selected ? 'rgba(99, 102, 241, 0.08)' : 'transparent',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex items-center -space-x-1 shrink-0" aria-hidden="true">
                      {theme.swatch.map((hex, i) => (
                        <span
                          key={i}
                          className="w-4 h-4 rounded-full border border-white/80 dark:border-slate-900 shadow-xs"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div className="min-w-0">
                      <span className="block text-xs font-bold truncate">{theme.name}</span>
                      <span className="block text-[10px] truncate" style={{ color: 'var(--tt-muted)' }}>
                        {theme.subtitle}
                      </span>
                    </div>
                  </div>
                  {selected && (
                    <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--tt-primary)' }} />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
