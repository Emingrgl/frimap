import type { User } from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';
import { getDb } from '../config/firebase';
import type { UserProfile } from '../types';

/** Yüksek kontrastlı, tasarım sistemiyle uyumlu vurgu renkleri. */
export const ACCENT_COLORS = [
  '#2563EB',
  '#F97316',
  '#10B981',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#EAB308',
  '#EF4444',
] as const;

export function pickAccentColor(): string {
  return ACCENT_COLORS[Math.floor(Math.random() * ACCENT_COLORS.length)];
}

function userRef(uid: string) {
  return doc(getDb(), 'users', uid);
}

export async function createUserProfile(
  uid: string,
  displayName: string,
  email: string,
): Promise<UserProfile> {
  const profile: UserProfile = {
    uid,
    displayName: displayName.trim(),
    email: email.trim().toLowerCase(), // e-posta aramasında büyük/küçük harf sorunu olmasın
    color: pickAccentColor(),
  };
  await setDoc(userRef(uid), profile);
  return profile;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(userRef(uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

/** Profil belgesi yoksa oluşturur (örn. konsoldan eklenen hesaplar). */
export async function ensureUserProfile(user: User): Promise<void> {
  const existing = await getUserProfile(user.uid);
  if (existing) return;
  const email = user.email ?? '';
  await createUserProfile(user.uid, user.displayName ?? email.split('@')[0] ?? 'Gezgin', email);
}

export function subscribeToUserProfile(
  uid: string,
  onChange: (profile: UserProfile | null) => void,
): Unsubscribe {
  return onSnapshot(
    userRef(uid),
    (snap) => onChange(snap.exists() ? (snap.data() as UserProfile) : null),
    (error) => console.warn('Profil dinlenemedi:', error.code),
  );
}

export async function updateUserPhoto(uid: string, photoUrl: string | null): Promise<void> {
  await updateDoc(userRef(uid), { photoUrl });
}

/** Firestore belgesi henüz yokken kullanılan geçici profil. */
export function profileFromAuthUser(user: User): UserProfile {
  const email = (user.email ?? '').toLowerCase();
  return {
    uid: user.uid,
    displayName: user.displayName ?? email.split('@')[0] ?? 'Gezgin',
    email,
    color: ACCENT_COLORS[0],
  };
}
