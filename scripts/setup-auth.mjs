import { readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { input, password } from "@inquirer/prompts";
import { Algorithm, hash } from "@node-rs/argon2";
import { generateSecret, verify } from "otplib";

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  throw new Error("Execute em um terminal local interativo.");
}

const target = resolve(".env.local");
let current = "";
try {
  current = await readFile(target, "utf8");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const replacing = process.argv.includes("--replace");
if (!replacing && /^\s*(?:ORGANIZE_PASSWORD_HASH|ORGANIZE_TOTP_SECRET)\s*=\s*\S/m.test(current)) {
  throw new Error("O login já está configurado. Use --replace para trocar as credenciais e invalidar as sessões.");
}

const owner = await input({
  message: "Usuário exato do Organize",
  validate: (value) => /^[A-Za-z0-9_.-]{1,128}$/.test(value) || "Use letras, números, ponto, hífen ou sublinhado.",
});
const typedPassword = await password({
  message: "Senha do Organize (mantém maiúsculas e minúsculas)",
  validate: (value) => value.length >= 8 && value.length <= 256 || "Use de 8 a 256 caracteres.",
});
const confirmation = await password({ message: "Repita a senha" });
if (typedPassword !== confirmation) throw new Error("As senhas não coincidem.");

const secret = generateSecret();
process.stdout.write(`\nNo Google Authenticator, escolha Inserir chave de configuração.\nNome da conta: Organize (${owner})\nTipo: Baseado em tempo\nChave privada: ${secret}\n\n`);
await input({
  message: "Código de seis dígitos do Google Authenticator",
  validate: async (value) => {
    if (!/^\d{6}$/.test(value)) return "Digite seis dígitos.";
    return (await verify({ secret, token: value, epochTolerance: 30 })).valid || "Código inválido. Confira a chave e tente novamente.";
  },
});

const hashValue = await hash(typedPassword, {
  algorithm: Algorithm.Argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
});

const lines = current.split(/\r?\n/).filter((line) =>
  !/^\s*(?:export\s+)?(?:ORGANIZE_LOGIN_USERNAME|ORGANIZE_PASSWORD_HASH|ORGANIZE_TOTP_SECRET)\s*=/.test(line));
const content = [
  lines.join("\n").trimEnd(),
  `ORGANIZE_LOGIN_USERNAME=${owner}`,
  `ORGANIZE_PASSWORD_HASH=${hashValue.replaceAll("$", "\\$")}`,
  `ORGANIZE_TOTP_SECRET=${secret}`,
  "",
].filter((line, index) => index > 0 || line).join("\n");

const pending = `${target}.setup-${randomUUID()}`;
await writeFile(pending, content, { mode: 0o600, flag: "wx" });
await rename(pending, target);
process.stdout.write("Credenciais salvas em .env.local. Reinicie o servidor e feche este terminal.\n");
