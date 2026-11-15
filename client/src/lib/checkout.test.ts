import { describe, expect, it } from "vitest";
import { buildOrderWhatsAppMessage, buildOrderWhatsAppUrl, DEFAULT_BANK_DETAILS, formatIban, getBankDetails, getWhatsAppNumber } from "./checkout";

describe("checkout público", () => {

  it("usa exactamente o número de WhatsApp oficial", () => {
    expect(getWhatsAppNumber()).toBe("244900000000");
  });

  it("cria o link do WhatsApp com a mensagem codificada e o número da encomenda", () => {
    const message = buildOrderWhatsAppMessage("AODA-ABC123");
    const url = buildOrderWhatsAppUrl("AODA-ABC123");

    expect(message).toContain("AODA-ABC123");
    expect(url).toBe(`https://wa.me/244900000000?text=${encodeURIComponent(message)}`);
    expect(url).toContain("AODA-ABC123");
  });

  it("mantém o IBAN oficial sem alterar nenhum dígito", () => {
    const bank = getBankDetails();

    expect(bank.iban).toBe(DEFAULT_BANK_DETAILS.iban);
    expect(bank.iban).toBe("AO06005500005258779510183");
    expect(bank.displayIban).toBe("AO06 0055 0000 5258 7795 1018 3");
    expect(formatIban("AO06 0055 0000 5258 7795 1018 3")).toBe("AO06 0055 0000 5258 7795 1018 3");
  });

  it("expõe os dados bancários oficiais", () => {
    const bank = getBankDetails();

    expect(bank.name).toBe("Banco Atlântico");
    expect(bank.accountHolder).toBe("Stefanio Elisandro Suluka Costa");
  });
});
