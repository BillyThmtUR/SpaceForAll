// Vérifie la configuration AtelierDB avec la clé du projet (lecture seule) :
//   - la clé donne accès au projet ;
//   - les quatre tables existent avec les colonnes attendues ;
//   - les identifiants de tables configurés correspondent.
// Affiche les identifiants trouvés. Ne modifie rien, n'affiche jamais la clé.
//
//   npm run atelierdb:check
import fs from "node:fs";

const schema = JSON.parse(fs.readFileSync(new URL("../atelierdb/schema.json", import.meta.url), "utf8"));

async function main() {
  const apiUrl = process.env.ATELIERDB_API_URL || "https://atelierdb.billythomont.com/api.php";
  const projectId = process.env.ATELIERDB_PROJECT_ID ?? "";
  const apiKey = process.env.ATELIERDB_API_KEY ?? "";
  if (!/^[a-f0-9]{24}$/.test(projectId)) throw new Error("ATELIERDB_PROJECT_ID manquant ou invalide.");
  if (!/^adb_[a-f0-9]{64}$/.test(apiKey)) throw new Error("ATELIERDB_API_KEY manquante ou au mauvais format.");

  const url = new URL(apiUrl);
  url.search = "";
  url.searchParams.set("r", `projects/${projectId}/tables`);
  const started = Date.now();
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.tables) {
    throw new Error(`Accès refusé ou réponse inattendue (HTTP ${response.status}) : ${body?.error ?? "réponse non JSON"}`);
  }
  console.log(`Connexion AtelierDB OK (${Date.now() - started} ms) — ${body.tables.length} table(s) dans le projet.\n`);

  let problems = 0;
  const envLines = [];
  for (const spec of schema.tables) {
    const table = body.tables.find((t) => t.name === spec.name);
    if (!table) {
      problems += 1;
      console.log(`✗ Table "${spec.name}" absente du projet (npm run atelierdb:provision).`);
      continue;
    }
    envLines.push(`${spec.env}=${table.id}`);
    const issues = [];
    for (const col of spec.columns) {
      const found = table.columns.find((c) => c.name === col.name);
      if (!found) issues.push(`colonne manquante ${col.name}`);
      else if (found.type !== col.type) issues.push(`${col.name} : type ${found.type} au lieu de ${col.type}`);
      else if (Boolean(found.unique) !== col.unique) issues.push(`${col.name} : unique=${found.unique} au lieu de ${col.unique}`);
      else if (!col.nullable && found.nullable) issues.push(`${col.name} : devrait être obligatoire (non nullable)`);
    }
    const configured = process.env[spec.env];
    if (configured && configured !== table.id) issues.push(`${spec.env} configuré (${configured}) différent de l'identifiant réel`);
    if (!configured) issues.push(`${spec.env} non configuré`);
    problems += issues.length;
    console.log(`${issues.length === 0 ? "✓" : "✗"} ${spec.name} (${table.id}, ${Number(table.row_count ?? 0)} ligne(s))`);
    for (const issue of issues) console.log(`    - ${issue}`);
  }

  console.log("\nIdentifiants à reporter dans .env et dans les variables Netlify :");
  for (const line of envLines) console.log(`  ${line}`);

  if (problems > 0) {
    console.log(`\n${problems} point(s) à corriger.`);
    process.exit(1);
  }
  console.log("\nTout est en ordre.");
}

main().catch((error) => {
  console.error(`Échec : ${error.message}`);
  process.exit(1);
});
