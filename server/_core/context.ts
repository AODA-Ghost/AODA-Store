import type { Request, Response } from "express";
import { getProfile } from "../db";
import { readSessionCookie, verifySessionToken } from "../auth";
import type { Profile } from "../../drizzle/schema";

export type TrpcContext = { req: Request; res: Response; user: Profile | null };

export async function createContext({ req, res }: { req: Request; res: Response }): Promise<TrpcContext> {
  const token = readSessionCookie(req.headers.cookie);
  if (!token) {
    return { req, res, user: null };
  }

  const userId = await verifySessionToken(token);
  if (!userId) {
    return { req, res, user: null };
  }

  try {
    const user = await getProfile(userId);
    return { req, res, user: user ?? null };
  } catch (error) {
    console.error("[Context DB Error]", error);
    return { req, res, user: null };
  }
}
