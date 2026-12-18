import { redirect } from "next/navigation";
import { readSession } from "./auth/store";
import { getDashboardData } from "./data";
import { Dashboard } from "./dashboard";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (!await readSession()) redirect("/login");
  const profile = {
    name: process.env.ORGANIZE_PROFILE_NAME?.trim() || "Usuário",
    email: process.env.ORGANIZE_PROFILE_EMAIL?.trim() || "usuario@example.com",
  };
  return <Dashboard initialTime={new Date().toISOString()} profile={profile} initialData={await getDashboardData()} />;
}
