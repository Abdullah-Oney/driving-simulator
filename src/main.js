import { Game } from './game/Game.js';

const loadingScreen = document.getElementById('loading-screen');
const loadingBar = document.getElementById('loading-bar-fill');
const loadingText = document.getElementById('loading-text');
const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');
const hud = document.getElementById('hud');
const gameContainer = document.getElementById('game-container');

function setProgress(p, text) {
  loadingBar.style.width = `${Math.round(p * 100)}%`;
  if (text) loadingText.textContent = text;
}

async function boot() {
  setProgress(0.1, 'Sahne hazırlanıyor…');
  // Yapim asamalari kucuk gecikmelerle gosterilir ki yukleme ekrani
  // aninda "yanip sonmesin" ve kullaniciya gercek bir ilerleme hissi versin.
  await nextFrame();
  setProgress(0.35, 'Otoyol ve trafik oluşturuluyor…');

  const game = new Game(gameContainer);

  await nextFrame();
  setProgress(0.8, 'Son hazırlıklar…');
  await nextFrame();
  setProgress(1.0, 'Hazır!');

  await wait(200);
  loadingScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');

  startBtn.addEventListener('click', () => {
    startScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    game.start();
  }, { once: true });

  window.__game = game; // gecici: smoke-test / debug amacli erisim
}

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

boot().catch((err) => {
  console.error(err);
  loadingText.textContent = 'Bir hata oluştu. Lütfen sayfayı yenileyin (F5).';
});
