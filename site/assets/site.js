/* Happy Rooster preview — all pages. Data is a read-only snapshot of the live store. */
(() => {
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = c => "$" + (c / 100).toFixed(2);
const FREE_SHIP = 20000;
const MENU = [
  ["womens-apparel","Women"],["mens-apparel","Men"],["kids-apparel","Kids"],["hats","Hats"],
  ["robert-j-clancey-hawaiian-wear","Hawaiian"],["resort-wear","Resort"],["misc-gifts","Gifts"],["combo-caps-t-shirt","Combo deals"]];
const BLURB = {
  "womens-apparel":"Soft tees, tanks, dri-fit and sweatshirts with island designs.",
  "mens-apparel":"Tees, polos, tanks and sweatshirts made for Key West days and nights.",
  "kids-apparel":"Tees, dresses, sweatshirts and hats for the little roosters.",
  "hats":"Trucker caps, snapbacks and dad hats with Key West patches.",
  "robert-j-clancey-hawaiian-wear":"Robert J. Clancey Hawaiian shirts and dresses for the whole family.",
  "resort-wear":"Easy, breezy resort pieces for vacation and beyond.",
  "misc-gifts":"Metal roosters, drinkware, beach signs, ornaments and flags to take the island home.",
  "combo-caps-t-shirt":"Bundle a cap and a tee and save."};

const TILE = {"womens-apparel":/women|ladies/i,"mens-apparel":/men|polo/i,"kids-apparel":/kid|youth|toddler/i,"hats":/hat|cap|trucker|snapback/i,
  "robert-j-clancey-hawaiian-wear":/aloha|hawaii|camp shirt/i,"misc-gifts":/rooster/i};
let DB = null;
async function data() {
  if (DB) return DB;
  const [p, c] = await Promise.all([fetch("data/products.json").then(r => r.json()), fetch("data/categories.json").then(r => r.json())]);
  const bySlug = Object.fromEntries(c.map(x => [x.slug, x]));
  const byId = Object.fromEntries(c.map(x => [x.id, x]));
  const kids = id => c.filter(x => x.parent === id);
  const tree = id => [id, ...kids(id).flatMap(k => tree(k.id))];
  // Store data quirk: general kids tees are filed under Hawaiian Wear > Kids, so that tree only
  // counts products tagged "Hawaiian Wear" directly.
  const STRICT = new Set(["robert-j-clancey-hawaiian-wear"]);
  const root = c => { while (c && byId[c.parent]) c = byId[c.parent]; return c; };
  const inCat = slug => {
    const cat = bySlug[slug]; if (!cat) return []; const ids = new Set(tree(cat.id));
    const r = root(cat);
    return p.filter(x => x.cats.some(i => ids.has(i)) && (!STRICT.has(r.slug) || x.cats.includes(r.id)));
  };
  return DB = {p, c, bySlug, byId, kids, inCat, prod: Object.fromEntries(p.map(x => [x.slug, x])), pid: Object.fromEntries(p.map(x => [x.id, x]))};
}

/* ---------- images ---------- */
function img(p, i = 0, eager = false, sizes = "(min-width:1000px) 25vw, 50vw") {
  const im = p.imgs[i];
  if (!im) return `<div style="aspect-ratio:1;background:#F3F4F6"></div>`;
  const alt = esc(im.alt || p.name);
  return `<img src="${im.b}-400.webp" srcset="${im.b}-400.webp 400w, ${im.b}-800.webp 800w" sizes="${sizes}" width="400" height="400" alt="${alt}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
function priceHtml(p) {
  if (p.min && p.max && p.min !== p.max) return `${money(p.min)} – ${money(p.max)}`;
  if (p.sale && p.reg > p.price) return `<span class="sale">${money(p.price)}</span><span class="price-old">${money(p.reg)}</span>`;
  return money(p.price || p.min || 0);
}
function card(p, eager) {
  const url = `product.html?p=${encodeURIComponent(p.slug)}`;
  const btn = !p.stock ? `<button class="btn sec sm block" disabled>Sold out</button>`
    : p.opts ? `<a class="btn sec sm block" href="${url}">Choose options</a>`
    : `<button class="btn sm block" data-add="${p.id}">Add to cart</button>`;
  return `<article class="card">${p.sale ? '<span class="tag">Sale</span>' : ""}
    <a class="ph" href="${url}" tabindex="-1" aria-hidden="true">${img(p, 0, eager)}</a>
    <h3><a href="${url}">${esc(p.name)}</a></h3><div class="pr">${priceHtml(p)}</div>${btn}</article>`;
}

/* ---------- cart (preview only, stored in this browser) ---------- */
const cart = {
  get() { try { return JSON.parse(localStorage.getItem("hr_cart")) || []; } catch { return []; } },
  set(v) { try { localStorage.setItem("hr_cart", JSON.stringify(v)); } catch {} badge(); },
  add(id, qty = 1, opts = {}) {
    const k = id + "|" + JSON.stringify(opts); const v = cart.get(); const l = v.find(x => x.k === k);
    l ? l.qty += qty : v.push({k, id, qty, opts}); cart.set(v);
  },
  count() { return cart.get().reduce((a, x) => a + x.qty, 0); }
};
function badge() { $$(".badge").forEach(b => b.textContent = cart.count() || ""); }
let toastT;
function toast(msg) {
  let t = $(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.innerHTML = `${esc(msg)} <a href="cart.html">View cart</a>`;
  t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 3000);
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-add]"); if (!b) return;
  const {pid} = await data(); const p = pid[b.dataset.add]; cart.add(p.id); toast(`Added: ${p.name}`);
});

/* ---------- header behaviour ---------- */
function header() {
  badge();
  const sb = $(".searchbar");
  $(".search-btn")?.addEventListener("click", () => { sb.classList.toggle("open"); if (sb.classList.contains("open")) $("input", sb).focus(); });
  const dr = $(".drawer");
  const close = () => { dr.classList.remove("open"); document.body.style.overflow = ""; };
  $(".menu-btn")?.addEventListener("click", async () => {
    dr.classList.add("open"); document.body.style.overflow = "hidden";
    const {bySlug, kids} = await data();
    $(".drawer .cats").innerHTML = MENU.filter(([s]) => bySlug[s]).map(([s, n]) =>
      `<a href="shop.html?c=${s}"><b>${n}</b></a><div class="sub">${kids(bySlug[s].id).map(k => `<a href="shop.html?c=${k.slug}">${esc(k.name)}</a>`).join("")}</div>`).join("");
    $(".drawer .close").focus();
  });
  dr?.addEventListener("click", e => { if (e.target.matches(".scrim,.close,.close *")) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
}


function meta(title, desc) {
  document.title = title;
  let m = $('meta[name="description"]'); if (!m) { m = document.createElement("meta"); m.name = "description"; document.head.append(m); }
  if (desc) m.content = desc.slice(0, 155);
}
function ld(obj) { const sc = document.createElement("script"); sc.type = "application/ld+json"; sc.textContent = JSON.stringify(obj); document.head.append(sc); }

/* ---------- walking rooster ----------
   A small motion engine: every body part is posed from JS each frame. Behaviours (walk, stand,
   peck, scratch, look around, ruffle, stretch) are queued as tweens with random timing, so no two
   loops look the same, and he spends most of his time standing still like a real chicken. */
function rooster() {
  const tr = $(".rooster-track"); if (!tr) return;
  const hdr = $(".hdr"), rw = $(".rw", tr), rs = $(".rs", tr), pet = $(".pet", tr);
  const P = { l1: $(".leg1", rs), l2: $(".leg2", rs), bod: $(".bod", rs), hb: $(".hb", rs), head: $(".head", rs), jaw: $(".jaw", rs) };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rnd = (a, b) => a + Math.random() * (b - a), chance = p => Math.random() < p;
  const pick = w => { let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) if ((r -= w[k]) < 0) return k; return Object.keys(w)[0]; };
  let max = 0, over = 0, x = 0, dir = 1, last = 0, hold = false, placed = false;

  function place() {
    const h = hdr.getBoundingClientRect(), logo = $(".hdr .logo").getBoundingClientRect();
    const nav = $(".hdr nav"), nr = nav && nav.offsetParent ? nav.getBoundingClientRect() : null;
    const icons = $(".hdr .icons").getBoundingClientRect();
    const left = Math.max(logo.right, nr ? nr.right : 0) + 8 - h.left, w = icons.left - 8 - h.left - left;
    tr.hidden = w < 64; tr.style.left = left + "px"; tr.style.width = Math.max(0, w) + "px";
    max = Math.max(0, w - 60);
    if (!placed) { x = still ? max / 2 : rnd(0, max); placed = true; }
    x = Math.min(x, max); draw();
  }

  // pose: head offset/rotation, body lift/lean, leg angles/lifts (deg, px in the 40px viewBox)
  const NEUTRAL = { hx: 0, hy: 0, hr: 0, by: 0, br: 0, l1: 0, l2: 0, y1: 0, y2: 0, jy: 0, jaw: 0 };
  const pose = { ...NEUTRAL };
  let walkAmt = 0, breath = 0;
  function draw() {
    const b = pose.by + breath;
    rw.style.transform = `translate(${x.toFixed(2)}px,${pose.jy.toFixed(2)}px)`; rs.style.transform = `scaleX(${dir})`;
    P.l1.style.transform = `translateY(${pose.y1.toFixed(2)}px) rotate(${pose.l1.toFixed(1)}deg)`;
    P.l2.style.transform = `translateY(${pose.y2.toFixed(2)}px) rotate(${pose.l2.toFixed(1)}deg)`;
    P.bod.style.transform = `translateY(${b.toFixed(2)}px) rotate(${pose.br.toFixed(2)}deg)`;
    P.hb.style.transform = `translate(${pose.hx.toFixed(2)}px,${pose.hy.toFixed(2)}px)`;
    P.head.style.transform = `rotate(${pose.hr.toFixed(1)}deg)`;
    P.jaw.style.transform = `rotate(${pose.jaw.toFixed(1)}deg)`;
  }

  const E = {
    lin: t => t,
    io: t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2,     // smooth both ends
    out: t => 1 - (1 - t) ** 3,                                   // quick start, soft landing
    in: t => t * t * t,                                           // falling
    snap: t => 1 - (1 - t) ** 5,                                  // chicken head jerk: fast then still
    back: t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2        // tiny overshoot
  };
  // queue of steps: {dur, to, ease} tweens, {walk: targetX, v: speed} moves, {fn} instant actions
  let Q = [], cur = null, mood = "start";
  const tw = (dur, to = {}, ease = "io") => Q.push({ dur, to, ease });
  const wait = (a, b = a) => tw(rnd(a, b));
  const act = fn => Q.push({ fn });

  // one walking cycle (both legs) covers this many px so the feet don't slide
  const STRIDE = 8.4, ACC = 38;
  function legAt(p) { // returns [deg, lift] for leg phase p (0..1): plant forward, sweep back, lift and swing
    if (p < .6) return [-20 + 38 * (p / .6), 0];
    if (p < .8) { const q = (p - .6) / .2; return [18 - 22 * q, -3 * Math.sin(q * Math.PI / 2)]; }
    const q = (p - .8) / .2; return [-4 - 16 * q, -3 * Math.cos(q * Math.PI / 2)];
  }
  let phase = 0, v = 0;
  // energy drifts slowly, so some minutes he's lively and some minutes he's lazy
  let energy = 1, pdir = 1, px = 0, lastCrow = performance.now() - 40000; // first crow can come after ~20s
  const waitE = (a, b = a) => tw(rnd(a, b) / Math.pow(energy, .7));

  // plans happen against a "planned" position and direction, so queued turns and walks agree
  function turn() {
    tw(rnd(.12, .28), { hr: rnd(-10, 0) }, "snap");
    const d = -pdir; pdir = d; act(() => { dir = d; });
    wait(.35, .6);
  }
  function walkPlan(dist, speed) {
    let room = pdir > 0 ? max - px : px;
    if (room < 6) { if ((pdir > 0 ? px : max - px) < 6) return false; turn(); room = pdir > 0 ? max - px : px; }
    const d = Math.min(room, dist), wd = pdir; px += wd * d;
    tw(rnd(.1, .25), { hr: rnd(-4, 6), hy: 0, hx: 0, br: 0, by: 0 }, "out"); // look where he's going
    Q.push({ walk: true, d, wd, v: speed * energy });
    return true;
  }
  function lookAround() {
    const n = 1 + Math.floor(rnd(0, 3.4));
    for (let i = 0; i < n; i++) {
      tw(rnd(.07, .14), { hr: rnd(-22, 10), hy: rnd(-1.2, .6), hx: rnd(-1, 1.2) }, "snap"); // quick jerk…
      waitE(.35, 1.6);                                                                         // …then hold still
    }
  }
  function doubleTake() {
    tw(.09, { hr: -14, hy: -.8 }, "snap"); wait(.15, .25);
    tw(.08, { hr: 9, hy: .3 }, "snap"); wait(.1, .2);
    tw(.09, { hr: -20, hy: -1.2, hx: .8 }, "snap"); wait(.9, 1.8);
    tw(.3, { hr: 0, hy: 0, hx: 0 }, "io");
  }
  function pecks(fast) {
    tw(rnd(.2, .35), { hr: rnd(18, 26), hy: 1.5, br: rnd(4, 7), hx: .5 }, "io"); // head down to look at the ground
    if (!fast) waitE(.15, .7);
    const n = fast ? 3 + Math.floor(rnd(0, 3)) : 1 + Math.floor(rnd(0, 4));
    for (let i = 0; i < n; i++) {
      tw(rnd(.07, .11), { hr: rnd(46, 58), hy: 4.5, hx: 1, br: rnd(7, 10) }, "lin");   // strike
      wait(.04, .12);
      tw(rnd(.12, .2), { hr: rnd(22, 32), hy: 1.8, hx: .4, br: rnd(4, 7) }, "out"); // come back up a bit
      if (i < n - 1) wait(fast ? rnd(.05, .15) : chance(.3) ? rnd(.5, 1.1) : rnd(.08, .3)); // uneven rhythm
    }
    if (chance(.5)) { wait(.2, .5); tw(.22, { hr: -14, hy: -1 }, "snap"); tw(.25, { hr: -4, hy: 0 }, "io"); } // swallow
    else tw(rnd(.25, .4), { hr: rnd(-8, 4), hy: 0, hx: 0, br: 0 }, "io");
    waitE(.3, 1.2);
  }
  function scratch() {
    tw(.2, { br: 4, hr: 10 }, "io");
    const leg = chance(.5) ? ["l1", "y1"] : ["l2", "y2"], k = 1 + Math.floor(rnd(1, 3));
    for (let i = 0; i < k; i++) {
      tw(rnd(.08, .12), { [leg[0]]: -8, [leg[1]]: -2 }, "out");       // lift
      tw(rnd(.1, .14), { [leg[0]]: rnd(28, 36), [leg[1]]: 0 }, "lin"); // drag the ground backwards
      tw(.12, { [leg[0]]: 0 }, "io");
      wait(.05, .2);
    }
    if (chance(.75)) pecks(); else { tw(.25, { br: 0, hr: 18 }, "io"); waitE(.4, .9); tw(.25, { hr: 0 }, "io"); }
  }
  function forage() { // wander a few steps, peck, wander, peck
    const n = 2 + Math.floor(rnd(0, 2));
    for (let i = 0; i < n; i++) {
      if (chance(.25)) turn();
      if (!walkPlan(rnd(5, 16), rnd(8, 13))) break;
      wait(.1, .3); chance(.3) ? scratch() : pecks();
    }
  }
  function dash() { // spots a bug, runs at it, pecks fast
    doubleTakeLite();
    if (walkPlan(rnd(18, 60), rnd(30, 38))) pecks(true); else pecks(true);
  }
  function doubleTakeLite() { tw(.08, { hr: 14, hy: 1, hx: 1 }, "snap"); wait(.25, .45); }
  function hop() {
    tw(.12, { by: 1.2, l1: 6, l2: 6 }, "io");                              // crouch
    tw(.17, { jy: -rnd(5, 8), by: -.5, l1: -14, l2: -8, br: -4 }, "out");  // spring up, tuck feet
    tw(.17, { jy: 0, l1: 0, l2: 0, br: 2 }, "in");                         // drop
    tw(.12, { by: 1, br: 0 }, "out"); tw(.15, { by: 0 }, "io");            // land and settle
    waitE(.3, .9);
  }
  function drink() { // dip, then tip the head back to swallow
    const n = 2 + Math.floor(rnd(0, 2));
    for (let i = 0; i < n; i++) {
      tw(.28, { hr: 40, hy: 3.5, hx: 1, br: 7 }, "io"); wait(.25, .5);
      tw(.3, { hr: -30, hy: -1.5, hx: -.5, br: -2 }, "out"); wait(.35, .7);
    }
    tw(.3, { hr: 0, hy: 0, hx: 0, br: 0 }, "io"); waitE(.3, .8);
  }
  function sit() { // settles down for a rest, then gets back up
    tw(.6, { by: 3.2, br: -2, hr: 6, hy: .8 }, "io");
    waitE(1.5, 3.5);
    if (chance(.6)) { tw(.12, { hr: -12, hy: -.5 }, "snap"); waitE(.6, 1.4); tw(.4, { hr: 8, hy: .8 }, "io"); waitE(1, 2.5); }
    tw(.25, { by: -.7, br: 1, hr: 0, hy: 0 }, "out"); tw(.2, { by: 0, br: 0 }, "io");
    if (chance(.4)) ruffle(); else waitE(.3, .7);
  }
  // ---- crowing: head back, beak open, musical notes, and a synthesized "cock-a-doodle-doo" ----
  let AC = null, crowedAloud = false, wantCrow = false;
  const unlock = () => { // browsers (iPhones especially) only allow sound once the visitor has tapped or clicked
    try {
      if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; AC = new C(); }
      if (AC.state !== "running") {
        AC.resume().then(() => { if (!crowedAloud) wantCrow = true; }).catch(() => {});
        const src = AC.createBufferSource(); src.buffer = AC.createBuffer(1, 1, 22050); src.connect(AC.destination); src.start(0); // silent blip unlocks iOS
      }
    } catch (e) {}
  };

  function crowSound() {
    if (!AC || AC.state !== "running") return false;
    const ac = AC, t0 = ac.currentTime + .03, end = t0 + 1.75;
    const out = ac.createGain(); out.gain.value = .2; out.connect(ac.destination);
    const bus = ac.createGain();
    [[1150, 3, .9], [2650, 4, .45], [520, 1.2, .35]].forEach(([f, q, g]) => { // throat formants
      const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = q;
      const gg = ac.createGain(); gg.gain.value = g; bus.connect(bp).connect(gg).connect(out);
    });
    const env = ac.createGain(); env.gain.value = 0; env.connect(bus);
    const rasp = ac.createGain(); rasp.gain.value = .75; rasp.connect(env);
    const lfo = ac.createOscillator(); lfo.frequency.value = 41;            // the scratchy rasp
    const lfoG = ac.createGain(); lfoG.gain.value = .3; lfo.connect(lfoG).connect(rasp.gain);
    const vib = ac.createOscillator(); vib.frequency.value = 6;             // wobble on the long note
    const vibG = ac.createGain(); vibG.gain.setValueAtTime(0, t0); vibG.gain.setValueAtTime(14, t0 + .7); vib.connect(vibG);
    const oscs = [0, 16, -9].map(d => { const o = ac.createOscillator(); o.type = "sawtooth"; o.detune.value = d; vibG.connect(o.frequency); o.connect(rasp); return o; });
    // cock - a - doodle - dooooo: [start, length, start pitch, peak pitch, end pitch, loudness]
    const S = [[0, .12, 560, 650, 600, .8], [.16, .09, 520, 560, 540, .55], [.31, .22, 650, 780, 730, .9], [.58, 1.12, 720, 880, 600, 1]];
    S.forEach(([st, len, a, pk, z, lv]) => {
      const t = t0 + st;
      oscs.forEach(o => { o.frequency.setValueAtTime(a, t); o.frequency.linearRampToValueAtTime(pk, t + len * .35); o.frequency.linearRampToValueAtTime(z, t + len); });
      env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(lv, t + .025);
      env.gain.setValueAtTime(lv * .9, t + len * .75); env.gain.linearRampToValueAtTime(0, t + len);
    });
    [lfo, vib, ...oscs].forEach(o => { o.start(t0); o.stop(end); });
    return true;
  }
  function notes(k) {
    const bk = $(".beak", rs).getBoundingClientRect(), base = tr.getBoundingClientRect();
    const NOTE = ["♪", "♫", "♬", "♩"], COL = ["#B3261E", "#00737F", "#D18F0E", "#1F2937"];
    for (let i = 0; i < k; i++) {
      const n = document.createElement("span"); n.className = "mnote";
      n.textContent = NOTE[Math.floor(Math.random() * 4)]; n.style.color = COL[Math.floor(Math.random() * 4)];
      n.style.left = (dir > 0 ? bk.right - 4 : bk.left - 4) - base.left + "px"; n.style.top = bk.top - base.top - 8 + "px";
      n.style.setProperty("--dx", dir * rnd(10, 26) + "px"); n.style.setProperty("--r", rnd(-25, 25) + "deg");
      n.style.animationDelay = i * .12 + "s"; tr.append(n); setTimeout(() => n.remove(), 1700 + i * 120);
    }
  }
  function crow(aloud) {
    tw(.45, { by: -1.8, br: -7, hr: -36, hy: -2.5, hx: 1 }, "io");   // chest out, head back
    tw(.1, { jaw: 24 }, "out");                                      // beak open
    act(() => {
      notes(2);
    });
    for (let i = 0; i < 14; i++) {
      tw(.085, { hr: -36 + (i % 2 ? 2.5 : -2.5), jaw: i < 4 ? 18 + (i % 2) * 6 : 24 }, "lin");
      if (i === 5 || i === 9) act(() => notes(2));
    }
    tw(.12, { jaw: 0 }, "out");
    tw(.5, { by: 0, br: 0, hr: 0, hy: 0, hx: 0 }, "io"); waitE(.5, 1.2);
  }
  function ruffle() {
    tw(.15, { by: -1, br: -2 }, "out");
    for (let i = 0; i < 6; i++) tw(.045, { br: i % 2 ? -4 : 4, hr: i % 2 ? 6 : -6 }, "lin");
    tw(.2, { by: 0, br: 0, hr: 0 }, "out");
    waitE(.4, 1);
  }
  function stretch() { // stands tall, head up, holds, settles
    tw(.4, { by: -1.5, hr: -28, hy: -2, br: -5 }, "io"); wait(.6, 1.1);
    tw(.45, { by: 0, hr: 0, hy: 0, br: 0 }, "io"); waitE(.3, .8);
  }

  // ---- two tricks at the right end: peeking into the magnifying glass, and stealing a shirt from the cart ----
  const searchBtn = $(".hdr .search-btn"), cartBtn = $('.hdr .icons a[href="cart.html"]');
  let trickN = 0, eyeOnAt = 0, eye = null, loot = null, lootT = null, lastTrick = performance.now() - 12000;
  const hrel = r => { const h = hdr.getBoundingClientRect(); return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height }; };
  function beakPt() { const b = hrel($(".beak", rs).getBoundingClientRect()); return { x: dir > 0 ? b.x + b.w : b.x, y: b.y + b.h / 2 }; }
  function showEye(on) {
    if (!searchBtn) return;
    if (!eye) { eye = document.createElement("span"); eye.className = "bigeye"; eye.innerHTML = "<i></i>"; hdr.append(eye); }
    const s = hrel(searchBtn.getBoundingClientRect()); // lens centre is 1px up-left of the icon centre
    eye.style.left = s.x + s.w / 2 - 1 + "px"; eye.style.top = s.y + s.h / 2 - 1 + "px"; eye.classList.toggle("on", on);
    eyeOnAt = on ? performance.now() : 0;
  }
  function putLoot(p) { loot.style.transform = `translate(${(p.x - 11).toFixed(1)}px,${(p.y - 4).toFixed(1)}px) rotate(${(p.r || 0).toFixed(1)}deg)`; }
  function dropLoot() { if (loot) loot.remove(); loot = null; lootT = null; }
  function goRight(speed) {
    if (pdir < 0) turn();
    const d = max - px; if (d > 1) { px = max; tw(rnd(.1, .2), { hr: rnd(-4, 4), hy: 0, hx: 0, br: 0 }, "out"); Q.push({ walk: true, d, wd: 1, v: speed * energy }); }
  }
  function peek() {
    goRight(rnd(14, 20));
    tw(.12, { hr: -10, hy: -.6 }, "snap"); wait(.25, .4);                  // notices the magnifier
    act(() => { // line his eye up with the lens: walk in behind it, lower the head to the glass
      if (!searchBtn) return;
      const e = $(".eye", rs).getBoundingClientRect(), L = searchBtn.getBoundingClientRect();
      const lx = L.left + L.width / 2 - 1, ly = L.top + L.height / 2 - 1, k = rs.getBoundingClientRect().width / 40;
      const hx = 2.5, hyT = Math.max(-3, Math.min(9, (ly - (e.top + e.height / 2)) / k));
      const d = Math.max(0, lx - (e.left + e.width / 2) - hx * k);
      over = d + 2; hdr.classList.add("peekon");
      const steps = [
        { walk: true, d, wd: 1, v: 16 },
        { dur: .35, to: { hx, hy: hyT, hr: -2, br: -3 }, ease: "io" },
        { fn: () => showEye(true) },
        { dur: .45, ease: "lin" }, { dur: .08, to: { hr: -5 }, ease: "snap" }, { dur: .5, ease: "lin" },   // a quick look, ~1s
        { fn: () => showEye(false) },
        { dur: .14, to: { hx: -1, hy: -1, hr: -18 }, ease: "snap" },        // pulls back, startled
        { dur: .2, ease: "lin" },
        { walk: true, d: d, wd: -1, v: 18 },
        { fn: () => { over = 0; hdr.classList.remove("peekon"); px = max; } },
        { dur: .3, to: { hx: 0, hy: 0, hr: 0, br: 0 }, ease: "io" }
      ];
      Q.unshift(...steps);
    });
    waitE(.3, .8);
  }
  function steal() {
    goRight(rnd(14, 20));
    tw(.1, { hr: 12, hy: .6 }, "snap"); wait(.35, .6);                     // eyes the cart
    tw(.12, { hr: -14, hy: -.8 }, "snap"); wait(.25, .4);                  // checks nobody's looking
    tw(.25, { hx: 3.6, hr: 14, hy: .8, br: -3 }, "out");                   // reaches in
    act(() => {
      loot = document.createElement("span"); loot.className = "loot";
      loot.innerHTML = '<svg viewBox="0 0 22 20" width="22" height="20"><path d="M7 1.5 1.5 4.6l2.2 4.3 2.3-1v10.6h10V7.9l2.3 1 2.2-4.3L15 1.5c-.6 1.8-2.2 2.8-4 2.8S7.6 3.3 7 1.5z" fill="#0E7C86" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/><path d="M9 10.5c1.2-1.6 2.8-1.6 4 0-1.2 1.4-2.8 1.4-4 0z" fill="#F5B700"/></svg>';
      hdr.append(loot);
      const c = hrel(cartBtn.getBoundingClientRect());
      lootT = { from: { x: c.x + c.w / 2, y: c.y + c.h / 2 - 3 }, t0: performance.now(), dur: 420, to: "beak" };
      cartBtn.classList.remove("wiggle"); void cartBtn.offsetWidth; cartBtn.classList.add("wiggle");
    });
    tw(.42, { hx: 2.4, hr: -6, br: -6, by: -.4 }, "out");                  // yanks it out
    act(() => { lootT = { follow: true }; });
    tw(.08, { hr: -18, hy: -1 }, "snap"); wait(.12, .2);                   // "uh oh"
    turn();
    if (px > 1) { const d = px; px = 0; Q.push({ walk: true, d, wd: -1, v: 85 }); } // makes a run for it
    act(() => { // tucks it behind the logo
      const l = hrel($(".hdr .logo").getBoundingClientRect()), b = beakPt();
      lootT = { from: { x: b.x - 6, y: b.y + 2 }, to: { x: l.x + l.w * .55, y: l.y + l.h * .5 }, t0: performance.now(), dur: 360, arc: 12, gone: true };
    });
    tw(.15, { hx: -1, hr: 20, br: 4 }, "out"); wait(.3, .45);
    turn();
    tw(.3, { hr: -6, hx: 0, br: 0 }, "io"); waitE(.4, .8); lookAround();      // acts innocent
  }
  function moveLoot(now) {
    if (!loot || !lootT) return;
    if (lootT.follow) { const b = beakPt(); putLoot({ x: b.x - dir * 4, y: b.y + 1.5, r: dir * -8 }); return; }
    const k = Math.min(1, (now - lootT.t0) / lootT.dur), e = E.io(k), to = lootT.to === "beak" ? beakPt() : lootT.to;
    putLoot({ x: lootT.from.x + (to.x - lootT.from.x) * e, y: lootT.from.y + (to.y - lootT.from.y) * e - (lootT.arc || 0) * Math.sin(k * Math.PI), r: k * 25 });
    if (k >= 1 && lootT.gone) dropLoot();
  }
  function rest() { tw(.4, { ...NEUTRAL }, "io"); waitE(1.5, 4); if (chance(.5)) lookAround(); }

  const W = {
    start:   { walk: 3, stand: 2, peck: 2, forage: 2 },
    walk:    { stand: 3, peck: 3, scratch: 1.5, look: 2, walk: .6, hop: .5, doubletake: .8, drink: .5 },
    peck:    { walk: 3, forage: 1.5, stand: 2, scratch: 1, look: 1.5, ruffle: .4, rest: .8, drink: .6, hop: .4 },
    scratch: { walk: 3, stand: 2, look: 2, forage: 1, dash: .5 },
    stand:   { walk: 3.5, peck: 2, look: 1.2, scratch: 1, forage: 1.5, sit: .6, stretch: .3, ruffle: .3, dash: .6, hop: .4, crow: .5 },
    look:    { walk: 3.5, peck: 2, forage: 1.5, dash: .8, scratch: 1 },
    doubletake: { dash: 2, walk: 2, look: 1, peck: 1 },
    rest:    { walk: 4, look: 2, peck: 2, stretch: .5, sit: .4 },
    ruffle:  { walk: 3, stand: 2, peck: 2, forage: 1 },
    stretch: { walk: 3, stand: 2, look: 1, crow: .3 },
    forage:  { stand: 2, walk: 2, look: 2, drink: .8, ruffle: .5, sit: .5, hop: .4 },
    dash:    { stand: 2, look: 2, forage: 1.5, walk: 1.5 },
    hop:     { walk: 3, peck: 2, look: 1.5, hop: .3, crow: .4 },
    drink:   { walk: 3, stand: 2, ruffle: .6, peck: 1 },
    sit:     { walk: 3, peck: 2, stretch: 1, look: 1 },
    crow:    { walk: 3, stand: 2, peck: 1 },
    peek:    { walk: 3, stand: 1.5, peck: 1.5, look: 1 },
    steal:   { walk: 2, stand: 2, peck: 1, ruffle: 1 }
  };
  function plan(now) {
    energy = Math.max(.6, Math.min(1.4, energy + rnd(-.2, .2)));
    pdir = dir; px = x;
    if (mood === "start") { mood = "crow"; lastCrow = now; tw(.6, {}, "io"); crow(); return; } // every visit opens with a crow
    const w = { ...W[mood] };
    if (mood !== "walk") delete w[mood];                       // no back-to-back repeats
    if (now - lastCrow < 60000) delete w.crow;                 // crows about once a minute at most                 // crows rarely
    if (max < 12) { delete w.walk; delete w.forage; delete w.dash; }
    if (now - lastTrick > 12000 && max >= 12 && searchBtn && cartBtn && mood !== "crow") { w.trick = 2.6; } // a trick every 12–25s, alternating peek and steal
    mood = pick(w);
    if (mood === "walk") {
      if (chance(.3)) turn(); // sometimes changes his mind about direction
      const r = Math.random(); let ok;
      if (r < .3) ok = walkPlan(rnd(5, 14), rnd(7, 12));       // a couple of steps
      else if (r < .85) ok = walkPlan(rnd(14, 45), rnd(10, 18));
      else ok = walkPlan(rnd(40, 90), rnd(16, 24));            // a purposeful trot
      if (!ok) { mood = "stand"; lookAround(); }
      else if (chance(.35)) { waitE(.15, .5); lookAround(); }
    }
    else if (mood === "stand") { tw(.3, { hr: rnd(-6, 6), hy: 0, hx: 0, br: 0, by: 0 }, "io"); waitE(.6, 2.4); if (chance(.6)) lookAround(); }
    else if (mood === "crow") { lastCrow = now; crow(); }
    else if (mood === "trick") { lastTrick = now; mood = trickN++ % 2 ? "steal" : "peek"; (mood === "peek" ? peek : steal)(); }
    else ({ peck: pecks, scratch, look: lookAround, ruffle, stretch, forage, dash, hop, drink, sit, doubletake: doubleTake, rest })[mood]();
  }

  function start(s, now) {
    s.t0 = now;
    if (s.to) { s.from = {}; for (const k in s.to) s.from[k] = pose[k]; }
    if (s.fn) s.fn();
    if (s.walk) { dir = s.wd; s.target = Math.max(0, Math.min(max + over, x + s.wd * s.d)); }
  }
  function tick(now) {
    requestAnimationFrame(tick); // scheduled first so nothing below can ever stop him for good
    const dt = Math.min(0.25, (now - (last || now)) / 1000); last = now;
    if (!hold && !tr.hidden) try {
      let guard = 0;
      while (guard++ < 40) {
        if (!cur) { if (!Q.length) plan(now); cur = Q.shift(); start(cur, now); }
        if (cur.fn) { cur = null; continue; }
        if (cur.walk !== undefined) {
          const rem = Math.abs(cur.target - x), stopV = Math.sqrt(2 * ACC * rem);
          v = Math.min(v + ACC * dt, cur.v, stopV);
          const step = Math.min(rem, v * dt); x += Math.sign(cur.target - x) * step; phase = (phase + step / STRIDE) % 1;
          x = Math.max(0, Math.min(max + over, x));
          if (rem - step < .15 || v < .5 && rem < 1) { v = 0; cur = null; }
          break;
        }
        const t = cur.dur ? Math.min(1, (now - cur.t0) / 1000 / cur.dur) : 1, e = (E[cur.ease] || E.lin)(t);
        for (const k in cur.to) pose[k] = cur.from[k] + (cur.to[k] - cur.from[k]) * e;
        if (t >= 1) { cur = null; continue; }
        break;
      }
      // legs, bounce and head-bob follow the distance actually travelled, faded in and out with speed
      const target = cur && cur.walk !== undefined ? Math.min(1, v / 7) : 0;
      walkAmt += (target - walkAmt) * Math.min(1, dt * 12);
      if (walkAmt > .01) {
        const [a1, u1] = legAt(phase), [a2, u2] = legAt((phase + .5) % 1), half = (phase * 2) % 1;
        pose.l1 = a1 * walkAmt; pose.y1 = u1 * walkAmt; pose.l2 = a2 * walkAmt; pose.y2 = u2 * walkAmt;
        const bob = Math.sin(half * Math.PI);
        pose.by = -1.1 * bob * walkAmt; pose.br = -1.4 * bob * walkAmt;
        // head holds still in space while the body moves under it, then darts forward
        pose.hx = (half < .78 ? 1.2 - 3 * (half / .78) : -1.8 + 3 * E.out((half - .78) / .22)) * walkAmt;
      }
      breath = .35 * Math.sin(now / 1000 * 2 * Math.PI / 2.4) * (1 - walkAmt);
      draw(); moveLoot(now);
      if (eyeOnAt && (now - eyeOnAt > 1600 || x < max - 4)) showEye(false); // the eye only shows while his head is at the lens
      if (!over && hdr.classList.contains("peekon")) hdr.classList.remove("peekon");     // icons never stay layered over him
    } catch (err) { Q = []; cur = null; v = 0; mood = "stand"; showEye(false); dropLoot(); over = 0; hdr.classList.remove("peekon"); x = Math.min(x, max); } // recover instead of freezing
  }
  function settle(happy) {
    showEye(false); dropLoot(); over = 0; hdr.classList.remove("peekon"); x = Math.min(x, max); // drops whatever he was up to
    Q = []; cur = null; v = 0; last = 0; tw(.25, { ...NEUTRAL }, "io");
    if (happy) { wait(.1, .25); ruffle(); mood = "ruffle"; } // shakes it off and carries on
    else { mood = "stand"; wait(.3, .7); }
  }

  place(); addEventListener("load", place);
  document.fonts && document.fonts.ready.then(place);
  // rotating the phone or resizing moves the icons: cancel any peek/theft so nothing is left floating
  const relayout = () => { if (eyeOnAt || loot || over) settle(); else showEye(false); place(); };
  addEventListener("resize", relayout); addEventListener("orientationchange", () => setTimeout(relayout, 250));
  if (!still) requestAnimationFrame(tick);
  // stop when a mouse hovers so he's easy to catch. Tracked by pointer events, not :hover,
  // because phones keep :hover stuck on after a tap and he'd freeze for good.
  let mouseOver = false, petting = false;
  pet.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { mouseOver = true; hold = true; } });
  pet.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { mouseOver = false; if (!petting) { hold = false; settle(); } } });
  const SAYS = ["Bawk! ♥", "Cluck cluck!", "More pets!", "CROW"];
  let t, n = 0;
  function hearts() {
    const pr = pet.getBoundingClientRect(), base = tr.getBoundingClientRect(), cx = pr.left - base.left + pr.width / 2;
    for (let i = 0; i < 3; i++) {
      const h = document.createElement("span"); h.className = "heart"; h.textContent = "♥";
      h.style.left = (cx - 7 + (i - 1) * 10) + "px"; h.style.setProperty("--dx", ((i - 1) * 8) + "px"); h.style.animationDelay = i * 0.12 + "s";
      tr.append(h); setTimeout(() => h.remove(), 1500);
    }
    return cx;
  }
  pet.addEventListener("click", () => {

    if (!still && SAYS[n % SAYS.length] === "CROW") { // every 4th pet: a proper crow, with sound
      n++; clearTimeout(t); tr.classList.remove("petted"); petting = false; hold = false;
      Q = []; cur = null; v = 0; mood = "crow"; lastCrow = performance.now(); showEye(false); dropLoot();
      over = 0; hdr.classList.remove("peekon"); x = Math.min(x, max); hearts();
      tw(.15, { ...NEUTRAL }, "out"); crow(true); act(() => { hold = mouseOver; });
      return;
    }
    hold = true; petting = true; showEye(false); dropLoot(); over = 0; hdr.classList.remove("peekon"); x = Math.min(x, max); Object.assign(pose, NEUTRAL); breath = 0; draw();
    tr.classList.remove("petted"); void tr.offsetWidth; tr.classList.add("petted");
    const cx = hearts();
    const bb = document.createElement("span"); bb.className = "bawk"; bb.textContent = SAYS[n++ % SAYS.length]; bb.style.left = cx + "px";
    tr.append(bb); setTimeout(() => bb.remove(), 1500);
    clearTimeout(t); t = setTimeout(() => { tr.classList.remove("petted"); petting = false; hold = mouseOver; settle(true); }, 1600);
  });
}

/* ---------- pages ---------- */
const P = {};
P.home = async () => {
  const d = await data();
  const tiles = [["womens-apparel","Women"],["mens-apparel","Men"],["kids-apparel","Kids"],["hats","Hats"],["robert-j-clancey-hawaiian-wear","Hawaiian"],["misc-gifts","Gifts & more"]]
    .filter(([s]) => d.bySlug[s]).map(([s, n]) => { const pool = d.inCat(s).filter(x => x.imgs.length && x.stock); const p = pool.find(x => TILE[s] && TILE[s].test(x.name)) || pool[0]; return `<a class="tile" href="shop.html?c=${s}">${p ? img(p, 0, false, "(min-width:900px) 33vw, 50vw") : ""}<span>${n}</span></a>`; }).join("");
  $("#tiles").innerHTML = tiles;
  const best = d.inCat("best-selling"); const bs = (best.length ? best : d.p).filter(x => x.imgs.length).slice(0, 12);
  $("#best").innerHTML = bs.map(p => card(p)).join("");
  $("#new").innerHTML = [...d.p].filter(x => x.imgs.length && x.stock).sort((a, b) => b.id - a.id).slice(0, 8).map(p => card(p)).join("");
  const sv = [["roosters","Metal roosters"],["bottle-openers","Bottle openers"],["christmas-ornaments","Ornaments"],["drinkware","Drinkware"],["beach-signs","Beach signs"],["flags","Flags"]];
  $("#souv").innerHTML = sv.filter(([s]) => d.bySlug[s]).map(([s, n]) => `<a class="chip" href="shop.html?c=${s}">${n}</a>`).join("");
};

P.shop = async () => {
  const d = await data(); const q = new URLSearchParams(location.search);
  const slug = q.get("c"), term = (q.get("q") || "").trim().toLowerCase();
  const cat = d.bySlug[slug];
  let list, title, crumbs = `<a href="index.html">Home</a> / <a href="shop.html">Shop</a>`;
  if (term) { list = d.p.filter(p => (p.name + " " + p.orig + " " + p.short).toLowerCase().includes(term)); title = `Results for “${esc(q.get("q"))}”`; }
  else if (cat) {
    list = d.inCat(slug); title = esc(cat.name);
    const parent = d.byId[cat.parent]; if (parent) crumbs += ` / <a href="shop.html?c=${parent.slug}">${esc(parent.name)}</a>`;
    crumbs += ` / <span aria-current="page">${title}</span>`;
    const sub = d.kids(cat.id).filter(k => k.count);
    const sibs = !sub.length && parent ? d.kids(parent.id).filter(k => k.count) : [];
    $("#chips").innerHTML = (sub.length ? sub : sibs).map(k => `<a class="chip ${k.slug === slug ? "on" : ""}" href="shop.html?c=${k.slug}">${esc(k.name)}</a>`).join("");
    const top = parent ? (d.byId[parent.parent] ? d.byId[parent.parent].slug : parent.slug) : slug;
    $("#blurb").textContent = BLURB[slug] || BLURB[top] || "";
  } else { list = d.p; title = "Shop all"; }
  meta((term ? "Search" : (cat ? cat.name : "Shop all")) + " – Happy Rooster Key West", cat ? `${cat.name} from Happy Rooster Key West. ${BLURB[slug] || ""} Free shipping on orders over $200.` : "Shop Key West tees, hats, Hawaiian shirts and gifts from Happy Rooster.");
  if (cat) ld({"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":new URL("index.html",location).href},{"@type":"ListItem","position":2,"name":cat.name,"item":location.href}]});
  $("#title").innerHTML = title; $("#crumbs").innerHTML = crumbs;

  // filters from the products in view
  const vals = re => [...new Set(list.flatMap(p => p.attrs.filter(a => re.test(a.name)).flatMap(a => a.terms)))];
  const ORDER = ["XS","S","Small","M","Medium","L","Large","XL","X-Large","2XL","2X-Large","XXL","3XL","3X-Large"];
  const sizes = vals(/size/i).sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
  const colors = vals(/colou?r/i).sort();
  const PR = [["Under $30",0,3000],["$30 – $50",3000,5000],["$50 – $80",5000,8000],["$80+",8000,1e9]];
  const st = {size: new Set(), color: new Set(), price: null, sort: "feat", shown: 24};
  const fs = (name, key, opts) => opts.length ? `<fieldset><legend>${name}</legend><div class="opts">${opts.map(o => `<button type="button" class="chip" aria-pressed="false" data-f="${key}" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div></fieldset>` : "";
  $("#filters").innerHTML = fs("Size", "size", sizes) + fs("Color", "color", colors) +
    `<fieldset><legend>Price</legend><div class="opts">${PR.map((r, i) => `<button type="button" class="chip" aria-pressed="false" data-f="price" data-v="${i}">${r[0]}</button>`).join("")}</div></fieldset>
     <button type="button" class="btn sec sm" id="clear">Clear filters</button>`;
  const has = (p, re, set) => !set.size || p.attrs.some(a => re.test(a.name) && a.terms.some(t => set.has(t)));
  const lo = p => p.min || p.price;
  function render() {
    let v = list.filter(p => has(p, /size/i, st.size) && has(p, /colou?r/i, st.color) && (st.price === null || (lo(p) >= PR[st.price][1] && lo(p) < PR[st.price][2])));
    if (st.sort === "new") v = [...v].sort((a, b) => b.id - a.id);
    if (st.sort === "lo") v = [...v].sort((a, b) => lo(a) - lo(b));
    if (st.sort === "hi") v = [...v].sort((a, b) => lo(b) - lo(a));
    v = [...v.filter(p => p.stock), ...v.filter(p => !p.stock)];
    const n = st.size.size + st.color.size + (st.price !== null);
    $("#ftoggle").textContent = n ? `Filter (${n})` : "Filter";
    $("#count").textContent = `${v.length} item${v.length === 1 ? "" : "s"}`;
    $("#grid").innerHTML = v.length ? v.slice(0, st.shown).map((p, i) => card(p, i < 2)).join("") : "";
    $("#empty").hidden = !!v.length;
    $("#more").hidden = v.length <= st.shown;
  }
  $("#filters").addEventListener("click", e => {
    const b = e.target.closest("[data-f]");
    if (e.target.id === "clear") { st.size.clear(); st.color.clear(); st.price = null; $$("[data-f]").forEach(x => x.setAttribute("aria-pressed", "false")); }
    else if (b) {
      const on = b.getAttribute("aria-pressed") !== "true";
      if (b.dataset.f === "price") { $$('[data-f="price"]').forEach(x => x.setAttribute("aria-pressed", "false")); st.price = on ? +b.dataset.v : null; }
      else on ? st[b.dataset.f].add(b.dataset.v) : st[b.dataset.f].delete(b.dataset.v);
      b.setAttribute("aria-pressed", on);
    } else return;
    st.shown = 24; render();
  });
  $("#ftoggle").addEventListener("click", e => { const f = $("#filters"); f.classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", f.classList.contains("open")); });
  $("#sort").addEventListener("change", e => { st.sort = e.target.value; render(); });
  $("#more button").addEventListener("click", () => { st.shown += 24; render(); });
  render();
};

P.product = async () => {
  const d = await data(); const p = d.prod[new URLSearchParams(location.search).get("p")];
  if (!p) { $("#pdp").innerHTML = `<div class="empty"><h1>Product not found</h1><p><a href="shop.html">Browse the shop</a></p></div>`; return; }
  meta(`${p.name} – Happy Rooster Key West`, p.short || p.desc || `${p.name} from Happy Rooster, Key West.`);
  ld({"@context":"https://schema.org","@type":"Product","name":p.name,"sku":String(p.id),
    "description":p.short || p.desc || p.name,"image":p.imgs.map(i => new URL(i.b + "-800.webp", location).href),
    "offers":{"@type":"Offer","priceCurrency":"USD","price":((p.min || p.price) / 100).toFixed(2),"seller":{"@type":"Organization","name":"Happy Rooster Gift Shop"},"availability":p.stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock","url":location.href}});
  const top = c => { while (c && d.byId[c.parent]) c = d.byId[c.parent]; return c; };
  const MENUSET = new Set(MENU.map(m => m[0])), SKIP = new Set(["best-selling","our-favorites","uncategorized","apparel"]);
  const pcats = p.cats.map(i => d.byId[i]).filter(c => c && !SKIP.has(c.slug));
  const cat = pcats.filter(c => MENUSET.has(top(c).slug) || (d.byId[c.parent] && MENUSET.has(d.byId[c.parent].slug))).sort((a, b) => (b.parent ? 1 : 0) - (a.parent ? 1 : 0))[0] || pcats[0];
  const parent = cat && d.byId[cat.parent];
  $("#crumbs").innerHTML = `<a href="index.html">Home</a> / ${parent ? `<a href="shop.html?c=${parent.slug}">${esc(parent.name)}</a> / ` : ""}${cat ? `<a href="shop.html?c=${cat.slug}">${esc(cat.name)}</a>` : ""}`;
  const opts = p.attrs.filter(a => a.var || a.terms.length > 1);
  const apparel = p.cats.some(i => { let c = d.byId[i]; while (c) { if (/apparel|hawaiian|resort/.test(c.slug)) return true; c = d.byId[c.parent]; } return false; });
  const stock = !p.stock ? `<div class="stock low">Sold out</div>` : p.low ? `<div class="stock low">Only ${p.low} left</div>` : `<div class="stock in">In stock · ships from Key West</div>`;
  $("#pdp").innerHTML = `
  <div><div class="gallery" id="gal" tabindex="0" aria-label="Product photos">${p.imgs.map((_, i) => img(p, i, i === 0, "(min-width:900px) 55vw, 100vw").replace('width="400" height="400"', 'width="800" height="800"')).join("") || img(p)}</div>
    ${p.imgs.length > 1 ? `<div class="thumbs">${p.imgs.map((im, i) => `<button type="button" aria-label="Photo ${i + 1}" aria-current="${i === 0}" data-i="${i}"><img src="${im.b}-400.webp" alt="" loading="lazy" width="64" height="64"></button>`).join("")}</div>` : ""}</div>
  <div>
    <h1>${esc(p.name)}</h1>
    <div class="price" id="price">${priceHtml(p)}</div>${stock}
    ${p.short ? `<p>${esc(p.short)}</p>` : ""}
    ${opts.map(a => `<div class="opt" data-attr="${esc(a.name)}"><div class="lab"><span>${esc(a.name)}: <span class="chosen" style="font-weight:400">choose</span></span>
      ${/size/i.test(a.name) && apparel ? `<button type="button" id="sg">Size guide</button>` : ""}</div>
      <div class="pills">${a.terms.map(t => `<button type="button" class="pill" aria-pressed="false" data-v="${esc(t)}">${esc(t)}</button>`).join("")}</div></div>`).join("")}
    <div class="err" id="err" role="alert"></div>
    <div class="buy"><div class="qty"><button type="button" aria-label="Decrease quantity" id="qm">−</button><input id="qty" type="number" inputmode="numeric" value="1" min="1" aria-label="Quantity"><button type="button" aria-label="Increase quantity" id="qp">+</button></div>
      <button class="btn" id="add" ${p.stock ? "" : "disabled"}>${p.stock ? "Add to cart" : "Sold out"}</button></div>
    <div class="pay">Secure checkout: <span>Visa</span><span>Mastercard</span><span>Amex</span><span>Discover</span><span>Apple Pay</span><span>Google Pay</span></div>
    <details open><summary>Details</summary><div>${p.desc ? `<p>${esc(p.desc)}</p>` : ""}<p><span class="owner">[OWNER: add fabric, fit, weight and care instructions]</span></p></div></details>
    <details><summary>Shipping</summary><div><p>Free shipping on orders over $200 with code HRFREESHIPPING. For other orders we compare USPS, UPS and other carriers for your address and use the cheapest rate, shown before you pay. <a href="shipping.html">Shipping policy</a></p></div></details>
    <details><summary>Returns &amp; exchanges</summary><div><p><span class="owner">[OWNER: return window and conditions]</span>. <a href="returns.html">Returns policy</a></p></div></details>
  </div>`;
  // gallery thumbs
  const gal = $("#gal");
  $$(".thumbs button").forEach(b => b.addEventListener("click", () => { gal.scrollTo({left: gal.clientWidth * b.dataset.i, behavior: "smooth"}); }));
  gal.addEventListener("scroll", () => { const i = Math.round(gal.scrollLeft / gal.clientWidth); $$(".thumbs button").forEach(b => b.setAttribute("aria-current", b.dataset.i == i)); }, {passive: true});
  // options
  const chosen = {};
  $$(".opt").forEach(o => o.addEventListener("click", e => {
    const b = e.target.closest(".pill"); if (!b) return;
    $$(".pill", o).forEach(x => x.setAttribute("aria-pressed", x === b)); chosen[o.dataset.attr] = b.dataset.v;
    $(".chosen", o).textContent = b.dataset.v; $("#err").textContent = ""; syncSticky();
  }));
  $("#sg")?.addEventListener("click", () => $("#sizeguide").showModal());
  const qty = $("#qty");
  $("#qm").onclick = () => qty.value = Math.max(1, +qty.value - 1);
  $("#qp").onclick = () => qty.value = +qty.value + 1;
  function add() {
    const missing = opts.filter(a => !chosen[a.name]).map(a => a.name.toLowerCase());
    if (missing.length) { $("#err").textContent = `Please choose a ${missing.join(" and ")}.`; $(".opt").scrollIntoView({behavior: "smooth", block: "center"}); return; }
    cart.add(p.id, Math.max(1, +qty.value || 1), chosen); toast(`Added: ${p.name}`);
  }
  $("#add").addEventListener("click", add);
  // sticky add-to-cart on mobile
  const sb = $("#sticky");
  sb.innerHTML = `<div class="t"><b>${priceHtml(p).replace(/<[^>]+>/g, " ")}</b><span>${esc(p.name)}</span></div><button class="btn" ${p.stock ? "" : "disabled"}>${p.stock ? "Add to cart" : "Sold out"}</button>`;
  $("button", sb).addEventListener("click", add);
  function syncSticky() { const sel = Object.values(chosen).join(" · "); $(".t span", sb).textContent = sel || p.name; }
  const mainBtn = $("#add"); let tick = false;
  const upd = () => { tick = false; sb.classList.toggle("show", mainBtn.getBoundingClientRect().bottom < 0); };
  addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, {passive: true}); upd();
  // related
  const rel = cat ? d.inCat(cat.slug).filter(x => x.id !== p.id && x.imgs.length && x.stock).slice(0, 8) : [];
  $("#related").innerHTML = rel.map(x => card(x)).join("");
  $("#relsec").hidden = !rel.length;
};

P.cart = async () => {
  const d = await data();
  function render() {
    const v = cart.get().filter(l => d.pid[l.id]);
    if (!v.length) { $("#cart").innerHTML = `<div class="empty"><p>Your cart is empty.</p><a class="btn" href="shop.html">Start shopping</a></div>`; return; }
    const unit = p => p.price || p.min || 0;
    const sub = v.reduce((a, l) => a + unit(d.pid[l.id]) * l.qty, 0);
    const left = FREE_SHIP - sub;
    $("#cart").innerHTML = v.map(l => { const p = d.pid[l.id]; return `<div class="line">
      <a href="product.html?p=${p.slug}">${img(p, 0, false, "80px")}</a>
      <div><a href="product.html?p=${p.slug}" style="color:inherit;font-weight:500">${esc(p.name)}</a>
        <div class="meta">${Object.entries(l.opts).map(([k, x]) => `${esc(k)}: ${esc(x)}`).join(" · ")}</div>
        <div class="qty" style="margin-top:8px;width:max-content"><button type="button" aria-label="Decrease" data-q="-1" data-k='${esc(l.k)}'>−</button><input value="${l.qty}" aria-label="Quantity" readonly><button type="button" aria-label="Increase" data-q="1" data-k='${esc(l.k)}'>+</button></div>
        <button class="rm" data-rm='${esc(l.k)}'>Remove</button></div>
      <b>${money(unit(p) * l.qty)}</b></div>`; }).join("") + `
      <div class="ship-bar">${left > 0 ? `You're <b>${money(left)}</b> away from <b>free shipping</b>.` : `🎉 You qualify for <b>free shipping</b> — use code <b>HRFREESHIPPING</b> at checkout.`}
        <div class="bar"><i style="width:${Math.min(100, sub / FREE_SHIP * 100)}%"></i></div></div>
      <div class="sum"><span>Subtotal</span><span>${money(sub)}</span></div>
      <p class="note">Shipping (cheapest of USPS, UPS and others for your address) and tax are shown before you pay. Guest checkout — no account needed.</p>
      <button class="btn block" disabled>Checkout (disabled in preview)</button>
      <p class="note" style="margin-top:12px">This is a design preview. To buy, visit <a href="https://happyroosterkeywest.com/shop/">happyroosterkeywest.com</a>.</p>`;
  }
  $("#cart").addEventListener("click", e => {
    const q = e.target.closest("[data-q]"), r = e.target.closest("[data-rm]"); if (!q && !r) return;
    const v = cart.get(); const k = (q || r).dataset.q ? q.dataset.k : r.dataset.rm; const l = v.find(x => x.k === k);
    if (r) v.splice(v.indexOf(l), 1); else { l.qty += +q.dataset.q; if (l.qty < 1) v.splice(v.indexOf(l), 1); }
    cart.set(v); render();
  });
  render();
};

document.addEventListener("DOMContentLoaded", () => {
  header();
  rooster();
  $$("form.signup-form").forEach(f => f.addEventListener("submit", e => { e.preventDefault(); f.innerHTML = "<p><b>Thanks!</b> (Preview only — nothing was saved.)</p>"; }));
  const page = document.body.dataset.page;
  if (P[page]) P[page]().catch(err => console.error(err));
});
})();
