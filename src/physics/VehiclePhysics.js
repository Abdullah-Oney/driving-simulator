import { clamp, approach } from '../utils/MathUtils.js';

const WHEELBASE = 2.65;            // metre
const MAX_STEER_ANGLE = 0.52;      // radyan (~30 derece), dusuk hizda
const MIN_STEER_ANGLE_AT_SPEED = 0.16; // yuksek hizda direksiyonun ulasabilecegi max aci
const HIGH_SPEED_FOR_STEER_LIMIT = 33; // m/s (~120 km/h) - bu hizda direksiyon en kisitli hali alir

const ENGINE_FORCE = 7200;         // N (tam gazda)
const BRAKE_FORCE = 11000;         // N
const HANDBRAKE_FORCE = 16000;     // N
const ROLLING_RESISTANCE = 220;    // N (sabit)
const DRAG_COEFF = 0.62;           // hiz^2'ye bagli hava direnci katsayisi
const MASS = 1350;                 // kg
const MAX_SPEED_MS = 52;           // ~187 km/h guvenlik siniri

const IDLE_RPM = 800;
const MAX_RPM = 6500;
const REDLINE_RPM = 7000;

/**
 * Basitlestirilmis fakat gercekci hissettiren bisiklet-modeli (bicycle model)
 * tabanli surus fizigi. Yol duz oldugu icin dunya konumu yerine yola gore
 * "lateralOffset" (serit ekseni) ve "distance" (katedilen mesafe) tutulur.
 */
export class VehiclePhysics {
  constructor(settingsStore) {
    this.settings = settingsStore;

    this.speed = 0;            // m/s, ileri yonde pozitif
    this.heading = 0;          // radyan, yol eksenine gore sapma acisi
    this.steerAngle = 0;       // radyan, mevcut direksiyon/teker acisi
    this.lateralOffset = 0;    // metre, yol merkezine gore (sol negatif / sag pozitif)
    this.distance = 0;         // metre, toplam katedilen mesafe (odometer)
    this.rpm = IDLE_RPM;
    this.fuel = 1.0;           // 0..1
    this.engineOn = true;

    this.lastThrottle = 0;
    this.lastBrake = 0;

    // Carpisma etkisiyle gelen gecici ek ivme / sapma
    this._impactLateral = 0;
    this._impactSpeedDelta = 0;
  }

  _s(key) {
    return this.settings ? this.settings.get(key) : 100;
  }

  applyImpact({ speedDelta = 0, lateralPush = 0 } = {}) {
    this._impactSpeedDelta += speedDelta;
    this._impactLateral += lateralPush;
  }

  update(input, dt) {
    if (dt <= 0) return;
    const steerSens = this._s('steerSensitivity') / 100;
    const steerReturn = this._s('steerReturn') / 100;
    const throttleSens = this._s('throttleSensitivity') / 100;
    const brakeSens = this._s('brakeSensitivity') / 100;

    // ---- Hiza bagli direksiyon acisi siniri (yuksek hizda daha az kirilgan) ----
    const speedFactor = clamp(Math.abs(this.speed) / HIGH_SPEED_FOR_STEER_LIMIT, 0, 1);
    const maxAngleNow = MAX_STEER_ANGLE - speedFactor * (MAX_STEER_ANGLE - MIN_STEER_ANGLE_AT_SPEED);

    const targetAngle = input.steer * maxAngleNow;
    if (Math.abs(input.steer) > 0.01) {
      // Direksiyon giris hassasiyeti: hedefe yaklasim hizi.
      this.steerAngle = approach(this.steerAngle, targetAngle, 9 * steerSens, dt);
    } else {
      // Direksiyon birakildiginda kademeli merkezlenme.
      this.steerAngle = approach(this.steerAngle, 0, 6 * steerReturn, dt);
    }
    this.steerAngle = clamp(this.steerAngle, -MAX_STEER_ANGLE, MAX_STEER_ANGLE);

    // ---- Boyuna (ileri/geri) kuvvetler ----
    const throttle = clamp(input.throttle * throttleSens, 0, 1.5);
    const brake = clamp(input.brake * brakeSens, 0, 1.5);

    let force = 0;
    if (this.engineOn && this.fuel > 0) {
      // Gaza basinca motor gucu kademeli olarak aciliyor (ani sicrama yok).
      this.lastThrottle = approach(this.lastThrottle, throttle, 6, dt);
      force += ENGINE_FORCE * this.lastThrottle;
    }

    this.lastBrake = approach(this.lastBrake, brake, 10, dt);
    if (this.speed > 0.05) {
      force -= BRAKE_FORCE * this.lastBrake;
    } else if (this.speed < -0.05) {
      force += BRAKE_FORCE * this.lastBrake;
    }

    if (input.handbrake) {
      force -= Math.sign(this.speed || 1) * HANDBRAKE_FORCE;
    }

    // Yuvarlanma direnci + hava direnci (her zaman harekete karsi).
    const rolling = ROLLING_RESISTANCE * Math.sign(this.speed);
    const drag = DRAG_COEFF * this.speed * Math.abs(this.speed);
    force -= rolling + drag;

    const accel = force / MASS;
    this.speed += accel * dt;

    // Carpisma kaynakli ani hiz degisimi (bir kerelik, sonra sifirlanir).
    if (this._impactSpeedDelta !== 0) {
      this.speed += this._impactSpeedDelta;
      this._impactSpeedDelta = 0;
    }

    this.speed = clamp(this.speed, -8, MAX_SPEED_MS);
    // Çok dusuk hizda "surunme"yi engelle.
    if (Math.abs(this.speed) < 0.03 && throttle < 0.01 && brake < 0.01) this.speed = 0;

    // ---- Bisiklet modeli: heading ve lateral konum ----
    if (Math.abs(this.speed) > 0.01) {
      const headingRate = (this.speed * Math.tan(this.steerAngle)) / WHEELBASE;
      this.heading += headingRate * dt;
    } else {
      this.heading = approach(this.heading, 0, 2, dt);
    }
    this.heading = clamp(this.heading, -0.6, 0.6);

    this.lateralOffset += this.speed * Math.sin(this.heading) * dt;
    if (this._impactLateral !== 0) {
      this.lateralOffset += this._impactLateral;
      this._impactLateral = 0;
    }
    this.distance += Math.max(this.speed, 0) * Math.cos(this.heading) * dt;

    // ---- Motor devri simulasyonu (gercek hiz/gaz verisine bagli) ----
    const speedRatio = clamp(Math.abs(this.speed) / MAX_SPEED_MS, 0, 1);
    const targetRpm = IDLE_RPM + speedRatio * (MAX_RPM - IDLE_RPM) * (0.55 + 0.45 * this.lastThrottle) +
      this.lastThrottle * 400;
    this.rpm = approach(this.rpm, clamp(targetRpm, IDLE_RPM, REDLINE_RPM), 4, dt);

    // ---- Yakit tuketimi ----
    if (this.engineOn) {
      const consumption = (0.004 + this.lastThrottle * 0.02) * dt;
      this.fuel = clamp(this.fuel - consumption, 0, 1);
    }
  }

  get speedKmh() {
    return Math.abs(this.speed) * 3.6;
  }
}
