"use server";

import { verify as verifyPassword } from "@node-rs/argon2";
import { verify } from "otplib";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionCookie, sessionCookieOptions } from "./cookie";
import { allowLoginAttempt, createSession, loginCredentials, readSession, revokeSession } from "./store";

const loginError = "Não foi possível entrar. Confira os dados e tente novamente.";

export async function login(_previous: string, form: FormData) {
  const username = form.get("username");
  const password = form.get("password");
  const code = form.get("code");
  if (typeof username !== "string" || username.length > 128 ||
      typeof password !== "string" || password.length > 256 ||
      typeof code !== "string" || !/^\d{6}$/.test(code)) return loginError;

  try {
    const credential = loginCredentials();
    if (!await allowLoginAttempt(credential.version)) return loginError;

    const passwordMatches = await verifyPassword(credential.passwordHash, password);
    if (!passwordMatches || username !== credential.username) return loginError;

    const result = await verify({ secret: credential.totpSecret, token: code, epochTolerance: 30 });
    if (!result.valid || !("timeStep" in result) || !await createSession(credential.version, result.timeStep)) return loginError;
  } catch {
    return "Login temporariamente indisponível.";
  }

  redirect("/");
}

export async function refreshSession() {
  const session = await readSession();
  if (session) (await cookies()).set(sessionCookie, session.token, sessionCookieOptions);
}

async function logout(all: boolean) {
  const session = await readSession();
  if (session) await revokeSession(session.tokenHash, all);
  (await cookies()).set(sessionCookie, "", { ...sessionCookieOptions, maxAge: 0 });
  redirect("/login");
}

export async function logoutCurrent() { await logout(false); }

export async function logoutAll() { await logout(true); }
