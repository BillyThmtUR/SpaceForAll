import crypto from "node:crypto";
import { BADGES, QUESTIONS_PER_RUN, STAGES, STAGE_BY_ID, XP_RULES, starsFor } from "../../src/shared/stages.mjs";
import { QUESTION_BY_ID, poolFor } from "./questions.mjs";

// =====================================================================
// Règles du jeu, sans accès réseau : tirage des questions, correction,
// XP, étoiles, badges, série de jours. Tout est recalculé ici : le
// navigateur n'envoie que les choix de l'élève.
// =====================================================================

export const emptyProgress = () => ({ stages: {}, badges: [], fichesRead: [], jokers: 0, bestCombo: 0 });

/** Progression lue en base -> forme sûre (champs manquants, valeurs PHP `[]`). */
export function normalizeProgress(raw) {
  const p = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const stages = p.stages && typeof p.stages === "object" && !Array.isArray(p.stages) ? p.stages : {};
  return {
    stages: Object.fromEntries(Object.entries(stages).filter(([id]) => STAGE_BY_ID.has(id))),
    badges: Array.isArray(p.badges) ? p.badges.filter((b) => b in BADGES) : [],
    fichesRead: Array.isArray(p.fichesRead) ? p.fichesRead.filter((id) => STAGE_BY_ID.has(id)) : [],
    jokers: Math.max(0, Math.min(XP_RULES.maxJokers, Number(p.jokers) || 0)),
    bestCombo: Math.max(0, Number(p.bestCombo) || 0),
  };
}

export const isUnlocked = (progress, stageId) => {
  const stage = STAGE_BY_ID.get(stageId);
  if (!stage) return false;
  if (stage.index === 0) return true;
  return (progress.stages[STAGES[stage.index - 1].id]?.stars ?? 0) >= 1;
};

/** Index du palier le plus haut débloqué (position de la fusée). */
export const currentStageIndex = (progress) => {
  let index = 0;
  while (index < STAGES.length - 1 && isUnlocked(progress, STAGES[index + 1].id)) index += 1;
  return index;
};

const shuffle = (items) => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/**
 * Tire les questions d'une partie. Le `payload` (signé par l'API) garde
 * les identifiants et l'ordre des propositions affichées : la bonne
 * réponse n'est jamais envoyée au navigateur avant correction.
 */
export function buildRun({ runId, stageId, level, mode, studentUid }) {
  const picked = shuffle(poolFor(stageId, level)).slice(0, QUESTIONS_PER_RUN);
  const perms = picked.map((q) => shuffle(q.options.map((_, i) => i)));
  return {
    payload: { id: runId, sub: studentUid ?? "guest", st: stageId, m: mode, lv: level, q: picked.map((q) => q.id), p: perms, t: Date.now() },
    questions: picked.map((q, i) => ({
      id: q.id,
      text: q.text,
      theme: q.theme,
      options: perms[i].map((original) => q.options[original]),
    })),
  };
}

/** Correction d'une question affichée : index de la bonne proposition à l'écran. */
export function reveal(payload, index) {
  const question = QUESTION_BY_ID.get(payload.q[index]);
  if (!question) return null;
  return { answer: payload.p[index].indexOf(0), explanation: question.x, theme: question.theme };
}

/** Deux mauvaises propositions à masquer (joker 50/50). */
export function fiftyFifty(payload, index) {
  const perm = payload.p[index];
  if (!perm) return [];
  return shuffle(perm.map((original, shown) => ({ original, shown })).filter((o) => o.original !== 0))
    .slice(0, 2)
    .map((o) => o.shown);
}

/** Jour calendaire (AAAA-MM-JJ) dans le fuseau de l'établissement. */
export const dayKey = (date, timeZone = "Europe/Paris") =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

const previousDay = (key) => {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

/**
 * Corrige une partie et calcule la nouvelle progression.
 * `answers` : [{ choice: index affiché | null, ms: durée }], dans l'ordre.
 */
export function scoreRun({ payload, answers, student, now = new Date(), timeZone }) {
  const evaluation = payload.m === "evaluation";
  const details = payload.q.map((id, i) => {
    const question = QUESTION_BY_ID.get(id);
    const choice = Number.isInteger(answers?.[i]?.choice) ? answers[i].choice : null;
    const ms = Math.max(0, Math.min(10 * 60 * 1000, Number(answers?.[i]?.ms) || 0));
    const answer = payload.p[i].indexOf(0);
    return {
      id,
      theme: question?.theme ?? "univers",
      text: question?.text ?? "",
      options: payload.p[i].map((original) => question?.options[original] ?? ""),
      choice,
      answer,
      correct: choice === answer,
      explanation: question?.x ?? "",
      ms,
    };
  });

  const score = details.filter((d) => d.correct).length;
  const total = details.length;
  const stars = starsFor(score, total);

  // ----------------------------------------------------------------- XP
  const breakdown = [];
  const add = (label, xp) => xp > 0 && breakdown.push({ label, xp });
  add(`${score} bonne${score > 1 ? "s" : ""} réponse${score > 1 ? "s" : ""}`, score * (evaluation ? XP_RULES.correctEvaluation : XP_RULES.correct));

  let combo = 0;
  let bestCombo = 0;
  let comboXp = 0;
  let quickXp = 0;
  for (const d of details) {
    combo = d.correct ? combo + 1 : 0;
    bestCombo = Math.max(bestCombo, combo);
    if (combo >= XP_RULES.comboFrom) comboXp += XP_RULES.comboBonus;
    if (!evaluation && d.correct && d.ms > 0 && d.ms < XP_RULES.quickMs) quickXp += XP_RULES.quickBonus;
  }
  add(`Combo x${bestCombo}`, comboXp);
  add("Réponses éclair", quickXp);
  if (score === total && total > 0) add("Sans faute", XP_RULES.perfect);

  const progress = normalizeProgress(student?.progress);
  const previous = progress.stages[payload.st] ?? {};
  const firstClear = stars >= 1 && !(previous.stars >= 1);
  if (firstClear) add("Nouveau palier franchi", XP_RULES.firstClear);

  // ------------------------------------------------- série de jours
  let streak = student?.streak ?? 0;
  const today = dayKey(now, timeZone);
  if (student) {
    if (student.lastActiveOn !== today) {
      streak = student.lastActiveOn === previousDay(today) ? streak + 1 : 1;
      if (streak >= 2) add(`Série de ${streak} jours`, XP_RULES.streakPerDay * Math.min(streak, XP_RULES.streakCap));
    }
  }

  const xp = breakdown.reduce((sum, b) => sum + b.xp, 0);

  // ------------------------------------------------- progression
  const entry = {
    best: Math.max(previous.best ?? 0, score),
    total,
    stars: Math.max(previous.stars ?? 0, stars),
    runs: (previous.runs ?? 0) + 1,
    firstClearAt: previous.firstClearAt ?? (stars >= 1 ? now.toISOString() : null),
  };
  if (evaluation) {
    entry.eval = previous.eval ?? { score, total, at: now.toISOString() };
    entry.evalBest = Math.max(previous.evalBest ?? 0, score);
  } else if (previous.eval) {
    entry.eval = previous.eval;
    entry.evalBest = previous.evalBest;
  }
  progress.stages[payload.st] = entry;
  progress.bestCombo = Math.max(progress.bestCombo, bestCombo);
  if (stars === 3 && (previous.stars ?? 0) < 3) progress.jokers = Math.min(XP_RULES.maxJokers, progress.jokers + 1);

  const newBadges = awardBadges(progress, { stars, bestCombo, streak, stageId: payload.st });

  return {
    details,
    score,
    total,
    stars,
    firstClear,
    xp,
    breakdown,
    bestCombo,
    streak,
    today,
    newBadges,
    progress,
    unlockedNext: firstClear && STAGE_BY_ID.get(payload.st).index < STAGES.length - 1 ? STAGES[STAGE_BY_ID.get(payload.st).index + 1].id : null,
  };
}

/** Ajoute les badges gagnés à `progress` et renvoie les nouveaux. */
export function awardBadges(progress, { stars = 0, bestCombo = 0, streak = 0, stageId = null } = {}) {
  const earned = new Set(progress.badges);
  const cleared = (id) => (progress.stages[id]?.stars ?? 0) >= 1;
  const checks = {
    first_launch: STAGES.some((s) => cleared(s.id)),
    perfect: stars === 3 || Object.values(progress.stages).some((s) => s.stars === 3),
    combo5: bestCombo >= 5 || progress.bestCombo >= 5,
    karman: cleared("karman"),
    iss: cleared("iss"),
    moon: cleared("moon"),
    mars: cleared("mars"),
    streak3: streak >= 3,
    curious: progress.fichesRead.length >= 5,
    constellation: STAGES.every((s) => progress.stages[s.id]?.stars === 3),
  };
  const fresh = [];
  for (const [badge, ok] of Object.entries(checks)) {
    if (ok && !earned.has(badge)) {
      earned.add(badge);
      fresh.push(badge);
    }
  }
  void stageId;
  progress.badges = [...earned];
  return fresh;
}

// =====================================================================
// Statistiques : taux de réussite par thématique, par palier, par question.
// =====================================================================
export function themeStats(attempts) {
  const byTheme = {};
  for (const attempt of attempts) {
    for (const a of attempt.answers) {
      const t = (byTheme[a.t] ??= { correct: 0, total: 0 });
      t.total += 1;
      if (a.c) t.correct += 1;
    }
  }
  return byTheme;
}

/** Points forts / points faibles : thématiques triées par taux de réussite (≥ 3 réponses). */
export function strengthsAndWeaknesses(byTheme) {
  const rated = Object.entries(byTheme)
    .filter(([, v]) => v.total >= 3)
    .map(([theme, v]) => ({ theme, rate: v.correct / v.total, total: v.total }))
    .sort((a, b) => b.rate - a.rate);
  return {
    strengths: rated.filter((r) => r.rate >= 0.7).slice(0, 3),
    weaknesses: rated.filter((r) => r.rate < 0.6).reverse().slice(0, 3),
  };
}
