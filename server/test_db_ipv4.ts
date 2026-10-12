import path from "node:path";
import fs from "node:fs";
import postgres from "postgres";
import { createConnection } from "node:net";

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

async function testConnection() {
  console.log("=== Teste de Conexão ao Banco ===\n");

  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL não definido");
    return;
  }

  console.log("Tentando conectar...");
  console.log("Host: db.mgepnitymsldzotgmmub.supabase.co:5432\n");

  try {
    console.log("1️⃣  Teste com socket customizado (IPv4 forçado):");
    const sql = postgres(process.env.DATABASE_URL, {
      max: 1,
      prepare: false,
      connect_timeout: 10,
      socket: async (options: any) => {
        const { host, port } = options;
        return new Promise((resolve, reject) => {
          const socket = createConnection({ 
            host, 
            port, 
            family: 4,
            timeout: 10000 
          });
          socket.on("error", reject);
          socket.on("connect", () => resolve(socket));
        });
      },
    } as any);

    const result = await sql`SELECT 1 as test`;
    console.log("   ✓ Conexão bem-sucedida!");
    console.log("   Resultado:", result);
    await sql.end();
  } catch (error1) {
    console.log("   ❌ Falha com socket customizado:");
    if (error1 instanceof Error) {
      const code = typeof error1 === "object" && "code" in error1 ? String((error1 as { code?: string }).code) : undefined;
      console.log("   Erro:", code || "Desconhecido");
      console.log("   Mensagem:", error1.message.split("\n")[0]);
    }

    try {
      console.log("\n2️⃣  Teste sem restrição de família IP:");
      const sql = postgres(process.env.DATABASE_URL, {
        max: 1,
        prepare: false,
        connect_timeout: 10,
      });

      const result = await sql`SELECT 1 as test`;
      console.log("   ✓ Conexão bem-sucedida!");
      console.log("   Resultado:", result);
      await sql.end();
    } catch (error2) {
      console.log("   ❌ Falha sem restrição:");
      if (error2 instanceof Error) {
        const code = typeof error2 === "object" && "code" in error2 ? String((error2 as { code?: string }).code) : undefined;
        console.log("   Erro:", code || "Desconhecido");
        console.log("   Mensagem:", error2.message.split("\n")[0]);
      }

      console.log("\n⚠️  Não foi possível conectar ao banco de dados.");
      console.log("\nPossíveis causas:");
      console.log("1. Sua rede bloqueia IPv6 (muito comum em redes corporativas/móveis)");
      console.log("2. Firewall/proxy bloqueando porta 5432");
      console.log("3. Credenciais inválidas no Supabase");
      console.log("\nOpções:");
      console.log("A. Usar VPN que desbloqueie IPv6");
      console.log("B. Usar proxy SSH/tunnel para conectar ao banco");
      console.log("C. Configurar Supabase com IP whitelist permitindo sua máquina");
      console.log("D. Usar Supabase localmente com Docker");
    }
  }
}

testConnection().catch(console.error);

