import { config } from '../../config.js';

export function isGatewayEnabled(): boolean {
  return Boolean(config.whatsGatewayUrl);
}

function gatewayHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.whatsGatewayApiKey) {
    headers['x-api-key'] = config.whatsGatewayApiKey;
    headers['Authorization'] = `Bearer ${config.whatsGatewayApiKey}`;
  }
  return headers;
}

export async function getGatewayStatus() {
  const res = await fetch(
    `${config.whatsGatewayUrl}/api/sessions/${encodeURIComponent(config.whatsGatewaySession)}/status`,
    { headers: gatewayHeaders() }
  );
  if (!res.ok) throw new Error(`Gateway status HTTP ${res.status}`);
  return (await res.json()) as {
    status: string;
    qr?: string;
    qrDataUrl?: string;
    phone?: string;
  };
}

export async function sendViaGateway(to: string, text: string): Promise<void> {
  const res = await fetch(`${config.whatsGatewayUrl}/api/messages/send`, {
    method: 'POST',
    headers: gatewayHeaders(),
    body: JSON.stringify({
      sessionId: config.whatsGatewaySession,
      to,
      text,
    }),
  });
  if (!res.ok) {
    throw new Error(`Gateway send HTTP ${res.status}`);
  }
}

export async function disconnectGateway(): Promise<void> {
  await fetch(
    `${config.whatsGatewayUrl}/api/sessions/${encodeURIComponent(config.whatsGatewaySession)}/logout`,
    { method: 'POST', headers: gatewayHeaders() }
  );
}
