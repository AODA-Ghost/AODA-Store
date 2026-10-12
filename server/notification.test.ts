import https from "node:https";
import { EventEmitter } from "node:events";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { notifyOwner } from "./_core/notification";

const WHATSAPP_VARS = [
  "TWILIO_ACCOUNT_SID",
  "TWILIO_AUTH_TOKEN",
  "TWILIO_WHATSAPP_FROM",
  "OWNER_WHATSAPP_TO",
  "TWILIO_CONTENT_SID_NEW_ORDER",
  "TWILIO_CONTENT_SID_LOW_STOCK",
  "TWILIO_CONTENT_SID_PROOF",
];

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
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    await expect(notifyOwner({ title: "AODA / nova encomenda", content: "AODA-TESTE · 20000 Kz" })).resolves.toBeUndefined();
    expect(info).toHaveBeenCalled();
  });

  it("não lança erros quando o envio falha e regista erro", async () => {
    process.env.TWILIO_ACCOUNT_SID = "ACxxxxxxxx";
    process.env.TWILIO_AUTH_TOKEN = "token";
    process.env.TWILIO_WHATSAPP_FROM = "+14155555555";
    process.env.OWNER_WHATSAPP_TO = "+244900000000";
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const failingSend = () => Promise.reject(new Error("network down"));
    await expect(notifyOwner({ title: "AODA / nova encomenda", content: "teste" }, failingSend)).resolves.toBeUndefined();
    expect(info).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalled();
  });

  it("envia texto livre quando não há template Twilio configurado", async () => {
    process.env.TWILIO_ACCOUNT_SID = "ACxxxxxxxx";
    process.env.TWILIO_AUTH_TOKEN = "token";
    process.env.TWILIO_WHATSAPP_FROM = "+14155555555";
    process.env.OWNER_WHATSAPP_TO = "+244900000000";

    const requestSpy = vi.spyOn(https, "request").mockImplementation((_options, callback) => {
      const response = new EventEmitter() as any;
      response.statusCode = 200;
      const request = new EventEmitter() as any;
      request.write = vi.fn();
      request.end = vi.fn(() => {
        setImmediate(() => {
          response.emit("data", Buffer.from(JSON.stringify({ sid: "SM123" })));
          response.emit("end");
        });
        callback(response);
      });
      return request;
    });

    await expect(notifyOwner({ title: "AODA / nova encomenda", content: "AODA-TESTE · 20000 Kz" })).resolves.toBeUndefined();
    const request = requestSpy.mock.results[0]?.value as any;
    const payload = request.write.mock.calls[0][0] as string;
    const params = new URLSearchParams(payload);
    expect(params.get("Body")).toContain("AODA / nova encomenda");
    expect(params.has("ContentSid")).toBe(false);
  });

  it("envia template Twilio com ContentSid e ContentVariables quando está configurado", async () => {
    process.env.TWILIO_ACCOUNT_SID = "ACxxxxxxxx";
    process.env.TWILIO_AUTH_TOKEN = "token";
    process.env.TWILIO_WHATSAPP_FROM = "+14155555555";
    process.env.OWNER_WHATSAPP_TO = "+244900000000";
    process.env.TWILIO_CONTENT_SID_NEW_ORDER = "HX123";

    const requestSpy = vi.spyOn(https, "request").mockImplementation((_options, callback) => {
      const response = new EventEmitter() as any;
      response.statusCode = 200;
      const request = new EventEmitter() as any;
      request.write = vi.fn();
      request.end = vi.fn(() => {
        setImmediate(() => {
          response.emit("data", Buffer.from(JSON.stringify({ sid: "SM123" })));
          response.emit("end");
        });
        callback(response);
      });
      return request;
    });

    await expect(notifyOwner({ title: "AODA / nova encomenda", content: "AODA-TESTE · 20000 Kz", templateKey: "new-order" })).resolves.toBeUndefined();
    const request = requestSpy.mock.results[0]?.value as any;
    const payload = request.write.mock.calls[0][0] as string;
    const params = new URLSearchParams(payload);
    expect(params.get("ContentSid")).toBe("HX123");
    expect(params.get("ContentVariables")).toContain("order_number");
    expect(params.has("Body")).toBe(false);
  });
});