import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { ZONES, PLACE_NAMES, BOOK_COUNT } from './content.js';

export const ISLAND_R = 135;
const RING_R = 58;
const RING_W = 8;

const matCache = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, metalness: 0, ...o }));
  }
  return matCache.get(key);
}

const glowMats = [];
function glow(color, dayI = 0.15, nightI = 3) {
  const m = new THREE.MeshStandardMaterial({ color: '#1a1a22', emissive: color, emissiveIntensity: dayI, flatShading: true });
  m.userData.glow = { dayI, nightI };
  glowMats.push(m);
  return m;
}
const alwaysGlow = (color, i = 2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, flatShading: true });

function add(geo, material, x = 0, y = 0, z = 0, parent, shadow = true) {
  const me = new THREE.Mesh(geo, material);
  me.position.set(x, y, z);
  me.castShadow = shadow;
  me.receiveShadow = true;
  if (parent) parent.add(me);
  return me;
}
const box = (w, h, d, m, x, y, z, p) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
const cyl = (rt, rb, h, seg, m, x, y, z, p) => add(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, p);

export function textTexture(text, { w = 1024, h = 256, bg = null, fg = '#fff', size = 130, radius = 40, sub = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (bg) {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(0, 0, w, h, radius);
    g.fill();
  }
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let s = size;
  const setFont = () => (g.font = `700 ${s}px "Space Grotesk", sans-serif`);
  setFont();
  while (g.measureText(text).width > w * 0.88 && s > 12) {
    s -= 4;
    setFont();
  }
  g.fillText(text, w / 2, sub ? h * 0.4 : h / 2 + s * 0.04);
  if (sub) {
    g.globalAlpha = 0.8;
    g.font = `600 ${Math.round(s * 0.38)}px Inter, sans-serif`;
    g.fillText(sub, w / 2, h * 0.76);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function sign(text, w, h, bg, fg, parent, x, y, z, opts = {}) {
  const tex = textTexture(text, { bg, fg, w: 1024, h: Math.round((1024 * h) / w), ...opts });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !bg, toneMapped: false }));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// Approximates a box footprint with circles for collision.
function boxColliders(out, cx, cz, w, d) {
  const r = Math.min(w, d) / 2;
  const long = Math.max(w, d);
  const n = Math.max(1, Math.ceil(long / (r * 1.4)));
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5;
    const off = t * (long - 2 * r);
    out.push(w >= d ? [cx + off, cz, r * 1.05] : [cx, cz + off, r * 1.05]);
  }
}

/* ---------------------------------- scooter --------------------------------- */
export function buildScooter({ color = '#ff5a36', boxColor = '#ff7a3d', shirt = '#2b2d42', helmet = '#ff7a3d', rider = true, label = 'K' } = {}) {
  const root = new THREE.Group();
  const lean = new THREE.Group();
  root.add(lean);
  const body = mat(color, { roughness: 0.4, metalness: 0.2 });
  box(0.9, 0.5, 2.1, body, 0, 0.75, -0.05, lean);
  box(0.85, 1.25, 0.35, body, 0, 1.25, 0.9, lean).rotation.x = -0.25;
  box(0.95, 0.12, 0.7, mat('#222'), 0, 0.55, 0.95, lean);
  box(0.7, 0.2, 1.0, mat('#1d1d24'), 0, 1.1, -0.35, lean);
  const bar = cyl(0.05, 0.05, 1.2, 8, mat('#333'), 0, 1.95, 1.05, lean);
  bar.rotation.z = Math.PI / 2;
  add(new THREE.SphereGeometry(0.16, 10, 8), alwaysGlow('#fff6d0', 3), 0, 1.65, 1.15, lean);
  const tail = box(0.5, 0.12, 0.08, alwaysGlow('#ff2a2a', 2), 0, 0.85, -1.12, lean);
  tail.castShadow = false;
  const wheels = [];
  for (const z of [0.85, -0.85]) {
    const w = new THREE.Group();
    w.position.set(0, 0.38, z);
    const tire = cyl(0.38, 0.38, 0.26, 14, mat('#1a1a1a'), 0, 0, 0, w);
    tire.rotation.z = Math.PI / 2;
    const hub = cyl(0.18, 0.18, 0.28, 8, mat('#bbb', { metalness: 0.6, roughness: 0.3 }), 0, 0, 0, w);
    hub.rotation.z = Math.PI / 2;
    lean.add(w);
    wheels.push(w);
  }
  const crate = box(1.0, 0.9, 0.9, mat(boxColor), 0, 1.7, -0.9, lean);
  const tex = label && textTexture(label, { w: 256, h: 256, fg: '#fff', size: 180 });
  if (label) {
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  lbl.position.set(0, 0, -0.46);
  lbl.rotation.y = Math.PI;
  crate.add(lbl);
  const lbl2 = lbl.clone();
  lbl2.position.set(0.51, 0, 0);
  lbl2.rotation.y = Math.PI / 2;
  crate.add(lbl2);
  const lbl3 = lbl.clone();
  lbl3.position.set(-0.51, 0, 0);
  lbl3.rotation.y = -Math.PI / 2;
  crate.add(lbl3);
  }
  if (rider) {
    const shirtM = mat(shirt);
    const torso = add(new THREE.CapsuleGeometry(0.32, 0.55, 4, 10), shirtM, 0, 1.85, -0.15, lean);
    torso.rotation.x = 0.25;
    add(new THREE.SphereGeometry(0.33, 14, 10), mat(helmet, { roughness: 0.3 }), 0, 2.55, 0.05, lean);
    box(0.42, 0.18, 0.12, mat('#111', { roughness: 0.1, metalness: 0.5 }), 0, 2.55, 0.34, lean);
    for (const s of [-1, 1]) {
      const arm = add(new THREE.CapsuleGeometry(0.1, 0.6, 4, 6), shirtM, s * 0.38, 2.0, 0.45, lean);
      arm.rotation.x = 1.2;
      arm.rotation.z = s * -0.25;
      const leg = add(new THREE.CapsuleGeometry(0.13, 0.55, 4, 6), mat('#30344a'), s * 0.25, 1.25, 0.25, lean);
      leg.rotation.x = 1.3;
    }
  }
  root.userData = { lean, wheels };
  return root;
}

/* -------------------------------- landmarks -------------------------------- */
// All landmarks are built in local space with their entrance facing +Z (toward the plaza).
const builders = {
  plaza(g, cols, anim) {
    add(new THREE.CylinderGeometry(16, 16.5, 0.3, 48), mat('#e8dfcf'), 0, 0.12, 0, g, false);
    add(new THREE.CylinderGeometry(11, 11, 0.32, 48), mat('#d6c8b0'), 0, 0.13, 0, g, false);
    // fountain base
    const basin = cyl(5.2, 5.6, 1, 32, mat('#cfc3ad'), 0, 0.6, 0, g);
    add(new THREE.CylinderGeometry(4.6, 4.6, 0.1, 32), mat('#4fb8e0', { roughness: 0.1, metalness: 0.2 }), 0, 1.05, 0, g, false);
    // monolith
    const mono = box(2.6, 10, 2.6, mat('#1c1830', { roughness: 0.35, metalness: 0.4 }), 0, 6, 0, g);
    mono.rotation.y = Math.PI / 4;
    const edgeM = alwaysGlow('#ff7a3d', 2.4);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const e = box(0.12, 10, 0.12, edgeM, Math.cos(a) * 1.84, 6, Math.sin(a) * 1.84, g);
      e.castShadow = false;
    }
    for (let i = 0; i < 4; i++) {
      const s = sign('KETINENI', 2.3, 0.7, null, '#ffd9c7', g, 0, 8.5, 0);
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      s.position.set(Math.sin(a) * 1.85, 8.5, Math.cos(a) * 1.85);
      s.rotation.y = a;
    }
    const halo = new THREE.Group();
    halo.position.y = 13;
    g.add(halo);
    const r1 = add(new THREE.TorusGeometry(3, 0.09, 8, 64), alwaysGlow('#ff7a3d', 3), 0, 0, 0, halo, false);
    r1.rotation.x = Math.PI / 2;
    const r2 = add(new THREE.TorusGeometry(2.2, 0.07, 8, 64), alwaysGlow('#ff3d8b', 3), 0, 0, 0, halo, false);
    r2.rotation.y = Math.PI / 2;
    const core = add(new THREE.OctahedronGeometry(0.9), alwaysGlow('#ffb36b', 2.5), 0, 0, 0, halo, false);
    anim.push((t) => {
      halo.rotation.y = t * 0.6;
      r2.rotation.x = t * 1.1;
      core.rotation.y = -t * 1.5;
      halo.position.y = 13 + Math.sin(t * 1.5) * 0.4;
    });
    // benches
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const b = new THREE.Group();
      b.position.set(Math.cos(a) * 9, 0, Math.sin(a) * 9);
      b.rotation.y = -a + Math.PI / 2;
      box(2.4, 0.15, 0.7, mat('#a0683a'), 0, 0.6, 0, b);
      box(2.4, 0.6, 0.12, mat('#a0683a'), 0, 1.0, -0.3, b);
      box(0.15, 0.6, 0.6, mat('#444'), -1, 0.3, 0, b);
      box(0.15, 0.6, 0.6, mat('#444'), 1, 0.3, 0, b);
      g.add(b);
    }
    cols.push([0, 0, 5.6]);
    // signpost to the world links
    const post = new THREE.Group();
    post.position.set(7, 0, 11);
    cyl(0.15, 0.15, 5, 8, mat('#6b4a2b'), 0, 2.5, 0, post);
    [['LINKEDIN', '#0a66c2', 4.2, 0.4], ['GITHUB', '#24292f', 3.4, -0.5], ['INDUSTRIES OF INDIA', '#9b6bff', 2.6, 0.9]].forEach(([t, c, y, r]) => {
      const arm = new THREE.Group();
      arm.position.y = y;
      arm.rotation.y = r;
      box(3.2, 0.6, 0.12, mat(c), 1.5, 0, 0, arm);
      const s = sign(t, 3, 0.5, null, '#fff', arm, 1.5, 0, 0.07);
      const s2 = s.clone();
      s2.rotation.y = Math.PI;
      s2.position.z = -0.07;
      arm.add(s2);
      post.add(arm);
    });
    g.add(post);
    cols.push([7, 11, 0.6]);
  },

  kitchen(g, cols, anim, ctx) {
    const wall = mat('#f4ead8');
    box(18, 7, 12, wall, 0, 3.5, -5, g);
    box(18.6, 0.6, 12.6, mat('#3a2f45'), 0, 7.3, -5, g);
    box(7, 0.35, 3, mat('#ff5a36'), 0, 4.6, 2.3, g).rotation.x = 0.25;
    box(3, 4, 0.2, mat('#3b2b22'), 0, 2, 1.05, g);
    const win = glow('#ffc46b', 0.25, 3.2);
    for (const x of [-6, -3.5, 3.5, 6]) box(1.8, 2, 0.15, win, x, 3.6, 1.05, g);
    for (const z of [-2, -5, -8]) {
      box(0.15, 2, 1.8, win, 9.05, 3.6, z, g);
      box(0.15, 2, 1.8, win, -9.05, 3.6, z, g);
    }
    sign('CLOUD KITCHEN', 12, 2, '#ff5a36', '#fff', g, 0, 9.2, 0.95);
    box(12.4, 2.4, 0.3, mat('#2b1f33'), 0, 9.2, 0.7, g);
    cyl(0.9, 1, 5, 10, mat('#8a8a96'), 6, 9.5, -8, g);
    // giant biryani handi on the roof
    const handi = new THREE.Group();
    handi.position.set(-4, 7.6, -6);
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push(new THREE.Vector2(2.2 + Math.sin(t * Math.PI) * 1.1 - t * 0.6, t * 3));
    }
    add(new THREE.LatheGeometry(pts, 20), mat('#b8733a', { metalness: 0.6, roughness: 0.35 }), 0, 0, 0, handi);
    add(new THREE.SphereGeometry(2.6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e3b23c', { metalness: 0.5, roughness: 0.35 }), 0, 3, 0, handi).scale.y = 0.4;
    add(new THREE.SphereGeometry(0.35, 10, 8), mat('#e3b23c', { metalness: 0.5 }), 0, 4.2, 0, handi);
    g.add(handi);
    // steam / smoke puffs
    const puffs = [];
    const puffM = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, flatShading: true });
    for (let i = 0; i < 10; i++) {
      const p = add(new THREE.IcosahedronGeometry(0.7, 0), puffM.clone(), 0, 0, 0, g, false);
      p.userData.o = i / 10;
      p.userData.src = i % 2 ? [6, 12, -8] : [-4, 12.2, -6];
      puffs.push(p);
    }
    anim.push((t) => {
      for (const p of puffs) {
        const k = (t * 0.25 + p.userData.o) % 1;
        const [x, y, z] = p.userData.src;
        p.position.set(x + Math.sin(k * 6 + p.userData.o * 9) * 0.8, y + k * 9, z - k * 2);
        p.scale.setScalar(0.5 + k * 2);
        p.material.opacity = 0.75 * (1 - k);
      }
    });
    // delivery counter + parked bikes
    for (const x of [-7.5, 7.5]) {
      const s = buildScooter({ color: '#ff5a36', rider: false });
      s.position.set(x, 0, 3.5);
      s.rotation.y = x > 0 ? 0.4 : -0.4;
      g.add(s);
    }
    boxColliders(cols, 0, -5, 18, 12);
    cols.push([-7.5, 3.5, 1.2], [7.5, 3.5, 1.2]);
    ctx.pickup = [0, 6];
  },

  riders(g, cols, anim) {
    box(9, 4, 6, mat('#2b2d42'), 0, 2, -6, g);
    box(10, 0.4, 7.5, mat('#e23744'), 0, 4.2, -5.5, g);
    sign('RIDER HUB', 7, 1.4, '#111', '#fff', g, 0, 5.2, -2.2);
    box(7.4, 1.8, 0.2, mat('#111'), 0, 5.2, -2.35, g);
    box(6, 2, 0.15, glow('#9fe8ff', 0.3, 1.1), 0, 2.3, -2.95, g);
    [['#e23744', '#e23744'], ['#fc8019', '#fc8019'], ['#151515', '#f2f2f2']].forEach(([c, b], i) => {
      const s = buildScooter({ color: c, boxColor: b, rider: false });
      s.position.set(-4 + i * 4, 0, 1.5);
      s.rotation.y = 0.3;
      g.add(s);
      cols.push([-4 + i * 4, 1.5, 1.2]);
    });
    const pin = new THREE.Group();
    pin.position.set(0, 10, -6);
    add(new THREE.SphereGeometry(1.4, 16, 12), mat('#e23744', { roughness: 0.3 }), 0, 1.2, 0, pin);
    const cone = add(new THREE.ConeGeometry(1.2, 2.6, 16), mat('#e23744', { roughness: 0.3 }), 0, -0.6, 0, pin);
    cone.rotation.x = Math.PI;
    add(new THREE.SphereGeometry(0.55, 12, 10), mat('#fff'), 0, 1.3, 1.05, pin);
    g.add(pin);
    anim.push((t) => {
      pin.position.y = 10 + Math.sin(t * 2) * 0.6;
      pin.rotation.y = t;
    });
    const coneM = mat('#ff7b1c');
    for (const [x, z] of [[-6, 4], [6, 4], [-6, -1], [6, -1]]) {
      cyl(0.05, 0.4, 1, 10, coneM, x, 0.5, z, g);
    }
    boxColliders(cols, 0, -6, 9, 6);
  },

  data(g, cols, anim) {
    const glass = mat('#3c6fb4', { roughness: 0.15, metalness: 0.6 });
    box(11, 30, 11, glass, 0, 15, -7, g);
    const band = glow('#8fd3ff', 0.25, 2.8);
    for (let y = 3; y < 30; y += 3) {
      const b = box(11.2, 0.4, 11.2, band, 0, y, -7, g);
      b.castShadow = false;
    }
    box(12, 1, 12, mat('#22314f'), 0, 30.5, -7, g);
    box(4, 3.5, 0.3, mat('#151a2b'), 0, 1.75, -1.4, g);
    // live bar chart on the roof
    const bars = [];
    const cols4 = ['#3d8bff', '#2ec4a6', '#ffd23d', '#ff5a36'];
    for (let i = 0; i < 4; i++) {
      const b = box(1.8, 1, 1.8, alwaysGlow(cols4[i], 1.4), -3.3 + i * 2.2, 31, -7, g);
      bars.push(b);
    }
    anim.push((t) => {
      bars.forEach((b, i) => {
        const h = 2 + (Math.sin(t * 1.2 + i * 1.3) * 0.5 + 0.5) * 6 + i;
        b.scale.y = h;
        b.position.y = 31 + h / 2;
      });
    });
    sign('DATA TOWER', 9, 1.6, '#0f1830', '#9fd8ff', g, 0, 5, -1.38);
    // SQL / dashboards panels floating around
    const ring = new THREE.Group();
    ring.position.set(0, 20, -7);
    ['SQL', 'TABLEAU', 'SALESFORCE', 'INSIGHT'].forEach((t, i) => {
      const a = (i / 4) * Math.PI * 2;
      const s = sign(t, 6, 1.4, 'rgba(20,40,80,0.8)', '#9fe8ff', ring, Math.sin(a) * 9, 0, Math.cos(a) * 9);
      s.rotation.y = a;
      s.material.side = THREE.DoubleSide;
    });
    g.add(ring);
    anim.push((t) => (ring.rotation.y = t * 0.3));
    boxColliders(cols, 0, -7, 11, 11);
  },

  gov(g, cols, anim) {
    const white = mat('#f6f2ea');
    box(24, 1.2, 15, mat('#d9d2c3'), 0, 0.6, -6, g);
    box(20, 8, 10, white, 0, 5.2, -7.5, g);
    for (let i = 0; i < 7; i++) cyl(0.5, 0.55, 7, 12, white, -7.5 + i * 2.5, 4.7, -1.4, g);
    box(20, 0.8, 3, white, 0, 8.6, -1.6, g);
    const tri = new THREE.Shape([new THREE.Vector2(-10.2, 0), new THREE.Vector2(10.2, 0), new THREE.Vector2(0, 2.6)]);
    add(new THREE.ExtrudeGeometry(tri, { depth: 3, bevelEnabled: false }), white, 0, 9, -3.1, g);
    cyl(4.2, 4.2, 3, 24, white, 0, 10.6, -8, g);
    add(new THREE.SphereGeometry(4.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e9c46a', { metalness: 0.5, roughness: 0.3 }), 0, 12.1, -8, g);
    cyl(0.12, 0.12, 2.5, 6, mat('#e9c46a'), 0, 17.3, -8, g);
    const win = glow('#ffe7a8', 0.2, 2.6);
    for (let i = 0; i < 6; i++) box(1.2, 2.2, 0.15, win, -7.5 + i * 3, 5.2, -2.45, g);
    sign('THE SECRETARIAT', 10, 1.2, '#7a5c1e', '#fff6dd', g, 0, 1.6, 1.52);
    // flag
    const pole = new THREE.Group();
    pole.position.set(11, 0, 3);
    cyl(0.12, 0.15, 16, 8, mat('#cfcfcf', { metalness: 0.7, roughness: 0.3 }), 0, 8, 0, pole);
    const c = document.createElement('canvas');
    c.width = 300;
    c.height = 200;
    const x = c.getContext('2d');
    [['#ff9933', 0], ['#ffffff', 1], ['#138808', 2]].forEach(([col, i]) => {
      x.fillStyle = col;
      x.fillRect(0, i * 66.7, 300, 67);
    });
    x.strokeStyle = '#000080';
    x.lineWidth = 4;
    x.beginPath();
    x.arc(150, 100, 26, 0, Math.PI * 2);
    x.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      x.beginPath();
      x.moveTo(150, 100);
      x.lineTo(150 + Math.cos(a) * 26, 100 + Math.sin(a) * 26);
      x.lineWidth = 1.5;
      x.stroke();
    }
    const ft = new THREE.CanvasTexture(c);
    ft.colorSpace = THREE.SRGBColorSpace;
    const fg = new THREE.PlaneGeometry(4.5, 3, 16, 4);
    const flag = add(fg, new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide }), 2.25, 14.4, 0, pole);
    const base = fg.attributes.position.array.slice();
    anim.push((t) => {
      const p = fg.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) {
        const u = (base[i] + 2.25) / 4.5;
        p[i + 2] = Math.sin(base[i] * 1.6 - t * 5) * 0.35 * u;
      }
      fg.attributes.position.needsUpdate = true;
      fg.computeVertexNormals();
    });
    g.add(pole);
    boxColliders(cols, 0, -7.5, 20, 10);
    boxColliders(cols, 0, -1.4, 20, 1.6);
    cols.push([11, 3, 0.6]);
  },

  library(g, cols, anim) {
    const brick = mat('#a14d3a');
    box(18, 9, 12, brick, 0, 4.5, -6, g);
    box(19, 1, 13, mat('#e8dcc4'), 0, 9.5, -6, g);
    const roof = add(new THREE.CylinderGeometry(0.01, 9, 4, 4), mat('#3a2f45'), 0, 12, -6, g);
    roof.rotation.y = Math.PI / 4;
    roof.scale.z = 0.7;
    box(4, 5, 0.3, mat('#2a1a12'), 0, 2.5, 0.05, g);
    const win = glow('#ffd28a', 0.2, 2.8);
    for (const x of [-6, -3.2, 3.2, 6]) {
      box(1.6, 3, 0.15, win, x, 4.5, 0.05, g);
    }
    sign('INDUSTRIES OF INDIA', 12, 1.6, '#e8dcc4', '#5b2a1f', g, 0, 7.6, 0.1);
    // orbiting books
    const orbit = new THREE.Group();
    orbit.position.set(0, 18, -6);
    const colors = ['#e63946', '#f4a261', '#2a9d8f', '#264653', '#e9c46a', '#9b6bff', '#3d8bff', '#ff7a3d'];
    const books = [];
    for (let i = 0; i < BOOK_COUNT; i++) {
      const a = (i / BOOK_COUNT) * Math.PI * 2;
      const ring = i % 3;
      const r = 6 + ring * 2.2;
      const b = box(0.5 + (i % 2) * 0.2, 2 + (i % 4) * 0.3, 1.5, mat(colors[i % colors.length]), Math.cos(a) * r, (ring - 1) * 2.2, Math.sin(a) * r, orbit);
      b.rotation.y = -a;
      b.userData.p = i;
      books.push(b);
    }
    g.add(orbit);
    const tome = new THREE.Group();
    tome.position.set(0, 18, -6);
    box(3.6, 0.5, 5, mat('#f6efe0'), -1.9, 0, 0, tome).rotation.z = 0.25;
    box(3.6, 0.5, 5, mat('#f6efe0'), 1.9, 0, 0, tome).rotation.z = -0.25;
    box(0.4, 0.4, 5.2, mat('#5b2a1f'), 0, -0.3, 0, tome);
    g.add(tome);
    anim.push((t) => {
      orbit.rotation.y = t * 0.25;
      books.forEach((b) => (b.position.y = ((b.userData.p % 3) - 1) * 2.2 + Math.sin(t * 1.5 + b.userData.p) * 0.4));
      tome.position.y = 18 + Math.sin(t) * 0.5;
      tome.rotation.y = -t * 0.4;
    });
    boxColliders(cols, 0, -6, 18, 12);
  },

  garage(g, cols, anim) {
    box(16, 7, 11, mat('#5f6b7a'), 0, 3.5, -6, g);
    box(16.6, 0.5, 11.6, mat('#2ec4a6'), 0, 7.2, -6, g);
    const door = new THREE.Group();
    door.position.set(0, 0, -0.45);
    for (let i = 0; i < 8; i++) box(9, 0.6, 0.15, mat(i % 2 ? '#c9d1d9' : '#aeb7c1'), 0, 4.8 - i * 0.62, 0, door);
    g.add(door);
    box(9, 0.6, 0.2, glow('#2ec4a6', 0.6, 3), 0, 0.3, -0.4, g);
    sign('THE GARAGE', 8, 1.4, '#0d1117', '#2ec4a6', g, 0, 6.2, -0.4);
    // floating code symbol
    const code = sign('</>', 6, 3, null, '#2ec4a6', g, 0, 13, -6);
    code.material.side = THREE.DoubleSide;
    code.material.color = new THREE.Color(2, 2, 2);
    anim.push((t) => {
      code.rotation.y = t * 0.8;
      code.position.y = 13 + Math.sin(t * 1.6) * 0.5;
    });
    // tyres + workbench
    const tyreM = mat('#1a1a1a');
    for (let i = 0; i < 4; i++) {
      const tyre = add(new THREE.TorusGeometry(0.7, 0.3, 8, 16), tyreM, 9.5, 0.3 + i * 0.6, 0, g);
      tyre.rotation.x = Math.PI / 2;
    }
    box(4, 0.2, 1.6, mat('#8b5a2b'), -9.5, 1.5, -1, g);
    box(0.2, 1.4, 1.4, mat('#555'), -11.2, 0.7, -1, g);
    box(0.2, 1.4, 1.4, mat('#555'), -7.8, 0.7, -1, g);
    const lap = box(1.4, 0.06, 1, mat('#333'), -9.5, 1.65, -1, g);
    const scr = box(1.4, 0.9, 0.05, glow('#58a6ff', 1.5, 3), -9.5, 2.1, -1.5, g);
    scr.rotation.x = -0.2;
    lap.castShadow = false;
    boxColliders(cols, 0, -6, 16, 11);
    cols.push([9.5, 0, 1.2], [-9.5, -1, 1.6]);
  },

  solar(g, cols, anim) {
    const panelM = mat('#1d3a6e', { roughness: 0.2, metalness: 0.7 });
    const frameM = mat('#c9ced6', { metalness: 0.6, roughness: 0.4 });
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        const p = new THREE.Group();
        p.position.set(-10 + c * 5, 0, -2 - r * 4.2);
        cyl(0.1, 0.1, 1.4, 6, frameM, 0, 0.7, 0, p);
        const pan = box(4.2, 0.12, 2.6, panelM, 0, 1.5, 0, p);
        pan.rotation.x = -0.45;
        g.add(p);
      }
    }
    boxColliders(cols, 0, -8.3, 25, 15);
    const blades = [];
    for (const [x, z, h] of [[-12, -22, 24], [0, -26, 28], [12, -22, 24]]) {
      cyl(0.35, 0.7, h, 10, mat('#f4f4f4'), x, h / 2, z, g);
      box(1.2, 1.2, 2.6, mat('#f4f4f4'), x, h, z + 0.6, g);
      const hub = new THREE.Group();
      hub.position.set(x, h, z + 2);
      add(new THREE.SphereGeometry(0.6, 10, 8), mat('#f4f4f4'), 0, 0, 0, hub);
      for (let i = 0; i < 3; i++) {
        const arm = new THREE.Group();
        arm.rotation.z = (i / 3) * Math.PI * 2;
        box(0.7, 9, 0.2, mat('#ffffff'), 0, 4.6, 0, arm);
        box(0.4, 0.6, 0.25, mat('#ff5a36'), 0, 8.8, 0, arm);
        hub.add(arm);
      }
      g.add(hub);
      blades.push(hub);
      cols.push([x, z, 1.2]);
    }
    anim.push((t, dt) => blades.forEach((b, i) => (b.rotation.z += dt * (1.2 + i * 0.15))));
    const s = new THREE.Group();
    s.position.set(-13, 0, 2);
    cyl(0.12, 0.12, 3, 6, mat('#555'), -2, 1.5, 0, s);
    cyl(0.12, 0.12, 3, 6, mat('#555'), 2, 1.5, 0, s);
    sign('SOLAR FIELD', 5, 1.2, '#ffd23d', '#1d1d1d', s, 0, 3, 0.05);
    g.add(s);
  },

  origins(g, cols, anim) {
    // cold chain truck
    const truck = new THREE.Group();
    truck.position.set(-2, 0, -4);
    truck.rotation.y = 0.5;
    box(3.2, 3, 2.8, mat('#2b6cb0'), 0, 2, 4.2, truck);
    box(2.8, 1.2, 0.1, mat('#9ad8ff', { roughness: 0.1, metalness: 0.5 }), 0, 2.8, 5.62, truck);
    box(3.4, 4.2, 8, mat('#f3f6fa'), 0, 2.8, -1.4, truck);
    box(3.45, 0.6, 8.05, mat('#5ad1ff'), 0, 1.4, -1.4, truck);
    const s1 = sign('COLD CHAIN', 6, 1.2, null, '#2b6cb0', truck, 1.73, 3.4, -1.4);
    s1.rotation.y = Math.PI / 2;
    const s2 = sign('COLD CHAIN', 6, 1.2, null, '#2b6cb0', truck, -1.73, 3.4, -1.4);
    s2.rotation.y = -Math.PI / 2;
    sign('-18°C', 2.4, 1, '#5ad1ff', '#fff', truck, 0, 3.6, -5.42).rotation.y = Math.PI;
    for (const z of [4, -0.5, -3.5]) {
      for (const sx of [-1.7, 1.7]) {
        const w = cyl(0.65, 0.65, 0.5, 14, mat('#1a1a1a'), sx, 0.65, z, truck);
        w.rotation.z = Math.PI / 2;
      }
    }
    g.add(truck);
    cols.push([-2 + Math.sin(0.5) * 3, -4 + Math.cos(0.5) * 3, 2.4], [-2, -4, 2.4], [-2 - Math.sin(0.5) * 3, -4 - Math.cos(0.5) * 3, 2.4]);
    // carpet rolls
    const carpets = ['#b5302b', '#2a6f97', '#d4a373', '#6a4c93', '#3a7d44'];
    carpets.forEach((c, i) => {
      const row = i < 3 ? 0 : 1;
      const x = row ? 8 + (i - 3) * 1.6 + 0.8 : 8 + i * 1.6;
      const r = cyl(0.8, 0.8, 5, 14, mat(c), x, 0.8 + row * 1.4, -2, g);
      r.rotation.x = Math.PI / 2;
    });
    const unrolled = add(new THREE.BoxGeometry(5, 0.06, 7), mat('#b5302b'), 9.5, 0.05, 4, g, false);
    unrolled.receiveShadow = true;
    const pattern = add(new THREE.BoxGeometry(3.6, 0.07, 5.6), mat('#e9c46a'), 9.5, 0.06, 4, g, false);
    pattern.receiveShadow = true;
    cols.push([9.6, -2, 2.6]);
    const s = new THREE.Group();
    s.position.set(-9, 0, 4);
    s.rotation.y = 0.3;
    cyl(0.12, 0.12, 3.6, 6, mat('#555'), 0, 1.8, 0, s);
    sign('WHERE IT STARTED', 6, 1.2, '#1b4965', '#fff', s, 0, 3.6, 0.1);
    g.add(s);
    cols.push([-9, 4, 0.5]);
    // floating snowflake
    const flake = new THREE.Group();
    flake.position.set(-2, 10, -4);
    for (let i = 0; i < 3; i++) {
      const b = box(0.35, 4, 0.35, alwaysGlow('#9be7ff', 1.6), 0, 0, 0, flake);
      b.rotation.z = (i / 3) * Math.PI;
    }
    g.add(flake);
    anim.push((t) => {
      flake.rotation.y = t;
      flake.position.y = 10 + Math.sin(t * 1.3) * 0.5;
    });
  },
};

/* ---------------------------------- world ---------------------------------- */
export function buildWorld(scene) {
  const anim = [];
  const colliders = [];
  const zones = [];

  // sky
  const skyU = {
    top: { value: new THREE.Color('#4f9be0') },
    bottom: { value: new THREE.Color('#ffd7b0') },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: skyU,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.12,0.,1.); gl_FragColor = vec4(mix(bottom, top, pow(h,0.8)),1.); }`,
    }),
  );
  scene.add(sky);

  // stars
  const sp = [];
  for (let i = 0; i < 1500; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.random() * 0.5 * Math.PI;
    sp.push(Math.cos(u) * Math.cos(v) * 800, Math.sin(v) * 800 + 20, Math.sin(u) * Math.cos(v) * 800);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starM = new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  scene.add(new THREE.Points(starGeo, starM));

  // water
  const waterU = { uTime: { value: 0 } };
  const waterM = new THREE.MeshStandardMaterial({ color: '#2f9bc4', roughness: 0.25, metalness: 0.15, flatShading: true });
  waterM.onBeforeCompile = (s) => {
    s.uniforms.uTime = waterU.uTime;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 wp = modelMatrix * vec4(position, 1.0);
         transformed.z += sin(wp.x * 0.08 + uTime * 1.2) * 0.6 + cos(wp.z * 0.1 + uTime * 0.9) * 0.6;`,
      );
  };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800, 140, 140), waterM);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -2.2;
  water.receiveShadow = true;
  scene.add(water);

  // island
  const grass = new THREE.Mesh(new THREE.CircleGeometry(ISLAND_R, 96), mat('#86c46d'));
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  scene.add(grass);
  const beach = new THREE.Mesh(new THREE.RingGeometry(ISLAND_R - 0.5, ISLAND_R + 9, 96), mat('#f0d9a4'));
  beach.rotation.x = -Math.PI / 2;
  beach.position.y = -0.08;
  beach.receiveShadow = true;
  scene.add(beach);
  const cliff = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_R + 9, ISLAND_R + 14, 14, 96, 1, true), mat('#d9b980'));
  cliff.position.y = -7.1;
  scene.add(cliff);

  // grass patches for texture
  const patchGeo = new THREE.CircleGeometry(1, 7);
  patchGeo.rotateX(-Math.PI / 2);
  const patches = new THREE.InstancedMesh(patchGeo, mat('#ffffff'), 260);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * (ISLAND_R - 4);
    const s = 2 + Math.random() * 6;
    m4.compose(v.set(Math.cos(a) * r, 0.015, Math.sin(a) * r), q.identity(), sc.set(s, 1, s * (0.6 + Math.random() * 0.6)));
    patches.setMatrixAt(i, m4);
    patches.setColorAt(i, col.set(Math.random() > 0.5 ? '#79b862' : '#93cf77'));
  }
  patches.receiveShadow = true;
  scene.add(patches);

  // roads
  const roadM = mat('#4a4e5c', { roughness: 0.95 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(RING_R - RING_W / 2, RING_R + RING_W / 2, 128), roadM);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  ring.receiveShadow = true;
  scene.add(ring);
  const curbM = mat('#e9e4d8');
  for (const r of [RING_R - RING_W / 2 - 0.3, RING_R + RING_W / 2]) {
    const c = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.3, 128), curbM);
    c.rotation.x = -Math.PI / 2;
    c.position.y = 0.06;
    scene.add(c);
  }
  const dashGeo = new THREE.BoxGeometry(0.3, 0.02, 2.2);
  const dashM = mat('#f6e7b0');
  const dashCount = 70;
  const dashes = new THREE.InstancedMesh(dashGeo, dashM, dashCount + 200);
  let di = 0;
  for (let i = 0; i < dashCount; i++) {
    const a = (i / dashCount) * Math.PI * 2;
    m4.makeRotationY(-a);
    m4.setPosition(Math.cos(a) * RING_R, 0.06, Math.sin(a) * RING_R);
    dashes.setMatrixAt(di++, m4);
  }

  const spokeSegs = [];
  for (const z of ZONES) {
    if (z.id === 'plaza') continue;
    const [x, zz] = z.pos;
    const len = Math.hypot(x, zz);
    const dir = new THREE.Vector2(x / len, zz / len);
    const start = 15;
    const end = len - 13;
    const L = end - start;
    const roadGeo = new THREE.PlaneGeometry(7, L);
    roadGeo.rotateX(-Math.PI / 2);
    const road = new THREE.Mesh(roadGeo, roadM);
    road.rotation.y = Math.atan2(dir.x, dir.y);
    const mid = (start + end) / 2;
    road.position.set(dir.x * mid, 0.035, dir.y * mid);
    road.receiveShadow = true;
    scene.add(road);
    spokeSegs.push([dir.x * start, dir.y * start, dir.x * end, dir.y * end]);
    const ang = Math.atan2(dir.x, dir.y);
    for (let d = start + 2; d < end - 1; d += 4.5) {
      if (Math.abs(d - RING_R) < RING_W / 2 + 1) continue;
      m4.makeRotationY(ang);
      m4.setPosition(dir.x * d, 0.05, dir.y * d);
      dashes.setMatrixAt(di++, m4);
    }
  }
  dashes.count = di;
  scene.add(dashes);

  // lamps along the ring road
  const lampCount = 32;
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.16, 5, 6), mat('#2d2f3a'), lampCount);
  const bulbM = glow('#ffd58a', 0.1, 4);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 10, 8), bulbM, lampCount);
  poles.castShadow = true;
  for (let i = 0; i < lampCount; i++) {
    const a = (i / lampCount) * Math.PI * 2 + 0.05;
    const r = RING_R + RING_W / 2 + 1.2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    m4.makeTranslation(x, 2.5, z);
    poles.setMatrixAt(i, m4);
    m4.makeTranslation(x, 5.1, z);
    bulbs.setMatrixAt(i, m4);
    colliders.push([x, z, 0.4]);
  }
  scene.add(poles, bulbs);

  // landmarks
  const ringGeo = new THREE.RingGeometry(3.2, 3.9, 48);
  ringGeo.rotateX(-Math.PI / 2);
  for (const z of ZONES) {
    const g = new THREE.Group();
    const [x, zz] = z.pos;
    g.position.set(x, 0, zz);
    const rot = z.id === 'plaza' ? 0 : Math.atan2(-x, -zz);
    g.rotation.y = rot;
    const local = [];
    const ctx = {};
    builders[z.id](g, local, anim, ctx);
    scene.add(g);
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const toWorld = (lx, lz) => [x + lx * cos + lz * sin, zz - lx * sin + lz * cos];
    for (const [lx, lz, r] of local) colliders.push([...toWorld(lx, lz), r]);

    const door = z.id === 'plaza' ? [0, 14] : toWorld(0, 8);
    const marker = new THREE.Group();
    marker.position.set(door[0], 0.08, door[1]);
    const rm = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: z.color, transparent: true, opacity: 0.9, toneMapped: false }));
    marker.add(rm);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: z.color, transparent: true, opacity: 0.18, depthWrite: false }));
    marker.add(disc);
    const gem = add(new THREE.OctahedronGeometry(0.55), alwaysGlow(z.color, 2.2), 0, 3, 0, marker, false);
    scene.add(marker);
    anim.push((t) => {
      const k = (Math.sin(t * 3 + x) + 1) / 2;
      rm.scale.setScalar(1 + k * 0.12);
      rm.material.opacity = 0.6 + k * 0.4;
      gem.rotation.y = t * 2;
      gem.position.y = 2.6 + Math.sin(t * 2.5 + zz) * 0.3;
    });

    const el = document.createElement('div');
    el.className = 'zone-label';
    el.innerHTML = `<div class="t"><i style="background:${z.color};color:${z.color}"></i>${z.name}</div><div class="k">${z.kicker}</div>`;
    const label = new CSS2DObject(el);
    label.position.set(x, z.labelY, zz);
    scene.add(label);

    const zone = { ...z, door, el, group: g };
    if (ctx.pickup) zone.pickup = toWorld(...ctx.pickup);
    zones.push(zone);
  }

  // houses: delivery destinations
  const houses = [];
  const houseColors = ['#f7c59f', '#a8dadc', '#f4acb7', '#cdb4db', '#ffe066', '#b5e48c', '#ffd6a5', '#9bf6ff'];
  const roofColors = ['#c44536', '#3d405b', '#6d597a', '#e76f51', '#2a9d8f'];
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2 + Math.PI / 8 + (i % 2 ? 0.08 : -0.08);
    const r = i % 2 ? 112 : 102;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = new THREE.Group();
    h.position.set(x, 0, z);
    h.rotation.y = Math.atan2(-x, -z);
    const w = 6 + (i % 3);
    box(w, 4, 5.5, mat(houseColors[i % houseColors.length]), 0, 2, 0, h);
    const roof = add(new THREE.ConeGeometry(w * 0.78, 3, 4), mat(roofColors[i % roofColors.length]), 0, 5.5, 0, h);
    roof.rotation.y = Math.PI / 4;
    roof.scale.z = 5.5 / w;
    box(1.3, 2.2, 0.15, mat('#5a3a22'), 0, 1.1, 2.8, h);
    const win = glow('#ffd58a', 0.15, 2.6);
    box(1.1, 1.1, 0.12, win, -w / 2 + 1.3, 2.4, 2.8, h);
    box(1.1, 1.1, 0.12, win, w / 2 - 1.3, 2.4, 2.8, h);
    scene.add(h);
    colliders.push([x, z, Math.max(w, 5.5) / 2 + 0.3]);
    const door = [x - (x / r) * 6.5, z - (z / r) * 6.5];
    houses.push({ name: PLACE_NAMES[i], pos: [x, z], door });
  }

  // trees
  const isClear = (x, z, pad = 0) => {
    const r = Math.hypot(x, z);
    if (r < 20 + pad || r > ISLAND_R - 4) return false;
    if (Math.abs(r - RING_R) < RING_W / 2 + 3 + pad) return false;
    for (const [ax, az, bx, bz] of spokeSegs) {
      const dx = bx - ax;
      const dz = bz - az;
      const t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
      if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) < 6 + pad) return false;
    }
    for (const zn of zones) {
      const lim = zn.id === 'solar' ? 32 : 20;
      if (Math.hypot(x - zn.pos[0], z - zn.pos[1]) < lim + pad) return false;
    }
    for (const h of houses) if (Math.hypot(x - h.pos[0], z - h.pos[1]) < 9 + pad) return false;
    return true;
  };
  const treeData = [];
  let guard = 0;
  while (treeData.length < 230 && guard++ < 6000) {
    const a = Math.random() * Math.PI * 2;
    const r = 20 + Math.random() * (ISLAND_R - 22);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!isClear(x, z)) continue;
    if (treeData.some((t) => Math.hypot(t[0] - x, t[1] - z) < 3.2)) continue;
    treeData.push([x, z, 0.8 + Math.random() * 0.7, Math.random() > 0.45 ? 0 : 1]);
  }
  const trunkM = mat('#7a5233');
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.4, 2.4, 6), trunkM, treeData.length);
  const roundGeo = new THREE.IcosahedronGeometry(1.9, 0);
  const pineGeo = new THREE.ConeGeometry(1.9, 4.8, 7);
  const leafM = mat('#ffffff');
  const nRound = treeData.filter((t) => t[3] === 0).length;
  const rounds = new THREE.InstancedMesh(roundGeo, leafM, nRound);
  const pines = new THREE.InstancedMesh(pineGeo, leafM, treeData.length - nRound);
  let ri = 0;
  let pi = 0;
  const leafCols = ['#4f9d4a', '#5fb35a', '#3f8a46', '#77b84d', '#2f7a3e'];
  treeData.forEach(([x, z, s, type], i) => {
    m4.compose(v.set(x, 1.2 * s, z), q.identity(), sc.set(s, s, s));
    trunks.setMatrixAt(i, m4);
    q.setFromEuler(new THREE.Euler(0, Math.random() * 3, 0));
    if (type === 0) {
      m4.compose(v.set(x, 3.4 * s, z), q, sc.set(s, s * 1.1, s));
      rounds.setMatrixAt(ri, m4);
      rounds.setColorAt(ri++, col.set(leafCols[i % 5]));
    } else {
      m4.compose(v.set(x, 4.2 * s, z), q, sc.set(s, s, s));
      pines.setMatrixAt(pi, m4);
      pines.setColorAt(pi++, col.set(leafCols[(i + 2) % 5]).offsetHSL(0, 0, -0.06));
    }
    colliders.push([x, z, 0.7 * s]);
  });
  for (const im of [trunks, rounds, pines]) {
    im.castShadow = true;
    im.receiveShadow = true;
    scene.add(im);
  }

  // flowers & rocks
  const flowerCount = 400;
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 0), mat('#ffffff'), flowerCount);
  const fc = ['#ff6b8b', '#ffd23d', '#ffffff', '#c77dff', '#ff9f1c'];
  let fi = 0;
  guard = 0;
  while (fi < flowerCount && guard++ < 8000) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * ISLAND_R;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!isClear(x, z, -2)) continue;
    m4.makeTranslation(x, 0.2, z);
    flowers.setMatrixAt(fi, m4);
    flowers.setColorAt(fi++, col.set(fc[fi % fc.length]));
  }
  flowers.count = fi;
  scene.add(flowers);
  const rockM = mat('#9a9aa6');
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = ISLAND_R + 2 + Math.random() * 10;
    const s = 1 + Math.random() * 2.5;
    const rock = add(new THREE.DodecahedronGeometry(s, 0), rockM, Math.cos(a) * r, -0.5, Math.sin(a) * r, scene);
    rock.rotation.set(Math.random(), Math.random(), Math.random());
  }

  // distant islands
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + Math.random() * 0.4;
    const r = 330 + Math.random() * 180;
    const h = 30 + Math.random() * 60;
    const mtn = add(new THREE.ConeGeometry(40 + Math.random() * 40, h, 7), mat(i % 2 ? '#6e9f78' : '#7fae84'), Math.cos(a) * r, h / 2 - 3, Math.sin(a) * r, scene, false);
    mtn.rotation.y = Math.random();
  }

  // clouds
  const cloudRoot = new THREE.Group();
  const cloudM = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, emissive: '#ffffff', emissiveIntensity: 0.25 });
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Group();
    const a = Math.random() * Math.PI * 2;
    const r = 40 + Math.random() * 200;
    c.position.set(Math.cos(a) * r, 55 + Math.random() * 30, Math.sin(a) * r);
    const n = 3 + Math.floor(Math.random() * 3);
    for (let j = 0; j < n; j++) {
      const p = add(new THREE.IcosahedronGeometry(4 + Math.random() * 4, 0), cloudM, j * 5 - n * 2.5, Math.random() * 2, Math.random() * 4, c);
      p.receiveShadow = false;
    }
    cloudRoot.add(c);
  }
  scene.add(cloudRoot);

  // fireflies (night)
  const ffN = 260;
  const ffPos = new Float32Array(ffN * 3);
  const ffSeed = [];
  for (let i = 0; i < ffN; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * ISLAND_R;
    ffSeed.push([Math.cos(a) * r, 1 + Math.random() * 4, Math.sin(a) * r, Math.random() * 10]);
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffM = new THREE.PointsMaterial({ color: '#fff3a0', size: 0.5, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  scene.add(new THREE.Points(ffGeo, ffM));

  // delivery beacon
  const beacon = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 80, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ffaa33', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  beam.position.y = 40;
  beacon.add(beam);
  const bRing = new THREE.Mesh(new THREE.RingGeometry(3, 4, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffaa33', transparent: true, toneMapped: false }));
  bRing.position.y = 0.1;
  beacon.add(bRing);
  const arrow = add(new THREE.ConeGeometry(1.2, 2.4, 4), alwaysGlow('#ffaa33', 2.5), 0, 9, 0, beacon, false);
  arrow.rotation.x = Math.PI;
  beacon.visible = false;
  scene.add(beacon);

  // lights
  const hemi = new THREE.HemisphereLight('#cfe8ff', '#6b8f4e', 1.3);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d6', 2.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc2 = sun.shadow.camera;
  sc2.left = -70;
  sc2.right = 70;
  sc2.top = 70;
  sc2.bottom = -70;
  sc2.near = 1;
  sc2.far = 300;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  scene.fog = new THREE.Fog('#ffd7b0', 160, 620);

  const palettes = {
    day: { top: new THREE.Color('#4f9be0'), bottom: new THREE.Color('#ffe0bd'), fog: new THREE.Color('#f6dcc0'), sun: new THREE.Color('#fff0d6'), sunI: 2.8, hemiI: 1.3, hs: new THREE.Color('#cfe8ff'), hg: new THREE.Color('#6b8f4e'), water: new THREE.Color('#2f9bc4') },
    night: { top: new THREE.Color('#050822'), bottom: new THREE.Color('#2a2358'), fog: new THREE.Color('#1c1a40'), sun: new THREE.Color('#8fa8ff'), sunI: 0.6, hemiI: 0.45, hs: new THREE.Color('#5a6bc0'), hg: new THREE.Color('#1a1f30'), water: new THREE.Color('#123a5e') },
  };

  function setDayness(d) {
    const { day: D, night: N } = palettes;
    skyU.top.value.lerpColors(N.top, D.top, d);
    skyU.bottom.value.lerpColors(N.bottom, D.bottom, d);
    scene.fog.color.lerpColors(N.fog, D.fog, d);
    sun.color.lerpColors(N.sun, D.sun, d);
    sun.intensity = THREE.MathUtils.lerp(N.sunI, D.sunI, d);
    hemi.intensity = THREE.MathUtils.lerp(N.hemiI, D.hemiI, d);
    hemi.color.lerpColors(N.hs, D.hs, d);
    hemi.groundColor.lerpColors(N.hg, D.hg, d);
    waterM.color.lerpColors(N.water, D.water, d);
    starM.opacity = Math.pow(1 - d, 2);
    ffM.opacity = (1 - d) * 0.95;
    cloudM.emissiveIntensity = 0.25 * d;
    cloudM.color.setScalar(0.35 + 0.65 * d);
    for (const m of glowMats) m.emissiveIntensity = THREE.MathUtils.lerp(m.userData.glow.nightI, m.userData.glow.dayI, d);
  }
  setDayness(1);

  function update(t, dt, focus) {
    waterU.uTime.value = t;
    cloudRoot.rotation.y = t * 0.004;
    for (const f of anim) f(t, dt);
    for (let i = 0; i < ffN; i++) {
      const [x, y, z, o] = ffSeed[i];
      ffPos[i * 3] = x + Math.sin(t * 0.5 + o) * 2;
      ffPos[i * 3 + 1] = y + Math.sin(t * 1.3 + o * 2) * 0.6;
      ffPos[i * 3 + 2] = z + Math.cos(t * 0.4 + o) * 2;
    }
    ffGeo.attributes.position.needsUpdate = true;
    if (beacon.visible) {
      arrow.position.y = 9 + Math.sin(t * 4) * 0.8;
      arrow.rotation.y = t * 2;
      bRing.scale.setScalar(1 + ((t * 0.8) % 1) * 0.6);
      bRing.material.opacity = 1 - ((t * 0.8) % 1);
    }
    sun.position.set(focus.x + 60, 110, focus.z + 40);
    sun.target.position.copy(focus);
  }

  return { zones, houses, colliders, spokeSegs, update, setDayness, beacon, RING_R, RING_W };
}
