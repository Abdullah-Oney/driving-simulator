import * as THREE from 'three';

/**
 * Prosedurel olarak (hazir resim dosyasi olmadan) asfalt + serit cizgileri
 * dokusu uretir. Boylece proje harici gorsel varliga bagimli olmaz.
 */
export function createAsphaltTexture({ lanes = 3, laneWidth = 3.6, segmentLength = 60 } = {}) {
  const pxPerMeter = 24;
  const w = Math.round(lanes * laneWidth * pxPerMeter);
  const h = Math.round(segmentLength * pxPerMeter);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Taban asfalt rengi + hafif gurultu (noise) ile dokulu gorunum
  ctx.fillStyle = '#3a3d42';
  ctx.fillRect(0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 18;
    imgData.data[i] += n;
    imgData.data[i + 1] += n;
    imgData.data[i + 2] += n;
  }
  ctx.putImageData(imgData, 0, 0);

  // Serit ayirici kesikli cizgiler
  ctx.strokeStyle = 'rgba(235,225,180,0.92)';
  ctx.lineWidth = Math.max(2, pxPerMeter * 0.12);
  ctx.setLineDash([pxPerMeter * 3, pxPerMeter * 3]);
  for (let i = 1; i < lanes; i++) {
    const x = i * laneWidth * pxPerMeter;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Kenar seritleri (solid)
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(245,245,235,0.95)';
  ctx.lineWidth = Math.max(3, pxPerMeter * 0.16);
  ctx.beginPath(); ctx.moveTo(pxPerMeter * 0.15, 0); ctx.lineTo(pxPerMeter * 0.15, h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w - pxPerMeter * 0.15, 0); ctx.lineTo(w - pxPerMeter * 0.15, h); ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

export function createShoulderTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#4e5a3c';
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = `rgba(${60 + Math.random() * 40},${80 + Math.random() * 40},${40 + Math.random() * 30},0.6)`;
    ctx.fillRect(Math.random() * 64, Math.random() * 64, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
