import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

import postgres from "postgres";
import fs from "node:fs";
import path from "node:path";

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

async function run() {
  const parsed = new URL(process.env.DATABASE_URL!);
  const password = parsed.password;
  const projectRef = "mgepnitymsldzotgmmub";
  const user = `postgres.${projectRef}`;
  
  // Test pooler with ipv4first on standard regions
  const regions = ["sa-east-1", "eu-central-1", "eu-west-1", "eu-west-3", "us-east-1"];
  for (const region of regions) {
    const host = `aws-0-${region}.pooler.supabase.com`;
    console.log(`Testing with ipv4first on ${region} (${host}:6543)...`);
    try {
      const sql = postgres({
        host,
        port: 6543,
        database: "postgres",
        username: user,
        password: password,
        ssl: "require",
        prepare: false,
        connect_timeout: 4,
        max: 1
      });
      const res = await sql`select version()`;
      console.log(`>>> SUCCESS on ${region}! PostgreSQL Version:`, res[0].version.slice(0, 40));
      
      const tables = await sql`
        select table_name from information_schema.tables where table_schema = 'public' order by table_name;
      `;
      console.log("Tables in DB:", tables.map(t => t.table_name));

      const cols = await sql`
        select column_name, data_type, is_nullable, column_default
        from information_schema.columns
        where table_schema = 'public' and table_name = 'inventory_products'
        order by ordinal_position;
      `;
      console.log("inventory_products columns:", cols);

      const indexes = await sql`
        select indexname, indexdef
        from pg_indexes
        where schemaname = 'public' and tablename = 'inventory_products';
      `;
      console.log("inventory_products indexes:", indexes);

      await sql.end();
      return { region, host };
    } catch (e: any) {
      console.log(`Failed on ${region}:`, e.message || e.code);
    }
  }

  // Also test direct connection with ipv4first (in case direct has IPv4 or fails)
  console.log("Testing direct connection with ipv4first...");
  try {
    const sqlDirect = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, connect_timeout: 4 });
    const res = await sqlDirect`select version()`;
    console.log(">>> SUCCESS on direct connection!", res[0]);
    await sqlDirect.end();
  } catch (e: any) {
    console.log("Direct connection failed:", e.message || e.code);
  }
}

run();
