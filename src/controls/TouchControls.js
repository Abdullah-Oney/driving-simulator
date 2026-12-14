import { clamp } from '../utils/MathUtils.js';

const MAX_WHEEL_ROTATION_DEG = 140; // dokunmatik direksiyonun donebilecegi maksimum aci

/**
 * Mobil dokunmatik kontroller: sanal direksiyon (sürükle-dondur),
 * basili-tut gaz/fren pedallari ve sinyal/far/korna mini butonlari.
 * Her olay dogrudan paylasilan InputState'in touch* alanlarina yazar.
 */
export class TouchControls {
  constructor(inputState, rootEl) {
    this.state = inputState;
    this.root = rootEl;
    this.wheelZone = rootEl.querySelector('#wheel-zone');
    this.wheelVisual = rootEl.querySelector('#wheel-visual');
    this.btnGas = rootEl.querySelector('#btn-gas');
    this.btnBrake = rootEl.querySelector('#btn-brake');
    this.btnSignalLeft = rootEl.querySelector('#btn-signal-left');
    this.btnSignalRight = rootEl.querySelector('#btn-signal-right');
    this.btnHazard = rootEl.querySelector('#btn-hazard');
    this.btnLights = rootEl.querySelector('#btn-lights');
    this.btnHorn = rootEl.querySelector('#btn-horn');

    this._wheelPointerId = null;
    this._wheelAngle = 0; // derece

    this._bindWheel();
    this._bindPedal(this.btnGas, (v) => (this.state.touchThrottle = v));
    this._bindPedal(this.btnBrake, (v) => (this.state.touchBrake = v));
    this._bindHorn();
    this._bindToggleButtons();
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }

  _bindWheel() {
    const zone = this.wheelZone;
    const getCenter = () => {
      const r = zone.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };

    const onMove = (e) => {
      if (e.pointerId !== this._wheelPointerId) return;
      const c = getCenter();
      const dx = e.clientX - c.x;
      const dy = e.clientY - c.y;
      // Yukari yon 0 derece kabul edilir; saat yonu pozitif.
      let angleRad = Math.atan2(dx, -dy);
      let angleDeg = (angleRad * 180) / Math.PI;
      angleDeg = clamp(angleDeg, -MAX_WHEEL_ROTATION_DEG, MAX_WHEEL_ROTATION_DEG);
      this._wheelAngle = angleDeg;
      this.wheelVisual.style.transform = `rotate(${angleDeg}deg)`;
      this.state.touchSteer = clamp(angleDeg / MAX_WHEEL_ROTATION_DEG, -1, 1);
    };

    const onUp = (e) => {
      if (e.pointerId !== this._wheelPointerId) return;
      this._wheelPointerId = null;
      zone.releasePointerCapture?.(e.pointerId);
      // Direksiyon birakilinca gorsel olarak merkeze donsun (fizik zaten
      // kendi merkezleme hizina gore steer=0'a yaklasacaktir).
      this._wheelAngle = 0;
      this.wheelVisual.style.transform = 'rotate(0deg)';
      this.state.touchSteer = 0;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    zone.addEventListener('pointerdown', (e) => {
      this._wheelPointerId = e.pointerId;
      zone.setPointerCapture?.(e.pointerId);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
      onMove(e);
    });
  }

  _bindPedal(btn, setter) {
    const down = (e) => { e.preventDefault(); setter(1); btn.classList.add('active'); };
    const up = (e) => { setter(0); btn.classList.remove('active'); };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  }

  _bindHorn() {
    const down = (e) => { e.preventDefault(); this.state.touchHorn = true; this.btnHorn.classList.add('active'); };
    const up = () => { this.state.touchHorn = false; this.btnHorn.classList.remove('active'); };
    this.btnHorn.addEventListener('pointerdown', down);
    this.btnHorn.addEventListener('pointerup', up);
    this.btnHorn.addEventListener('pointercancel', up);
    this.btnHorn.addEventListener('pointerleave', up);
  }

  _bindToggleButtons() {
    const s = this.state;
    this.btnSignalLeft.addEventListener('pointerdown', () => {
      s.leftSignal = !s.leftSignal;
      if (s.leftSignal) { s.rightSignal = false; s.hazard = false; }
      this._refreshToggleVisuals();
    });
    this.btnSignalRight.addEventListener('pointerdown', () => {
      s.rightSignal = !s.rightSignal;
      if (s.rightSignal) { s.leftSignal = false; s.hazard = false; }
      this._refreshToggleVisuals();
    });
    this.btnHazard.addEventListener('pointerdown', () => {
      s.hazard = !s.hazard;
      if (s.hazard) { s.leftSignal = false; s.rightSignal = false; }
      this._refreshToggleVisuals();
    });
    this.btnLights.addEventListener('pointerdown', () => {
      if (!s.headlights) { s.headlights = true; s.highbeam = false; }
      else if (!s.highbeam) { s.highbeam = true; }
      else { s.headlights = false; s.highbeam = false; }
      this._refreshToggleVisuals();
    });
  }

  _refreshToggleVisuals() {
    const s = this.state;
    this.btnSignalLeft.classList.toggle('active', s.leftSignal);
    this.btnSignalRight.classList.toggle('active', s.rightSignal);
    this.btnHazard.classList.toggle('active', s.hazard);
    this.btnLights.classList.toggle('active', s.headlights || s.highbeam);
  }

  dispose() {
    // Pointer olaylari butonlara bagli oldugu icin DOM kaldirilinca otomatik temizlenir.
  }
}
