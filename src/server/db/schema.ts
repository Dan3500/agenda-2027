import {
  customType,
  datetime,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  varchar,
} from "drizzle-orm/mysql-core";

// Las tablas de dominio llegan en la tarea 12.
// Todas las fechas se guardan en UTC y las pone la app, no la base de datos.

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
