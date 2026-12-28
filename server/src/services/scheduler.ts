import { config } from '../config.js';
import { db } from '../db/adapter.js';
import { getISTDateString, getISTTimeHHMM } from '../types.js';
import { whatsappService } from './whatsapp.js';

let lastSummaryDate = '';

export function startNightlyScheduler() {
  // Check every 60 seconds if we are 5 minutes past CLOSE_TIME in IST
  const timer = setInterval(async () => {
    try {
      const settings = await db.getSettings();
      const [closeH, closeM] = settings.closeTime.split(':').map(Number);
      const targetMinutes = closeH * 60 + closeM + 5;

      const nowHHMM = getISTTimeHHMM();
      const [nowH, nowM] = nowHHMM.split(':').map(Number);
      const nowMinutes = nowH * 60 + nowM;
      const today = getISTDateString();

      if (nowMinutes >= targetMinutes && lastSummaryDate !== today) {
        lastSummaryDate = today;
        const orders = await db.getOrders(today);
        const totalSales = orders
          .filter((o) => o.status !== 'CANCELLED')
          .reduce((sum, o) => sum + o.total, 0);
        const summary = `${config.restaurantName} Daily Summary (${today}): ${orders.length} orders, ₹${totalSales} total sales.`;
        await whatsappService.sendDailySummaryToOwner(summary);
      }
    } catch (err) {
      await whatsappService.sendDeveloperAlert(err);
    }
  }, 60_000);

  return () => clearInterval(timer);
}
