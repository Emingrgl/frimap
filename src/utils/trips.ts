import type { Trip } from '../types';

export type TripFilter = 'all' | 'upcoming' | 'past' | 'owned';
export type TripStatus = 'upcoming' | 'ongoing' | 'past';

/** Cihazın yerel tarihine göre bugün (UTC kayması olmadan). */
export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getTripStatus(trip: Trip, today: string): TripStatus {
  if (today < trip.startDate) return 'upcoming';
  if (today > trip.endDate) return 'past';
  return 'ongoing';
}

/** Yaklaşan ve süren seyahatler önce (yakın tarih üstte), geçmişler sonra (yeni üstte). */
export function sortTrips(trips: Trip[], today: string): Trip[] {
  const current = trips
    .filter((t) => t.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const past = trips
    .filter((t) => t.endDate < today)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  return [...current, ...past];
}

interface FilterOptions {
  query: string;
  filter: TripFilter;
  uid: string | null;
  today: string;
}

export function filterTrips(trips: Trip[], { query, filter, uid, today }: FilterOptions): Trip[] {
  const q = query.trim().toLocaleLowerCase('tr-TR');
  return trips.filter((trip) => {
    if (q && !trip.title.toLocaleLowerCase('tr-TR').includes(q)) return false;
    switch (filter) {
      case 'upcoming':
        return trip.endDate >= today;
      case 'past':
        return trip.endDate < today;
      case 'owned':
        return trip.ownerId === uid;
      default:
        return true;
    }
  });
}
