import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from '../api';
import { STAGE_BY_ID, THEMES, XP_RULES } from '../shared/stages.mjs';
import { sfx } from './sounds';

const KEYS = ['A', 'B', 'C', 'D'];

/**
 * Déroulé d'un palier : 5 questions.
 * - entraînement : correction immédiate (vert / rouge), explication, XP, combos, joker 50/50 ;
 * - évaluation : aucune correction avant la fin.
 */
export default function StageRun({ run, player, onFinish, onQuit, guestProgress }) {
  const stage = STAGE_BY_ID.get(run.stage);
  const evaluation = run.mode === 'evaluation';
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [combo, setCombo] = useState(0);
  const [xp, setXp] = useState(0);
  const [floats, setFloats] = useState([]);
  const [hidden, setHidden] = useState([]);
  const [jokers, setJokers] = useState(run.jokers ?? 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const shownAt = useRef(Date.now());
  const question = run.questions[index];
  const last = index === run.questions.length - 1;

  const advancing = useRef(false);

  useEffect(() => {
    shownAt.current = Date.now();
    advancing.current = false;
  }, [index]);

  const popXp = (amount, label) => {
    const id = Math.random();
    setFloats((f) => [...f, { id, amount, label }]);
    setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 1300);
  };

  const finish = useCallback(
    async (all) => {
      setBusy(true);
      setError('');
      try {
        const result = await api('/play/finish', { method: 'POST', body: { runToken: run.runToken, answers: all, guestProgress } });
        onFinish(result);
      } catch (err) {
        setError(err.message);
        setBusy(false);
        advancing.current = false;
      }
    },
    [run.runToken, guestProgress, onFinish]
  );

  const choose = async (choice) => {
    if (busy || feedback || hidden.includes(choice)) return;
    const ms = Date.now() - shownAt.current;
    setSelected(choice);
    if (evaluation) {
      sfx.click();
      const all = [...answers, { choice, ms }];
      setAnswers(all);
      setFeedback({ neutral: true });
      return;
    }
    setBusy(true);
    try {
      const check = await api('/play/check', { method: 'POST', body: { runToken: run.runToken, index, choice } });
      const all = [...answers, { choice, ms }];
      setAnswers(all);
      if (check.correct) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        let gained = XP_RULES.correct;
        if (ms < XP_RULES.quickMs) gained += XP_RULES.quickBonus;
        if (nextCombo >= XP_RULES.comboFrom) {
          gained += XP_RULES.comboBonus;
          sfx.combo();
        } else sfx.correct();
        setXp((v) => v + gained);
        popXp(gained, nextCombo >= XP_RULES.comboFrom ? `Combo x${nextCombo}` : ms < XP_RULES.quickMs ? 'Éclair !' : null);
      } else {
        setCombo(0);
        sfx.wrong();
        setShake(true);
        setTimeout(() => setShake(false), 450);
      }
      setFeedback(check);
    } catch (err) {
      setError(err.message);
      setSelected(null);
    } finally {
      setBusy(false);
    }
  };

  // Passage à la question suivante : l'état de correction est vidé dans le
  // même rendu, et un double déclenchement (clavier + bouton) est ignoré.
  const next = () => {
    if (advancing.current) return;
    advancing.current = true;
    if (last) {
      finish(answers);
      return;
    }
    setSelected(null);
    setFeedback(null);
    setHidden([]);
    setIndex((i) => i + 1);
  };

  const activateJoker = async () => {
    if (!jokers || hidden.length || feedback) return;
    try {
      const res = await api('/play/joker', { method: 'POST', body: { runToken: run.runToken, index } });
      setHidden(res.hide);
      setJokers(res.jokers);
      sfx.click();
    } catch (err) {
      setError(err.message);
    }
  };

  // Raccourcis clavier : 1-4 / A-D pour répondre, Entrée pour continuer.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT') return;
      const k = e.key.toUpperCase();
      const pos = ['1', '2', '3', '4'].indexOf(k) >= 0 ? ['1', '2', '3', '4'].indexOf(k) : KEYS.indexOf(k);
      if (!feedback && pos >= 0 && pos < question.options.length) choose(pos);
      if (feedback && e.key === 'Enter' && !busy) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const optionClass = (i) => {
    if (hidden.includes(i)) return 'quiz-option quiz-option--hidden';
    if (!feedback || feedback.neutral) return `quiz-option ${selected === i ? 'quiz-option--selected' : ''}`;
    if (i === feedback.answer) return 'quiz-option quiz-option--correct';
    if (i === selected) return 'quiz-option quiz-option--wrong';
    return 'quiz-option opacity-60';
  };

  return (
    <div className="max-w-2xl mx-auto px-4 pt-4 pb-48">
      <div className="flex items-center gap-3 mb-5">
        <button type="button" onClick={onQuit} className="text-2xl text-white/70 hover:text-white px-2" aria-label="Quitter le palier">
          ✕
        </button>
        <div className="flex-1 flex gap-1.5" aria-label={`Question ${index + 1} sur ${run.questions.length}`}>
          {run.questions.map((_, i) => (
            <div key={i} className="h-3 flex-1 rounded-full bg-white/15 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: i < answers.length ? (evaluation ? 'var(--hud)' : 'linear-gradient(90deg,#3ddc97,#b6ffdf)') : 'transparent' }}
                initial={{ width: 0 }}
                animate={{ width: i < answers.length ? '100%' : 0 }}
                transition={{ type: 'spring', stiffness: 120, damping: 16 }}
              />
            </div>
          ))}
        </div>
        {!evaluation && (
          <div className="relative font-Orbitron text-sm text-[var(--hud-gold)] min-w-[64px] text-right" aria-live="polite">
            {xp} XP
            <AnimatePresence>
              {floats.map((f) => (
                <motion.span
                  key={f.id}
                  className="xp-float right-0 -top-2 whitespace-nowrap"
                  initial={{ opacity: 0, y: 0, scale: 0.6 }}
                  animate={{ opacity: 1, y: -34, scale: 1.1 }}
                  exit={{ opacity: 0, y: -50 }}
                  transition={{ duration: 0.8 }}
                >
                  +{f.amount} {f.label}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
        <span className="hud-chip">{stage.icon} {stage.name} · {stage.altitudeLabel}</span>
        <span className="hud-chip" style={{ color: THEMES[question.theme]?.color, borderColor: THEMES[question.theme]?.color }}>
          {THEMES[question.theme]?.label}
        </span>
        {evaluation && <span className="hud-chip !text-[var(--hud-gold)] !border-[var(--hud-gold)]">Évaluation · pas de correction avant la fin</span>}
        <AnimatePresence>
          {combo >= 2 && !evaluation && (
            <motion.span
              key={combo}
              initial={{ scale: 0.4, rotate: -12 }}
              animate={{ scale: 1, rotate: 0 }}
              className="hud-chip !text-orange-300 !border-orange-300"
            >
              🔥 Combo x{combo}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -60 }}
          transition={{ type: 'spring', stiffness: 140, damping: 20 }}
        >
          <motion.h2 animate={shake ? { x: [0, -10, 10, -6, 6, 0] } : {}} transition={{ duration: 0.4 }} className="text-xl sm:text-2xl font-bold text-white leading-snug mb-6">
            {question.text}
          </motion.h2>
          <div className="flex flex-col gap-3" role="group" aria-label="Propositions">
            {question.options.map((option, i) => (
              <motion.button
                key={option}
                type="button"
                className={optionClass(i)}
                onClick={() => choose(i)}
                disabled={Boolean(feedback) || busy || hidden.includes(i)}
                initial={{ opacity: 0, y: 12 }}
                animate={
                  feedback && !feedback.neutral && i === feedback.answer
                    ? { opacity: 1, y: 0, scale: [1, 1.04, 1] }
                    : { opacity: hidden.includes(i) ? 0.15 : 1, y: 0 }
                }
                transition={{ delay: feedback ? 0 : i * 0.05 }}
              >
                <span className="quiz-option__key">{KEYS[i]}</span>
                <span>{option}</span>
                {feedback && !feedback.neutral && i === feedback.answer && <span className="ml-auto text-xl">✓</span>}
                {feedback && !feedback.neutral && i === selected && i !== feedback.answer && <span className="ml-auto text-xl">✗</span>}
              </motion.button>
            ))}
          </div>
          {!evaluation && !player.guest && (
            <div className="mt-5 flex justify-end">
              <button type="button" className="hud-btn hud-btn--sm hud-btn--gold" disabled={!jokers || hidden.length > 0 || Boolean(feedback)} onClick={activateJoker}>
                🃏 Joker 50/50 ({jokers})
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {error && <p className="mt-4 text-[var(--hud-ko)]" role="alert">{error}</p>}

      <AnimatePresence>
        {feedback && (
          <motion.div
            className={`quiz-feedback ${feedback.neutral ? 'quiz-feedback--neutral' : feedback.correct ? 'quiz-feedback--ok' : 'quiz-feedback--ko'}`}
            initial={{ y: 140 }}
            animate={{ y: 0 }}
            exit={{ y: 140 }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            role="status"
          >
            <div className="max-w-2xl mx-auto flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1">
                {feedback.neutral ? (
                  <p className="font-Orbitron text-[var(--hud)]">Réponse enregistrée.</p>
                ) : feedback.correct ? (
                  <p className="font-Orbitron text-xl text-[var(--hud-ok)]">{['Excellent !', 'Bravo !', 'Parfait !', 'Bien joué !'][index % 4]}</p>
                ) : (
                  <p className="font-Orbitron text-lg text-[var(--hud-ko)]">Bonne réponse : {question.options[feedback.answer]}</p>
                )}
                {feedback.explanation && <p className="text-sm text-white/85 mt-1">{feedback.explanation}</p>}
              </div>
              <button type="button" className={`hud-btn hud-btn--solid sm:min-w-[180px] ${busy ? 'opacity-70' : ''}`} onClick={next} disabled={busy} autoFocus>
                {busy ? 'Transmission…' : last ? 'Voir le résultat' : 'Continuer'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
