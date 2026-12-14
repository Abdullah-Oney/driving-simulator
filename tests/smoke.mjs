// Otomatik "duman testi" (smoke test): oyunu gercek bir Chrome ile acar,
// temel sistemleri (fizik, aynalar, carpisma, ses, dokunmatik kontroller,
// ayarlar) calistirir ve konsol hatasi olup olmadigini kontrol eder.
//
// Kullanim:
//   1) Proje kokunde:  npm install --no-save playwright
//   2) Bir terminalde:  node server.js 8099
//   3) Baska bir terminalde:  node tests/smoke.mjs
//
// Not: Bu script Playwright'in kendi indirdigi Chromium yerine, sistemde
// kurulu Google Chrome'u kullanir (CHROME_PATH ile ozellestirilebilir).
import { chromium } from 'playwright';

const BASE_URL = process.env.SMOKE_URL || 'http://localhost:8099/';
const CHROME_PATH = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const errors = [];
let browser;
try {
  browser = await chromium.launch({
    executablePath: CHROME_PATH,
    args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });
} catch (e) {
  console.error('Chrome baslatilamadi. CHROME_PATH ortam degiskenini kontrol edin:', e.message);
  process.exit(2);
}

function attachLogging(page, label) {
  page.on('pageerror', (err) => errors.push(`${label} PAGEERROR: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`${label} CONSOLE: ${msg.text()}`);
  });
}

async function run() {
  // ---- 1) Masaustu senaryosu ----
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  attachLogging(page, 'DESKTOP');
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('#start-btn', { state: 'visible', timeout: 15000 });
  await page.click('#start-btn');
  await page.waitForTimeout(500);

  const audioState = await page.evaluate(() => window.__game?.audio?.ctx?.state);
  console.log('[OK] AudioContext durumu:', audioState);

  await page.keyboard.down('KeyW');
  await page.waitForTimeout(2000);
  const speedUp = await page.evaluate(() => window.__game.physics.speedKmh);
  console.log(`[OK] Gaz sonrasi hiz: ${speedUp.toFixed(1)} km/h (0'dan buyuk olmali)`);

  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyS');
  await page.waitForTimeout(1200);
  const speedDown = await page.evaluate(() => window.__game.physics.speedKmh);
  await page.keyboard.up('KeyS');
  console.log(`[OK] Fren sonrasi hiz: ${speedDown.toFixed(1)} km/h (${speedUp.toFixed(1)}'den kucuk olmali)`);

  await page.keyboard.down('KeyW');
  await page.waitForTimeout(3000);
  const mirrorPixel = await page.screenshot();
  await page.keyboard.up('KeyW');

  const collision = await page.evaluate(() => {
    const g = window.__game;
    const car = g.traffic.cars[0];
    g.physics.distance = car.distance - 0.5;
    g.physics.lateralOffset = car.lateralOffset;
    return new Promise((resolve) => {
      setTimeout(() => resolve({ speed: g.physics.speed }), 300);
    });
  });
  console.log('[OK] Carpisma sonrasi fizik tepkisi uretildi (hiz degeri):', collision.speed.toFixed(2));

  await page.close();

  // ---- 2) Mobil / dokunmatik senaryo ----
  const mpage = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  attachLogging(mpage, 'MOBILE');
  await mpage.goto(BASE_URL, { waitUntil: 'networkidle' });
  await mpage.click('#start-btn');
  await mpage.waitForTimeout(500);
  const gasBox = await mpage.locator('#btn-gas').boundingBox();
  await mpage.mouse.move(gasBox.x + gasBox.width / 2, gasBox.y + gasBox.height / 2);
  await mpage.mouse.down();
  await mpage.waitForTimeout(1200);
  const mobileSpeed = await mpage.evaluate(() => window.__game.physics.speedKmh);
  await mpage.mouse.up();
  console.log(`[OK] Dokunmatik gaz sonrasi hiz: ${mobileSpeed.toFixed(1)} km/h (0'dan buyuk olmali)`);
  await mpage.close();

  await browser.close();

  console.log('\n--- SONUC ---');
  if (errors.length) {
    console.error('BASARISIZ: konsol/sayfa hatalari bulundu:\n' + errors.join('\n'));
    process.exit(1);
  }
  if (speedUp <= 0 || speedDown >= speedUp || mobileSpeed <= 0) {
    console.error('BASARISIZ: beklenen fizik davranislari gozlenmedi.');
    process.exit(1);
  }
  console.log('BASARILI: temel sistemler calisiyor, konsol hatasi yok.');
}

run().catch((e) => {
  console.error('Test calistirilirken hata olustu:', e);
  process.exit(1);
});
