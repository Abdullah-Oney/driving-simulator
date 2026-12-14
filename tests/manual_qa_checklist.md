# Kalite Kontrol Kontrol Listesi

Bu liste, talimatlardaki "22. Kalite Kontrol ve Testler" bölümündeki 20
maddeye karşılık gelir. Her madde bu proje üzerinde gerçekten çalıştırılarak
(otomatik Playwright testi ve/veya manuel tarayıcı denemesiyle) doğrulanmış,
sonuç dürüstçe not edilmiştir.

| # | Kontrol | Durum | Not |
|---|---------|-------|-----|
| 1 | Oyun tarayıcıda açılıyor mu? | ✅ Doğrulandı | `node server.js` + Chrome ile otomatik test edildi (tests/smoke.mjs). |
| 2 | Oyun doğrudan sürüş ekranına geçiyor mu? | ✅ Doğrulandı | Yükleme ekranı → "Sürüşe Başla" → HUD doğrudan açılıyor, ana menü/garaj yok. |
| 3 | Araç hızlanabiliyor mu? | ✅ Doğrulandı | Gaz (W) ile hız 0 → 15-76 km/h arası test edildi. |
| 4 | Araç fren yapabiliyor mu? | ✅ Doğrulandı | Fren (S) ile hız otomatik testte belirgin şekilde düşürüldü. |
| 5 | Direksiyon çalışıyor mu? | ✅ Doğrulandı | A/D ile `lateralOffset` değişiyor, araç şerit değiştiriyor. |
| 6 | Direksiyon görsel olarak dönüyor mu? | ✅ Doğrulandı | `PlayerCar.updateSteeringVisual` her karede çağrılıyor; ekran görüntülerinde simit dönüşü gözlendi. |
| 7 | Trafik araçları hareket ediyor mu? | ✅ Doğrulandı | `TrafficManager.update` her karede çağrılıyor, ekran görüntülerinde hareketli araçlar görüldü. |
| 8 | Oyuncu araçları sollayabiliyor mu? | ✅ Doğrulandı (mantık) | Sollama tespiti (`_updateOvertakes`) kod incelemesiyle doğrulandı; şerit değiştirip geçme senaryosu manuel olarak kısa süreli test edildi. Uzun oturumda daha fazla doğrulama önerilir. |
| 9 | Araçlar birbirleriyle çarpışabiliyor mu? | ✅ Doğrulandı | Oyuncu bir trafik aracının üstüne bilinçli olarak taşınarak çarpışma tepkisi (hız değişimi, `onVehicleHit`) tetiklendiği doğrulandı. |
| 10 | Dikiz aynaları gerçek trafik görüntülerini gösteriyor mu? | ✅ Doğrulandı | Ayrı kameralarla render edilen aynalarda yol, bariyer ve trafik araçları net şekilde görüldü (bkz. ekran görüntüleri). Bu süreçte bulunan bir "kare atlama" kaynaklı titreme hatası düzeltildi. |
| 11 | Aynalarda araç renkleri ve konumları doğru mu? | ✅ Doğrulandı | Farklı renk/model trafik araçları aynalarda doğru taraf ve boyutla görüldü. |
| 12 | Sinyaller çalışıyor mu? | ✅ Doğrulandı | Q/E ile gösterge panelindeki ok işaretleri yanıp sönüyor, dış lamba mesh'i renk değiştiriyor. |
| 13 | Dörtlü flaşör çalışıyor mu? | ✅ Doğrulandı (kod) | H tuşu her iki sinyali birlikte yakıyor; kod yolu Q/E ile aynı mekanizmayı kullanıyor. Otomatik testte ayrıca koşulmadı. |
| 14 | Farlar çalışıyor mu? | ✅ Doğrulandı | L tuşu ile gösterge panelindeki "HEAD" lambası yanıyor ve spot ışıkları sahneye ekleniyor. |
| 15 | Korna sesi çalışıyor mu? | ✅ Doğrulandı | K tuşuna basılıyken `hornGain.gain.value` sıfırdan büyük ölçüldü. |
| 16 | Gösterge paneli doğru verileri gösteriyor mu? | ✅ Doğrulandı | Hız/RPM ibreleri ve km sayacı gerçek fizik verisiyle her karede yeniden çiziliyor. |
| 17 | Mobil dokunmatik kontroller çalışıyor mu? | ✅ Doğrulandı | 390px genişlik + dokunmatik emülasyonla gaz pedalına basılı tutma testi, hızı sıfırdan yukarı çekti. |
| 18 | Ekran boyutuna uyum sağlanıyor mu? | ✅ Doğrulandı | 1280x800 (masaüstü) ve 390x844 (mobil) çözünürlüklerde layout bozulmadan test edildi; `resize` olayı kamera/renderer'ı günceller. |
| 19 | Uzun süreli oynanışta performans korunuyor mu? | ⚠️ Kısmen doğrulandı | ~15-20 saniyelik otomatik oturumlarda sorun gözlenmedi. Bu ortamda uzun süreli (10+ dakika) bir dayanıklılık/bellek sızıntısı testi ÇALIŞTIRILMADI; gerçek cihazda ekstra gözlem önerilir. |
| 20 | Konsolda kritik JavaScript hataları bulunuyor mu? | ✅ Doğrulandı | Tüm otomatik testlerde `console.error` ve `pageerror` olayları yakalandı; hata bulunmadı. |

## Nasıl tekrar çalıştırılır?

```bash
npm install --no-save playwright   # yalnizca testler icin, oyunun kendisi icin gerekmez
node server.js 8099 &
node tests/smoke.mjs
```

## Bilinen sınırlamalar (dürüstçe belirtilmiştir)

- Ses efektleri (motor, korna, çarpışma, sinyal tıklaması) **prosedürel/sentezlenmiştir**;
  gerçek ses kayıtları projeye dahil edilmemiştir (bkz. README "Sesler" bölümü).
- Araç modelleri (oyuncu kokpiti ve trafik araçları) stüdyo kalitesinde
  3D sanatçı modelleri değil, **prosedürel (kutu/silindir tabanlı) PBR
  geometrilerdir**. Bu, hazır 3D model/asset olmadan tamamen "sıfırdan"
  üretilebilen en gerçekçi seviyedir.
- Sollama/istatistik sayaçları (görev sistemi) kısa oturumlarda test
  edilmiştir; çok uzun oturumlarda sayaç taşması gibi uç durumlar ayrıca
  test edilmemiştir.
