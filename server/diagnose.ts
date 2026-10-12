import path from "node:path";
import fs from "node:fs";

// Load .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

console.log("=== AODA Diagnóstico de Configuração ===\n");
console.log("DATABASE_URL:", process.env.DATABASE_URL ? "✓ Carregado" : "✗ Não encontrado");
console.log("SUPABASE_URL:", process.env.SUPABASE_URL ? "✓ Carregado" : "✗ Não encontrado");
console.log("SUPABASE_SERVICE_ROLE_KEY:", process.env.SUPABASE_SERVICE_ROLE_KEY ? "✓ Carregado" : "✗ Não encontrado");
console.log("VITE_SUPABASE_URL:", process.env.VITE_SUPABASE_URL ? "✓ Carregado" : "✗ Não encontrado");
console.log("VITE_SUPABASE_ANON_KEY:", process.env.VITE_SUPABASE_ANON_KEY ? "✓ Carregado" : "✗ Não encontrado");

if (process.env.DATABASE_URL) {
  try {
    const url = new URL(process.env.DATABASE_URL);
    console.log("\nDatabase URL Parser:");
    console.log("  Protocol:", url.protocol);
    console.log("  Host:", url.hostname);
    console.log("  Port:", url.port);
    console.log("  User:", url.username ? "✓ Configurado" : "✗ Ausente");
  } catch (e) {
    console.log("\n✗ DATABASE_URL inválida:", e instanceof Error ? e.message : e);
  }
}

console.log("\n=== Próximos passos ===");
console.log("Se DATABASE_URL não estiver carregado:");
console.log("1. Verifique se .env.local existe no root");
console.log("2. Execute: npm run dev");
console.log("\nSe houver ENETUNREACH:");
console.log("1. Problema de conectividade IPv6");
console.log("2. Tente forçar IPv4");
