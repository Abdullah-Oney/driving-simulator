# Otoyol Sürüş Simülatörü (Web / 3D)

Three.js (WebGL) tabanlı, tarayıcı üzerinde oynanan, araç içi (cockpit) kameralı
bir otoyol sürüş simülatörünün ilk (temel) sürümü. Üç şeritli bir otoyolda
trafik arasında sürüş yapar; gerçek zamanlı dikiz aynaları, çalışan gösterge
paneli, sinyal/far/korna sistemleri, araç-araç ve araç-bariyer çarpışma
fiziği, mobil dokunmatik kontroller ve bir ayarlar menüsü içerir.

> Bu, isteğin 25. maddesinde tarif edilen "ilk aşama, sağlam temel sürüm"
> felsefesiyle geliştirilmiştir: küçük ama üzerine inşa edilebilir bir mimari.

## Hızlı başlangıç

Gereksinim: [Node.js](https://nodejs.org) (v18+ önerilir, bu projede v22 ile
test edilmiştir). Başka hiçbir şeye ihtiyacınız yok — derleme/bundler adımı
yoktur, proje düz statik dosyalardan oluşur.

```bash
cd highway-driving-simulator
node server.js          # varsayılan port 8080
# veya belirli bir port için:
node server.js 8099
```

Sonra tarayıcınızda `http://localhost:8080` (veya seçtiğiniz port) adresini
açın, "SÜRÜŞE BAŞLA" düğmesine tıklayın.

`npm install` çalıştırmanıza GEREK YOKTUR: `three.js` kütüphanesinin gereken
sürümü zaten `public/vendor/three/three.module.min.js` içinde projeye dahil
edilmiştir (internet bağlantısı olmadan da çalışır). `package.json`/`npm
install`, yalnızca ileride bir paket yöneticisiyle çalışmak isterseniz veya
`tests/smoke.mjs` otomatik testini çalıştırmak isterseniz gereklidir.

## Kontroller

| Eylem | Klavye | Dokunmatik |
|---|---|---|
| Gaz | `W` / `↑` | Sağ alt yeşil pedal |
| Fren | `S` / `↓` | Sağ alt kırmızı pedal |
| Direksiyon | `A`/`D` veya `←`/`→` | Sol alt sanal direksiyon (sürükle) |
| Sol / Sağ sinyal | `Q` / `E` | Üst sağ ◀ / ▶ düğmeleri |
| Dörtlü flaşör | `H` | Üst sağ ✛ düğmesi |
| Far / Uzun far | `L` (tekrar basınca uzun far) | Üst sağ 💡 düğmesi |
| Korna | `K` (basılı tut) | Üst sağ 🔊 düğmesi (basılı tut) |
| Silecek | `R` | — |
| El freni | `Space` | — |
| Ayarlar menüsü | `Esc` | ⚙ düğmesi (sağ üst) |

Dokunmatik kontroller varsayılan olarak yalnızca dokunmatik cihazlarda
görünür; Ayarlar → "Kontrol Türü" ile zorla açıp kapatabilirsiniz.

## Neler var (v1 kapsamı)

- Araç içi (cockpit) kamera: torpido, direksiyon (gerçek dönüşlü), konsol,
  A-direkleri, silecekler, kaputun bir kısmı.
- Üç şeritli, segment tabanlı "sonsuz" otoyol (bariyerler, ağaçlar, tabelalar,
  uzak tepe silüeti).
- Gerçekçi(leştirilmiş) sürüş fiziği: hıza bağlı direksiyon hassasiyeti,
  kademeli gaz/fren, sürtünme/hava direnci, motor devri (RPM) simülasyonu.
- Farklı model/renk/boyutta trafik araçları; şerit takibi, araç takip
  mesafesi, kontrollü şerit değiştirme davranışı.
- **Üç ayrı gerçek 3D kameradan** render edilen dikiz aynaları (sol dış, sağ
  dış, iç ayna) — statik resim değildir, aracın o noktasından bakan gerçek
  sahne görüntüsüdür.
- Çalışan gösterge paneli (hız, RPM, vites, yakıt, km sayacı, uyarı lambaları).
- Sinyal / dörtlü flaşör / far / uzun far / korna / silecek sistemleri —
  hepsi gerçek durum verisiyle çalışır (sahte/dekoratif düğme yoktur).
- Araç-araç ve araç-bariyer çarpışma fiziği (penetrasyon düzeltme + hız/yanal
  tepki + kamera sarsıntısı + çarpışma sesi).
- Basit, modüler görev sistemi (mesafe, çarpışmasız süre, sollama sayısı,
  şeritte kalma).
- Masaüstü (klavye) ve mobil (dokunmatik) kontroller; ekran boyutuna uyum.
- Ayarlar menüsü: grafik kalitesi, ses seviyeleri, direksiyon/gaz/fren
  hassasiyeti, kontrol türü, FOV, ayna kalitesi — hepsi gerçekten oyunu
  etkiler ve `localStorage`'da saklanır.

## Bilinçli sadeleştirmeler (dürüstçe belirtilmiştir)

Bu ortamda hazır 3D sanatçı modelleri, lisanslı ses kayıtları veya bir 3D
modelleme/ses stüdyosu bulunmuyor. Bu yüzden:

- **Araç modelleri prosedüreldir** (kutu/silindir/torus gibi temel
  geometrilerden PBR malzemelerle oluşturulmuştur), stüdyo kalitesinde
  poligon-yoğun sanatçı modelleri değildir. Görsel olarak temiz ve tutarlı
  bir "düşük-orta poli" stil hedeflenmiştir. `src/vehicle/PlayerCar.js` ve
  `src/traffic/TrafficCar.js` dosyalarını gerçek bir `.glb`/`.gltf` model
  yükleyecek şekilde güncelleyerek (bkz. aşağıdaki "Yeni araç ekleme")
  kolayca yükseltebilirsiniz.
- **Tüm sesler sentezlenmiştir** (Web Audio API osilatör/gürültü tamponları
  ile), gerçek motor/korna kayıtları değildir. `src/audio/AudioSystem.js`
  dosyasındaki `_buildEngine`, `_buildHorn` vb. metodları, `public/audio/`
  klasörüne koyacağınız gerçek ses dosyalarını `AudioBufferSourceNode` ile
  çalacak şekilde değiştirilebilir.
- Yol şu an **düz** bir otoyoldur (viraj yoktur) — madde 2/8'de "ilk sürümde
  tek bir sürüş senaryosu" talimatına uygun olarak kapsam bilinçli şekilde
  sınırlandırılmıştır.
- Trafik araçları oyuncuyu "görmez" / ondan kaçınmaz; yalnızca kendi
  şeritlerindeki diğer trafik araçlarına göre hız ayarlar ve şerit
  değiştirir. Oyuncuyla etkileşim tamamen fiziksel çarpışma sistemi
  üzerinden olur.
- Hasar sistemi görsel kaporta deformasyonu İÇERMEZ (madde 11'in izin
  verdiği şekilde); fiziksel tepki (hız kaybı, sarsıntı, ses) tamdır.

## Proje yapısı

```
highway-driving-simulator/
├── index.html              # Tek sayfa; HUD/menü DOM yapısı
├── server.js                # Bağımlılıksız statik dosya sunucusu
├── package.json
├── src/
│   ├── main.js               # Yükleme ekranı + başlatma akışı
│   ├── game/Game.js           # Tüm sistemleri birbirine bağlayan ana sınıf
│   ├── game/MissionManager.js
│   ├── vehicle/PlayerCar.js    # Kokpit 3D modeli
│   ├── physics/VehiclePhysics.js
│   ├── physics/Collision.js
│   ├── road/RoadSystem.js      # Segment tabanlı sonsuz yol
│   ├── road/RoadTextures.js    # Prosedürel asfalt/çim dokuları
│   ├── traffic/TrafficManager.js
│   ├── traffic/TrafficCar.js   # Prosedürel trafik araç modeli
│   ├── camera/CameraRig.js     # Sürücü kamerası + tepkisel hareket
│   ├── mirrors/MirrorSystem.js # Gerçek 3 kameralı dikiz aynaları
│   ├── audio/AudioSystem.js    # Prosedürel ses sistemi
│   ├── controls/               # Klavye + dokunmatik girdi
│   ├── settings/SettingsStore.js
│   └── ui/                     # Dashboard, ayarlar menüsü, CSS
├── public/
│   └── vendor/three/           # three.js (yerel, CDN'siz)
└── tests/
    ├── smoke.mjs                # Otomatik Playwright duman testi
    └── manual_qa_checklist.md   # 20 maddelik QA kontrol listesi + sonuçlar
```

## Hangi dosyalar neyi değiştirir?

- **Direksiyon/gaz/fren hassasiyeti, FOV, grafik/ayna kalitesi, ses
  seviyeleri**: Oyun içi Ayarlar menüsünden (⚙ veya `Esc`) değiştirilir;
  kod değişikliği gerekmez. Varsayılan değerler `src/settings/SettingsStore.js`
  içindeki `DEFAULTS` nesnesindedir.
- **Yeni klavye tuşu ataması**: `src/controls/InputManager.js` içindeki
  `KEYMAP` nesnesi.
- **Trafik yoğunluğu / araç sayısı**: `src/traffic/TrafficManager.js` içindeki
  `CAR_COUNT_BY_QUALITY`.
- **Yol genişliği / şerit sayısı**: `src/road/RoadSystem.js` içindeki
  `LANE_WIDTH`, `LANE_COUNT` sabitleri (üç şeritten fazlasını denerseniz
  `PLAYER_WIDTH`/bariyer mesafelerini de gözden geçirin).
- **Fizik ayarları (motor gücü, fren kuvveti, maksimum hız vb.)**:
  `src/physics/VehiclePhysics.js` dosyasının en üstündeki sabitler.

## Yeni araç / trafik modeli ekleme

`src/traffic/TrafficCar.js` içindeki `BODY_PRESETS` dizisine yeni bir satır
eklemeniz yeterlidir:

```js
{ kind: 'pickup', color: 0x224466, length: 5.0, width: 1.9, height: 1.6 },
```

`TrafficManager`, bu diziyi otomatik olarak döngüsel kullanır (renk/model
çeşitliliği madde 7 gereğidir). Gerçek bir 3D model (`.glb`) yüklemek
isterseniz, `createTrafficCarMesh` fonksiyonunu bir `GLTFLoader` çağrısıyla
değiştirip döndürülen `group`'un `userData.length`/`userData.width`
alanlarını (çarpışma kutusu için kullanılır) doldurmanız yeterlidir.

Oyuncunun aracı için aynı mantık `src/vehicle/PlayerCar.js` dosyasındadır;
`COCKPIT_ONLY_LAYER` katmanına eklenen her nesne yalnızca ana sürücü
kamerasında görünür, dikiz aynalarında GÖRÜNMEZ (bu, aynaların kendi
kokpitinizi göstermemesi için kasıtlıdır).

## Grafik ayarları nereden düzenlenir?

- Oyun içi: Ayarlar → Grafik Kalitesi (düşük/orta/yüksek) — gölgeleri ve
  piksel oranını canlı olarak değiştirir.
- Kod içi ince ayar: `src/game/Game.js` → `_applyQuality()` metodu
  (piksel oranı, gölge haritası tipi) ve `src/road/RoadSystem.js` →
  `_addRoadsideProps()` (kaliteye göre kenar dekor yoğunluğu).
- Trafik araç sayısına göre kalite eşlemesi: `src/traffic/TrafficManager.js`
  → `CAR_COUNT_BY_QUALITY`.

> Not: Trafik yoğunluğu ve kenar dekor yoğunluğu şu an sayfa YÜKLENİRKEN
> belirlenir (performans/basitlik dengesi için); kalite ayarını oyun
> ortasında değiştirdiğinizde gölge/piksel oranı anında değişir, ancak
> trafik sayısı bir sonraki sayfa yenilemesinde güncellenir.

## Otomatik testler

```bash
npm install --no-save playwright   # yalnizca bu adim icin internet gerekir
node server.js 8099 &
node tests/smoke.mjs
```

Bu script gerçek bir Chrome açar, oyunu oynatır (hızlanma, frenleme, korna,
silecek, yapay bir çarpışma, mobil dokunmatik gaz) ve konsolda hiç hata
olmadığını doğrular. Ayrıntılı sonuçlar ve hangi maddelerin nasıl
doğrulandığı için bkz. `tests/manual_qa_checklist.md`.

## Sonraki sürümler için öneriler

Madde 25'teki geliştirme stratejisine uygun olarak, bu temel üzerine
eklenebilecek doğal sonraki adımlar: viraj/kavşak içeren daha uzun bir
parkur, gerçek 3D araç modelleri (glTF), lisanslı/kaydedilmiş sesler, gece/
yağmur hava durumu (silecek altyapısı zaten hazır), ayrıntılı kaporta hasarı,
ve çoklu görev/skor tablosu.
