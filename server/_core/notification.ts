import https from "node:https";

export type OwnerNotification = {
  title: string;
  content: string;
};

function twilioWhatsAppConfig() {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_WHATSAPP_FROM?.trim()?.replace(/^whatsapp:/, "");
  const to = process.env.OWNER_WHATSAPP_TO?.trim()?.replace(/^whatsapp:/, "");
  if (!sid || !token || !from || !to) return null;
  return { sid, token, from, to };
}

function sendTwilioWhatsApp(message: string) {
  return new Promise<void>((resolve, reject) => {
    const config = twilioWhatsAppConfig();
    if (!config) {
      resolve();
      return;
    }
    const payload = new URLSearchParams({ From: `whatsapp:${config.from}`, To: `whatsapp:${config.to}`, Body: message }).toString();
    const request = https.request({
      host: "api.twilio.com",
      path: `/2010-04-01/Accounts/${encodeURIComponent(config.sid)}/Messages.json`,
      method: "POST",
      timeout: 8000,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Content-Length": Buffer.byteLength(payload),
        Authorization: `Basic ${Buffer.from(`${config.sid}:${config.token}`).toString("base64")}`,
      },
    }, (response) => {
      let body = "";
      response.on("data", (chunk) => { body += chunk; });
      response.on("end", () => {
        const ok = response.statusCode !== undefined && response.statusCode >= 200 && response.statusCode < 300;
        if (ok) resolve();
        else reject(new Error(`WhatsApp API respondeu ${response.statusCode}: ${body.slice(0, 200)}`));
      });
    });
    request.on("timeout", () => request.destroy(new Error("Tempo limite (8s) ao enviar a notificação.")));
    request.on("error", reject);
    request.write(payload);
    request.end();
  });
}

export async function notifyOwner(notification: OwnerNotification, send: (message: string) => Promise<void> = sendTwilioWhatsApp): Promise<void> {
  const message = `${notification.title}\n${notification.content}`;
  const config = twilioWhatsAppConfig();
  if (!config) {
    console.info(`[Owner notification] ${notification.title}: ${notification.content}`);
    return;
  }
  try {
    await send(message);
  } catch (error) {
    console.warn("[Owner notification] Falha ao notificar por WhatsApp:", error instanceof Error ? error.message : String(error));
  }
}