# 🗺️ Frimap - Harita Entegreli Rota ve Seyahat Planlayıcı

Frimap, çoklu duraklı rota planlama, toplu taşıma ve alternatif ulaşım modları karşılaştırması, gerçek zamanlı hava durumu ve seyahat arkadaşlarıyla ortak plan yönetimi sunan modern bir React Native & Expo mobil uygulamasıdır.

---

## 📱 Projeyi Çalıştırma (Expo & QR Kod)

Projeyi telefonunuzda veya emülatörde çalıştırmak için aşağıdaki adımları izleyin:

### 1. Ön Gereksinimler

* Bilgisayarınızda **Node.js** (v18 veya üzeri) kurulu olmalıdır.
* Telefonunuza **Expo Go** uygulamasını yükleyin:
  * [Android için Expo Go (Google Play)](https://play.google.com/store/apps/details?id=host.exp.exponent)
  * [iOS için Expo Go (App Store)](https://apps.apple.com/app/expo-go/id982107779)
* **Önemli:** Telefonunuz ile bilgisayarınızın **aynı Wi-Fi ağına** bağlı olduğundan emin olun.

---

### 2. Bağımlılıkları Yükleyin

Proje kök dizininde bir terminal açın ve paketleri yükleyin:

```bash
npm install
```

---

### 3. Ortam Değişkenlerini Yapılandırın (.env)

Projede Firebase yetkilendirmesi ve harita servisleri için `.env` dosyası gereklidir. Örnek dosyayı kopyalayın:

```bash
# Windows PowerShell için:
Copy-Item .env.example .env

# Mac / Linux için:
cp .env.example .env
```

Oluşan `.env` dosyasını bir metin düzenleyiciyle açıp Firebase ve (isteğe bağlı) OpenRouteService anahtarlarınızı girin:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id

# İsteğe bağlı (Boş bırakılırsa yedek OSRM servisi devreye girer):
EXPO_PUBLIC_ORS_API_KEY=
```

---

### 4. Geliştirici Sunucusunu Başlatın (QR Kod Alma)

Aşağıdaki komutla Expo sunucusunu başlatın:

```bash
npx expo start
```
*(veya `npm start`)*

Komutu çalıştırdıktan sonra terminalde büyük bir **QR Kod** görünecektir.

---

### 5. Telefonda Çalıştırma (QR Kod Tarama)

* **Android Cihazlar:**
  1. Telefonunuzda **Expo Go** uygulamasını açın.
  2. Ana ekrandaki **"Scan QR code"** butonuna dokunun.
  3. Terminaldeki QR kodu kameranızla tarayın.
  4. Uygulama indirilip otomatik olarak açılacaktır.

* **iOS (iPhone) Cihazlar:**
  1. Telefonunuzun standart **Kamera** uygulamasını açın.
  2. Terminaldeki QR koda kameranızı tutun.
  3. Ekranda beliren **"Open in Expo Go"** bildirimine dokunun.

---

### ⚠️ Bağlantı Sorunu Yaşarsanız (Tunnel Modu)

Eğer telefonunuz ve bilgisayarınız aynı Wi-Fi ağında değilse, üniversite/şirket gibi güvenlik duvarı (firewall) kısıtlamalı ağlardaysanız ya da QR kodu okuttuğunuzda bağlanmıyorsa:

```bash
npx expo start --tunnel
```

> **Not:** `--tunnel` modu internet üzerinden güvenli bir tünel açarak farklı ağlarda veya mobil veride olsanız bile telefonunuzun bilgisayara bağlanmasını sağlar.

---

### 🖥️ Diğer Çalıştırma Seçenekleri

Terminalde Expo sunucusu çalışırken aşağıdaki tuşlara basarak ilgili ortamları başlatabilirsiniz:

| Tuş / Komut | Açıklama |
| :--- | :--- |
| `a` veya `npx expo start --android` | Android Emülatöründe başlatır |
| `i` veya `npx expo start --ios` | iOS Simülatöründe başlatır (yalnızca macOS) |
| `w` veya `npx expo start --web` | Web tarayıcısında açar |
| `r` | Uygulamayı telefonda/emülatörde yeniden yükler (Reload) |
| `m` | Cihazda geliştirici menüsünü açar/kapatır |
| `c` | Terminali temizler ve QR kodu yeniden gösterir |

---

## 🛠️ Kullanılan Teknolojiler

* **Çatı:** React Native & Expo SDK 58
* **Navigasyon:** React Navigation (Native Stack & Bottom Tabs)
* **Harita & Rota:** `react-native-maps`, OpenRouteService & OSRM
* **Veritabanı & Kimlik Doğrulama:** Firebase Auth, Firestore
* **Animasyon & Arayüz:** `react-native-reanimated`, `@gorhom/bottom-sheet`, `react-native-draggable-flatlist`, Lucide Icons
* **Tip Güvenliği:** TypeScript
