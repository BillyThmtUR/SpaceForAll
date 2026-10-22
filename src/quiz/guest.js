import { STAGES } from '../shared/stages.mjs';

// Progression d'un visiteur en « mode libre » : rien n'est envoyé à la
// base, tout reste dans ce navigateur.

const KEY = 'sfa_guest_v1';

export const emptyGuest = (level = 'college') => ({
  level,
  xp: 0,
  stages: {},
  badges: [],
  fichesRead: [],
  jokers: 0,
  bestCombo: 0,
  byTheme: {},
});

export function loadGuest() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    return raw && typeof raw === 'object' ? { ...emptyGuest(raw.level), ...raw } : null;
  } catch {
    return null;
  }
}

export function saveGuest(guest) {
  try {
    if (guest) localStorage.setItem(KEY, JSON.stringify(guest));
    else localStorage.removeItem(KEY);
  } catch {
    // Navigation privée ou stockage bloqué : la progression dure le temps de la visite.
  }
}

export const guestCurrentStage = (guest) => {
  let index = 0;
  while (index < STAGES.length - 1 && (guest.stages[STAGES[index].id]?.stars ?? 0) >= 1) index += 1;
  return index;
};

/** Applique le résultat d'une partie (calculé par le serveur) à la progression locale. */
export function applyGuestResult(guest, result) {
  const byTheme = { ...guest.byTheme };
  for (const d of result.details) {
    const t = { ...(byTheme[d.theme] ?? { correct: 0, total: 0 }) };
    t.total += 1;
    if (d.correct) t.correct += 1;
    byTheme[d.theme] = t;
  }
  const p = result.progress ?? {};
  return {
    ...guest,
    xp: guest.xp + result.xp,
    stages: p.stages && !Array.isArray(p.stages) ? p.stages : guest.stages,
    badges: Array.isArray(p.badges) ? p.badges : guest.badges,
    bestCombo: Math.max(guest.bestCombo, result.bestCombo ?? 0),
    byTheme,
  };
}

/** Le visiteur est présenté comme un élève pour l'interface. */
export const guestAsPlayer = (guest) => ({
  id: 'guest',
  guest: true,
  name: 'Explorateur libre',
  xp: guest.xp,
  streak: 0,
  jokers: 0,
  badges: guest.badges,
  fichesRead: guest.fichesRead,
  stages: guest.stages,
  currentStage: guestCurrentStage(guest),
  class: { mode: 'former', modes: ['training'] },
  school: { level: guest.level, levelLabel: guest.level === 'lycee' ? 'Lycée' : 'Collège' },
});
