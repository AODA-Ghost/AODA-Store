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
  "eu-west-1",
  "eu-west-2",
  "eu-west-3",
  "eu-central-1",
  "eu-north-1",
  "sa-east-1",
  "us-east-1",
  "us-west-1",
  "ap-southeast-1"
];

async function testRegions() {
  const parsed = new URL(process.env.DATABASE_URL!);
  const password = parsed.password;
  const projectRef = parsed.hostname.split(".")[1] || "mgepnitymsldzotgmmub";
  const user = `postgres.${projectRef}`;

  for (const region of regions) {
    const host = `aws-0-${region}.pooler.supabase.com`;
    console.log(`Testing pooler host: ${host} ...`);
    const connStr = `postgresql://${user}:${encodeURIComponent(password)}@${host}:6543/postgres?sslmode=require`;
    const sql = postgres(connStr, { max: 1, prepare: false, connect_timeout: 4 });
    try {
      const res = await sql`select 1 as ok`;
      console.log(`>>> SUCCESS on region: ${region} with host: ${host} (port 6543)`);
      await sql.end();
      return { region, host, port: 6543, user };
    } catch (err: any) {
      console.log(`Failed on ${region}: ${err.message || err.code}`);
      await sql.end({ timeout: 1 }).catch(() => {});
    }
  }
  return null;
}

testRegions().then(res => {
  console.log("Result:", res);
});
