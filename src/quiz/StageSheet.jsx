import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { THEMES } from '../shared/stages.mjs';

export function Modal({ onClose, children, label, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);
  return (
    <motion.div
      className="fixed inset-0 z-[1100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`hud-panel w-full ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'} max-h-[90vh] overflow-y-auto`}
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={onClose} className="absolute right-3 top-2 text-2xl text-white/70 hover:text-white z-10" aria-label="Fermer">
          ✕
        </button>
        {children}
      </motion.div>
    </motion.div>
  );
}

/** Fiche de cours d'un palier, adaptée au niveau (collège / lycée). */
export function Fiche({ stage, level }) {
  const fiche = stage.fiche[level] ?? stage.fiche.college;
  return (
    <div>
      <p className="leading-relaxed text-white/90 mb-4">{fiche.intro}</p>
      <ul className="space-y-2 mb-4">
        {fiche.points.map((point, i) => (
          <motion.li key={point} className="flex gap-3" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.08 }}>
            <span className="text-[var(--hud)] font-Orbitron text-xs mt-1">0{i + 1}</span>
            <span>{point}</span>
          </motion.li>
        ))}
      </ul>
      <div className="border-l-2 border-[var(--hud-gold)] pl-3 py-2 bg-[rgba(237,195,20,0.08)]">
        <div className="font-Orbitron text-xs text-[var(--hud-gold)] tracking-[0.2em] uppercase mb-1">Le savais-tu ?</div>
        <p className="text-sm">{fiche.fact}</p>
      </div>
    </div>
  );
}

/** Fenêtre d'un palier : informations, fiche, entraînement, évaluation. */
export default function StageSheet({ stage, player, onClose, onStart, onReadFiche }) {
  const [tab, setTab] = useState('brief');
  const progress = player.stages[stage.id] ?? {};
  const modes = player.class?.modes ?? ['training'];
  const fichesAllowed = player.class?.mode !== 'evaluer';
  const ficheRead = player.fichesRead?.includes(stage.id);
  const level = player.school?.level ?? 'college';

  const openFiche = () => {
    setTab('fiche');
    if (!ficheRead) onReadFiche(stage);
  };

  return (
    <Modal onClose={onClose} label={stage.name}>
      <div className="hud-panel__head pr-10">
        <span className="flex items-center gap-2">
          <span className="hud-dot" /> Palier {stage.index + 1} · {stage.altitudeLabel}
        </span>
      </div>
      <div className="hud-panel__body">
        <div className="flex items-center gap-4 mb-4">
          <span className="text-5xl" aria-hidden="true">{stage.icon}</span>
          <div>
            <h2 className="font-Orbitron text-2xl text-white">{stage.name}</h2>
            <div className="text-sm text-white/70">{stage.zone}</div>
            <span className="hud-chip mt-1" style={{ color: THEMES[stage.theme].color, borderColor: THEMES[stage.theme].color }}>
              {THEMES[stage.theme].label}
            </span>
          </div>
        </div>

        {fichesAllowed && (
          <div className="grid grid-cols-2 gap-2 mb-4" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'brief'} onClick={() => setTab('brief')} className={`py-2 text-sm border ${tab === 'brief' ? 'bg-[var(--hud)] text-[var(--hud-dark)] border-[var(--hud)]' : 'border-[var(--hud-line)]'}`}>
              Briefing
            </button>
            <button type="button" role="tab" aria-selected={tab === 'fiche'} onClick={openFiche} className={`py-2 text-sm border ${tab === 'fiche' ? 'bg-[var(--hud)] text-[var(--hud-dark)] border-[var(--hud)]' : 'border-[var(--hud-line)]'}`}>
              📚 Fiche de cours {!ficheRead && <span className="text-[var(--hud-gold)]">+5 XP</span>}
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {tab === 'brief' ? (
              <div>
                <p className="text-white/90 leading-relaxed mb-4">{stage.info}</p>
                <div className="grid grid-cols-3 gap-2 text-center mb-2">
                  <div className="hud-stat !border-l-0 !text-center">
                    <div className="hud-stat__label">Étoiles</div>
                    <div className="text-[var(--hud-gold)] text-lg">{'★'.repeat(progress.stars ?? 0)}{'☆'.repeat(3 - (progress.stars ?? 0))}</div>
                  </div>
                  <div className="hud-stat !border-l-0 !text-center">
                    <div className="hud-stat__label">Record</div>
                    <div className="hud-stat__value">{progress.best ?? 0}/5</div>
                  </div>
                  <div className="hud-stat !border-l-0 !text-center">
                    <div className="hud-stat__label">Parties</div>
                    <div className="hud-stat__value">{progress.runs ?? 0}</div>
                  </div>
                </div>
                {progress.eval && (
                  <p className="text-sm text-[var(--hud-gold)] mt-2">
                    Note d'évaluation enregistrée : {progress.eval.score}/{progress.eval.total}
                  </p>
                )}
              </div>
            ) : (
              <Fiche stage={stage} level={level} />
            )}
          </motion.div>
        </AnimatePresence>

        <div className="flex flex-col gap-2 mt-6">
          {modes.includes('training') && (
            <button type="button" className="hud-btn hud-btn--solid" onClick={() => onStart(stage, 'training')}>
              🚀 {progress.stars ? "S'entraîner à nouveau" : "S'entraîner"} · 5 questions
            </button>
          )}
          {modes.includes('evaluation') && (
            <button type="button" className="hud-btn hud-btn--gold" onClick={() => onStart(stage, 'evaluation')}>
              📝 {progress.eval ? "Repasser l'évaluation (la 1re note reste)" : "Passer l'évaluation notée"}
            </button>
          )}
          {!fichesAllowed && <p className="text-xs text-white/60">Mode évaluation : les fiches de cours sont masquées par ton enseignant.</p>}
        </div>
      </div>
    </Modal>
  );
}
