import {
  createAtelierDbClient,
  createTable,
  fromDbDate,
  isConflict,
  newUid,
  toArray,
  toBool,
  toDbDate,
  toInt,
  toObject,
} from "./atelierdb.mjs";

// =====================================================================
// Accès aux données (AtelierDB). Seule la fonction Netlify détient la
// clé : le navigateur ne parle jamais à la base, et chaque lecture est
// filtrée par établissement / classe / élève côté serveur.
//
// Tables (atelierdb/schema.json) :
//   schools   établissements : niveau, accès enseignant, réglages
//   classes   classes d'un établissement : mode, code de classe
//   students  élèves (prénom + initiale), XP, série, progression (JSON)
//   attempts  une partie jouée : palier, mode, score, réponses (JSON)
// =====================================================================

export class ConflictError extends Error {}

const decodeSchool = (raw) => ({
  uid: String(raw.uid),
  name: String(raw.name ?? ""),
  city: raw.city ? String(raw.city) : "",
  level: raw.level === "lycee" ? "lycee" : "college",
  loginId: String(raw.login_id ?? ""),
  passwordHash: String(raw.password_hash ?? ""),
  credentialsVersion: toInt(raw.credentials_version, 1),
  adminToken: String(raw.admin_token ?? ""),
  isActive: toBool(raw.is_active),
  settings: toObject(raw.settings, {}),
  createdAt: fromDbDate(raw.created_at),
  lastLoginAt: fromDbDate(raw.last_login_at),
});

const decodeClass = (raw) => ({
  uid: String(raw.uid),
  schoolUid: String(raw.school_uid ?? ""),
  name: String(raw.name ?? ""),
  grade: raw.grade ? String(raw.grade) : "",
  mode: String(raw.mode ?? "former"),
  joinCode: String(raw.join_code ?? ""),
  isActive: toBool(raw.is_active),
  createdAt: fromDbDate(raw.created_at),
});

const decodeStudent = (raw) => ({
  uid: String(raw.uid),
  schoolUid: String(raw.school_uid ?? ""),
  classUid: String(raw.class_uid ?? ""),
  displayName: String(raw.display_name ?? ""),
  resumeCode: String(raw.resume_code ?? ""),
  credentialsVersion: toInt(raw.credentials_version, 1),
  xp: toInt(raw.xp),
  streak: toInt(raw.streak),
  lastActiveOn: raw.last_active_on ? String(raw.last_active_on).slice(0, 10) : null,
  progress: toObject(raw.progress, {}),
  createdAt: fromDbDate(raw.created_at),
});

const decodeAttempt = (raw) => ({
  uid: String(raw.uid),
  schoolUid: String(raw.school_uid ?? ""),
  classUid: String(raw.class_uid ?? ""),
  studentUid: String(raw.student_uid ?? ""),
  stage: String(raw.stage ?? ""),
  mode: String(raw.mode ?? "training"),
  level: String(raw.level ?? "college"),
  score: toInt(raw.score),
  total: toInt(raw.total),
  xp: toInt(raw.xp),
  answers: toArray(raw.answers),
  durationMs: toInt(raw.duration_ms),
  createdAt: fromDbDate(raw.created_at),
});

const pick = (values, map) => {
  const out = {};
  for (const [key, column] of Object.entries(map)) if (key in values) out[column] = values[key];
  return out;
};

const SCHOOL_COLUMNS = {
  name: "name",
  city: "city",
  level: "level",
  loginId: "login_id",
  passwordHash: "password_hash",
  credentialsVersion: "credentials_version",
  adminToken: "admin_token",
  isActive: "is_active",
  settings: "settings",
};
const CLASS_COLUMNS = { name: "name", grade: "grade", mode: "mode", joinCode: "join_code", isActive: "is_active" };
const STUDENT_COLUMNS = {
  displayName: "display_name",
  resumeCode: "resume_code",
  credentialsVersion: "credentials_version",
  xp: "xp",
  streak: "streak",
  lastActiveOn: "last_active_on",
  progress: "progress",
  classUid: "class_uid",
};

export function createAtelierDbRepository({ apiUrl, projectId, apiKey, tables, fetchImpl }) {
  const call = createAtelierDbClient({ apiUrl, projectId, apiKey, fetchImpl });
  const schools = createTable(call, tables.schools, decodeSchool);
  const classes = createTable(call, tables.classes, decodeClass);
  const students = createTable(call, tables.students, decodeStudent);
  const attempts = createTable(call, tables.attempts, decodeAttempt);

  /**
   * Modification protégée par version : en cas d'écriture concurrente
   * (409 de version), la ligne est relue et `change` réappliqué à la
   * version fraîche. Une violation d'unicité remonte en ConflictError.
   */
  async function updateWithRetry(table, uid, change) {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const current = await table.findOne("uid", uid);
      if (!current) return null;
      const values = typeof change === "function" ? change(current) : change;
      if (!values) return current;
      try {
        return await table.update(current, values);
      } catch (error) {
        if (!isConflict(error)) throw error;
        const fresh = await table.findOne("uid", uid);
        if (fresh && fresh.version === current.version) throw new ConflictError(error.message);
      }
    }
    throw new ConflictError("Modification concurrente, réessayez.");
  }

  async function insertUnique(table, row) {
    try {
      await table.insert([row]);
    } catch (error) {
      if (isConflict(error)) throw new ConflictError(error.message);
      throw error;
    }
    return table.findOne("uid", row.uid);
  }

  return {
    // ------------------------------------------------------- établissements
    listSchools: async () => (await schools.all()).sort((a, b) => a.name.localeCompare(b.name, "fr")),
    findSchool: (uid) => schools.findOne("uid", uid),
    findSchoolByAdminToken: (token) => schools.findOne("admin_token", token),

    insertSchool: (values) =>
      insertUnique(schools, {
        uid: newUid(),
        ...pick(values, SCHOOL_COLUMNS),
        city: values.city || null,
        created_at: toDbDate(new Date()),
        last_login_at: null,
      }),

    updateSchool: (uid, values) =>
      updateWithRetry(schools, uid, () => {
        const out = pick(values, SCHOOL_COLUMNS);
        if ("city" in values) out.city = values.city || null;
        if ("lastLoginAt" in values) out.last_login_at = toDbDate(values.lastLoginAt);
        return out;
      }),

    /** Suppression en cascade : parties, élèves, classes, puis l'établissement. */
    deleteSchool: async (uid) => {
      for (const row of await attempts.where("school_uid", uid)) await attempts.remove(row);
      for (const row of await students.where("school_uid", uid)) await students.remove(row);
      for (const row of await classes.where("school_uid", uid)) await classes.remove(row);
      const row = await schools.findOne("uid", uid);
      if (row) await schools.remove(row);
    },

    // -------------------------------------------------------------- classes
    listClasses: async (schoolUid) =>
      (await classes.where("school_uid", schoolUid)).sort((a, b) => a.name.localeCompare(b.name, "fr", { numeric: true })),
    findClass: (uid) => classes.findOne("uid", uid),
    findClassByCode: (code) => classes.findOne("join_code", code),

    insertClass: (values) =>
      insertUnique(classes, {
        uid: newUid(),
        school_uid: values.schoolUid,
        ...pick(values, CLASS_COLUMNS),
        grade: values.grade || null,
        created_at: toDbDate(new Date()),
      }),

    updateClass: (uid, values) =>
      updateWithRetry(classes, uid, () => {
        const out = pick(values, CLASS_COLUMNS);
        if ("grade" in values) out.grade = values.grade || null;
        return out;
      }),

    deleteClass: async (uid) => {
      for (const row of await attempts.where("class_uid", uid)) await attempts.remove(row);
      for (const row of await students.where("class_uid", uid)) await students.remove(row);
      const row = await classes.findOne("uid", uid);
      if (row) await classes.remove(row);
    },

    // --------------------------------------------------------------- élèves
    findStudent: (uid) => students.findOne("uid", uid),
    findStudentByResumeCode: (code) => students.findOne("resume_code", code),
    listStudentsOfClass: (classUid) => students.where("class_uid", classUid),
    listStudentsOfSchool: (schoolUid) => students.where("school_uid", schoolUid),

    insertStudent: (values) =>
      insertUnique(students, {
        uid: newUid(),
        school_uid: values.schoolUid,
        class_uid: values.classUid,
        display_name: values.displayName,
        resume_code: values.resumeCode,
        credentials_version: 1,
        xp: 0,
        streak: 0,
        last_active_on: null,
        progress: values.progress,
        created_at: toDbDate(new Date()),
      }),

    /** `change(student)` renvoie les valeurs à écrire, recalculées sur la version fraîche. */
    updateStudent: (uid, change) =>
      updateWithRetry(students, uid, (current) => {
        const values = typeof change === "function" ? change(current) : change;
        return values ? pick(values, STUDENT_COLUMNS) : null;
      }),

    deleteStudent: async (uid) => {
      for (const row of await attempts.where("student_uid", uid)) await attempts.remove(row);
      const row = await students.findOne("uid", uid);
      if (row) await students.remove(row);
    },

    // -------------------------------------------------------------- parties
    insertAttempt: (values) =>
      insertUnique(attempts, {
        uid: values.uid,
        school_uid: values.schoolUid,
        class_uid: values.classUid,
        student_uid: values.studentUid,
        stage: values.stage,
        mode: values.mode,
        level: values.level,
        score: values.score,
        total: values.total,
        xp: values.xp,
        answers: values.answers,
        duration_ms: values.durationMs,
        created_at: toDbDate(values.createdAt ?? new Date()),
      }),

    findAttempt: (uid) => attempts.findOne("uid", uid),
    listAttemptsOfStudent: (studentUid) => attempts.where("student_uid", studentUid),
    listAttemptsOfClass: (classUid) => attempts.where("class_uid", classUid),
    listAttemptsOfSchool: (schoolUid) => attempts.where("school_uid", schoolUid),
    listAllAttempts: () => attempts.all(),
    listAllStudents: () => students.all(),
    listAllClasses: () => classes.all(),
  };
}
