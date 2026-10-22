import { BADGES, LEVELS, MODES, STAGES, STAGE_BY_ID, THEMES, XP_RULES, rankFor } from "../../src/shared/stages.mjs";
import { AtelierDbError } from "./atelierdb.mjs";
import {
  awardBadges,
  buildRun,
  currentStageIndex,
  dayKey,
  emptyProgress,
  fiftyFifty,
  isUnlocked,
  normalizeProgress,
  reveal,
  scoreRun,
  strengthsAndWeaknesses,
  themeStats,
} from "./game.mjs";
import { QUESTION_BY_ID } from "./questions.mjs";
import { ConflictError } from "./repository.mjs";
import {
  createRateLimiter,
  fingerprint,
  generateJoinCode,
  generateLinkToken,
  generatePassword,
  generateResumeCode,
  generateRunId,
  hashPassword,
  safeEqual,
  signToken,
  verifyPassword,
  verifyToken,
} from "./security.mjs";

// =====================================================================
// API de SpaceForAll.
//
//   /api/play/*   élèves (code de classe ou code de reprise) et visiteurs
//                 libres : parties, correction, XP, classement
//   /api/ecole/*  enseignants d'un établissement : classes, modes
//                 (former / former + évaluer / évaluer), statistiques
//   /api/super/*  super administrateur : établissements, accès, statistiques
// =====================================================================

const SUPER_COOKIE = "sfa_super";
const SCHOOL_COOKIE = "sfa_ecole";
const STUDENT_COOKIE = "sfa_eleve";
const SESSION_TTL = 8 * 60 * 60; // 8 h
const STUDENT_TTL = 180 * 24 * 60 * 60; // une année scolaire
const RUN_TTL = 2 * 60 * 60;
const MAX_BODY = 64 * 1024;
const LOGIN_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{2,39}$/;
const FIRST_NAME_PATTERN = /^\p{L}[\p{L}' -]{0,19}$/u;
const MODES_FOR_CLASS = { former: ["training"], former_evaluer: ["training", "evaluation"], evaluer: ["evaluation"] };

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const json = (status, body, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

function parseCookies(header) {
  const cookies = {};
  for (const part of String(header ?? "").split(";")) {
    const index = part.indexOf("=");
    if (index > 0) cookies[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return cookies;
}

async function readJson(request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY) throw new HttpError(413, "Requête trop volumineuse.");
  if (!raw) return {};
  try {
    const body = JSON.parse(raw);
    return body && typeof body === "object" ? body : {};
  } catch {
    throw new HttpError(400, "Corps de requête invalide.");
  }
}

function sameHost(origin, host) {
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

const str = (value, max = 200) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export function slugify(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

const percent = (correct, total) => (total ? Math.round((correct / total) * 100) : null);

// ---------------------------------------------------------------------
// Mise en forme
// ---------------------------------------------------------------------
function schoolView(s) {
  return { id: s.uid, name: s.name, city: s.city, level: s.level, levelLabel: LEVELS[s.level], loginId: s.loginId, isActive: s.isActive };
}

function classView(c) {
  return { id: c.uid, name: c.name, grade: c.grade, mode: c.mode, modeLabel: MODES[c.mode]?.label ?? c.mode, joinCode: c.joinCode, isActive: c.isActive, createdAt: c.createdAt };
}

function studentView(student, cls, school) {
  const progress = normalizeProgress(student.progress);
  return {
    id: student.uid,
    name: student.displayName,
    resumeCode: student.resumeCode,
    xp: student.xp,
    rank: rankFor(student.xp),
    streak: student.streak,
    lastActiveOn: student.lastActiveOn,
    jokers: progress.jokers,
    badges: progress.badges,
    fichesRead: progress.fichesRead,
    bestCombo: progress.bestCombo,
    stages: progress.stages,
    currentStage: currentStageIndex(progress),
    class: cls ? { id: cls.uid, name: cls.name, grade: cls.grade, mode: cls.mode, modes: MODES_FOR_CLASS[cls.mode] ?? ["training"] } : null,
    school: school ? { name: school.name, level: school.level, levelLabel: LEVELS[school.level] } : null,
  };
}

/** Résumé d'un élève pour l'enseignant : progression, notes d'évaluation, thématiques. */
function studentReport(student, attempts) {
  const progress = normalizeProgress(student.progress);
  const byTheme = themeStats(attempts);
  const correct = Object.values(byTheme).reduce((s, t) => s + t.correct, 0);
  const total = Object.values(byTheme).reduce((s, t) => s + t.total, 0);
  const evaluations = {};
  for (const stage of STAGES) {
    const firstEval = attempts
      .filter((a) => a.stage === stage.id && a.mode === "evaluation")
      .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))[0];
    if (firstEval) evaluations[stage.id] = { score: firstEval.score, total: firstEval.total, at: firstEval.createdAt };
  }
  const last = attempts.reduce((max, a) => (String(a.createdAt) > String(max ?? "") ? a.createdAt : max), null);
  return {
    id: student.uid,
    name: student.displayName,
    resumeCode: student.resumeCode,
    xp: student.xp,
    rank: rankFor(student.xp).label,
    streak: student.streak,
    badges: progress.badges,
    currentStage: currentStageIndex(progress),
    stagesCleared: STAGES.filter((s) => (progress.stages[s.id]?.stars ?? 0) >= 1).length,
    stars: Object.values(progress.stages).reduce((s, v) => s + (v.stars ?? 0), 0),
    stageStars: Object.fromEntries(Object.entries(progress.stages).map(([id, v]) => [id, v.stars ?? 0])),
    successRate: percent(correct, total),
    answered: total,
    byTheme,
    ...strengthsAndWeaknesses(byTheme),
    evaluations,
    attempts: attempts.length,
    fichesRead: progress.fichesRead.length,
    lastActivityAt: last,
  };
}

/** Rapport d'une classe : élèves, thématiques, paliers, activité. */
function classReport(cls, students, attempts) {
  const byStudent = new Map(students.map((s) => [s.uid, []]));
  for (const a of attempts) byStudent.get(a.studentUid)?.push(a);
  const reports = students.map((s) => studentReport(s, byStudent.get(s.uid) ?? [])).sort((a, b) => b.xp - a.xp);
  const byTheme = themeStats(attempts);
  const stages = STAGES.map((stage) => {
    const evals = reports.map((r) => r.evaluations[stage.id]).filter(Boolean);
    return {
      id: stage.id,
      name: stage.name,
      altitude: stage.altitudeLabel,
      cleared: reports.filter((r) => (r.stageStars[stage.id] ?? 0) >= 1).length,
      evaluated: evals.length,
      evalAverage: evals.length ? Math.round((evals.reduce((s, e) => s + e.score / e.total, 0) / evals.length) * 100) : null,
    };
  });
  const correct = Object.values(byTheme).reduce((s, t) => s + t.correct, 0);
  const total = Object.values(byTheme).reduce((s, t) => s + t.total, 0);
  return {
    class: classView(cls),
    students: reports,
    byTheme,
    ...strengthsAndWeaknesses(byTheme),
    stages,
    totals: {
      students: students.length,
      xp: students.reduce((s, st) => s + st.xp, 0),
      averageXp: students.length ? Math.round(students.reduce((s, st) => s + st.xp, 0) / students.length) : 0,
      attempts: attempts.length,
      successRate: percent(correct, total),
    },
    activity: activityByDay(attempts, 30),
  };
}

function activityByDay(attempts, days) {
  const counts = new Map();
  const now = Date.now();
  for (let i = days - 1; i >= 0; i -= 1) counts.set(new Date(now - i * 86400000).toISOString().slice(0, 10), 0);
  for (const a of attempts) {
    const key = String(a.createdAt ?? "").slice(0, 10);
    if (counts.has(key)) counts.set(key, counts.get(key) + 1);
  }
  return [...counts].map(([day, count]) => ({ day, count }));
}

function questionStats(attempts, limit = 12) {
  const byQuestion = new Map();
  for (const a of attempts) {
    for (const answer of a.answers) {
      const q = byQuestion.get(answer.q) ?? { correct: 0, total: 0 };
      q.total += 1;
      if (answer.c) q.correct += 1;
      byQuestion.set(answer.q, q);
    }
  }
  return [...byQuestion]
    .filter(([, v]) => v.total >= 3)
    .map(([id, v]) => {
      const q = QUESTION_BY_ID.get(id);
      return { id, text: q?.text ?? id, stage: q?.stage, theme: q?.theme, level: q?.level, rate: percent(v.correct, v.total), total: v.total };
    })
    .sort((a, b) => a.rate - b.rate)
    .slice(0, limit);
}

// ---------------------------------------------------------------------
// Application
// ---------------------------------------------------------------------
export function createApp({ repo, config }) {
  const { sessionSecret, superAdminEmail, superAdminPasswordHash, cookieSecure = true, timeZone = "Europe/Paris" } = config;
  if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error("SESSION_SECRET manquant ou trop court (32 caractères minimum).");
  }
  const loginLimiter = createRateLimiter({ max: 8, windowMs: 15 * 60 * 1000 });
  // Une classe entière partage souvent la même adresse IP : on ne compte que les échecs.
  const codeLimiter = createRateLimiter({ max: 30, windowMs: 15 * 60 * 1000 });

  const cookie = (name, value, maxAge) =>
    [`${name}=${encodeURIComponent(value)}`, "Path=/api", "HttpOnly", "SameSite=Strict", `Max-Age=${maxAge}`, cookieSecure ? "Secure" : null]
      .filter(Boolean)
      .join("; ");

  const superVersion = () => fingerprint(`${superAdminEmail}|${superAdminPasswordHash}`);
  const schoolVersion = (s) => fingerprint(`${s.credentialsVersion}|${s.adminToken}`);
  const studentVersion = (s) => fingerprint(`${s.credentialsVersion}|${s.resumeCode}`);

  function limited(limiter, key) {
    const wait = limiter.check(key);
    if (wait) throw new HttpError(429, `Trop de tentatives. Réessayez dans ${Math.ceil(wait / 60)} min.`);
  }

  // ------------------------------------------------------- authentification
  function requireSuper(request) {
    const payload = verifyToken(parseCookies(request.headers.get("cookie"))[SUPER_COOKIE], sessionSecret);
    if (!payload || payload.role !== "super" || payload.v !== superVersion()) {
      throw new HttpError(401, "Session super administrateur expirée.");
    }
  }

  async function requireSchool(request) {
    const payload = verifyToken(parseCookies(request.headers.get("cookie"))[SCHOOL_COOKIE], sessionSecret);
    if (!payload || payload.role !== "ecole") throw new HttpError(401, "Session expirée, reconnectez-vous.");
    const school = await repo.findSchool(payload.sub);
    if (!school || !school.isActive || payload.v !== schoolVersion(school)) {
      throw new HttpError(401, "Session expirée, reconnectez-vous.");
    }
    return school;
  }

  /** Élève connecté (ou null), avec sa classe et son établissement actifs. */
  async function currentStudent(request) {
    const payload = verifyToken(parseCookies(request.headers.get("cookie"))[STUDENT_COOKIE], sessionSecret);
    if (!payload || payload.role !== "eleve") return null;
    const student = await repo.findStudent(payload.sub);
    if (!student || payload.v !== studentVersion(student)) return null;
    const [cls, school] = await Promise.all([repo.findClass(student.classUid), repo.findSchool(student.schoolUid)]);
    if (!cls || !cls.isActive || !school || !school.isActive) return null;
    return { student, cls, school };
  }

  async function requireStudent(request) {
    const session = await currentStudent(request);
    if (!session) throw new HttpError(401, "Session élève expirée : entre ton code de reprise.");
    return session;
  }

  const studentCookie = (student) =>
    cookie(STUDENT_COOKIE, signToken({ role: "eleve", sub: student.uid, v: studentVersion(student) }, sessionSecret, STUDENT_TTL), STUDENT_TTL);

  async function freshCode(generate, exists) {
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const code = generate();
      if (!(await exists(code))) return code;
    }
    throw new HttpError(500, "Impossible de générer un code unique.");
  }

  const freshJoinCode = () => freshCode(generateJoinCode, repo.findClassByCode);
  const freshResumeCode = () => freshCode(generateResumeCode, repo.findStudentByResumeCode);

  async function schoolForSuper(uid) {
    const school = await repo.findSchool(uid);
    if (!school) throw new HttpError(404, "Établissement introuvable.");
    return school;
  }

  async function classOfSchool(school, uid) {
    const cls = await repo.findClass(uid);
    if (!cls || cls.schoolUid !== school.uid) throw new HttpError(404, "Classe introuvable.");
    return cls;
  }

  async function studentOfSchool(school, uid) {
    const student = await repo.findStudent(uid);
    if (!student || student.schoolUid !== school.uid) throw new HttpError(404, "Élève introuvable.");
    return student;
  }

  async function guard(promise, message = "Cette valeur est déjà utilisée.") {
    try {
      const result = await promise;
      if (!result) throw new HttpError(404, "Élément introuvable.");
      return result;
    } catch (error) {
      if (error instanceof ConflictError) throw new HttpError(409, message);
      throw error;
    }
  }

  function readRun(token) {
    const payload = verifyToken(token, sessionSecret);
    if (!payload || payload.role !== "run" || !STAGE_BY_ID.has(payload.st)) {
      throw new HttpError(400, "Partie expirée : relance le palier.");
    }
    return payload;
  }

  function validName(body) {
    const firstName = str(body.firstName, 20).replace(/\s+/g, " ");
    const initial = str(body.lastInitial, 2).replace(/\.$/, "").toUpperCase();
    if (!FIRST_NAME_PATTERN.test(firstName)) throw new HttpError(400, "Prénom invalide (lettres uniquement, 20 caractères maximum).");
    if (!/^\p{L}$/u.test(initial)) throw new HttpError(400, "Indique seulement l'initiale de ton nom (une lettre).");
    return `${firstName.charAt(0).toUpperCase()}${firstName.slice(1)} ${initial}.`;
  }

  /** Rapport d'un établissement : classes classées par XP moyen. */
  async function schoolOverview(school) {
    const [classes, students, attempts] = await Promise.all([
      repo.listClasses(school.uid),
      repo.listStudentsOfSchool(school.uid),
      repo.listAttemptsOfSchool(school.uid),
    ]);
    const byTheme = themeStats(attempts);
    return {
      school: schoolView(school),
      classes: classes
        .map((c) => {
          const members = students.filter((s) => s.classUid === c.uid);
          const classAttempts = attempts.filter((a) => a.classUid === c.uid);
          const t = themeStats(classAttempts);
          const correct = Object.values(t).reduce((s, v) => s + v.correct, 0);
          const total = Object.values(t).reduce((s, v) => s + v.total, 0);
          return {
            ...classView(c),
            students: members.length,
            averageXp: members.length ? Math.round(members.reduce((s, m) => s + m.xp, 0) / members.length) : 0,
            attempts: classAttempts.length,
            successRate: percent(correct, total),
          };
        })
        .sort((a, b) => b.averageXp - a.averageXp),
      byTheme,
      ...strengthsAndWeaknesses(byTheme),
      totals: { classes: classes.length, students: students.length, attempts: attempts.length },
      activity: activityByDay(attempts, 30),
    };
  }

  // ----------------------------------------------------------------- routes
  const routes = [
    ["GET", "/health", async () => json(200, { ok: true })],

    // =============================== ÉLÈVES ==============================
    ["GET", "/play/class/:code", async (_req, { code }, ctx) => {
      limited(codeLimiter, `code:${ctx.ip}`);
      const cls = /^\d{6}$/.test(code) ? await repo.findClassByCode(code) : null;
      const school = cls?.isActive ? await repo.findSchool(cls.schoolUid) : null;
      if (!cls || !cls.isActive || !school?.isActive) {
        codeLimiter.fail(`code:${ctx.ip}`);
        throw new HttpError(404, "Code de classe inconnu ou inactif.");
      }
      return json(200, { class: { name: cls.name, grade: cls.grade, mode: cls.mode, modeLabel: MODES[cls.mode]?.label }, school: { name: school.name, level: school.level, levelLabel: LEVELS[school.level] } });
    }],

    ["POST", "/play/register", async (request, _params, ctx) => {
      limited(codeLimiter, `code:${ctx.ip}`);
      const body = await readJson(request);
      const code = str(body.code, 6);
      const cls = /^\d{6}$/.test(code) ? await repo.findClassByCode(code) : null;
      const school = cls?.isActive ? await repo.findSchool(cls.schoolUid) : null;
      if (!cls || !cls.isActive || !school?.isActive) {
        codeLimiter.fail(`code:${ctx.ip}`);
        throw new HttpError(404, "Code de classe inconnu ou inactif.");
      }
      const displayName = validName(body);
      const student = await guard(
        repo.insertStudent({ schoolUid: school.uid, classUid: cls.uid, displayName, resumeCode: await freshResumeCode(), progress: emptyProgress() }),
        "Réessaie : code de reprise déjà pris."
      );
      return json(201, { student: studentView(student, cls, school) }, { "set-cookie": studentCookie(student) });
    }],

    ["POST", "/play/resume", async (request, _params, ctx) => {
      limited(codeLimiter, `code:${ctx.ip}`);
      const body = await readJson(request);
      const code = str(body.resumeCode, 20).toUpperCase().replace(/\s+/g, "");
      const student = /^[A-Z]{2,8}-\d{5}$/.test(code) ? await repo.findStudentByResumeCode(code) : null;
      const cls = student ? await repo.findClass(student.classUid) : null;
      const school = student ? await repo.findSchool(student.schoolUid) : null;
      if (!student || !cls?.isActive || !school?.isActive) {
        codeLimiter.fail(`code:${ctx.ip}`);
        throw new HttpError(404, "Code de reprise inconnu, ou classe fermée.");
      }
      return json(200, { student: studentView(student, cls, school) }, { "set-cookie": studentCookie(student) });
    }],

    ["POST", "/play/logout", async () => json(200, { ok: true }, { "set-cookie": cookie(STUDENT_COOKIE, "", 0) })],

    ["GET", "/play/me", async (request) => {
      const session = await currentStudent(request);
      return json(200, { student: session ? studentView(session.student, session.cls, session.school) : null });
    }],

    ["POST", "/play/fiche/:stage", async (request, { stage }) => {
      if (!STAGE_BY_ID.has(stage)) throw new HttpError(404, "Palier inconnu.");
      const { student, cls, school } = await requireStudent(request);
      if (cls.mode === "evaluer") throw new HttpError(403, "Les fiches sont fermées pendant l'évaluation.");
      let gained = 0;
      let newBadges = [];
      const updated = await guard(
        repo.updateStudent(student.uid, (current) => {
          const progress = normalizeProgress(current.progress);
          if (progress.fichesRead.includes(stage)) {
            gained = 0;
            newBadges = [];
            return null;
          }
          progress.fichesRead.push(stage);
          newBadges = awardBadges(progress);
          gained = XP_RULES.fiche;
          return { progress, xp: current.xp + gained };
        })
      );
      return json(200, { xp: gained, newBadges, student: studentView(updated, cls, school) });
    }],

    ["POST", "/play/start", async (request) => {
      const body = await readJson(request);
      const stage = STAGE_BY_ID.get(str(body.stage, 30));
      if (!stage) throw new HttpError(404, "Palier inconnu.");
      const session = await currentStudent(request);
      let mode = body.mode === "evaluation" ? "evaluation" : "training";
      let level = body.level === "lycee" ? "lycee" : "college";
      if (session) {
        const allowed = MODES_FOR_CLASS[session.cls.mode] ?? ["training"];
        if (!allowed.includes(mode)) mode = allowed[0];
        level = session.school.level;
        if (!isUnlocked(normalizeProgress(session.student.progress), stage.id)) {
          throw new HttpError(403, "Ce palier n'est pas encore débloqué.");
        }
      } else {
        mode = "training";
      }
      const run = buildRun({ runId: generateRunId(), stageId: stage.id, level, mode, studentUid: session?.student.uid });
      const runToken = signToken({ role: "run", ...run.payload }, sessionSecret, RUN_TTL);
      return json(200, { runToken, stage: stage.id, mode, level, questions: run.questions, jokers: session ? normalizeProgress(session.student.progress).jokers : 0 });
    }],

    ["POST", "/play/check", async (request) => {
      const body = await readJson(request);
      const payload = readRun(body.runToken);
      if (payload.m === "evaluation") throw new HttpError(403, "Pas de correction pendant une évaluation.");
      const index = Number(body.index);
      if (!Number.isInteger(index) || index < 0 || index >= payload.q.length) throw new HttpError(400, "Question inconnue.");
      const result = reveal(payload, index);
      return json(200, { correct: Number(body.choice) === result.answer, ...result });
    }],

    ["POST", "/play/joker", async (request) => {
      const body = await readJson(request);
      const payload = readRun(body.runToken);
      if (payload.m === "evaluation") throw new HttpError(403, "Pas de joker pendant une évaluation.");
      const index = Number(body.index);
      if (!Number.isInteger(index) || index < 0 || index >= payload.q.length) throw new HttpError(400, "Question inconnue.");
      const { student } = await requireStudent(request);
      if (student.uid !== payload.sub) throw new HttpError(403, "Partie d'un autre joueur.");
      let available = 0;
      await guard(
        repo.updateStudent(student.uid, (current) => {
          const progress = normalizeProgress(current.progress);
          available = progress.jokers;
          if (available < 1) return null;
          progress.jokers -= 1;
          return { progress };
        })
      );
      if (available < 1) throw new HttpError(409, "Plus de joker disponible.");
      return json(200, { hide: fiftyFifty(payload, index), jokers: available - 1 });
    }],

    ["POST", "/play/finish", async (request) => {
      const body = await readJson(request);
      const payload = readRun(body.runToken);
      const answers = Array.isArray(body.answers) ? body.answers.slice(0, payload.q.length) : [];
      const now = new Date();

      if (payload.sub === "guest") {
        // Visiteur libre : rien n'est enregistré, la progression reste dans son navigateur.
        // Sa progression locale sert seulement à calculer étoiles et badges de cette partie.
        const guest = { progress: normalizeProgress(body.guestProgress), streak: 0, lastActiveOn: dayKey(now, timeZone) };
        const result = scoreRun({ payload, answers, student: guest, now, timeZone });
        return json(200, { ...publicResult(result), progress: result.progress });
      }

      const { student, cls, school } = await requireStudent(request);
      if (student.uid !== payload.sub) throw new HttpError(403, "Partie d'un autre joueur.");

      // L'identifiant de partie est unique : une même partie ne rapporte qu'une fois.
      const preview = scoreRun({ payload, answers, student, now, timeZone });
      await guard(
        repo.insertAttempt({
          uid: payload.id,
          schoolUid: school.uid,
          classUid: cls.uid,
          studentUid: student.uid,
          stage: payload.st,
          mode: payload.m,
          level: payload.lv,
          score: preview.score,
          total: preview.total,
          xp: preview.xp,
          answers: preview.details.map((d, i) => ({ q: d.id, t: d.theme, c: d.correct, o: d.choice === null ? null : payload.p[i][d.choice], ms: d.ms })),
          durationMs: Math.max(0, now.getTime() - payload.t),
          createdAt: now,
        }),
        "Cette partie est déjà enregistrée."
      );

      let result = preview;
      const updated = await guard(
        repo.updateStudent(student.uid, (current) => {
          result = scoreRun({ payload, answers, student: current, now, timeZone });
          return {
            xp: current.xp + result.xp,
            streak: result.streak,
            lastActiveOn: result.today,
            progress: result.progress,
          };
        })
      );
      return json(200, { ...publicResult(result), student: studentView(updated, cls, school) });
    }],

    ["GET", "/play/leaderboard", async (request) => {
      const { student, cls, school } = await requireStudent(request);
      const [classmates, attempts, schoolStudents, classes] = await Promise.all([
        repo.listStudentsOfClass(cls.uid),
        repo.listAttemptsOfClass(cls.uid),
        repo.listStudentsOfSchool(school.uid),
        repo.listClasses(school.uid),
      ]);
      const weekAgo = Date.now() - 7 * 86400000;
      const weekly = new Map();
      for (const a of attempts) {
        if (new Date(a.createdAt).getTime() >= weekAgo) weekly.set(a.studentUid, (weekly.get(a.studentUid) ?? 0) + a.xp);
      }
      const row = (s) => {
        const progress = normalizeProgress(s.progress);
        return {
          id: s.uid === student.uid ? s.uid : undefined,
          name: s.displayName,
          xp: s.xp,
          weekXp: weekly.get(s.uid) ?? 0,
          rank: rankFor(s.xp).label,
          stage: currentStageIndex(progress),
          badges: progress.badges.length,
          isMe: s.uid === student.uid,
        };
      };
      return json(200, {
        className: cls.name,
        students: classmates.map(row),
        classes: classes
          .filter((c) => c.isActive)
          .map((c) => {
            const members = schoolStudents.filter((s) => s.classUid === c.uid);
            return {
              name: c.name,
              students: members.length,
              averageXp: members.length ? Math.round(members.reduce((s, m) => s + m.xp, 0) / members.length) : 0,
              isMine: c.uid === cls.uid,
            };
          })
          .sort((a, b) => b.averageXp - a.averageXp),
      });
    }],

    ["GET", "/play/stats", async (request) => {
      const { student } = await requireStudent(request);
      const attempts = await repo.listAttemptsOfStudent(student.uid);
      const report = studentReport(student, attempts);
      return json(200, {
        byTheme: report.byTheme,
        strengths: report.strengths,
        weaknesses: report.weaknesses,
        successRate: report.successRate,
        answered: report.answered,
        evaluations: report.evaluations,
        history: attempts
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
          .slice(0, 20)
          .map((a) => ({ stage: a.stage, mode: a.mode, score: a.score, total: a.total, xp: a.xp, at: a.createdAt })),
      });
    }],

    // ============================ ENSEIGNANTS ============================
    ["GET", "/ecole/link/:adminToken", async (_req, { adminToken }) => {
      const school = await repo.findSchoolByAdminToken(adminToken);
      if (!school || !school.isActive) throw new HttpError(404, "Ce lien d'administration n'est pas (ou plus) valide.");
      return json(200, { name: school.name, city: school.city, levelLabel: LEVELS[school.level] });
    }],

    ["POST", "/ecole/login", async (request, _params, ctx) => {
      limited(loginLimiter, `ecole:${ctx.ip}`);
      const body = await readJson(request);
      const adminToken = str(body.adminToken, 100);
      const school = adminToken ? await repo.findSchoolByAdminToken(adminToken) : null;
      const loginOk = Boolean(school) && safeEqual(str(body.loginId, 40).toLowerCase(), school.loginId);
      // Le mot de passe est toujours vérifié, pour ne rien révéler par le temps de réponse.
      const passwordOk = await verifyPassword(str(body.password, 200), school?.passwordHash);
      if (!school || !school.isActive || !loginOk || !passwordOk) {
        loginLimiter.fail(`ecole:${ctx.ip}`);
        throw new HttpError(401, "Identifiant ou mot de passe incorrect.");
      }
      loginLimiter.reset(`ecole:${ctx.ip}`);
      const updated = await guard(repo.updateSchool(school.uid, { lastLoginAt: new Date() }));
      const token = signToken({ role: "ecole", sub: updated.uid, v: schoolVersion(updated) }, sessionSecret, SESSION_TTL);
      return json(200, { school: schoolView(updated) }, { "set-cookie": cookie(SCHOOL_COOKIE, token, SESSION_TTL) });
    }],

    ["POST", "/ecole/logout", async () => json(200, { ok: true }, { "set-cookie": cookie(SCHOOL_COOKIE, "", 0) })],

    ["GET", "/ecole/me", async (request, _params, ctx) => {
      const school = await requireSchool(request);
      const link = ctx.query.get("link");
      if (link && !safeEqual(link, school.adminToken)) throw new HttpError(401, "Connectez-vous pour cet établissement.");
      return json(200, { school: schoolView(school) });
    }],

    ["GET", "/ecole/overview", async (request) => json(200, await schoolOverview(await requireSchool(request)))],

    ["POST", "/ecole/classes", async (request) => {
      const school = await requireSchool(request);
      const body = await readJson(request);
      const name = str(body.name, 60);
      if (!name) throw new HttpError(400, "Le nom de la classe est obligatoire.");
      const mode = body.mode in MODES ? body.mode : "former";
      const cls = await guard(
        repo.insertClass({ schoolUid: school.uid, name, grade: str(body.grade, 20), mode, joinCode: await freshJoinCode(), isActive: true }),
        "Réessayez : code de classe déjà pris."
      );
      return json(201, { class: classView(cls) });
    }],

    ["PATCH", "/ecole/classes/:id", async (request, { id }) => {
      const school = await requireSchool(request);
      await classOfSchool(school, id);
      const body = await readJson(request);
      const values = {};
      if ("name" in body) {
        values.name = str(body.name, 60);
        if (!values.name) throw new HttpError(400, "Le nom ne peut pas être vide.");
      }
      if ("grade" in body) values.grade = str(body.grade, 20);
      if ("mode" in body) {
        if (!(body.mode in MODES)) throw new HttpError(400, "Mode inconnu.");
        values.mode = body.mode;
      }
      if ("isActive" in body) values.isActive = Boolean(body.isActive);
      return json(200, { class: classView(await guard(repo.updateClass(id, values))) });
    }],

    ["POST", "/ecole/classes/:id/rotate-code", async (request, { id }) => {
      const school = await requireSchool(request);
      await classOfSchool(school, id);
      return json(200, { class: classView(await guard(repo.updateClass(id, { joinCode: await freshJoinCode() }))) });
    }],

    ["DELETE", "/ecole/classes/:id", async (request, { id }) => {
      const school = await requireSchool(request);
      const cls = await classOfSchool(school, id);
      const body = await readJson(request);
      if (str(body.confirm, 60) !== cls.name) throw new HttpError(400, "Saisissez le nom exact de la classe pour confirmer.");
      await guard(repo.updateClass(id, { isActive: false }));
      await repo.deleteClass(id);
      return json(200, { ok: true });
    }],

    ["GET", "/ecole/classes/:id/report", async (request, { id }) => {
      const school = await requireSchool(request);
      const cls = await classOfSchool(school, id);
      const [students, attempts] = await Promise.all([repo.listStudentsOfClass(id), repo.listAttemptsOfClass(id)]);
      return json(200, { ...classReport(cls, students, attempts), hardest: questionStats(attempts, 8) });
    }],

    ["POST", "/ecole/students/:id/reset-code", async (request, { id }) => {
      const school = await requireSchool(request);
      const student = await studentOfSchool(school, id);
      const updated = await guard(
        repo.updateStudent(id, { resumeCode: await freshResumeCode(), credentialsVersion: student.credentialsVersion + 1 }),
        "Réessayez : code déjà pris."
      );
      return json(200, { resumeCode: updated.resumeCode });
    }],

    ["DELETE", "/ecole/students/:id", async (request, { id }) => {
      const school = await requireSchool(request);
      await studentOfSchool(school, id);
      await repo.deleteStudent(id);
      return json(200, { ok: true });
    }],

    // =========================== SUPER ADMIN ============================
    ["POST", "/super/login", async (request, _params, ctx) => {
      limited(loginLimiter, `super:${ctx.ip}`);
      const body = await readJson(request);
      const emailOk = safeEqual(str(body.email).toLowerCase(), String(superAdminEmail ?? "").toLowerCase());
      const passwordOk = await verifyPassword(str(body.password, 200), superAdminPasswordHash);
      if (!superAdminEmail || !superAdminPasswordHash || !emailOk || !passwordOk) {
        loginLimiter.fail(`super:${ctx.ip}`);
        throw new HttpError(401, "Identifiants incorrects.");
      }
      loginLimiter.reset(`super:${ctx.ip}`);
      const token = signToken({ role: "super", sub: "super", v: superVersion() }, sessionSecret, SESSION_TTL);
      return json(200, { email: superAdminEmail }, { "set-cookie": cookie(SUPER_COOKIE, token, SESSION_TTL) });
    }],

    ["POST", "/super/logout", async () => json(200, { ok: true }, { "set-cookie": cookie(SUPER_COOKIE, "", 0) })],

    ["GET", "/super/me", async (request) => {
      requireSuper(request);
      return json(200, { email: superAdminEmail });
    }],

    ["GET", "/super/schools", async (request) => {
      requireSuper(request);
      const [schools, classes, students, attempts] = await Promise.all([
        repo.listSchools(),
        repo.listAllClasses(),
        repo.listAllStudents(),
        repo.listAllAttempts(),
      ]);
      return json(200, {
        schools: schools.map((s) => ({
          ...schoolView(s),
          adminToken: s.adminToken,
          createdAt: s.createdAt,
          lastLoginAt: s.lastLoginAt,
          classes: classes.filter((c) => c.schoolUid === s.uid).length,
          students: students.filter((st) => st.schoolUid === s.uid).length,
          attempts: attempts.filter((a) => a.schoolUid === s.uid).length,
        })),
      });
    }],

    ["POST", "/super/schools", async (request) => {
      requireSuper(request);
      const body = await readJson(request);
      const name = str(body.name, 120);
      if (!name) throw new HttpError(400, "Le nom de l'établissement est obligatoire.");
      const level = body.level === "lycee" ? "lycee" : "college";
      const loginId = (str(body.loginId, 40) || slugify(name)).toLowerCase();
      if (!LOGIN_ID_PATTERN.test(loginId)) {
        throw new HttpError(400, "Identifiant invalide : 3 à 40 caractères, minuscules, chiffres, « . », « - » ou « _ ».");
      }
      const password = generatePassword();
      const school = await guard(
        repo.insertSchool({
          name,
          city: str(body.city, 80),
          level,
          loginId,
          passwordHash: await hashPassword(password),
          credentialsVersion: 1,
          adminToken: generateLinkToken(),
          isActive: true,
          settings: {},
        }),
        "Cet identifiant est déjà utilisé."
      );
      // Le mot de passe en clair n'est renvoyé qu'une seule fois, ici.
      return json(201, { school: { ...schoolView(school), adminToken: school.adminToken, classes: 0, students: 0, attempts: 0 }, password });
    }],

    ["PATCH", "/super/schools/:id", async (request, { id }) => {
      requireSuper(request);
      const current = await schoolForSuper(id);
      const body = await readJson(request);
      const values = {};
      if ("name" in body) {
        values.name = str(body.name, 120);
        if (!values.name) throw new HttpError(400, "Le nom ne peut pas être vide.");
      }
      if ("city" in body) values.city = str(body.city, 80);
      if ("level" in body) values.level = body.level === "lycee" ? "lycee" : "college";
      if ("loginId" in body) {
        values.loginId = str(body.loginId, 40).toLowerCase();
        if (!LOGIN_ID_PATTERN.test(values.loginId)) throw new HttpError(400, "Identifiant invalide.");
      }
      if ("isActive" in body) {
        values.isActive = Boolean(body.isActive);
        if (current.isActive && !values.isActive) values.credentialsVersion = current.credentialsVersion + 1;
      }
      const school = await guard(repo.updateSchool(id, values), "Cet identifiant est déjà utilisé.");
      return json(200, { school: { ...schoolView(school), adminToken: school.adminToken } });
    }],

    ["POST", "/super/schools/:id/reset-password", async (request, { id }) => {
      requireSuper(request);
      const current = await schoolForSuper(id);
      const password = generatePassword();
      await guard(repo.updateSchool(id, { passwordHash: await hashPassword(password), credentialsVersion: current.credentialsVersion + 1 }));
      return json(200, { password });
    }],

    ["POST", "/super/schools/:id/rotate-link", async (request, { id }) => {
      requireSuper(request);
      await schoolForSuper(id);
      const school = await guard(repo.updateSchool(id, { adminToken: generateLinkToken() }));
      return json(200, { school: { ...schoolView(school), adminToken: school.adminToken } });
    }],

    ["DELETE", "/super/schools/:id", async (request, { id }) => {
      requireSuper(request);
      const school = await schoolForSuper(id);
      const body = await readJson(request);
      if (str(body.confirm, 200) !== school.name) throw new HttpError(400, "Saisissez le nom exact de l'établissement pour confirmer.");
      if (body.deleteData !== true) throw new HttpError(400, "Confirmez explicitement la suppression de toutes les données.");
      await guard(repo.updateSchool(id, { isActive: false, credentialsVersion: school.credentialsVersion + 1 }));
      await repo.deleteSchool(id);
      return json(200, { ok: true });
    }],

    ["GET", "/super/schools/:id/overview", async (request, { id }) => {
      requireSuper(request);
      return json(200, await schoolOverview(await schoolForSuper(id)));
    }],

    ["GET", "/super/schools/:id/classes/:classId/report", async (request, { id, classId }) => {
      requireSuper(request);
      const school = await schoolForSuper(id);
      const cls = await classOfSchool(school, classId);
      const [students, attempts] = await Promise.all([repo.listStudentsOfClass(classId), repo.listAttemptsOfClass(classId)]);
      return json(200, { ...classReport(cls, students, attempts), hardest: questionStats(attempts, 8) });
    }],

    ["GET", "/super/stats", async (request) => {
      requireSuper(request);
      const [schools, students, attempts] = await Promise.all([repo.listSchools(), repo.listAllStudents(), repo.listAllAttempts()]);
      const levelOf = new Map(schools.map((s) => [s.uid, s.level]));
      const byLevel = {};
      for (const level of Object.keys(LEVELS)) {
        const list = attempts.filter((a) => levelOf.get(a.schoolUid) === level);
        byLevel[level] = { attempts: list.length, byTheme: themeStats(list) };
      }
      const stageReach = STAGES.map((stage) => ({
        id: stage.id,
        name: stage.name,
        altitude: stage.altitudeLabel,
        cleared: students.filter((s) => (normalizeProgress(s.progress).stages[stage.id]?.stars ?? 0) >= 1).length,
      }));
      const badgeCounts = Object.fromEntries(Object.keys(BADGES).map((b) => [b, 0]));
      for (const s of students) for (const b of normalizeProgress(s.progress).badges) badgeCounts[b] += 1;
      return json(200, {
        totals: {
          schools: schools.length,
          activeSchools: schools.filter((s) => s.isActive).length,
          students: students.length,
          attempts: attempts.length,
          evaluations: attempts.filter((a) => a.mode === "evaluation").length,
          xp: students.reduce((s, st) => s + st.xp, 0),
          activeToday: students.filter((s) => s.lastActiveOn === dayKey(new Date(), timeZone)).length,
        },
        byLevel,
        stageReach,
        badgeCounts,
        hardest: questionStats(attempts, 12),
        activity: activityByDay(attempts, 30),
        themes: THEMES,
      });
    }],
  ];

  function publicResult(result) {
    return {
      score: result.score,
      total: result.total,
      stars: result.stars,
      firstClear: result.firstClear,
      unlockedNext: result.unlockedNext,
      xp: result.xp,
      breakdown: result.breakdown,
      bestCombo: result.bestCombo,
      streak: result.streak,
      newBadges: result.newBadges,
      details: result.details.map(({ id, theme, text, options, choice, answer, correct, explanation }) => ({ id, theme, text, options, choice, answer, correct, explanation })),
    };
  }

  const compiled = routes.map(([method, pattern, handler]) => {
    const keys = [];
    const regex = new RegExp(
      `^${pattern.replace(/:([a-zA-Z]+)/g, (_m, key) => {
        keys.push(key);
        return "([^/]+)";
      })}$`
    );
    return { method, regex, keys, handler };
  });

  /** Point d'entrée : reçoit une Request standard, renvoie une Response. */
  return async function handle(request, { ip = "unknown" } = {}) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/\.netlify\/functions\/api/, "").replace(/^\/api/, "").replace(/\/+$/, "");

    try {
      // Protection CSRF : toute écriture doit venir du site lui-même.
      if (request.method !== "GET") {
        const origin = request.headers.get("origin");
        if (origin && !sameHost(origin, url.host)) throw new HttpError(403, "Origine refusée.");
      }

      let methodMismatch = false;
      for (const route of compiled) {
        const match = route.regex.exec(path);
        if (!match) continue;
        if (route.method !== request.method) {
          methodMismatch = true;
          continue;
        }
        const params = Object.fromEntries(route.keys.map((key, i) => [key, decodeURIComponent(match[i + 1])]));
        return await route.handler(request, params, { ip, query: url.searchParams });
      }
      throw new HttpError(methodMismatch ? 405 : 404, "Route inconnue.");
    } catch (error) {
      if (error instanceof HttpError) return json(error.status, { error: error.message });
      console.error("[api]", error);
      if (error instanceof AtelierDbError && error.status === 503) {
        return json(503, { error: "Base de données momentanément injoignable, réessayez." });
      }
      return json(500, { error: "Erreur interne, réessayez plus tard." });
    }
  };
}
