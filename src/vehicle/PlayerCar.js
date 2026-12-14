import * as THREE from 'three';

// Sadece surucunun oturdugu yerden gorunen ic mekan ve kaputun bir parcasi
// render edilir (main camera'ya ozel layer 1). Bu nesneler dikiz
// aynalarinda gorunmemelidir, bu yuzden ayri bir THREE.Layers kanalina
// konur (bkz. CameraRig.js / MirrorSystem.js).
export const COCKPIT_ONLY_LAYER = 1;

function setLayerRecursive(obj, layer) {
  obj.layers.set(layer);
  obj.children.forEach((c) => setLayerRecursive(c, layer));
}

/**
 * Oyuncunun aracinin ic mekanini (dashboard, konsol, direksiyon, torpido,
 * ayna govdeleri, on cam cercevesi vb.) prosedurel olarak olusturur.
 * Direksiyonun gorsel donusu, VehiclePhysics.steerAngle ile senkronize
 * tutulur (bkz. updateSteeringVisual).
 */
export class PlayerCar {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'PlayerCockpit';

    const dashMat = new THREE.MeshStandardMaterial({ color: 0x33373d, roughness: 0.7, metalness: 0.15 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x24272c, roughness: 0.5, metalness: 0.4 });
    const wheelRimMat = new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.5, metalness: 0.3 });
    const wheelGripMat = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.8 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xb9bec7, roughness: 0.35, metalness: 0.8 });
    const hoodMat = new THREE.MeshStandardMaterial({ color: 0x8a1f1f, roughness: 0.35, metalness: 0.65 });

    // ---- Torpido / ön konsol ----
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.45, 0.55), dashMat);
    dash.position.set(0, -0.28, -0.55);
    dash.rotation.x = -0.12;
    this.group.add(dash);

    // ---- Gosterge panel kabuğu (gercek canli degerler ayri bir
    // HTML/Canvas dashboard tarafindan gosteriliyor; burada sadece fiziksel
    // govde var) ----
    const cluster = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.12), trimMat);
    cluster.position.set(0, -0.08, -0.78);
    this.group.add(cluster);

    // ---- Havalandırma menfezleri ----
    for (const x of [-0.55, 0, 0.55]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.03), trimMat);
      vent.position.set(x, -0.08, -0.82);
      this.group.add(vent);
    }

    // ---- Direksiyon kolonu + simit ----
    this.wheelPivot = new THREE.Group();
    this.wheelPivot.position.set(0, -0.18, -0.42);
    this.wheelPivot.rotation.x = -0.35; // direksiyona dogru egim
    this.group.add(this.wheelPivot);

    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 10), trimMat);
    column.rotation.x = Math.PI / 2;
    column.position.set(0, 0, 0.12);
    this.wheelPivot.add(column);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 24), wheelRimMat);
    this.wheelPivot.add(rim);
    const grip = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 8, 24), wheelGripMat);
    grip.position.z = -0.002;
    this.wheelPivot.add(grip);
    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.02), wheelRimMat);
      spoke.position.set(0, 0.075, 0);
      spoke.rotation.z = (i * Math.PI * 2) / 3;
      const pivoted = new THREE.Group();
      pivoted.rotation.z = (i * Math.PI * 2) / 3;
      const s2 = spoke.clone();
      s2.position.set(0, 0.085, 0);
      s2.rotation.z = 0;
      pivoted.add(s2);
      this.wheelPivot.add(pivoted);
    }
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4 });
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 12), hubMat);
    hub.rotation.x = Math.PI / 2;
    this.wheelPivot.add(hub);

    // ---- Kapı içi kaplaması (sol/sağ kenarda, kabin hissi için) ----
    const doorMatL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 1.4), dashMat);
    doorMatL.position.set(-0.95, -0.15, -0.1);
    this.group.add(doorMatL);
    const doorMatR = doorMatL.clone();
    doorMatR.position.x = 0.95;
    this.group.add(doorMatR);

    // ---- Dikiz ayna GÖVDELERİ (gorsel cerceve; icerideki goruntu HUD
    // uzerinden gerçek kameralarla ayrıca gösterilir) ----
    const mirrorArmMat = trimMat;
    const leftMirror = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.2), mirrorArmMat);
    leftMirror.position.set(-0.98, 0.18, -0.65);
    leftMirror.rotation.y = 0.5;
    this.group.add(leftMirror);
    const rightMirror = leftMirror.clone();
    rightMirror.position.x = 0.98;
    rightMirror.rotation.y = -0.5;
    this.group.add(rightMirror);

    const centerMirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.25), mirrorArmMat);
    centerMirrorArm.position.set(0, 0.42, -0.55);
    this.group.add(centerMirrorArm);
    const centerMirror = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.02), mirrorArmMat);
    centerMirror.position.set(0, 0.46, -0.68);
    this.group.add(centerMirror);

    // ---- Ön cam çerçevesi (A-sütunları) ----
    const pillarGeo = new THREE.BoxGeometry(0.08, 0.9, 0.1);
    const pillarL = new THREE.Mesh(pillarGeo, dashMat);
    pillarL.position.set(-0.9, 0.35, -0.95);
    pillarL.rotation.z = 0.12;
    this.group.add(pillarL);
    const pillarR = pillarL.clone();
    pillarR.position.x = 0.9;
    pillarR.rotation.z = -0.12;
    this.group.add(pillarR);

    // ---- Kaputun görünen kısmı (yalnizca on camin hemen disinda, ikincil onem) ----
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 1.1), hoodMat);
    hood.position.set(0, -0.62, -1.9);
    hood.rotation.x = 0.05;
    this.group.add(hood);
    const wiperMat = silverMat;
    const wiperL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.03), wiperMat);
    wiperL.position.set(-0.3, -0.55, -1.38);
    this.wiperL = wiperL;
    this.group.add(wiperL);
    const wiperR = wiperL.clone();
    wiperR.position.x = 0.3;
    this.wiperR = wiperR;
    this.group.add(wiperR);

    // Butun kokpit yalnizca ana kameranin ozel layer'inda gorunsun.
    setLayerRecursive(this.group, COCKPIT_ONLY_LAYER);

    this._wiperTime = 0;
  }

  /** Direksiyonun gorsel donusunu fizikteki gercek teker acisiyla senkron tutar. */
  updateSteeringVisual(steerAngle) {
    // Direksiyon simidi genelde tekerden daha genis acida doner (~3:1 oran).
    this.wheelPivot.rotation.z = -steerAngle * 3.2;
  }

  updateWipers(active, dt) {
    if (!active) {
      this.wiperL.rotation.z = 0;
      this.wiperR.rotation.z = 0;
      return;
    }
    this._wiperTime += dt * 4;
    const sweep = Math.sin(this._wiperTime) * 0.5;
    this.wiperL.rotation.z = sweep;
    this.wiperR.rotation.z = sweep;
  }
}
