import { config } from '../config.js';

let keyIndex = 0;

function getNextKey(): string | null {
  if (config.geminiApiKeys.length === 0) return null;
  const key = config.geminiApiKeys[keyIndex % config.geminiApiKeys.length];
  keyIndex = (keyIndex + 1) % config.geminiApiKeys.length;
  return key;
}

export async function generateGeminiReply(prompt: string, systemInstruction?: string): Promise<string | null> {
  const keys = config.geminiApiKeys;
  if (keys.length === 0) return null;

  for (let attempt = 0; attempt < keys.length; attempt++) {
    const apiKey = getNextKey();
    if (!apiKey) break;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const body: Record<string, unknown> = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      };
      if (systemInstruction) {
        body.systemInstruction = { parts: [{ text: systemInstruction }] };
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.status === 429 || res.status === 403) {
        console.warn(`[Gemini] Key #${attempt + 1} hit ${res.status}, rotating to next key...`);
        continue;
      }

      if (!res.ok) {
        console.warn(`[Gemini] HTTP ${res.status}`);
        continue;
      }

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return text;
    } catch (err) {
      console.warn('[Gemini] Request error, rotating key:', (err as Error).message);
    }
  }

  return null;
}

export interface PaymentScreenshotAnalysis {
  isAuthentic: boolean;
  amountInr?: number;
  utrNumber?: string;
  reason: string;
}

export async function analyzePaymentScreenshot(
  base64Image: string,
  mimeType: string = 'image/jpeg'
): Promise<PaymentScreenshotAnalysis> {
  const keys = config.geminiApiKeys;
  if (keys.length === 0) {
    return { isAuthentic: true, reason: 'Gemini Vision not configured; manual verification required.' };
  }

  const prompt = `You are a UPI payment screenshot fraud detector for Chai Sutta Bar.
Analyze this image and respond ONLY with valid JSON:
{
  "isAuthentic": boolean,
  "amountInr": number or null,
  "utrNumber": string or null (12-digit UTR/UPI ref if visible),
  "reason": "short explanation"
}
Flag isAuthentic=false if the image looks edited, has mismatched fonts, is not a payment receipt, or shows Pending/Failed status.`;

  for (let attempt = 0; attempt < keys.length; attempt++) {
    const apiKey = getNextKey();
    if (!apiKey) break;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: prompt },
                { inlineData: { mimeType, data: base64Image } },
              ],
            },
          ],
        }),
      });

      if (res.status === 429 || res.status === 403) continue;
      if (!res.ok) continue;

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as PaymentScreenshotAnalysis;
      }
    } catch {
      // rotate to next key
    }
  }

  return { isAuthentic: true, reason: 'Could not verify automatically; please check UTR manually.' };
}

export async function transcribeAudioWithGemini(
  base64Audio: string,
  mimeType: string = 'audio/ogg; codecs=opus'
): Promise<string | null> {
  const keys = config.geminiApiKeys;
  if (keys.length === 0) return null;

  const prompt =
    'Transcribe this WhatsApp voice note in Hinglish/English/Hindi accurately. Return ONLY the transcribed text, nothing else.';

  for (let attempt = 0; attempt < keys.length; attempt++) {
    const apiKey = getNextKey();
    if (!apiKey) break;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: prompt },
                { inlineData: { mimeType: mimeType.split(';')[0] || 'audio/ogg', data: base64Audio } },
              ],
            },
          ],
        }),
      });

      if (res.status === 429 || res.status === 403) continue;
      if (!res.ok) continue;

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return text;
    } catch {
      // rotate to next key
    }
  }

  return null;
}
