import crypto from "node:crypto";

// =====================================================================
// Adaptateur AtelierDB — réservé au serveur (fonction Netlify de SpaceForAll).
//
// La clé API ne quitte jamais les variables d'environnement de la
// fonction. Les routes AtelierDB sont construites ici à partir
// d'identifiants fixes : un visiteur ne choisit jamais table ni route.
//
// Contrat (API AtelierDB 0.2.0) :
//   GET    projects/P/tables/T/rows      ?page&limit(<=100)&filters&order
//   GET    projects/P/tables/T/rows/I                           -> ligne
//   POST   projects/P/tables/T/rows      { rows: [...] }        -> { inserted, ids }
//   PATCH  projects/P/tables/T/rows/I    { version, values }    -> ligne
//   DELETE projects/P/tables/T/rows/I    { version }            -> { ok }
// =====================================================================

const PAGE_SIZE = 100;
const MAX_PARALLEL_PAGES = 6;
const INSERT_BATCH = 500;

export class AtelierDbError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "AtelierDbError";
    this.status = status;
  }
}

export const isConflict = (error) => error instanceof AtelierDbError && error.status === 409;

/** Client lié à un projet. `fetchImpl` permet de brancher une doublure en test. */
export function createAtelierDbClient({ apiUrl, projectId, apiKey, fetchImpl = fetch }) {
  if (!/^[a-f0-9]{24}$/.test(projectId ?? "")) throw new Error("ATELIERDB_PROJECT_ID manquant ou invalide.");
  if (!apiKey) throw new Error("ATELIERDB_API_KEY manquante.");

  return async function call(path, { method = "GET", body, query = {} } = {}) {
    const url = new URL(apiUrl || "https://atelierdb.billythomont.com/api.php");
    url.search = "";
    url.searchParams.set("r", `projects/${projectId}/${path}`);
    for (const [key, value] of Object.entries(query)) {
      if (key === "r") throw new Error("Paramètre réservé.");
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }

    let response;
    try {
      response = await fetchImpl(url, {
        method,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      });
    } catch (error) {
      // Délai dépassé ou réseau coupé : l'écriture a pu aboutir quand même,
      // on ne rejoue donc jamais un POST automatiquement.
      throw new AtelierDbError(503, `AtelierDB injoignable (${method}) : ${error.name}`);
    }

    let result;
    try {
      result = await response.json();
    } catch {
      throw new AtelierDbError(response.status || 502, `AtelierDB : réponse non JSON (HTTP ${response.status}).`);
    }
    if (!response.ok) {
      const message = typeof result?.error === "string" ? result.error : `AtelierDB HTTP ${response.status}`;
      throw new AtelierDbError(response.status, message);
    }
    return result;
  };
}

// ---------------------------------------------------------------------
// Conversions AtelierDB <-> JavaScript
// ---------------------------------------------------------------------

/** Date -> `YYYY-MM-DD HH:mm:ss` (UTC), format des colonnes datetime. */
export const toDbDate = (date) => (date ? new Date(date).toISOString().slice(0, 19).replace("T", " ") : null);

/** `YYYY-MM-DD HH:mm:ss` (UTC) -> chaîne ISO 8601. */
export const fromDbDate = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const text = String(value);
  const date = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(text) ? text : `${text.replace(" ", "T")}Z`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/** Les entiers sont renvoyés sous forme de chaînes par PDO. */
export const toInt = (value, fallback = 0) => {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
};

export const toBool = (value) => value === true || value === 1 || value === "1";

/** PHP renvoie un objet JSON vide sous la forme `[]` : on rétablit l'objet. */
export const toObject = (value, fallback = {}) => {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string") {
    try {
      return toObject(JSON.parse(value), fallback);
    } catch {
      return fallback;
    }
  }
  if (Array.isArray(value)) return value.length === 0 ? fallback : value;
  return typeof value === "object" ? value : fallback;
};

export const toArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

/** Identifiant applicatif : 24 caractères hexadécimaux. */
export const newUid = () => crypto.randomBytes(12).toString("hex");

// ---------------------------------------------------------------------
// Table : filtres exacts, pagination, insertion par lots, versions.
// ---------------------------------------------------------------------
export function createTable(call, tableId, decode) {
  if (!/^[a-f0-9]{24}$/.test(tableId ?? "")) throw new Error("Identifiant de table AtelierDB manquant ou invalide.");
  const path = (suffix = "") => `tables/${tableId}/rows${suffix}`;
  const wrap = (raw) => ({ ...decode(raw), rowId: String(raw._id), version: String(raw._version) });

  async function page(number, { filters, order } = {}) {
    const result = await call(path(), {
      query: {
        page: number,
        limit: PAGE_SIZE,
        ...(filters?.length ? { filters: JSON.stringify(filters) } : {}),
        ...(order ? { order } : {}),
      },
    });
    return { rows: result.rows.map(wrap), total: toInt(result.total), hasMore: Boolean(result.has_more) };
  }

  /** Toutes les lignes (tri stable par `_id`), pages suivantes lues en parallèle. */
  async function all(query = {}) {
    const ordered = { ...query, order: query.order ?? "_id.asc" };
    const first = await page(1, ordered);
    const pages = Math.ceil(first.total / PAGE_SIZE);
    const rows = [...first.rows];
    for (let start = 2; start <= pages; start += MAX_PARALLEL_PAGES) {
      const batch = Array.from({ length: Math.min(MAX_PARALLEL_PAGES, pages - start + 1) }, (_, i) =>
        page(start + i, ordered)
      );
      for (const result of await Promise.all(batch)) rows.push(...result.rows);
    }
    // Déduplique au cas où une insertion aurait décalé la pagination.
    const seen = new Set();
    return rows.filter((row) => (seen.has(row.rowId) ? false : (seen.add(row.rowId), true)));
  }

  return {
    page,
    all,
    where: (column, value) => all({ filters: [{ column, op: "eq", value }] }),

    async count(column, value) {
      const result = await page(1, { filters: [{ column, op: "eq", value }] });
      return result.total;
    },

    async findOne(column, value) {
      if (value === undefined || value === null || value === "") return null;
      const result = await page(1, { filters: [{ column, op: "eq", value }] });
      return result.rows[0] ?? null;
    },

    /** Insertion atomique par lot ; renvoie les `_id` créés. */
    async insert(values) {
      const ids = [];
      for (let i = 0; i < values.length; i += INSERT_BATCH) {
        const result = await call(path(), { method: "POST", body: { rows: values.slice(i, i + INSERT_BATCH) } });
        ids.push(...(result.ids ?? []).map(String));
      }
      return ids;
    },

    /** Modification protégée par la version lue ; renvoie la ligne à jour. */
    async update(row, values) {
      const raw = await call(path(`/${encodeURIComponent(row.rowId)}`), {
        method: "PATCH",
        body: { version: row.version, values },
      });
      return wrap(raw);
    },

    async remove(row) {
      await call(path(`/${encodeURIComponent(row.rowId)}`), { method: "DELETE", body: { version: row.version } });
    },
  };
}
