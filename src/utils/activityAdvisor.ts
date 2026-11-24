import type { ActivitySuggestion, DayForecast } from '../types/weather';

/**
 * Günlük hava tahminine göre dinamik, kategorize edilmiş aktivite ve seyahat tavsiyeleri üretir.
 */
export function getSmartActivitySuggestions(forecast: DayForecast): ActivitySuggestion[] {
  const suggestions: ActivitySuggestion[] = [];
  const { condition, tempMax, precipitationProbMax, windSpeedMax } = forecast;

  const isRainy =
    condition === 'rain' ||
    condition === 'drizzle' ||
    condition === 'thunderstorm' ||
    precipitationProbMax >= 55;

  const isSnowy = condition === 'snow';
  const isFoggy = condition === 'fog';
  const isHot = tempMax >= 29;
  const isPleasant = tempMax >= 16 && tempMax < 29 && !isRainy;
  const isCool = tempMax >= 10 && tempMax < 16 && !isRainy;
  const isCold = tempMax < 10;
  const isWindy = windSpeedMax >= 32;

  // 1. Yağmurlu / Fırtınalı Koşullar
  if (isRainy) {
    suggestions.push({
      id: 'rain-museums',
      title: 'Müzeler ve Sanat Galerileri',
      description: 'Hava yağışlıyken şehrin köklü müzelerini, saraylarını veya sergi alanlarını keşfetmek için harika bir gün.',
      category: 'indoor',
      badge: 'Kapalı Alan',
      suitability: 'highly_recommended',
    });

    suggestions.push({
      id: 'rain-bazaars',
      title: 'Kapalı Çarşılar ve Pasajlar',
      description: 'Tarihi pasajlarda, kapalı bedestenlerde veya butik AVM’lerde yerel alışverişin tadını çıkarın.',
      category: 'indoor',
      badge: 'Alışveriş',
      suitability: 'highly_recommended',
    });

    suggestions.push({
      id: 'rain-cafes',
      title: 'Sıcak Kahve ve Kitap Kafeler',
      description: 'Pencere kenarında yağmuru izleyerek yerel tatlılar ve sıcak içecekler eşliğinde dinlenin.',
      category: 'food',
      badge: 'Yeme & İçme',
      suitability: 'recommended',
    });

    suggestions.push({
      id: 'rain-warning',
      title: 'Şemsiye ve Su Geçirmez Ayakkabı',
      description: `%${precipitationProbMax} yağış ihtimali bulunuyor. Şemsiyenizi ve su geçirmez ayakkabınızı yanınıza almayı unutmayın.`,
      category: 'warning',
      badge: 'Seyahat Uyarısı',
      suitability: 'caution',
    });
  }

  // 2. Karlı Koşullar
  else if (isSnowy) {
    suggestions.push({
      id: 'snow-views',
      title: 'Kış Manzarası ve Kar Yürüyüşü',
      description: 'Beyaza bürünen tarihi sokaklarda ve parklarda kartpostallık fotoğraflar çekin.',
      category: 'outdoor',
      badge: 'Açık Hava',
      suitability: 'recommended',
    });

    suggestions.push({
      id: 'snow-indoor',
      title: 'Sıcak Hamamlar veya Tarihi Kütüphaneler',
      description: 'Soğuk havalarda geleneksel hamamlar, termal alanlar veya sıcak kütüphanelerde vakit geçirin.',
      category: 'indoor',
      badge: 'Kapalı Alan',
      suitability: 'highly_recommended',
    });

    suggestions.push({
      id: 'snow-food',
      title: 'Kış Çorbaları ve Sıcak Çikolata',
      description: 'Yerel fırınlarda taze kış lezzetleri ve içinizi ısıtacak sıcak içecek molası verin.',
      category: 'food',
      badge: 'Yeme & İçme',
      suitability: 'highly_recommended',
    });

    suggestions.push({
      id: 'snow-warning',
      title: 'Termal Katman ve Kaymaz Taban',
      description: 'Hava sıcaklığı düşüşte. Termal içlik, eldiven, bere ve kaymaz tabanlı bot giyilmesi önerilir.',
      category: 'warning',
      badge: 'Giyim Uyarısı',
      suitability: 'caution',
    });
  }

  // 3. Sıcak / Güneşli Koşullar
  else if (isHot) {
    suggestions.push({
      id: 'hot-coast',
      title: 'Sahil, Nehir veya Plaj Molası',
      description: 'Sıcak havada sahil şeridi, feribot turu veya göl kenarı dinlenmeleri en ferahlatıcı seçenek.',
      category: 'outdoor',
      badge: 'Açık Hava',
      suitability: 'highly_recommended',
    });

    suggestions.push({
      id: 'hot-parks',
      title: 'Gölgeli Korular ve Botanik Parklar',
      description: 'Öğle saatlerinin yakıcı güneşinden kaçmak için ağaçlık parklarda ve korularda yürüyüş yapın.',
      category: 'outdoor',
      badge: 'Doğa',
      suitability: 'recommended',
    });

    suggestions.push({
      id: 'hot-indoor-noon',
      title: 'Öğle Saatlerinde Klimalı Müzeler',
      description: 'Güneşin en dik olduğu 12:00 - 15:00 saatleri arasında klimalı sergi ve müzelere sığının.',
      category: 'indoor',
      badge: 'Kültür',
      suitability: 'recommended',
    });

    suggestions.push({
      id: 'hot-warning',
      title: 'Güneş Koruması ve Bol Sıvı',
      description: `Sıcaklık ${tempMax}°C seviyesinde. Güneş kremi, şapka ve bol su bulundurmayı ihmal etmeyin.`,
      category: 'warning',
      badge: 'Sağlık Uyarısı',
      suitability: 'caution',
    });
  }

  // 4. İdeal / Ilık / Gezi Havası (En yaygın seyahat durumu)
  else if (isPleasant) {
    suggestions.push({
      id: 'pleasant-walking',
      title: 'Tarihi Şehir Yürüyüşü',
      description: 'Hava koşulları açık havada uzun yürüyüşler ve tarihi sokakları keşfetmek için ideal.',
      category: 'outdoor',
      badge: 'Açık Hava',
      suitability: 'highly_recommended',
    });

    suggestions.push({
      id: 'pleasant-viewpoint',
      title: 'Panoramik Seyir Tepeleri ve Meydanlar',
      description: 'Berrak havada şehrin en iyi manzara noktalarına çıkıp fotoğraf çekmek için kusursuz bir gün.',
      category: 'outdoor',
      badge: 'Manzara',
      suitability: 'highly_recommended',
    });

    suggestions.push({
      id: 'pleasant-outdoor-cafe',
      title: 'Açık Hava Kafeleri ve Sokak Lezzetleri',
      description: 'Meydandaki açık hava restoranlarında oturup yerel sokak lezzetlerini açık havada deneyimleyin.',
      category: 'food',
      badge: 'Gastronomi',
      suitability: 'recommended',
    });

    suggestions.push({
      id: 'pleasant-cycling',
      title: 'Bisiklet veya Elektrikli Scooter Turu',
      description: 'Ilık havada sahil ya da park parkurlarında iki tekerlekli turlarla şehri baştan başa gezin.',
      category: 'outdoor',
      badge: 'Aktivite',
      suitability: 'recommended',
    });
  }

  // 5. Serin Gezi Havası (10°C - 15°C)
  else if (isCool) {
    suggestions.push({
      id: 'cool-historic',
      title: 'Tarihi Semtler ve Kültür Yürüyüşü',
      description: 'Serin ve yağışsız havada hafif bir ceketle tarihi sokakları, kaleleri ve meydanları rahatça gezebilirsiniz.',
      category: 'outdoor',
      badge: 'Açık Hava',
      suitability: 'highly_recommended',
    });

    suggestions.push({
      id: 'cool-museums',
      title: 'Müzeler ve Tarihi Yapılar',
      description: 'Açık hava yürüyüşünü şehrin önemli müze ve kültür duraklarıyla birleştirerek dengeli bir rota oluşturun.',
      category: 'culture',
      badge: 'Kültür',
      suitability: 'recommended',
    });

    suggestions.push({
      id: 'cool-food',
      title: 'Yerel Lokantalar ve Kahve Molası',
      description: 'Yürüyüş arasında yöresel sıcak yemekler veya taze kahve eşliğinde keyifli bir mola verin.',
      category: 'food',
      badge: 'Gastronomi',
      suitability: 'recommended',
    });

    suggestions.push({
      id: 'cool-warning',
      title: 'Katmanlı Giyim Önerisi',
      description: `Gündüz ${tempMax}°C civarında seyreden hava akşam serinleyebilir. Yanınıza hafif bir mont veya hırka alın.`,
      category: 'warning',
      badge: 'Giyim İpucu',
      suitability: 'caution',
    });
  }

  // 6. Soğuk ama Karsız / Kuru Soğuk (< 10°C)
  else if (isCold) {
    suggestions.push({
      id: 'cold-indoor',
      title: 'Tarihi Yapılar ve Sanat Merkezleri',
      description: 'Hava soğuk olduğundan kapalı anıtlar, katedral veya camiler ve sergi salonları konforlu bir tercih.',
      category: 'indoor',
      badge: 'Kapalı Alan',
      suitability: 'highly_recommended',
    });

    suggestions.push({
      id: 'cold-food',
      title: 'Sıcak Geleneksel Çorba ve Fırın Molası',
      description: 'Yerel fırınların sıcak poğaçaları ve meşhur çorbacıları soğuk günde enerji toplamak için ideal.',
      category: 'food',
      badge: 'Yeme & İçme',
      suitability: 'highly_recommended',
    });

    suggestions.push({
      id: 'cold-warning',
      title: 'Rüzgar Geçirmez Mont ve Bere',
      description: `Gündüz en yüksek sıcaklık ${tempMax}°C civarında. Rüzgar kesici mont ve kalın çorap tavsiye edilir.`,
      category: 'warning',
      badge: 'Giyim Uyarısı',
      suitability: 'caution',
    });
  }

  // 7. Sisli Hava Uyarısı
  if (isFoggy && !isRainy) {
    suggestions.push({
      id: 'fog-warning',
      title: 'Sis ve Görüş Mesafesi Notu',
      description: 'Sisli havada seyir tepelerinde manzara kapanabilir; araç kullanacaksanız takip mesafesine dikkat edin.',
      category: 'warning',
      badge: 'Görüş Uyarısı',
      suitability: 'caution',
    });
  }

  // 8. Rüzgarlı Hava Uyarısı (ekstra)
  if (isWindy && !isRainy) {
    suggestions.push({
      id: 'wind-warning',
      title: 'Kuvvetli Rüzgar Uyarısı',
      description: `Rüzgar hızı ${windSpeedMax} km/s seviyesine çıkabilir. Deniz kenarlarında ve açık teraslarda dikkatli olun.`,
      category: 'warning',
      badge: 'Hava Uyarısı',
      suitability: 'caution',
    });
  }

  return suggestions;
}
