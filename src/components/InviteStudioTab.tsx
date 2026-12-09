import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Loader2,
  QrCode,
  Sparkles,
} from 'lucide-react';
import type {
  EventInput,
  InviteStudioResult,
  VolunteerLanguage,
} from '../types/planner';
import { THEMES, type ThemeId, type ThemeMode } from '../themes/themes';

interface InviteStudioTabProps {
  input: EventInput;
  themeId: ThemeId;
  mode: ThemeMode;
  cachedResult: InviteStudioResult | null;
  onCacheResult: (res: InviteStudioResult) => void;
  onToastSuccess: (msg: string) => void;
}

const TONES: Array<{ id: 'fun' | 'formal' | 'hype'; label: string }> = [
  { id: 'fun', label: 'Fun & Warm' },
  { id: 'hype', label: 'High-Energy Hype' },
  { id: 'formal', label: 'Formal / Official' },
];

const LANGUAGES: VolunteerLanguage[] = ['English', 'Hinglish', 'Marathi'];

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currY = y;
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = word;
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

export const InviteStudioTab: React.FC<InviteStudioTabProps> = ({
  input,
  themeId,
  mode,
  cachedResult,
  onCacheResult,
  onToastSuccess,
}) => {
  const [tone, setTone] = useState<'fun' | 'formal' | 'hype'>(cachedResult?.tone || 'fun');
  const [language, setLanguage] = useState<VolunteerLanguage>(cachedResult?.language || 'English');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const eventTitle = input.eventName?.trim() || input.eventType.toUpperCase();
  const qrPayload = `${eventTitle} | ${input.date} | ${input.city || 'Venue'} | Guests: ${input.guests} | Planned with TeenTigada`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrPayload, {
      width: 220,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // ignore QR error
      });
    return () => {
      active = false;
    };
  }, [qrPayload]);

  const generateInvite = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, tone, language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invite generation failed.');
      onCacheResult(data as InviteStudioResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invite generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const activeHeadline = cachedResult?.headline || `You're Invited: ${eventTitle}`;
  const activeCopy =
    cachedResult?.invite_text ||
    `Join us on ${input.date} in ${input.city || 'our venue'} for ${eventTitle}. Expect great company, timely sessions, and curated refreshments.`;
  const activeNote =
    cachedResult?.dress_code_or_note || `${input.venueType === 'outdoor' ? 'Outdoor setting' : 'Indoor venue'} · Arrive 15 mins early`;
  const activeRsvp = cachedResult?.rsvp_line || `RSVP before ${input.date} · Powered by TeenTigada`;

  const downloadInvitePng = async () => {
    const tokens = (THEMES[themeId] || THEMES['classic-trio'])[mode];
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background & card frame
    ctx.fillStyle = tokens.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = tokens.surfaceSolid;
    ctx.fillRect(36, 36, canvas.width - 72, canvas.height - 72);

    ctx.strokeStyle = tokens.primary;
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

    // Top accent strip
    ctx.fillStyle = tokens.primary;
    ctx.fillRect(36, 36, canvas.width - 72, 18);

    // TeenTigada fixed 3-dot emblem
    ctx.fillStyle = '#3B2FBF';
    ctx.beginPath();
    ctx.arc(82, 92, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F5A623';
    ctx.beginPath();
    ctx.arc(74, 106, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E5384F';
    ctx.beginPath();
    ctx.arc(90, 106, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = tokens.muted;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('OFFICIAL EVENT INVITATION · TEENTIGADA', 115, 102);

    // Headline
    ctx.fillStyle = tokens.text;
    ctx.font = 'bold 30px sans-serif';
    const afterTitleY = wrapCanvasText(ctx, activeHeadline, 70, 162, 540, 38);

    // Date & City line
    ctx.fillStyle = tokens.secondary;
    ctx.font = 'bold 16px monospace';
    ctx.fillText(
      `${input.date}  |  ${input.city || 'Venue'}  |  ${input.guests} Guests`,
      70,
      afterTitleY + 12
    );

    // Body copy
    ctx.fillStyle = tokens.text;
    ctx.font = '18px sans-serif';
    const afterBodyY = wrapCanvasText(ctx, activeCopy, 70, afterTitleY + 52, 540, 26);

    // Dress code & RSVP
    ctx.fillStyle = tokens.muted;
    ctx.font = 'italic 15px sans-serif';
    ctx.fillText(activeNote, 70, Math.min(435, afterBodyY + 18));

    ctx.fillStyle = tokens.accent;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(activeRsvp, 70, 468);

    // Draw QR code on right side
    if (qrDataUrl) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(652, 154, 176, 176);
          ctx.drawImage(img, 660, 162, 160, 160);
          ctx.fillStyle = tokens.muted;
          ctx.font = 'bold 12px monospace';
          ctx.fillText('SCAN EVENT DETAILS', 672, 352);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = qrDataUrl;
      });
    }

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${eventTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-invite.png`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 800);
      onToastSuccess('Invite card PNG downloaded!');
    }, 'image/png');
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(
        `${activeHeadline}\n\n${activeCopy}\n\nDate: ${input.date} | ${input.city || 'Venue'}\n${activeNote}\n${activeRsvp}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-lg">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4" style={{ color: 'var(--tt-primary)' }} />
            <h3 className="font-display text-base font-bold">Invite Studio + QR Card</h3>
          </div>
          <p className="text-xs" style={{ color: 'var(--tt-muted)' }}>
            Craft WhatsApp-ready invites in English, Hinglish, or Marathi and download a themed PNG card with QR code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as 'fun' | 'formal' | 'hype')}
            aria-label="Invite tone"
            className="px-3 py-2 rounded-xl border text-xs font-semibold bg-white/80 dark:bg-slate-900/80"
            style={{ borderColor: 'var(--tt-border)' }}
          >
            {TONES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as VolunteerLanguage)}
            aria-label="Invite language"
            className="px-3 py-2 rounded-xl border text-xs font-semibold bg-white/80 dark:bg-slate-900/80"
            style={{ borderColor: 'var(--tt-border)' }}
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={loading}
            onClick={generateInvite}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl tt-btn-primary text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Writing invite...' : 'Generate Copy'}
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-[#E5384F] font-medium px-1">{error}</p>}

      {/* Themed Live Invite Preview Card */}
      <div
        className="rounded-[20px] border-2 p-6 sm:p-8 shadow-lg grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
        style={{
          backgroundColor: 'var(--tt-surface-solid)',
          borderColor: 'var(--tt-primary)',
          color: 'var(--tt-text)',
        }}
      >
        <div className="md:col-span-8 space-y-3">
          <span
            className="inline-block text-[11px] font-mono-tabular font-bold uppercase tracking-widest"
            style={{ color: 'var(--tt-secondary)' }}
          >
            {input.date} · {input.city || 'India'} · {input.venueType || 'indoor'}
          </span>
          <h4 className="font-display text-2xl font-extrabold leading-tight">
            {activeHeadline}
          </h4>
          <p className="text-sm leading-relaxed whitespace-pre-line">{activeCopy}</p>
          <p className="text-xs italic" style={{ color: 'var(--tt-muted)' }}>
            {activeNote}
          </p>
          <p className="text-xs font-bold" style={{ color: 'var(--tt-accent)' }}>
            {activeRsvp}
          </p>
        </div>

        <div className="md:col-span-4 flex flex-col items-center gap-2">
          {qrDataUrl && (
            <div className="p-2.5 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <img src={qrDataUrl} alt="Event invite QR code" className="w-36 h-36" />
            </div>
          )}
          <span className="text-[11px] font-mono-tabular" style={{ color: 'var(--tt-muted)' }}>
            Scan for event details
          </span>
        </div>
      </div>

      {/* Share Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={handleCopyText}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer hover:opacity-85"
          style={{ borderColor: 'var(--tt-border)' }}
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied Invite Text!' : 'Copy Invite Text'}
        </button>

        <button
          type="button"
          onClick={downloadInvitePng}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl tt-btn-primary text-xs font-bold cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Download Invite Card (PNG)
        </button>
      </div>
    </div>
  );
};
