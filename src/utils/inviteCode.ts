/** Karışan karakterler (I, L, O, 0, 1) çıkarıldı. 31 karakter ^ 6 ≈ 887 milyon olasılık. */
export const INVITE_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_LENGTH = 6;

const INVITE_CODE_REGEX = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;

export function generateInviteCode(): string {
  let code = '';
  for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) {
    code += INVITE_CODE_ALPHABET.charAt(Math.floor(Math.random() * INVITE_CODE_ALPHABET.length));
  }
  return code;
}

/** Kullanıcının yazdığı kodu karşılaştırmaya hazırlar (boşluk, tire ve küçük harf temizlenir). */
export function normalizeInviteCode(input: string): string {
  return input.replace(/[\s-]/g, '').toUpperCase();
}

export function isValidInviteCode(code: string): boolean {
  return INVITE_CODE_REGEX.test(code);
}
