import dotenv from 'dotenv';
dotenv.config();

const rawSheetId =
  (process.env.GOOGLE_SPREADSHEET_ID && process.env.GOOGLE_SPREADSHEET_ID.trim()) ||
  (process.env.GOOGLE_SHEET_ID && process.env.GOOGLE_SHEET_ID.trim()) ||
  '';

const hasSheetId = rawSheetId.length > 0;

// Parse comma-separated GEMINI_API_KEYS + fallback to single GEMINI_API_KEY
const rawGeminiKeys = [
  ...(process.env.GEMINI_API_KEYS || '').split(',').map((k) => k.trim()),
  (process.env.GEMINI_API_KEY || '').trim(),
].filter((k, idx, arr) => k.length > 0 && arr.indexOf(k) === idx);

export const config = {
  port: Number(process.env.PORT || 10000),
  demoMode: !hasSheetId && process.env.DEMO_MODE === 'true',
  cafeName: process.env.CAFE_NAME || process.env.RESTAURANT_NAME || 'Chai Sutta Bar',
  restaurantName: process.env.CAFE_NAME || process.env.RESTAURANT_NAME || 'Chai Sutta Bar',
  timezone: process.env.TIMEZONE || 'Asia/Kolkata',
  upiId: process.env.UPI_ID || 'csb.demo@okaxis',
  upiName: process.env.UPI_NAME || 'Chai Sutta Bar',
  openTime: process.env.OPEN_TIME || '09:00',
  closeTime: process.env.CLOSE_TIME || '23:00',
  jwtSecret: process.env.JWT_SECRET || 'csb_dev_secret_change_in_prod',
  googleSheetId: rawSheetId,
  googleServiceAccountEmail: (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '').trim(),
  googlePrivateKey: (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  ownerWhatsappNumber: process.env.OWNER_WHATSAPP_NUMBER || '+918470901434',
  devAlertPhone: (process.env.DEV_ALERT_PHONE || process.env.DEV_ALERT_WHATSAPP_NUMBER || '').trim(),
  geminiApiKey: rawGeminiKeys[0] || '',
  geminiApiKeys: rawGeminiKeys,
  googleReviewUrl: process.env.GOOGLE_REVIEW_URL || 'https://g.page/r/chai-sutta-bar/review',
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'https://chai-sutta-bar-demo.onrender.com,http://localhost:5173,http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  whatsGatewayUrl: (process.env.WHATS_GATEWAY_URL || '').replace(/\/+$/, ''),
  whatsGatewayApiKey: (process.env.WHATS_GATEWAY_API_KEY || '').trim(),
  whatsGatewaySession: (process.env.WHATS_GATEWAY_SESSION || 'csb-main').trim(),
  nodeEnv: process.env.NODE_ENV || 'development',
};
