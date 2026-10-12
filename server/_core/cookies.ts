import type { Request } from "express";
import { ONE_YEAR_MS } from "@shared/const";

export function getSessionCookieOptions(req: Request) {
  const forwardedProto = req.headers["x-forwarded-proto"];
  const protocol = Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto || req.protocol;
  const secure = protocol === "https";

  return {
    httpOnly: true,
    secure,
    sameSite: secure ? ("none" as const) : ("lax" as const),
    path: "/",
    maxAge: ONE_YEAR_MS,
  };
}
