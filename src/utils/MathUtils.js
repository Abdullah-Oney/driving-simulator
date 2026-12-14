export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Bir deger "t" kadar saniyede hedefe exponential olarak yaklasir (frame-rate bagimsiz).
export function approach(current, target, speed, dt) {
  const t = 1 - Math.exp(-speed * dt);
  return lerp(current, target, t);
}

export function randRange(min, max) {
  return min + Math.random() * (max - min);
}

export function randPick(arr) {
  return arr[(Math.random() * arr.length) | 0];
}

export const KMH_PER_MS = 3.6;
