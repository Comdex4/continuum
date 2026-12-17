import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { UniverseData, UniverseConcept } from "./types";

/**
 * The knowledge universe renderer (vanilla three.js, client only).
 *
 * Visual grammar:
 *   brightness  = mastery, scaled down as predicted recall fades
 *   amber       = review due now
 *   ring        = on the active learning path; filled dot = next up
 *   radius      = prerequisite depth (foundations near the core)
 *   faint lines = prerequisite links; highlighted on hover/selection
 *
 * React owns the panels; this class owns the canvas and calls back with
 * hover/selection changes. Labels are DOM nodes positioned every frame.
 */

const STATE_LEVEL: Record<string, number> = { unseen: 0, introduced: 1, developing: 2, familiar: 3, proficient: 4, mastered: 5 };
const SUBJECT_TINT: Record<string, [number, number, number]> = {
  mathematics: [0.92, 0.94, 1.0],
  physics: [1.0, 0.97, 0.92],
  fluids: [0.9, 0.96, 1.0],
  computation: [0.95, 1.0, 0.95],
  aerospace: [1.0, 0.94, 0.9],
  programming: [0.94, 0.93, 1.0],
};
const AMBER = new THREE.Color("#e8b47e");

export interface EngineCallbacks {
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
}

export interface EngineOptions {
  reducedMotion: boolean;
  /** Let the mouse wheel zoom the view (default true). Off where the page itself must scroll. */
  wheelZoom?: boolean;
}

interface LabelNode {
  el: HTMLDivElement;
  pos: THREE.Vector3;
  kind: "subject" | "course" | "concept";
  id: string;
}

export class UniverseEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock = new THREE.Timer();
  private raf = 0;
  private disposed = false;
  private ro: ResizeObserver;

  private concepts: UniverseConcept[];
  private index = new Map<string, number>();
  private positions: THREE.Vector3[] = [];
  private starGeom!: THREE.BufferGeometry;
  private starMat!: THREE.ShaderMaterial;
  private ringGeom!: THREE.BufferGeometry;
  private ringMat!: THREE.ShaderMaterial;
  private edgeHi!: THREE.LineSegments;
  private edgeBase!: THREE.LineSegments;
  private dust!: THREE.Points;
  private disk!: THREE.Mesh;
  private halo!: THREE.Mesh;
  private pathLine: THREE.Line | null = null;
  private labels: LabelNode[] = [];
  private conceptLabelPool: HTMLDivElement[] = [];

  private hovered: string | null = null;
  private selected: string | null = null;
  private highlight: Set<string> | null = null;
  private fly: { from: THREE.Vector3; to: THREE.Vector3; camFrom: THREE.Vector3; camTo: THREE.Vector3; t: number; dur: number } | null = null;
  private pointer = { x: -1e4, y: -1e4, downX: 0, downY: 0, down: false };
  private projected = new Float32Array(0);
  private tmp = new THREE.Vector3();

  constructor(
    private host: HTMLElement,
    private labelLayer: HTMLElement,
    private data: UniverseData,
    private cb: EngineCallbacks,
    private opts: EngineOptions,
  ) {
    this.concepts = data.concepts;
    this.concepts.forEach((c, i) => {
      this.index.set(c.id, i);
      const p = data.layout.concepts[c.id];
      this.positions.push(new THREE.Vector3(p.x, p.y, p.z));
    });
    this.projected = new Float32Array(this.concepts.length * 3);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.outline = "none";
    host.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 4000);
    this.camera.position.set(0, 80, 112);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 330;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.screenSpacePanning = false;
    this.controls.rotateSpeed = 0.55;
    this.controls.zoomSpeed = 0.9;
    this.controls.autoRotate = !opts.reducedMotion;
    this.controls.enableZoom = opts.wheelZoom ?? true;
    this.controls.autoRotateSpeed = 0.12;
    this.controls.addEventListener("start", () => {
      this.controls.autoRotate = false;
      this.fly = null;
    });

    this.buildBackground();
    this.buildDust();
    this.buildBlackHole();
    this.buildEdges();
    this.buildCourseRings();
    this.buildStars();
    this.buildPath();
    this.buildLabels();

    const el = this.renderer.domElement;
    el.addEventListener("pointermove", this.onPointerMove);
    el.addEventListener("pointerdown", this.onPointerDown);
    el.addEventListener("pointerup", this.onPointerUp);
    el.addEventListener("pointerleave", this.onPointerLeave);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.loop();
  }

  // -------------------------------------------------------------------------
  // Construction
  // -------------------------------------------------------------------------

  private buildBackground() {
    const n = 5200;
    const pos = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const bright = new Float32Array(n);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1;
      const th = rnd() * Math.PI * 2;
      const r = 900 + rnd() * 900;
      const q = Math.sqrt(1 - u * u);
      pos.set([Math.cos(th) * q * r, u * r, Math.sin(th) * q * r], i * 3);
      const b = Math.pow(rnd(), 3);
      size[i] = 0.6 + b * 1.8;
      bright[i] = 0.15 + b * 0.75;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aBright", new THREE.BufferAttribute(bright, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uDpr: { value: this.renderer.getPixelRatio() } },
      vertexShader: /* glsl */ `
        attribute float aSize; attribute float aBright; varying float vB; uniform float uDpr;
        void main(){ vB=aBright; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=aSize*uDpr; }`,
      fragmentShader: /* glsl */ `
        varying float vB;
        void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(vec3(vB),a*vB); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.scene.add(new THREE.Points(g, m));
  }

  /** Spiral dust: the galaxy's body. Purely decorative, deterministic. */
  private buildDust() {
    const n = 26000;
    const R = this.data.layout.maxRadius * 1.18;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const size = new Float32Array(n);
    let s = 1234567;
    const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
    const gauss = () => {
      const u = Math.max(1e-6, rnd());
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
    };
    const arms = 3;
    const warm = new THREE.Color("#e6d6c3");
    const cool = new THREE.Color("#9eabbd");
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const t = Math.pow(rnd(), 0.62);
      const r = 5 + t * R;
      const arm = (i % arms) * ((Math.PI * 2) / arms);
      const spin = Math.log(r / 5) * 1.55;
      const scatter = 0.25 + 0.55 * (1 - t);
      const th = arm + spin + gauss() * scatter * 0.55;
      const off = gauss() * (1.2 + t * 4.5);
      const x = Math.cos(th) * r + Math.cos(th + Math.PI / 2) * off;
      const z = Math.sin(th) * r + Math.sin(th + Math.PI / 2) * off;
      const y = gauss() * (0.5 + 1.6 * (1 - t) * (1 - t)) * 0.8;
      pos.set([x, y, z], i * 3);
      c.copy(warm).lerp(cool, Math.min(1, t * 1.25));
      const b = (0.08 + 0.62 * Math.pow(1 - t, 1.8)) * (0.5 + rnd() * 0.7);
      col.set([c.r * b, c.g * b, c.b * b], i * 3);
      size[i] = 0.7 + rnd() * 1.6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uDpr: { value: this.renderer.getPixelRatio() }, uDim: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aColor; attribute float aSize; varying vec3 vC; uniform float uDpr;
        void main(){ vC=aColor; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(aSize*uDpr*(1.1+40./-mv.z),0.8*uDpr,4.0*uDpr); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC; uniform float uDim;
        void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.05,d); gl_FragColor=vec4(vC*uDim,a); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dust = new THREE.Points(g, m);
    this.scene.add(this.dust);
  }

  /** A black hole: shadow, lensed photon ring and a swirling accretion disk. */
  private buildBlackHole() {
    const group = new THREE.Group();
    // Event-horizon shadow, drawn first so it occludes dust behind it.
    const shadow = new THREE.Mesh(new THREE.SphereGeometry(3.1, 48, 32), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    shadow.renderOrder = 1;
    group.add(shadow);

    const diskMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vP; uniform float uTime;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
        void main(){
          float r=length(vP); float a=atan(vP.y,vP.x);
          float inner=4.2, outer=17.0;
          float t=(r-inner)/(outer-inner);
          if(t<0.||t>1.) discard;
          float sw=a+uTime*0.35/(0.4+t*1.6) + log(r)*2.2;
          float n=noise(vec2(sw*3.0, r*1.3))*0.6+noise(vec2(sw*9.0, r*3.1))*0.4;
          float bands=0.85+0.15*sin(r*2.2+n*4.0);
          float fall=pow(1.-t,1.7)*smoothstep(0.,.05,t);
          float doppler=0.75+0.45*cos(a+0.6);
          float b=fall*bands*(0.55+0.7*n)*doppler;
          vec3 hot=vec3(1.0,0.95,0.88); vec3 warm=vec3(0.93,0.66,0.42);
          vec3 col=mix(hot,warm,smoothstep(0.,.75,t));
          gl_FragColor=vec4(col*b*1.7, b);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.disk = new THREE.Mesh(new THREE.RingGeometry(4.2, 17, 160, 8), diskMat);
    this.disk.rotation.x = -Math.PI / 2;
    this.disk.renderOrder = 2;
    group.add(this.disk);

    // Billboard: photon ring + lensed far side of the disk + soft bloom.
    const haloMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uTilt: { value: 0.5 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv=uv*2.-1.;
        vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.); mv.xy+=position.xy; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform float uTime; uniform float uTilt;
        void main(){
          vec2 p=vUv*13.0; float r=length(p);
          float ring=exp(-pow((r-3.35)/0.16,2.))*1.1 + exp(-pow((r-3.55)/0.6,2.))*0.25;
          // Lensed image of the disk's far side: an arc over the shadow whose
          // height depends on how edge-on we view the disk.
          float e=mix(0.25,1.0,uTilt);
          vec2 q=vec2(p.x, (p.y-0.2)/max(e,0.25));
          float rr=length(q);
          float arc=exp(-pow((rr-4.6)/0.9,2.))*smoothstep(-0.5,1.2,p.y)*(1.0-uTilt)*0.8;
          float glow=0.3*exp(-r*0.26)+0.1*exp(-r*0.08);
          float shadow=smoothstep(3.05,3.25,r);
          float b=(ring+arc)*shadow+glow*shadow;
          vec3 col=mix(vec3(1.0,0.93,0.84),vec3(0.95,0.72,0.5),clamp(r/12.,0.,1.));
          gl_FragColor=vec4(col*b, b);
        }`,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), haloMat);
    this.halo.renderOrder = 3;
    this.halo.frustumCulled = false;
    group.add(this.halo);
    this.scene.add(group);
  }

  private buildEdges() {
    const segs: number[] = [];
    for (const c of this.concepts) {
      const b = this.positions[this.index.get(c.id)!];
      for (const p of c.prereqs) {
        const i = this.index.get(p);
        if (i === undefined) continue;
        const a = this.positions[i];
        segs.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(segs, 3));
    this.edgeBase = new THREE.LineSegments(
      g,
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.045, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.scene.add(this.edgeBase);

    const hg = new THREE.BufferGeometry();
    hg.setAttribute("position", new THREE.Float32BufferAttribute([], 3));
    hg.setAttribute("color", new THREE.Float32BufferAttribute([], 3));
    this.edgeHi = new THREE.LineSegments(
      hg,
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.scene.add(this.edgeHi);
  }

  private buildCourseRings() {
    const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.03, depthWrite: false });
    for (const [, c] of Object.entries(this.data.layout.courses)) {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 96; k++) {
        const a = (k / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(c.center.x + Math.cos(a) * (c.radius + 0.9), c.center.y, c.center.z + Math.sin(a) * (c.radius + 0.9)));
      }
      this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
    }
  }

  private buildStars() {
    const n = this.concepts.length;
    const pos = new Float32Array(n * 3);
    this.positions.forEach((p, i) => pos.set([p.x, p.y, p.z], i * 3));
    this.starGeom = new THREE.BufferGeometry();
    this.starGeom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.starGeom.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(n), 1));
    this.starGeom.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.starGeom.setAttribute("aSpike", new THREE.BufferAttribute(new Float32Array(n), 1));
    this.starGeom.setAttribute("aPulse", new THREE.BufferAttribute(new Float32Array(n), 1));
    this.starMat = new THREE.ShaderMaterial({
      uniforms: { uDpr: { value: this.renderer.getPixelRatio() }, uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute float aSize; attribute vec3 aColor; attribute float aSpike; attribute float aPulse;
        varying vec3 vC; varying float vSpike; uniform float uDpr; uniform float uTime;
        void main(){
          vC=aColor*(1.0+aPulse*0.25*sin(uTime*2.4)); vSpike=aSpike;
          vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(aSize*uDpr*(3.3+34.0/-mv.z), 8.0*uDpr, 60.0*uDpr);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC; varying float vSpike;
        void main(){
          vec2 p=gl_PointCoord-.5; float d=length(p);
          float core=smoothstep(.15,.03,d);
          float glow=exp(-d*d*30.)*.8 + exp(-d*8.)*.22;
          float spikes=max(vSpike,0.)*(exp(-abs(p.x)*70.)+exp(-abs(p.y)*70.))*smoothstep(.5,.0,d)*.55;
          float b=core+glow+spikes;
          if(vSpike<0.){ // unseen: a small unlit ring with a faint centre
            b=smoothstep(.05,.0,abs(d-.17))*0.9 + smoothstep(.06,.0,d)*0.55 + exp(-d*d*40.)*.15;
          }
          if(b<0.01) discard;
          gl_FragColor=vec4(vC*b, b);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(this.starGeom, this.starMat);
    pts.renderOrder = 5;
    this.scene.add(pts);

    // Rings: path membership, next-up marker, selection.
    this.ringGeom = new THREE.BufferGeometry();
    this.ringGeom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(0), 3));
    this.ringGeom.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(0), 1));
    this.ringGeom.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(0), 3));
    this.ringGeom.setAttribute("aKind", new THREE.BufferAttribute(new Float32Array(0), 1));
    this.ringMat = new THREE.ShaderMaterial({
      uniforms: { uDpr: { value: this.renderer.getPixelRatio() }, uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute float aSize; attribute vec3 aColor; attribute float aKind; varying vec3 vC; varying float vK; uniform float uDpr;
        void main(){ vC=aColor; vK=aKind; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(aSize*uDpr*(2.4+34.0/-mv.z), 14.0*uDpr, 80.0*uDpr); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC; varying float vK; uniform float uTime;
        void main(){
          vec2 p=gl_PointCoord-.5; float d=length(p);
          float w = vK>1.5 ? 0.022 : 0.016;
          float ring=smoothstep(w,0.,abs(d-.42));
          if(vK>1.5){ // selection: four ticks
            float ang=atan(p.y,p.x); float ticks=step(.92,abs(cos(ang*2.)));
            ring = max(ring*0.55, ticks*smoothstep(.06,0.,abs(d-.47)));
          } else if(vK>0.5){ // next up: slow breathing
            ring *= 0.7+0.3*sin(uTime*2.0);
          }
          if(ring<0.01) discard;
          gl_FragColor=vec4(vC*ring, ring);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rings = new THREE.Points(this.ringGeom, this.ringMat);
    rings.renderOrder = 6;
    this.scene.add(rings);
    this.refreshStars();
  }

  private buildPath() {
    const path = this.data.path;
    if (!path || path.order.length < 2) return;
    const pts = path.order.map((id) => this.positions[this.index.get(id) ?? -1]).filter(Boolean);
    if (pts.length < 2) return;
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
    const samples = curve.getSpacedPoints(Math.max(60, pts.length * 24));
    const g = new THREE.BufferGeometry().setFromPoints(samples);
    const along = new Float32Array(samples.length);
    let acc = 0;
    for (let i = 1; i < samples.length; i++) {
      acc += samples[i].distanceTo(samples[i - 1]);
      along[i] = acc;
    }
    g.setAttribute("aAlong", new THREE.BufferAttribute(along, 1));
    const doneIdx = path.order.findIndex((id) => id === path.next[0]);
    const doneFrac = doneIdx <= 0 ? 0 : doneIdx / (path.order.length - 1);
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uTotal: { value: acc }, uDone: { value: doneFrac } },
      vertexShader: /* glsl */ `attribute float aAlong; varying float vA; void main(){ vA=aAlong; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        varying float vA; uniform float uTime; uniform float uTotal; uniform float uDone;
        void main(){
          float f=vA/uTotal;
          float dash=step(.5,fract(vA*0.55-uTime*0.6));
          float done=step(f,uDone);
          vec3 col=mix(vec3(0.91,0.71,0.49), vec3(0.95), done);
          float a=mix(0.18+0.5*dash, 0.32, done);
          gl_FragColor=vec4(col*a, a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.pathLine = new THREE.Line(g, m);
    this.pathLine.renderOrder = 4;
    this.scene.add(this.pathLine);
  }

  private buildLabels() {
    const L = this.data.layout;
    for (const s of this.data.subjects) {
      const at = L.subjects[s.id]?.labelAt;
      if (!at) continue;
      const el = document.createElement("div");
      el.className = "u-label u-subject";
      el.textContent = s.name;
      this.labelLayer.appendChild(el);
      this.labels.push({ el, pos: new THREE.Vector3(at.x, at.y, at.z), kind: "subject", id: s.id });
    }
    for (const c of this.data.courses) {
      const at = L.courses[c.id];
      if (!at) continue;
      const el = document.createElement("div");
      el.className = "u-label u-course";
      el.innerHTML = `<span>${String(c.order).padStart(2, "0")}</span>${escapeHtml(c.name)}`;
      this.labelLayer.appendChild(el);
      this.labels.push({ el, pos: new THREE.Vector3(at.center.x, at.center.y - at.radius * 0.15, at.center.z + at.radius + 1.6), kind: "course", id: c.id });
    }
    for (let i = 0; i < 28; i++) {
      const el = document.createElement("div");
      el.className = "u-label u-concept";
      el.style.display = "none";
      this.labelLayer.appendChild(el);
      this.conceptLabelPool.push(el);
    }
  }

  // -------------------------------------------------------------------------
  // State → visuals
  // -------------------------------------------------------------------------

  private subjectOfCourse = (courseId: string) => this.data.courses.find((c) => c.id === courseId)?.subject ?? "mathematics";

  refreshStars() {
    const size = this.starGeom.getAttribute("aSize") as THREE.BufferAttribute;
    const col = this.starGeom.getAttribute("aColor") as THREE.BufferAttribute;
    const spike = this.starGeom.getAttribute("aSpike") as THREE.BufferAttribute;
    const pulse = this.starGeom.getAttribute("aPulse") as THREE.BufferAttribute;
    const related = this.relatedSet();
    const tmpC = new THREE.Color();
    this.concepts.forEach((c, i) => {
      const lvl = c.testedOut ? Math.max(3, STATE_LEVEL[c.state]) : STATE_LEVEL[c.state];
      // Brightness = mastery; learned stars dim as predicted recall fades.
      let b = [0.52, 0.62, 0.72, 0.84, 0.94, 1.0][lvl];
      if (lvl >= 2 && c.retrievability != null) b *= 0.55 + 0.45 * Math.max(0, Math.min(1, c.retrievability));
      let s = [4.0, 4.6, 5.2, 6.0, 6.8, 7.8][lvl];
      const tint = SUBJECT_TINT[this.subjectOfCourse(c.course)] ?? [1, 1, 1];
      tmpC.setRGB(tint[0], tint[1], tint[2]);
      if (c.due) tmpC.copy(AMBER);
      if (lvl === 0) tmpC.setRGB(0.68, 0.72, 0.8);
      if (this.highlight && !this.highlight.has(c.id)) b *= 0.18;
      if (related && !related.has(c.id)) b *= 0.35;
      if (c.id === this.hovered || c.id === this.selected) {
        b = Math.max(b, 0.95);
        s *= 1.35;
      }
      size.setX(i, s);
      col.setXYZ(i, tmpC.r * b, tmpC.g * b, tmpC.b * b);
      spike.setX(i, lvl >= 4 ? (lvl === 5 ? 1 : 0.55) : lvl === 0 ? -1 : 0);
      pulse.setX(i, c.due && !this.opts.reducedMotion ? 1 : 0);
    });
    size.needsUpdate = col.needsUpdate = spike.needsUpdate = pulse.needsUpdate = true;
    this.refreshRings();
    this.refreshEdges(related);
  }

  private relatedSet(): Set<string> | null {
    const focus = this.selected ?? this.hovered;
    if (!focus) return null;
    const c = this.concepts[this.index.get(focus)!];
    const set = new Set<string>([focus, ...c.prereqs]);
    for (const d of this.concepts) if (d.prereqs.includes(focus)) set.add(d.id);
    return set;
  }

  private refreshRings() {
    const items: { id: string; size: number; color: THREE.Color; kind: number }[] = [];
    const path = this.data.path;
    if (path) {
      const next = new Set(path.next.slice(0, 1));
      for (const id of path.order) {
        const c = this.concepts[this.index.get(id) ?? -1];
        if (!c) continue;
        const isNext = next.has(id);
        items.push({ id, size: isNext ? 13 : 9.5, color: isNext ? AMBER.clone() : new THREE.Color(0.55, 0.55, 0.55), kind: isNext ? 1 : 0 });
      }
    }
    const sel = this.selected;
    if (sel) items.push({ id: sel, size: 17, color: new THREE.Color(1, 1, 1), kind: 2 });
    if (this.hovered && this.hovered !== sel) items.push({ id: this.hovered, size: 14, color: new THREE.Color(0.7, 0.7, 0.7), kind: 2 });
    const pos = new Float32Array(items.length * 3);
    const size = new Float32Array(items.length);
    const col = new Float32Array(items.length * 3);
    const kind = new Float32Array(items.length);
    items.forEach((it, k) => {
      const p = this.positions[this.index.get(it.id)!];
      pos.set([p.x, p.y, p.z], k * 3);
      size[k] = it.size;
      col.set([it.color.r, it.color.g, it.color.b], k * 3);
      kind[k] = it.kind;
    });
    this.ringGeom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.ringGeom.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    this.ringGeom.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    this.ringGeom.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
    this.ringGeom.computeBoundingSphere();
  }

  private refreshEdges(related: Set<string> | null) {
    const focus = this.selected ?? this.hovered;
    (this.edgeBase.material as THREE.LineBasicMaterial).opacity = focus || this.highlight ? 0.02 : 0.045;
    const pos: number[] = [];
    const col: number[] = [];
    if (focus && related) {
      const f = this.positions[this.index.get(focus)!];
      const c = this.concepts[this.index.get(focus)!];
      for (const p of c.prereqs) {
        const a = this.positions[this.index.get(p) ?? -1];
        if (!a) continue;
        pos.push(a.x, a.y, a.z, f.x, f.y, f.z);
        col.push(0.55, 0.55, 0.55, 1, 1, 1);
      }
      for (const d of this.concepts) {
        if (!d.prereqs.includes(focus)) continue;
        const b = this.positions[this.index.get(d.id)!];
        pos.push(f.x, f.y, f.z, b.x, b.y, b.z);
        col.push(0.62, 0.71, 0.83, 0.25, 0.3, 0.38);
      }
    }
    const g = this.edgeHi.geometry;
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeBoundingSphere();
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  select(id: string | null, fly = true) {
    this.selected = id;
    this.refreshStars();
    if (id && fly) this.flyTo(id);
  }

  setHighlight(ids: Set<string> | null) {
    this.highlight = ids;
    this.refreshStars();
  }

  flyTo(id: string, distance = 38) {
    const i = this.index.get(id);
    if (i === undefined) return;
    const target = this.positions[i].clone();
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    // Keep a pleasant elevation: never fly in edge-on.
    dir.y = Math.max(dir.y, 0.45);
    dir.normalize();
    this.startFly(target, target.clone().add(dir.multiplyScalar(distance)));
  }

  resetView() {
    this.startFly(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 80, 112));
  }

  zoom(factor: number) {
    const off = this.camera.position.clone().sub(this.controls.target).multiplyScalar(factor);
    const len = THREE.MathUtils.clamp(off.length(), this.controls.minDistance, this.controls.maxDistance);
    off.setLength(len);
    this.startFly(this.controls.target.clone(), this.controls.target.clone().add(off), 0.45);
  }

  private startFly(to: THREE.Vector3, camTo: THREE.Vector3, dur = 1.15) {
    this.controls.autoRotate = false;
    this.fly = { from: this.controls.target.clone(), to, camFrom: this.camera.position.clone(), camTo, t: 0, dur: this.opts.reducedMotion ? 0.01 : dur };
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener("pointermove", this.onPointerMove);
    el.removeEventListener("pointerdown", this.onPointerDown);
    el.removeEventListener("pointerup", this.onPointerUp);
    el.removeEventListener("pointerleave", this.onPointerLeave);
    this.controls.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
    this.renderer.dispose();
    el.remove();
    this.labels.forEach((l) => l.el.remove());
    this.conceptLabelPool.forEach((l) => l.remove());
  }

  // -------------------------------------------------------------------------
  // Interaction
  // -------------------------------------------------------------------------

  private pick(x: number, y: number): string | null {
    let best = -1;
    let bestD = 18 * 18;
    for (let i = 0; i < this.concepts.length; i++) {
      if (this.projected[i * 3 + 2] > 1) continue;
      const dx = this.projected[i * 3] - x;
      const dy = this.projected[i * 3 + 1] - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best >= 0 ? this.concepts[best].id : null;
  }

  private local(e: PointerEvent) {
    const r = this.renderer.domElement.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private onPointerMove = (e: PointerEvent) => {
    const p = this.local(e);
    this.pointer.x = p.x;
    this.pointer.y = p.y;
    if (this.pointer.down) return;
    const id = this.pick(p.x, p.y);
    if (id !== this.hovered) {
      this.hovered = id;
      this.renderer.domElement.style.cursor = id ? "pointer" : "grab";
      this.refreshStars();
      this.cb.onHover(id);
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    const p = this.local(e);
    this.pointer.down = true;
    this.pointer.downX = p.x;
    this.pointer.downY = p.y;
  };

  private onPointerUp = (e: PointerEvent) => {
    const p = this.local(e);
    this.pointer.down = false;
    if (Math.hypot(p.x - this.pointer.downX, p.y - this.pointer.downY) > 5) return;
    const id = this.pick(p.x, p.y);
    this.selected = id;
    this.refreshStars();
    if (id) this.flyTo(id);
    this.cb.onSelect(id);
  };

  private onPointerLeave = () => {
    this.pointer.down = false;
    if (this.hovered) {
      this.hovered = null;
      this.refreshStars();
      this.cb.onHover(null);
    }
  };

  // -------------------------------------------------------------------------
  // Frame
  // -------------------------------------------------------------------------

  private inset = 0;
  private insetSide: "left" | "right" = "right";

  /** Keep the view centred in the area not covered by a side panel. */
  setInset(px: number, side: "left" | "right" = "right") {
    this.inset = px;
    this.insetSide = side;
    this.resize();
  }

  private paused = false;

  /** Stop drawing while the canvas is out of sight, and pick up where it left off. */
  setPaused(paused: boolean) {
    if (paused === this.paused || this.disposed) return;
    this.paused = paused;
    if (paused) cancelAnimationFrame(this.raf);
    else this.loop();
  }

  private resize() {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = `${w}px`;
    this.renderer.domElement.style.height = `${h}px`;
    const inset = this.inset < w * 0.6 ? this.inset : 0;
    this.camera.aspect = (w + inset) / h;
    if (inset > 0) this.camera.setViewOffset(w + inset, h, this.insetSide === "right" ? inset : 0, 0, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  private loop = () => {
    if (this.disposed || this.paused) return;
    this.raf = requestAnimationFrame(this.loop);
    this.clock.update();
    const dt = Math.min(0.05, this.clock.getDelta());
    const time = this.clock.getElapsed();
    const motion = this.opts.reducedMotion ? 0 : 1;

    if (this.fly) {
      this.fly.t += dt / this.fly.dur;
      const k = this.fly.t >= 1 ? 1 : 1 - Math.pow(1 - this.fly.t, 3);
      this.controls.target.lerpVectors(this.fly.from, this.fly.to, k);
      this.camera.position.lerpVectors(this.fly.camFrom, this.fly.camTo, k);
      if (this.fly.t >= 1) this.fly = null;
    }
    this.controls.update();

    (this.disk.material as THREE.ShaderMaterial).uniforms.uTime.value = time * motion;
    const haloU = (this.halo.material as THREE.ShaderMaterial).uniforms;
    haloU.uTime.value = time;
    const viewDir = this.camera.position.clone().normalize();
    haloU.uTilt.value = Math.abs(viewDir.y);
    this.dust.rotation.y = -time * 0.004 * motion;
    this.starMat.uniforms.uTime.value = time;
    this.ringMat.uniforms.uTime.value = time;
    if (this.pathLine) (this.pathLine.material as THREE.ShaderMaterial).uniforms.uTime.value = time * motion;
    const dist = this.camera.position.distanceTo(this.controls.target);
    (this.dust.material as THREE.ShaderMaterial).uniforms.uDim.value = THREE.MathUtils.clamp(0.45 + dist / 200, 0.45, 1);

    this.renderer.render(this.scene, this.camera);
    this.projectAll();
    this.placeLabels(dist);
  };

  private projectAll() {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    for (let i = 0; i < this.positions.length; i++) {
      this.tmp.copy(this.positions[i]).project(this.camera);
      this.projected[i * 3] = (this.tmp.x * 0.5 + 0.5) * w;
      this.projected[i * 3 + 1] = (-this.tmp.y * 0.5 + 0.5) * h;
      this.projected[i * 3 + 2] = this.tmp.z;
    }
  }

  private placeLabels(dist: number) {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    const camPos = this.camera.position;
    const focusSel = this.selected ?? this.hovered;
    for (const l of this.labels) {
      this.tmp.copy(l.pos).project(this.camera);
      const visible = this.tmp.z < 1 && Math.abs(this.tmp.x) < 1.1 && Math.abs(this.tmp.y) < 1.1;
      let opacity = 0;
      if (visible) {
        const d = camPos.distanceTo(l.pos);
        if (l.kind === "subject") opacity = THREE.MathUtils.clamp((d - 30) / 60, 0, 0.9);
        else opacity = THREE.MathUtils.clamp((95 - d) / 35, 0, 0.75) * (focusSel ? 0.5 : 1);
      }
      if (opacity <= 0.01) {
        l.el.style.opacity = "0";
        continue;
      }
      l.el.style.opacity = String(opacity);
      l.el.style.transform = `translate3d(${(this.tmp.x * 0.5 + 0.5) * w}px, ${(-this.tmp.y * 0.5 + 0.5) * h}px, 0) translate(-50%, -50%)`;
    }

    // Concept labels: hovered/selected/next always; otherwise the nearest stars when zoomed in.
    const always = new Set<string>();
    if (this.selected) always.add(this.selected);
    if (this.hovered) always.add(this.hovered);
    if (this.data.path?.next[0]) always.add(this.data.path.next[0]);
    const cands: { i: number; d: number }[] = [];
    for (let i = 0; i < this.concepts.length; i++) {
      if (this.projected[i * 3 + 2] > 1) continue;
      const x = this.projected[i * 3];
      const y = this.projected[i * 3 + 1];
      if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue;
      const id = this.concepts[i].id;
      const d = camPos.distanceTo(this.positions[i]);
      if (always.has(id)) cands.push({ i, d: -1 });
      else if (d < 42 && dist < 70 && (!this.highlight || this.highlight.has(id))) cands.push({ i, d });
      else if (this.highlight?.has(id) && this.highlight.size <= 12) cands.push({ i, d });
    }
    cands.sort((a, b) => a.d - b.d);
    const placed: { x: number; y: number }[] = [];
    let k = 0;
    for (const c of cands) {
      if (k >= this.conceptLabelPool.length) break;
      const x = this.projected[c.i * 3];
      const y = this.projected[c.i * 3 + 1];
      if (c.d >= 0 && placed.some((p) => Math.abs(p.x - x) < 90 && Math.abs(p.y - y) < 16)) continue;
      placed.push({ x, y });
      const el = this.conceptLabelPool[k++];
      const concept = this.concepts[c.i];
      if (el.dataset.id !== concept.id) {
        el.dataset.id = concept.id;
        el.textContent = concept.title;
      }
      const emph = concept.id === this.selected || concept.id === this.hovered;
      el.classList.toggle("u-emph", emph);
      el.classList.toggle("u-next", concept.id === this.data.path?.next[0] && !emph);
      el.style.display = "block";
      el.style.opacity = c.d < 0 ? "1" : String(THREE.MathUtils.clamp((42 - c.d) / 14, 0.25, 0.85));
      el.style.transform = `translate3d(${x + 11}px, ${y - 7}px, 0)`;
    }
    for (; k < this.conceptLabelPool.length; k++) this.conceptLabelPool[k].style.display = "none";
  }
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
