import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { motion } from 'framer-motion';
import { GlitchTitle, HudPanel, MissionClock, Starfield } from '../components/hud/Hud';
import { ActivityBars, StrengthsWeaknesses, ThemeBars, ThemeRadar } from '../components/charts';
import { BADGES, MODES, STAGES, THEMES } from '../shared/stages.mjs';
import { Modal } from '../quiz/StageSheet';

export function AdminShell({ title, subtitle, actions, children }) {
  return (
    <main className="relative min-h-[80vh] text-[#d8f8fb]">
      <Starfield density={0.00008} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-[0.65rem] font-Orbitron tracking-[0.25em] text-[var(--hud)] uppercase flex items-center gap-2">
              <span className="hud-dot" /> Centre de contrôle · <MissionClock />
            </div>
            <GlitchTitle text={title} className="text-2xl sm:text-3xl mt-1" />
            {subtitle && <p className="text-sm text-white/70 mt-1">{subtitle}</p>}
          </div>
          <div className="flex flex-wrap gap-2">{actions}</div>
        </div>
        {children}
      </div>
    </main>
  );
}

export function LoginCard({ title, subtitle, fields, onSubmit, busy, error, submitLabel = 'Connexion' }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.name, ''])));
  return (
    <div className="max-w-md mx-auto py-12 px-4">
      <HudPanel title={title} code="AUTH" scan>
        {subtitle && <p className="text-sm text-white/80 mb-4">{subtitle}</p>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(values);
          }}
          className="space-y-4"
        >
          {fields.map((f) => (
            <div key={f.name}>
              <label className="hud-label" htmlFor={f.name}>{f.label}</label>
              <input
                id={f.name}
                className="hud-input"
                type={f.type || 'text'}
                autoComplete={f.autoComplete}
                value={values[f.name]}
                onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
              />
            </div>
          ))}
          {error && <p className="text-[var(--hud-ko)] text-sm" role="alert">{error}</p>}
          <button type="submit" className="hud-btn hud-btn--solid w-full" disabled={busy}>
            {busy ? 'Vérification…' : submitLabel}
          </button>
        </form>
      </HudPanel>
    </div>
  );
}

export function CopyButton({ text, label = 'Copier' }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="hud-btn hud-btn--sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          window.prompt('Copiez :', text);
        }
      }}
    >
      {done ? 'Copié ✓' : label}
    </button>
  );
}

/** QR code (affichage + plein écran pour projeter en classe). */
export function QrCode({ text, size = 180 }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL(text, { width: size * 2, margin: 1, color: { dark: '#0a1a24', light: '#ffffff' } }).then(setSrc).catch(() => setSrc(''));
  }, [text, size]);
  return src ? <img src={src} width={size} height={size} alt={`QR code vers ${text}`} className="bg-white p-1" /> : null;
}

/** Affichage projetable du code de classe. */
export function ProjectCode({ cls, url, onClose }) {
  return (
    <Modal onClose={onClose} label={`Code de la classe ${cls.name}`} wide>
      <div className="hud-panel__body text-center py-10">
        <p className="font-Orbitron text-[var(--hud)] tracking-[0.3em] uppercase text-sm">Rejoins la mission · {cls.name}</p>
        <p className="text-white/80 mt-2">Va sur <strong>{url.replace(/^https?:\/\//, '')}</strong> puis « Code de classe »</p>
        <div className="font-Orbitron text-6xl sm:text-8xl tracking-[0.2em] text-white my-8">{cls.joinCode}</div>
        <div className="flex justify-center">
          <QrCode text={url} size={200} />
        </div>
      </div>
    </Modal>
  );
}

export function ConfirmDelete({ name, what, onConfirm, onClose, busy, error, extraCheck }) {
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState(!extraCheck);
  return (
    <Modal onClose={onClose} label={`Supprimer ${name}`}>
      <div className="hud-panel__head pr-10 !text-[var(--hud-ko)]">Suppression définitive</div>
      <div className="hud-panel__body space-y-4">
        <p>{what}</p>
        <label className="hud-label" htmlFor="confirm-name">Saisissez « {name} » pour confirmer</label>
        <input id="confirm-name" className="hud-input" value={typed} onChange={(e) => setTyped(e.target.value)} />
        {extraCheck && (
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-1" />
            {extraCheck}
          </label>
        )}
        {error && <p className="text-[var(--hud-ko)] text-sm">{error}</p>}
        <div className="flex gap-2 justify-end">
          <button type="button" className="hud-btn hud-btn--ghost" onClick={onClose}>Annuler</button>
          <button type="button" className="hud-btn hud-btn--danger" disabled={typed !== name || !checked || busy} onClick={onConfirm}>
            {busy ? 'Suppression…' : 'Supprimer'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function KpiRow({ items }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
      {items.map((k, i) => (
        <motion.div key={k.label} className="hud-panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
          <div className="hud-panel__body !p-3">
            <div className="hud-stat__label">{k.label}</div>
            <div className="font-Orbitron text-2xl text-white tabular-nums">{k.value ?? '—'}</div>
            {k.sub && <div className="text-[0.65rem] text-white/50">{k.sub}</div>}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

const pct = (v) => (v === null || v === undefined ? '—' : `${v} %`);
const cellColor = (rate) => (rate === null ? 'transparent' : rate >= 0.7 ? 'rgba(61,220,151,0.35)' : rate >= 0.5 ? 'rgba(237,195,20,0.3)' : 'rgba(255,84,112,0.35)');

/**
 * Rapport d'une classe : élèves (XP, paliers, notes, thématiques), carte de
 * chaleur élèves × thématiques, réussite par palier, questions difficiles.
 */
export function ClassReportView({ report, onResetCode, onDeleteStudent }) {
  const [selected, setSelected] = useState(null);
  const themeIds = Object.keys(THEMES);
  const student = report.students.find((s) => s.id === selected);

  return (
    <div className="space-y-6">
      <KpiRow
        items={[
          { label: 'Élèves', value: report.totals.students },
          { label: 'XP moyen', value: report.totals.averageXp },
          { label: 'Parties jouées', value: report.totals.attempts },
          { label: 'Réussite globale', value: pct(report.totals.successRate) },
          { label: 'Mode', value: MODES[report.class.mode]?.label, sub: MODES[report.class.mode]?.description },
          { label: 'Code classe', value: report.class.joinCode },
        ]}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <HudPanel title="Réussite par thématique" code="THEMES">
          <ThemeRadar byTheme={report.byTheme} />
          <div className="mt-4">
            <StrengthsWeaknesses strengths={report.strengths} weaknesses={report.weaknesses} />
          </div>
        </HudPanel>
        <HudPanel title="Progression par palier" code="STAGES" className="lg:col-span-2">
          <table className="hud-table">
            <thead>
              <tr><th>Palier</th><th>Altitude</th><th>Validé par</th><th>Évalués</th><th>Moyenne éval.</th></tr>
            </thead>
            <tbody>
              {report.stages.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td className="text-white/60">{s.altitude}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 bg-white/10">
                        <div className="h-full bg-[var(--hud)]" style={{ width: `${report.totals.students ? (s.cleared / report.totals.students) * 100 : 0}%` }} />
                      </div>
                      {s.cleared}/{report.totals.students}
                    </div>
                  </td>
                  <td>{s.evaluated}</td>
                  <td>{pct(s.evalAverage)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </HudPanel>
      </div>

      <HudPanel title="Élèves · classement et points forts / faibles" code="CREW">
        <div className="overflow-x-auto">
          <table className="hud-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Élève</th>
                <th>XP</th>
                <th>Altitude</th>
                <th>★</th>
                <th>Réussite</th>
                {themeIds.map((id) => (
                  <th key={id} title={THEMES[id].label} style={{ color: THEMES[id].color }}>{THEMES[id].label.split(' ')[0]}</th>
                ))}
                <th>Évaluations</th>
                <th>Dernière activité</th>
              </tr>
            </thead>
            <tbody>
              {report.students.map((s, i) => (
                <tr key={s.id} className="cursor-pointer" onClick={() => setSelected(s.id)}>
                  <td className="font-Orbitron">{i + 1}</td>
                  <td>
                    <span className="underline decoration-dotted">{s.name}</span>
                    <div className="text-[0.6rem] text-white/50">{s.rank}</div>
                  </td>
                  <td className="text-[var(--hud-gold)] font-Orbitron">{s.xp}</td>
                  <td>{STAGES[s.currentStage]?.altitudeLabel}</td>
                  <td>{s.stars}</td>
                  <td>{pct(s.successRate)}</td>
                  {themeIds.map((id) => {
                    const v = s.byTheme[id];
                    const r = v && v.total ? v.correct / v.total : null;
                    return (
                      <td key={id} style={{ background: cellColor(r) }} className="text-center tabular-nums">
                        {r === null ? '·' : Math.round(r * 100)}
                      </td>
                    );
                  })}
                  <td className="text-xs">
                    {Object.entries(s.evaluations).map(([stage, e]) => (
                      <span key={stage} className="inline-block mr-1" title={STAGES.find((x) => x.id === stage)?.name}>
                        {STAGES.find((x) => x.id === stage)?.icon}{e.score}/{e.total}
                      </span>
                    ))}
                  </td>
                  <td className="text-white/60 text-xs">{s.lastActivityAt ? new Date(s.lastActivityAt).toLocaleDateString('fr-FR') : '—'}</td>
                </tr>
              ))}
              {!report.students.length && (
                <tr>
                  <td colSpan={8 + themeIds.length} className="text-center text-white/60 py-6">
                    Aucun élève pour l'instant : partagez le code {report.class.joinCode}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-white/50 mt-2">Cliquez sur un élève pour son détail. Couleurs : vert ≥ 70 %, jaune ≥ 50 %, rouge &lt; 50 %.</p>
      </HudPanel>

      <div className="grid lg:grid-cols-2 gap-6">
        <HudPanel title="Questions les plus difficiles" code="HARD-Q">
          {report.hardest?.length ? (
            <ul className="space-y-2 text-sm">
              {report.hardest.map((q) => (
                <li key={q.id} className="flex gap-3">
                  <span className="font-Orbitron text-[var(--hud-ko)] w-12 text-right">{q.rate} %</span>
                  <span className="flex-1">{q.text}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-white/60 text-sm">Pas encore assez de réponses.</p>
          )}
        </HudPanel>
        <HudPanel title="Activité (30 jours)" code="ACT">
          <ActivityBars data={report.activity} />
        </HudPanel>
      </div>

      {student && (
        <Modal onClose={() => setSelected(null)} label={student.name} wide>
          <div className="hud-panel__head pr-10">
            <span>{student.name} · {student.rank}</span>
            <span className="hud-panel__code">Code de reprise : {student.resumeCode}</span>
          </div>
          <div className="hud-panel__body">
            <KpiRow
              items={[
                { label: 'XP', value: student.xp },
                { label: 'Altitude', value: STAGES[student.currentStage]?.altitudeLabel },
                { label: 'Étoiles', value: student.stars },
                { label: 'Réussite', value: pct(student.successRate) },
                { label: 'Parties', value: student.attempts },
                { label: 'Série', value: `${student.streak} j` },
              ]}
            />
            <div className="grid md:grid-cols-2 gap-6">
              <ThemeRadar byTheme={student.byTheme} compare={report.byTheme} />
              <div className="space-y-4">
                <ThemeBars byTheme={student.byTheme} />
                <StrengthsWeaknesses strengths={student.strengths} weaknesses={student.weaknesses} />
              </div>
            </div>
            <p className="text-xs text-white/50 mt-2">Pointillés : moyenne de la classe.</p>
            <div className="flex flex-wrap gap-2 my-4">
              {student.badges.map((b) => (
                <span key={b} className="hud-chip">{BADGES[b]?.icon} {BADGES[b]?.label}</span>
              ))}
            </div>
            {(onResetCode || onDeleteStudent) && (
              <div className="flex flex-wrap gap-2 justify-end">
                {onResetCode && (
                  <button type="button" className="hud-btn hud-btn--sm" onClick={() => onResetCode(student)}>
                    Nouveau code de reprise
                  </button>
                )}
                {onDeleteStudent && (
                  <button type="button" className="hud-btn hud-btn--sm hud-btn--danger" onClick={() => onDeleteStudent(student).then(() => setSelected(null))}>
                    Supprimer l'élève et ses données
                  </button>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

export function ModeSelect({ value, onChange, id = 'mode' }) {
  return (
    <div className="grid sm:grid-cols-3 gap-2" role="radiogroup" aria-labelledby={`${id}-label`}>
      {Object.entries(MODES).map(([key, m]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          onClick={() => onChange(key)}
          className={`text-left p-3 border transition-colors ${value === key ? 'border-[var(--hud)] bg-[var(--hud-soft)]' : 'border-[var(--hud-line)] hover:bg-white/5'}`}
        >
          <div className="font-Orbitron text-sm text-white">{m.label}</div>
          <div className="text-xs text-white/60 mt-1">{m.description}</div>
        </button>
      ))}
    </div>
  );
}
