import { describe, expect, it } from "vitest";
import { TRPCClientError } from "@trpc/client";
import { UNAUTHED_ERR_MSG } from "@shared/const";
import { shouldRedirectToLogin } from "./authRedirect";

describe("auth redirect guard", () => {
  it("não redireciona em páginas públicas", () => {
    const error = new TRPCClientError(UNAUTHED_ERR_MSG);

    expect(shouldRedirectToLogin(error, "/login")).toBe(false);
    expect(shouldRedirectToLogin(error, "/")).toBe(false);
    expect(shouldRedirectToLogin(error, "/shop")).toBe(false);
  });

  it("não redireciona quando há sessão ativa válida", () => {
    const error = new TRPCClientError(UNAUTHED_ERR_MSG);

    expect(shouldRedirectToLogin(error, "/account", true)).toBe(false);
    expect(shouldRedirectToLogin(error, "/admin", true)).toBe(false);
  });

  it("redireciona apenas para páginas protegidas quando não há sessão", () => {
    const error = new TRPCClientError(UNAUTHED_ERR_MSG);

    expect(shouldRedirectToLogin(error, "/account")).toBe(true);
    expect(shouldRedirectToLogin(error, "/admin")).toBe(true);
  });
});
