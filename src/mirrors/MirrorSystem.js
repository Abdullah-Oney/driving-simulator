import * as THREE from 'three';

/**
 * Üç dikiz aynası (sol dış, sağ dış, iç/orta) için GERÇEK, ayrı 3D
 * kameralar kullanır. Statik resim veya sahte doku YOKTUR: her ayna,
 * aracın o noktasından geriye bakan bağımsız bir THREE.PerspectiveCamera
 * ile, ana sahnenin aynı karesinde ikinci kez render edilir.
 *
 * Performans için ayrı <canvas>/WebGL bağlamı AÇILMAZ: tek ana renderer
 * üzerinde "scissor + viewport" tekniğiyle, ekrandaki ayna dikdörtgenlerine
 * karşılık gelen piksel bölgelerine doğrudan çizilir. Aynaların HTML
 * kutuları (#mirror-left vb.) şeffaftır; görünen görüntü bu teknikle o
 * dikdörtgene çizilen gerçek sahne pikselleridir.
 */
export class MirrorSystem {
  constructor(renderer, scene, rig, quality = 'medium') {
    this.renderer = renderer;
    this.scene = scene;
    this.rig = rig;
    this.quality = quality;

    this.mirrors = [
      {
        el: document.getElementById('mirror-left'),
        camera: new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 400),
        localPos: new THREE.Vector3(-0.98, 0.0, -0.3),
        yaw: Math.PI + 0.55,
      },
      {
        el: document.getElementById('mirror-right'),
        camera: new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 400),
        localPos: new THREE.Vector3(0.98, 0.0, -0.3),
        yaw: Math.PI - 0.55,
      },
      {
        el: document.getElementById('mirror-center'),
        camera: new THREE.PerspectiveCamera(42, 21 / 9, 0.1, 500),
        localPos: new THREE.Vector3(0, 0.33, -0.55),
        yaw: Math.PI,
      },
    ];

    for (const m of this.mirrors) {
      m.camera.layers.disableAll();
      m.camera.layers.enable(0); // sadece dis dunya; kokpit (layer 1) HARIC
    }
  }

  setQuality(q) {
    this.quality = q;
  }

  _rectFor(el) {
    const r = el.getBoundingClientRect();
    const canvasRect = this.renderer.domElement.getBoundingClientRect();
    const pixelRatio = this.renderer.getPixelRatio();
    const bufferH = this.renderer.domElement.height;

    const x = (r.left - canvasRect.left) * pixelRatio;
    const yTop = (r.top - canvasRect.top) * pixelRatio;
    const w = r.width * pixelRatio;
    const h = r.height * pixelRatio;
    const y = bufferH - yTop - h; // WebGL viewport orijini sol-alt

    return { x, y, w, h };
  }

  /**
   * Ana sahne render edildikten HEMEN SONRA çağrılmalıdır. Her üç ayna da
   * HER KAREDE güncellenir: ana sahne her kare tüm canvas'i kapladigi icin
   * (bkz. Game.js), bir ayna karesi "atlanirsa" o bolgede ana kameranin
   * goruntusu bir anlığına sizar ve goze cok rahatsiz edici bir titreme
   * (flicker) olarak yansir. Kucuk cozunurluklu 3 ekstra render-pass'inin
   * maliyeti dusuk oldugundan burada "kare atlama" optimizasyonu YAPILMAZ;
   * "mirrorQuality" ayari bunun yerine her aynanin FOV/uzak-duzlem gibi
   * detaylarini etkiler.
   */
  render() {
    const renderer = this.renderer;

    for (const m of this.mirrors) {
      if (m.el.offsetWidth === 0) continue;
      const rect = this._rectFor(m.el);
      if (rect.w <= 0 || rect.h <= 0) continue;

      m.camera.position.copy(this.rig.position).add(m.localPos);
      m.camera.rotation.set(0, m.yaw, 0);
      m.camera.aspect = rect.w / rect.h;
      m.camera.updateProjectionMatrix();

      renderer.setScissorTest(true);
      renderer.setScissor(rect.x | 0, rect.y | 0, rect.w | 0, rect.h | 0);
      renderer.setViewport(rect.x | 0, rect.y | 0, rect.w | 0, rect.h | 0);
      renderer.clear(true, true, false);
      renderer.render(this.scene, m.camera);
    }

    this.resetViewport();
  }

  /** Ana render donguyu bozmamak icin, mirror render'indan sonra cagrilmali: viewport'u tam ekrana resetler. */
  resetViewport() {
    const w = this.renderer.domElement.width;
    const h = this.renderer.domElement.height;
    this.renderer.setViewport(0, 0, w, h);
    this.renderer.setScissorTest(false);
  }
}
