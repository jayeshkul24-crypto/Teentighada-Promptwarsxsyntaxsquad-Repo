import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface HelpShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: 'G', action: 'Focus event form & generate / run live plan' },
  { key: 'T', action: 'Open Theme Picker & Light/Dark switch' },
  { key: 'S', action: 'Open Self-Test & Health Diagnostic' },
  { key: '?', action: 'Toggle this shortcuts & feature guide' },
  { key: 'Esc', action: 'Close open modal or popover' },
];

const GROUPS = [
  {
    group: 'Plan',
    desc: 'Health Dashboard, Schedule (with Live Day Mode), INR Budget (with Tug-of-War), Checklist, and Plan Diff.',
  },
  {
    group: 'Stress Tests',
    desc: "Agent Court trial, Murphy Mode disasters, Guest Personas simulation, Crowd Energy curve, and Tomorrow's Headline.",
  },
  {
    group: 'Tools',
    desc: 'Vendor Quote Kit, Sponsor Pitch Builder, Live Spend Tracker, T-Minus Countdown, Emcee Script (Presenter Mode), and Safety Pack.',
  },
  {
    group: 'Share & Library',
    desc: 'Invite Studio with downloadable PNG + QR code, Volunteer Run-Sheet in English/Hinglish/Marathi, and Plan Library comparison.',
  },
];

export const HelpShortcutsModal: React.FC<HelpShortcutsModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts and feature guide"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        className="w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--tt-surface-solid)',
          borderColor: 'var(--tt-border)',
          color: 'var(--tt-text)',
        }}
      >
        <div
          className="px-5 py-4 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--tt-border)' }}
        >
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4" style={{ color: 'var(--tt-primary)' }} />
            <h3 className="font-display text-sm font-bold">Shortcuts &amp; Workspace Guide</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help modal"
            className="p-1.5 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          <div className="space-y-2">
            <h4 className="font-bold uppercase tracking-wider text-[11px]" style={{ color: 'var(--tt-muted)' }}>
              Keyboard Shortcuts (outside text inputs)
            </h4>
            <div className="space-y-1.5">
              {SHORTCUTS.map((s) => (
                <div
                  key={s.key}
                  className="flex items-center justify-between gap-3 py-1.5 border-b last:border-b-0"
                  style={{ borderColor: 'var(--tt-border)' }}
                >
                  <span>{s.action}</span>
                  <kbd
                    className="px-2 py-0.5 rounded-md border font-mono-tabular font-bold text-[11px]"
                    style={{ borderColor: 'var(--tt-border)' }}
                  >
                    {s.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold uppercase tracking-wider text-[11px]" style={{ color: 'var(--tt-muted)' }}>
              4 Tab Groups
            </h4>
            <div className="space-y-2">
              {GROUPS.map((g) => (
                <div key={g.group} className="p-2.5 rounded-xl border" style={{ borderColor: 'var(--tt-border)' }}>
                  <span className="font-bold">{g.group}: </span>
                  <span style={{ color: 'var(--tt-muted)' }}>{g.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
