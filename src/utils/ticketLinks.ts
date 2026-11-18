import type { TransportMode } from '../types';

export interface TicketLink {
  label: string;
  url: string;
}

interface LinkPoint {
  name: string;
  countryCode: string;
}

/** "İzmir" → "izmir", "Çanakkale" → "canakkale" (Enuygun sayfa adreslerinde kullanılan biçim). */
function toAsciiSlug(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function rome2RioPart(name: string): string {
  return encodeURIComponent(name.trim().replace(/\s+/g, '-'));
}

/**
 * Bilet arama bağlantıları. Tarih parametresi eklenmez (kalıbı doğrulanmadı).
 * - Türkiye içi otobüs: Enuygun şehir çifti sayfası (+ Rome2Rio).
 * - Diğer her şey: Rome2Rio arama sayfası.
 * Şehir olmayan durak adlarında (mekan, sokak) sayfa bulunamayabilir.
 */
export function getTicketLinks(from: LinkPoint, to: LinkPoint, mode: TransportMode): TicketLink[] {
  if (mode === 'car') return [];
  const links: TicketLink[] = [];
  const bothTurkey = from.countryCode.toUpperCase() === 'TR' && to.countryCode.toUpperCase() === 'TR';

  if (mode === 'bus' && bothTurkey) {
    const a = toAsciiSlug(from.name);
    const b = toAsciiSlug(to.name);
    if (a && b && a !== b) {
      links.push({
        label: 'Enuygun’da otobüs bileti ara',
        url: `https://www.enuygun.com/otobus-bileti/${a}-${b}/`,
      });
    }
  }

  links.push({
    label: 'Rome2Rio’da seçenekleri gör',
    url: `https://www.rome2rio.com/s/${rome2RioPart(from.name)}/${rome2RioPart(to.name)}`,
  });

  return links;
}
