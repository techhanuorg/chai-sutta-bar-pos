import { config } from '../../config.js';
import { db } from '../../db/adapter.js';
import { MenuItem, OrderItem } from '../../types.js';
import { generateGeminiReply, transcribeAudioWithGemini } from '../../utils/geminiClient.js';
import { menuCache } from '../../utils/publicCache.js';
import { sendDevErrorAlert } from './devErrorAlert.js';
import { enqueueWhatsAppMessage } from './messageQueue.js';

const BASE_URL = 'https://chai-sutta-bar-demo.onrender.com';

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (raw.startsWith('+')) return raw;
  return `+${digits}`;
}

interface ParsedOrderPayload {
  isOrder: boolean;
  tableNumber?: string;
  items?: Array<{
    itemId: string;
    qty: number;
    variant?: 'R' | 'L';
    addOn?: boolean;
    customization?: string;
  }>;
  replyText?: string;
}

export async function handleIncomingWhatsAppMessage(
  fromJid: string,
  text: string,
  pushName?: string,
  audio?: { buffer: Buffer; mimeType?: string }
): Promise<void> {
  const phone = normalizeIndianPhone(fromJid.split('@')[0] || '');
  const replyTo = fromJid;
  let cleanText = text.trim();

  // Flow 3: Voice Note Transcription
  if (audio?.buffer) {
    const transcribed = await transcribeAudioWithGemini(
      audio.buffer.toString('base64'),
      audio.mimeType || 'audio/ogg'
    );
    if (!transcribed) {
      enqueueWhatsAppMessage(
        replyTo,
        `Voice note clear samajh nahi aaya. Please text mein order likh dein ya menu link use karein:\n${BASE_URL}/menu`
      );
      return;
    }
    cleanText = transcribed.trim();
  }

  if (!cleanText) return;

  // Flow 1: Greeting / Menu Intent
  const normalized = cleanText.toLowerCase().replace(/[^a-z\s]/g, '').trim();
  const greetings = ['hi', 'hello', 'hii', 'hiii', 'hey', 'menu', 'order', 'namaste', 'start'];
  if (greetings.includes(normalized)) {
    enqueueWhatsAppMessage(
      replyTo,
      `Welcome to *Chai Sutta Bar*! ☕\nOrder easily from our menu here: ${BASE_URL}/menu\nYa yahin likh kar ya voice note bhej kar apna order bata dein (e.g., *2 cold coffee on table 1*).`
    );
    return;
  }

  // Flow 2: Natural Language / Hinglish / Typo Order Parsing
  try {
    const menu = (await menuCache.getOrLoad(() => db.getMenu())) as MenuItem[];
    const availableMenu = menu.filter((m) => m.available);
    const compactMenu = availableMenu.map((m) => ({
      id: m.id,
      name: m.name,
      cat: m.category,
      r: m.price,
      l: m.largePrice || null,
      addon: m.addOnName ? `${m.addOnName} (+₹${m.addOnPrice || 0})` : null,
    }));

    const systemPrompt = `You are the smart order-taking assistant for Chai Sutta Bar (CSB).
Parse the customer's message (may have Hinglish, Hindi, or typos like "2 cold coffe on talbe 1") against this menu:
${JSON.stringify(compactMenu)}

Respond ONLY with valid JSON:
{
  "isOrder": boolean,
  "tableNumber": "1".."30" or "TAKEAWAY",
  "items": [{ "itemId": "exact id from menu", "qty": number, "variant": "R" or "L", "addOn": boolean, "customization": "string optional" }],
  "replyText": "short friendly Hinglish reply if not an order or if item is unclear"
}
If the user is ordering items that exist in the menu, set isOrder=true and match exact itemId.`;

    const aiRaw = await generateGeminiReply(cleanText, systemPrompt);
    if (!aiRaw) {
      await sendDevErrorAlert('WhatsApp Gemini Order Parse', new Error('Gemini returned null'));
      enqueueWhatsAppMessage(
        replyTo,
        `Abhi order process karne mein thodi dikkat aa rahi hai. Please direct menu link se order karein:\n${BASE_URL}/menu`
      );
      return;
    }

    const jsonMatch = aiRaw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      enqueueWhatsAppMessage(
        replyTo,
        `Ye item menu mein exact match nahi hua—kya aap ek baar menu link check kar lenge?\n${BASE_URL}/menu`
      );
      return;
    }

    const parsed = JSON.parse(jsonMatch[0]) as ParsedOrderPayload;

    if (!parsed.isOrder || !parsed.items || parsed.items.length === 0) {
      enqueueWhatsAppMessage(
        replyTo,
        parsed.replyText ||
          `Ye item menu mein exact match nahi hua—kya aap ek baar menu link check kar lenge?\n${BASE_URL}/menu`
      );
      return;
    }

    const orderItems: OrderItem[] = [];
    for (const reqItem of parsed.items) {
      const menuItem = availableMenu.find((m) => m.id === reqItem.itemId);
      if (!menuItem) continue;
      const qty = Math.max(1, Number(reqItem.qty) || 1);
      const isLarge = reqItem.variant === 'L' && Boolean(menuItem.largePrice);
      const basePrice = isLarge ? menuItem.largePrice! : menuItem.price;
      const addOnPrice = reqItem.addOn && menuItem.addOnPrice ? menuItem.addOnPrice : 0;
      const unitPrice = basePrice + addOnPrice;

      const itemName = `${menuItem.name}${isLarge ? ' (L)' : ''}${reqItem.addOn && menuItem.addOnName ? ` + ${menuItem.addOnName}` : ''}${reqItem.customization ? ` (${reqItem.customization})` : ''}`;

      orderItems.push({
        menuId: menuItem.id,
        name: itemName,
        price: unitPrice,
        qty,
        isVeg: menuItem.isVeg,
      });
    }

    if (orderItems.length === 0) {
      enqueueWhatsAppMessage(
        replyTo,
        `Ye item menu mein exact match nahi hua—kya aap ek baar menu link check kar lenge?\n${BASE_URL}/menu`
      );
      return;
    }

    const subtotal = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);
    const tableNum = parsed.tableNumber && parsed.tableNumber !== 'TAKEAWAY' ? parsed.tableNumber : 'TAKEAWAY';

    const created = await db.createOrder({
      tableNumber: tableNum,
      orderType: tableNum === 'TAKEAWAY' ? 'TAKEAWAY' : 'DINE_IN',
      customerName: pushName || 'WhatsApp Guest',
      customerPhone: phone,
      items: orderItems,
      subtotal,
      tax: 0,
      total: subtotal,
      status: 'PLACED',
      paymentStatus: 'PENDING',
      paymentMethod: 'UPI',
    });

    const lines = orderItems
      .map((i) => `• ${i.qty}x ${i.name} — ₹${i.price * i.qty}`)
      .join('\n');

    const confirmation = `✅ *Order Confirmed!*\nToken: *#${created.tokenNumber}*\nTable: *${tableNum}*\n\n${lines}\n\n*Total: ₹${created.total}*\nPay via UPI here:\n${BASE_URL}/payment/${created.id}`;
    enqueueWhatsAppMessage(replyTo, confirmation);
  } catch (err) {
    await sendDevErrorAlert('WhatsApp Order Flow', err);
    enqueueWhatsAppMessage(
      replyTo,
      `Order process karne mein technical issue aaya. Please menu link se order karein:\n${BASE_URL}/menu`
    );
  }
}

export function sendOrderCompletionReview(phone: string, tokenNumber: number): void {
  if (!phone) return;
  const normalized = normalizeIndianPhone(phone);
  const text = `Thank you for visiting *${config.cafeName}*! ☕\nYour order *#${tokenNumber}* is ready/completed.\n\nLoved our Kulhad Chai? Please leave us a quick review:\n${config.googleReviewUrl}`;
  enqueueWhatsAppMessage(normalized, text);
}
