import * as THREE from 'three';
import { approach, clamp } from '../utils/MathUtils.js';
import { COCKPIT_ONLY_LAYER } from '../vehicle/PlayerCar.js';

const EYE_HEIGHT = 1.22; // yol seviyesinden surucu goz yuksekligi (m)

/**
 * Araç içi sürücü kamerası. Sabit bir "koltukta oturuyormuş gibi" konum
 * kullanir; ivmelenme, frenleme, viraj ve carpismalara karsi cok hafif ve
 * dogal tepkiler (hafif egilme/sarsinti) ekler. Oyuncunun gorusunu
 * bozacak kadar abartili hareket YOKTUR.
 */
export class CameraRig {
  constructor(settingsStore) {
    this.settings = settingsStore;
    this.rig = new THREE.Group();
    this.rig.name = 'PlayerRig';

    const fov = settingsStore ? settingsStore.get('fov') : 78;
    this.camera = new THREE.PerspectiveCamera(fov, window.innerWidth / window.innerHeight, 0.05, 2000);
    this.camera.layers.enable(COCKPIT_ONLY_LAYER);
    this.rig.add(this.camera);
    this.rig.position.set(0, EYE_HEIGHT, 0);

    this._pitch = 0;
    this._roll = 0;
    this._prevSpeed = 0;
    this._shake = 0; // 0..1 siddet, zamanla soner
    this._shakeOffset = new THREE.Vector3();
    this._bobTime = 0;
  }

  setFOV(fov) {
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }

  /** Carpisma gibi anlik olaylarda cagrilir; 0..1 arasi siddet. */
  shake(intensity) {
    this._shake = Math.min(1, this._shake + intensity);
  }

  update(physics, input, dt) {
    // Yanal konum: aracin yol uzerindeki gercek konumu.
    this.rig.position.x = physics.lateralOffset;

    // Hizlanma/fren -> hafif pitch (burun kalkmasi/egilmesi).
    const accelSign = physics.lastThrottle - physics.lastBrake;
    const targetPitch = clamp(-accelSign * 0.028, -0.03, 0.045);
    this._pitch = approach(this._pitch, targetPitch, 5, dt);

    // Viraj -> hafif roll (gövde yatışı), direksiyon acisina bagli.
    const targetRoll = clamp(-physics.steerAngle * 0.22, -0.09, 0.09);
    this._roll = approach(this._roll, targetRoll, 5, dt);

    // Hafif surus titresimi (yol dokusu hissi) - hiza bagli, çok dusuk genlikli.
    this._bobTime += dt * (2 + physics.speedKmh * 0.04);
    const bob = Math.sin(this._bobTime) * 0.0015 * clamp(physics.speedKmh / 100, 0, 1);

    // Carpisma sarsintisi: ustel sonumlenme.
    this._shake = approach(this._shake, 0, 6, dt);
    if (this._shake > 0.001) {
      this._shakeOffset.set(
        (Math.random() - 0.5) * this._shake * 0.05,
        (Math.random() - 0.5) * this._shake * 0.05,
        0
      );
    } else {
      this._shakeOffset.set(0, 0, 0);
    }

    this.camera.position.set(this._shakeOffset.x, bob + this._shakeOffset.y, 0);
    this.camera.rotation.set(this._pitch, 0, this._roll + this._shake * (Math.random() - 0.5) * 0.02);

    this._prevSpeed = physics.speed;
  }
}
