// Tests de l'API avec une doublure d'AtelierDB en mémoire.
//   npm run test:api
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { createApp } from "../netlify/lib/app.mjs";
import { createAtelierDbRepository } from "../netlify/lib/repository.mjs";
import { hashPassword } from "../netlify/lib/security.mjs";
import { QUESTION_BY_ID } from "../netlify/lib/questions.mjs";
import { verifyToken } from "../netlify/lib/security.mjs";
import { createFakeAtelierDb } from "./fake-atelierdb.mjs";

const SECRET = "test-secret-".repeat(4);
const passwordHash = await hashPassword("super-password-123");

let fake;
let handle;

function client() {
  const jar = new Map();
  return async function call(method, route, body) {
    const cookie = [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
    const response = await handle(
      new Request(`http://localhost/api${route}`, {
        method,
        headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      { ip: "test" }
    );
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) {
      const [pair] = setCookie.split(";");
      const [name, value] = pair.split("=");
      if (value) jar.set(name, value);
      else jar.delete(name);
    }
    return { status: response.status, body: await response.json() };
  };
}

/** Réponses : la bonne (via la doublure du jeton signé) ou une mauvaise. */
function answersFor(runToken, correctCount) {
  const payload = verifyToken(runToken, SECRET);
  return payload.p.map((perm, i) => {
    const right = perm.indexOf(0);
    return { choice: i < correctCount ? right : (right + 1) % perm.length, ms: 4000 };
  });
}

async function setup(name = "Collège Test") {
  const admin = client();
  await admin("POST", "/super/login", { email: "admin@example.org", password: "super-password-123" });
  const created = await admin("POST", "/super/schools", { name, city: "Saint-Pierre", level: "college" });
  const teacher = client();
  await teacher("POST", "/ecole/login", { adminToken: created.body.school.adminToken, loginId: created.body.school.loginId, password: created.body.password });
  return { admin, teacher, school: created.body.school };
}

beforeEach(() => {
  fake = createFakeAtelierDb();
  handle = createApp({
    repo: createAtelierDbRepository({ apiUrl: "https://atelierdb.test/api.php", projectId: fake.projectId, apiKey: fake.apiKey, tables: fake.tables, fetchImpl: fake.fetchImpl }),
    config: { sessionSecret: SECRET, superAdminEmail: "admin@example.org", superAdminPasswordHash: passwordHash, cookieSecure: false },
  });
});

describe("super administrateur", () => {
  it("refuse un mauvais mot de passe puis crée un établissement avec un mot de passe affiché une fois", async () => {
    const admin = client();
    assert.equal((await admin("POST", "/super/login", { email: "admin@example.org", password: "faux" })).status, 401);
    assert.equal((await admin("GET", "/super/schools")).status, 401);
    await admin("POST", "/super/login", { email: "admin@example.org", password: "super-password-123" });
    const res = await admin("POST", "/super/schools", { name: "Lycée Roland Garros", level: "lycee" });
    assert.equal(res.status, 201);
    assert.match(res.body.password, /^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/);
    assert.equal(res.body.school.loginId, "lycee-roland-garros");
    assert.equal(fake.rows("schools")[0].password_hash.startsWith("scrypt:"), true);
  });
});

describe("parcours élève", () => {
  it("inscrit un élève, corrige côté serveur, attribue XP, étoiles et palier suivant", async () => {
    const { teacher } = await setup();
    const cls = (await teacher("POST", "/ecole/classes", { name: "5e A", mode: "former" })).body.class;
    assert.match(cls.joinCode, /^\d{6}$/);

    const student = client();
    const reg = await student("POST", "/play/register", { code: cls.joinCode, firstName: "léa", lastInitial: "m" });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.student.name, "Léa M.");
    assert.match(reg.body.student.resumeCode, /^[A-Z]+-\d{5}$/);

    // Palier 2 verrouillé tant que le premier n'est pas validé.
    assert.equal((await student("POST", "/play/start", { stage: "troposphere" })).status, 403);

    const run = (await student("POST", "/play/start", { stage: "pad", mode: "evaluation" })).body;
    assert.equal(run.mode, "training", "la classe « former » n'autorise que l'entraînement");
    assert.equal(run.questions.length, 5);
    assert.equal(JSON.stringify(run.questions).includes("correct"), false);
    for (const q of run.questions) assert.equal(QUESTION_BY_ID.get(q.id).level === "lycee", false);

    const check = await student("POST", "/play/check", { runToken: run.runToken, index: 0, choice: 0 });
    assert.equal(typeof check.body.answer, "number");

    const finish = await student("POST", "/play/finish", { runToken: run.runToken, answers: answersFor(run.runToken, 5) });
    assert.equal(finish.status, 200);
    assert.equal(finish.body.score, 5);
    assert.equal(finish.body.stars, 3);
    assert.equal(finish.body.unlockedNext, "troposphere");
    assert.ok(finish.body.xp >= 50 + 30 + 50);
    assert.ok(finish.body.newBadges.includes("first_launch"));
    assert.ok(finish.body.newBadges.includes("perfect"));
    assert.equal(finish.body.student.jokers, 1);
    assert.equal(finish.body.student.currentStage, 1);

    // Une même partie ne rapporte qu'une fois.
    const replay = await student("POST", "/play/finish", { runToken: run.runToken, answers: answersFor(run.runToken, 5) });
    assert.equal(replay.status, 409);

    // Statistiques personnelles et classement.
    const stats = await student("GET", "/play/stats");
    assert.equal(stats.body.answered, 5);
    const board = await student("GET", "/play/leaderboard");
    assert.equal(board.body.students[0].isMe, true);
    assert.equal(board.body.students[0].id !== undefined, true);
  });

  it("en mode évaluer : pas de correction pendant le quiz, première note conservée, fiches fermées", async () => {
    const { teacher } = await setup();
    const cls = (await teacher("POST", "/ecole/classes", { name: "3e B", mode: "evaluer" })).body.class;
    const student = client();
    await student("POST", "/play/register", { code: cls.joinCode, firstName: "Noah", lastInitial: "T" });
    const run = (await student("POST", "/play/start", { stage: "pad", mode: "training" })).body;
    assert.equal(run.mode, "evaluation");
    assert.equal((await student("POST", "/play/check", { runToken: run.runToken, index: 0, choice: 0 })).status, 403);
    assert.equal((await student("POST", "/play/fiche/pad")).status, 403);
    await student("POST", "/play/finish", { runToken: run.runToken, answers: answersFor(run.runToken, 2) });
    const second = (await student("POST", "/play/start", { stage: "pad" })).body;
    const res = await student("POST", "/play/finish", { runToken: second.runToken, answers: answersFor(second.runToken, 4) });
    assert.deepEqual(res.body.student.stages.pad.eval.score, 2);
    assert.equal(res.body.student.stages.pad.evalBest, 4);

    const report = await teacher("GET", `/ecole/classes/${cls.id}/report`);
    assert.equal(report.status, 200);
    assert.equal(report.body.students[0].evaluations.pad.score, 2);
    assert.equal(report.body.stages[0].cleared, 1);
  });

  it("reprend une partie avec le code de reprise et le révoque à la demande de l'enseignant", async () => {
    const { teacher } = await setup();
    const cls = (await teacher("POST", "/ecole/classes", { name: "4e C" })).body.class;
    const first = client();
    const { student } = (await first("POST", "/play/register", { code: cls.joinCode, firstName: "Inès", lastInitial: "R" })).body;
    const other = client();
    assert.equal((await other("POST", "/play/resume", { resumeCode: student.resumeCode.toLowerCase() })).status, 200);
    const reset = await teacher("POST", `/ecole/students/${student.id}/reset-code`);
    assert.notEqual(reset.body.resumeCode, student.resumeCode);
    assert.equal((await other("GET", "/play/me")).body.student, null, "l'ancienne session est fermée");
    assert.equal((await client()("POST", "/play/resume", { resumeCode: student.resumeCode })).status, 404);
  });

  it("refuse un prénom invalide et un code de classe inconnu", async () => {
    const { teacher } = await setup();
    const cls = (await teacher("POST", "/ecole/classes", { name: "6e" })).body.class;
    const student = client();
    assert.equal((await student("POST", "/play/register", { code: cls.joinCode, firstName: "<script>", lastInitial: "A" })).status, 400);
    assert.equal((await student("POST", "/play/register", { code: "000000", firstName: "Hugo", lastInitial: "B" })).status, 404);
  });
});

describe("visiteur libre", () => {
  it("joue sans compte : rien n'est enregistré", async () => {
    const guest = client();
    const run = (await guest("POST", "/play/start", { stage: "pad", level: "lycee" })).body;
    assert.equal(run.level, "lycee");
    const res = await guest("POST", "/play/finish", { runToken: run.runToken, answers: answersFor(run.runToken, 3), guestProgress: {} });
    assert.equal(res.body.stars, 1);
    assert.equal(res.body.progress.stages.pad.stars, 1);
    assert.equal(fake.rows("attempts").length, 0);
  });
});

describe("cloisonnement des établissements", () => {
  it("un enseignant ne voit ni ne modifie les classes d'un autre établissement", async () => {
    const a = await setup();
    const clsA = (await a.teacher("POST", "/ecole/classes", { name: "A1" })).body.class;
    const b = await setup("Collège Voisin");
    assert.equal((await b.teacher("GET", `/ecole/classes/${clsA.id}/report`)).status, 404);
    assert.equal((await b.teacher("PATCH", `/ecole/classes/${clsA.id}`, { mode: "evaluer" })).status, 404);
  });

  it("supprime un établissement et toutes ses données", async () => {
    const { admin, teacher, school } = await setup();
    const cls = (await teacher("POST", "/ecole/classes", { name: "5e" })).body.class;
    const student = client();
    await student("POST", "/play/register", { code: cls.joinCode, firstName: "Manon", lastInitial: "D" });
    const run = (await student("POST", "/play/start", { stage: "pad" })).body;
    await student("POST", "/play/finish", { runToken: run.runToken, answers: answersFor(run.runToken, 3) });
    assert.equal((await admin("DELETE", `/super/schools/${school.id}`, { confirm: "mauvais nom", deleteData: true })).status, 400);
    assert.equal((await admin("DELETE", `/super/schools/${school.id}`, { confirm: "Collège Test", deleteData: true })).status, 200);
    for (const table of ["schools", "classes", "students", "attempts"]) assert.equal(fake.rows(table).length, 0, table);
    const stats = await admin("GET", "/super/stats");
    assert.equal(stats.body.totals.students, 0);
  });
});
