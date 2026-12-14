import * as THREE from 'three';

const BODY_PRESETS = [
  { kind: 'sedan', color: 0x2d5fb0, length: 4.6, width: 1.78, height: 1.42 },
  { kind: 'hatchback', color: 0xb23a3a, length: 4.0, width: 1.72, height: 1.5 },
  { kind: 'suv', color: 0xe9e9e9, length: 4.8, width: 1.9, height: 1.72 },
  { kind: 'sedan', color: 0x1a1a1a, length: 4.6, width: 1.78, height: 1.42 },
  { kind: 'hatchback', color: 0x8a8d93, length: 4.1, width: 1.74, height: 1.5 },
  { kind: 'van', color: 0xcf9a2e, length: 5.6, width: 2.0, height: 2.1 },
  { kind: 'sedan', color: 0x3c7a4e, length: 4.6, width: 1.78, height: 1.42 },
  { kind: 'suv', color: 0x44536b, length: 4.9, width: 1.92, height: 1.78 },
];

/** Her cagrida farkli model/renk/boyut veren prosedurel trafik araci uretir. */
export function createTrafficCarMesh(presetIndex) {
  const preset = BODY_PRESETS[presetIndex % BODY_PRESETS.length];
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: preset.color, roughness: 0.45, metalness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0c1016, roughness: 0.15, metalness: 0.2 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff6d8, emissiveIntensity: 0.6 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x990000, emissive: 0x660000, emissiveIntensity: 0.5 });

  const { length: L, width: W, height: H } = preset;

  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(W, H * 0.55, L), bodyMat);
  lowerBody.position.y = H * 0.33;
  lowerBody.castShadow = true;
  group.add(lowerBody);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(W * 0.82, H * 0.5, L * 0.52), glassMat);
  cabin.position.set(0, H * 0.33 + H * 0.275 + H * 0.22, -L * 0.04);
  cabin.castShadow = true;
  group.add(cabin);

  // Tekerlekler
  const wheelGeo = new THREE.CylinderGeometry(H * 0.21, H * 0.21, W * 0.22, 12);
  const wheelOffsets = [
    [W / 2, L / 2 - H * 0.3], [-W / 2, L / 2 - H * 0.3],
    [W / 2, -L / 2 + H * 0.3], [-W / 2, -L / 2 + H * 0.3],
  ];
  for (const [x, z] of wheelOffsets) {
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, H * 0.22, z);
    group.add(wheel);
  }

  // Farlar / stop lambalari
  const headL = new THREE.Mesh(new THREE.BoxGeometry(W * 0.18, H * 0.1, 0.05), lightMat);
  headL.position.set(W * 0.32, H * 0.4, L / 2 + 0.02);
  const headR = headL.clone(); headR.position.x = -W * 0.32;
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(W * 0.18, H * 0.1, 0.05), tailMat);
  tailL.position.set(W * 0.32, H * 0.4, -L / 2 - 0.02);
  const tailR = tailL.clone(); tailR.position.x = -W * 0.32;
  group.add(headL, headR, tailL, tailR);

  group.userData.length = L;
  group.userData.width = W;
  group.userData.kind = preset.kind;
  return group;
}
