const STORAGE_KEY = 'hds_settings_v1';

const DEFAULTS = {
  quality: 'medium',            // low | medium | high
  masterVolume: 70,             // 0-100
  engineVolume: 70,             // 0-100
  steerSensitivity: 100,        // 20-200 (%)
  steerReturn: 100,             // 20-200 (%)
  throttleSensitivity: 100,     // 20-200 (%)
  brakeSensitivity: 100,        // 20-200 (%)
  controlType: 'auto',          // auto | keyboard | touch
  screenMode: 'windowed',       // windowed | fullscreen
  fov: 78,                      // kamera FOV
  mirrorQuality: 'medium',      // low | medium | high
};

/**
 * Tum ayarlari tutan, localStorage'a kaydeden ve degisiklikleri
 * dinleyicilere bildiren basit bir store.
 * Oyunun gercekten bu degerlere gore davranmasi icin Game.js
 * bu store'u dinleyip ilgili sistemlere (kamera FOV, fizik, ses, ayna)
 * degerleri canli olarak uygular.
 */
export class SettingsStore extends EventTarget {
  constructor() {
    super();
    this.values = { ...DEFAULTS, ...this._load() };
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.values));
    } catch {
      /* localStorage kapaliysa sessizce yok say */
    }
  }

  get(key) {
    return this.values[key];
  }

  set(key, value) {
    this.values[key] = value;
    this._save();
    this.dispatchEvent(new CustomEvent('change', { detail: { key, value, all: this.values } }));
  }

  getAll() {
    return { ...this.values };
  }
}
