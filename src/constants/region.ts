/**
 * FRIMAP kapsamı: Türkiye + Avrupa.
 * Photon bbox sırası: minLon, minLat, maxLon, maxLat
 */
export const EUROPE_TR_BBOX = {
  minLon: -25.0,
  minLat: 34.0,
  maxLon: 45.0,
  maxLat: 72.0,
} as const;

/** Photon `bbox` sorgu parametresi için hazır metin. */
export const EUROPE_TR_BBOX_PARAM = `${EUROPE_TR_BBOX.minLon},${EUROPE_TR_BBOX.minLat},${EUROPE_TR_BBOX.maxLon},${EUROPE_TR_BBOX.maxLat}`;

/** Harita ilk açıldığında Avrupa + Türkiye'yi gösteren bölge. */
export const INITIAL_MAP_REGION = {
  latitude: 48.0,
  longitude: 15.0,
  latitudeDelta: 40,
  longitudeDelta: 55,
} as const;

/**
 * Desteklenen ülkeler (ISO 3166-1 alpha-2).
 * bbox kutusu Kuzey Afrika ve Orta Doğu'nun bir kısmını da içerdiği için
 * arama sonuçları ayrıca bu listeyle süzülür. Kapsamı genişletmek için buraya ekle.
 */
export const SUPPORTED_COUNTRY_CODES: ReadonlySet<string> = new Set([
  'TR', 'AL', 'AD', 'AT', 'BA', 'BE', 'BG', 'BY', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE',
  'ES', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'XK', 'LI', 'LT', 'LU',
  'LV', 'MC', 'MD', 'ME', 'MK', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'RS', 'SE', 'SI',
  'SK', 'SM', 'UA', 'VA',
]);

export function isSupportedCountry(code: string): boolean {
  return SUPPORTED_COUNTRY_CODES.has(code.toUpperCase());
}
