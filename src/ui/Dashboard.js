const MAX_SPEED_GAUGE = 220; // km/h, ibre skalasi
const MAX_RPM_GAUGE = 7; // x1000

/**
 * Hiz/devir ibrelerini canvas uzerine her karede yeniden cizen ve diger
 * gosterge panelindeki (vites, yakit, isik lambalari, dorduncu/sinyal
 * gostergeleri) DOM elemanlarini GERCEK oyun verisiyle guncelleyen HUD.
 * Burasi sabit bir resim DEGILDIR; tum degerler VehiclePhysics'ten canli okunur.
 */
export class Dashboard {
  constructor(root) {
    this.root = root;
    this.speedCanvas = root.querySelector('#gauge-speed');
    this.rpmCanvas = root.querySelector('#gauge-rpm');
    this.speedCtx = this.speedCanvas.getContext('2d');
    this.rpmCtx = this.rpmCanvas.getContext('2d');

    this.gear = root.querySelector('#dash-gear');
    this.fuelBar = root.querySelector('#dash-fuel-bar');
    this.odometer = root.querySelector('#dash-odometer');

    this.lampHighbeam = root.querySelector('#lamp-highbeam');
    this.lampHeadlight = root.querySelector('#lamp-headlight');
    this.lampEngine = root.querySelector('#lamp-engine');
    this.lampBrake = root.querySelector('#lamp-brake');

    this.indicatorLeft = root.querySelector('#indicator-left');
    this.indicatorRight = root.querySelector('#indicator-right');

    this._blinkTimer = 0;
    this._blinkOn = false;
  }

  _drawGauge(ctx, canvas, value, maxValue, { startAngle, endAngle, redlineFrom, label }) {
    const w = canvas.width, h = canvas.height;
    const cx = w / 2, cy = h / 2, r = w * 0.42;
    ctx.clearRect(0, 0, w, h);

    // Arka plan dairesi
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8,10,14,0.55)';
    ctx.fill();

    // Skala yayi
    ctx.lineWidth = w * 0.045;
    ctx.strokeStyle = '#333c4a';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.88, startAngle, endAngle);
    ctx.stroke();

    // Kirmizi bolge (redline / asiri hiz)
    if (redlineFrom != null) {
      const redStart = startAngle + (endAngle - startAngle) * (redlineFrom / maxValue);
      ctx.strokeStyle = '#c0392b';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.88, redStart, endAngle);
      ctx.stroke();
    }

    // Degerin dolu kismi
    const ratio = Math.max(0, Math.min(1, value / maxValue));
    const valueAngle = startAngle + (endAngle - startAngle) * ratio;
    ctx.strokeStyle = '#4fb6ff';
    ctx.lineWidth = w * 0.03;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, startAngle, valueAngle);
    ctx.stroke();

    // Ibre
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(valueAngle);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = w * 0.018;
    ctx.beginPath();
    ctx.moveTo(r * 0.1, 0);
    ctx.lineTo(r * 0.82, 0);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#eef3fa';
    ctx.font = `${Math.round(w * 0.16)}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(value)), cx, cy + h * 0.04);
    ctx.font = `${Math.round(w * 0.07)}px Arial`;
    ctx.fillStyle = '#9fb0c7';
    ctx.fillText(label, cx, cy + h * 0.18);
  }

  update(physics, input, dt) {
    this._drawGauge(this.speedCtx, this.speedCanvas, physics.speedKmh, MAX_SPEED_GAUGE, {
      startAngle: Math.PI * 0.72, endAngle: Math.PI * 2.28, redlineFrom: 180, label: 'km/h',
    });
    this._drawGauge(this.rpmCtx, this.rpmCanvas, physics.rpm / 1000, MAX_RPM_GAUGE, {
      startAngle: Math.PI * 0.72, endAngle: Math.PI * 2.28, redlineFrom: 6.3, label: 'x1000 rpm',
    });

    this.gear.textContent = physics.speed < -0.05 ? 'R' : physics.speed < 0.05 ? 'N' : 'D';
    this.fuelBar.style.width = `${Math.round(physics.fuel * 100)}%`;
    this.odometer.textContent = `${(physics.distance / 1000).toFixed(2)} km`;

    this._setLamp(this.lampHeadlight, input.headlights || input.highbeam, false);
    this._setLamp(this.lampHighbeam, input.highbeam, true);
    this._setLamp(this.lampEngine, physics.fuel < 0.08, true);
    this._setLamp(this.lampBrake, input.brake > 0.05 || input.handbrake, true);

    // Sinyal gostergeleri: gercek yanip-sonme (0.5s periyot).
    this._blinkTimer += dt;
    if (this._blinkTimer >= 0.5) {
      this._blinkTimer = 0;
      this._blinkOn = !this._blinkOn;
    }
    const leftActive = (input.leftSignal || input.hazard) && this._blinkOn;
    const rightActive = (input.rightSignal || input.hazard) && this._blinkOn;
    this.indicatorLeft.classList.toggle('active', leftActive);
    this.indicatorRight.classList.toggle('active', rightActive);
  }

  _setLamp(el, on, warn) {
    el.classList.toggle('on', !!on);
    el.classList.toggle('warn', !!on && !!warn);
  }
}
