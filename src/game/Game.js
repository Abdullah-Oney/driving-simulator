import * as THREE from 'three';

import { SettingsStore } from '../settings/SettingsStore.js';
import { InputState } from '../controls/InputState.js';
import { InputManager } from '../controls/InputManager.js';
import { TouchControls } from '../controls/TouchControls.js';
import { VehiclePhysics } from '../physics/VehiclePhysics.js';
import { CollisionSystem } from '../physics/Collision.js';
import { RoadSystem } from '../road/RoadSystem.js';
import { TrafficManager } from '../traffic/TrafficManager.js';
import { PlayerCar } from '../vehicle/PlayerCar.js';
import { CameraRig } from '../camera/CameraRig.js';
import { MirrorSystem } from '../mirrors/MirrorSystem.js';
import { AudioSystem } from '../audio/AudioSystem.js';
import { Dashboard } from '../ui/Dashboard.js';
import { SettingsMenu } from '../ui/SettingsMenu.js';
import { MissionManager } from './MissionManager.js';

const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

export class Game {
  constructor(container) {
    this.container = container;
    this.settings = new SettingsStore();

    this._buildRenderer();
    this._buildScene();

    this.inputState = new InputState();
    this.inputManager = new InputManager(this.inputState);
    this.touchControls = new TouchControls(this.inputState, document.getElementById('mobile-controls'));

    this.physics = new VehiclePhysics(this.settings);
    this.playerCar = new PlayerCar();
    this.cameraRig = new CameraRig(this.settings);
    this.cameraRig.rig.add(this.playerCar.group);
    this.scene.add(this.cameraRig.rig);

    this.road = new RoadSystem(this.scene, this.settings.get('quality'));
    this.traffic = new TrafficManager(this.scene, this.settings.get('quality'), 0);
    this.collision = new CollisionSystem({
      onVehicleHit: (e) => this._onVehicleHit(e),
      onBarrierHit: (e) => this._onBarrierHit(e),
    });

    this.mirrorSystem = new MirrorSystem(this.renderer, this.scene, this.cameraRig.rig, this.settings.get('mirrorQuality'));
    this.audio = new AudioSystem(this.settings);
    this.dashboard = new Dashboard(document.getElementById('hud'));
    this.missionManager = new MissionManager(document.getElementById('mission-hud'));
    this.settingsMenu = new SettingsMenu(this.settings, (full) => this._setFullscreen(full));

    this._headlights();
    this._buildCabinFillLight();

    this.settings.addEventListener('change', (e) => this._onSettingChange(e.detail));

    this._aheadMap = new Map();
    this._lastTime = 0;
    this._running = false;

    window.addEventListener('resize', () => this._onResize());
    this._updateControlVisibility();
  }

  _buildRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Filmic ton eslemesi: parlak gokyuzu ile kabin ici golgelerin ayni anda
    // okunabilir kalmasini saglar (aksi halde kabin ici tamamen siyah siluete doner).
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this._applyQuality(this.settings.get('quality'));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.container.appendChild(this.renderer.domElement);
  }

  _applyQuality(quality) {
    const dpr = window.devicePixelRatio || 1;
    if (quality === 'low') {
      this.renderer.setPixelRatio(Math.min(1, dpr));
      this.renderer.shadowMap.enabled = false;
    } else if (quality === 'high') {
      this.renderer.setPixelRatio(Math.min(2, dpr));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    } else {
      this.renderer.setPixelRatio(Math.min(1.5, dpr));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
    }
  }

  _buildScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8fb8e0);
    this.scene.fog = new THREE.Fog(0x8fb8e0, 80, 420);

    this.hemiLight = new THREE.HemisphereLight(0xbfd9ff, 0x3a3c30, 0.75);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff3d8, 1.15);
    this.sunLight.position.set(60, 90, 40);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.left = -40;
    this.sunLight.shadow.camera.right = 40;
    this.sunLight.shadow.camera.top = 40;
    this.sunLight.shadow.camera.bottom = -40;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 200;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.ambient = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(this.ambient);
  }

  /** Kabin icinin tamamen karanlik siluete donmemesi icin cok hafif, sicak bir ic mekan dolgu isigi. */
  _buildCabinFillLight() {
    this.cabinLight = new THREE.PointLight(0xfff1dd, 0.55, 2.4, 2);
    this.cabinLight.position.set(0, 0.35, -0.35);
    this.cameraRig.rig.add(this.cabinLight);
  }

  _headlights() {
    this.headlightL = new THREE.SpotLight(0xfff6da, 0, 55, Math.PI / 7, 0.4, 1.4);
    this.headlightR = this.headlightL.clone();
    this.headlightL.position.set(-0.55, -0.55, -1.9);
    this.headlightR.position.set(0.55, -0.55, -1.9);
    const targetL = new THREE.Object3D(); targetL.position.set(-0.4, -1.2, -30);
    const targetR = new THREE.Object3D(); targetR.position.set(0.4, -1.2, -30);
    this.headlightL.target = targetL;
    this.headlightR.target = targetR;
    this.cameraRig.rig.add(this.headlightL, targetL, this.headlightR, targetR);

    // Sinyal lambalari (kaputun on kenarinda, kucuk yanip-sonen noktalar).
    const matOff = () => new THREE.MeshStandardMaterial({ color: 0x552200, emissive: 0x552200, emissiveIntensity: 0.1 });
    const geo = new THREE.SphereGeometry(0.045, 8, 8);
    this.signalLampL = new THREE.Mesh(geo, matOff());
    this.signalLampL.position.set(-0.78, -0.58, -2.42);
    this.signalLampR = new THREE.Mesh(geo, matOff());
    this.signalLampR.position.set(0.78, -0.58, -2.42);
    this.cameraRig.rig.add(this.signalLampL, this.signalLampR);
  }

  _onSettingChange({ key, value }) {
    if (key === 'fov') this.cameraRig.setFOV(value);
    if (key === 'mirrorQuality') this.mirrorSystem.setQuality(value);
    if (key === 'quality') this._applyQuality(value);
    if (key === 'controlType') this._updateControlVisibility();
  }

  _updateControlVisibility() {
    const type = this.settings.get('controlType');
    const showTouch = type === 'touch' || (type === 'auto' && isTouchDevice);
    if (showTouch) this.touchControls.show(); else this.touchControls.hide();
  }

  _setFullscreen(full) {
    if (full) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  _onVehicleHit(e) {
    this.cameraRig.shake(Math.min(1, e.relativeSpeed / 20));
    this.audio.playImpact(Math.min(1, e.relativeSpeed / 20));
    this.missionManager.notifyCollision();
  }

  _onBarrierHit(e) {
    this.cameraRig.shake(Math.min(0.6, Math.abs(e.speed) / 30));
    this.audio.playImpact(Math.min(0.6, Math.abs(e.speed) / 30));
    this.missionManager.notifyCollision();
  }

  _onResize() {
    this.cameraRig.onResize();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  _updateOvertakes() {
    const playerDistance = this.physics.distance;
    const playerLateral = this.physics.lateralOffset;
    for (const c of this.traffic.getColliders()) {
      const id = c.ref.id;
      const aheadNow = c.distance > playerDistance;
      const wasAhead = this._aheadMap.get(id);
      if (wasAhead === true && !aheadNow && Math.abs(c.lateralOffset - playerLateral) < 6) {
        this.missionManager.notifyOvertake();
      }
      this._aheadMap.set(id, aheadNow);
    }
  }

  start() {
    this.audio.init();
    this._running = true;
    this._lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _loop(now) {
    if (!this._running) return;
    const dt = Math.min(0.05, (now - this._lastTime) / 1000 || 0);
    this._lastTime = now;

    this.inputManager.update();
    this.inputState.combine();

    if (this.inputState.requestSettingsToggle) {
      this.inputState.requestSettingsToggle = false;
      this.settingsMenu.toggle();
    }

    const paused = this.settingsMenu.isOpen();
    const stepDt = paused ? 0 : dt;

    this.physics.update(this.inputState, stepDt);
    this.playerCar.updateSteeringVisual(this.physics.steerAngle);
    this.playerCar.updateWipers(this.inputState.wipers, stepDt);

    this.road.update(this.physics.distance);
    this.traffic.update(this.physics.distance, stepDt);
    this.collision.update(this.physics, this.traffic, stepDt);
    this._updateOvertakes();

    this.cameraRig.update(this.physics, this.inputState, stepDt);

    // Farlar / sinyal lambalari gercek durum verisine gore.
    const headOn = this.inputState.headlights || this.inputState.highbeam;
    this.headlightL.intensity = headOn ? (this.inputState.highbeam ? 2.6 : 1.4) : 0;
    this.headlightR.intensity = headOn ? (this.inputState.highbeam ? 2.6 : 1.4) : 0;
    const blinkOn = Math.floor(performance.now() / 500) % 2 === 0;
    const leftLit = (this.inputState.leftSignal || this.inputState.hazard) && blinkOn;
    const rightLit = (this.inputState.rightSignal || this.inputState.hazard) && blinkOn;
    this.signalLampL.material.emissiveIntensity = leftLit ? 1.4 : 0.08;
    this.signalLampL.material.color.set(leftLit ? 0xff8800 : 0x552200);
    this.signalLampR.material.emissiveIntensity = rightLit ? 1.4 : 0.08;
    this.signalLampR.material.color.set(rightLit ? 0xff8800 : 0x552200);

    // Gunes isigini oyuncuyu takip edecek sekilde kaydir (golge performansi icin).
    this.sunLight.position.set(this.physics.lateralOffset + 60, 90, 40);
    this.sunLight.target.position.set(this.physics.lateralOffset, 0, 0);

    this.audio.update(this.physics, this.inputState, stepDt);
    this.dashboard.update(this.physics, this.inputState, stepDt);
    this.missionManager.update(this.physics, this.inputState, stepDt);

    // Mirror sistemi onceki karede scissor/viewport'u kucuk bir dikdortgene
    // ayarlamis olabilir; ana sahneyi HER ZAMAN tam ekrana render ederiz.
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, this.renderer.domElement.width, this.renderer.domElement.height);
    this.renderer.render(this.scene, this.cameraRig.camera);
    this.mirrorSystem.render();

    requestAnimationFrame((t) => this._loop(t));
  }
}
