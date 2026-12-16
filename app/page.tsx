import { Dashboard } from "./dashboard";

export const dynamic = "force-dynamic";

export default function Home() {
  const profile = {
    name: process.env.ORGANIZE_PROFILE_NAME?.trim() || "Usuário",
    email: process.env.ORGANIZE_PROFILE_EMAIL?.trim() || "usuario@example.com",
  };
  return <Dashboard initialTime={new Date().toISOString()} profile={profile} />;
}
