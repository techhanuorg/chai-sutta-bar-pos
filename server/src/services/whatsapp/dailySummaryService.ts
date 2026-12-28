import { db } from '../../db/adapter.js';
import { config } from '../../config.js';
import { getTodayIST, getISTDate } from '../../utils/istDate.js';
import { enqueueWhatsAppMessage } from './messageQueue.js';

let lastSentDate = '';

export function startDailySummaryScheduler(): void {
  setInterval(async () => {
    try {
      const settings = await db.getSettings();
      const closeTime = settings.closeTime || config.closeTime || '23:00';
      const [closeH, closeM] = closeTime.split(':').map(Number);

      const now = getISTDate();
      const targetMins = (closeH || 23) * 60 + (closeM || 0) + 5; // 5 mins after closing
      const currentMins = now.getHours() * 60 + now.getMinutes();
      const today = getTodayIST();

      if (currentMins >= targetMins && lastSentDate !== today) {
        lastSentDate = today;
        const orders = await db.getOrders(today);
        const totalRevenue = orders
          .filter((o) => o.paymentStatus === 'PAID')
          .reduce((sum, o) => sum + o.total, 0);

        const ownerPhone = config.ownerWhatsappNumber;
        if (ownerPhone) {
          const summary = `📊 *${config.cafeName} — Daily Summary (${today})*\nTotal Orders: ${orders.length}\nPaid Revenue: ₹${totalRevenue}\n\nGood night! ☕`;
          enqueueWhatsAppMessage(ownerPhone, summary);
        }
      }
    } catch (err) {
      console.error('[DailySummary] Error:', (err as Error).message);
    }
  }, 60 * 1000);
}
