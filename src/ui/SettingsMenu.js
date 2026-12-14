/**
 * Ayarlar panelindeki her kontrolü SettingsStore'a bağlar. Değerler
 * değiştirildiği anda store'a yazılır ve 'change' olayı üzerinden tüm
 * ilgili sistemlere (fizik, kamera FOV, ses, ayna kalitesi) canlı yansır —
 * görünüp çalışmayan sahte bir ayar YOKTUR.
 */
export class SettingsMenu {
  constructor(settingsStore, onRequestFullscreen) {
    this.settings = settingsStore;
    this.panel = document.getElementById('settings-panel');
    this.onRequestFullscreen = onRequestFullscreen || (() => {});

    this.fields = {
      quality: document.getElementById('opt-quality'),
      masterVolume: document.getElementById('opt-master-volume'),
      engineVolume: document.getElementById('opt-engine-volume'),
      steerSensitivity: document.getElementById('opt-steer-sensitivity'),
      steerReturn: document.getElementById('opt-steer-return'),
      throttleSensitivity: document.getElementById('opt-throttle-sensitivity'),
      brakeSensitivity: document.getElementById('opt-brake-sensitivity'),
      controlType: document.getElementById('opt-control-type'),
      screenMode: document.getElementById('opt-screen-mode'),
      fov: document.getElementById('opt-fov'),
      mirrorQuality: document.getElementById('opt-mirror-quality'),
    };

    this._loadIntoFields();

    for (const key in this.fields) {
      const el = this.fields[key];
      el.addEventListener('input', () => this._onFieldChange(key, el));
      el.addEventListener('change', () => this._onFieldChange(key, el));
    }

    document.getElementById('settings-btn').addEventListener('click', () => this.toggle());
    document.getElementById('settings-close').addEventListener('click', () => this.hide());
  }

  _loadIntoFields() {
    const all = this.settings.getAll();
    for (const key in this.fields) {
      const el = this.fields[key];
      if (key in all) el.value = all[key];
    }
  }

  _onFieldChange(key, el) {
    const raw = el.value;
    const numeric = el.type === 'range' ? Number(raw) : raw;
    this.settings.set(key, numeric);
    if (key === 'screenMode') {
      if (numeric === 'fullscreen') this.onRequestFullscreen(true);
      else this.onRequestFullscreen(false);
    }
  }

  show() { this.panel.classList.remove('hidden'); }
  hide() { this.panel.classList.add('hidden'); }
  toggle() { this.panel.classList.toggle('hidden'); }
  isOpen() { return !this.panel.classList.contains('hidden'); }
}
