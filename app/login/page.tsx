import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { readSession } from "../auth/store";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Entrar | Organize" };

export default async function LoginPage() {
  if (await readSession()) redirect("/");
  return (
    <main className="shell login-shell">
      <section className="panel login-panel" aria-labelledby="login-title">
        <h1 id="login-title" className="page-title">Entrar no Organize</h1>
        <LoginForm />
      </section>
    </main>
  );
}
