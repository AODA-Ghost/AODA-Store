import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { notifyOwner } from "./_core/notification";

const WHATSAPP_VARS = ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_WHATSAPP_FROM", "OWNER_WHATSAPP_TO"];

beforeEach(() => {
  for (const name of WHATSAPP_VARS) {
    if (name in process.env) delete process.env[name];
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("notifyOwner", () => {
  it("não rebenta sem variáveis configuradas e usa fallback para log", async () => {
    const warn = vi.spyOn(console, "info").mockImplementation(() => {});
    await expect(notifyOwner({ title: "AODA / nova encomenda", content: "AODA-TESTE · 20000 Kz" })).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
  });

  it("não lança erros (ex.: rede) ao tentar enviar — falha silenciosa em warn", async () => {
    process.env.TWILIO_ACCOUNT_SID = "ACxxxxxxxx";
    process.env.TWILIO_AUTH_TOKEN = "token";
    process.env.TWILIO_WHATSAPP_FROM = "+14155555555";
    process.env.OWNER_WHATSAPP_TO = "+244900000000";
    const fallback = vi.spyOn(console, "info").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const failingSend = () => Promise.reject(new Error("network down"));
    await expect(notifyOwner({ title: "AODA / nova encomenda", content: "teste" }, failingSend)).resolves.toBeUndefined();
    expect(fallback).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
  });
});