import "../_core/env";
import { ensureAdminAccount } from "../db";
import { hashPassword } from "../auth";

async function main() {
  const [email, password, name] = process.argv.slice(2);

  if (!email || !password) {
    console.error("Uso: pnpm create-admin <email> <password> [nome]");
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("A palavra-passe deve ter pelo menos 8 caracteres.");
    process.exit(1);
  }

  const profile = await ensureAdminAccount({
    email,
    password,
    passwordHash: await hashPassword(password),
    name,
  });

  if (!profile) {
    console.error("Não foi possível criar o administrador. Verifica DATABASE_URL.");
    process.exit(1);
  }

  console.log(`Administrador garantido: ${profile.email} (${profile.id})`);
  process.exit(0);
}

void main();
