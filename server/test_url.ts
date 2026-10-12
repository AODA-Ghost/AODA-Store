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

if (process.env.DATABASE_URL) {
  try {
    const parsed = new URL(process.env.DATABASE_URL);
    console.log("Host:", parsed.host);
    console.log("Port:", parsed.port);
    console.log("Protocol:", parsed.protocol);
    console.log("Pathname:", parsed.pathname);
    console.log("Params:", Array.from(parsed.searchParams.keys()));
  } catch (e) {
    console.error("URL parse error:", e);
  }
} else {
  console.log("DATABASE_URL not set");
}
