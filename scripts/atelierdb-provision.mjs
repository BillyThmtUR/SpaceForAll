// Crée les tables de SpaceForAll dans un projet AtelierDB existant, à partir
// de atelierdb/schema.json — alternative à la saisie dans le gestionnaire.
//
// Utilise la session administrateur AtelierDB (cookie + jeton CSRF), comme le
// gestionnaire. Adresse et mot de passe saisis dans le terminal, jamais
// enregistrés. Les tables déjà présentes ne sont pas modifiées.
//
//   npm run atelierdb:provision            (projet de ATELIERDB_PROJECT_ID)
//   npm run atelierdb:provision -- <id>    (autre projet, ex. production)
import fs from "node:fs";
import readline from "node:readline";
import { Writable } from "node:stream";

const schema = JSON.parse(fs.readFileSync(new URL("../atelierdb/schema.json", import.meta.url), "utf8"));

function ask(question, hidden = false) {
  let muted = false;
  const output = new Writable({
    write(chunk, _encoding, callback) {
      if (!muted) process.stdout.write(chunk);
      callback();
    },
  });
  const rl = readline.createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    });
    muted = hidden;
  });
}

function adminSession(apiUrl) {
  let cookie = "";
  let csrf = "";
  return async function call(route, method = "GET", body) {
    const url = new URL(apiUrl);
    url.search = "";
    url.searchParams.set("r", route);
    const response = await fetch(url, {
      method,
      headers: {
        Accept: "application/json",
        ...(cookie ? { Cookie: cookie } : {}),
        ...(method !== "GET" ? { "X-CSRF-Token": csrf, "Content-Type": "application/json" } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    // Le cookie de session change à la connexion (régénération de l'identifiant).
    for (const header of response.headers.getSetCookie()) {
      const pair = header.split(";")[0];
      if (pair.startsWith("atelierdb_session=")) cookie = pair;
    }
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) {
      throw new Error(`${method} ${route} : HTTP ${response.status} ${result?.error ?? ""}`.trim());
    }
    if (typeof result.csrf === "string") csrf = result.csrf;
    return result;
  };
}

async function main() {
  const apiUrl = process.env.ATELIERDB_API_URL || "https://atelierdb.billythomont.com/api.php";
  const projectId = process.argv[2] || process.env.ATELIERDB_PROJECT_ID || "";
  if (!/^[a-f0-9]{24}$/.test(projectId)) {
    throw new Error("Identifiant de projet manquant : ATELIERDB_PROJECT_ID ou argument.");
  }

  const call = adminSession(apiUrl);
  await call("session");
  const email = process.env.ATELIERDB_ADMIN_EMAIL || (await ask("Adresse administrateur AtelierDB : "));
  const password = await ask("Mot de passe AtelierDB (masqué) : ", true);
  await call("login", "POST", { email, password });

  const project = await call(`projects/${projectId}`);
  console.log(`\nProjet : ${project.name} (${project.id})`);
  if (Number(project.archived)) throw new Error("Ce projet est archivé : écritures bloquées.");

  const confirm = await ask(`Créer les tables manquantes dans « ${project.name} » ? (oui/non) `);
  if (confirm.toLowerCase() !== "oui") {
    console.log("Abandon.");
    return;
  }

  const { tables } = await call(`projects/${projectId}/tables`);
  const lines = [];
  for (const spec of schema.tables) {
    const existing = tables.find((t) => t.name === spec.name);
    if (existing) {
      console.log(`= ${spec.name} existe déjà (${existing.id}) : non modifiée`);
      lines.push(`${spec.env}=${existing.id}`);
      continue;
    }
    const created = await call(`projects/${projectId}/tables`, "POST", { name: spec.name, columns: spec.columns });
    console.log(`+ ${spec.name} créée (${created.id})`);
    lines.push(`${spec.env}=${created.id}`);
  }

  await call("logout", "POST").catch(() => undefined);

  console.log("\nÀ reporter dans .env (développement) ou dans les variables Netlify (production) :");
  console.log(`  ATELIERDB_PROJECT_ID=${projectId}`);
  for (const line of lines) console.log(`  ${line}`);
  console.log("\nCréez ensuite une clé « write » dans « Clés & API » du projet et placez-la dans ATELIERDB_API_KEY.");
}

main().catch((error) => {
  console.error(`Échec : ${error.message}${error.cause ? ` (cause : ${error.cause.code ?? ""} ${error.cause.message ?? ""})` : ""}`);
  process.exit(1);
});
