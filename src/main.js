import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { PROFILE, ZONES } from './content.js';
import { buildWorld, buildScooter, ISLAND_R } from './world.js';

const $ = (id) => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');

$('intro-headline').textContent = PROFILE.headline;

/* ------------------------------- renderer ------------------------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
$('app').appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer({ element: $('labels') });
labelRenderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.5, 2000);
camera.position.set(0, 90, 160);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.35, 0.5, 1.05);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* -------------------------------- world -------------------------------- */
await document.fonts.load('700 64px "Space Grotesk"').catch(() => {});
await document.fonts.load('600 32px Inter').catch(() => {});
const world = buildWorld(scene);

const player = buildScooter({ color: '#ff5a36', boxColor: '#ff7a3d', shirt: '#1f2a44', helmet: '#ff7a3d' });
scene.add(player);
const { lean, wheels } = player.userData;

const state = {
  started: false,
  pos: new THREE.Vector3(0, 0, 26),
  heading: Math.PI,
  speed: 0,
  steer: 0,
  panelOpen: false,
  menuOpen: false,
  night: false,
  dayness: 1,
  nearZone: null,
  order: null,
  orders: 0,
  earned: 0,
  ratings: [],
};

/* -------------------------------- input -------------------------------- */
const keys = new Set();
const joy = { x: 0, y: 0, active: false };
let touchBoost = false;

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) && state.started) e.preventDefault();
  if (k === 'escape') return closeAll();
  if (!state.started) {
    if (k === 'enter' && !$('btn-start').disabled) start();
    return;
  }
  if (k === 'e' || k === 'enter') return interact();
  if (k === 'n') return toggleNight();
  if (k === 't') return toggleTravel();
  if (k === 'h') return honk();
  keys.add(k);
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

function readInput() {
  if (state.panelOpen || state.menuOpen || !state.started) return { throttle: 0, steer: 0, boost: false, brake: true };
  const has = (...k) => k.some((x) => keys.has(x));
  let throttle = (has('w', 'arrowup') ? 1 : 0) - (has('s', 'arrowdown') ? 1 : 0);
  let steer = (has('a', 'arrowleft') ? 1 : 0) - (has('d', 'arrowright') ? 1 : 0);
  if (joy.active) {
    throttle = -joy.y;
    steer = -joy.x;
  }
  return { throttle, steer, boost: has('shift') || touchBoost, brake: has(' ') };
}

// touch joystick
if (isTouch) {
  const pad = $('joy');
  const knob = $('joy-knob');
  let id = null;
  const move = (e) => {
    const r = pad.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2);
    let dy = (e.clientY - cy) / (r.height / 2);
    const l = Math.hypot(dx, dy);
    if (l > 1) {
      dx /= l;
      dy /= l;
    }
    joy.x = dx;
    joy.y = dy;
    knob.style.transform = `translate(${dx * 40}px, ${dy * 40}px)`;
  };
  pad.addEventListener('pointerdown', (e) => {
    id = e.pointerId;
    pad.setPointerCapture(id);
    joy.active = true;
    move(e);
  });
  pad.addEventListener('pointermove', (e) => e.pointerId === id && move(e));
  const end = () => {
    id = null;
    joy.active = false;
    joy.x = joy.y = 0;
    knob.style.transform = '';
  };
  pad.addEventListener('pointerup', end);
  pad.addEventListener('pointercancel', end);
  $('t-boost').addEventListener('pointerdown', () => (touchBoost = true));
  $('t-boost').addEventListener('pointerup', () => (touchBoost = false));
  $('t-boost').addEventListener('pointerleave', () => (touchBoost = false));
  $('t-act').addEventListener('click', () => interact());
}

/* --------------------------------- audio -------------------------------- */
let actx;
function tone(freqs, dur = 0.18, type = 'square', vol = 0.08) {
  try {
    actx ??= new AudioContext();
    const t0 = actx.currentTime;
    freqs.forEach((f, i) => {
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(vol, t0 + i * dur);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (i + 1) * dur);
      o.connect(g).connect(actx.destination);
      o.start(t0 + i * dur);
      o.stop(t0 + (i + 1) * dur);
    });
  } catch {}
}
const honk = () => tone([420, 420], 0.12, 'square', 0.06);

/* ---------------------------------- UI ---------------------------------- */
function toast(msg, cls = '') {
  const t = document.createElement('div');
  t.className = `toast ${cls}`;
  t.innerHTML = msg;
  $('toasts').appendChild(t);
  setTimeout(() => t.remove(), 3300);
}

function openPanel(zone) {
  state.panelOpen = true;
  const p = $('panel');
  p.style.setProperty('--zone', zone.color);
  $('panel-body').innerHTML = zone.html;
  p.classList.remove('hidden');
  p.scrollTop = 0;
  if (zone.id === 'kitchen') renderOrderBox();
  tone([660, 880], 0.07, 'sine', 0.05);
}
function closePanel() {
  state.panelOpen = false;
  $('panel').classList.add('hidden');
}
function closeAll() {
  closePanel();
  state.menuOpen = false;
  $('travel').classList.add('hidden');
  $('resume').classList.add('hidden');
}
$('panel-close').onclick = closePanel;
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = closeAll));

function renderOrderBox() {
  const slot = $('order-slot');
  if (!slot) return;
  if (state.order) {
    slot.innerHTML = `<div class="order-box"><h4>Order in progress</h4><p>Your biryani is headed to <b>${state.order.house.name}</b>. Follow the beam.</p></div>`;
    return;
  }
  slot.innerHTML = `<div class="order-box"><h4>Try the job</h4><p>Take a biryani order and deliver it before it goes cold. This is the unit economics I studied, one order at a time.</p><button class="btn primary" id="take-order">Take an order</button></div>`;
  $('take-order').onclick = () => {
    closePanel();
    startOrder();
  };
}

// travel menu
const travelList = $('travel-list');
for (const z of ZONES) {
  const b = document.createElement('button');
  b.innerHTML = `<i style="background:${z.color};color:${z.color}"></i><div><b>${z.name}</b><small>${z.kicker}</small></div>`;
  b.onclick = () => travelTo(z.id);
  travelList.appendChild(b);
}
function toggleTravel() {
  const el = $('travel');
  state.menuOpen = el.classList.contains('hidden');
  el.classList.toggle('hidden', !state.menuOpen);
  if (state.menuOpen) closePanel();
}
$('btn-travel').onclick = toggleTravel;
function travelTo(id) {
  const z = world.zones.find((q) => q.id === id);
  const [dx, dz] = z.door;
  const len = Math.hypot(dx, dz) || 1;
  const out = id === 'plaza' ? [0, 26] : [dx - (dx / len) * 3.5, dz - (dz / len) * 3.5];
  state.pos.set(out[0], 0, out[1]);
  state.heading = id === 'plaza' ? Math.PI : Math.atan2(dx, dz);
  state.speed = 0;
  snapCamera();
  closeAll();
}

// résumé view
$('resume-body').innerHTML =
  `<div class="resume-section"><div class="kicker">Résumé</div><h2>${PROFILE.name}</h2><p class="lead">${PROFILE.headline}</p><p>${PROFILE.location} · ${PROFILE.experience}</p></div>` +
  ZONES.filter((z) => z.id !== 'plaza')
    .map((z) => `<section class="resume-section" style="--zone:${z.color}">${z.html}</section>`)
    .join('') +
  `<div class="resume-section"><div class="links">${PROFILE.links.map((l) => `<a href="${l.url}" target="_blank" rel="noopener">${l.label} ↗</a>`).join('')}</div></div>`;
const openResume = () => {
  $('resume').classList.remove('hidden');
  $('resume').scrollTop = 0;
};
$('btn-resume').onclick = openResume;
$('btn-resume-intro').onclick = openResume;

function toggleNight() {
  state.night = !state.night;
  $('btn-night').textContent = state.night ? 'Day' : 'Night';
  toast(state.night ? 'Night falls over Hyderabad' : 'Good morning');
}
$('btn-night').onclick = toggleNight;

$('prompt').onclick = () => interact();

/* ------------------------------ delivery game ---------------------------- */
function startOrder() {
  const choices = world.houses.filter((h) => Math.hypot(h.door[0] - state.pos.x, h.door[1] - state.pos.z) > 60);
  const house = choices[Math.floor(Math.random() * choices.length)];
  const dist = Math.hypot(house.door[0] - state.pos.x, house.door[1] - state.pos.z);
  const time = Math.round(18 + dist / 7);
  state.order = { house, time, left: time, dist };
  world.beacon.position.set(house.door[0], 0, house.door[1]);
  world.beacon.visible = true;
  $('delivery-name').textContent = house.name;
  $('delivery').classList.remove('hidden');
  toast(`New order: Hyderabadi biryani → <b>${house.name}</b>`);
  tone([520, 780], 0.09, 'triangle', 0.07);
}
function finishOrder(ok) {
  const o = state.order;
  state.order = null;
  world.beacon.visible = false;
  $('delivery').classList.add('hidden');
  if (ok) {
    const frac = o.left / o.time;
    const stars = frac > 0.5 ? 5 : frac > 0.3 ? 4 : frac > 0.15 ? 3 : 2;
    const pay = Math.round(25 + o.dist * 0.35 + frac * 20);
    state.orders++;
    state.earned += pay;
    state.ratings.push(stars);
    toast(`Delivered to ${o.house.name}! +₹${pay} · ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}`, 'good');
    tone([660, 880, 1320], 0.09, 'triangle', 0.08);
    setTimeout(() => toast('Head back to the Cloud Kitchen for another order'), 1200);
  } else {
    state.ratings.push(1);
    toast('The biryani went cold. Order cancelled, ₹0. Every delayed order costs the next three.', 'bad');
    tone([300, 200], 0.2, 'sawtooth', 0.05);
  }
  $('stat-orders').textContent = state.orders;
  $('stat-earned').textContent = `₹${state.earned}`;
  const avg = state.ratings.reduce((a, b) => a + b, 0) / state.ratings.length;
  $('stat-rating').textContent = `${avg.toFixed(1)}★`;
}

function interact() {
  if (state.panelOpen) return closePanel();
  if (state.nearZone) openPanel(state.nearZone);
}

/* ------------------------------- minimap -------------------------------- */
const mm = $('minimap');
const mctx = mm.getContext('2d');
const MM = 200;
const mScale = MM / 2 / (ISLAND_R + 12);
const base = document.createElement('canvas');
base.width = base.height = MM;
{
  const g = base.getContext('2d');
  g.translate(MM / 2, MM / 2);
  g.fillStyle = '#f0d9a4';
  g.beginPath();
  g.arc(0, 0, (ISLAND_R + 9) * mScale, 0, 7);
  g.fill();
  g.fillStyle = '#7dbb66';
  g.beginPath();
  g.arc(0, 0, ISLAND_R * mScale, 0, 7);
  g.fill();
  g.strokeStyle = '#4a4e5c';
  g.lineWidth = world.RING_W * mScale;
  g.beginPath();
  g.arc(0, 0, world.RING_R * mScale, 0, 7);
  g.stroke();
  g.lineWidth = 7 * mScale;
  for (const [ax, az, bx, bz] of world.spokeSegs) {
    g.beginPath();
    g.moveTo(ax * mScale, az * mScale);
    g.lineTo(bx * mScale, bz * mScale);
    g.stroke();
  }
  g.fillStyle = '#e8dfcf';
  g.beginPath();
  g.arc(0, 0, 16 * mScale, 0, 7);
  g.fill();
  for (const h of world.houses) {
    g.fillStyle = '#ffffffaa';
    g.fillRect(h.pos[0] * mScale - 2, h.pos[1] * mScale - 2, 4, 4);
  }
  for (const z of world.zones) {
    g.fillStyle = z.color;
    g.beginPath();
    g.arc(z.pos[0] * mScale, z.pos[1] * mScale, 6, 0, 7);
    g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = 1.5;
    g.stroke();
  }
}
function drawMinimap(t) {
  mctx.clearRect(0, 0, MM, MM);
  mctx.save();
  mctx.beginPath();
  mctx.arc(MM / 2, MM / 2, MM / 2, 0, 7);
  mctx.clip();
  mctx.fillStyle = state.dayness > 0.5 ? '#2f9bc4' : '#123a5e';
  mctx.fillRect(0, 0, MM, MM);
  mctx.drawImage(base, 0, 0);
  mctx.translate(MM / 2, MM / 2);
  if (state.order) {
    const [x, z] = state.order.house.door;
    mctx.fillStyle = '#ffaa33';
    mctx.beginPath();
    mctx.arc(x * mScale, z * mScale, 5 + Math.sin(t * 6) * 2, 0, 7);
    mctx.fill();
  }
  mctx.translate(state.pos.x * mScale, state.pos.z * mScale);
  mctx.rotate(-state.heading);
  mctx.fillStyle = '#fff';
  mctx.strokeStyle = '#ff5a36';
  mctx.lineWidth = 2;
  mctx.beginPath();
  mctx.moveTo(0, 8);
  mctx.lineTo(5, -5);
  mctx.lineTo(0, -2);
  mctx.lineTo(-5, -5);
  mctx.closePath();
  mctx.fill();
  mctx.stroke();
  mctx.restore();
}

/* ------------------------------- physics -------------------------------- */
const fwd = new THREE.Vector3();
let bumpCooldown = 0;
function updatePlayer(dt) {
  const inp = readInput();
  const max = inp.boost ? 34 : 22;
  if (inp.throttle > 0) state.speed += (state.speed < 0 ? 40 : 18) * inp.throttle * dt;
  else if (inp.throttle < 0) state.speed += (state.speed > 0 ? -40 : -12) * -inp.throttle * dt;
  else state.speed -= state.speed * Math.min(1, 1.6 * dt);
  if (inp.brake) state.speed -= state.speed * Math.min(1, 5 * dt);
  if (state.speed > max) state.speed -= Math.min(state.speed - max, 30 * dt);
  state.speed = Math.max(-9, state.speed);

  state.steer = THREE.MathUtils.lerp(state.steer, inp.steer, 1 - Math.exp(-8 * dt));
  const grip = THREE.MathUtils.clamp(Math.abs(state.speed) / 6, 0, 1) * (1 - Math.min(Math.abs(state.speed) / 80, 0.35));
  state.heading += state.steer * 2.2 * grip * Math.sign(state.speed) * dt;

  fwd.set(Math.sin(state.heading), 0, Math.cos(state.heading));
  state.pos.addScaledVector(fwd, state.speed * dt);

  bumpCooldown -= dt;
  for (const [cx, cz, r] of world.colliders) {
    const dx = state.pos.x - cx;
    const dz = state.pos.z - cz;
    const min = r + 0.9;
    const d2 = dx * dx + dz * dz;
    if (d2 < min * min) {
      const d = Math.sqrt(d2) || 0.001;
      state.pos.x = cx + (dx / d) * min;
      state.pos.z = cz + (dz / d) * min;
      const nx = dx / d;
      const nz = dz / d;
      if (fwd.x * nx + fwd.z * nz < -0.3) {
        if (Math.abs(state.speed) > 8 && bumpCooldown <= 0) {
          tone([140], 0.08, 'square', 0.05);
          bumpCooldown = 0.5;
        }
        state.speed *= 0.4;
      }
    }
  }
  const r = Math.hypot(state.pos.x, state.pos.z);
  const lim = ISLAND_R + 5;
  if (r > lim) {
    state.pos.x *= lim / r;
    state.pos.z *= lim / r;
    state.speed *= 0.5;
  }

  player.position.copy(state.pos);
  player.rotation.y = state.heading;
  lean.rotation.z = THREE.MathUtils.lerp(lean.rotation.z, -state.steer * grip * Math.min(Math.abs(state.speed) / 22, 1) * 0.45, 0.15);
  lean.position.y = Math.abs(state.speed) > 1 ? Math.sin(performance.now() * 0.03) * 0.015 : 0;
  for (const w of wheels) w.rotation.x += (state.speed * dt) / 0.38;
}

/* -------------------------------- camera -------------------------------- */
const camTarget = new THREE.Vector3();
const camLook = new THREE.Vector3();
function desiredCam(out, look) {
  fwd.set(Math.sin(state.heading), 0, Math.cos(state.heading));
  const dist = 10 + Math.abs(state.speed) * 0.12;
  out.copy(state.pos).addScaledVector(fwd, -dist);
  out.y = 6.2 + Math.abs(state.speed) * 0.05;
  look.copy(state.pos).addScaledVector(fwd, 5);
  look.y = 2;
}
function snapCamera() {
  desiredCam(camTarget, camLook);
  camera.position.copy(camTarget);
  camera.lookAt(camLook);
}
const lookCur = new THREE.Vector3();
function updateCamera(dt, t) {
  if (!state.started) {
    const a = t * 0.06;
    camera.position.set(Math.sin(a) * 175, 85, Math.cos(a) * 175);
    camera.lookAt(0, 0, 0);
    lookCur.set(0, 0, 0);
    return;
  }
  desiredCam(camTarget, camLook);
  const k = 1 - Math.exp(-4 * dt);
  camera.position.lerp(camTarget, k);
  lookCur.lerp(camLook, 1 - Math.exp(-8 * dt));
  camera.lookAt(lookCur);
  const fov = 60 + Math.max(0, Math.abs(state.speed) - 20) * 0.6;
  camera.fov = THREE.MathUtils.lerp(camera.fov, fov, 0.05);
  camera.updateProjectionMatrix();
}

/* -------------------------------- start --------------------------------- */
function start() {
  if (state.started) return;
  state.started = true;
  $('intro').classList.add('fade');
  document.body.classList.remove('intro');
  $('hud').classList.remove('hidden');
  if (isTouch) $('touch').classList.remove('hidden');
  // fly-in from the orbit camera
  desiredCam(camTarget, camLook);
  lookCur.set(0, 0, 0);
  setTimeout(() => toast('Ride to a glowing ring and press <b>E</b>'), 900);
  tone([440, 660, 880], 0.08, 'triangle', 0.06);
}
$('btn-start').onclick = start;
$('btn-start').disabled = false;
$('btn-start').textContent = 'Start exploring →';

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  labelRenderer.setSize(innerWidth, innerHeight);
});

/* --------------------------------- loop --------------------------------- */
const camFwd = new THREE.Vector3();
let last = performance.now();
let frame = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const t = now / 1000;
  frame++;

  updatePlayer(dt);
  updateCamera(dt, t);

  const target = state.night ? 0 : 1;
  if (Math.abs(state.dayness - target) > 0.001) {
    state.dayness += Math.sign(target - state.dayness) * Math.min(Math.abs(target - state.dayness), dt * 0.7);
    world.setDayness(state.dayness);
    bloom.strength = 0.35 + (1 - state.dayness) * 0.5;
  }
  world.update(t, dt, state.pos);

  // zone proximity
  let near = null;
  for (const z of world.zones) {
    if (Math.hypot(z.door[0] - state.pos.x, z.door[1] - state.pos.z) < 6.5) near = z;
  }
  if (near !== state.nearZone) {
    state.nearZone = near;
    const p = $('prompt');
    if (near && state.started) {
      p.innerHTML = `${isTouch ? 'Tap' : 'Press'} <b>E</b> · ${near.name}`;
      p.classList.remove('hidden');
    } else p.classList.add('hidden');
  }

  // label fading
  if (frame % 6 === 0) {
    for (const z of world.zones) {
      const d = state.started ? Math.hypot(z.pos[0] - state.pos.x, z.pos[1] - state.pos.z) : 120;
      z.el.style.opacity = d > 170 ? 0 : d > 110 ? (170 - d) / 60 : 1;
    }
  }

  // delivery
  if (state.order && state.started) {
    const o = state.order;
    if (!state.panelOpen && !state.menuOpen) o.left -= dt;
    const dx = o.house.door[0] - state.pos.x;
    const dz = o.house.door[1] - state.pos.z;
    const dist = Math.hypot(dx, dz);
    camera.getWorldDirection(camFwd);
    const ang = Math.atan2(dx, dz) - Math.atan2(camFwd.x, camFwd.z);
    $('delivery-arrow').style.transform = `rotate(${-ang}rad)`;
    const s = Math.max(0, Math.ceil(o.left));
    $('delivery-time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    $('delivery-dist').textContent = `${Math.round(dist)} m`;
    $('delivery').classList.toggle('urgent', o.left < 10);
    if (dist < 5) finishOrder(true);
    else if (o.left <= 0) finishOrder(false);
  }

  if (frame % 2 === 0) {
    drawMinimap(t);
    $('speed-val').textContent = Math.round(Math.abs(state.speed) * 3.2);
  }

  composer.render();
  labelRenderer.render(scene, camera);
}
requestAnimationFrame(loop);

window.__world = { state, world, camera };
