import type { Stop } from '../types';

/** Duraklar arası varsayılan sıra aralığı: 100, 200, 300... */
export const ORDER_STEP = 100;
/** Komşu iki durak arasındaki boşluk bunun altına inerse yeniden numaralandırılır. */
const MIN_GAP = 0.001;

/** Önce order, eşitlikte id ile sıralar; böylece tüm istemcilerde aynı sıra görünür. */
export function sortStops(stops: Stop[]): Stop[] {
  return [...stops].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

/** Listenin sonuna eklenecek yeni durağın order değeri. */
export function nextOrderAfter(items: { order: number }[]): number {
  if (items.length === 0) return ORDER_STEP;
  return Math.max(...items.map((s) => s.order)) + ORDER_STEP;
}

export type OrderPlan =
  | { kind: 'single'; order: number }
  | { kind: 'rebalance'; orders: number[] };

/**
 * Sürükleme sonrası taşınan durağın yeni sırasını planlar.
 * `list` taşıma yapılmış (yeni sıradaki) listedir, `index` taşınan durağın yeni konumudur.
 * Tek belge güncellemesi yeterliyse 'single', boşluk tükendiyse 'rebalance' döner.
 */
export function planOrderForMove(list: Stop[], index: number): OrderPlan {
  const prev = index > 0 ? list[index - 1]?.order : undefined;
  const next = index < list.length - 1 ? list[index + 1]?.order : undefined;
  const rebalance: OrderPlan = {
    kind: 'rebalance',
    orders: list.map((_, i) => (i + 1) * ORDER_STEP),
  };

  if (prev === undefined && next === undefined) return { kind: 'single', order: ORDER_STEP };

  if (prev === undefined && next !== undefined) {
    const order = next / 2;
    return order < MIN_GAP ? rebalance : { kind: 'single', order };
  }

  if (prev !== undefined && next === undefined) {
    return { kind: 'single', order: prev + ORDER_STEP };
  }

  if (prev !== undefined && next !== undefined) {
    if (next - prev < MIN_GAP) return rebalance;
    return { kind: 'single', order: (prev + next) / 2 };
  }

  return rebalance;
}
