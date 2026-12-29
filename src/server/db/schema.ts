import {
  customType,
  date,
  datetime,
  decimal,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  smallint,
  text,
  tinyint,
  unique,
  varchar,
} from "drizzle-orm/mysql-core";

// Los instantes se guardan en UTC y los pone la app, no la base de datos.
// Los días de la agenda se guardan como fecha sin hora: ver src/domain/dates.ts.

/** Texto que distingue mayúsculas: hashes e identificadores en hex o base64url. */
const token = customType<{ data: string; config: { length: number } }>({
  dataType: (config) => `varchar(${config?.length ?? 255}) CHARACTER SET ascii COLLATE ascii_bin`,
});

const blob = customType<{ data: Buffer }>({ dataType: () => "blob" });

export const users = mysqlTable("users", {
  id: int().autoincrement().primaryKey(),
  name: varchar({ length: 100 }).notNull(),
  webauthnUserId: token("webauthn_user_id", { length: 86 }).notNull().unique(),
  recoveryCodeHash: token("recovery_code_hash", { length: 64 }),
  createdAt: datetime("created_at").notNull(),
});

export const passkeys = mysqlTable(
  "passkeys",
  {
    // WebAuthn permite hasta 1023 bytes: 1364 caracteres en base64url.
    credentialId: token("credential_id", { length: 1364 }).primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar({ length: 100 }).notNull(),
    publicKey: blob("public_key").notNull(),
    counter: int({ unsigned: true }).notNull(),
    transports: varchar({ length: 255 }),
    createdAt: datetime("created_at").notNull(),
    lastUsedAt: datetime("last_used_at"),
  },
  (table) => [index("passkeys_user_idx").on(table.userId)],
);

export const sessions = mysqlTable(
  "sessions",
  {
    // Solo el hash: con una copia de la base de datos no se puede entrar.
    tokenHash: token("token_hash", { length: 64 }).primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userAgent: varchar("user_agent", { length: 255 }),
    createdAt: datetime("created_at").notNull(),
    lastSeenAt: datetime("last_seen_at").notNull(),
    expiresAt: datetime("expires_at").notNull(),
  },
  (table) => [
    index("sessions_user_idx").on(table.userId),
    index("sessions_expires_idx").on(table.expiresAt),
  ],
);

export const authChallenges = mysqlTable(
  "auth_challenges",
  {
    idHash: token("id_hash", { length: 64 }).primaryKey(),
    kind: mysqlEnum(["register", "login"]).notNull(),
    challenge: token({ length: 128 }).notNull(),
    expiresAt: datetime("expires_at").notNull(),
  },
  (table) => [index("auth_challenges_expires_idx").on(table.expiresAt)],
);

export const authAttempts = mysqlTable(
  "auth_attempts",
  {
    id: int().autoincrement().primaryKey(),
    kind: mysqlEnum(["login", "recovery", "register"]).notNull(),
    ipHash: token("ip_hash", { length: 64 }).notNull(),
    createdAt: datetime("created_at").notNull(),
  },
  (table) => [index("auth_attempts_lookup_idx").on(table.kind, table.ipHash, table.createdAt)],
);

/** Enlaces de un solo uso para registrar una passkey. Los crea un script. */
export const enrollmentTokens = mysqlTable("enrollment_tokens", {
  tokenHash: token("token_hash", { length: 64 }).primaryKey(),
  userId: int("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: datetime("expires_at").notNull(),
});

// Agenda. Sin borrado en cascada: nada de lo registrado se pierde al borrar otra cosa.

const day = (name: string) => date(name, { mode: "string" });
const money = (name: string) => decimal(name, { precision: 10, scale: 2, mode: "number" });
const userId = () =>
  int("user_id")
    .notNull()
    .references(() => users.id);

/** Meta anual de un área. */
export const goals = mysqlTable("goals", {
  id: int().autoincrement().primaryKey(),
  userId: userId(),
  year: smallint().notNull(),
  area: mysqlEnum(["aprendizaje", "fisico", "proyectos", "ahorro"]).notNull(),
  name: varchar({ length: 150 }).notNull(),
  /** Qué valor la mide, si no se mide con hábitos. */
  metric: mysqlEnum(["weight", "savings", "invested", "spending"]),
  /** Ahorro: cuánto debe crecer al mes. Gastos: el máximo del mes. */
  monthlyAmount: money("monthly_amount"),
  /** Valor al empezar el año. */
  startValue: money("start_value"),
  archivedOn: day("archived_on"),
});

/** Hito de una meta. */
export const milestones = mysqlTable("milestones", {
  id: int().autoincrement().primaryKey(),
  goalId: int("goal_id")
    .notNull()
    .references(() => goals.id),
  name: varchar({ length: 150 }).notNull(),
  dueOn: day("due_on").notNull(),
  status: mysqlEnum(["pending", "done", "dropped"]).notNull().default("pending"),
});

export const habits = mysqlTable("habits", {
  id: int().autoincrement().primaryKey(),
  goalId: int("goal_id")
    .notNull()
    .references(() => goals.id),
  name: varchar({ length: 100 }).notNull(),
  kind: mysqlEnum(["times", "quantity", "rating"]).notNull(),
  /** Solo si se mide por cantidad: «min», «páginas»… */
  unit: varchar({ length: 20 }),
  archivedOn: day("archived_on"),
});

/** Objetivo semanal, válido desde un lunes hasta que empiece otro. */
export const habitTargets = mysqlTable(
  "habit_targets",
  {
    habitId: int("habit_id")
      .notNull()
      .references(() => habits.id),
    fromDay: day("from_day").notNull(),
    /** Veces, cantidad o, si se valora, días perfectos. */
    amount: int().notNull(),
    /** Solo si se valora: días que deben ser perfectos o moderados. */
    goodDays: tinyint("good_days"),
  },
  (table) => [primaryKey({ columns: [table.habitId, table.fromDay] })],
);

/** Registro diario de un hábito: uno por día como mucho. */
export const entries = mysqlTable(
  "entries",
  {
    habitId: int("habit_id")
      .notNull()
      .references(() => habits.id),
    day: day("day").notNull(),
    /** Veces: 1. Cantidad: lo apuntado. Valoración: de 1 (perfecta) a 4 (pésima). */
    value: int().notNull(),
    /** Duración opcional de un entreno. */
    minutes: smallint(),
  },
  (table) => [primaryKey({ columns: [table.habitId, table.day] }), index("entries_day_idx").on(table.day)],
);

/** Peso, ahorro e inversión: un valor por periodo. */
export const metrics = mysqlTable(
  "metrics",
  {
    id: int().autoincrement().primaryKey(),
    userId: userId(),
    kind: mysqlEnum(["weight", "savings", "invested"]).notNull(),
    /** Peso: el sábado de ese fin de semana. Dinero: el día 1 del mes. */
    period: day("period").notNull(),
    value: money("value").notNull(),
  },
  (table) => [unique("metrics_period_unique").on(table.userId, table.kind, table.period)],
);

/** Cada gasto, para compararlo con el máximo del mes. */
export const expenses = mysqlTable(
  "expenses",
  {
    id: int().autoincrement().primaryKey(),
    userId: userId(),
    day: day("day").notNull(),
    amount: money("amount").notNull(),
    note: varchar({ length: 120 }),
  },
  (table) => [index("expenses_day_idx").on(table.userId, table.day)],
);

/** Revisión del domingo: una por semana. */
export const weeklyReviews = mysqlTable(
  "weekly_reviews",
  {
    userId: userId(),
    /** El lunes de la semana. */
    week: day("week").notNull(),
    wentWell: text("went_well"),
    toAdjust: text("to_adjust"),
    mainProject: varchar("main_project", { length: 100 }),
  },
  (table) => [primaryKey({ columns: [table.userId, table.week] })],
);
