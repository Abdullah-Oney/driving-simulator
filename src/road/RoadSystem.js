import * as THREE from 'three';
import { createAsphaltTexture, createShoulderTexture } from './RoadTextures.js';

export const LANE_WIDTH = 3.6;
export const LANE_COUNT = 3;
export const ROAD_WIDTH = LANE_WIDTH * LANE_COUNT;
export const SEGMENT_LENGTH = 60;
export const SEGMENTS_AHEAD = 6;
export const SEGMENTS_BEHIND = 2;
export const SEGMENT_POOL_SIZE = SEGMENTS_AHEAD + SEGMENTS_BEHIND + 1;

/** Serit indeksinin (0=sol, 1=orta, 2=sag) dunya X konumunu dondurur. */
export function laneCenterX(laneIndex) {
  return (laneIndex - (LANE_COUNT - 1) / 2) * LANE_WIDTH;
}

/**
 * Segment bazli, sonsuz hissi veren duz otoyol. Oyuncu ilerledikce
 * kameranin/dunyanin ONUNDEKI segmentler geriye dogru "kaydirilir" (aslinda
 * her segmentin konumu oyuncunun katettigi mesafeye gore yeniden hesaplanir
 * ve geride kalanlar one tasinarak yeniden kullanilir).
 */
export class RoadSystem {
  constructor(scene, quality = 'medium') {
    this.scene = scene;
    this.quality = quality;
    this.group = new THREE.Group();
    this.group.name = 'RoadSystem';
    scene.add(this.group);

    this.asphaltTexture = createAsphaltTexture();
    this.shoulderTexture = createShoulderTexture();
    this.shoulderTexture.repeat.set(20, 20);

    this.segments = [];
    this._buildSegmentPool();
    this._buildFarBackground();

    this._lastPlayerDistance = 0;
  }

  _buildSegmentPool() {
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.asphaltTexture, roughness: 0.92, metalness: 0.02,
    });
    const shoulderMat = new THREE.MeshStandardMaterial({
      map: this.shoulderTexture, roughness: 1, metalness: 0,
    });
    const barrierMat = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, roughness: 0.55, metalness: 0.3 });
    const barrierPostMat = new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.7 });

    const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH, SEGMENT_LENGTH);
    const shoulderGeo = new THREE.PlaneGeometry(40, SEGMENT_LENGTH);
    const barrierGeo = new THREE.BoxGeometry(0.25, 0.8, SEGMENT_LENGTH);
    const postGeo = new THREE.BoxGeometry(0.12, 1.0, 0.12);

    for (let i = 0; i < SEGMENT_POOL_SIZE; i++) {
      const group = new THREE.Group();

      const road = new THREE.Mesh(roadGeo, roadMat);
      road.rotation.x = -Math.PI / 2;
      road.receiveShadow = true;
      group.add(road);

      const shoulderL = new THREE.Mesh(shoulderGeo, shoulderMat);
      shoulderL.rotation.x = -Math.PI / 2;
      shoulderL.position.set(-ROAD_WIDTH / 2 - 20 + 0.3, -0.02, 0);
      shoulderL.receiveShadow = true;
      group.add(shoulderL);

      const shoulderR = shoulderL.clone();
      shoulderR.position.x = ROAD_WIDTH / 2 + 20 - 0.3;
      group.add(shoulderR);

      // Bariyerler
      const barrierL = new THREE.Mesh(barrierGeo, barrierMat);
      barrierL.position.set(-ROAD_WIDTH / 2 - 0.4, 0.4, 0);
      barrierL.castShadow = true;
      group.add(barrierL);
      const barrierR = barrierL.clone();
      barrierR.position.x = ROAD_WIDTH / 2 + 0.4;
      group.add(barrierR);

      // Bariyer direkleri (gorsel zenginlik)
      const postCount = this.quality === 'low' ? 3 : 6;
      for (let p = 0; p < postCount; p++) {
        const t = (p / postCount) * SEGMENT_LENGTH - SEGMENT_LENGTH / 2;
        const postL = new THREE.Mesh(postGeo, barrierPostMat);
        postL.position.set(-ROAD_WIDTH / 2 - 0.4, 0.5, t);
        group.add(postL);
        const postR = postL.clone();
        postR.position.x = ROAD_WIDTH / 2 + 0.4;
        group.add(postR);
      }

      // Cevre dekoru: direk/agac benzeri basit nesneler (dusuk kalitede azaltilir)
      if (this.quality !== 'low') {
        this._addRoadsideProps(group);
      }

      this.group.add(group);
      this.segments.push({ group, index: i });
    }
  }

  _addRoadsideProps(group) {
    const propCount = this.quality === 'high' ? 4 : 2;
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b4632, roughness: 1 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e6b35, roughness: 0.9 });
    const trunkGeo = new THREE.CylinderGeometry(0.15, 0.2, 2.2, 6);
    const leafGeo = new THREE.SphereGeometry(1.4, 7, 6);

    for (let i = 0; i < propCount; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const z = (Math.random() - 0.5) * SEGMENT_LENGTH;
      const x = side * (ROAD_WIDTH / 2 + 4 + Math.random() * 10);

      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(x, 1.1, z);
      trunk.castShadow = true;
      group.add(trunk);

      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(x, 2.6, z);
      leaf.castShadow = true;
      group.add(leaf);
    }

    // Arada bir otoyol tabelasi
    if (Math.random() < 0.35) {
      const signMat = new THREE.MeshStandardMaterial({ color: 0x1b6fb0, roughness: 0.6 });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(3, 1.4, 0.08), signMat);
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x777777 });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.2, 6), poleMat);
      const side = Math.random() < 0.5 ? -1 : 1;
      const x = side * (ROAD_WIDTH / 2 + 3);
      pole.position.set(x, 2.1, (Math.random() - 0.5) * SEGMENT_LENGTH);
      sign.position.set(x, 4.0, pole.position.z);
      group.add(pole, sign);
    }
  }

  _buildFarBackground() {
    // Uzak tepe/ufuk hissi veren basit, dusuk maliyetli geometri.
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x33432f, roughness: 1, flatShading: true });
    this.farHills = new THREE.Group();
    const segCount = 10;
    for (let i = 0; i < segCount; i++) {
      const geo = new THREE.ConeGeometry(60 + Math.random() * 40, 50 + Math.random() * 60, 5);
      const hill = new THREE.Mesh(geo, hillMat);
      const side = i % 2 === 0 ? -1 : 1;
      hill.position.set(side * (90 + Math.random() * 60), -10, 0);
      hill.rotation.y = Math.random() * Math.PI;
      this.farHills.add(hill);
    }
    this.scene.add(this.farHills);
  }

  /** Oyuncunun katettigi mesafeye (metre) gore segmentleri yeniden konumlandirir/yeniden kullanir. */
  update(playerDistance) {
    for (const seg of this.segments) {
      let z = seg.index * SEGMENT_LENGTH - playerDistance;
      // Segment yeterince geride kaldiysa havuzun en onune tasi.
      while (z < -(SEGMENTS_BEHIND + 0.5) * SEGMENT_LENGTH) {
        seg.index += SEGMENT_POOL_SIZE;
        z += SEGMENT_POOL_SIZE * SEGMENT_LENGTH;
      }
      seg.group.position.z = -z; // Kameraya gore ileri yon -Z kabul edilir.
    }
    this.farHills.position.z = -(playerDistance % 400);
  }
}
