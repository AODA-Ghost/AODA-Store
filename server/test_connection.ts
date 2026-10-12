import postgres from "postgres";
import fs from "node:fs";
import path from "node:path";

// Read .env.local manually if not in process.env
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
  console.log("DATABASE_URL present:", Boolean(process.env.DATABASE_URL));
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set");
    return;
  }

  const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 10 });
  try {
    const v = await sql`select version()`;
    console.log("PostgreSQL Version:", v[0]?.version?.slice(0, 40));

    const tables = await sql`
      select table_name 
      from information_schema.tables 
      where table_schema = 'public'
      order by table_name;
    `;
    console.log("Tables:", tables.map(t => t.table_name));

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
  } catch (err) {
    console.error("DB error:", err);
  } finally {
    await sql.end();
  }
}

run();
