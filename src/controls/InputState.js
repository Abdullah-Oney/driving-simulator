/**
 * Klavye ve dokunmatik kontrollerin birlikte besledigi,
 * fizik ve diger sistemlerin okudugu tek ortak durum nesnesi.
 *
 * Surekli eksenler (gaz/fren/direksiyon) iki kaynaktan da gelebilir
 * (klavye + dokunmatik ayni anda aktif olabilir, ornegin masaustu
 * tarayicida dokunmatik emulasyonu test ederken). Bu yuzden her eksen
 * icin ayri kaynak alanlari tutulur ve combine() ile birlestirilir.
 */
export class InputState {
  constructor() {
    // Ham kaynaklar
    this.kbThrottle = 0;
    this.kbBrake = 0;
    this.kbSteer = 0;
    this.touchThrottle = 0;
    this.touchBrake = 0;
    this.touchSteer = 0;
    this.kbHandbrake = false;
    this.touchHandbrake = false;
    this.kbHorn = false;
    this.touchHorn = false;

    // Birlesmis (fizik tarafindan okunan) degerler
    this.throttle = 0;
    this.brake = 0;
    this.steer = 0;
    this.handbrake = false;

    this.leftSignal = false;
    this.rightSignal = false;
    this.hazard = false;
    this.headlights = false;
    this.highbeam = false;
    this.horn = false;
    this.wipers = false;

    this.requestSettingsToggle = false;
  }

  combine() {
    this.throttle = Math.max(this.kbThrottle, this.touchThrottle);
    this.brake = Math.max(this.kbBrake, this.touchBrake);
    // Direksiyon: hangi kaynak sifirdan uzaksa o baskin olur.
    this.steer = Math.abs(this.kbSteer) >= Math.abs(this.touchSteer) ? this.kbSteer : this.touchSteer;
    this.handbrake = this.kbHandbrake || this.touchHandbrake;
    this.horn = this.kbHorn || this.touchHorn;
  }
}
