import React, { useState } from 'react';
import { Award, Check, Copy, FileText, Loader2, Mail, MessageSquare } from 'lucide-react';
import type { BudgetItem, EventInput, VendorQuoteKitResult } from '../types/planner';

interface VendorQuoteTabProps {
  input: EventInput;
  budget: BudgetItem[];
  cachedResult: VendorQuoteKitResult | null;
  onCacheResult: (res: VendorQuoteKitResult) => void;
}

interface VendorQuoteRow {
  vendor: string;
  quotedInr: number;
  includesBackup: boolean;
  rating: number; // 1-5
}

export const VendorQuoteTab: React.FC<VendorQuoteTabProps> = ({
  input,
  budget,
  cachedResult,
  onCacheResult,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const vendorCategories = budget.filter(
    (b) => !/contingency|reserve|buffer/i.test(b.category)
  );
  const [compareCat, setCompareCat] = useState<string>(
    vendorCategories[0]?.category || budget[0]?.category || ''
  );

  const activeLine =
    vendorCategories.find((b) => b.category === compareCat) || vendorCategories[0] || budget[0];
  const baseLikely = activeLine?.likely || 3000;

  const [quotesMap, setQuotesMap] = useState<Record<string, VendorQuoteRow[]>>({});

  const currentQuotes: VendorQuoteRow[] = quotesMap[compareCat] || [
    {
      vendor: 'Local Campus / Community Vendor',
      quotedInr: Math.round(baseLikely * 0.92),
      includesBackup: false,
      rating: 4,
    },
    {
      vendor: 'Empaneled Pro Vendor',
      quotedInr: baseLikely,
      includesBackup: true,
      rating: 5,
    },
    {
      vendor: 'Premium City Agency',
      quotedInr: Math.round(baseLikely * 1.22),
      includesBackup: true,
      rating: 5,
    },
  ];

  const updateQuoteRow = (idx: number, patch: Partial<VendorQuoteRow>) => {
    const next = currentQuotes.map((row, i) => (i === idx ? { ...row, ...patch } : row));
    setQuotesMap((prev) => ({ ...prev, [compareCat]: next }));
  };

  // Value score: higher rating + backup bonus relative to price
  const scores = currentQuotes.map((q) => {
    const price = Math.max(1, q.quotedInr);
    const qualityPoints = q.rating * 20 + (q.includesBackup ? 18 : 0);
    return Math.round((qualityPoints / price) * 10000);
  });
  const bestScore = Math.max(...scores);
  const bestIdx = scores.indexOf(bestScore);

  const generateKit = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, budget }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Vendor Quote Kit generation failed.');
      onCacheResult(data as VendorQuoteKitResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Vendor Quote Kit failed.');
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-lg">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4" style={{ color: 'var(--tt-primary)' }} />
            <h3 className="font-display text-base font-bold">Vendor Quote Kit</h3>
          </div>
          <p className="text-xs" style={{ color: 'var(--tt-muted)' }}>
            Ready-to-send WhatsApp &amp; Email RFQs per budget category, plus a 3-vendor Best Value comparator.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={generateKit}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl tt-btn-primary text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageSquare className="w-4 h-4" />}
          {loading ? 'Drafting RFQs...' : cachedResult ? 'Regenerate RFQs' : 'Generate Vendor Quote Kit'}
        </button>
      </div>

      {error && <p className="text-xs text-[#E5384F] font-medium px-1">{error}</p>}

      {/* Interactive 3-Vendor Comparison Table (always available, zero API needed) */}
      <div className="glass-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-display text-sm font-bold">3-Vendor Quote Comparator</h4>
            <p className="text-[11px]" style={{ color: 'var(--tt-muted)' }}>
              Enter quotes you receive to automatically highlight the Best Value option.
            </p>
          </div>
          <select
            value={compareCat}
            onChange={(e) => setCompareCat(e.target.value)}
            aria-label="Select category to compare vendors"
            className="px-3 py-1.5 rounded-xl border text-xs font-semibold bg-white/80 dark:bg-slate-900/80"
            style={{ borderColor: 'var(--tt-border)', color: 'var(--tt-text)' }}
          >
            {vendorCategories.map((b) => (
              <option key={b.category} value={b.category}>
                {b.category} (Cap ₹{b.likely.toLocaleString('en-IN')})
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--tt-border)', color: 'var(--tt-muted)' }}>
                <th className="py-2.5 px-2 font-semibold">Vendor Name</th>
                <th className="py-2.5 px-2 font-semibold">Quoted (INR)</th>
                <th className="py-2.5 px-2 font-semibold">Backup / Guarantee</th>
                <th className="py-2.5 px-2 font-semibold">Rating (1–5)</th>
                <th className="py-2.5 px-2 font-semibold text-right">Value Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--tt-border)' }}>
              {currentQuotes.map((q, idx) => {
                const isBest = idx === bestIdx;
                const overCap = q.quotedInr > baseLikely;
                return (
                  <tr
                    key={idx}
                    className={isBest ? 'bg-emerald-500/10' : ''}
                  >
                    <td className="py-2.5 px-2">
                      <input
                        type="text"
                        value={q.vendor}
                        onChange={(e) => updateQuoteRow(idx, { vendor: e.target.value })}
                        className="w-full min-w-[150px] px-2.5 py-1.5 rounded-lg border bg-transparent text-xs font-semibold"
                        style={{ borderColor: 'var(--tt-border)' }}
                      />
                    </td>
                    <td className="py-2.5 px-2">
                      <input
                        type="number"
                        min={0}
                        value={q.quotedInr}
                        onChange={(e) =>
                          updateQuoteRow(idx, { quotedInr: Math.max(0, Number(e.target.value)) })
                        }
                        className={`w-28 px-2.5 py-1.5 rounded-lg border bg-transparent font-mono-tabular text-xs font-bold ${
                          overCap ? 'text-[#E5384F]' : ''
                        }`}
                        style={{ borderColor: 'var(--tt-border)' }}
                      />
                    </td>
                    <td className="py-2.5 px-2">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={q.includesBackup}
                          onChange={(e) => updateQuoteRow(idx, { includesBackup: e.target.checked })}
                          style={{ accentColor: 'var(--tt-primary)' }}
                        />
                        <span>Included</span>
                      </label>
                    </td>
                    <td className="py-2.5 px-2">
                      <select
                        value={q.rating}
                        onChange={(e) => updateQuoteRow(idx, { rating: Number(e.target.value) })}
                        className="px-2 py-1 rounded-lg border bg-white/80 dark:bg-slate-900/80 text-xs font-mono-tabular"
                        style={{ borderColor: 'var(--tt-border)' }}
                      >
                        {[5, 4, 3, 2, 1].map((r) => (
                          <option key={r} value={r}>
                            {r} ★
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-2 text-right whitespace-nowrap">
                      {isBest ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">
                          <Award className="w-3 h-3" />
                          Best Value
                        </span>
                      ) : overCap ? (
                        <span className="text-[11px] font-semibold text-[#E5384F]">
                          +₹{(q.quotedInr - baseLikely).toLocaleString('en-IN')} over cap
                        </span>
                      ) : (
                        <span className="text-[11px]" style={{ color: 'var(--tt-muted)' }}>
                          Within cap
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="glass-card p-5 h-48 skeleton-shimmer" />
          ))}
        </div>
      )}

      {!cachedResult && !loading && (
        <div className="glass-card p-8 text-center text-xs" style={{ color: 'var(--tt-muted)' }}>
          Lazy-loaded: click <strong>Generate Vendor Quote Kit</strong> to draft ready-to-copy WhatsApp &amp; email RFQs for all categories.
        </div>
      )}

      {cachedResult && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cachedResult.templates.map((tpl, idx) => (
            <div key={`${tpl.category}-${idx}`} className="glass-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-display text-sm font-bold">{tpl.category}</h4>
                  <p className="text-[11px] font-mono-tabular" style={{ color: 'var(--tt-muted)' }}>
                    Target range: {tpl.budget_range_inr}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    WhatsApp RFQ
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(`wa-${idx}`, tpl.whatsapp_rfq)}
                    className="inline-flex items-center gap-1 font-bold cursor-pointer"
                    style={{ color: 'var(--tt-primary)' }}
                  >
                    {copiedKey === `wa-${idx}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === `wa-${idx}` ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="p-2.5 rounded-xl border text-xs leading-relaxed" style={{ borderColor: 'var(--tt-border)' }}>
                  {tpl.whatsapp_rfq}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" style={{ color: 'var(--tt-secondary)' }} />
                    Email: {tpl.email_subject}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(`em-${idx}`, `Subject: ${tpl.email_subject}\n\n${tpl.email_body}`)}
                    className="inline-flex items-center gap-1 font-bold cursor-pointer"
                    style={{ color: 'var(--tt-primary)' }}
                  >
                    {copiedKey === `em-${idx}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === `em-${idx}` ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="p-2.5 rounded-xl border text-xs whitespace-pre-line leading-relaxed" style={{ borderColor: 'var(--tt-border)' }}>
                  {tpl.email_body}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
