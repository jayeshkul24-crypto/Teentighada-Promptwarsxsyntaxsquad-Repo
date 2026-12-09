import React, { useState } from 'react';
import { Activity, AlertTriangle, Sparkles } from 'lucide-react';
import type { CrowdEnergyResult, EventInput, PlanDraft } from '../types/planner';

interface CrowdEnergyTabProps {
  input: EventInput;
  draft: PlanDraft;
  cachedResult: CrowdEnergyResult | null;
  onCacheResult: (res: CrowdEnergyResult) => void;
}

export const CrowdEnergyTab: React.FC<CrowdEnergyTabProps> = ({
  input,
  draft,
  cachedResult,
  onCacheResult,
}) => {
  const [loading, setLoading] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const analyzeEnergy = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/energy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, draft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Crowd Energy analysis failed.');
      onCacheResult(data as CrowdEnergyResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Crowd Energy analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  // SVG Chart Geometry
  const width = 680;
  const height = 240;
  const padL = 42;
  const padR = 24;
  const padT = 22;
  const padB = 42;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const points = cachedResult?.points ?? [];
  const getX = (idx: number) =>
    points.length <= 1 ? padL + plotW / 2 : padL + (idx / (points.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;

  const energyPath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.energy_score).toFixed(1)}`)
    .join(' ');
  const pressurePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.queue_pressure).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-lg">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#3B2FBF] dark:text-indigo-300" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Crowd Energy &amp; Queue Pressure Curve
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Predicts audience engagement vs entry/food/washroom queue bottlenecks across your event timeline.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={analyzeEnergy}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl tt-btn-primary text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <Activity className="w-4 h-4" />
          {loading
            ? 'Modeling crowd flow...'
            : cachedResult
            ? 'Re-Analyze Energy Curve'
            : 'Plot Crowd Energy Curve'}
        </button>
      </div>

      {error && <p className="text-xs text-[#E5384F] font-medium px-1">{error}</p>}

      {loading && <div className="glass-card p-6 h-64 skeleton-shimmer" />}

      {!cachedResult && !loading && (
        <div className="glass-card p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Lazy-loaded: click <strong className="text-slate-800 dark:text-slate-200">Plot Crowd Energy Curve</strong> to spot dead zones and rush points.
        </div>
      )}

      {cachedResult && !loading && points.length > 0 && (
        <div className="space-y-4">
          {/* SVG Line Chart */}
          <div className="glass-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--tt-primary)' }}>
                  <span className="w-3 h-1 rounded-full" style={{ backgroundColor: 'var(--tt-primary)' }} />
                  Crowd Energy (0–100)
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--tt-accent)' }}>
                  <span className="w-3 h-1 rounded-full" style={{ backgroundColor: 'var(--tt-accent)' }} />
                  Queue Pressure (0–100)
                </span>
              </div>
              {hoveredIdx !== null && points[hoveredIdx] && (
                <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
                  {points[hoveredIdx].time_label}: Energy {points[hoveredIdx].energy_score} · Queue{' '}
                  {points[hoveredIdx].queue_pressure}
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full min-w-[520px] h-auto"
                role="img"
                aria-label="Crowd Energy and Queue Pressure Curve"
              >
                {[0, 25, 50, 75, 100].map((tick) => (
                  <g key={tick}>
                    <line
                      x1={padL}
                      y1={getY(tick)}
                      x2={width - padR}
                      y2={getY(tick)}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-slate-800"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padL - 8}
                      y={getY(tick) + 4}
                      textAnchor="end"
                      className="fill-slate-400 font-mono text-[10px]"
                    >
                      {tick}
                    </text>
                  </g>
                ))}

                {/* Paths */}
                <path
                  d={energyPath}
                  fill="none"
                  stroke="var(--tt-primary)"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={pressurePath}
                  fill="none"
                  stroke="var(--tt-accent)"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Data Nodes */}
                {points.map((pt, idx) => {
                  const cx = getX(idx);
                  const ey = getY(pt.energy_score);
                  const py = getY(pt.queue_pressure);
                  return (
                    <g
                      key={idx}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle cx={cx} cy={ey} r={hoveredIdx === idx ? 6 : 4.5} fill="var(--tt-primary)" />
                      <circle cx={cx} cy={py} r={hoveredIdx === idx ? 5.5 : 4} fill="var(--tt-accent)" />
                      <text
                        x={cx}
                        y={height - 14}
                        textAnchor="middle"
                        className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
                      >
                        {pt.time_label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Zone Alerts & Tweaks */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass-card p-4 space-y-2.5">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#F5A623]" />
                Timeline Zone Readout
              </h4>
              {points.map((pt, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-white/60 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span className="text-slate-900 dark:text-white">
                      {pt.time_label} · {pt.activity}
                    </span>
                    <span
                      className={`uppercase text-[10px] ${
                        pt.zone_type === 'rush_point'
                          ? 'text-[#E5384F]'
                          : pt.zone_type === 'dead_zone'
                          ? 'text-[#D97706]'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {pt.zone_type.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{pt.alert_note}</p>
                </div>
              ))}
            </div>

            <div className="glass-card p-4 space-y-2.5">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#3B2FBF] dark:text-indigo-300" />
                Recommended Schedule Tweaks
              </h4>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {cachedResult.suggested_tweaks.map((tw, idx) => (
                  <li
                    key={idx}
                    className="p-2.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50"
                  >
                    {tw}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
