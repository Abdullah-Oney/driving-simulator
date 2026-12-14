import { ROAD_WIDTH } from '../road/RoadSystem.js';
import { clamp } from '../utils/MathUtils.js';

export const PLAYER_LENGTH = 4.4;
export const PLAYER_WIDTH = 1.8;

const COLLISION_COOLDOWN = 0.5; // ayni araçla art arda carpismayi engellemek icin (sn)
const BARRIER_COOLDOWN = 0.4;

/**
 * Oyuncu araci ile trafik araçlari / yol bariyerleri arasindaki fiziksel
 * carpismayi AABB (eksene hizali kutu) yaklasimiyla tespit eder ve fizige
 * gercek bir tepki (hiz dususu + yanal itme) uygular. Carpisma "iki aracin
 * birbirinin icinden gecmesi" ile sonuclanmaz: tespit edilince konum da
 * duzeltilir (penetrasyon giderme).
 */
export class CollisionSystem {
  constructor({ onVehicleHit, onBarrierHit } = {}) {
    this.onVehicleHit = onVehicleHit || (() => {});
    this.onBarrierHit = onBarrierHit || (() => {});
    this._cooldowns = new Map();
    this._barrierCooldown = 0;
  }

  update(physics, traffic, dt) {
    this._barrierCooldown = Math.max(0, this._barrierCooldown - dt);
    for (const [id, t] of this._cooldowns) {
      const next = t - dt;
      if (next <= 0) this._cooldowns.delete(id);
      else this._cooldowns.set(id, next);
    }

    // --- Yol bariyeri / kenar carpismasi ---
    const halfRoad = ROAD_WIDTH / 2 - 0.25;
    const halfPlayer = PLAYER_WIDTH / 2;
    if (physics.lateralOffset + halfPlayer > halfRoad) {
      physics.lateralOffset = halfRoad - halfPlayer;
      if (this._barrierCooldown <= 0 && Math.abs(physics.speed) > 2) {
        physics.applyImpact({ speedDelta: -physics.speed * 0.35, lateralPush: -0.15 });
        this.onBarrierHit({ side: 'right', speed: physics.speed });
        this._barrierCooldown = BARRIER_COOLDOWN;
      }
    } else if (physics.lateralOffset - halfPlayer < -halfRoad) {
      physics.lateralOffset = -halfRoad + halfPlayer;
      if (this._barrierCooldown <= 0 && Math.abs(physics.speed) > 2) {
        physics.applyImpact({ speedDelta: -physics.speed * 0.35, lateralPush: 0.15 });
        this.onBarrierHit({ side: 'left', speed: physics.speed });
        this._barrierCooldown = BARRIER_COOLDOWN;
      }
    }

    // --- Trafik araclariyla carpisma ---
    for (const c of traffic.getColliders()) {
      const dz = c.distance - physics.distance; // + ise arac onde
      const dx = c.lateralOffset - physics.lateralOffset; // + ise arac sagda

      const overlapZ = (PLAYER_LENGTH + c.length) / 2 - Math.abs(dz);
      const overlapX = (PLAYER_WIDTH + c.width) / 2 - Math.abs(dx);

      if (overlapZ > 0 && overlapX > 0) {
        const id = c.ref.id;
        if (this._cooldowns.has(id)) continue;
        this._cooldowns.set(id, COLLISION_COOLDOWN);

        const relativeSpeed = physics.speed - c.speed;
        // Penetrasyonu en az direncli eksende gider (tunnel'lamayi onle).
        if (overlapZ < overlapX) {
          const push = dz > 0 ? -overlapZ : overlapZ;
          physics.distance += push * 0.5;
        } else {
          const push = dx > 0 ? -overlapX : overlapX;
          physics.applyImpact({ lateralPush: push * 0.6 });
        }

        physics.applyImpact({ speedDelta: -relativeSpeed * 0.5 });
        c.ref.speed = clamp(c.ref.speed + relativeSpeed * 0.3, 0, 34);

        this.onVehicleHit({
          relativeSpeed: Math.abs(relativeSpeed),
          side: dx > 0 ? 'right' : 'left',
          kind: c.ref.mesh.userData.kind,
        });
      }
    }
  }
}
