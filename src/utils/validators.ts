import { displayToIso, parseBudget } from './format';
import { isValidInviteCode, normalizeInviteCode } from './inviteCode';

/** Tüm doğrulayıcılar hata mesajı döndürür; geçerliyse undefined. */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LETTER_REGEX = /[A-Za-zÇĞİÖŞÜçğıöşü]/;
const DIGIT_REGEX = /\d/;

export function validateDisplayName(value: string): string | undefined {
  const v = value.trim();
  if (!v) return 'Ad soyad gerekli.';
  if (v.length < 2) return 'Ad en az 2 karakter olmalı.';
  if (v.length > 40) return 'Ad en fazla 40 karakter olabilir.';
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  const v = value.trim();
  if (!v) return 'E-posta gerekli.';
  if (!EMAIL_REGEX.test(v)) return 'Geçerli bir e-posta adresi gir.';
  return undefined;
}

export function validatePassword(value: string): string | undefined {
  if (!value) return 'Şifre gerekli.';
  if (value.length < 8) return 'Şifre en az 8 karakter olmalı.';
  if (!LETTER_REGEX.test(value) || !DIGIT_REGEX.test(value)) {
    return 'Şifre en az bir harf ve bir rakam içermeli.';
  }
  return undefined;
}

export function validatePasswordConfirm(password: string, confirm: string): string | undefined {
  if (!confirm) return 'Şifreyi tekrar gir.';
  if (password !== confirm) return 'Şifreler eşleşmiyor.';
  return undefined;
}

// ---------- Seyahat formu ----------

export function validateTripTitle(value: string): string | undefined {
  const v = value.trim();
  if (!v) return 'Seyahat başlığı gerekli.';
  if (v.length < 2) return 'Başlık en az 2 karakter olmalı.';
  if (v.length > 80) return 'Başlık en fazla 80 karakter olabilir.';
  return undefined;
}

export function validateDateField(display: string): string | undefined {
  if (!display.trim()) return 'Tarih gerekli.';
  if (!displayToIso(display)) return 'Geçerli bir tarih gir (GG.AA.YYYY).';
  return undefined;
}

/** Bitiş tarihi başlangıçtan önce olamaz. İki tarih de geçerliyse çalışır. */
export function validateDateOrder(startDisplay: string, endDisplay: string): string | undefined {
  const start = displayToIso(startDisplay);
  const end = displayToIso(endDisplay);
  if (start && end && end < start) return 'Bitiş tarihi başlangıçtan önce olamaz.';
  return undefined;
}

export function validateBudget(value: string): string | undefined {
  if (!value.trim()) return 'Bütçe gerekli (bilmiyorsan 0 yaz).';
  if (parseBudget(value) === null) return 'Bütçeyi rakamla gir (örn. 15000 veya 1500,50).';
  return undefined;
}

export function validateInviteCodeInput(value: string): string | undefined {
  const code = normalizeInviteCode(value);
  if (!code) return 'Davet kodu gerekli.';
  if (!isValidInviteCode(code)) return 'Kod 6 karakterli olmalı (harf ve rakam).';
  return undefined;
}
