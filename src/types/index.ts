import type { Timestamp } from 'firebase/firestore';

export type CurrencyCode = 'TRY' | 'EUR' | 'USD';
export type TransportMode = 'car' | 'bus' | 'train' | 'flight' | 'ferry';
export type StopStatus = 'confirmed' | 'proposed';
export type ExpenseCategory = 'transit' | 'stay' | 'food' | 'activity' | 'other';

/** Rota verisinin hangi kaynaktan geldiği. haversine = gerçek rota bulunamadı, kuş uçuşu. */
export type RouteSource = 'ors' | 'osrm' | 'haversine';

export interface LatLng {
  lat: number;
  lng: number;
}

/** users/{userId} */
export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  color: string; // Kullanıcıya özel vurgu rengi
  photoUrl?: string | null; // Profil fotoğrafı (küçük JPEG data URI)
}

export interface Collaborator {
  name: string;
  color: string;
}

/** trips/{tripId} */
export interface Trip {
  id: string;
  title: string;
  startDate: string; // ISO (YYYY-MM-DD)
  endDate: string; // ISO (YYYY-MM-DD)
  targetBudget: number;
  currency: CurrencyCode;
  ownerId: string;
  collaboratorIds: string[];
  collaborators: Record<string, Collaborator>;
  inviteCode: string; // 6 karakter, örn. "K7M2QX"
  updatedAt: Timestamp;
}

/** Oluşturma ve düzenleme formundan gelen alanlar. */
export interface TripInput {
  title: string;
  startDate: string; // ISO
  endDate: string; // ISO
  targetBudget: number;
  currency: CurrencyCode;
}

/** transitToNext: bir durağın bir sonraki durağa ulaşım bilgisi. Tüm değerler tahminidir. */
export interface TransitToNext {
  toStopId: string; // Önbellek geçerliliği: bu durak hâlâ "sonraki" durak mı?
  mode: TransportMode;
  distanceKm: number; // Seçili modun mesafesi
  durationMin: number; // Seçili modun süresi
  estimatedCost: number; // `currency` cinsinden tahmini maliyet
  currency: CurrencyCode;
  isEstimatedPrice: boolean;
  encodedPolyline: string | null; // Karayolu rotası (Google polyline, sadeleştirilmiş); yoksa null
  routeSource: RouteSource;
  roadDistanceKm: number | null; // Karayolu verisi; null = karayolu bağlantısı yok
  roadDurationMin: number | null;
  isTransfer?: boolean;
  transferSummary?: string | null;
}

export interface LastModifiedBy {
  uid: string;
  name: string;
}

/** trips/{tripId}/stops/{stopId} */
export interface Stop {
  id: string;
  name: string;
  address: string;
  countryCode: string; // ISO 3166-1 alpha-2, örn. "TR", "IT", "DE"
  location: LatLng;
  order: number; // 100, 200, 300... Araya eklemede (prev + next) / 2
  arrivalDate: string; // ISO
  status: StopStatus;
  votes: string[]; // Kullanıcı UID'leri
  transitToNext: TransitToNext | null;
  lastModifiedBy: LastModifiedBy;
}

/** trips/{tripId}/expenses/{expenseId} */
export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  currency: CurrencyCode;
  paidBy: string; // UID
  paidByName: string;
  date: string; // ISO (YYYY-MM-DD)
  createdAt: Timestamp;
  splitWith?: string[]; // UID listesi
}

export interface ExpenseInput {
  title: string;
  category: ExpenseCategory;
  amount: number;
  currency: CurrencyCode;
  paidBy: string;
  paidByName: string;
  date: string;
  splitWith?: string[];
}

/** trips/{tripId}/messages/{messageId} */
export interface TripMessage {
  id: string;
  senderId: string; // UID
  senderName: string;
  senderColor: string;
  text: string;
  createdAt: Timestamp | null;
}

export type TripNotificationType =
  | 'trip_updated'
  | 'member_joined'
  | 'member_left'
  | 'stop_added'
  | 'stop_removed'
  | 'stop_reordered'
  | 'expense_added'
  | 'expense_updated'
  | 'expense_removed'
  | 'transport_updated'
  | 'chat_message';

/** trips/{tripId}/notifications/{notificationId} */
export interface TripNotification {
  id: string;
  tripId: string;
  tripTitle: string;
  type: TripNotificationType;
  title: string;
  body: string;
  actorId: string;
  actorName: string;
  createdAt: Timestamp | null;
}

export interface NotificationSettings {
  enabled: boolean;
  tripChanges: boolean;
  expenseChanges: boolean;
  memberChanges: boolean;
  chatMessages: boolean;
  soundEnabled: boolean;
}
