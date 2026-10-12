import { createClient } from "@supabase/supabase-js";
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

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

console.log("Supabase URL present:", Boolean(supabaseUrl));
console.log("Supabase Key present:", Boolean(supabaseKey));

async function checkRest() {
  if (!supabaseUrl || !supabaseKey) return;
  const client = createClient(supabaseUrl, supabaseKey);
  const { data, error } = await client.from("inventory_products").select("*").limit(5);
  console.log("REST /inventory_products data count:", data?.length);
  console.log("REST error:", error);

  const profilesRes = await client.from("profiles").select("*").limit(5);
  console.log("REST /profiles data count:", profilesRes.data?.length);
  console.log("REST profiles error:", profilesRes.error);
}

checkRest();
