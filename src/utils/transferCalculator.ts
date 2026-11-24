import { COST_RATES, costRegionFor } from '../data/costRates';
import { FERRY_ROUTES } from '../data/ferryRoutes';
import { TRANSIT_HUBS } from '../data/transitHubs';
import type { CurrencyCode } from '../types';
import type { LegEndpoint, RoadRoute, TransferOption, TransferSubLeg } from '../types/transport';
import { convertCurrency } from './currency';
import { haversineKm } from './geo';

const round1 = (v: number) => Math.round(v * 10) / 10;
const round2 = (v: number) => Math.round(v * 100) / 100;

const TRAIN_SPEED_KMH = 110;
const BUS_SPEED_KMH = 75;
const CAR_SPEED_KMH = 85;
const FERRY_SPEED_KMH = 35;
const FLIGHT_KM_PER_MIN = 12;

/**
 * İki durak arasındaki aktarmalı ve kombine ulaşım alternatiflerini üretir (Gereksinim 7).
 */
export function calculateTransferOptions(
  from: LegEndpoint,
  to: LegEndpoint,
  road: RoadRoute,
  currency: CurrencyCode,
): TransferOption[] {
  const straightKm = haversineKm(from, to);
  const results: TransferOption[] = [];

  const rates = COST_RATES[costRegionFor(from.countryCode, to.countryCode)];
  const toTrip = (amount: number) => round2(convertCurrency(amount, rates.currency, currency));

  // -------------------------------------------------------------
  // 1. ALTERNATİF: Feribot + Karayolu Aktarması (Deniz Geçişi)
  // -------------------------------------------------------------
  for (const ferry of FERRY_ROUTES) {
    // İki yönü de test et (a -> b veya b -> a)
    const dirs = [
      { portStart: ferry.a, portEnd: ferry.b },
      { portStart: ferry.b, portEnd: ferry.a },
    ];

    for (const dir of dirs) {
      const d1 = haversineKm(from, dir.portStart);
      const seaKm = haversineKm(dir.portStart, dir.portEnd);
      const d2 = haversineKm(dir.portEnd, to);
      const totalDist = d1 + seaKm + d2;

      // Akılcı bir rota mı? (Aşırı dolambaç değilse veya karayolu yoksa)
      const isViable =
        (road.status === 'none' && d1 <= 250 && d2 <= 250) ||
        (totalDist <= straightKm * 1.55 && d1 <= 200 && d2 <= 200);

      if (isViable && seaKm >= 15) {
        const leg1Time = Math.round((d1 / CAR_SPEED_KMH) * 60);
        const leg1Cost = toTrip(d1 * rates.carLitersPerKm * rates.fuelPricePerLiter);

        const ferryTime = Math.round(35 + (seaKm / FERRY_SPEED_KMH) * 60);
        const ferryCost = toTrip(rates.ferry.base + rates.ferry.perKm * seaKm);

        const leg2Time = Math.round((d2 / BUS_SPEED_KMH) * 60);
        const leg2Cost = toTrip(rates.bus.base + rates.bus.perKm * d2);

        const transferWait = 45; // dk
        const totalDuration = leg1Time + ferryTime + leg2Time + transferWait;
        const totalCost = leg1Cost + ferryCost + leg2Cost;

        const subLegs: TransferSubLeg[] = [];
        if (d1 >= 2) {
          subLegs.push({
            fromName: from.name,
            toName: dir.portStart.name,
            mode: 'car',
            distanceKm: round1(d1),
            durationMin: leg1Time,
            estimatedCost: leg1Cost,
            detail: `${dir.portStart.name} limanına sürüş`,
          });
        }

        subLegs.push({
          fromName: dir.portStart.name,
          toName: dir.portEnd.name,
          mode: 'ferry',
          distanceKm: round1(seaKm),
          durationMin: ferryTime,
          estimatedCost: ferryCost,
          detail: `Deniz geçişi (${ferry.id})`,
        });

        if (d2 >= 2) {
          subLegs.push({
            fromName: dir.portEnd.name,
            toName: to.name,
            mode: 'bus',
            distanceKm: round1(d2),
            durationMin: leg2Time,
            estimatedCost: leg2Cost,
            detail: 'Varış noktasına karayolu aktarması',
          });
        }

        results.push({
          id: `transfer-ferry-${ferry.id}`,
          title: `${dir.portStart.name} Feribot + Karayolu`,
          primaryMode: 'ferry',
          transferHubName: `${dir.portStart.name} / ${dir.portEnd.name}`,
          legs: subLegs,
          totalDistanceKm: round1(totalDist),
          totalDurationMin: totalDuration,
          transferWaitMin: transferWait,
          estimatedCost: totalCost,
          badge: 'Deniz Geçişi ile Kısayol',
          notes: [
            'Deniz geçişi ile otoyol dolanmasından veya körfez trafiğinden tasarruf sağlar.',
            'Liman biniş ve inişleri için 45 dk aktarma payı hesaplanmıştır.',
          ],
        });
        break; // Bu hat için en iyi yönü aldık
      }
    }
  }

  // -------------------------------------------------------------
  // 2. ALTERNATİF: Yüksek Hızlı Tren / Demiryolu Aktarması
  // -------------------------------------------------------------
  for (const hub of TRANSIT_HUBS) {
    if (hub.type !== 'rail' && hub.type !== 'multimodal') continue;

    const d1 = haversineKm(from, hub);
    const d2 = haversineKm(hub, to);
    const totalDist = d1 + d2;

    // Hub, kalkış veya varış noktasına çok yakın değilse ve güzergâh üstündeyse
    const isHubBetween =
      d1 >= 35 &&
      d2 >= 35 &&
      totalDist <= straightKm * 1.35 &&
      straightKm >= 90;

    if (isHubBetween) {
      const leg1Time = Math.round(20 + (d1 / TRAIN_SPEED_KMH) * 60);
      const leg1Cost = toTrip(rates.train.base + rates.train.perKm * d1);

      const leg2Time = Math.round(20 + (d2 / TRAIN_SPEED_KMH) * 60);
      const leg2Cost = toTrip(rates.train.base + rates.train.perKm * d2);

      const transferWait = 35; // dk gar aktarması
      const totalDuration = leg1Time + leg2Time + transferWait;
      const totalCost = leg1Cost + leg2Cost;

      results.push({
        id: `transfer-rail-${hub.id}`,
        title: `${hub.city} Aktarmalı Hızlı Tren`,
        primaryMode: 'train',
        transferHubName: hub.name,
        legs: [
          {
            fromName: from.name,
            toName: hub.name,
            mode: 'train',
            distanceKm: round1(d1),
            durationMin: leg1Time,
            estimatedCost: leg1Cost,
            detail: `1. Tren Seferi (${hub.city} yönü)`,
          },
          {
            fromName: hub.name,
            toName: to.name,
            mode: 'train',
            distanceKm: round1(d2),
            durationMin: leg2Time,
            estimatedCost: leg2Cost,
            detail: `2. Tren Seferi (${to.name} yönü)`,
          },
        ],
        totalDistanceKm: round1(totalDist),
        totalDurationMin: totalDuration,
        transferWaitMin: transferWait,
        estimatedCost: totalCost,
        badge: 'Hızlı Tren Bağlantısı',
        notes: [
          `${hub.name} aktarmalı yüksek hızlı demiryolu seyahati.`,
          'Garda peron değişimi için 35 dk aktarma bekleme süresi hesaplanmıştır.',
        ],
      });
    }
  }

  // -------------------------------------------------------------
  // 3. ALTERNATİF: Uçak + Havalimanı / Karayolu Transferi (Uzun Mesafe)
  // -------------------------------------------------------------
  if (straightKm >= 450) {
    // En uygun büyük hub'ı ara
    for (const hub of TRANSIT_HUBS) {
      if (hub.type !== 'air' && hub.type !== 'multimodal') continue;

      const dAir = haversineKm(from, hub);
      const dGround = haversineKm(hub, to);

      if (dAir >= 300 && dGround >= 30 && dGround <= 350) {
        const flightTime = Math.round(60 + dAir / FLIGHT_KM_PER_MIN);
        const flightCost = toTrip(rates.flight.base + rates.flight.perKm * dAir);

        const groundTime = Math.round(25 + (dGround / BUS_SPEED_KMH) * 60);
        const groundCost = toTrip(rates.bus.base + rates.bus.perKm * dGround);

        const transferWait = 60; // dk havalimanı çıkış ve otobüs/tren transferi
        const totalDuration = flightTime + groundTime + transferWait;
        const totalCost = flightCost + groundCost;

        results.push({
          id: `transfer-air-${hub.id}`,
          title: `Uçak (${hub.city}) + Karayolu Bağlantısı`,
          primaryMode: 'flight',
          transferHubName: hub.name,
          legs: [
            {
              fromName: from.name,
              toName: hub.name,
              mode: 'flight',
              distanceKm: round1(dAir),
              durationMin: flightTime,
              estimatedCost: flightCost,
              detail: `${hub.city} Havalimanı Uçuşu`,
            },
            {
              fromName: hub.name,
              toName: to.name,
              mode: 'bus',
              distanceKm: round1(dGround),
              durationMin: groundTime,
              estimatedCost: groundCost,
              detail: 'Havalimanı transferi / şehirlerarası otobüs',
            },
          ],
          totalDistanceKm: round1(dAir + dGround),
          totalDurationMin: totalDuration,
          transferWaitMin: transferWait,
          estimatedCost: totalCost,
          badge: 'Uçak + Bölgesel Bağlantı',
          notes: [
            'Uzun mesafede havayolu hızı ile varış şehrine kara transferi kombinasyonu.',
            'Havalimanı bagaj alımı ve transfer için 60 dk aktarma payı eklenmiştir.',
          ],
        });
        break; // En uygun ilk hava transferini ekle
      }
    }
  }

  // En uygun ilk 3 aktarmalı seçeneği döndür
  return results.slice(0, 3);
}
