/**
 * Küçük, modüler görev sistemi. Ekranda tek seferde sade bir tek satır
 * gösterilir (sürücünün dikkatini yoldan ayırmaması için — madde 12/13).
 * Yeni görevler listeye eklenerek kolayca çoğaltılabilir.
 */
const MISSION_DEFS = [
  {
    id: 'distance',
    title: (m) => `Görev: ${(m.target / 1000).toFixed(1)} km kesintisiz sürüş`,
    target: 2000,
    getValue: (ctx) => ctx.distanceSinceMissionStart,
    unit: 'm',
  },
  {
    id: 'no-collision',
    title: (m) => `Görev: ${m.target} sn çarpışmadan ilerle`,
    target: 60,
    getValue: (ctx) => ctx.timeSinceLastCollision,
    unit: 's',
  },
  {
    id: 'overtake',
    title: (m) => `Görev: ${m.target} araç sollayın`,
    target: 5,
    getValue: (ctx) => ctx.overtakeCount,
    unit: 'araç',
  },
  {
    id: 'lane-discipline',
    title: (m) => `Görev: ${m.target} sn boyunca şeridinde kal`,
    target: 20,
    getValue: (ctx) => ctx.timeInLane,
    unit: 's',
  },
];

export class MissionManager {
  constructor(hudEl) {
    this.hudEl = hudEl;
    this.index = 0;
    this.startValue = 0;
    this.flashUntil = 0;
    this.ctx = {
      distanceSinceMissionStart: 0,
      timeSinceLastCollision: 0,
      overtakeCount: 0,
      timeInLane: 0,
    };
    this._missionStartSnapshot = {};
  }

  _currentDef() {
    return MISSION_DEFS[this.index % MISSION_DEFS.length];
  }

  _resetForNewMission() {
    const def = this._currentDef();
    this._missionStartSnapshot[def.id] = def.getValue(this.ctx);
  }

  notifyOvertake() {
    this.ctx.overtakeCount += 1;
  }

  notifyCollision() {
    this.ctx.timeSinceLastCollision = 0;
    this.ctx.timeInLane = 0;
  }

  update(physics, input, dt) {
    this.ctx.distanceSinceMissionStart = physics.distance;
    this.ctx.timeSinceLastCollision += dt;
    this.ctx.timeInLane += Math.abs(input.steer) < 0.05 ? dt : -this.ctx.timeInLane * 0.5;

    const def = this._currentDef();
    if (!(def.id in this._missionStartSnapshot)) this._resetForNewMission();

    const raw = def.getValue(this.ctx) - this._missionStartSnapshot[def.id];
    const progress = Math.max(0, Math.min(1, raw / def.target));

    if (performance.now() < this.flashUntil) {
      this.hudEl.textContent = '✔ Görev tamamlandı!';
    } else {
      const pct = Math.round(progress * 100);
      this.hudEl.textContent = `${def.title(def)} — %${pct}`;
    }

    if (progress >= 1 && performance.now() >= this.flashUntil) {
      this.flashUntil = performance.now() + 1800;
      this.index += 1;
      this._resetForNewMission();
    }
  }
}
