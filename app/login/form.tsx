"use client";

import { useActionState } from "react";
import { login } from "../auth/actions";

export function LoginForm() {
  const [message, action, pending] = useActionState(login, "");
  return (
    <form action={action} className="form mt-5">
      <label>Usuário
        <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={128} />
      </label>
      <label>Senha
        <input name="password" type="password" autoComplete="current-password" required maxLength={256} />
      </label>
      <label>Código do autenticador
        <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} />
      </label>
      {message && <p role="alert" className="text-sm text-rose-300">{message}</p>}
      <button className="primary-button" type="submit" disabled={pending}>{pending ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}
