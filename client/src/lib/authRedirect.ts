import { TRPCClientError } from "@trpc/client";
import { UNAUTHED_ERR_MSG } from "@shared/const";

const PUBLIC_PATHS = new Set([
  "/",
  "/login",
  "/shop",
  "/story",
  "/contact",
  "/cart",
  "/casacos",
  "/casaco",
  "/objetos",
  "/objeto",
]);

export function shouldRedirectToLogin(
  error: unknown,
  pathname = typeof window !== "undefined" ? window.location.pathname : "/",
  hasActiveSession = false,
) {
  if (!(error instanceof TRPCClientError)) return false;

  const normalizedPath = pathname.split("?")[0].split("#")[0].toLowerCase();
  if (hasActiveSession) return false;
  if (normalizedPath === "/login" || PUBLIC_PATHS.has(normalizedPath)) return false;

  return error.message === UNAUTHED_ERR_MSG;
}
