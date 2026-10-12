import dns from "node:dns/promises";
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

async function checkWithIpv4() {
  const parsed = new URL(process.env.DATABASE_URL!);
  const password = parsed.password;
  const projectRef = "mgepnitymsldzotgmmub";
  const user = `postgres.${projectRef}`;

  for (const region of regions) {
    const host = `aws-0-${region}.pooler.supabase.com`;
    let ips: string[] = [];
    try {
      ips = await dns.resolve4(host);
    } catch {
      continue;
    }
    if (!ips.length) continue;

    for (const ip of ips) {
      for (const port of [6543, 5432]) {
        try {
          const sql = postgres({
            host: ip,
            port,
            database: "postgres",
            username: user,
            password,
            ssl: { rejectUnauthorized: false, servername: host },
            prepare: false,
            connect_timeout: 3,
            max: 1
          });
          const res = await sql`select 1 as ok`;
          console.log(`\n=========================================\n>>> SUCCESS CONNECTED to region: ${region} (${host} -> ${ip}:${port})!\n=========================================\n`);
          await sql.end();
          return { region, host, ip, port };
        } catch (e: any) {
          console.log(`${region} (${ip}:${port}) -> ${e.message}`);
        }
      }
    }
  }
}

checkWithIpv4().then(res => console.log("Final result:", res));
