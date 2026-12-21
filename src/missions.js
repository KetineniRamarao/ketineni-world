import * as THREE from 'three';
import { BOOKS } from './content.js';

// Mission objects live in the 3D world. Each has: label (html), color, left/total (s), target [x,z],
// update(pos) -> null | result, timeout() -> result, dots() -> [[x,z,color]], dispose().
// result: { ok, rank, msg, card? }

const glowMat = (color, i = 1.6) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, flatShading: true });
const beamMat = (color) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });

export function createMissions({ scene, world, toast, tone }) {
  const zone = (id) => world.zones.find((z) => z.id === id);
  const dist = (a, p) => Math.hypot(a[0] - p.x, a[1] - p.z);

  function delivery(pos) {
    const choices = world.houses.filter((h) => dist(h.door, pos) > 60);
    const house = choices[Math.floor(Math.random() * choices.length)];
    const d = dist(house.door, pos);
    const time = Math.round(18 + d / 7);
    toast(`New order: Hyderabadi biryani → <b>${house.name}</b>`);
    return {
      id: 'kitchen',
      color: '#ffaa33',
      label: `Deliver to <b>${house.name}</b>`,
      left: time,
      total: time,
      target: house.door,
      update(p) {
        if (dist(house.door, p) > 5) return null;
        const frac = this.left / time;
        const stars = frac > 0.5 ? 5 : frac > 0.3 ? 4 : frac > 0.15 ? 3 : 2;
        const pay = Math.round(25 + d * 0.35 + frac * 20);
        return {
          ok: true,
          rank: stars === 5 ? 3 : stars === 4 ? 2 : 1,
          stars,
          pay,
          msg: `Delivered to ${house.name}! +₹${pay} · ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}`,
          next: 'Head back to the Cloud Kitchen for another order',
        };
      },
      timeout: () => ({ ok: false, stars: 1, msg: 'The biryani went cold. Order cancelled, ₹0. Every delayed order costs the next three.' }),
      dots: () => [[...house.door, '#ffaa33']],
      dispose() {},
    };
  }

  function trial() {
    const hub = zone('riders');
    const R = world.RING_R;
    const a0 = Math.atan2(hub.pos[1], hub.pos[0]);
    const s = Math.random() < 0.5 ? 1 : -1;
    const pts = [];
    pts.push({ p: [Math.cos(a0) * R, Math.sin(a0) * R], d: [-Math.cos(a0), -Math.sin(a0)] });
    for (let k = 1; k <= 8; k++) {
      const a = a0 + s * k * (Math.PI / 4);
      pts.push({ p: [Math.cos(a) * R, Math.sin(a) * R], d: [-Math.sin(a) * s, Math.cos(a) * s] });
    }
    pts.push({ p: hub.door, d: [Math.cos(a0), Math.sin(a0)] });
    const geo = new THREE.TorusGeometry(4.4, 0.32, 10, 40);
    const group = new THREE.Group();
    const gates = pts.map(({ p, d }, i) => {
      const g = new THREE.Mesh(geo, glowMat(i === pts.length - 1 ? '#ffd23d' : '#e23744', 1.2));
      g.position.set(p[0], 4.4, p[1]);
      g.rotation.y = Math.atan2(d[0], d[1]);
      group.add(g);
      return g;
    });
    scene.add(group);
    let next = 0;
    let elapsed = 0;
    const TOTAL = 45;
    const show = () =>
      gates.forEach((g, i) => {
        g.visible = i >= next && i <= next + 2;
        g.material.emissiveIntensity = i === next ? 2.2 : 0.5;
        g.scale.setScalar(i === next ? 1 : 0.85);
      });
    show();
    toast(`Rush hour! ${pts.length} gates ${s > 0 ? 'clockwise' : 'anticlockwise'} round the ring and back. Under <b>20s</b> for gold.`);
    return {
      id: 'riders',
      color: '#e23744',
      label: `Rush hour · gate <b>1/${pts.length}</b>`,
      left: TOTAL,
      total: TOTAL,
      target: pts[0].p,
      update(p) {
        elapsed = TOTAL - this.left;
        if (dist(pts[next].p, p) < 5.2) {
          next++;
          tone([500 + next * 60], 0.06, 'triangle', 0.06);
          if (next === pts.length) {
            const rank = elapsed <= 20 ? 3 : elapsed <= 28 ? 2 : 1;
            return {
              ok: true,
              rank,
              card: true,
              msg: `Ring road lapped in <b>${elapsed.toFixed(1)}s</b>. Real riders do this forty times a day, in traffic, for a few rupees a drop. That's the economics I went to learn.`,
            };
          }
          show();
          this.target = pts[next].p;
          this.label = `Rush hour · gate <b>${next + 1}/${pts.length}</b>`;
        }
        return null;
      },
      timeout: () => ({ ok: false, card: true, msg: `Out of time at gate ${next + 1}/${pts.length}. Peak hour is unforgiving.` }),
      dots: () => (next < pts.length ? [[...pts[next].p, '#e23744']] : []),
      dispose() {
        scene.remove(group);
        geo.dispose();
        gates.forEach((g) => g.material.dispose());
      },
    };
  }

  function books() {
    const COUNT = 6;
    const spots = [];
    const zs = world.zones.map((z) => z.pos);
    for (let tries = 0; spots.length < COUNT && tries < 5000; tries++) {
      const r = 20 + Math.sqrt(Math.random()) * 105;
      const a = Math.random() * Math.PI * 2;
      const p = [Math.cos(a) * r, Math.sin(a) * r];
      if (world.colliders.some(([x, z, cr]) => Math.hypot(p[0] - x, p[1] - z) < cr + 3)) continue;
      if (zs.some((z) => Math.hypot(p[0] - z[0], p[1] - z[1]) < 14)) continue;
      if (spots.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 30)) continue;
      spots.push(p);
    }
    const titles = [...BOOKS].sort(() => Math.random() - 0.5).slice(0, spots.length);
    const colors = ['#9b6bff', '#ff7a3d', '#3d8bff', '#2ec4a6', '#ff3d8b', '#ffd23d'];
    const group = new THREE.Group();
    const coverGeo = new THREE.BoxGeometry(1.5, 2, 0.4);
    const pageGeo = new THREE.BoxGeometry(1.35, 1.85, 0.42);
    const beamGeo = new THREE.CylinderGeometry(0.6, 0.6, 40, 12, 1, true);
    const pageM = new THREE.MeshStandardMaterial({ color: '#fff8e8', flatShading: true });
    const items = spots.map((p, i) => {
      const g = new THREE.Group();
      g.position.set(p[0], 2.4, p[1]);
      const book = new THREE.Group();
      book.add(new THREE.Mesh(coverGeo, glowMat(colors[i % colors.length], 0.9)));
      const pages = new THREE.Mesh(pageGeo, pageM);
      pages.position.x = 0.1;
      book.add(pages);
      book.scale.setScalar(1.3);
      g.add(book);
      const beam = new THREE.Mesh(beamGeo, beamMat('#b48cff'));
      beam.position.y = 18;
      g.add(beam);
      group.add(g);
      return { p, g, book, title: titles[i], got: false };
    });
    scene.add(group);
    const TOTAL = 120;
    let found = 0;
    const nearest = (pos) => items.filter((b) => !b.got).sort((a, b) => dist(a.p, pos) - dist(b.p, pos))[0];
    toast(`${items.length} books escaped the library. Find them all in <b>2 minutes</b>.`);
    return {
      id: 'library',
      color: '#b48cff',
      label: `The lost books · <b>0/${items.length}</b>`,
      left: TOTAL,
      total: TOTAL,
      target: items[0].p,
      update(p) {
        const t = performance.now() / 1000;
        for (const b of items) {
          if (b.got) continue;
          b.book.rotation.y = t * 1.5;
          b.book.position.y = Math.sin(t * 2 + b.p[0]) * 0.4;
          if (dist(b.p, p) < 4) {
            b.got = true;
            b.g.visible = false;
            found++;
            tone([660, 880, 1100], 0.06, 'triangle', 0.06);
            toast(`Found <b>${b.title}</b> · ${found}/${items.length}`, 'good');
            this.label = `The lost books · <b>${found}/${items.length}</b>`;
          }
        }
        if (found === items.length) {
          const s = TOTAL - this.left;
          const rank = s <= 60 ? 3 : s <= 90 ? 2 : 1;
          return {
            ok: true,
            rank,
            card: true,
            msg: `All ${items.length} books shelved in <b>${Math.round(s)}s</b>. The real library has ${BOOKS.length} of them at <a href="https://www.industriesofindia.com" target="_blank" rel="noopener">industriesofindia.com ↗</a>.`,
          };
        }
        this.target = nearest(p).p;
        return null;
      },
      timeout: () => ({ ok: false, card: true, msg: `Time's up with ${found}/${items.length} books found. The library closes at sunset.` }),
      dots: () => items.filter((b) => !b.got).map((b) => [...b.p, '#b48cff']),
      dispose() {
        scene.remove(group);
        [coverGeo, pageGeo, beamGeo].forEach((g) => g.dispose());
      },
    };
  }

  return { delivery, trial, books };
}
