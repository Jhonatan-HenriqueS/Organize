import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "@fontsource-variable/instrument-sans/wght.css";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Organize | Gestão pessoal",
  description: "Painel pessoal de finanças, rotina e atividades.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={GeistSans.variable}>{children}</body>
    </html>
  );
}
