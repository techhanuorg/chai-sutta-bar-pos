import { sendWhatsAppMessage } from './baileysClient.js';

interface QueuedMessage {
  to: string;
  text: string;
}

const queue: QueuedMessage[] = [];
let processing = false;

export function enqueueWhatsAppMessage(to: string, text: string): void {
  if (!to || !text) return;
  queue.push({ to, text });
  if (!processing) {
    void processQueue();
  }
}

async function processQueue(): Promise<void> {
  processing = true;
  while (queue.length > 0) {
    const item = queue.shift();
    if (!item) break;
    try {
      await sendWhatsAppMessage(item.to, item.text);
    } catch (err) {
      console.error('[MessageQueue] Failed to send message:', (err as Error).message);
    }
    // Rate limit: 1.2s between outgoing WhatsApp messages
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }
  processing = false;
}
