import type { CurrencyCode } from '../types';

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const rounded = Math.round(amount);
  const grouped = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const sign = rounded < 0 ? '-' : '';
  if (currency === 'TRY') return `${sign}${grouped} ₺`;
  return `${sign}${currency === 'EUR' ? '€' : '$'}${grouped}`;
}

/** "2026-12-20" → "20.12.2026" */
export function isoToDisplay(iso: string): string {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}.${m}.${y}` : iso;
}

export function formatDateRange(startIso: string, endIso: string): string {
  return `${isoToDisplay(startIso)} – ${isoToDisplay(endIso)}`;
}

/** Yazılırken rakamları GG.AA.YYYY biçimine dönüştürür. */
export function maskDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`;
}

/** "20.12.2026" → "2026-12-20". Geçersiz tarihte null döner. */
export function displayToIso(display: string): string | null {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(display.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (year < 2000 || year > 2100) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  const isReal =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return isReal ? `${match[3]}-${match[2]}-${match[1]}` : null;
}

/** "15000", "1500,50" gibi girişleri sayıya çevirir. "1.500" gibi belirsiz girişler reddedilir. */
export function parseBudget(input: string): number | null {
  const normalized = input.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const value = Number(normalized);
  return value <= 1_000_000_000 ? value : null;
}

export function budgetToInput(amount: number): string {
  return String(amount).replace('.', ',');
}

/** 320 → "5 sa 20 dk", 45 → "45 dk", 1600 → "1 gün 2 sa" */
export function formatDuration(totalMin: number): string {
  const m = Math.max(0, Math.round(totalMin));
  const days = Math.floor(m / 1440);
  const hours = Math.floor((m % 1440) / 60);
  const mins = m % 60;
  if (days > 0) return `${days} gün ${hours} sa`;
  if (hours > 0) return mins > 0 ? `${hours} sa ${mins} dk` : `${hours} sa`;
  return `${mins} dk`;
}

/** 812.4 → "812 km", 3.46 → "3,5 km", 1234 → "1.234 km" */
export function formatDistance(km: number): string {
  const rounded = km < 10 ? Math.round(km * 10) / 10 : Math.round(km);
  const [int, dec] = String(rounded).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return dec ? `${grouped},${dec} km` : `${grouped} km`;
}
