import { createApp } from "../lib/app.mjs";
import { createAtelierDbRepository } from "../lib/repository.mjs";

// Fonction Netlify unique : /api/* y est redirigé (voir public/_redirects).
// Elle seule détient la clé AtelierDB. Variables : voir .env.example.

let handle;

function app() {
  if (!handle) {
    const env = process.env;
    handle = createApp({
      repo: createAtelierDbRepository({
        apiUrl: env.ATELIERDB_API_URL,
        projectId: env.ATELIERDB_PROJECT_ID,
        apiKey: env.ATELIERDB_API_KEY,
        tables: {
          schools: env.ATELIERDB_TABLE_SCHOOLS_ID,
          classes: env.ATELIERDB_TABLE_CLASSES_ID,
          students: env.ATELIERDB_TABLE_STUDENTS_ID,
          attempts: env.ATELIERDB_TABLE_ATTEMPTS_ID,
        },
      }),
      config: {
        sessionSecret: env.SESSION_SECRET,
        superAdminEmail: env.SUPERADMIN_EMAIL,
        superAdminPasswordHash: env.SUPERADMIN_PASSWORD_HASH,
        cookieSecure: env.COOKIE_SECURE !== "false",
        timeZone: env.APP_TIME_ZONE || "Europe/Paris",
      },
    });
  }
  return handle;
}

export default async (request, context) => {
  let instance;
  try {
    instance = app();
  } catch (error) {
    // Variable manquante ou mal formée : le message nomme la variable, jamais sa valeur.
    console.error("[api] configuration :", error.message);
    return new Response(JSON.stringify({ error: "Service mal configuré." }), {
      status: 500,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }
  return instance(request, { ip: context?.ip });
};
