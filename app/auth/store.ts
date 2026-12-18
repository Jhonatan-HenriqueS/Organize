import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "../database";
import { sessionCookie, sessionCookieOptions } from "./cookie";


export function loginCredentials() {
  const username = process.env.ORGANIZE_LOGIN_USERNAME;
  const passwordHash = process.env.ORGANIZE_PASSWORD_HASH;
  const totpSecret = process.env.ORGANIZE_TOTP_SECRET;

  if (!username || !passwordHash?.startsWith("$argon2id$") || !totpSecret?.match(/^[A-Z2-7]{32,}$/)) {
    throw new Error("Incomplete Organize authentication configuration.");
  }

  return { username, passwordHash, totpSecret, version: digest(JSON.stringify([username, passwordHash, totpSecret])) };
}

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function allowLoginAttempt(version: string) {
  const incoming = await headers();
  const client = process.env.VERCEL === "1" ? incoming.get("x-vercel-forwarded-for") : null;
  const clientHash = digest(version + ":" + (client?.split(",")[0]?.trim() || "local"));
  const result = await db().query(
    `INSERT INTO organize_login_limits (client_hash, attempts, reset_at)
     VALUES ($1, 1, now() + interval '10 minutes')
     ON CONFLICT (client_hash) DO UPDATE
     SET attempts = CASE WHEN organize_login_limits.reset_at <= now() THEN 1
                         ELSE organize_login_limits.attempts + 1 END,
         reset_at = CASE WHEN organize_login_limits.reset_at <= now() THEN now() + interval '10 minutes'
                         ELSE organize_login_limits.reset_at END
     WHERE organize_login_limits.reset_at <= now() OR organize_login_limits.attempts < 8
     RETURNING client_hash`,
    [clientHash],
  );
  return result.rowCount === 1;
}

export async function createSession(version: string, timeStep: number) {
  const token = randomBytes(32).toString("base64url");
  const result = await db().query(
    `WITH claimed_code AS (
       INSERT INTO organize_totp_state (credential_version, last_step) VALUES ($1, $2)
       ON CONFLICT (credential_version) DO UPDATE SET last_step = EXCLUDED.last_step
       WHERE organize_totp_state.last_step < EXCLUDED.last_step
       RETURNING credential_version
     )
     INSERT INTO organize_sessions (token_hash, credential_version)
     SELECT $3, credential_version FROM claimed_code
     RETURNING token_hash`,
    [version, timeStep, digest(token)],
  );
  if (result.rowCount !== 1) return false;
  (await cookies()).set(sessionCookie, token, sessionCookieOptions);
  return true;
}

export async function readSession() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;

  const tokenHash = digest(token);
  const { version } = loginCredentials();
  const result = await db().query(
    "SELECT 1 FROM organize_sessions WHERE token_hash = $1 AND credential_version = $2",
    [tokenHash, version],
  );
  return result.rowCount === 1 ? { token, tokenHash } : null;
}

export async function revokeSession(tokenHash: string, all: boolean) {
  if (all) await db().query("DELETE FROM organize_sessions");
  else await db().query("DELETE FROM organize_sessions WHERE token_hash = $1", [tokenHash]);
}
