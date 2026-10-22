import React from 'react';
import { motion } from 'framer-motion';
import { THEMES } from '../shared/stages.mjs';

const rate = (v) => (v && v.total ? v.correct / v.total : null);

/** Réussite par thématique : barres horizontales. */
export function ThemeBars({ byTheme, minAnswers = 1 }) {
  const rows = Object.entries(THEMES).map(([id, theme]) => ({ id, theme, value: byTheme?.[id] }));
  return (
    <div className="space-y-2">
      {rows.map(({ id, theme, value }, i) => {
        const r = rate(value);
        const enough = value && value.total >= minAnswers;
        return (
          <div key={id}>
            <div className="flex justify-between text-xs mb-1">
              <span style={{ color: theme.color }}>{theme.label}</span>
              <span className="tabular-nums text-white/80">
                {enough ? `${Math.round(r * 100)} %` : '—'} <span className="text-white/40">({value?.total ?? 0})</span>
              </span>
            </div>
            <div className="h-2 bg-white/10">
              {enough && (
                <motion.div
                  className="h-full"
                  style={{ background: r >= 0.7 ? 'var(--hud-ok)' : r >= 0.5 ? 'var(--hud-gold)' : 'var(--hud-ko)' }}
                  initial={{ width: 0 }}
                  animate={{ width: `${r * 100}%` }}
                  transition={{ delay: i * 0.06, duration: 0.6 }}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Radar des thématiques (taux de réussite de 0 à 100 %). */
export function ThemeRadar({ byTheme, size = 260, compare }) {
  const ids = Object.keys(THEMES);
  const c = size / 2;
  const R = size / 2 - 42;
  const angle = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / ids.length;
  const point = (i, v) => [c + Math.cos(angle(i)) * R * v, c + Math.sin(angle(i)) * R * v];
  const poly = (data) =>
    ids
      .map((id, i) => point(i, rate(data?.[id]) ?? 0))
      .map(([x, y]) => `${x},${y}`)
      .join(' ');
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[320px] mx-auto" role="img" aria-label="Radar de réussite par thématique">
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <polygon
          key={k}
          points={ids.map((_, i) => point(i, k).join(',')).join(' ')}
          fill="none"
          stroke="rgba(0,208,227,0.2)"
        />
      ))}
      {ids.map((id, i) => {
        const [x, y] = point(i, 1);
        const [lx, ly] = point(i, 1.22);
        return (
          <g key={id}>
            <line x1={c} y1={c} x2={x} y2={y} stroke="rgba(0,208,227,0.15)" />
            <text x={lx} y={ly} fill={THEMES[id].color} fontSize="9" textAnchor="middle" dominantBaseline="middle">
              {THEMES[id].label.split(' ')[0]}
            </text>
          </g>
        );
      })}
      {compare && <polygon points={poly(compare)} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.4)" strokeDasharray="4 4" />}
      <motion.polygon
        points={poly(byTheme)}
        fill="rgba(0,208,227,0.25)"
        stroke="#00d0e3"
        strokeWidth="2"
        initial={{ opacity: 0, scale: 0.2 }}
        animate={{ opacity: 1, scale: 1 }}
        style={{ transformOrigin: `${c}px ${c}px` }}
        transition={{ duration: 0.8 }}
      />
    </svg>
  );
}

/** Activité quotidienne (barres verticales). */
export function ActivityBars({ data, height = 70 }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <div>
      <div className="flex items-end gap-[3px]" style={{ height }} role="img" aria-label="Parties jouées par jour sur 30 jours">
        {data.map((d) => (
          <div key={d.day} className="flex-1 bg-[var(--hud)] opacity-80 hover:opacity-100 min-h-[2px]" style={{ height: `${(d.count / max) * 100}%` }} title={`${d.day} : ${d.count} partie(s)`} />
        ))}
      </div>
      <div className="flex justify-between text-[0.6rem] text-white/50 mt-1">
        <span>{data[0]?.day.slice(5)}</span>
        <span>{data[data.length - 1]?.day.slice(5)}</span>
      </div>
    </div>
  );
}

/** Points forts / points faibles. */
export function StrengthsWeaknesses({ strengths = [], weaknesses = [], emptyText = 'Pas encore assez de réponses.' }) {
  const item = (r, good) => (
    <li key={r.theme} className="flex justify-between gap-2">
      <span style={{ color: THEMES[r.theme]?.color }}>{THEMES[r.theme]?.label}</span>
      <span className={good ? 'text-[var(--hud-ok)]' : 'text-[var(--hud-ko)]'}>{Math.round(r.rate * 100)} %</span>
    </li>
  );
  return (
    <div className="grid sm:grid-cols-2 gap-4 text-sm">
      <div>
        <div className="font-Orbitron text-xs text-[var(--hud-ok)] tracking-[0.15em] uppercase mb-2">💪 Points forts</div>
        {strengths.length ? <ul className="space-y-1">{strengths.map((r) => item(r, true))}</ul> : <p className="text-white/50">{emptyText}</p>}
      </div>
      <div>
        <div className="font-Orbitron text-xs text-[var(--hud-ko)] tracking-[0.15em] uppercase mb-2">🎯 À travailler</div>
        {weaknesses.length ? <ul className="space-y-1">{weaknesses.map((r) => item(r, false))}</ul> : <p className="text-white/50">Rien à signaler pour l'instant.</p>}
      </div>
    </div>
  );
}

/** Calcule forts / faibles côté navigateur (mode libre). */
export function rankThemes(byTheme) {
  const rated = Object.entries(byTheme || {})
    .filter(([, v]) => v.total >= 3)
    .map(([theme, v]) => ({ theme, rate: v.correct / v.total }))
    .sort((a, b) => b.rate - a.rate);
  return { strengths: rated.filter((r) => r.rate >= 0.7).slice(0, 3), weaknesses: rated.filter((r) => r.rate < 0.6).reverse().slice(0, 3) };
}
