import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { FIREBASE_NOT_CONFIGURED, getAuthInstance } from '../config/firebase';
import { createUserProfile, ensureUserProfile } from './userService';

/** Firebase hatalarını kullanıcıya gösterilecek Türkçe mesaja çevirir. */
export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message === FIREBASE_NOT_CONFIGURED) {
    return 'Firebase yapılandırılmamış. .env dosyasını doldurup uygulamayı yeniden başlat.';
  }
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-email':
        return 'Geçersiz e-posta adresi.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'E-posta veya şifre hatalı.';
      case 'auth/email-already-in-use':
        return 'Bu e-posta adresiyle zaten bir hesap var.';
      case 'auth/weak-password':
        return 'Şifre çok zayıf.';
      case 'auth/user-disabled':
        return 'Bu hesap devre dışı bırakılmış.';
      case 'auth/too-many-requests':
        return 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.';
      case 'auth/network-request-failed':
        return 'Ağ hatası. İnternet bağlantını kontrol et.';
      case 'auth/operation-not-allowed':
      case 'auth/configuration-not-found':
        return 'E-posta/şifre girişi Firebase konsolunda etkinleştirilmemiş (Authentication → Sign-in method).';
      default:
        return `Bir hata oluştu (${error.code}).`;
    }
  }
  return 'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.';
}

export async function registerUser(displayName: string, email: string, password: string): Promise<void> {
  try {
    const auth = getAuthInstance();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim();

    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    await updateProfile(credential.user, { displayName: cleanName });

    try {
      await createUserProfile(credential.user.uid, cleanName, cleanEmail);
    } catch (profileError) {
      // Hesap açıldı; profil belgesi sonraki girişte yeniden denenir.
      console.warn('Profil belgesi yazılamadı:', profileError);
    }
  } catch (error) {
    throw new Error(getAuthErrorMessage(error));
  }
}

export async function signInUser(email: string, password: string): Promise<void> {
  try {
    const credential = await signInWithEmailAndPassword(
      getAuthInstance(),
      email.trim().toLowerCase(),
      password,
    );
    try {
      await ensureUserProfile(credential.user);
    } catch (profileError) {
      console.warn('Profil belgesi doğrulanamadı:', profileError);
    }
  } catch (error) {
    throw new Error(getAuthErrorMessage(error));
  }
}

export async function signOutUser(): Promise<void> {
  try {
    await signOut(getAuthInstance());
  } catch (error) {
    throw new Error(getAuthErrorMessage(error));
  }
}
