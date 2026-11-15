type PublicEnv = Record<string, string | undefined>;

export const DEFAULT_WHATSAPP_NUMBER = "244900000000";
export const DEFAULT_BANK_DETAILS = {
  name: "Banco Atlântico",
  accountHolder: "Stefanio Elisandro Suluka Costa",
  iban: "AO06005500005258779510183",
} as const;

function publicValue(key: string, fallback: string) {
  const env: PublicEnv = (import.meta as ImportMeta & { env?: PublicEnv }).env ?? {};
  const value = env[key];
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export function getWhatsAppNumber() {
  return publicValue("VITE_WHATSAPP_NUMBER", DEFAULT_WHATSAPP_NUMBER).replace(/\D/g, "");
}

export function getBankDetails() {
  const iban = publicValue("VITE_BANK_IBAN", DEFAULT_BANK_DETAILS.iban).replace(/\s+/g, "").toUpperCase();
  return {
    name: publicValue("VITE_BANK_NAME", DEFAULT_BANK_DETAILS.name),
    accountHolder: publicValue("VITE_BANK_ACCOUNT_HOLDER", DEFAULT_BANK_DETAILS.accountHolder),
    iban,
    displayIban: formatIban(iban),
  };
}

export function formatIban(iban: string) {
  return iban.replace(/\s+/g, "").toUpperCase().replace(/(.{4})/g, "$1 ").trim();
}

export function buildOrderWhatsAppMessage(orderNumber: string) {
  return `Olá, sou cliente da AODA. Enviei o comprovativo da encomenda ${orderNumber}. Podem confirmar, por favor?`;
}

export function buildOrderWhatsAppUrl(orderNumber: string, number = getWhatsAppNumber()) {
  return `https://wa.me/${number}?text=${encodeURIComponent(buildOrderWhatsAppMessage(orderNumber))}`;
}
