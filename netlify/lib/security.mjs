import crypto from "node:crypto";

// =====================================================================
// Mots de passe : scrypt, format `scrypt:<sel>:<empreinte>` (base64url).
// Pas de caractère `$` : la valeur se colle telle quelle dans Netlify.
// =====================================================================
const KEY_LENGTH = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

const scrypt = (password, salt) =>
  new Promise((resolve, reject) =>
    crypto.scrypt(String(password).normalize("NFKC"), salt, KEY_LENGTH, SCRYPT_PARAMS, (error, key) =>
      error ? reject(error) : resolve(key)
    )
  );

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt);
  return `scrypt:${salt.toString("base64url")}:${key.toString("base64url")}`;
}

/** Comparaison à temps constant ; un format invalide ne valide jamais. */
export async function verifyPassword(password, stored) {
  const [scheme, saltText, keyText] = String(stored ?? "").split(":");
  const salt = Buffer.from(saltText ?? "", "base64url");
  const expected = Buffer.from(keyText ?? "", "base64url");
  // On calcule toujours une empreinte pour ne pas révéler, par le temps de
  // réponse, si le compte existe.
  const actual = await scrypt(password ?? "", salt.length > 0 ? salt : Buffer.alloc(16));
  if (scheme !== "scrypt" || expected.length !== KEY_LENGTH) return false;
  return crypto.timingSafeEqual(actual, expected);
}

// =====================================================================
// Secrets générés
// =====================================================================
const UNAMBIGUOUS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Mot de passe établissement : 4 blocs de 4 caractères sans ambiguïté (~78 bits). */
export function generatePassword() {
  const blocks = Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => UNAMBIGUOUS[crypto.randomInt(0, UNAMBIGUOUS.length)]).join("")
  );
  return blocks.join("-");
}

/** Jeton de lien (utilisateur ou administrateur) : 256 bits, non devinable. */
export function generateLinkToken() {
  return crypto.randomBytes(32).toString("base64url");
}

/** Code d'accès à 6 chiffres (page /pin). */
export function generateJoinCode() {
  return String(crypto.randomInt(100000, 1000000));
}

// =====================================================================
// Jetons de session signés (HMAC-SHA256), portés par un cookie HttpOnly.
// =====================================================================
const b64 = (value) => Buffer.from(value).toString("base64url");

function hmac(secret, value) {
  return crypto.createHmac("sha256", secret).update(value).digest("base64url");
}

export function signToken(payload, secret, ttlSeconds) {
  const body = b64(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds }));
  return `${body}.${hmac(secret, body)}`;
}

export function verifyToken(token, secret) {
  if (typeof token !== "string" || !token.includes(".")) return null;
  const [body, signature] = token.split(".");
  const expected = hmac(secret, body);
  const a = Buffer.from(signature ?? "");
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (typeof payload.exp !== "number" || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Empreinte courte d'une valeur, pour invalider des jetons quand elle change. */
export function fingerprint(value) {
  return crypto.createHash("sha256").update(String(value)).digest("base64url").slice(0, 12);
}

/** Signature d'un identifiant de passage : seul le navigateur qui a soumis le questionnaire peut y rattacher des clics. */
export function signSessionId(sessionId, secret) {
  return hmac(secret, `click:${sessionId}`);
}

export function safeEqual(a, b) {
  const left = Buffer.from(String(a ?? ""));
  const right = Buffer.from(String(b ?? ""));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

// =====================================================================
// Limitation des tentatives de connexion (par instance de fonction).
// =====================================================================
export function createRateLimiter({ max, windowMs }) {
  const hits = new Map();
  return {
    /** Renvoie le nombre de secondes à attendre, ou 0 si la tentative est permise. */
    check(key) {
      const now = Date.now();
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) return 0;
      return entry.count >= max ? Math.ceil((entry.resetAt - now) / 1000) : 0;
    },
    fail(key) {
      const now = Date.now();
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) hits.set(key, { count: 1, resetAt: now + windowMs });
      else entry.count += 1;
      if (hits.size > 5000) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      }
    },
    reset(key) {
      hits.delete(key);
    },
  };
}

// =====================================================================
// Code de reprise d'un élève : mot spatial + 5 chiffres (ex. VEGA-48213),
// facile à noter sur un cahier, pour retrouver sa progression sur un autre
// appareil. Il ne donne accès qu'au profil de jeu (prénom + initiale).
// =====================================================================
const RESUME_WORDS = [
  "LUNE", "MARS", "ORION", "VEGA", "NOVA", "COMETE", "ASTRE", "ORBITE",
  "SOLEIL", "TITAN", "ATLAS", "APOLLO", "ARIANE", "GALAXIE", "PLUTON", "SIRIUS",
  "SATURNE", "VENUS", "ZENITH", "ECLIPSE", "PHOBOS", "DEIMOS", "EUROPE", "IO",
  "CERES", "HUBBLE", "KEPLER", "RIGEL", "ALTAIR", "LYRE", "ANTARES", "CASTOR",
];

export function generateResumeCode() {
  const word = RESUME_WORDS[crypto.randomInt(0, RESUME_WORDS.length)];
  return `${word}-${String(crypto.randomInt(0, 100000)).padStart(5, "0")}`;
}

/** Identifiant aléatoire d'une partie (sert aussi d'anti-rejeu). */
export function generateRunId() {
  return crypto.randomBytes(12).toString("hex");
}
