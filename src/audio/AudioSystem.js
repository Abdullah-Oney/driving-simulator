/**
 * Tamamen prosedürel (sentezlenmiş) ses sistemi — Web Audio API osilatör ve
 * gürültü (noise) tamponları kullanır. Projede lisanslı/hazır ses dosyası
 * BULUNMADIĞI için motor, lastik, korna ve çarpışma sesleri burada
 * matematiksel olarak üretilir. README'de, gerçek ses örnekleriyle nasıl
 * değiştirilebileceği açıklanmıştır.
 *
 * Sesler motor devri (rpm), hız ve araç olaylarıyla (sinyal, korna,
 * çarpışma) gerçek zamanlı ve bağımsız şekilde kontrol edilir.
 */
export class AudioSystem {
  constructor(settingsStore) {
    this.settings = settingsStore;
    this.ctx = null;
    this.ready = false;
    this._signalPhase = false;
    this._signalTimer = 0;
  }

  /** Kullanıcı etkileşiminden SONRA çağrılmalı (tarayıcı autoplay politikası). */
  init() {
    if (this.ready) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new Ctx();

    this.master = this.ctx.createGain();
    this.master.gain.value = this._volFrom('masterVolume');
    this.master.connect(this.ctx.destination);

    this._buildEngine();
    this._buildRoadNoise();
    this._buildHorn();
    this._buildClick();
    this._buildImpact();

    this.ready = true;
  }

  _volFrom(key) {
    const v = this.settings ? this.settings.get(key) : 70;
    return (v / 100) ** 1.5;
  }

  _buildEngine() {
    const ctx = this.ctx;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = this._volFrom('engineVolume');
    this.engineGain.connect(this.master);

    // Üç harmonik osilatör (temel + 2 üst harmonik) motor gürültüsünü
    // tek bir saf sinüsten daha zengin / gerçekçi kılar.
    this.engineOscs = [1, 2, 3.3].map((mult, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sawtooth' : 'sine';
      osc.frequency.value = 40 * mult;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.5 : 0.18 / i;
      osc.connect(g).connect(this.engineGain);
      osc.start();
      return { osc, mult };
    });

    // Hafif low-pass: gaz acildikca filtre acilir (daha "parlak" motor sesi).
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 800;
    this.engineGain.disconnect();
    this.engineGain.connect(this.engineFilter).connect(this.master);
  }

  _makeNoiseBuffer(seconds = 2) {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  _buildRoadNoise() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this._makeNoiseBuffer(2);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 350;
    filter.Q.value = 0.6;
    this.roadGain = ctx.createGain();
    this.roadGain.gain.value = 0;
    src.connect(filter).connect(this.roadGain).connect(this.master);
    src.start();
    this.roadFilter = filter;
  }

  _buildHorn() {
    const ctx = this.ctx;
    this.hornGain = ctx.createGain();
    this.hornGain.gain.value = 0;
    this.hornGain.connect(this.master);
    const o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.value = 330;
    const o2 = ctx.createOscillator();
    o2.type = 'square';
    o2.frequency.value = 415;
    const g2 = ctx.createGain();
    g2.gain.value = 0.6;
    o1.connect(this.hornGain);
    o2.connect(g2).connect(this.hornGain);
    o1.start();
    o2.start();
  }

  _buildClick() {
    this._clickBuf = this._makeClickBuffer();
  }

  _makeClickBuffer() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / data.length;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3);
    }
    return buffer;
  }

  _buildImpact() {
    this._impactBuf = this._makeNoiseBuffer(0.6);
  }

  playClick() {
    if (!this.ready) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this._clickBuf;
    const g = ctx.createGain();
    g.gain.value = 0.5;
    src.connect(g).connect(this.master);
    src.start();
  }

  playImpact(strength = 1) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this._impactBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220 + strength * 300;
    const g = ctx.createGain();
    const amount = Math.min(1, 0.4 + strength * 0.6);
    g.gain.setValueAtTime(amount, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
  }

  setHorn(active) {
    if (!this.ready) return;
    const target = active ? this._volFrom('masterVolume') * 0.55 : 0;
    this.hornGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
  }

  /** Her karede cagrilir; motor/yol seslerini gercek arac verisine baglar. */
  update(physics, input, dt) {
    if (!this.ready) return;

    this.master.gain.setTargetAtTime(this._volFrom('masterVolume'), this.ctx.currentTime, 0.1);
    this.engineGain.gain.setTargetAtTime(this._volFrom('engineVolume') * 0.8, this.ctx.currentTime, 0.1);

    const rpmRatio = (physics.rpm - 800) / (7000 - 800);
    for (const { osc, mult } of this.engineOscs) {
      const freq = (35 + rpmRatio * 160) * mult;
      osc.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.05);
    }
    this.engineFilter.frequency.setTargetAtTime(500 + rpmRatio * 3500, this.ctx.currentTime, 0.08);

    const speedRatio = Math.min(1, physics.speedKmh / 160);
    this.roadGain.gain.setTargetAtTime(speedRatio * 0.22, this.ctx.currentTime, 0.1);
    this.roadFilter.frequency.setTargetAtTime(200 + speedRatio * 900, this.ctx.currentTime, 0.1);

    this.setHorn(input.horn);

    // Sinyal tiklama sesi (sol/sag sinyal veya dörtlü acikken periyodik).
    if (input.leftSignal || input.rightSignal || input.hazard) {
      this._signalTimer -= dt;
      if (this._signalTimer <= 0) {
        this._signalTimer = 0.5;
        this.playClick();
      }
    } else {
      this._signalTimer = 0;
    }
  }
}
