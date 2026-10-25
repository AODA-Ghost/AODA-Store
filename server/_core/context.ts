import type { Request, Response } from "express";
import { getProfile, upsertProfile } from "../db";
import { supabaseAuth } from "../supabase";
import type { Profile } from "../../drizzle/schema";

export type TrpcContext = { req: Request; res: Response; user: Profile | null; accessToken: string | null };
function bearer(req: Request) { const value = req.headers.authorization; return value?.startsWith("Bearer ") ? value.slice(7).trim() || null : null; }
export async function createContext({ req, res }: { req: Request; res: Response }): Promise<TrpcContext> {
  const accessToken = bearer(req);
  if (!accessToken || !supabaseAuth) {
    return { req, res, user: null, accessToken };
  }
  
  try {
    const { data, error } = await supabaseAuth.auth.getUser(accessToken);
    if (error || !data.user?.id || !data.user.email) {
      return { req, res, user: null, accessToken };
    }
    
    try {
      const fallbackName = data.user.user_metadata?.name || data.user.email?.split("@")[0] || "Cliente AODA";
      const user = await getProfile(data.user.id) || await upsertProfile({
        id: data.user.id,
        email: data.user.email || `${data.user.id}@local.aoda`,
        name: fallbackName,
        role: "client",
      });
      return { req, res, user: user || null, accessToken };
    } catch (dbError) {
      console.error("[Context DB Error]", dbError);
      return { req, res, user: null, accessToken };
    }
  } catch (authError) {
    console.error("[Context Auth Error]", authError);
    return { req, res, user: null, accessToken };
  }
}
