import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import carUrl from "../assets/car.glb?url&inline";
import aoUrl from "../assets/ao.png?inline";

type Key = {
  az: number; el: number; dist: number; ty: number; tz: number;
  sx: number; sy: number; msy: number; mz: number;
  env: number; lights: number; wind: number; speed: number; xray: number;
};

const base = { ty: 0.55, tz: 0, sx: 0, sy: 0, msy: 0.08, mz: 1, env: 1, lights: 0, wind: 0, speed: 0, xray: 0 };

/** Один ключевой кадр на каждую «главу» скролла */
const KEYS: Key[] = [
  // hero
  { ...base, az: Math.PI + 0.72, el: 0.13, dist: 9.4, sy: -0.09, msy: -0.02 },
  // профиль
  { ...base, az: Math.PI * 1.5, el: 0.04, dist: 9.6, sy: -0.08, msy: 0.05 },
  // аэродинамика
  { ...base, az: Math.PI * 1.5 - 0.42, el: 0.24, dist: 10.6, sx: 0.17, msy: 0.14, wind: 1, env: 0.55 },
  // свет
  { ...base, az: Math.PI + 0.22, el: 0.08, dist: 7.2, sx: 0.18, msy: 0.14, env: 0.16, lights: 1 },
  // скорость
  { ...base, az: Math.PI * 2 - 0.6, el: 0.1, dist: 8.4, sx: -0.16, msy: 0.14, speed: 1, lights: 0.7, env: 0.7 },
  // рентген
  { ...base, az: Math.PI * 2 + 0.95, el: 0.55, dist: 9.4, sx: 0.15, msy: 0.15, xray: 1, env: 0.8 },
  // конфигуратор
  { ...base, az: Math.PI * 3 - 0.75, el: 0.17, dist: 8.8, sy: 0.06, msy: 0.17, mz: 0.94 },
];

export const CHAPTERS = KEYS.length;

const smooth = (t: number) => t * t * (3 - 2 * t);
const damp = THREE.MathUtils.damp;

function dataToBuffer(url: string) {
  const bin = atob(url.slice(url.indexOf(",") + 1));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

function radialTexture(stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Experience {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private clock = new THREE.Clock();
  private raf = 0;
  private visible = true;
  private disposed = false;
  private el: HTMLElement;
  private ro: ResizeObserver;
  private io: IntersectionObserver;

  progress = 0;
  private p = 0;
  private intro = 0;
  private ready = false;
  private drag = 0;
  private dragVel = 0;
  private dragging = false;
  private lastX = 0;

  private paint = new THREE.MeshPhysicalMaterial({
    color: "#8f8a81", metalness: 0.9, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.04,
  });
  private paintTarget = new THREE.Color("#8f8a81");
  private rimMat = new THREE.MeshStandardMaterial({ color: "#d9d9de", metalness: 1, roughness: 0.3 });
  private rimTarget = new THREE.Color("#d9d9de");

  private wheels: THREE.Object3D[] = [];
  private headMats: THREE.MeshStandardMaterial[] = [];
  private tailMats: THREE.MeshStandardMaterial[] = [];
  private glows: { s: THREE.Sprite; k: number }[] = [];
  private beams: THREE.MeshBasicMaterial;
  private floorRing: THREE.MeshBasicMaterial;

  private solidPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 10);
  private holoPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), -10);
  private holoMat = new THREE.MeshBasicMaterial({
    color: "#2997ff", wireframe: true, transparent: true, opacity: 0.09,
    blending: THREE.AdditiveBlending, depthWrite: false, clippingPlanes: [this.holoPlane],
  });
  private holo: THREE.Object3D[] = [];
  private scan = new THREE.Group();

  private windMat: THREE.ShaderMaterial;
  private wind = new THREE.Group();
  private streaks: THREE.InstancedMesh;
  private streakData: { x: number; y: number; z: number; l: number }[] = [];
  private dummy = new THREE.Object3D();

  constructor(
    container: HTMLElement,
    private onFrame: (p: number) => void,
    private onReady: () => void,
  ) {
    this.el = container;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }));
    r.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 768 ? 1.5 : 1.75));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1;
    r.localClippingEnabled = true;
    r.domElement.style.cssText = "width:100%;height:100%;display:block";
    container.appendChild(r.domElement);

    this.scene.environment = this.makeEnv();

    const key = new THREE.DirectionalLight("#ffffff", 0.6);
    key.position.set(3, 6, -2);
    this.scene.add(key);

    // пол
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(6, 96),
      new THREE.MeshBasicMaterial({
        map: radialTexture([[0, "rgba(70,72,80,0.75)"], [0.45, "rgba(35,36,42,0.45)"], [1, "rgba(0,0,0,0)"]]),
        transparent: true, depthWrite: false,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.005;
    floor.renderOrder = -2;
    this.scene.add(floor);

    this.floorRing = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.14, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.215, 160), this.floorRing);
    ring.rotation.x = -Math.PI / 2;
    this.scene.add(ring);

    // лучи фар на полу
    this.beams = new THREE.MeshBasicMaterial({
      map: radialTexture([[0, "rgba(190,215,255,0.9)"], [1, "rgba(120,160,255,0)"]]),
      transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    for (const x of [-0.75, 0.75]) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 4), this.beams);
      b.rotation.x = -Math.PI / 2;
      b.position.set(x * 1.15, 0.003, -3.8);
      this.scene.add(b);
    }

    // свечение фар
    const addGlow = (color: string, x: number, y: number, z: number, size: number, k: number) => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: radialTexture([[0, "rgba(255,255,255,1)"], [0.15, "rgba(255,255,255,0.45)"], [1, "rgba(255,255,255,0)"]]),
          color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
        }),
      );
      s.position.set(x, y, z);
      s.scale.setScalar(size);
      this.glows.push({ s, k });
      this.scene.add(s);
    };
    for (const x of [-0.77, 0.77]) {
      addGlow("#cfe0ff", x, 0.69, -1.98, 0.85, 0.85);
      addGlow("#ff2a1a", x * 0.86, 0.86, 2.2, 0.7, 0.8);
    }

    // аэродинамические потоки
    this.windMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 } },
      vertexShader: `attribute float aPhase; varying vec2 vUv; varying float vPhase;
        void main(){ vUv=uv; vPhase=aPhase; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform float uTime; uniform float uAlpha; varying vec2 vUv; varying float vPhase;
        void main(){
          float d = fract(vUv.x*1.6 - uTime*0.85 + vPhase);
          float a = smoothstep(0.35,1.0,d) * sin(vUv.x*3.14159);
          gl_FragColor = vec4(mix(vec3(0.1,0.45,1.0), vec3(0.6,0.95,1.0), d), a*uAlpha);
        }`,
    });
    const profile: [number, number][] = [
      [-5, 0.3], [-2.7, 0.45], [-2.0, 0.85], [-1.0, 1.02], [0, 1.36], [0.7, 1.38], [1.5, 1.15], [2.3, 1.12], [3, 0.95], [5, 0.85],
    ];
    for (let i = 0; i < 27; i++) {
      const x = ((i % 9) - 4) * 0.27;
      const layer = Math.floor(i / 9);
      const side = Math.abs(x) / 1.1;
      const pts = profile.map(([z, y]) => {
        const inside = Math.max(0, 1 - Math.abs(z) / 3.5);
        return new THREE.Vector3(x * (1 + inside * 0.22), y * (1 - side * side * 0.25) + 0.08 + layer * 0.2, z);
      });
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 100, 0.006, 4, false);
      g.setAttribute("aPhase", new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(Math.random()), 1));
      this.wind.add(new THREE.Mesh(g, this.windMat));
    }
    this.scene.add(this.wind);

    // световые штрихи скорости
    const n = 140;
    this.streaks = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.007, 0.007, 1),
      new THREE.MeshBasicMaterial({ color: "#8ab8ff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
      n,
    );
    for (let i = 0; i < n; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      this.streakData.push({
        x: side * (1.8 + Math.random() * 2), y: Math.random() * 2.6, z: Math.random() * 24 - 12, l: 0.4 + Math.random() * 2,
      });
    }
    this.streaks.frustumCulled = false;
    this.scene.add(this.streaks);

    // кольцо сканера
    const frame = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(
        [[-1.3, 0.02], [-1.3, 1.5], [1.3, 1.5], [1.3, 0.02]].map(([x, y]) => new THREE.Vector3(x, y, 0)),
      ),
      new THREE.LineBasicMaterial({ color: "#5ac8fa", transparent: true }),
    );
    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.48),
      new THREE.MeshBasicMaterial({ color: "#2997ff", transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    sheet.position.y = 0.76;
    this.scan.add(frame, sheet);
    this.scan.visible = false;
    this.scene.add(this.scan);

    this.loadCar();

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.io = new IntersectionObserver(([e]) => (this.visible = e.isIntersecting));
    this.io.observe(container);
    this.resize();

    container.addEventListener("pointerdown", this.down);
    window.addEventListener("pointermove", this.move);
    window.addEventListener("pointerup", this.up);
    window.addEventListener("pointercancel", this.up);
    this.loop();
  }

  private makeEnv() {
    const env = new THREE.Scene();
    env.background = new THREE.Color("#08090c");
    const panel = (w: number, h: number, i: number, pos: [number, number, number], color = "#ffffff") => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i), side: THREE.DoubleSide }),
      );
      m.position.set(...pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    panel(10, 3, 3.2, [0, 9, 0]);
    panel(14, 1.2, 4, [-9, 3.5, 0]);
    panel(14, 1.2, 4, [9, 3.5, 0]);
    panel(5, 2.5, 1.6, [0, 3, -10], "#dce8ff");
    panel(5, 2.5, 1.2, [0, 3, 10], "#ffe9d6");
    panel(20, 0.5, 0.8, [-9, 0, 2], "#6a7a99");
    panel(20, 0.5, 0.8, [9, 0, -2], "#6a7a99");
    const pm = new THREE.PMREMGenerator(this.renderer);
    const tex = pm.fromScene(env, 0.02).texture;
    pm.dispose();
    return tex;
  }

  private async loadCar() {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.parseAsync(dataToBuffer(carUrl), "");
    if (this.disposed) return;
    const car = gltf.scene.children[0];
    const glass = new THREE.MeshPhysicalMaterial({
      color: "#10151c", metalness: 0.2, roughness: 0.02, transparent: true, opacity: 0.55,
      clearcoat: 1, clippingPlanes: [this.solidPlane],
    });
    this.paint.clippingPlanes = [this.solidPlane];
    const shell: THREE.Mesh[] = [];

    car.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const name = m.name || m.parent?.name || "";
      if (name.startsWith("body")) { m.material = this.paint; shell.push(m); }
      else if (name.startsWith("glass")) { m.material = glass; shell.push(m); }
      else if (name.startsWith("rim") || name.startsWith("trim")) m.material = this.rimMat;
      else if (/^(lights|leds)/.test(name)) {
        const mat = (m.material as THREE.MeshStandardMaterial).clone();
        const red = name.startsWith("lights_red");
        mat.emissive = new THREE.Color(red ? "#ff1206" : "#e4eeff");
        mat.emissiveIntensity = 0;
        m.material = mat;
        (red ? this.tailMats : this.headMats).push(mat);
      }
    });
    for (const m of shell) {
      const w = new THREE.Mesh(m.geometry, this.holoMat);
      w.visible = false;
      m.add(w);
      this.holo.push(w);
    }
    for (const n of ["wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr"]) {
      const w = car.getObjectByName(n);
      if (w) this.wheels.push(w);
    }

    const ao = new THREE.TextureLoader().load(aoUrl);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.655 * 4, 1.3 * 4),
      new THREE.MeshBasicMaterial({ map: ao, blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, premultipliedAlpha: true }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.001;
    shadow.renderOrder = -1;
    car.add(shadow);

    this.scene.add(car);
    this.ready = true;
    this.onReady();
  }

  setPaint(c: string) { this.paintTarget.set(c); }
  setRims(c: string) { this.rimTarget.set(c); }

  private down = (e: PointerEvent) => {
    if (this.p < CHAPTERS - 1.5) return;
    this.dragging = true;
    this.lastX = e.clientX;
  };
  private move = (e: PointerEvent) => {
    if (!this.dragging) return;
    const d = (e.clientX - this.lastX) * -0.008;
    this.drag += d;
    this.dragVel = d;
    this.lastX = e.clientX;
  };
  private up = () => (this.dragging = false);

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.el;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.p = damp(this.p, this.progress, 6, dt);
    this.onFrame(this.p);
    if (!this.visible) return;
    const t = this.clock.elapsedTime;
    if (this.ready) this.intro = Math.min(1, this.intro + dt / 2.6);
    const intro = 1 - Math.pow(1 - this.intro, 4);

    // интерполяция между ключевыми кадрами с «паузой» на каждом
    const i = Math.min(Math.floor(this.p), CHAPTERS - 2);
    const f = smooth(THREE.MathUtils.clamp((this.p - i - 0.12) / 0.76, 0, 1));
    const a = KEYS[i], b = KEYS[i + 1];
    const k = {} as Key;
    (Object.keys(a) as (keyof Key)[]).forEach((key) => (k[key] = a[key] + (b[key] - a[key]) * f));

    const cfg = THREE.MathUtils.clamp(this.p - (CHAPTERS - 2), 0, 1);
    if (!this.dragging) {
      this.dragVel *= Math.pow(0.04, dt);
      this.drag += this.dragVel + (cfg > 0.9 ? dt * 0.12 : 0);
    }
    if (cfg < 0.5) this.drag = damp(this.drag, Math.round(this.drag / (Math.PI * 2)) * Math.PI * 2, 5, dt);

    const aspect = this.camera.aspect;
    const narrow = aspect < 0.9;
    const fit = Math.max(1, 1.2 / aspect) * (narrow ? k.mz : 1);
    const az = k.az + this.drag * cfg - (1 - intro) * 1.6;
    const dist = k.dist * fit * (1 + (1 - intro) * 0.5);
    const el = k.el + (1 - intro) * 0.15;
    const shake = k.speed * 0.008;
    this.camera.position.set(
      Math.sin(az) * Math.cos(el) * dist + Math.sin(t * 37) * shake,
      k.ty + Math.sin(el) * dist + Math.sin(t * 51) * shake,
      k.tz + Math.cos(az) * Math.cos(el) * dist,
    );
    this.camera.lookAt(0, k.ty, k.tz);
    const { clientWidth: w, clientHeight: h } = this.el;
    this.camera.setViewOffset(w, h, narrow ? 0 : -k.sx * w, (narrow ? k.msy : k.sy) * h, w, h);

    this.renderer.toneMappingExposure = (0.15 + 0.85 * intro) * (0.72 + 0.28 * k.env);
    this.scene.environmentIntensity = k.env;

    this.paint.color.lerp(this.paintTarget, 1 - Math.exp(-6 * dt));
    this.rimMat.color.lerp(this.rimTarget, 1 - Math.exp(-6 * dt));

    this.headMats.forEach((m) => (m.emissiveIntensity = k.lights * 7));
    this.tailMats.forEach((m) => (m.emissiveIntensity = k.lights * 2.5));
    // свечение гаснет, когда фары отвёрнуты от камеры
    const facingFront = -Math.cos(az);
    this.glows.forEach(({ s, k: strength }) => {
      const facing = s.position.z < 0 ? facingFront : -facingFront;
      s.material.opacity = k.lights * strength * THREE.MathUtils.smoothstep(facing, 0, 0.7);
    });
    this.beams.opacity = k.lights * 0.45;
    this.floorRing.opacity = 0.14 * (1 - k.speed);

    this.windMat.uniforms.uTime.value = t;
    this.windMat.uniforms.uAlpha.value = k.wind;
    this.wind.visible = k.wind > 0.01;

    this.wheels.forEach((wh) => (wh.rotation.x -= dt * k.speed * 22));
    this.streaks.visible = k.speed > 0.01;
    (this.streaks.material as THREE.MeshBasicMaterial).opacity = k.speed * 0.8;
    if (this.streaks.visible) {
      this.streakData.forEach((s, idx) => {
        s.z += dt * 28;
        if (s.z > 12) s.z -= 24;
        this.dummy.position.set(s.x, s.y, s.z);
        this.dummy.scale.set(1, 1, s.l);
        this.dummy.updateMatrix();
        this.streaks.setMatrixAt(idx, this.dummy.matrix);
      });
      this.streaks.instanceMatrix.needsUpdate = true;
    }

    // рентген: сканер проходит от носа к корме
    const scanZ = -2.5 + k.xray * 5.1;
    const on = k.xray > 0.01;
    this.solidPlane.constant = on ? -scanZ : 10;
    this.holoPlane.constant = on ? scanZ : -10;
    this.holo.forEach((o) => (o.visible = on));
    this.scan.visible = on && k.xray < 0.985;
    this.scan.position.z = scanZ;

    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.io.disconnect();
    this.el.removeEventListener("pointerdown", this.down);
    window.removeEventListener("pointermove", this.move);
    window.removeEventListener("pointerup", this.up);
    window.removeEventListener("pointercancel", this.up);
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
