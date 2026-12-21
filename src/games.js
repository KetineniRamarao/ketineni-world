// Overlay mini-games. Each game gets a ctx: { el, hud(html), done(rank, html), tone, every(ms, fn), after(ms, fn) }
// and may set ctx.onKey = (key, event) => {}. rank: 0 = failed, 1 bronze, 2 silver, 3 gold.

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;

/* -------------------------------- Plaza: trivia -------------------------------- */
const TRIVIA = [
  ['How did Ketineni research the unit economics of his cloud kitchen?', 'Rode as a delivery partner for Zomato, Swiggy & Uber', ['Bought a market research report', 'Ran a poll on Twitter', 'Hired a consulting firm']],
  ['On government contracts, he supported the deduplication of…', 'Indian electoral voter rolls', ['Railway timetables', 'Land records in Goa', 'Tax refunds']],
  ['Industries of India organises its studies by…', 'GICS sector → industry → sub-industry', ['Alphabetical order', 'Year of invention', 'Indian state']],
  ['At Fourth Partner Energy, most weeks he did the work of…', 'Five to eight people', ['Half a person', 'Exactly two people', 'An entire board']],
  ['Finish the line: "Speed is a feature. ___ is the strategy."', 'Density', ['Discounting', 'Funding', 'Branding']],
  ['Which stack did he use as a Marketing Analyst at TechIntelli?', 'Tableau, SQL and Salesforce', ['Photoshop and Premiere', 'AutoCAD and Revit', 'Only pen and paper']],
  ['Which of these jobs is NOT on his list?', 'Airline pilot', ['Laying carpet', 'Driving cold chain', 'Delivering biryani']],
  ['Where is Ketineni based?', 'Greater Hyderabad', ['Mumbai', 'Bengaluru', 'Kolkata']],
  ['Clippo, one of his GitHub builds, is…', 'A broadcast-to-Shorts video engine', ['A paperclip assistant', 'A recipe app', 'A crypto wallet']],
  ['In government work, he presented to…', 'Principal Secretaries', ['The Supreme Court', 'A Bollywood studio', 'The IPL auction']],
  ['"Most challenges in business aren\'t technical, they\'re…"', 'Structural', ['Financial', 'Political', 'Imaginary']],
  ['Why does he take on new roles?', 'To understand how a system works from the inside', ['For the job title', 'For the free snacks', 'To avoid meetings']],
];

function trivia(ctx) {
  const qs = shuffle(TRIVIA.slice()).slice(0, 8);
  let i = 0;
  let score = 0;
  let left = 0;
  let locked = false;
  const show = () => {
    if (i >= qs.length) {
      const rank = score >= 8 ? 3 : score >= 6 ? 2 : score >= 4 ? 1 : 0;
      return ctx.done(rank, `<b>${score}/8</b> correct. ${rank === 3 ? 'You know me better than my LinkedIn does.' : rank ? 'Not bad. Explore the island and try again.' : 'Ride around the island, open a few buildings, then come back.'}`);
    }
    const [q, a, wrong] = qs[i];
    const opts = shuffle([a, ...wrong]);
    left = 12;
    locked = false;
    ctx.el.innerHTML = `<div class="g-progress">${qs.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'cur' : ''}"></i>`).join('')}</div>
      <h3 class="g-q">${q}</h3><div class="g-opts">${opts.map((o, k) => `<button data-k="${k}"><kbd>${k + 1}</kbd>${o}</button>`).join('')}</div>
      <div class="g-bar"><i id="g-qbar"></i></div>`;
    const btns = [...ctx.el.querySelectorAll('.g-opts button')];
    const choose = (k) => {
      if (locked) return;
      locked = true;
      const ok = opts[k] === a;
      if (ok) score++;
      btns.forEach((b, j) => b.classList.add(opts[j] === a ? 'right' : j === k ? 'wrong' : 'dim'));
      ctx.tone(ok ? [660, 990] : [220, 160], 0.09, ok ? 'triangle' : 'sawtooth', 0.06);
      ctx.after(ok ? 700 : 1300, () => {
        i++;
        show();
      });
    };
    btns.forEach((b, k) => (b.onclick = () => choose(k)));
    ctx.onKey = (key) => {
      const n = Number(key);
      if (n >= 1 && n <= 4) choose(n - 1);
    };
    ctx.choose = choose;
    ctx.hud(`<span>Question <b>${i + 1}/8</b></span><span>Score <b>${score}</b></span>`);
  };
  ctx.every(100, () => {
    if (locked || i >= qs.length) return;
    left -= 0.1;
    const bar = document.getElementById('g-qbar');
    if (bar) bar.style.width = `${Math.max(0, left / 12) * 100}%`;
    if (left <= 0) ctx.choose(-1);
  });
  show();
}

/* --------------------------- Secretariat: voter roll --------------------------- */
const FIRST = ['Srinivas', 'Lakshmi', 'Venkatesh', 'Mohammed Irfan', 'Ramesh', 'Padmavathi', 'Anjali', 'Suresh', 'Kavitha', 'Raghav', 'Sai Kiran', 'Swapna', 'Narasimha', 'Bhavani', 'Ravi Teja', 'Sunitha', 'Prasad', 'Fatima', 'Harish', 'Madhavi', 'Naveen', 'Sravani', 'Gopal', 'Yamini'];
const LAST = ['Reddy', 'Rao', 'Goud', 'Naidu', 'Sharma', 'Khan', 'Varma', 'Chowdary', 'Yadav', 'Shaik'];
const SPELL = {
  Srinivas: 'Sreenivas', Lakshmi: 'Laxmi', Venkatesh: 'Venkatesh', 'Mohammed Irfan': 'Mohd. Irfan', Padmavathi: 'Padmavati', 'Sai Kiran': 'Saikiran',
  'Ravi Teja': 'Raviteja', Kavitha: 'Kavita', Sunitha: 'Sunita', Narasimha: 'Narsimha', Bhavani: 'Bhavanee', Swapna: 'Swapana', Prasad: 'Prasadh',
  Madhavi: 'Madavi', Raghav: 'Raghava', Anjali: 'Anjalee', Ramesh: 'Rameshh', Suresh: 'Sures', Fatima: 'Fathima', Harish: 'Hareesh', Naveen: 'Navin',
  Sravani: 'Shravani', Gopal: 'Gopaal', Yamini: 'Yaamini', Reddy: 'Reddi', Goud: 'Gowd', Chowdary: 'Choudary', Shaik: 'Sheikh', Naidu: 'Naidoo', Varma: 'Verma',
};
const epic = () => `TSX${rint(1000000, 9999999)}`;

function voterRoll(ctx) {
  let left = 90;
  let round = 0;
  let found = 0;
  let mistakes = 0;
  let rows = [];
  let busy = false;
  const deal = () => {
    busy = false;
    const people = [];
    const used = new Set();
    while (people.length < 8) {
      const f = pick(FIRST);
      const l = pick(LAST);
      if (used.has(f)) continue;
      used.add(f);
      people.push({ f, l, rel: `${pick(FIRST.filter((x) => x !== f))} ${l}`, age: rint(19, 78), house: `${rint(1, 16)}-${rint(1, 9)}-${rint(10, 480)}`, epic: epic(), pair: -1 });
    }
    rows = people.map((p) => ({ ...p }));
    shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 3).forEach((idx, k) => {
      const p = people[idx];
      const v = { ...p, epic: epic(), pair: k };
      rows[idx].pair = k;
      const mode = rint(0, 2);
      if (mode === 0 && SPELL[p.f]) v.f = SPELL[p.f];
      else if (mode === 1 && SPELL[p.l]) v.l = SPELL[p.l];
      else v.age = p.age + 1;
      rows.push(v);
    });
    // a namesake: same name, different person. Not a duplicate.
    const twin = pick(people.filter((p) => p.pair < 0));
    rows.push({ ...twin, rel: `${pick(FIRST.filter((x) => x !== twin.f && !twin.rel.includes(x)))} ${pick(LAST)}`, age: twin.age > 45 ? twin.age - rint(12, 25) : twin.age + rint(12, 25), house: `${rint(1, 16)}-${rint(1, 9)}-${rint(10, 480)}`, epic: epic(), pair: -1 });
    shuffle(rows);
    found = 0;
    render();
  };
  const render = () => {
    ctx.el.innerHTML = `<p class="g-help">Round ${round + 1}/3. Three people appear twice on this roll under different EPIC numbers. Click a duplicate entry to merge it. Watch out: same name doesn't always mean same person. Wrong merges cost 4 seconds.</p>
      <div class="roll"><div class="roll-h"><span>Name</span><span>Father / husband</span><span>Age</span><span>House no.</span><span>EPIC</span></div>
      ${rows.map((r, k) => `<button class="roll-r ${r.merged ? 'merged' : ''}" data-k="${k}"><span><b>${r.f} ${r.l}</b></span><span>${r.rel}</span><span>${r.age}</span><span>${r.house}</span><span class="mono">${r.epic}</span></button>`).join('')}</div>`;
    ctx.el.querySelectorAll('.roll-r').forEach((b) => (b.onclick = () => click(Number(b.dataset.k), b)));
    hud();
  };
  const hud = () => ctx.hud(`<span>Round <b>${round + 1}/3</b></span><span>Merged <b>${found}/3</b></span><span class="${left < 15 ? 'warn' : ''}">Time <b>${fmt(left)}</b></span>`);
  const click = (k, el) => {
    const r = rows[k];
    if (r.merged || busy) return;
    if (r.pair >= 0) {
      rows.forEach((x) => x.pair === r.pair && (x.merged = true));
      found++;
      ctx.tone([700, 1050], 0.07, 'triangle', 0.06);
      if (found === 3) {
        round++;
        if (round === 3) {
          const rank = left >= 40 && mistakes <= 1 ? 3 : left >= 15 ? 2 : 1;
          return ctx.done(rank, `Three rolls cleaned with <b>${fmt(left)}</b> to spare and ${mistakes} wrong merge${mistakes === 1 ? '' : 's'}. On a real roll, a duplicate isn't a bug ticket. It's a vote.`);
        }
        busy = true;
        render();
        return ctx.after(500, deal);
      }
      render();
    } else {
      mistakes++;
      left -= 4;
      el.classList.add('shake');
      ctx.tone([200, 150], 0.1, 'sawtooth', 0.05);
      ctx.after(400, () => el.classList.remove('shake'));
      hud();
    }
  };
  ctx.every(250, () => {
    left -= 0.25;
    if (left <= 0) return ctx.done(0, 'The polling deadline passed with duplicates still on the roll.');
    hud();
  });
  deal();
}

/* ----------------------------- Data Tower: anomaly ----------------------------- */
const SERIES = [
  ['Daily orders · Madhapur kitchen', 220, 'orders'],
  ['Average order value', 340, '₹'],
  ['Salesforce leads per day', 60, 'leads'],
  ['Avg delivery time', 32, 'min'],
  ['Website sessions (Tableau extract)', 1800, 'sessions'],
  ['Ad spend ROI', 4.2, 'x'],
];

function anomaly(ctx) {
  let left = 60;
  let round = 0;
  let mistakes = 0;
  let data;
  let bad;
  let solved = false;
  const W = 640;
  const H = 250;
  const P = 30;
  const N = 28;
  const deal = () => {
    solved = false;
    const [title, base, unit] = SERIES[round];
    const sd = base * 0.035;
    const amp = base * 0.12;
    const trend = (Math.random() - 0.4) * base * 0.006;
    const mags = [9, 7.5, 6.5, 5.5, 5, 4.5];
    bad = rint(3, N - 3);
    data = Array.from({ length: N }, (_, i) => {
      const weekday = i % 7;
      let v = base + trend * i + (weekday >= 5 ? amp : weekday === 0 ? -amp * 0.3 : 0) + (Math.random() - 0.5) * 2 * sd;
      if (i === bad) v += (Math.random() < 0.5 ? -1 : 1) * sd * mags[round];
      return v;
    });
    const min = Math.min(...data);
    const max = Math.max(...data);
    const x = (i) => P + (i / (N - 1)) * (W - 2 * P);
    const y = (v) => H - P - ((v - min) / (max - min || 1)) * (H - 2 * P);
    const path = data.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
    const colW = (W - 2 * P) / (N - 1);
    ctx.el.innerHTML = `<p class="g-help">Round ${round + 1}/6. Four weeks of data with a weekend rhythm. One day is wrong. Click the anomaly. Weekends are supposed to be busy; the odd one out is whatever breaks the pattern.</p>
      <div class="chart"><div class="chart-t">${title} <small>${unit}</small></div>
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        ${Array.from({ length: 4 }, (_, k) => `<line x1="${P}" x2="${W - P}" y1="${P + (k * (H - 2 * P)) / 3}" y2="${P + (k * (H - 2 * P)) / 3}" class="grid"/>`).join('')}
        ${data.map((_, i) => (i % 7 >= 5 ? `<rect x="${x(i) - colW / 2}" y="${P - 8}" width="${colW}" height="${H - 2 * P + 16}" class="wkend"/>` : '')).join('')}
        <path d="${path}" class="line"/>
        ${data.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4.5" class="pt" data-i="${i}"/>`).join('')}
        ${data.map((_, i) => `<rect x="${x(i) - colW / 2}" y="0" width="${colW}" height="${H}" class="hit" data-i="${i}"/>`).join('')}
      </svg><div class="chart-x"><span>Week 1</span><span>Week 2</span><span>Week 3</span><span>Week 4</span></div></div>`;
    const pts = ctx.el.querySelectorAll('.pt');
    ctx.el.querySelectorAll('.hit').forEach((h) => {
      const i = Number(h.dataset.i);
      h.onmouseenter = () => pts[i].classList.add('hover');
      h.onmouseleave = () => pts[i].classList.remove('hover');
      h.onclick = () => click(i, pts[i]);
    });
    hud();
  };
  const hud = () => ctx.hud(`<span>Chart <b>${round + 1}/6</b></span><span>Misses <b>${mistakes}</b></span><span class="${left < 12 ? 'warn' : ''}">Time <b>${fmt(left)}</b></span>`);
  const click = (i, pt) => {
    if (solved) return;
    if (i === bad) {
      solved = true;
      pt.classList.add('found');
      ctx.tone([600, 900, 1200], 0.06, 'triangle', 0.06);
      round++;
      if (round === SERIES.length) {
        const rank = mistakes === 0 && left >= 20 ? 3 : mistakes <= 2 ? 2 : 1;
        return ctx.after(600, () => ctx.done(rank, `All six anomalies caught with ${mistakes} miss${mistakes === 1 ? '' : 'es'} and <b>${fmt(left)}</b> left. Data is only useful when it's wired into the decision.`));
      }
      ctx.after(650, deal);
    } else {
      mistakes++;
      left -= 5;
      pt.classList.add('miss');
      ctx.tone([200, 150], 0.1, 'sawtooth', 0.05);
      hud();
    }
  };
  ctx.every(250, () => {
    if (solved) return;
    left -= 0.25;
    if (left <= 0) return ctx.done(0, 'The quarterly review started before the numbers were cleaned.');
    hud();
  });
  deal();
}

/* ------------------------------ Solar Field: panels ----------------------------- */
function solar(ctx) {
  const LEVELS = [
    [3, 2],
    [3, 3],
    [4, 4],
  ];
  let lvl = 0;
  let moves = 0;
  let par = 0;
  let totalMoves = 0;
  let totalPar = 0;
  let rot;
  let deg;
  let n;
  let t0 = performance.now();
  const neighbors = (i) => {
    const r = Math.floor(i / n);
    const c = i % n;
    const out = [i];
    if (r > 0) out.push(i - n);
    if (r < n - 1) out.push(i + n);
    if (c > 0) out.push(i - 1);
    if (c < n - 1) out.push(i + 1);
    return out;
  };
  const deal = () => {
    const [size, clicks] = LEVELS[lvl];
    n = size;
    rot = new Array(n * n).fill(0);
    let tries = 0;
    do {
      rot.fill(0);
      const cells = shuffle([...Array(n * n).keys()]).slice(0, clicks);
      for (const c of cells) for (const j of neighbors(c)) rot[j] = (rot[j] + 1) % 4;
    } while (rot.every((r) => r === 0) && ++tries < 20);
    deg = rot.map((r) => r * 90);
    par = clicks;
    moves = 0;
    render();
  };
  const render = () => {
    const aligned = rot.filter((r) => r === 0).length;
    ctx.el.innerHTML = `<p class="g-help">Field ${lvl + 1}/3. The panels are wired in groups: turning one also turns its neighbours (up, down, left, right) by 90°. Point every panel at the sun.</p>
      <div class="solar"><div class="sun"></div>
      <div class="meter"><i style="width:${(aligned / rot.length) * 100}%"></i><span>${Math.round((aligned / rot.length) * 100)}% output</span></div>
      <div class="panels" style="grid-template-columns:repeat(${n},1fr)">${rot.map((r, i) => `<button class="pnl ${r === 0 ? 'on' : ''}" data-i="${i}"><i style="transform:rotate(${deg[i]}deg)"></i></button>`).join('')}</div></div>`;
    ctx.el.querySelectorAll('.pnl').forEach((b) => (b.onclick = () => click(Number(b.dataset.i))));
    hud();
  };
  const hud = () => ctx.hud(`<span>Field <b>${lvl + 1}/3</b></span><span>Moves <b>${moves}</b> <small>par ${par}</small></span><span>Time <b>${fmt((performance.now() - t0) / 1000)}</b></span>`);
  const click = (i) => {
    for (const j of neighbors(i)) {
      rot[j] = (rot[j] + 3) % 4;
      deg[j] -= 90;
    }
    moves++;
    ctx.tone([440 + rot.filter((r) => r === 0).length * 40], 0.05, 'sine', 0.05);
    const btns = ctx.el.querySelectorAll('.pnl');
    btns.forEach((b, j) => {
      b.classList.toggle('on', rot[j] === 0);
      b.firstChild.style.transform = `rotate(${deg[j]}deg)`;
    });
    const aligned = rot.filter((r) => r === 0).length;
    const m = ctx.el.querySelector('.meter');
    m.firstElementChild.style.width = `${(aligned / rot.length) * 100}%`;
    m.lastElementChild.textContent = `${Math.round((aligned / rot.length) * 100)}% output`;
    hud();
    if (aligned === rot.length) {
      totalMoves += moves;
      totalPar += par;
      ctx.tone([523, 659, 784, 1047], 0.08, 'triangle', 0.07);
      lvl++;
      if (lvl === LEVELS.length) {
        const extra = totalMoves - totalPar;
        const rank = extra <= 2 ? 3 : extra <= 10 ? 2 : 1;
        return ctx.after(700, () => ctx.done(rank, `Full output on all three fields in <b>${totalMoves}</b> moves (par ${totalPar}). Renewable energy is mostly plumbing: get the wiring right and the sun does the rest.`));
      }
      ctx.el.querySelector('.solar').classList.add('win');
      ctx.after(800, deal);
    }
  };
  ctx.every(500, hud);
  deal();
}

/* ------------------------------ Garage: memory ------------------------------ */
const PROJECTS = [
  ['Clippo', '▶', '#ff5a36', 'Broadcast video in, viral 9:16 Shorts out. GPU NVENC.'],
  ['omni-file-studio', '{ }', '#3d8bff', 'One studio for every file format.'],
  ['Font-Forge', 'Aa', '#9b6bff', 'Font tooling.'],
  ['On-The-Clock', '◷', '#2ec4a6', 'Time tracking.'],
  ['CalC', '÷', '#ffd23d', 'A calculator, done properly.'],
  ["Ketineni's World", '◆', '#ff3d8b', "The island you're standing on."],
];
function memory(ctx) {
  const cards = shuffle([...PROJECTS, ...PROJECTS].map((p, i) => ({ p, id: i })));
  let open = [];
  let moves = 0;
  let pairs = 0;
  let busy = false;
  const t0 = performance.now();
  ctx.el.innerHTML = `<p class="g-help">Flip two cards at a time and match my GitHub builds.</p><div class="mem">${cards
    .map((c, i) => `<button class="mc" data-i="${i}"><div class="mc-in"><div class="mc-b">K</div><div class="mc-f" style="--c:${c.p[2]}"><i>${c.p[1]}</i><b>${c.p[0]}</b></div></div></button>`)
    .join('')}</div><div class="mem-note" id="mem-note">&nbsp;</div>`;
  const els = [...ctx.el.querySelectorAll('.mc')];
  const hud = () => ctx.hud(`<span>Pairs <b>${pairs}/6</b></span><span>Moves <b>${moves}</b></span><span>Time <b>${fmt((performance.now() - t0) / 1000)}</b></span>`);
  els.forEach((el, i) => {
    el.onclick = () => {
      if (busy || el.classList.contains('up') || el.classList.contains('got')) return;
      el.classList.add('up');
      ctx.tone([520], 0.04, 'sine', 0.04);
      open.push(i);
      if (open.length < 2) return;
      moves++;
      const [a, b] = open;
      open = [];
      if (cards[a].p === cards[b].p) {
        pairs++;
        els[a].classList.add('got');
        els[b].classList.add('got');
        document.getElementById('mem-note').innerHTML = `<b>${cards[a].p[0]}</b> · ${cards[a].p[3]}`;
        ctx.tone([660, 990], 0.07, 'triangle', 0.06);
        if (pairs === 6) {
          const rank = moves <= 9 ? 3 : moves <= 13 ? 2 : 1;
          ctx.after(700, () => ctx.done(rank, `All six builds matched in <b>${moves}</b> moves. The real ones are on <a href="https://github.com/KetineniRamarao" target="_blank" rel="noopener">GitHub ↗</a>.`));
        }
      } else {
        busy = true;
        ctx.after(750, () => {
          els[a].classList.remove('up');
          els[b].classList.remove('up');
          busy = false;
        });
      }
      hud();
    };
  });
  ctx.every(500, hud);
  hud();
}

/* -------------------------- Where It Started: carpet -------------------------- */
function makeCarpetLevel(n, holes) {
  const N = n * n;
  const nb = (i) => {
    const r = Math.floor(i / n);
    const c = i % n;
    const o = [];
    if (r > 0) o.push(i - n);
    if (r < n - 1) o.push(i + n);
    if (c > 0) o.push(i - 1);
    if (c < n - 1) o.push(i + 1);
    return o;
  };
  for (let attempt = 0; attempt < 400; attempt++) {
    const start = pick([0, n - 1, N - n, N - 1, Math.floor(n / 2), N - 1 - Math.floor(n / 2)]);
    const blocked = new Set(shuffle([...Array(N).keys()].filter((i) => i !== start)).slice(0, holes));
    const free = N - holes;
    const seen = new Uint8Array(N);
    blocked.forEach((b) => (seen[b] = 1));
    const path = [start];
    seen[start] = 1;
    let steps = 0;
    const deg = (i) => nb(i).filter((j) => !seen[j]).length;
    const dfs = (cur) => {
      if (path.length === free) return true;
      if (++steps > 6000) return false;
      const opts = nb(cur).filter((j) => !seen[j]).sort((a, b) => deg(a) - deg(b) || Math.random() - 0.5);
      for (const j of opts) {
        seen[j] = 1;
        path.push(j);
        if (dfs(j)) return true;
        path.pop();
        seen[j] = 0;
      }
      return false;
    };
    if (dfs(start)) return { n, start, blocked };
  }
  return { n, start: 0, blocked: new Set() };
}

function carpet(ctx) {
  const LV = [
    [5, 3],
    [6, 4],
    [7, 6],
  ];
  const FURN = ['sofa', 'table', 'plant', 'chair', 'tv', 'lamp'];
  let lvl = 0;
  let L;
  let path;
  let undos = 0;
  const t0 = performance.now();
  const deal = () => {
    L = makeCarpetLevel(...LV[lvl]);
    path = [L.start];
    render();
  };
  const render = () => {
    const { n, blocked } = L;
    const onPath = new Map(path.map((p, k) => [p, k]));
    const head = path[path.length - 1];
    let fi = 0;
    ctx.el.innerHTML = `<p class="g-help">Room ${lvl + 1}/3. Roll the carpet from the door in one continuous strip so it covers every bit of floor. Arrow keys or click the next tile. Click back along the strip (or press Backspace) to roll it back.</p>
      <div class="room" style="grid-template-columns:repeat(${n},1fr)">${[...Array(n * n).keys()]
        .map((i) => {
          if (blocked.has(i)) return `<div class="tile furn"><span>${FURN[fi++ % FURN.length]}</span></div>`;
          const k = onPath.get(i);
          const cls = k === undefined ? '' : i === head ? 'carpet head' : 'carpet';
          const door = i === L.start ? '<em>door</em>' : '';
          return `<button class="tile ${cls}" data-i="${i}" style="${k !== undefined ? `--k:${k}` : ''}">${door}</button>`;
        })
        .join('')}</div>`;
    ctx.el.querySelectorAll('.tile[data-i]').forEach((b) => (b.onclick = () => clickTile(Number(b.dataset.i))));
    hud();
  };
  const hud = () => ctx.hud(`<span>Room <b>${lvl + 1}/3</b></span><span>Covered <b>${path.length}/${L.n * L.n - L.blocked.size}</b></span><span>Time <b>${fmt((performance.now() - t0) / 1000)}</b></span>`);
  const adj = (a, b) => {
    const n = L.n;
    return (Math.abs(a - b) === n) || (Math.abs(a - b) === 1 && Math.floor(a / n) === Math.floor(b / n));
  };
  const step = (j) => {
    const head = path[path.length - 1];
    if (j < 0 || j >= L.n * L.n || L.blocked.has(j) || !adj(head, j)) return;
    if (path.includes(j)) {
      if (path.length > 1 && path[path.length - 2] === j) back();
      return;
    }
    path.push(j);
    ctx.tone([300 + path.length * 12], 0.04, 'sine', 0.04);
    render();
    if (path.length === L.n * L.n - L.blocked.size) {
      ctx.tone([523, 659, 784, 1047], 0.08, 'triangle', 0.07);
      lvl++;
      if (lvl === LV.length) {
        const s = (performance.now() - t0) / 1000;
        const rank = s <= 75 ? 3 : s <= 150 ? 2 : 1;
        return ctx.after(600, () => ctx.done(rank, `Three rooms carpeted in <b>${fmt(s)}</b> with ${undos} roll-back${undos === 1 ? '' : 's'}. Physical work teaches you to plan the whole job before the first cut.`));
      }
      ctx.after(700, deal);
    }
  };
  const back = () => {
    if (path.length > 1) {
      path.pop();
      undos++;
      render();
    }
  };
  const clickTile = (i) => {
    const k = path.indexOf(i);
    if (k >= 0 && k < path.length - 1) {
      undos++;
      path = path.slice(0, k + 1);
      return render();
    }
    step(i);
  };
  ctx.onKey = (key) => {
    const head = path[path.length - 1];
    const n = L.n;
    if (key === 'arrowup' || key === 'w') step(head - n);
    else if (key === 'arrowdown' || key === 's') step(head + n);
    else if (key === 'arrowleft' || key === 'a') step(head % n ? head - 1 : -1);
    else if (key === 'arrowright' || key === 'd') step((head + 1) % n ? head + 1 : -1);
    else if (key === 'backspace' || key === 'z') back();
  };
  ctx.every(500, hud);
  deal();
}

export const OVERLAY_GAMES = {
  plaza: { title: 'How well do you know Ketineni?', blurb: 'Eight quick questions about the man who owns this island.', run: trivia },
  gov: { title: 'Clean the Voter Roll', blurb: 'Spot the duplicate voter entries before the polling deadline.', run: voterRoll },
  data: { title: 'Find the Anomaly', blurb: 'Six dashboards, six bad data points. Click the one that breaks the pattern.', run: anomaly },
  solar: { title: 'Chase the Sun', blurb: 'Rotate the linked panels until the whole field faces the sun.', run: solar },
  garage: { title: 'Repo Memory', blurb: 'Match the pairs of my GitHub builds in as few moves as you can.', run: memory },
  origins: { title: 'Lay the Carpet', blurb: 'Cover every tile of floor in one continuous roll. Three rooms.', run: carpet },
};
