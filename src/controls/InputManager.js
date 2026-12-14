/**
 * Klavye kontrolleri. Tuslar kolayca degistirilebilsin diye
 * tum eslemeler KEYMAP nesnesinde toplanmistir (bkz. madde 15).
 */
export const KEYMAP = {
  throttle: ['KeyW', 'ArrowUp'],
  brake: ['KeyS', 'ArrowDown'],
  steerLeft: ['KeyA', 'ArrowLeft'],
  steerRight: ['KeyD', 'ArrowRight'],
  signalLeft: ['KeyQ'],
  signalRight: ['KeyE'],
  hazard: ['KeyH'],
  headlights: ['KeyL'],
  horn: ['KeyK'],
  wipers: ['KeyR'],
  handbrake: ['Space'],
  settings: ['Escape'],
};

function buildReverseMap() {
  const map = {};
  for (const action in KEYMAP) {
    for (const code of KEYMAP[action]) map[code] = action;
  }
  return map;
}

export class InputManager {
  constructor(inputState) {
    this.state = inputState;
    this.reverseMap = buildReverseMap();
    this.keysDown = new Set();

    // Anahtar degistirme (toggle) olaylarinin tekrar tekrar tetiklenmesini
    // engellemek icin basma kenarini (edge) takip ederiz.
    this._prevEdge = new Set();

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  _onKeyDown(e) {
    const action = this.reverseMap[e.code];
    if (action) e.preventDefault();
    if (!this.keysDown.has(e.code)) {
      this.keysDown.add(e.code);
      this._handleEdge(action, true);
    }
  }

  _onKeyUp(e) {
    this.keysDown.delete(e.code);
    const action = this.reverseMap[e.code];
    this._handleEdge(action, false);
  }

  _handleEdge(action, pressed) {
    if (!action) return;
    const s = this.state;
    if (!pressed) return; // toggle eylemleri sadece basildigi anda tetiklenir
    switch (action) {
      case 'signalLeft':
        s.leftSignal = !s.leftSignal;
        if (s.leftSignal) s.rightSignal = false;
        if (s.leftSignal || s.rightSignal) s.hazard = false;
        break;
      case 'signalRight':
        s.rightSignal = !s.rightSignal;
        if (s.rightSignal) s.leftSignal = false;
        if (s.leftSignal || s.rightSignal) s.hazard = false;
        break;
      case 'hazard':
        s.hazard = !s.hazard;
        if (s.hazard) { s.leftSignal = false; s.rightSignal = false; }
        break;
      case 'headlights':
        s.headlights = !s.headlights;
        if (!s.headlights) s.highbeam = false;
        break;
      case 'wipers':
        s.wipers = !s.wipers;
        break;
      case 'settings':
        s.requestSettingsToggle = true;
        break;
      default:
        break;
    }
  }

  /** Her karede cagrilir: basili tutulan tuslardan surekli degerleri (gaz/fren/direksiyon) hesaplar. */
  update() {
    const s = this.state;
    const down = (codes) => codes.some((c) => this.keysDown.has(c));

    s.kbThrottle = down(KEYMAP.throttle) ? 1 : 0;
    s.kbBrake = down(KEYMAP.brake) ? 1 : 0;

    let steer = 0;
    if (down(KEYMAP.steerLeft)) steer -= 1;
    if (down(KEYMAP.steerRight)) steer += 1;
    s.kbSteer = steer;

    s.kbHandbrake = down(KEYMAP.handbrake);
    s.kbHorn = down(KEYMAP.horn);
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
  }
}
