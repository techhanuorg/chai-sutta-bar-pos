import dotenv from 'dotenv';
dotenv.config();

const hasSheetId = Boolean(process.env.GOOGLE_SHEET_ID && process.env.GOOGLE_SHEET_ID.trim() !== '');

export const config = {
  port: Number(process.env.PORT || 3000),
  demoMode: !hasSheetId && process.env.DEMO_MODE === 'true',
  restaurantName: process.env.RESTAURANT_NAME || 'Chai Sutta Bar',
  timezone: process.env.TIMEZONE || 'Asia/Kolkata',
  upiId: process.env.UPI_ID || 'csb.demo@okaxis',
  upiName: process.env.UPI_NAME || 'Chai Sutta Bar Demo',
  openTime: process.env.OPEN_TIME || '09:00',
  closeTime: process.env.CLOSE_TIME || '23:00',
  jwtSecret: process.env.JWT_SECRET || 'change_this_to_a_strong_secret_in_prod',
  googleSheetId: process.env.GOOGLE_SHEET_ID || '',
  googleServiceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '',
  googlePrivateKey: (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  ownerWhatsappNumber: process.env.OWNER_WHATSAPP_NUMBER || '',
  devAlertWhatsappNumber: process.env.DEV_ALERT_WHATSAPP_NUMBER || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  googleReviewUrl: process.env.GOOGLE_REVIEW_URL || 'https://g.page/r/chai-sutta-bar/review',
  nodeEnv: process.env.NODE_ENV || 'development',
};
