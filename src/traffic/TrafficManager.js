import * as THREE from 'three';
import { createTrafficCarMesh } from './TrafficCar.js';
import { LANE_COUNT, laneCenterX } from '../road/RoadSystem.js';
import { clamp, approach, randRange } from '../utils/MathUtils.js';

const CAR_COUNT_BY_QUALITY = { low: 8, medium: 14, high: 20 };
const SPAWN_AHEAD_MIN = 60;
const SPAWN_AHEAD_MAX = 420;
const DESPAWN_BEHIND = 50;
const MAX_AHEAD = 650;
const SAFE_GAP = 22; // takip mesafesi (m)
const LANE_CHANGE_SPEED = 1.6; // m/s lateral gecis hizi

class TrafficCarState {
  constructor(id) {
    this.id = id;
    this.mesh = createTrafficCarMesh(id);
    this.distance = 0;
    this.lane = 1;
    this.targetLane = 1;
    this.lateralOffset = laneCenterX(1);
    this.cruiseSpeed = randRange(16, 29); // m/s
    this.speed = this.cruiseSpeed;
    this.length = this.mesh.userData.length;
    this.width = this.mesh.userData.width;
    this.laneChangeCooldown = randRange(4, 12);
  }
}

/**
 * Otoyoldaki trafik araçlarini yoneten sistem. Her arac kendi seridinde
 * ilerler, onundeki araca cok yaklasmaz, gerektiginde hizlanip yavaslar ve
 * zaman zaman kontrollu serit degistirir. Oyuncunun katettigi mesafeye gore
 * ekrandan cikan araclar geri donusturulup yeniden onde dogar (sonsuz trafik
 * hissi), boylece sahnedeki arac sayisi sabit kalir.
 */
export class TrafficManager {
  constructor(scene, quality, playerStartDistance = 0) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'Traffic';
    scene.add(this.group);

    this.cars = [];
    const count = CAR_COUNT_BY_QUALITY[quality] || CAR_COUNT_BY_QUALITY.medium;
    for (let i = 0; i < count; i++) {
      const car = new TrafficCarState(i);
      car.lane = i % LANE_COUNT;
      car.targetLane = car.lane;
      car.lateralOffset = laneCenterX(car.lane);
      car.distance = playerStartDistance + randRange(SPAWN_AHEAD_MIN, SPAWN_AHEAD_MAX);
      this.group.add(car.mesh);
      this.cars.push(car);
    }
  }

  _respawnAhead(car, playerDistance) {
    car.distance = playerDistance + randRange(SPAWN_AHEAD_MIN, SPAWN_AHEAD_MAX);
    car.lane = (Math.random() * LANE_COUNT) | 0;
    car.targetLane = car.lane;
    car.cruiseSpeed = randRange(16, 29);
    car.laneChangeCooldown = randRange(4, 12);
  }

  /** Belirtilen seritte, verilen mesafenin hemen onundeki en yakin araci bulur. */
  _findLeader(car) {
    let best = null;
    let bestGap = Infinity;
    for (const other of this.cars) {
      if (other === car || other.targetLane !== car.targetLane) continue;
      const gap = other.distance - car.distance;
      if (gap > 0 && gap < bestGap) {
        bestGap = gap;
        best = other;
      }
    }
    return { leader: best, gap: bestGap };
  }

  _laneHasRoom(car, lane, playerDistance) {
    for (const other of this.cars) {
      if (other === car) continue;
      if (other.targetLane !== lane && other.lane !== lane) continue;
      if (Math.abs(other.distance - car.distance) < SAFE_GAP * 0.9) return false;
    }
    return true;
  }

  update(playerDistance, dt) {
    for (const car of this.cars) {
      const { gap } = this._findLeader(car);

      // Takip mantigi: onundeki aracla arayi koru.
      let desiredSpeed = car.cruiseSpeed;
      if (gap < SAFE_GAP * 2) {
        const t = clamp(gap / (SAFE_GAP * 2), 0, 1);
        desiredSpeed = Math.min(car.cruiseSpeed, car.cruiseSpeed * t + 4 * (1 - t));
      }
      if (gap < SAFE_GAP * 0.6) {
        desiredSpeed = Math.min(desiredSpeed, Math.max(0, gap - SAFE_GAP * 0.4));
      }

      car.speed = approach(car.speed, desiredSpeed, 1.2, dt);
      car.speed = clamp(car.speed, 0, 34);
      car.distance += car.speed * dt;

      // Kontrollu serit degistirme: uzun sure yavaslatilirsa komsu seride gecmeyi dener.
      car.laneChangeCooldown -= dt;
      if (gap < SAFE_GAP * 1.1 && car.laneChangeCooldown <= 0) {
        const candidates = [car.targetLane - 1, car.targetLane + 1].filter(
          (l) => l >= 0 && l < LANE_COUNT
        );
        for (const l of candidates) {
          if (this._laneHasRoom(car, l, playerDistance)) {
            car.targetLane = l;
            car.laneChangeCooldown = randRange(6, 14);
            break;
          }
        }
        if (car.laneChangeCooldown > 0) car.laneChangeCooldown = randRange(3, 6);
      }

      // Serit arasi yumusak lateral gecis.
      const targetX = laneCenterX(car.targetLane);
      const dir = Math.sign(targetX - car.lateralOffset);
      const step = LANE_CHANGE_SPEED * dt;
      if (Math.abs(targetX - car.lateralOffset) <= step) {
        car.lateralOffset = targetX;
        car.lane = car.targetLane;
      } else {
        car.lateralOffset += dir * step;
      }

      // Geride kalanlari onde yeniden dogur; cok ileride kalanlari da yakina getir.
      const relative = car.distance - playerDistance;
      if (relative < -DESPAWN_BEHIND) {
        this._respawnAhead(car, playerDistance);
      } else if (relative > MAX_AHEAD) {
        car.distance = playerDistance + randRange(SPAWN_AHEAD_MIN, SPAWN_AHEAD_MAX * 0.5);
      }

      // Gorsel konum guncellemesi (dunya Z: ileri yon -Z).
      car.mesh.position.set(car.lateralOffset, 0, -(car.distance - playerDistance));
    }
  }

  /** Carpisma kontrolu icin kullanilabilir basit bir liste dondurur. */
  getColliders() {
    return this.cars.map((c) => ({
      lateralOffset: c.lateralOffset,
      distance: c.distance,
      width: c.width,
      length: c.length,
      speed: c.speed,
      ref: c,
    }));
  }
}
