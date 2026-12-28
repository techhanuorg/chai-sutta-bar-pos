export function getISTDate(date: Date = new Date()): Date {
  const istString = date.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  return new Date(istString);
}

export function getTodayIST(): string {
  const d = getISTDate();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getYesterdayIST(): string {
  const d = getISTDate();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getMonthPrefixIST(): string {
  return getTodayIST().slice(0, 7); // YYYY-MM
}

export function toISTDateString(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return getTodayIST();
  const ist = getISTDate(d);
  const y = ist.getFullYear();
  const m = String(ist.getMonth() + 1).padStart(2, '0');
  const day = String(ist.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isCafeOpenIST(openTime: string, closeTime: string): boolean {
  const now = getISTDate();
  const currentMins = now.getHours() * 60 + now.getMinutes();

  const [openH, openM] = openTime.split(':').map(Number);
  const [closeH, closeM] = closeTime.split(':').map(Number);
  const openMins = (openH || 9) * 60 + (openM || 0);
  const closeMins = (closeH || 23) * 60 + (closeM || 0);

  if (closeMins >= openMins) {
    return currentMins >= openMins && currentMins <= closeMins;
  }
  // Overnight hours (e.g. 09:00 to 01:00)
  return currentMins >= openMins || currentMins <= closeMins;
}
