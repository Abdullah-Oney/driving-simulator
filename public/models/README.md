Bu klasör, ileride eklenecek gerçek varlıklar (assets) için ayrılmıştır.

Şu an için proje tüm 3D modelleri ve dokuları prosedürel olarak (kod
içinde) ürettiğinden burası boştur. Örneğin gerçek bir araç modeli
eklemek isterseniz `.glb`/`.gltf` dosyanızı bu klasöre (models/) koyup
`src/vehicle/PlayerCar.js` veya `src/traffic/TrafficCar.js` içinden bir
`GLTFLoader` ile yükleyebilirsiniz. Aynı mantık gerçek doku (textures/),
ses kaydı (audio/) ve yazı tipi (fonts/) dosyaları için de geçerlidir.
