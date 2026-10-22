// Serveur local : véritable API + base AtelierDB simulée en mémoire (aucune
// écriture sur un service externe), avec un établissement de démonstration.
//
//   node scripts/dev-server.mjs            API seule sur :8888 (npm start la proxifie)
//   node scripts/dev-server.mjs --build    sert aussi le build de production
//   node --env-file=.env scripts/dev-server.mjs --real   API branchée sur AtelierDB (.env)
//
// Les accès de démonstration sont affichés dans le terminal.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "../netlify/lib/app.mjs";
import { createAtelierDbRepository } from "../netlify/lib/repository.mjs";
import { hashPassword } from "../netlify/lib/security.mjs";
import { createFakeAtelierDb } from "../tests/fake-atelierdb.mjs";

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const build = path.join(workspace, "build");
const real = process.argv.includes("--real");
const serveBuild = process.argv.includes("--build");
const port = Number(process.env.PORT_API || 8888);

let repo;
let config;
if (real) {
  const env = process.env;
  repo = createAtelierDbRepository({
    apiUrl: env.ATELIERDB_API_URL,
    projectId: env.ATELIERDB_PROJECT_ID,
    apiKey: env.ATELIERDB_API_KEY,
    tables: {
      schools: env.ATELIERDB_TABLE_SCHOOLS_ID,
      classes: env.ATELIERDB_TABLE_CLASSES_ID,
      students: env.ATELIERDB_TABLE_STUDENTS_ID,
      attempts: env.ATELIERDB_TABLE_ATTEMPTS_ID,
    },
  });
  config = {
    sessionSecret: env.SESSION_SECRET,
    superAdminEmail: env.SUPERADMIN_EMAIL,
    superAdminPasswordHash: env.SUPERADMIN_PASSWORD_HASH,
    cookieSecure: false,
  };
} else {
  const fake = createFakeAtelierDb();
  repo = createAtelierDbRepository({ apiUrl: "https://atelierdb.test/api.php", projectId: fake.projectId, apiKey: fake.apiKey, tables: fake.tables, fetchImpl: fake.fetchImpl });
  config = {
    sessionSecret: "dev-only-".repeat(8),
    superAdminEmail: "dev@example.org",
    superAdminPasswordHash: await hashPassword("dev-password-only"),
    cookieSecure: false,
  };
}
const handle = createApp({ repo, config });

async function call(method, route, body, cookie) {
  const response = await handle(
    new Request(`http://localhost/api${route}`, {
      method,
      headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    }),
    { ip: "seed" },
  );
  return { cookie: response.headers.get("set-cookie")?.split(";")[0], body: await response.json() };
}

/** Établissement de démonstration : deux classes, des élèves qui ont joué. */
async function seed() {
  const { cookie: superCookie } = await call("POST", "/super/login", { email: "dev@example.org", password: "dev-password-only" });
  const { body: created } = await call("POST", "/super/schools", { name: "Collège Bourbon (démo)", city: "Saint-Denis", level: "college", loginId: "bourbon-demo" }, superCookie);
  await call("POST", "/super/schools", { name: "Lycée Leconte de Lisle (démo)", city: "Saint-Denis", level: "lycee", loginId: "lecontedelisle-demo" }, superCookie);
  const { cookie: schoolCookie } = await call("POST", "/ecole/login", { adminToken: created.school.adminToken, loginId: "bourbon-demo", password: created.password });
  const { body: a } = await call("POST", "/ecole/classes", { name: "5e A", grade: "5e", mode: "former_evaluer" }, schoolCookie);
  const { body: b } = await call("POST", "/ecole/classes", { name: "4e B", grade: "4e", mode: "former" }, schoolCookie);

  const names = [["Léa", "M"], ["Noah", "T"], ["Inès", "R"], ["Hugo", "B"], ["Chloé", "P"], ["Enzo", "L"], ["Manon", "D"]];
  let demoStudent = null;
  for (const [index, [firstName, lastInitial]] of names.entries()) {
    const code = index < 4 ? a.class.joinCode : b.class.joinCode;
    const { cookie, body } = await call("POST", "/play/register", { code, firstName, lastInitial }, null);
    if (!demoStudent) demoStudent = body.student;
    const skill = 0.45 + (index % 4) * 0.15;
    for (let s = 0; s < 6 - (index % 3); s += 1) {
      const stage = ["pad", "troposphere", "stratosphere", "mesosphere", "karman", "iss"][s];
      for (const mode of index < 4 && s % 2 === 0 ? ["training", "evaluation"] : ["training"]) {
        const run = await call("POST", "/play/start", { stage, mode }, cookie);
        if (!run.body.runToken) break;
        const answers = [];
        for (let i = 0; i < run.body.questions.length; i += 1) {
          const check = mode === "training" ? (await call("POST", "/play/check", { runToken: run.body.runToken, index: i, choice: 0 }, cookie)).body.answer : 0;
          answers.push({ choice: Math.random() < skill ? check : (check + 1) % 4, ms: 3000 + Math.random() * 9000 });
        }
        await call("POST", "/play/finish", { runToken: run.body.runToken, answers }, cookie);
      }
    }
  }
  return { school: created, classA: a.class, classB: b.class, demoStudent };
}

const seeded = real ? null : await seed();

const contentTypes = {
  ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".glb": "model/gltf-binary",
};

const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, "http://localhost").pathname;
    if (pathname.startsWith("/api/")) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const response = await handle(
        new Request(`http://${req.headers.host}${req.url}`, {
          method: req.method,
          headers: req.headers,
          body: chunks.length ? Buffer.concat(chunks) : undefined,
        }),
        { ip: req.socket.remoteAddress },
      );
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    if (!serveBuild) {
      res.writeHead(404);
      res.end("API seule : lancez `npm start` pour le site.");
      return;
    }
    const target = path.resolve(build, `.${decodeURIComponent(pathname)}`);
    let data = null;
    let extension = ".html";
    if (target.startsWith(`${build}${path.sep}`)) {
      data = await readFile(target).catch(() => null);
      extension = path.extname(target);
    }
    if (!data) {
      data = await readFile(path.join(build, "index.html"));
      extension = ".html";
    }
    res.writeHead(200, { "content-type": contentTypes[extension] || "application/octet-stream" });
    res.end(data);
  } catch (error) {
    res.writeHead(500);
    res.end(error.message);
  }
});

server.listen(port, "127.0.0.1", () => {
  const origin = serveBuild ? `http://127.0.0.1:${port}` : "http://localhost:3000";
  console.log(`API SpaceForAll  http://127.0.0.1:${port}/api  (${real ? "AtelierDB réel" : "base simulée en mémoire"})`);
  if (seeded) {
    console.log(`Super admin      ${origin}/super  (dev@example.org / dev-password-only)`);
    console.log(`Enseignant       ${origin}/ecole/${seeded.school.school.adminToken}  (bourbon-demo / ${seeded.school.password})`);
    console.log(`Code classe 5e A ${seeded.classA.joinCode}   ·   4e B ${seeded.classB.joinCode}`);
    console.log(`Élève de démo    code de reprise ${seeded.demoStudent.resumeCode}`);
  }
});
