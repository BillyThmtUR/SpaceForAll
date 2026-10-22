// Doublure en mémoire d'AtelierDB, pour les tests uniquement : un `fetch`
// qui reproduit le contrat de l'API 0.2.0 utilisé par l'application
// (pagination 100, filtres eq, tri _id, unicité 409, version de ligne 409,
// validation des types) et les particularités PHP/PDO : entiers renvoyés en
// chaînes, booléens en 0/1, objet JSON vide renvoyé `[]`.
import crypto from "node:crypto";
import fs from "node:fs";

const hex = (n) => crypto.randomBytes(n).toString("hex");

function phpRoundTrip(value) {
  if (Array.isArray(value)) return value.map(phpRoundTrip);
  if (value && typeof value === "object") {
    const entries = Object.entries(value);
    if (entries.length === 0) return [];
    return Object.fromEntries(entries.map(([k, v]) => [k, phpRoundTrip(v)]));
  }
  return value;
}

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function validate(column, value) {
  if (value === null || value === undefined) {
    if (!column.nullable) throw new ApiError(422, `${column.name} est obligatoire.`);
    return null;
  }
  if (column.type === "json") return JSON.stringify(value);
  if (typeof value === "object") throw new ApiError(422, `${column.name} attend une valeur simple.`);
  const s = String(value);
  switch (column.type) {
    case "string":
      if (Buffer.byteLength(s) > 255) throw new ApiError(422, `${column.name} dépasse 255 octets.`);
      return s;
    case "integer":
      if (!/^-?(?:0|[1-9][0-9]*)$/.test(s)) throw new ApiError(422, `${column.name} doit être un entier.`);
      return s;
    case "boolean":
      if (![true, false, 0, 1, "0", "1"].includes(value)) throw new ApiError(422, `${column.name} : booléen attendu.`);
      return value === true || value === 1 || value === "1" ? 1 : 0;
    case "date":
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new ApiError(422, `${column.name} : date AAAA-MM-JJ attendue.`);
      return s;
    case "datetime":
      if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)) throw new ApiError(422, `${column.name} : format UTC attendu.`);
      return s;
    default:
      return s;
  }
}

export function createFakeAtelierDb() {
  const schema = JSON.parse(fs.readFileSync(new URL("../atelierdb/schema.json", import.meta.url), "utf8"));
  const projectId = hex(12);
  const apiKey = `adb_${hex(32)}`;
  const tables = new Map();
  const tableIds = {};
  for (const spec of schema.tables) {
    const id = hex(12);
    tables.set(id, { name: spec.name, columns: spec.columns, rows: [], nextId: 1 });
    tableIds[spec.name] = id;
  }
  const requests = [];

  const decode = (table, row) => {
    const out = { ...row };
    for (const c of table.columns) {
      if (c.type === "json" && row[c.name] !== null) out[c.name] = phpRoundTrip(JSON.parse(row[c.name]));
    }
    return out;
  };

  const values = (table, input, partial) => {
    const allowed = new Map(table.columns.map((c) => [c.name, c]));
    for (const key of Object.keys(input)) if (!allowed.has(key)) throw new ApiError(422, `Colonne inconnue : ${key}`);
    const out = {};
    for (const [name, c] of allowed) {
      if (partial && !(name in input)) continue;
      out[name] = validate(c, input[name] ?? null);
    }
    return out;
  };

  const checkUnique = (table, row, ignoreId, pending = []) => {
    for (const c of table.columns.filter((col) => col.unique)) {
      const v = row[c.name];
      if (v === null || v === undefined) continue;
      if ([...table.rows, ...pending].some((r) => r._id !== ignoreId && r[c.name] === v)) {
        throw new ApiError(409, `Valeur déjà utilisée pour ${c.name}.`);
      }
    }
  };

  async function fetchImpl(input, init = {}) {
    const send = (status, body) =>
      new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
    try {
      const url = new URL(input);
      const route = url.searchParams.get("r") ?? "";
      const method = init.method ?? "GET";
      requests.push({ method, route });
      if (init.headers?.Authorization !== `Bearer ${apiKey}`) throw new ApiError(401, "Clé API invalide.");
      const match = /^projects\/([a-f0-9]{24})\/tables\/([a-f0-9]{24})\/rows(?:\/(\d+))?$/.exec(route);
      if (!match || match[1] !== projectId) throw new ApiError(404, "Route introuvable.");
      const table = tables.get(match[2]);
      if (!table) throw new ApiError(404, "Table introuvable.");
      const rowId = match[3];
      const body = init.body ? JSON.parse(init.body) : {};

      if (!rowId && method === "GET") {
        const limit = Math.min(100, Number(url.searchParams.get("limit") ?? 40));
        const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
        const filters = JSON.parse(url.searchParams.get("filters") ?? "[]");
        let rows = table.rows.filter((r) =>
          filters.every((f) => {
            if (f.op !== "eq") throw new ApiError(422, "Filtre non pris en charge par la doublure.");
            const c = table.columns.find((col) => col.name === f.column);
            return r[f.column] === validate({ ...c, nullable: true }, f.value);
          })
        );
        rows = [...rows].sort((a, b) => Number(a._id) - Number(b._id));
        const slice = rows.slice((page - 1) * limit, page * limit);
        return send(200, {
          rows: slice.map((r) => decode(table, r)),
          total: String(rows.length),
          page: String(page),
          limit: String(limit),
          has_more: page * limit < rows.length,
        });
      }

      if (!rowId && method === "POST") {
        const pending = [];
        for (const input of body.rows) {
          const row = values(table, input, false);
          checkUnique(table, row, undefined, pending);
          pending.push(row);
        }
        const ids = [];
        for (const row of pending) {
          const id = String(table.nextId++);
          table.rows.push({ _id: id, _version: "1", ...row });
          ids.push(id);
        }
        return send(201, { inserted: ids.length, ids });
      }

      const row = table.rows.find((r) => r._id === rowId);
      if (!row) throw new ApiError(404, "Ligne introuvable.");
      if (method === "GET") return send(200, decode(table, row));
      if (String(body.version) !== row._version) throw new ApiError(409, "Version périmée.");
      if (method === "PATCH") {
        const changes = values(table, body.values ?? {}, true);
        checkUnique(table, { ...row, ...changes }, row._id);
        Object.assign(row, changes, { _version: String(Number(row._version) + 1) });
        return send(200, decode(table, row));
      }
      if (method === "DELETE") {
        table.rows.splice(table.rows.indexOf(row), 1);
        return send(200, { ok: true });
      }
      throw new ApiError(405, "Méthode non prise en charge.");
    } catch (error) {
      if (error instanceof ApiError) return send(error.status, { error: error.message });
      throw error;
    }
  }

  return {
    fetchImpl,
    projectId,
    apiKey,
    requests,
    tables: { ...tableIds },
    rows: (name) => tables.get(tableIds[name]).rows,
  };
}
