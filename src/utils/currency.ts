import type { CurrencyCode } from '../types';

/**
 * 1 EUR kaç birim? SABİT, YAKLAŞIK kurlar (Kasım 2026 başı).
 * Güncel kur için bu değerleri elle güncelle. Arayüzde "yaklaşık kur" olarak gösterilir.
 */
export const UNITS_PER_EUR: Record<CurrencyCode, number> = {
  EUR: 1,
  USD: 1.12,
  TRY: 56,
};

export const RATES_NOTE = 'Yaklaşık sabit kur (Kasım 2026). Gerçek kur farklı olabilir.';

export function convertCurrency(amount: number, from: CurrencyCode, to: CurrencyCode): number {
  if (from === to) return amount;
  return (amount / UNITS_PER_EUR[from]) * UNITS_PER_EUR[to];
}
