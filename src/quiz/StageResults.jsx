import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BADGES, STAGE_BY_ID, THEMES } from '../shared/stages.mjs';
import { CountUp } from '../components/hud/Hud';
import { sfx } from './sounds';

/** Pluie de confettis en canvas, déclenchée une fois. */
export function Confetti({ active }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!active || reduce) return undefined;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#00d0e3', '#edc314', '#ff5470', '#3ddc97', '#ffffff', '#b388ff'];
    const parts = Array.from({ length: 160 }, () => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 200,
      y: canvas.height * 0.35,
      vx: (Math.random() - 0.5) * 16,
      vy: -Math.random() * 16 - 4,
      s: Math.random() * 7 + 4,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      c: colors[Math.floor(Math.random() * colors.length)],
    }));
    let frame;
    let ticks = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of parts) {
        p.vy += 0.35;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      }
      ticks += 1;
      if (ticks < 240) frame = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [active, reduce]);
  return <canvas ref={ref} className="fixed inset-0 pointer-events-none z-[1150]" aria-hidden="true" />;
}

function Star({ filled, delay }) {
  return (
    <motion.span
      className="text-6xl sm:text-7xl inline-block"
      initial={{ scale: 0, rotate: -90, opacity: 0 }}
      animate={{ scale: [0, 1.35, 1], rotate: 0, opacity: 1 }}
      transition={{ delay, duration: 0.55 }}
      style={{ color: filled ? '#edc314' : 'rgba(255,255,255,0.18)', textShadow: filled ? '0 0 24px rgba(237,195,20,0.9)' : 'none' }}
      aria-hidden="true"
    >
      ★
    </motion.span>
  );
}

export default function StageResults({ result, run, onContinue, onReplay }) {
  const stage = STAGE_BY_ID.get(run.stage);
  const passed = result.stars >= 1;
  const [showDetails, setShowDetails] = useState(false);
  const next = result.unlockedNext ? STAGE_BY_ID.get(result.unlockedNext) : null;

  useEffect(() => {
    const timers = [];
    for (let i = 0; i < result.stars; i += 1) timers.push(setTimeout(() => sfx.star(i), 400 + i * 350));
    if (passed) timers.push(setTimeout(() => sfx.levelUp(), 400 + result.stars * 350));
    else sfx.wrong();
    return () => timers.forEach(clearTimeout);
  }, [result.stars, passed]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 text-center">
      <Confetti active={passed} />
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-Orbitron text-xs tracking-[0.3em] text-[var(--hud)] uppercase">
        {run.mode === 'evaluation' ? 'Évaluation terminée' : 'Palier terminé'} · {stage.name} · {stage.altitudeLabel}
      </motion.p>
      <motion.h2
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="font-Orbitron text-3xl sm:text-4xl text-white mt-2"
      >
        {result.stars === 3 ? 'Mission parfaite !' : passed ? 'Palier validé !' : 'Presque… réessaie !'}
      </motion.h2>

      <div className="flex justify-center gap-2 my-6">
        {[0, 1, 2].map((i) => (
          <Star key={i} filled={i < result.stars} delay={0.3 + i * 0.35} />
        ))}
      </div>

      <div className="font-Orbitron text-5xl text-white mb-1">
        {result.score}<span className="text-white/50 text-3xl"> / {result.total}</span>
      </div>
      <p className="text-white/70 text-sm mb-6">Il faut 3 bonnes réponses sur 5 pour valider le palier.</p>

      <div className="hud-panel text-left mb-6">
        <div className="hud-panel__head">
          <span>Points d'expérience</span>
          <span className="text-[var(--hud-gold)] text-base">
            +<CountUp value={result.xp} delay={900} /> XP
          </span>
        </div>
        <ul className="hud-panel__body !py-3 space-y-1">
          {result.breakdown.map((line, i) => (
            <motion.li
              key={line.label}
              className="flex justify-between text-sm"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.9 + i * 0.15 }}
            >
              <span>{line.label}</span>
              <span className="font-Orbitron text-[var(--hud-gold)]">+{line.xp}</span>
            </motion.li>
          ))}
        </ul>
      </div>

      {result.newBadges?.length > 0 && (
        <div className="mb-6">
          <p className="font-Orbitron text-sm text-[var(--hud)] mb-3">Nouveau badge !</p>
          <div className="flex flex-wrap justify-center gap-3">
            {result.newBadges.map((b, i) => (
              <motion.div
                key={b}
                className="badge-tile w-36"
                initial={{ scale: 0, rotate: 20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 1.4 + i * 0.25, type: 'spring' }}
              >
                <span className="text-4xl">{BADGES[b].icon}</span>
                <span className="font-Orbitron text-xs">{BADGES[b].label}</span>
                <span className="text-[0.65rem] text-white/60">{BADGES[b].description}</span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {next && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }} className="hud-panel mb-6 text-left">
          <div className="hud-panel__body flex items-center gap-4">
            <span className="text-4xl">{next.icon}</span>
            <div>
              <div className="font-Orbitron text-[var(--hud)] text-xs tracking-[0.2em] uppercase">Palier débloqué</div>
              <div className="font-Orbitron text-white">{next.name} · {next.altitudeLabel}</div>
              <div className="text-sm text-white/75">{next.info}</div>
            </div>
          </div>
        </motion.div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button type="button" className="hud-btn hud-btn--solid" onClick={onContinue}>
          {next ? '🚀 Décoller vers le palier suivant' : 'Retour à la carte'}
        </button>
        <button type="button" className="hud-btn" onClick={onReplay}>Rejouer ce palier</button>
        <button type="button" className="hud-btn hud-btn--ghost" onClick={() => setShowDetails((v) => !v)} aria-expanded={showDetails}>
          {showDetails ? 'Masquer la correction' : 'Voir la correction'}
        </button>
      </div>

      {showDetails && (
        <ol className="mt-6 space-y-3 text-left">
          {result.details.map((d, i) => (
            <li key={d.id} className={`hud-panel ${d.correct ? '' : 'border-[var(--hud-ko)]'}`}>
              <div className="hud-panel__body">
                <div className="flex items-start gap-2">
                  <span className={d.correct ? 'text-[var(--hud-ok)]' : 'text-[var(--hud-ko)]'}>{d.correct ? '✓' : '✗'}</span>
                  <div>
                    <p className="font-semibold">{i + 1}. {d.text}</p>
                    <p className="text-sm mt-1">
                      Bonne réponse : <strong className="text-[var(--hud-ok)]">{d.options[d.answer]}</strong>
                      {!d.correct && (
                        <> · ta réponse : <span className="text-[var(--hud-ko)]">{d.choice === null ? 'aucune' : d.options[d.choice]}</span></>
                      )}
                    </p>
                    <p className="text-sm text-white/70 mt-1">{d.explanation}</p>
                    <span className="text-[0.65rem]" style={{ color: THEMES[d.theme]?.color }}>{THEMES[d.theme]?.label}</span>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
