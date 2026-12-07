import { hashPassword } from "./auth";
import { ensureAdminAccount } from "./db";

/**
 * Cria/atualiza o administrador definido por ADMIN_EMAIL + ADMIN_PASSWORD.
 * Serve para o primeiro acesso em produção, sem depender de um registo prévio.
 * Remove as variáveis do Render depois do primeiro arranque.
 */
export async function bootstrapAdminFromEnv() {
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) return;

  if (password.length < 8) {
    console.warn("[bootstrap] ADMIN_PASSWORD ignorada: usa pelo menos 8 caracteres.");
    return;
  }

  try {
    const profile = await ensureAdminAccount({
      email,
      password,
      passwordHash: await hashPassword(password),
      name: process.env.ADMIN_NAME?.trim(),
    });
    console.log(`[bootstrap] Administrador garantido: ${profile?.email ?? email}`);
  } catch (error) {
    console.error("[bootstrap] Não foi possível criar o administrador:", error);
  }
}
