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

const regions = [
  "sa-east-1", "eu-west-1", "eu-west-2", "eu-west-3", "eu-central-1", "eu-central-2", "eu-north-1", "eu-south-1",
  "us-east-1", "us-east-2", "us-west-1", "us-west-2", "ca-central-1",
  "ap-southeast-1", "ap-southeast-2", "ap-northeast-1", "ap-northeast-2", "ap-south-1"
];

async function check() {
  const parsed = new URL(process.env.DATABASE_URL!);
  const password = parsed.password;
  const projectRef = "mgepnitymsldzotgmmub";
  const user = `postgres.${projectRef}`;

  for (const region of regions) {
    const host = `aws-0-${region}.pooler.supabase.com`;
    for (const port of [6543, 5432]) {
      try {
        const sql = postgres({
          host,
          port,
          database: "postgres",
          username: user,
          password,
          ssl: "require",
          prepare: false,
          connect_timeout: 2,
          max: 1
        });
        const res = await sql`select 1 as ok`;
        console.log(`\n=========================================\n>>> MATCH: ${region}:${port}\n=========================================\n`);
        await sql.end();
        return;
      } catch (e: any) {
        console.log(`${region}:${port} -> ${e.message}`);
      }
    }
  }
}

check();
