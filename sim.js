// Heiße Kufen — Gefecht: Flugführung, Bodentruppen, Geschosse, Geld, Einsatzleiter-KI (ohne Grafik)
'use strict';
if (typeof require !== 'undefined' && typeof HK === 'undefined') globalThis.HK = require('./map.js');
{
const { clamp, mix, sstep, TAU } = HK, G = 9.81, hyp = Math.hypot, R01 = Math.random;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const yawOf = (dx, dz) => Math.atan2(-dx, -dz);        // Modelle schauen nach -z
const CLS = { i: 0, l: 1, h: 2, a: 3 };
let uid = 1;

class Sim {
  constructor(o) {
    this.map = o.map; this.time = 0; this.units = []; this.airs = []; this.proj = []; this.wrecks = []; this.ev = []; this.later = [];
    this.goal = o.goal || 100; this.tick = HK.TICK; this.over = null; this.hold = -1; this.leader = -1;
    const Z = this.map.zone; this.hz = { x: Z.x, z: Z.z, tx: Z.x, tz: Z.z, r: 15, t: 0 }; this.moveHZ(true);
    this.teams = HK.TEAMS.map((T, i) => ({ id: i, money: 620, pts: 0, heads: 0, zh: 0, inc: 1, ai: null, think: 2 + i * 1.3, want: null, fs: HK.FS.start, cards: {}, up: {}, st: { kills: 0, lost: 0, fly: 0, down: 0, air: 0, med: 0, earn: 0 } }));
    this.sea = this.map.sea; for (const T of this.teams) for (const a of HK.fleet(T.id, this.sea)) T.cards[a.id] = { ready: 0, out: 0, down: 0 };
    (o.ai || []).forEach((d, i) => { if (d) { this.teams[i].ai = d; this.teams[i].inc = d.inc } });
    this.calm = (o.ai || []).some(d => d && d.calm); // auf Leicht verbünden sich die Gegner nicht gegen dich
    if (o.up) this.teams[o.me].up = o.up;
    this.me = o.me ?? -1; this.ships = []; this.subs = []; this.inside = []; this.navy = []; this.rigs = []; this.cv = []; this.esc = []; if (this.sea) this.fleet();
  }
  // ================= Marine: je Fraktion ein Flugzeugträger und ein Begleitschiff
  fleet() { const C = HK.CV, rot = (v, a) => ({ x: v.x * Math.cos(a) - v.z * Math.sin(a), z: v.x * Math.sin(a) + v.z * Math.cos(a) });
    this.teams.forEach((T, i) => { const B = this.map.bases[i], f = rot({ x: -B.x, z: -B.z }, C.tw), E = rot(B, .56), mk = o => { const s = { id: uid++, ship: 1, t: i, cl: 'h', off: 0, vx: 0, vz: 0, cdw: [R01() * 4, R01()], cos: Math.cos(o.yaw), sin: Math.sin(o.yaw), mhp: o.hp, wd: [], wv: 0, tl: 0, ...o }; this.ships.push(s); return s };
      this.cv[i] = mk({ kind: 'cv', x: B.x * C.R0, z: B.z * C.R0, y: C.y, yaw: yawOf(f.x, f.z), L: C.L, W: 54, hp: C.hp, name: C.name[i], U: { w: ['ssam', 'ciws'], val: 210 } });
      this.esc[i] = mk({ kind: 'esc', x: E.x * 218, z: E.z * 218, y: 4, yaw: yawOf(-E.z, E.x), L: 104, W: 15, hp: 1700, name: HK.A['art' + i].name, U: { w: ['ssam', 'ciws'], val: 150 } }); this.esc[i].gt = 6 + i * 2;
      const Q = rot(B, Math.PI / 3); this.rigs.push({ id: i, x: Q.x * HK.RIG.R, z: Q.z * HK.RIG.R, own: -1, by: -1, p: 0 }); T.sqT = 1 + i * .4 }) }
  // ================= Schnellboote: fahren auf dem Ring um die Insel, nehmen Bohrinseln ein und kämpfen selbstständig
  launchBoat(t, k = 0, rig = -1) { const s = this.cv[t], sd = this.rel(s, 0, 0)[0] > 0 ? 1 : -1, [x, z] = this.loc(s, sd * 39, 50 - k * 34), lv = this.teams[t].up['pat' + t] || 0, hp = HK.BOAT.hp * (1 + .12 * lv), b = { id: uid++, nav: 1, t, cl: 'l', U: HK.BOAT, ty: 'pat' + t, x, z, y: this.map.water, yaw: s.yaw, v: 5, vx: 0, vz: 0, hp, mhp: hp, st: 'go', cdw: [R01(), 3 + R01() * 5], think: .5 + R01(), rol: 0, yr: 0, tyaw: s.yaw, rig: rig >= 0 ? rig : t, ord: rig >= 0 ? this.time + 40 : 0, dr: R01() < .5 ? 1 : -1, cov: 1, sup: 0, raid: R01() < .62 }; this.navy.push(b); this.ev.push({ t: 'splash', x, z }); return b }
  boatStep(u, dt) {
    const M = this.map; u.think -= dt; for (let i = 0; i < 2; i++) u.cdw[i] -= dt;
    if (u.think <= 0) { u.think = .5 + R01() * .4; this.pick(u); let b = 0, bs = -1e9; const th = Math.atan2(u.z, u.x); for (const g of this.rigs) { const arc = Math.abs(wrap(Math.atan2(g.z, g.x) - th)) * 190, own = this.navy.filter(o => o !== u && o.t === u.t && o.rig === g.id).length, foe = this.navy.filter(o => o.t !== u.t && hyp(o.x - g.x, o.z - g.z) < 90).length, s = -arc * .0021 + (g.own === u.t ? foe ? .9 : u.raid ? -.4 : .35 : 1.15) - own * .45 + (g.id === u.rig ? .45 : 0) + (u.ord > this.time && g.id === u.rig ? 4 : 0) + (g.own === this.leader && u.t !== this.leader ? .3 : 0); if (s > bs) { bs = s; b = g.id } } if (b !== u.rig) { u.rig = b; u.ord = 0 } }
    const g = this.rigs[u.rig], th = Math.atan2(u.z, u.x), tp = Math.atan2(g.z, g.x), dl = wrap(tp - th), dg = hyp(g.x - u.x, g.z - u.z); let tx, tz;
    if (dg > 74 && Math.abs(dl) > .2) { const q = th + clamp(dl, -.2, .2), R = 189 + (u.id % 3) * 5; tx = Math.cos(q) * R; tz = Math.sin(q) * R } else { const q = Math.atan2(u.z - g.z, u.x - g.x) + .62 * u.dr, R = 36 + (u.id % 3) * 6; tx = g.x + Math.cos(q) * R; tz = g.z + Math.sin(q) * R }
    let dx = tx - u.x, dz = tz - u.z, n = hyp(dx, dz) || 1; dx /= n; dz /= n; const push = (x, z, k) => { const l = hyp(x, z) || 1; dx += x / l * k; dz += z / l * k };
    for (const s of this.ships) { const d = this.hullDist(s, u.x, u.z); if (d < 22) { const [l, f] = this.rel(s, u.x, u.z), a = Math.abs(l) - s.W / 2, b = Math.abs(f) - s.L / 2, [X, Z] = this.loc(s, a > b ? Math.sign(l) * 9e3 : 0, a > b ? 0 : Math.sign(f) * 9e3); push(X - s.x, Z - s.z, 2.4 * (1 - d / 22)) } }
    if (dg < 24) push(u.x - g.x, u.z - g.z, 3 * (1 - dg / 26)); const sh = M.sd(u.x, u.z); if (sh < 17) push(u.x, u.z, 3 * (1 - sh / 18)); for (const o of this.navy) if (o !== u) { const q = hyp(o.x - u.x, o.z - u.z); if (q < 17) push(u.x - o.x, u.z - o.z, 1.7 * (1 - q / 17)) }
    const w = wrap(yawOf(dx, dz) - u.yaw), yr = clamp(w * 1.7, -.95, .95); u.yr += (yr - u.yr) * Math.min(1, dt * 2.6); u.yaw += u.yr * dt; const sp = HK.BOAT.sp * clamp(1.15 - Math.abs(w) * .3, .5, 1) * (u.hp < u.mhp * .35 ? .7 : 1); u.v += (sp - u.v) * Math.min(1, dt * .9); u.vx = -Math.sin(u.yaw) * u.v; u.vz = -Math.cos(u.yaw) * u.v; u.x += u.vx * dt; u.z += u.vz * dt; u.rol += (u.yr * .3 - u.rol) * Math.min(1, dt * 3);
    const e = u.tgt; if (e && !e.gone && !e.dead && e.st !== 'down' && e.st !== 'evac' && e.st !== 'fall' && !(e.ship && e.off)) { const W = HK.W[u.U.w[u.wi]], d = hyp(e.x - u.x, e.z - u.z), yt = yawOf(e.x - u.x, e.z - u.z); u.tyaw += clamp(wrap(yt - u.tyaw), -3 * dt, 3 * dt); if (d < W.r && u.cdw[u.wi] <= 0 && Math.abs(wrap(yt - u.tyaw)) < .4) if (this.fire(u, u.wi, e)) u.cdw[u.wi] = W.cd * (.85 + R01() * .3) } else { u.tgt = null; u.tyaw += clamp(wrap(u.yaw - u.tyaw), -2 * dt, 2 * dt) } }
  // Bohrinsel gehört dem, der dort allein die meisten Boote hat
  rigStep(g, dt) { const n = [0, 0, 0]; for (const u of this.navy) if (hyp(u.x - g.x, u.z - g.z) < HK.RIG.r) n[u.t]++; const m = Math.max(...n), t = n.indexOf(m), solo = m > 0 && n.filter(q => q === m).length === 1; g.n = n; g.fight = n.filter(Boolean).length > 1;
    if (!solo) return; if (t === g.own) { g.p = Math.min(1, g.p + dt * .2); g.by = t; return } if (g.own >= 0) { g.p -= dt * .16 * Math.min(2, m); if (g.p <= 0) { const o = g.own; g.own = -1; g.p = 0; g.by = t; this.ev.push({ t: 'rig', g, own: -1, old: o }) } return } if (g.by !== t) { g.by = t; g.p = 0 } g.p += dt * .2 * Math.min(2, m); if (g.p >= 1) { g.p = 1; g.own = t; this.ev.push({ t: 'rig', g, own: t }); this.earn(t, 40, 'Bohrinsel', g.x, g.z) } }
  navyStep(dt) { for (const T of this.teams) { const n = this.navy.filter(u => u.t === T.id).length; if (n >= HK.BOAT.free) { T.sqT = Math.max(T.sqT, 22); continue } T.sqT -= dt; if (T.sqT <= 0 && !this.cv[T.id].off) { this.launchBoat(T.id, n); T.sqT = 6 } }
    for (const u of this.navy) if (!u.dead) this.boatStep(u, dt); if (this.navy.some(u => u.dead)) this.navy = this.navy.filter(u => !u.dead); for (const g of this.rigs) this.rigStep(g, dt) }
  // Zerstörer feuern von sich aus auf Boote und auf Truppen an Land
  gunStep(s, dt) { s.gt -= dt; if (s.gt > 0) return; s.gt = (8 + R01() * 4) * (this.calm && s.t !== this.me ? 1.7 : 1); let e = null, b = 150; for (const u of this.navy) if (u.t !== s.t) { const d = hyp(u.x - s.x, u.z - s.z); if (d < b) { b = d; e = u } }
    if (!e) { const L = this.units.filter(u => u.t !== s.t && u.st === 'go' && hyp(u.x - s.x, u.z - s.z) < 275 && !this.units.some(o => o.t === s.t && hyp(o.x - u.x, o.z - u.z) < 13)); if (L.length) { const lead = L.filter(u => u.t === this.leader); e = (lead.length && R01() < .6 ? lead : L)[Math.floor(R01() * (lead.length && R01() < .6 ? lead.length : L.length))] || L[0] } } if (!e) { s.gt = 2.5; return }
    const mv = e.nav ? 2.4 : 0; s.aim = yawOf(e.x - s.x, e.z - s.z); for (let i = 0; i < 3; i++) this.later.push({ at: this.time + .3 + i * .55, f: () => { if (s.off > 0) return; const q = R01() * TAU, k = Math.sqrt(R01()) * 8.5, X = e.x + (e.vx || 0) * mv + Math.cos(q) * k, Z = e.z + (e.vz || 0) * mv + Math.sin(q) * k; this.shoot(s, HK.W.dgun, null, X, this.ground(X, Z), Z) } }) }
  loc(s, x, f) { return [s.x + s.cos * x - s.sin * f, s.z - s.sin * x - s.cos * f] }
  rel(s, X, Z) { const dx = X - s.x, dz = Z - s.z; return [s.cos * dx - s.sin * dz, -s.sin * dx - s.cos * dz] }
  deckAt(x, z) { for (const s of this.cv) { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > 14400) continue; const [l, f] = this.rel(s, x, z), D = HK.CV.deck; if (f > -115 && f < 115 && l > HK.deckEdge(D.l, f) && l < HK.deckEdge(D.r, f)) return HK.deckY(s.t, f) } return null }
  hullDist(s, x, z) { const [l, f] = this.rel(s, x, z); return hyp(Math.max(0, Math.abs(l) - s.W / 2), Math.max(0, Math.abs(f) - s.L / 2)) }
  shipNear(t, x, z, max) { let b = null, bd = max; for (const s of this.ships) if (s.t !== t && !s.off) { const d = this.hullDist(s, x, z); if (d < bd) { bd = d; b = s } } return b }
  // Sichtbare Schäden: je 7 % Verlust ein Einschlagloch an der getroffenen Stelle, Reparatur schließt sie wieder
  wound(s, n, x, z, torp) { const q = s.mhp * .07; s.wa = (s.wa || 0) + n; if (s.wa < q) return; let [l, f] = x === undefined ? [(R01() - .5) * s.W, (R01() - .5) * s.L * .8] : this.rel(s, x, z); if (torp) s.tl = clamp((s.tl || 0) + Math.sign(l) * .014, -.05, .05); const T = HK.CV.tower, cv = s.kind === 'cv';
    for (let i = 0; s.wa >= q && i < 4; i++) { s.wa -= q; if (s.wd.length >= 13) s.wd.shift(); let L = l + (i ? (R01() - .5) * 20 : 0), F = clamp(f + (i ? (R01() - .5) * 34 : 0), -s.L * .44, s.L * .44); if (cv) { L = clamp(L, HK.deckEdge(HK.CV.deck.l, F) + 3.5, HK.deckEdge(HK.CV.deck.r, F) - 3.5); if (Math.abs(L - T.x) < 9 && Math.abs(F - T.f) < 22) L -= 13 } else { L = clamp(L, -3.4, 3.4); F = clamp(F, -34, 30) } s.wd.push({ l: L, f: F, y: cv ? HK.deckY(s.t, F) : F > -30 && F < 5 ? 10.3 : 6.9, a: R01() * 6, k: .8 + R01() * .45, t: this.time }) } s.wv++; s.wa = Math.min(s.wa, q) }
  hurtShip(s, n, t, x, z, torp) { if (s.off > 0 || this.over) return; this.wound(s, n, x, z, torp); s.hp -= n; s.hitT = this.time; const bo = t >= 0 && s.t === this.leader ? 1.5 : 1; if (t >= 0) { s.pay = (s.pay || 0) + n * .045 * bo; if (s.pay >= 15) { this.earn(t, Math.round(s.pay), 'Schiff', s.x, s.z); s.pay = 0 } }
    if (s.hp > 0) return; s.hp = 0; s.len = s.off = s.kind === 'cv' ? 32 : 60; if (t >= 0) { this.earn(t, Math.round((s.kind === 'cv' ? 170 : 120) * bo), 'Schiff', s.x, s.z); this.teams[t].st.kills++ } this.ev.push({ t: 'shipdown', s, by: t });
    this.say(s.t, s.kind === 'cv' ? `${s.name}: Flugdeck getroffen! ${Math.round(s.len / HK.TEMPO)} Sekunden kein Flugbetrieb.` : `${s.name} außer Gefecht!`); if (t === this.me) this.ev.push({ t: 'radio', txt: s.kind === 'cv' ? `Volltreffer! Flugdeck von ${HK.TEAMS[s.t].name} fällt aus.` : `${s.name} von ${HK.TEAMS[s.t].name} außer Gefecht!` }) }
  shipStep(s, dt) { s.wr = (s.wr || 0) - dt; if (s.wr <= 0 && s.off <= 0 && s.wd.length > Math.ceil((1 - s.hp / s.mhp) / .07)) { s.wd.shift(); s.wv++; s.wr = 1.4 } s.tl *= 1 - dt * (s.off > 0 ? 0 : .012); if (s.off > 0) { s.off -= dt; if (s.off <= 0) { s.off = 0; s.hp = s.mhp * .6; this.say(s.t, s.kind === 'cv' ? `${s.name}: Flugdeck wieder klar.` : `${s.name} ist repariert.`) } return } s.hp = Math.min(s.mhp, s.hp + s.mhp * .0022 * dt); if (s.kind === 'esc') this.gunStep(s, dt);
    for (let i = 0; i < 2; i++) { s.cdw[i] -= dt; if (s.cdw[i] > 0) continue; const w = HK.W[s.U.w[i]]; let e = null, b = w.r; for (const a of this.airs) if (a.t !== s.t && !a.boat && a.st !== 'fall' && !a.on && !a.gone) { const d = hyp(a.x - s.x, a.z - s.z); if (d < b) { b = d; e = a } } if (!e && i) for (const u of this.navy) if (u.t !== s.t) { const d = hyp(u.x - s.x, u.z - s.z); if (d < b) { b = d; e = u } } if (!e) { s.cdw[i] = .4; continue } if (this.fire(s, i, e)) s.cdw[i] = w.cd * (.85 + R01() * .3); else s.cdw[i] = .4 } }
  naval(t, id, li, x, z, free) { const A = HK.A[id], T = this.teams[t], c = this.price(t, id, li), p = this.snap(x, z, id, li), E = this.esc[t]; if (!p || T.money < c && !free) return null; if (!free) { T.money -= c; T.fs -= A.sw || 0 } T.st.fly++; const C = T.cards[id], lv = T.up[id] || 0; C.len = A.turn * (1 - .1 * lv); C.ready = this.time + C.len; C.down = 0; const pw = 1 + .1 * lv, W = { ...HK.W[A.w[0]], sw: A.sw }; W.d = W.d.map(q => q * pw);
    if (A.act === 'boats') { const n = Math.min(3, Math.max(1, HK.BOAT.max + 1 - this.navy.filter(u => u.t === t).length)); for (let i = 0; i < n; i++) this.later.push({ at: this.time + i * .7, f: () => { if (!this.cv[t].off) this.launchBoat(t, i, p.rig) } }); this.say(t, `${A.name}: ${n > 1 ? n + ' Boote' : 'ein Boot'} zu Wasser.`) }
    else if (A.act === 'art') { for (let i = 0; i < 10; i++) this.later.push({ at: this.time + .4 + i * .7, f: () => { if (E.off > 0) return; const q = R01() * TAU, k = Math.sqrt(R01()) * 13, X = p.x + Math.cos(q) * k, Z = p.z + Math.sin(q) * k; this.shoot(E, W, null, X, this.ground(X, Z), Z) } }); this.say(t, `${A.name}: Feuerauftrag angenommen, zehn Granaten.`) }
    else if (A.act === 'cruise') { this.shoot(E, W, null, p.x, this.ground(p.x, p.z), p.z); this.proj[this.proj.length - 1].ship = p.ship; this.say(t, `${A.name} ist gestartet.`) }
    else { const s = p.ship, sd = R01() < .5 ? -1 : 1, [X, Z] = this.loc(s, sd * 108, -10 + R01() * 50); this.subs.push({ id: uid++, t, ty: id, s, x: X, z: Z, yaw: yawOf(s.x - X, s.z - Z), tm: 0, n: 0, W, y: -9 }); this.say(t, `${A.name}: gehen auf Sehrohrtiefe.`) }
    this.ev.push({ t: 'naval', id, p, tm: t }); return { naval: 1, A, t } }
  subStep(u, dt) { u.tm += dt; u.y = u.tm < 2 ? mix(-10, -1.9, sstep(0, 2, u.tm)) : u.tm > 5.2 ? mix(-1.9, -10, sstep(5.2, 7.4, u.tm)) : -1.9; if (u.n < 2 && u.tm > 2.4 + u.n * .9) { const f = (u.n ? 1 : -1) * 22, [X, Z] = this.loc(u.s, 0, f), dx = X - u.x, dz = Z - u.z, d = hyp(dx, dz), k = (d - u.s.W / 2) / d; u.n++; this.shoot({ x: u.x + dx / d * 28, z: u.z + dz / d * 28, y: -3.2, cl: 'l', t: u.t }, u.W, null, u.x + dx * k, -1, u.z + dz * k) } if (u.tm > 7.5) u.gone = 1 }
  // Luftkissenboot: außen um die Insel, dann auf den Strand
  boat(a, dt) { a.tm += dt; const p = a.st === 'in' ? a.w1 && a.wi || a.lz : a.w2 ? a.hm : a.wi, RI = 171, g0 = this.map.h(a.x, a.z), gy = Math.max(g0, this.map.water); if (hyp(a.wi.x - a.x, a.wi.z - a.z) < 17) { if (a.st === 'in') a.w1 = 0; else if (a.st === 'out') a.w2 = 1 } if (a.st === 'unload') { a.v = 0; a.ev -= dt; while (a.ev <= 0 && a.load.length) { const q = a.load.pop(), s = -Math.sin(a.yaw), c = -Math.cos(a.yaw); this.spawn(a.t, q, a.x + s * 7, a.z + c * 7, { yaw: a.yaw, run: 1, way: { x: a.x + s * 24 + (R01() - .5) * 8, z: a.z + c * 24 + (R01() - .5) * 8 } }); a.ev += 1.5 } if (!a.load.length && a.ev < -1) { a.st = 'out'; a.tm = 0; this.say(a.t, `${a.A.name}: Fahrzeuge sind an Land.`) } return }
    const th = Math.atan2(a.z, a.x), tp = Math.atan2(p.z, p.x), dl = wrap(tp - th), r = hyp(a.x, a.z); let tx = p.x, tz = p.z, back = false; if (Math.abs(dl) > .1 && !(a.st === 'in' && a.w1) && !a.w2) { const q = th + clamp(dl, -.32, .32), R = r < RI - 12 ? RI : Math.max(RI, r - 26); tx = Math.cos(q) * R; tz = Math.sin(q) * R } if (a.st === 'out' && r < RI - 6) { const R = RI + 6; tx = Math.cos(th) * R; tz = Math.sin(th) * R; back = a.tm < 3.2 }
    const d = hyp(p.x - a.x, p.z - a.z), yt = yawOf(tx - a.x, tz - a.z) + (back ? Math.PI : 0), dy = wrap(yt - a.yaw); a.yr = (a.yr || 0) + (clamp(dy * 1.5, -.95, .95) - (a.yr || 0)) * Math.min(1, dt * 3); a.yaw += a.yr * dt; const sp = a.A.sp * clamp(1.3 - Math.abs(dy) * .6, .3, 1) * (a.st === 'in' && !a.w1 ? clamp(d / 26, .22, 1) : 1); a.v = (a.v || 0) + (sp - (a.v || 0)) * Math.min(1, dt * 1.3); const l = hyp(tx - a.x, tz - a.z) || 1, k = back ? 1 : .55, hx = -Math.sin(a.yaw), hz = -Math.cos(a.yaw); let ux = mix(hx, (tx - a.x) / l, k), uz = mix(hz, (tz - a.z) / l, k); const n = hyp(ux, uz) || 1; a.vx = ux / n * a.v; a.vz = uz / n * a.v; a.x += a.vx * dt; a.z += a.vz * dt; a.rol = a.yr * .06; a.pit = 0; a.y += (gy + .35 - a.y) * Math.min(1, dt * 6); a.alt = 0;
    if (a.st === 'in' && !a.w1 && d < 4) { a.st = 'unload'; a.ev = .7; a.tm = 0; this.ev.push({ t: 'touch', a }); this.say(a.t, `${a.A.name}: am Strand, Rampe runter!`) } if (a.st === 'out' && hyp(a.hm.x - a.x, a.hm.z - a.z) < 14) this.back(a) }
  say(team, txt, x, z) { if (team === this.me) this.ev.push({ t: 'radio', txt, x, z }) }
  earn(t, n, why, x, z) { const T = this.teams[t]; T.money += n; T.st.earn += n; if (t === this.me && x !== undefined && n >= 10) this.ev.push({ t: 'cash', n: Math.round(n), x, z, why }) }

  // ================= Hot Zone, Wertung, Geld
  moveHZ(first) { const Z = this.map.zone, h = this.hz, a = R01() * TAU, r = Math.sqrt(R01()) * (Z.r - h.r); h.tx = Z.x + Math.cos(a) * r; h.tz = Z.z + Math.sin(a) * r; h.t = 34; if (first) { h.x = h.tx; h.z = h.tz } else { this.ev.push({ t: 'hz' }); for (const u of this.units) if (u.inZ && R01() < .55) u.goal = null } }
  score(dt) {
    const h = this.hz, Z = this.map.zone; h.t -= dt; if (h.t <= 0) this.moveHZ();
    const k = Math.min(1, dt * .8); h.x += (h.tx - h.x) * k; h.z += (h.tz - h.z) * k;
    for (const T of this.teams) T.heads = T.zh = 0;
    for (const u of this.units) { if (u.st === 'down' || u.st === 'evac') continue; const T = this.teams[u.t], n = u.U.k; T.heads += n; u.inZ = u.st !== 'chute' && u.st !== 'seil' && hyp(u.x - Z.x, u.z - Z.z) < Z.r; u.inH = u.inZ && hyp(u.x - h.x, u.z - h.z) < h.r; if (u.inZ) T.zh += u.inH ? 2 * n : n }
    for (const u of this.inside) this.teams[u.t].heads += u.U.k;
    for (const a of this.airs) if (a.load && a.st !== 'fall') for (const l of a.load) this.teams[a.t].heads += HK.U[l].k;
    for (const T of this.teams) { const lead = Math.max(...this.teams.map(o => o.pts)), back = clamp((lead - T.pts) / this.goal, 0, .6); T.money += HK.EVEN[(this.sea ? 1 : 0) + (this.map.city ? 2 : 0)][T.id] * (17 + Math.min(T.zh, 40) * .2 + back * 22 + this.rigs.reduce((q, g) => q + (g.own === T.id ? HK.RIG.pay : 0), 0)) * T.inc * dt * (T.up.geld ? 1 + .06 * T.up.geld : 1) }
    this.tick -= dt; if (this.tick <= 0) { this.tick += HK.TICK;
      const s = [...this.teams].sort((a, b) => b.zh - a.zh), old = this.hold; this.hold = s[0].zh > 0 && s[0].zh > s[1].zh ? s[0].id : -1;
      if (this.hold >= 0) { s[0].pts++; if (s[0].pts >= this.goal) { this.over = { win: s[0].id }; this.ev.push({ t: 'over' }) } }
      if (this.hold !== old) this.ev.push({ t: 'hold', id: this.hold });
      const p = [...this.teams].sort((a, b) => b.pts - a.pts); this.leader = p[0].pts - p[1].pts >= 8 && !(this.calm && p[0].id === this.me) ? p[0].id : -1 }
  }

  // ================= Einsatz befehlen
  can(t, id) { const T = this.teams[t], A = HK.A[id], c = T.cards[id]; return !this.over && A.t === t && !!c && !c.out && c.ready <= this.time && !this.shut(t, id) && this.lack(t, id) <= 0 }
  // Sekunden, bis genug Freigaben für diese Karte da sind
  lack(t, id) { const n = HK.A[id].sw - this.teams[t].fs; return n > 1e-6 ? n * HK.FS.t : 0 }
  shut(t, id) { if (!this.sea) return 0; const A = HK.A[id]; return A.deck || A.boat || A.act === 'boats' ? this.cv[t].off : A.act === 'art' || A.act === 'cruise' ? this.esc[t].off : 0 }
  price(t, id, li) { const A = HK.A[id]; return A.cost + (A.load ? A.load[li || 0].c : 0) }
  // Nächste brauchbare Stelle zum angetippten Punkt suchen
  snap(x, z, id, li) {
    const A = HK.A[id], M = this.map, r0 = hyp(x, z);
    if (A.act === 'boats') { let b = null, bd = 1e9; for (const g of this.rigs) { const q = hyp(g.x - x, g.z - z); if (q < bd) { bd = q; b = g } } return { x: b.x, z: b.z, mode: 'luft', rig: b.id } }
    if (A.act === 'sub') { const s = this.cv[A.load[li || 0].foe]; return s.off ? null : { x: s.x, z: s.z, mode: 'torp', ship: s } }
    if (A.boat) { const a0 = Math.atan2(z, x); for (let i = 0; i < 34; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .045, R = M.shore(a) - 6, X = Math.cos(a) * R, Z = Math.sin(a) * R, ok = [[0, 0], [-9, 0], [-17, 0], [-9, 7], [-9, -7]].every(([u, v]) => { const x = X + Math.cos(a) * u - Math.sin(a) * v, z = Z + Math.sin(a) * u + Math.cos(a) * v; return !M.inWood(x, z) && M.nearHouse(x, z) > 3 }); if (ok && !this.airs.some(b => b.boat && b.st !== 'out' && hyp(b.lz.x - X, b.lz.z - Z) < 22)) return { x: X, z: Z, mode: 'strand' } } return null }
    if (this.sea && (A.role === 'S' || A.role === 'K' && !A.load || A.role === 'F' && !['cap', 'drop', 'orbit'].includes(A.act))) { const s = this.shipNear(HK.A[id].t, x, z, 30); if (s) return { x: s.x, z: s.z, mode: 'luft', ship: s } }
    { const pl = this.sea && (A.role !== 'T' && A.role !== 'M' && !A.load) ? 262 : M.play; if (r0 > pl) { x *= pl / r0; z *= pl / r0 } } if (A.role === 'S') return { x, z, mode: 'luft' };
    if (A.role === 'F') return { x, z, mode: 'luft' }; if (A.role === 'K' && !A.load) return { x, z, mode: 'luft' };
    const L0 = A.load && A.load[li || 0]; if (M.towers.length && !(L0 && L0.v && L0.v.length)) { const o = M.roofOf(x, z, 1); if (o && o.h >= 9 && (A.R <= o.pad || L0)) { if (this.airs.some(a => a.lz && a.lz.roof === o && a.st !== 'fall' && a.st !== 'out')) return null; return { x: o.x, z: o.z, mode: A.R <= o.pad ? 'land' : 'seil', roof: o } } }
    const L = A.load && A.load[li || 0], veh = L && L.v && L.v.length, busy = (X, Z) => this.airs.some(a => a.lz && a.st !== 'fall' && a.st !== 'out' && a.lz.mode !== 'luft' && hyp(a.lz.x - X, a.lz.z - Z) < (a.A.R + A.R) * .8);
    const R = L && L.sling ? 6 : A.R, look = (max, want) => { for (let r = 0; r <= max; r += 2.5) for (let i = 0, n = Math.max(1, Math.ceil(r * 1.6)); i < n; i++) { const a = i / n * TAU + 1.6, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (M.lz(X, Z, R) === want && !busy(X, Z)) return { x: X, z: Z, mode: L && L.sling ? 'haken' : want } } };
    return look(veh || A.role === 'M' ? 50 : 9, 'land') || (veh || A.role === 'M' ? null : look(14, 'seil')) || (veh ? null : look(60, 'land'));
  }
  danger(t, x, z, air) { let d = 0; for (const u of this.units) { if (u.t === t || u.st === 'down' || u.st === 'evac') continue; const q = hyp(u.x - x, u.z - z); for (const w of u.U.w) { const W = HK.W[w]; if (air ? W.d[3] > 0 : W.d[0] > 0 && !W.min) { const r = W.r * (air ? 1 : .95); if (q < r) d += W.d[air ? 3 : 0] * W.n * W.acc / W.cd * (1.2 - q / r) } } }
    if (air) for (const s of this.ships) if (s.t !== t && !s.off && hyp(s.x - x, s.z - z) < 122) d += 26;
    if (air) for (const a of this.airs) if (a.t !== t && a.A.act === 'cap' && hyp(a.cx - x, a.cz - z) < 110) d += 40; return d }
  rate(t, p, id) { const A = HK.A[id], B = this.map.bases[t]; if (A.role === 'S') { if (A.boat) { const h = this.cv[t], dl = Math.abs(wrap(Math.atan2(p.z, p.x) - Math.atan2(h.z, h.x))); return { d: clamp(this.danger(t, p.x, p.z, false) * .7 / 90, 0, 1), eta: Math.round((Math.max(0, dl - .2) * 158 + 130) / A.sp + 3) } } return { d: 0, eta: A.act === 'boats' ? Math.round(hyp(this.cv[t].x - p.x, this.cv[t].z - p.z) / HK.BOAT.sp) : A.act === 'art' ? 5 : A.act === 'sub' ? 6 : Math.round(hyp(this.esc[t].x - p.x, this.esc[t].z - p.z) / 84 + 2) } } let d = this.danger(t, p.x, p.z, true) + (p.mode === 'luft' ? 0 : this.danger(t, p.x, p.z, false) * .35), D = A.role === 'F' ? 405 : 330; for (let i = 1; i < 6; i++) d += this.danger(t, p.x + B.x * i * 14, p.z + B.z * i * 14, true) * .16; const hm = this.sea && A.deck; return { d: clamp(d / 90, 0, 1), eta: Math.round((hm ? hyp(this.cv[t].x - p.x, this.cv[t].z - p.z) : D) / A.sp + (A.role === 'F' ? hm ? 8 : 1 : hm ? 7 : 4)) } }

  launch(t, id, li, x, z, free) {
    if (!this.can(t, id)) return null; li = li || 0; if (HK.A[id].role === 'S' && !HK.A[id].boat) return this.naval(t, id, li, x, z, free); const A = HK.A[id], T = this.teams[t], c = this.price(t, id, li); if (T.money < c && !free) return null;
    const p = this.snap(x, z, id, li); if (!p) return null; const L = A.load && A.load[li]; if (L && T.heads + HK.heads(L) > HK.CAP + 4) return null;
    if (!free) { T.money -= c; T.fs -= A.sw || 0 } T.cards[id].out = 1; T.st.fly++;
    const B = this.map.bases[t], lv = T.up[id] || 0, plane = A.role === 'F', D = plane ? 405 : 330;
    // leicht versetzter Anflug, damit nicht alle hintereinander fliegen
    let bx = B.x, bz = B.z; const s = (R01() - .5) * .5, cs = Math.cos(s), sn = Math.sin(s); [bx, bz] = [bx * cs - bz * sn, bx * sn + bz * cs];
    const X = p.x * .35 + bx * D, Z = p.z * .35 + bz * D, dx = p.x - X, dz = p.z - Z, dl = hyp(dx, dz), hp = A.hp * (1 + .12 * lv), load = L ? [...(L.v || []), ...Object.entries(L.g).flatMap(([k, n]) => Array(n).fill(k))] : null;
    const cruise = plane ? { gun: 40, rock: 40, bomb: 58, cluster: 34, cap: 62, drop: 54, orbit: 66 }[A.act] : L && !L.sling && A.id !== 'osprey' || A.role === 'M' ? 17 + A.R * .55 : 24 + A.R * .7;
    const a = { id: uid++, t, ty: id, A, plane, x: X, z: Z, y: this.map.h(X, Z) * .3 + cruise + 12, vx: dx / dl * (plane ? A.sp : Math.min(A.sp, 46)), vz: dz / dl * (plane ? A.sp : Math.min(A.sp, 46)), vy: 0, yaw: yawOf(dx, dz), pit: 0, rol: 0, hp, mhp: hp, st: 'in', lz: p, load, L, li, sling: !!(L && L.sling), cruise, fl: A.fl + (lv > 2 ? 1 : 0), cdw: A.w.map(() => R01() * .6), t0: this.time, tm: 0, psi: R01() * 6, dir: [dx / dl, dz / dl], cx: p.x, cz: p.z, on: false, n: ++T.st.air, ammo: A.ammo || 99, bx, bz, lx: X, ly: 0, lz2: Z, lvx: 0, lvz: 0, tilt: A.id === 'osprey' ? 1 : 0, stay: (A.stay || 0) * (1 + .1 * lv), cost: c };
    if (A.boat) { const s = this.cv[t], sd = this.rel(s, p.x, p.z)[0] > 0 ? 1 : -1, [X, Z] = this.loc(s, sd * 40, -30), [wx, wz] = this.loc(s, sd * 47, 104); Object.assign(a, { cl: 'l', w1: 1, wi: { x: wx, z: wz }, boat: 1, plane: false, x: X, z: Z, y: -.8, hm: { x: X, z: Z }, vx: 0, vz: 0, yaw: s.yaw, v: 0, cruise: 0 }) }
    else if (this.sea && A.deck) { const s = this.cv[t], q = this.berth(id), [X, Z] = this.loc(s, q[0], q[1]); Object.assign(a, { home: s, bt: q, x: X, z: Z, y: HK.deckY(t, q[1]), vx: 0, vz: 0, vy: 0, yaw: s.yaw, st: plane ? 'taxi' : 'deck', on: true, spool: 0, tilt: 0, lx: X, lz2: Z }) }
    if (this.map.city && !a.boat) { const sk = this.map.sky; if (plane) a.cruise = Math.max(a.cruise, sk + 8); else { a.cruise = Math.max(a.cruise, sk + 9); a.sky = sk + 9 } a.y = a.home ? a.y : Math.max(a.y, a.cruise + 8) }
    this.airs.push(a); this.ev.push({ t: 'launch', a }); this.say(t, a.home ? `${HK.TEAMS[t].call} ${a.n}, ${A.name}: ${plane ? 'rollt zum Start.' : 'lässt an.'}` : `${HK.TEAMS[t].call} ${a.n}, ${A.name}: im Anflug.`); return a;
  }
  berth(id) { const A = HK.A[id]; if (HK.CV.spot[id]) return HK.CV.spot[id]; const L = HK.fleet(A.t, true).filter(a => a.role === 'F' && a.deck && !a.vtol); return HK.CV.park[L.indexOf(A) % 3] }
  back(a, lost) { const T = this.teams[a.t], c = T.cards[a.ty], lv = T.up[a.ty] || 0; c.out = 0; c.len = a.A.turn * (1 - .1 * lv) * (lost ? 2.4 : a.home ? .7 : 1); c.ready = this.time + c.len; c.down = lost ? 1 : 0; a.gone = true }

  // ================= Flugführung
  // Beschleunigung statt Position: daraus ergeben sich Neigen, Abfangen und Schräglage von selbst
  fly(a, tx, ty, tz, vmax, dt, o = {}) {
    const big = clamp(a.A.R / 9, .6, 1.8), amax = (o.am || (a.A.id === 'osprey' || a.hov ? 12 : 8.5)) / Math.sqrt(big), dx = tx - a.x, dz = tz - a.z, d = hyp(dx, dz), vd = Math.min(vmax, Math.sqrt(2 * amax * .55 * d), d * .85);
    let ax = ((d > .05 ? dx / d * vd : 0) - a.vx) * 2.1, az = ((d > .05 ? dz / d * vd : 0) - a.vz) * 2.1; const al = hyp(ax, az); if (al > amax) { ax *= amax / al; az *= amax / al }
    a.ax = (a.ax || 0) + (ax - (a.ax || 0)) * Math.min(1, dt * 6 / Math.sqrt(big)); a.az = (a.az || 0) + (az - (a.az || 0)) * Math.min(1, dt * 6 / Math.sqrt(big));
    a.vx += a.ax * dt; a.vz += a.az * dt;
    const vyT = clamp((ty - a.y) * 1.25, -(o.sink || 8), 8); a.vy += clamp((vyT - a.vy) * 3, -9, 9) * dt;
    a.x += a.vx * dt; a.z += a.vz * dt; a.y += a.vy * dt;
    const v = hyp(a.vx, a.vz); let yt = o.face !== undefined && v < (o.fv || 16) ? o.face : v > 4 ? yawOf(a.vx, a.vz) : a.yaw;
    if (o.lock) yt = a.yaw; const dy = wrap(yt - a.yaw), rate = clamp(dy * 2.2, -1.9 / big, 1.9 / big); a.yr = (a.yr || 0) + (rate - (a.yr || 0)) * Math.min(1, dt * 5); a.yaw += a.yr * dt;
    const c = Math.cos(a.yaw), s = Math.sin(a.yaw), f = -s * a.ax - c * a.az, r = c * a.ax - s * a.az, vf = -s * a.vx - c * a.vz, vr = c * a.vx - s * a.vz;
    const pt = clamp(-(f * .82 + vf * .036) / G, -.42, .46) * (a.A.id === 'osprey' ? mix(1, .25, a.tilt) : 1), rt = clamp((r * .85 + vr * .03 - a.yr * vf * .35) / G, -.6, .6), k = Math.min(1, dt * 4.5 / big);
    a.pit += (pt - a.pit) * k; a.rol += (rt - a.rol) * k; return d;
  }
  // ================= Kampfanflug: die Bahn wird vom Landepunkt aus rückwärts gerechnet
  // Abfangen (Nase hoch, bremsen, senken), Querabfangen (Rumpf dreht quer) oder J-Hook (vorbei, steil herum, gegen die Anflugrichtung aufsetzen)
  shape(A, V, kind, side) {
    const big = clamp(A.R / 9, .6, 1.8), AT = 8 / Math.pow(big, .55), AN = 12.8 / Math.pow(big, .35), J = kind === 'jhook', tot = J ? 2.75 : 0, VJ = 29 / Math.pow(big, .12), P = [], dt = .05, end = 1.35; let x = 0, z = 0, y = 0, v = .3, trn = 0, tq = 0, at = 0;
    for (let i = 0; i < 700; i++) { const q = i * dt, tn = J && trn < tot && v > 6.2; let want = AT * (1.14 - .5 * sstep(1.2, 6, q)) * sstep(0, end, q), an = 0;
      if (tn) { tq += dt; an = AN * Math.min(1, tq / .5) * Math.min(1, (tot - trn) / .45 + .12); want = Math.min(want, 4.6); if (v > VJ) want = .4 }
      want *= clamp((V - v) / 5, 0, 1); at += clamp(want - at, -22 * dt, 22 * dt); const w = tn ? an / v : 0; P.push([x, z, y, v, at, an * side]);
      if (V - v < .7 && (!J || trn >= tot)) break;
      y -= side * w * dt; trn += w * dt; v += at * dt; x += Math.sin(y) * v * dt; z += Math.cos(y) * v * dt }
    const L = P[P.length - 1]; return { P, dt, kind, side, ey: L[2], b: L[0] * Math.cos(L[2]) - L[1] * Math.sin(L[2]), len: P.length * dt } }
  // Bahn so drehen, dass ihre Eingangsgerade durch den Hubschrauber läuft
  aim(S, a, p) { const px = a.x - p.x, pz = a.z - p.z, d = hyp(px, pz), y = yawOf(-px, -pz) - Math.asin(clamp(S.b / Math.max(d, 1), -.9, .9)), f = y - S.ey, c = Math.cos(f), s = Math.sin(f), L = S.P[S.P.length - 1], jx = p.x + L[0] * c + L[1] * s, jz = p.z - L[0] * s + L[1] * c; return { y, f, c, s, jx, jz, go: (jx - a.x) * -Math.sin(y) + (jz - a.z) * -Math.cos(y) } }
  // Höhenverlauf: tief anfliegen, über Bäume und Dächer hinweg, unten genug Luft für den Heckausleger
  prof(S, g, p, A, hang, cru, obs) { const gz = this.ground(p.x, p.z), n = S.P.length, H = new Array(n); let y0 = gz + hang, worst = 0;
    for (let i = 0; i < n; i++) { const q = i * S.dt, P = S.P[i], x = p.x + P[0] * g.c + P[1] * g.s, z = p.z - P[0] * g.s + P[1] * g.c, s = hyp(P[0], P[1]), tilt = hyp(P[4], P[5]) / G, tl = tilt / Math.sqrt(1 + tilt * tilt), gr = this.ground(x, z), o = s > A.R * .8 ? obs(x, z) : 0;
      const need = Math.max(gr + A.R * 1.02 * tl + (this.map.city && s > A.R * .8 ? 2 : .8), o ? gr + o + 1.8 + A.R * .3 * tl : 0), J = S.kind === 'jhook'; H[i] = Math.max(gz + hang + (cru - hang) * (J ? sstep(1.1, 6.2, q) : sstep(.7, 5.4, q)) + (J ? 3.5 : 2.2) * Math.sin(Math.PI * clamp((q - S.len * .55) / (S.len * .45), 0, 1)), need); y0 = Math.max(y0, need - 7.2 * q); worst = Math.max(worst, need - gr) }
    for (let i = 0; i < n; i++) H[i] = Math.max(H[i], y0); if (this.map.city) { const Q = H.slice(); for (let i = 3; i < n; i++) for (let j = -7; j <= 7; j++) H[i] = Math.max(H[i], (Q[i + j] ?? 0) - Math.abs(j) * .1 - Math.max(0, 14 - i) * .35) } const k = 9; const B = H.map((h, i) => { let u = 0, m = 0; for (let j = -k; j <= k; j++) { const e = H[clamp(i + j, 0, n - 1)]; u += e; m++ } return mix(h, u / m, Math.min(1, i / 12)) }); return { H: B, y0: y0 - gz, worst } }
  // Anflugart wählen: J-Hook nur ab und zu, am ehesten bei kleinen Maschinen und nur, wo Platz ist
  style(a, p, hang, obs) { const A = a.A, V = Math.min(A.sp, 48), d = hyp(a.x - p.x, a.z - p.z), pj = a.force ? a.force === 'jhook' ? 1 : 0 : p.mode === 'land' ? A.R < 6.5 ? .5 : A.R < 9.5 ? .38 : .2 : .16;
    if (R01() < pj) { const s0 = R01() < .5 ? 1 : -1; for (const sd of [s0, -s0]) { const S = this.shape(A, V, 'jhook', sd), g = this.aim(S, a, p); if (Math.abs(S.b) > d * .8 || g.go < -12) continue; const q = this.prof(S, g, p, A, hang, a.cruise, obs); if (q.y0 > hang + 4 || q.worst > a.cruise + 5) continue; return S } }
    const k = a.force === 'quer' || !a.force && R01() < .24 && A.R < 10 ? 'quer' : 'flare'; return this.shape(A, V, k, R01() < .5 ? 1 : -1) }
  // liefert true, sobald die Maschine am Punkt schwebt
  approach(a, p, hang, dt, obs) {
    const A = a.A;
    if (!a.ap) { if (!a.sh) a.sh = this.style(a, p, hang, obs); const g = this.aim(a.sh, a, p), v = hyp(a.vx, a.vz);
      if (g.go > v * .12 + 1) { const gr = this.base(a.x, a.z), lx = a.x + a.vx * .8, lz = a.z + a.vz * .8; this.fly(a, g.jx - Math.sin(g.y) * 170, Math.max(gr + a.cruise, a.sky ? 0 : this.ground(lx, lz) + obs(lx, lz) + 5 + A.R * .3), g.jz - Math.cos(g.y) * 170, Math.min(A.sp, 52), dt, { am: 9.5 }); return false }
      const S = this.shape(A, Math.max(v, 9), a.sh.kind === 'jhook' && v < 20 ? 'flare' : a.sh.kind, a.sh.side), q = this.aim(S, a, p), H = this.prof(S, q, p, A, hang, Math.max(hang + 1, a.y - this.ground(p.x, p.z)), obs), L = S.P[S.P.length - 1], w = a.yaw - q.y;
      a.ap = { S, g: q, H: H.H, q: S.len - S.dt, t: 0, ox: a.x - q.jx, oy: a.y - H.H[S.P.length - 1], oz: a.z - q.jz, dx: a.vx + Math.sin(q.y) * L[3], dz: a.vz + Math.cos(q.y) * L[3], w: wrap(w), T: Math.min(3.2, S.len * .7) }; a.kind = S.kind; if (S.kind === 'jhook') { this.ev.push({ t: 'jhook', a }); this.say(a.t, `${A.name}: J-Hook, festhalten!`) } }
    const Q = a.ap, S = Q.S, g = Q.g; Q.q = Math.max(0, Q.q - dt); Q.t += dt; const u = Q.q / S.dt, i = Math.min(S.P.length - 1, Math.floor(u)), j = Math.min(S.P.length - 1, i + 1), k = u - i, P = S.P[i], N = S.P[j], lx = mix(P[0], N[0], k), lz = mix(P[1], N[1], k), y = mix(P[2], N[2], k) + g.f, v = mix(P[3], N[3], k), at = mix(P[4], N[4], k), an = mix(P[5], N[5], k);
    const e = clamp(Q.t / Q.T, 0, 1), b1 = (1 - e) * (1 - e), b0 = b1 * (1 + 2 * e), dbx = Q.dx * (b1 - 2 * e * (1 - e)) + Q.ox * -6 * e * (1 - e) / Q.T, dbz = Q.dz * (b1 - 2 * e * (1 - e)) + Q.oz * -6 * e * (1 - e) / Q.T, ox = Q.ox * b0 + Q.dx * Q.t * b1, oz = Q.oz * b0 + Q.dz * Q.t * b1;
    const nx = p.x + lx * g.c + lz * g.s + (e < 1 ? ox : 0), nz = p.z - lx * g.s + lz * g.c + (e < 1 ? oz : 0), ny = mix(Q.H[i], Q.H[j], k) + Q.oy * b0; a.vy = (ny - a.y) / dt; a.x = nx; a.z = nz; a.y = ny;
    const sy = Math.sin(y), cy = Math.cos(y); a.vx = -sy * v + (e < 1 ? dbx : 0); a.vz = -cy * v + (e < 1 ? dbz : 0);
    // Rumpf: im J-Hook eilt die Nase in die Kurve voraus, quer dreht sie beim Bremsen zur Seite
    const slow = clamp(at / 6, 0, 1), lead = S.kind === 'jhook' ? an / 12.8 * .42 : S.kind === 'quer' ? S.side * 1.25 * sstep(S.len * .62, S.len * .28, Q.q) : 0, ny2 = y + lead + Q.w * b0, dy = wrap(ny2 - a.yaw); a.yr = dy / dt; a.yaw += dy * Math.min(1, dt * 9);
    // Lage aus der Beschleunigung: Schub zeigt immer gegen Schwerkraft plus Manöver
    const X = sy * at + -cy * an, Z = cy * at + sy * an, c = Math.cos(a.yaw), s = Math.sin(a.yaw), f = -s * X - c * Z, rr = c * X - s * Z, vf = -s * a.vx - c * a.vz, big = clamp(A.R / 9, .6, 1.8);
    a.ax = X; a.az = Z; const pt = clamp(Math.atan(-(f * 1.04 + vf * .022) / G), -.45, .74), rt = clamp(Math.atan(rr * 1.02 / G), -1.02, 1.02), m = Math.min(1, dt * 6.5 / Math.sqrt(big)); a.pit += (pt - a.pit) * m; a.rol += (rt - a.rol) * m; a.g = Math.sqrt(1 + (at * at + an * an) / G / G);
    if (Q.q > 0) return false; a.ap = a.sh = null; a.vy = -.6; a.ax = a.az = a.yr = 0; return true }
  base(x, z) { const M = this.map, h = M.h(x, z), w = M.water; if (this.sea) return this.deckAt(x, z) ?? (h < w ? w : h); return h }
  ground(x, z) { const M = this.map; if (M.towers.length) { const o = M.roofOf(x, z); if (o) return o.top }
    const h = M.h(x, z), w = M.water; if (this.sea) return this.deckAt(x, z) ?? (h < w ? w : h); return w !== null && h < w && M.dRiver(x, z) < M.riverW + 3 ? w : h }

  // Seillast pendelt hinter dem Hubschrauber her
  swing(a, dt) { const len = 9, k = 14; a.lvx += ((a.x - a.lx) * k / len * 1.1 - a.lvx * .9) * dt; a.lvz += ((a.z - a.lz2) * k / len * 1.1 - a.lvz * .9) * dt; a.lx += (a.lvx + a.vx * .0) * dt * 3.2; a.lz2 += a.lvz * dt * 3.2; const q = hyp(a.lx - a.x, a.lz2 - a.z), m = len * .62; if (q > m) { a.lx = a.x + (a.lx - a.x) * m / q; a.lz2 = a.z + (a.lz2 - a.z) * m / q; a.lvx *= .8; a.lvz *= .8 } }

  spawn(t, ty, x, z, o = {}) { const U = HK.U[ty], lv = this.teams[t].up.drill || 0, hp = U.hp * (1 + .06 * lv); const u = { id: uid++, t, ty, U, cl: U.cl, x, z, y: this.map.h(x, z), yaw: o.yaw ?? R01() * 6, ty2: 0, tyaw: 0, hp, mhp: hp, st: 'go', cdw: U.w.map(() => R01() * 1.2), think: R01() * .5, sup: 0, ph: R01() * 6, v: 0, goal: null, way: null, hold: 0, ...o }; if (this.map.towers.length) { const h = this.map.roofOf(x, z); if (h) { u.roof = h; u.y = h.top } } this.units.push(u); return u }

  heli(a, dt) {
    const M = this.map, A = a.A, p = a.lz, g = this.ground(a.x, a.z), alt = a.y - g; a.tm += dt; a.alt = alt;
    if (a.sling && a.load && a.load.length) this.swing(a, dt);
    if (A.id === 'osprey') { const want = a.st === 'in' && hyp(p.x - a.x, p.z - a.z) > 75 || a.st === 'out' && a.tm > 2.5 ? 1 : 0; a.tilt += clamp(want - a.tilt, -dt * .5, dt * .42) }
    const next = s => { a.st = s; a.tm = 0 };
    // Deckbetrieb auf dem Flugzeugträger
    if (a.home && ['deck', 'dep', 'out', 'home', 'hland', 'stow'].includes(a.st)) { const H = a.home, [bx, bz] = this.loc(H, a.bt[0], a.bt[1]), dk = HK.deckY(a.t, a.bt[1]);
      if (a.st === 'deck') { a.spool = Math.min(1, a.tm / 2.3); if (a.tm > 2.5) { a.on = false; next('dep'); this.ev.push({ t: 'lift', a }) } }
      else if (a.st === 'dep') { this.fly(a, bx, dk + 15, bz, 3, dt, { lock: 1, am: 2 }); if (a.y > dk + 8.5) next('in') }
      else if (a.st === 'out') { const ey = yawOf(bx - a.x, bz - a.z), al = Math.max(0, Math.cos(wrap(ey - a.yaw))); this.fly(a, bx, this.base(a.x, a.z) + a.cruise + 8, bz, A.sp * (a.plane ? .75 : 1), dt, { face: ey, fv: 99, am: 1.6 + 7.4 * al * al }); if (al > .96 && a.tm > 1.5 || hyp(bx - a.x, bz - a.z) < 90) next('home') }
      else if (a.st === 'home' && !a.plane && A.id !== 'osprey') { const [tx, tz] = this.loc(H, HK.CV.tower.x, HK.CV.tower.f), ob = (x, z) => { const q = hyp(x - tx, z - tz); return q < 21 ? 31 : hyp(x - bx, z - bz) > A.R * 1.5 && this.deckAt(x, z) !== null ? 5.5 : 0 }; if (this.approach(a, { x: bx, z: bz, mode: 'deck' }, 1.1, dt, ob)) next('hland') }
      else if (a.st === 'home') { const dd = hyp(bx - a.x, bz - a.z), [tx, tz] = this.loc(H, HK.CV.tower.x, HK.CV.tower.f), tw = dd > 14 && hyp(a.x - tx, a.z - tz) < 26 ? dk + 31 : 0, d = this.fly(a, bx, Math.max(dk + clamp((dd - 5) * .3 + 3.6, 3.6, a.cruise + 4), tw, g + 3.4 + clamp(dd * .1, 0, 7)), bz, A.sp * (a.plane ? .75 : 1), dt, dd < 34 ? { face: H.yaw, fv: 99 } : {}); if (d < 1.4 && hyp(a.vx, a.vz) < 1.8) next('hland') }
      else if (a.st === 'hland') { const h = a.y - dk; this.fly(a, bx, a.y, bz, 3, dt, { lock: 1, am: 1.8 }); a.vy += (-clamp(h * 1.35, .75, 4) - a.vy) * Math.min(1, dt * 4); if (Math.abs(wrap(H.yaw - a.yaw)) > .05) a.yaw += clamp(wrap(H.yaw - a.yaw), -1.6 * dt, 1.6 * dt); if (h < 1.1 && h > .7 && Math.abs(wrap(H.yaw - a.yaw)) > .05) a.vy = Math.max(a.vy, 0); if (h <= .06) { a.y = dk; a.x = bx; a.z = bz; a.yaw = H.yaw; a.tch = this.time; a.vx = a.vz = a.vy = a.ax = a.az = a.pit = a.rol = 0; a.on = true; next('stow'); this.ev.push({ t: 'touch', a }); this.say(a.t, `${A.name}: zurück auf der ${H.name}.`) } }
      else { a.spool = Math.max(0, 1 - a.tm / 2.2); if (a.tm > 2.4) this.back(a) }
      return }
    if (a.st === 'in') {
      if (p.mode === 'luft') { const d = this.fly(a, p.x, this.base(a.x, a.z) + a.cruise, p.z, A.sp, dt); if (d < 62) { next('hunt'); a.end = this.time + a.stay } return }
      if (p.mode !== 'haken' && A.id !== 'osprey') { a.near = hyp(p.x - a.x, p.z - a.z); if (a.near < 40) a.smoke = 1; if (this.approach(a, p, p.mode === 'seil' ? 14.6 : .95, dt, M.top)) { next(p.mode === 'land' ? 'land' : 'hang'); if (p.mode === 'seil') this.say(a.t, `${A.name}: Seile raus!`) } return }
      const hang = p.mode === 'haken' ? 9.6 : p.mode === 'seil' ? 15 : 3.4, gz = this.ground(p.x, p.z), dd = hyp(p.x - a.x, p.z - a.z), ty = a.sky ? Math.max(gz + hang + clamp((dd - 7) * 1.1, 0, 99) * (dd > 7 ? 1 : 0), Math.min(this.base(a.x, a.z) + a.sky, gz + hang + clamp((dd - 7) * 1.1, 0, 200))) : Math.max(gz + clamp((dd - 5) * .3 + hang, hang, a.cruise + 6), g + Math.min(hang, 3.4) + clamp(dd * .12, 0, 9));
      const lx = a.x + a.vx * .55, lz = a.z + a.vz * .55, ob = !a.sky && dd > A.R * .7 && (M.inWood(lx, lz) || M.inWood(a.x, a.z) || M.nearHouse(lx, lz) < 4 || M.nearHouse(a.x, a.z) < 4);
      const d = this.fly(a, p.x, ob ? Math.max(ty, M.h(a.x, a.z) + 12 + A.R * .2) : a.sky ? Math.min(ty, this.base(a.x, a.z) + a.sky) : ty, p.z, A.sp, dt, { lock: dd < 7 });
      if (d < 26 && !a.smoke) { a.smoke = 1 }
      if (d < 1.4 && hyp(a.vx, a.vz) < 1.8) { next(p.mode === 'land' ? 'land' : 'hang'); if (p.mode === 'seil') this.say(a.t, `${A.name}: Seile raus!`) }
    } else if (a.st === 'land') {
      const gz = this.ground(p.x, p.z), h = a.y - gz; this.fly(a, p.x, a.y, p.z, 3, dt, { lock: 1, am: 1.8 }); const vt = -clamp(h * 1.9, .8, 4.2); a.vy += (vt - a.vy) * Math.min(1, dt * 4); a.y += a.vy * dt * .0;
      if (h <= .06) { a.y = gz; a.vy = a.vx = a.vz = a.ax = a.az = 0; a.on = true; a.tch = this.time; a.ev = .35; next(A.role === 'M' ? 'aid' : 'unload'); this.ev.push({ t: 'touch', a }); this.say(a.t, A.role === 'M' ? `${A.name}: gelandet, Verwundete zu uns!` : p.roof ? `${A.name}: steht auf dem Dach, alle raus!` : `${A.name}: ${/bird|kiowa|viper|gazelle|huey|bo105|lynx|christoph/.test(A.id) ? 'Kufen' : 'Räder'} am Boden, alle raus!`); if (a.t === this.me && p) this.earn(a.t, 15, 'Landung', p.x, p.z) }
    } else if (a.st === 'unload') {
      a.pit *= 1 - dt * 6; a.rol *= 1 - dt * 6; a.ev -= dt;
      while (a.ev <= 0 && a.load.length) { const q = a.load.pop(), veh = HK.U[q].cl !== 'i', side = a.load.length % 2 ? 1 : -1, c = Math.cos(a.yaw), s = Math.sin(a.yaw), w = veh ? 0 : side * 2, f = veh ? -A.R * .55 : R01() * 1.6 - .4, X = a.x + c * w - s * f, Z = a.z - s * w - c * f;
        const wx = veh ? -s * -(A.R + 7) : c * side * (A.R + 2) - s * (R01() * 8 - 2), wz = veh ? -c * -(A.R + 7) : -s * side * (A.R + 2) - c * (R01() * 8 - 2);
        { const o = p.roof, [rx, rz] = o ? o.at(clamp(o.loc(a.x + wx, a.z + wz)[0], 1.4 - o.w / 2, o.w / 2 - 1.4), clamp(o.loc(a.x + wx, a.z + wz)[1], 1.4 - o.d / 2, o.d / 2 - 1.4)) : [a.x + wx, a.z + wz]; this.spawn(a.t, q, X, Z, { way: { x: rx, z: rz }, yaw: veh ? a.yaw + Math.PI : yawOf(c * side, -s * side), run: 1 }) } a.ev += veh ? 1.5 : A.id === 'bird' ? .1 : A.w.includes('door') && A.id === 'huey' ? .16 : .24 }
      if (!a.load.length && a.ev < -.5) { next('lift'); a.on = false; this.ev.push({ t: 'lift', a }); this.say(a.t, `${A.name}: Truppe ist raus, wir heben ab.`) }
    } else if (a.st === 'hang') {
      const gz = this.ground(p.x, p.z), hook = p.mode === 'haken'; a.ev = a.ev ?? .3;
      if (hook) { const h0 = 9.2; this.fly(a, p.x, gz + h0 - clamp(a.tm * 1.6, 0, 2.2), p.z, 3, dt, { lock: 1, am: 1.8 }); if (a.tm > 1.5 && a.y - gz < 7.5) { for (const q of a.load) { const inf = HK.U[q].cl === 'i'; if (inf) continue; this.spawn(a.t, q, a.lx, a.lz2, { yaw: a.yaw }) } a.load = a.load.filter(q => HK.U[q].cl === 'i'); a.sling = false; this.ev.push({ t: 'drop', x: a.lx, z: a.lz2 }); this.say(a.t, `${A.name}: Last ist unten, Haken frei.`); if (a.load.length) { a.lz = { x: p.x, z: p.z, mode: 'seil' }; a.ev = .4; a.tm = 0 } else { next('lift') } } }
      else { this.fly(a, p.x + Math.sin(a.tm * .9) * .4, gz + 14.5, p.z, 3, dt, { lock: 1, am: 1.8 }); a.ev -= dt; a.rope = 1;
        while (a.ev <= 0 && a.load.length) { const q = a.load.pop(), side = a.load.length % 2 ? 1 : -1, c = Math.cos(a.yaw), s = Math.sin(a.yaw); const u = this.spawn(a.t, q, a.x + c * side * 1.7, a.z - s * side * 1.7, { yaw: a.yaw + side * Math.PI / 2 }); u.st = 'seil'; u.y = a.y - .5; a.ev += .42 }
        if (!a.load.length && a.ev < -1.9) { a.rope = 0; next('lift') } }
    } else if (a.st === 'aid') {
      a.pit *= 1 - dt * 6; a.rol *= 1 - dt * 6; if (!a.called) { a.called = 1; a.saved = 0 }
      for (const u of this.units) { if (u.t !== a.t || hyp(u.x - a.x, u.z - a.z) > 38 || (u.roof || 0) !== (p.roof || 0)) continue; if (u.st === 'down' && a.tm < 5) { u.st = 'evac'; u.car = a } else if (u.st === 'go' && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + u.mhp * .16 * dt) }
      if (a.tm > 5.5 && (!this.units.some(u => u.st === 'evac' && u.car === a) || a.tm > 11)) { next('lift'); a.on = false; this.ev.push({ t: 'lift', a }); this.say(a.t, a.saved ? `${A.name}: ${a.saved} Verwundete an Bord.` : `${A.name}: Niemand mehr hier, wir fliegen.`) }
    } else if (a.st === 'lift') {
      this.fly(a, a.x, g + 60, a.z, 4, dt, { lock: 1, am: 2 }); if (alt > (p.mode === 'land' ? 7 : 16) && (!a.sky || a.y > this.base(a.x, a.z) + M.sky + 2.5)) { if (A.stay) { next('hunt'); a.end = this.time + a.stay; const Z = M.zone; if (hyp(a.cx - Z.x, a.cz - Z.z) < 95) { a.cx = Z.x; a.cz = Z.z } } else next('out') }
    } else if (a.st === 'hunt') {
      a.tk = (a.tk || 0) - dt; if (a.tk <= 0 || !alive(a.tgt)) { a.tk = .8; this.pick(a, 72); a.dr = (a.dr || 0) + (R01() - .5) * 1.4 }
      const e = a.tgt; if (e) { const best = Math.max(...A.w.map(w => HK.W[w].r)), so = best * (A.far ? .86 : e.plane !== undefined ? .5 : .58), an = Math.atan2(a.z - e.z, a.x - e.x) + a.dr * dt * .25, tx = e.x + Math.cos(an) * so, tz = e.z + Math.sin(an) * so; this.fly(a, tx, a.sky ? this.base(a.x, a.z) + a.sky : g + a.cruise * .72, tz, A.sp * .55, dt, { face: yawOf(e.x - a.x, e.z - a.z), fv: 30 }) }
      else { const an = this.time * .4 + a.id; this.fly(a, a.cx + Math.cos(an) * 26, a.sky ? this.base(a.x, a.z) + a.sky : g + a.cruise * .8, a.cz + Math.sin(an) * 26, 18, dt) }
      if (this.time > a.end || a.hp < a.mhp * .28) { next('out'); this.say(a.t, a.hp < a.mhp * .28 ? `${A.name}: schwer getroffen, drehen ab!` : `${A.name}: Munition leer, Rückflug.`) }
    } else if (a.st === 'out') {
      const ey = yawOf(a.bx * 520 - a.x, a.bz * 520 - a.z), al = Math.max(0, Math.cos(wrap(ey - a.yaw))); this.fly(a, a.bx * 520, this.map.h(a.x, a.z) * (hyp(a.x, a.z) < 250 ? 1 : .3) + a.cruise + 8 + sstep(230, 345, hyp(a.x, a.z)) * 14, a.bz * 520, A.sp, dt, { face: ey, fv: 99, am: 1.6 + 7.4 * al * al }); if (hyp(a.x, a.z) > 352) this.back(a)
    }
    if (a.st === 'land' ) { a.y += a.vy * 0 }
    const gm = this.ground(a.x, a.z); const mn = a.st === 'lift' || a.st === 'hland' || a.ap ? 0 : 1.2; if (!a.on && a.st !== 'land' && a.y < gm + mn) { a.y = a.sky ? Math.min(gm + mn, a.y + 16 * dt) : gm + mn; a.vy = Math.max(0, a.vy) }
  }

  // Trägerjets: Rollen, Katapult oder Schanze, Anflug von achtern, Fangseil
  deckJet(a, dt) { const H = a.home, C = HK.CV, set = (l, f, y, yaw) => { const [X, Z] = this.loc(H, l, f); a.x = X; a.z = Z; a.y = y; a.yaw = yaw }, strip = f => -2 - (f + 112) * .172; a.tm += dt;
    if (a.st === 'taxi') { const k = sstep(0, 1.7, a.tm), [l, f] = a.bt; set(mix(l, 0, k), mix(f, 20, k), C.y, H.yaw + Math.sin(k * Math.PI) * .5 * Math.sign(l)); if (a.tm > 1.8) { a.st = 'cat'; a.tm = 0 } }
    else if (a.st === 'cat') { const u = Math.max(0, a.tm - .7), f = 20 + 8.6 * u * u, v = 17.2 * u; a.burn = 1; set(0, Math.min(f, 116), HK.deckY(a.t, Math.min(f, 115)), H.yaw); if (u > 0 && !a.shotOff) { a.shotOff = 1; this.ev.push({ t: 'cat', a }) } a.pit += ((C.ramp[a.t] && f > C.r0 ? .3 : .03) - a.pit) * Math.min(1, dt * 7); a.vx = -Math.sin(a.yaw) * v; a.vz = -Math.cos(a.yaw) * v; if (f >= 114) { a.on = false; a.vy = C.ramp[a.t] ? 9 : 1; this.say(a.t, `${a.A.name} ist in der Luft.`); this.ip(a) } }
    else if (a.st === 'final') { const v = 54; a.f += v * dt; const k = clamp((-97 - a.f) / (-97 - a.f0), 0, 1), l = strip(a.f) + a.l0 * k * k, y = C.y + Math.max(0, -97 - a.f) * .105; set(l, a.f, y + a.y0 * k * k, H.yaw + .17 + Math.atan(2 * a.l0 * k / (a.f0 + 97) * -1) * .8); a.rol *= 1 - dt * 3; a.pit += (.09 - a.pit) * Math.min(1, dt * 3); a.vx = -Math.sin(a.yaw) * v; a.vz = -Math.cos(a.yaw) * v; if (a.f >= -97) { a.st = 'trap'; a.tm = 0; a.on = true; a.v = v; this.ev.push({ t: 'trap', a }); this.say(a.t, `${a.A.name}: Fangseil gegriffen, willkommen zurück.`) } }
    else if (a.st === 'trap') { a.v = Math.max(0, a.v - 19.5 * dt); a.f += a.v * dt; set(strip(a.f), a.f, C.y, H.yaw + .17); a.pit *= 1 - dt * 8; a.vx = a.vz = a.vy = 0; if (a.v <= 0 && a.tm > 3.1) { a.st = 'stow'; a.tm = 0 } }
    else { const k = sstep(0, 2.2, a.tm), [l, f] = a.bt; set(mix(strip(a.f), l, k), mix(a.f, f, k), C.y, H.yaw + .17 * (1 - k) - Math.sin(k * Math.PI) * .9); if (a.tm > 2.4) this.back(a) } }
  // Wendepunkt so wählen, dass vor dem Ziel genug gerade Strecke bleibt
  ip(a) { const p = a.lz; a.tm = 0; if (a.A.act === 'cap') { const d = hyp(p.x - a.x, p.z - a.z) || 1; a.dir = [(p.x - a.x) / d, (p.z - a.z) / d]; a.st = 'in'; return } let b = 1e9; const D = 235; for (let i = 0; i < 24; i++) { const q = i / 24 * TAU, X = p.x + Math.cos(q) * D, Z = p.z + Math.sin(q) * D, y1 = yawOf(X - a.x, Z - a.z), c = hyp(X - a.x, Z - a.z) + 85 * Math.abs(wrap(y1 - a.yaw)) + 85 * Math.abs(wrap(yawOf(p.x - X, p.z - Z) - y1)); if (c < b) { b = c; a.ipx = X; a.ipz = Z } } if (hyp(p.x - a.x, p.z - a.z) > 215 && Math.abs(wrap(yawOf(p.x - a.x, p.z - a.z) - a.yaw)) < .7) { a.ipx = a.x; a.ipz = a.z } a.st = 'climb' }
  plane(a, dt) {
    if (a.home) { if (['taxi', 'cat', 'final', 'trap', 'stow'].includes(a.st)) { this.deckJet(a, dt); return } if (a.st === 'out') { a.st = 'rtb'; a.tm = 0; a.ph = 0 } }
    const A = a.A, p = a.lz; a.tm += dt; let tx, tz, ty = this.map.zone.y || 0, turn = .95, sp = A.sp;
    const rel = (p.x - a.x) * a.dir[0] + (p.z - a.z) * a.dir[1];                  // Strecke bis zum Ziel entlang der Anfluglinie
    if (a.st === 'climb') { tx = a.ipx; tz = a.ipz; ty = a.cruise; turn = 1.45; if (hyp(tx - a.x, tz - a.z) < 48 || a.tm > 14) { const d = hyp(p.x - a.x, p.z - a.z) || 1; a.dir = [(p.x - a.x) / d, (p.z - a.z) / d]; a.st = 'in'; a.tm = 0 } }
    if (a.st === 'rtb') { const [l, f] = this.rel(a.home, a.x, a.z); if (!a.ph) { [tx, tz] = this.loc(a.home, -112, -165); ty = 46; sp *= .8; turn = 1.3; if (f < -120 || hyp(tx - a.x, tz - a.z) < 45) { a.ph = 1; a.tm = 0 } } else if (a.A.vtol) { [tx, tz] = this.loc(a.home, a.bt[0], a.bt[1]); ty = 34; sp = 46; turn = 1.6; if (Math.abs(wrap(yawOf(tx - a.x, tz - a.z) - a.yaw)) < .4 && hyp(tx - a.x, tz - a.z) < 215 || a.tm > 9) { a.hov = 1; a.st = 'home'; a.tm = 0; a.ax = a.az = 0; return } } else { [tx, tz] = this.loc(a.home, 14, f < -235 ? f + 90 : -300); ty = 28; sp = 56; turn = 1.5; if (f < -165 && Math.abs(l) < 75 && Math.abs(wrap(a.yaw - a.home.yaw)) < .75 || a.tm > 9) { a.st = 'final'; a.f0 = a.f = Math.min(f, -150); a.l0 = clamp(l, -90, 90) - (-2 - (a.f + 112) * .172); a.y0 = a.y - (HK.CV.y + (-97 - a.f) * .105); a.tm = 0; return } } }
    if (a.st === 'in') {
      if (a.home && a.A.act !== 'cap') turn = 1.5; tx = p.x + a.dir[0] * 200; tz = p.z + a.dir[1] * 200; ty = a.cruise;
      const gun = A.act;
      if (gun === 'gun' || gun === 'rock') { ty = mix(Math.max(26, this.map.sky + 6), a.cruise + 8, sstep(60, 240, rel)); if (rel < 125 && rel > -10) { a.fe = (a.fe || 0) - dt; const n = gun === 'gun' ? 30 : A.small ? 12 : 18, T = gun === 'gun' ? 1.25 : .8; a.k = a.k || 0; while (a.fe <= 0 && a.k < n) { const q = a.k / (n - 1), s = mix(-30, 34, q), l = (R01() - .5) * (gun === 'gun' ? 8 : 17), X = p.x + a.dir[0] * s - a.dir[1] * l, Z = p.z + a.dir[1] * s + a.dir[0] * l; a.fe += T / n; a.k++;
            if (gun === 'gun') { const Y = this.ground(X, Z); this.ev.push({ t: 'burst', x: a.x + a.dir[0] * 7, y: a.y - 1, z: a.z + a.dir[1] * 7, X, Y, Z, n: 2, s: 'gau', tm: a.t, big: 1 }); this.boom(X, Y, Z, { d: [62, 150, 105, 0], sp: 3.6 }, a.t, a, .6) }
            else this.shoot(a, { proj: 'rocket', v: 110, d: [46, 90, 60, 0], sp: 4.4, snd: 'hrock' }, null, X, this.ground(X, Z), Z) } } }
      if ((gun === 'bomb' || gun === 'cluster')) { const n = gun === 'bomb' ? A.nb || 5 : 20, len = gun === 'bomb' ? 46 : 40, lead = A.sp * 1.15; a.k = a.k || 0; while (a.k < n && rel - lead < len - a.k / (n - 1) * 2 * len) { const s = -len + a.k / (n - 1) * 2 * len, l = (R01() - .5) * (gun === 'bomb' ? 5 : 20), X = p.x + a.dir[0] * s - a.dir[1] * l, Z = p.z + a.dir[1] * s + a.dir[0] * l; a.k++; this.shoot(a, gun === 'bomb' ? { proj: 'bomb', T: 1.25, d: [190, 420, 300, 0], sp: 12 } : { proj: 'bomb', T: 1.05, d: [62, 110, 70, 0], sp: 5.5, small: 1 }, null, X, this.ground(X, Z), Z) } }
      if (gun === 'drop') { a.fe = (a.fe || 0) - dt; if (rel < (a.load.length * .055 + .4) * sp && a.fe <= 0 && a.load.length) { for (let i = 0; i < 2 && a.load.length; i++) { const q = a.load.shift(), veh = HK.U[q].cl !== 'i', u = this.spawn(a.t, q, a.x - a.dir[1] * (i * 5 - 2.5) - a.dir[0] * 6, a.z + a.dir[0] * (i * 5 - 2.5) - a.dir[1] * 6, { yaw: a.yaw }); u.st = 'chute'; u.y = a.y - 3; u.vy = -4; u.wx = a.dir[0] * 9; u.wz = a.dir[1] * 9; if (veh) { a.fe = .28; break } else a.fe = .11 } if (!a.said) { a.said = 1; this.say(a.t, `${A.name}: Grünes Licht, raus mit euch!`) } } }
      if (gun === 'cap' && rel < 60) { a.st = 'hunt'; a.tm = 0; a.end = this.time + a.stay }
      if (gun === 'orbit' && rel < 105) { a.st = 'hunt'; a.tm = 0; a.end = this.time + a.stay }
      if (rel < -70 && a.st === 'in') { a.st = 'out'; a.tm = 0 }
    }
    if (a.st === 'hunt') {
      if (A.act === 'orbit') { const an = Math.atan2(a.z - p.z, a.x - p.x) - .42; tx = p.x + Math.cos(an) * 88; tz = p.z + Math.sin(an) * 88; ty = a.cruise; turn = 1.3; a.tk = (a.tk || 0) - dt; if (a.tk <= 0) { a.tk = .5; this.pick(a, 62) } }
      else { a.tk = (a.tk || 0) - dt; if (a.tk <= 0) { a.tk = .5; this.pick(a, this.sea ? 165 : 210) } const e = a.tgt; turn = 1.5; if (e && a.ammo > 0) { tx = e.x + e.vx * .6; tz = e.z + e.vz * .6; ty = Math.max(40, e.y + 16) } else { const an = Math.atan2(a.z - a.cz, a.x - a.cx) + .7; tx = a.cx + Math.cos(an) * 75; tz = a.cz + Math.sin(an) * 75; ty = a.cruise } sp *= .82 }
      if (this.time > a.end || a.ammo <= 0) { a.st = 'out'; a.tm = 0 }
    }
    if (a.st === 'out') { if (A.act === 'cap' || A.act === 'orbit') { tx = a.bx * 700; tz = a.bz * 700 } else { tx = a.x + a.dir[0] * 200; tz = a.z + a.dir[1] * 200 } ty = a.cruise + 30 + a.tm * 9; if (hyp(a.x, a.z) > 425) this.back(a) }
    const dy = wrap(yawOf(tx - a.x, tz - a.z) - a.yaw), yr = clamp(dy * 1.6, -turn, turn); a.yr = (a.yr || 0) + (yr - (a.yr || 0)) * Math.min(1, dt * 3); a.yaw += a.yr * dt;
    const v0 = hyp(a.vx, a.vz), v = v0 + (sp - v0) * Math.min(1, dt), s = -Math.sin(a.yaw), c = -Math.cos(a.yaw); a.vx = s * v; a.vz = c * v; const gy = Math.max(this.map.h(a.x, a.z) * sstep(330, 240, hyp(a.x, a.z)), 0); a.vy += (clamp((ty + gy - a.y) * .9, -16, 16) - a.vy) * Math.min(1, dt * 2.2);
    a.x += a.vx * dt; a.z += a.vz * dt; a.y += a.vy * dt; const k = Math.min(1, dt * 4); a.rol += (clamp(-a.yr * 1.05, -1.25, 1.25) - a.rol) * k; a.pit += (clamp(a.vy / v * .9, -.5, .5) - a.pit) * k; a.alt = a.y - gy;
  }

  fall(a, dt) { // abgeschossen
    a.tm += dt; a.vy -= (a.plane ? 9 : 7) * dt; const s = a.plane ? 1 : 1 - dt * .5; a.vx *= s; a.vz *= s; a.x += a.vx * dt; a.z += a.vz * dt; a.y += a.vy * dt; a.yr = mix(a.yr || 0, a.plane ? .4 : 5.5, dt); a.yaw += a.yr * dt; a.rol += (a.plane ? 1.6 : .5) * dt; a.pit += ((a.plane ? -.5 : -.25) - a.pit) * dt;
    const g = this.ground(a.x, a.z); if (a.y <= g + .4) { a.y = g; this.back(a, true); this.boom(a.x, g, a.z, { d: [70, 90, 60, 0], sp: 7 }, -1, null, 1.8);
      const near = hyp(a.x, a.z) < 230 && !(this.sea && this.map.inWater(a.x, a.z)); if (near) this.wrecks.push({ x: a.x, z: a.z, y: g, yaw: a.yaw, pit: clamp(a.pit, -.3, .3), rol: clamp(wrap(a.rol), -.5, .5), a, t: this.time }); if (this.wrecks.length > 8) this.wrecks.shift();
      if (near && a.load) for (const q of a.load) if (HK.U[q].cl === 'i' && R01() < .4) { const u = this.spawn(a.t, q, a.x + (R01() - .5) * 11, a.z + (R01() - .5) * 11); u.st = 'down'; u.hp = 0; u.dt = 50 } }
  }

  // ================= Ziele und Schüsse
  pick(s, reach) { // s = Einheit oder Luftfahrzeug: beste Kombination aus Ziel und Waffe
    const W = s.A ? s.A.w : s.U.w, sy = s.y + 1.2; let best = 0, tgt = null, wi = 0; const air = !!s.A;
    const test = (e, cl, val, sz) => { const dx = e.x - s.x, dz = e.z - s.z, ey = e.y - s.y; let d = hyp(dx, dz); if (cl === 3) d = hyp(d, ey); if (air && reach && hyp(e.x - s.cx, e.z - s.cz) > reach) return;
      for (let i = 0; i < W.length; i++) { const w = HK.W[W[i]]; if (!w || !w.d[cl]) continue; if (!air && d > w.r * (s.roof ? HK.ROOF.reach : 1)) continue; if (w.min && d < w.min) continue; if (w.low && cl === 3 && (e.alt > 14 || hyp(e.vx, e.vz) > 9)) continue; if (!w.proj && cl === 3 && !air && e.alt > 34) continue;
        let q = w.d[cl] * w.n * w.acc / w.cd / Math.max(40, e.hp) * val * (1.3 - Math.min(1, d / (air ? 140 : w.r)) * .8); if (w.pref && w.pref === (cl === 3 ? 'a' : e.cl)) q *= 2; if (w.sp && cl < 2) q *= 1.3; if (this.leader >= 0 && s.t !== this.leader) q *= e.t === this.leader ? 1.5 : .6; if (e === s.tgt) q *= 1.25; if (e.inZ) q *= 1.25; if (cl === 3 && e.on) q *= 1.3; if (q > best) { best = q; tgt = e; wi = i } } };
    for (const e of this.units) if (e.t !== s.t && e.st !== 'down' && e.st !== 'evac') test(e, CLS[e.cl], e.U.val);
    for (const e of this.airs) if (e.t !== s.t && e.st !== 'fall' && !e.gone && !(e.on && e.home)) test(e, e.boat ? 1 : 3, e.cost * .42);
    if (this.navy.length) for (const e of this.navy) if (e.t !== s.t) test(e, 1, e.U.val * (s.nav ? 2.2 : 1));
    if (air || s.nav) for (const e of this.ships) if (e.t !== s.t && !e.off) test(e, 2, e.U.val * (s.nav ? .3 : 1));
    if (tgt && !air && !s.nav && !tgt.nav && s.cl !== undefined && !HK.W[W[wi]].min && tgt.st !== undefined && !tgt.A && this.blocked(s, tgt)) { s.tgt = null; return } s.tgt = tgt; s.wi = wi }
  blocked(a, b) { const M = this.map, dx = b.x - a.x, dz = b.z - a.z, L = hyp(dx, dz); if (L < 9) return false; const ux = dx / L, uz = dz / L, ya = a.y + 1.5, yb = b.y + 1.4; for (const h of M.houses) { if (h === a.roof || h === b.roof) continue; const px = h.x - a.x, pz = h.z - a.z, s = px * ux + pz * uz; if (s < 3 || s > L - 3) continue; if (Math.abs(px * uz - pz * ux) < h.r * .62 && hyp(px, pz) > h.r + 2.5 && hyp(h.x - b.x, h.z - b.z) > h.r + 2.5 && ya + (yb - ya) * s / L < h.y + (h.flat ? h.h : 7)) return true } return false }

  fire(s, wi, e) {
    const wn = s.A ? s.A.w[wi] : s.U.w[wi], w = HK.W[wn], air = !!e.A && !e.boat, ex = e.x, ez = e.z, ey = e.y + (air ? 1.6 : e.cl === 'i' ? .9 : 1.3), sy = s.y + (s.A ? -.4 : s.cl === 'i' ? 1.2 : 2), d = hyp(ex - s.x, ez - s.z, ey - sy); if (d > w.r * (s.roof ? HK.ROOF.reach + .05 : 1.05)) return false;
    if (w.proj) { if (w.salvo) { for (let i = 0; i < w.n; i++) this.later.push({ at: this.time + i * w.salvo, f: () => { if (s.gone || s.st === 'fall') return; const q = R01() * TAU, r = Math.sqrt(R01()) * w.spread, X = e.x + Math.cos(q) * r, Z = e.z + Math.sin(q) * r; this.shoot(s, w, null, X, this.ground(X, Z), Z) } }) } else if (w.spread) { const q = R01() * TAU, r = Math.sqrt(R01()) * w.spread, X = ex + Math.cos(q) * r, Z = ez + Math.sin(q) * r; this.shoot(s, w, null, X, this.ground(X, Z), Z) } else this.shoot(s, w, e, ex, ey, ez); return true }
    const cl = air ? 3 : CLS[e.cl], cov = air || e.cl !== 'i' ? 1 : e.cov ?? 1, ch = w.acc * (1 - .42 * Math.min(1, d / w.r)) * cov * (1 - (s.sup || 0) * .5) * (e.v > 3 ? .82 : 1) * (s.t === this.me && s.U ? 1 + .05 * (this.teams[s.t].up.drill || 0) : 1); let hit = 0; for (let i = 0; i < w.n; i++) if (R01() < ch) hit++;
    this.ev.push({ t: 'burst', x: s.x, y: sy, z: s.z, X: ex, Y: ey, Z: ez, n: w.n, hit, s: w.snd, tm: s.t, src: s, air });
    if (e.cl === 'i') e.sup = Math.min(1, (e.sup || 0) + w.n * .035); if (hit) { this.hurt(e, hit * w.d[cl] * (.85 + R01() * .3), s.t, false, s); if (w.sp) for (const o of this.units) if (o !== e && o.t !== s.t && Math.abs(o.y - e.y) < 5 && hyp(o.x - ex, o.z - ez) < w.sp + .8) this.hurt(o, hit * w.d[CLS[o.cl]] * .4, s.t, true, s) } return true }
  shoot(s, w, e, X, Y, Z) { const y = s.y + (s.A ? -.6 : s.cl === 'i' ? 1.3 : 2.2), gp = s.ship && (w.proj === 'arc' || w.proj === 'cruise') ? this.loc(s, 0, w.proj === 'arc' ? 38 : -14) : [s.x, s.z], p = { k: w.proj, x: gp[0], y: s.ship ? y + 3 : y, z: gp[1], X, Y, Z, e, w, t: s.t, src: s, tm: 0 }, dx = X - p.x, dy = Y - y, dz = Z - p.z, d = hyp(dx, dy, dz) || 1; if (w.proj === 'cruise') { p.vx = p.vz = 0; p.vy = 26; p.T = 99; this.proj.push(p); this.ev.push({ t: 'fire', p }); return }
    if (w.proj === 'arc' || w.proj === 'bomb') { p.T = w.T || clamp(hyp(dx, dz) / 40, 1.5, 4.4); p.vx = dx / p.T; p.vz = dz / p.T; p.vy = (dy + .5 * G * 1.6 * p.T * p.T) / p.T } else { p.vx = dx / d * w.v; p.vy = dy / d * w.v; p.vz = dz / d * w.v; p.T = d / w.v; if (w.proj === 'sam' && s.U) { p.vy = w.v * .7; p.vx *= .7; p.vz *= .7 } } this.proj.push(p); this.ev.push({ t: 'fire', p }); }
  projectiles(dt) {
    for (const p of this.proj) { p.tm += dt; const w = p.w;
      if (p.k === 'arc' || p.k === 'bomb') { p.vy -= G * 1.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.tm >= p.T) { p.dead = 1; this.boom(p.X, p.Y, p.Z, w, p.t, p.src) } continue }
      if (p.k === 'cruise') { const dx = p.X - p.x, dz = p.Z - p.z, d = hyp(dx, dz) || .01, up = p.tm < .9, k = Math.min(1, dt * 3.2), hy = d < 55 ? p.Y + d * .5 : Math.max(this.map.h(p.x, p.z), 0) + 17, vy = up ? 30 : clamp((hy - p.y) * 2.4, -48, 22), v = up ? 5 : w.v; p.vx += (dx / d * v - p.vx) * k; p.vz += (dz / d * v - p.vz) * k; p.vy += (vy - p.vy) * Math.min(1, dt * 5); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (!p.ci && !up) for (const s of this.ships) if (s.t !== p.t && !s.off && hyp(s.x - p.x, s.z - p.z) < 78) { p.ci = 1; this.ev.push({ t: 'burst', x: s.x, y: s.y + 6, z: s.z, X: p.x, Y: p.y, Z: p.z, n: 8, hit: 0, s: 'mini', tm: s.t, src: s, air: 1 }); if (R01() < .3) { p.dead = 1; this.ev.push({ t: 'boom', x: p.x, y: p.y, z: p.z, s: 1, air: 1 }) } break }
        if (d < 4 + w.v * dt || p.y < this.ground(p.x, p.z) - 1 && !up || p.tm > 12) { p.dead = 1; this.boom(p.X, this.ground(p.X, p.Z), p.Z, w, p.t, p.src, 2.6) } continue }
      const e = p.e; if (e && !e.gone && (e.ship || e.A ? true : e.hp > 0 || e.st === 'down')) { p.X = e.x + (e.vx || 0) * .05; p.Y = e.y + (e.A && !e.boat ? 1.4 : 1); p.Z = e.z + (e.vz || 0) * .05;
        if ((p.k === 'sam' || p.k === 'atgm') && e.A && !p.fl && e.fl > 0 && hyp(e.x - p.x, e.y - p.y, e.z - p.z) < 42) { p.fl = 1; e.fl--; this.ev.push({ t: 'flare', a: e }); if (R01() < .72) { p.e = null; p.X = e.x + (R01() - .5) * 40; p.Y = e.y - 12 - R01() * 10; p.Z = e.z + (R01() - .5) * 40 } } }
      let dx = p.X - p.x, dy = p.Y - p.y, dz = p.Z - p.z, d = hyp(dx, dy, dz) || .01; const home = p.k === 'sam' || p.k === 'atgm' || e;
      if (home) { const k = Math.min(1, dt * (p.k === 'sam' ? 5 : 7)); p.vx += (dx / d * w.v - p.vx) * k; p.vy += (dy / d * w.v - p.vy) * k; p.vz += (dz / d * w.v - p.vz) * k }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const st = hyp(p.vx, p.vy, p.vz) * dt;
      if (d <= st + 1.6 || (!home && p.tm >= p.T) || p.tm > 5.5) { p.dead = 1; if (p.k === 'sam') { if (p.e && d < st + 4) { this.ev.push({ t: 'boom', x: p.x, y: p.y, z: p.z, s: .8, air: 1 }); this.hurt(p.e, w.d[3] * (.85 + R01() * .3), p.t, true, p.src) } else this.ev.push({ t: 'boom', x: p.x, y: p.y, z: p.z, s: .5, air: 1 }) }
        else if (p.e && p.e.A && !p.e.boat) { this.ev.push({ t: 'boom', x: p.x, y: p.y, z: p.z, s: .9, air: 1 }); this.hurt(p.e, w.d[3], p.t, true, p.src) } else this.boom(p.X, this.ground(p.X, p.Z), p.Z, w, p.t, p.src, p.k === 'torp' ? 2.2 : 0, p.e) } }
    if (this.proj.some(p => p.dead)) this.proj = this.proj.filter(p => !p.dead) }
  boom(x, y, z, w, t, src, sz, direct) { this.ev.push({ t: 'boom', x, y, z, s: sz || clamp(w.sp / 5, .45, 2.6), n: w.small });
    for (const u of this.units) { if (u.t === t || u.st === 'evac') continue; const d = hyp(u.x - x, u.z - z); if (u.st === 'chute' && u.y - y > 6 || Math.abs(u.y - y) > w.sp + 5 && u !== direct) continue; if (u === direct) this.hurt(u, w.d[CLS[u.cl]], t, true, src, w.sw); else if (d < w.sp + .8) this.hurt(u, w.d[CLS[u.cl]] * (1 - .65 * d / (w.sp + .8)) * (u.cl === 'i' && u.cov < 1 ? .7 : 1) * (direct ? .6 : 1), t, true, src, w.sw) }
    for (const u of this.navy) if (u.t !== t) { const d = hyp(u.x - x, u.z - z); if (u === direct) this.hurt(u, w.d[1], t, true, src, w.sw); else if (d < w.sp + 3) this.hurt(u, w.d[1] * (1 - .6 * d / (w.sp + 3)) * (direct ? .5 : 1), t, true, src, w.sw) }
    for (const a of this.airs) if (a.t !== t && (a.on && !a.home || a.boat) && a.st !== 'fall' && hyp(a.x - x, a.z - z) < w.sp + 3) this.hurt(a, w.d[1] * .7, t, true, src, w.sw);
    for (const s of this.ships) if (s.t !== t && !s.off) { const d = this.hullDist(s, x, z); if (d < w.sp + 1) this.hurtShip(s, w.d[2] * (1 - .5 * d / (w.sp + 1)), t, x, z, w.proj === 'torp') } }
  hurt(e, n, t, exp, src, sw) {
    if (e.ship) { const p = src && src.x !== undefined ? src : e; this.hurtShip(e, n, t, e.x + (p.x - e.x) * .12 + (R01() - .5) * 30, e.z + (p.z - e.z) * .12 + (R01() - .5) * 30); return }
    if (e.gone || e.st === 'fall' || (e.A && e.hp <= 0)) return; if (e.st === 'down') { e.dt -= n * .12; return }
    if (!(n > 0)) return; e.hp -= n; e.hitT = this.time; if (e.hp > 0) return; const bonus = (t >= 0 && e.t === this.leader ? 1.5 : 1) * (sw || src && src.A && src.A.sw ? HK.FS.pay : 1), T = t >= 0 ? this.teams[t] : null; if (T) T.st.kills++; this.teams[e.t].st.lost++;
    if (e.A) { if (T) this.earn(t, Math.round(e.cost * .3 * bonus), 'Abschuss', e.x, e.z); this.teams[e.t].st.down++; e.st = 'fall'; e.tm = 0; e.on = false; e.rope = 0; this.ev.push({ t: 'shot', a: e }); if (e.boat) { this.back(e, true); this.boom(e.x, e.y, e.z, { d: [30, 40, 20, 0], sp: 5 }, -1, null, 2); this.say(e.t, `${e.A.name} ist gesunken!`) } else this.say(e.t, `${e.A.name}: Mayday, wir gehen runter!`); if (t === this.me) this.ev.push({ t: 'radio', txt: `${e.A.name} abgeschossen!`, good: 1 });
      for (const u of this.units) if (u.st === 'evac' && u.car === e) { u.st = 'down'; u.dt = 30 } return }
    if (T) this.earn(t, e.U.val * .75 * bonus, 'Treffer', e.x, e.z);
    if (e.nav) { e.dead = true; this.ev.push({ t: 'sink', u: e }); return }
    if (e.cl === 'i') { if (R01() < (exp ? .4 : .62) && e.st !== 'chute') { e.hp = 0; e.st = 'down'; e.dt = 48; e.tgt = null; this.ev.push({ t: 'downed', u: e }) } else e.dead = true } else { e.dead = true; this.ev.push({ t: 'boom', x: e.x, y: e.y, z: e.z, s: 1.5, veh: 1 }); if (this.ev.length < 400) this.ev.push({ t: 'wreck', u: e }) } }

  // ================= Bodentruppen
  slot(u) { // Platz in der Zone: Deckung und Hot Zone bevorzugt
    const Z = this.map.zone, h = this.hz; let b = null, bs = -9; const inf = u.cl === 'i';
    for (let i = 0; i < 6; i++) { const hot = R01() < .5, a = R01() * TAU, r = Math.sqrt(R01()) * (hot ? h.r * .9 : Z.r * .86), x = (hot ? h.tx : Z.x) + Math.cos(a) * r, z = (hot ? h.tz : Z.z) + Math.sin(a) * r; if (this.map.nearHouse(x, z) < (inf ? .8 : 2.4)) continue; const cv = this.map.cover(x, z); let s = (inf ? 1.1 - cv : cv < .9 ? -.4 : .2) + (hot ? .28 : 0) - hyp(x - u.x, z - u.z) * .007 + R01() * .3; if (u.ty === 'sniper' || u.ty === 'aa' || u.ty === 'flak') s += hyp(x - Z.x, z - Z.z) / Z.r * .5; if (this.map.inWater(x, z)) s -= 1; if (s > bs) { bs = s; b = { x, z } } }
    return b || { x: Z.x, z: Z.z } }
  ground1(u, dt) {
    const M = this.map, U = u.U, inf = u.cl === 'i'; u.sup = Math.max(0, u.sup - dt * .35);
    if (u.st === 'seil') { u.y -= 8.5 * dt; const g = this.ground(u.x, u.z); if (u.y <= g) { u.y = g; u.st = 'go'; u.roof = M.towers.length && M.roofOf(u.x, u.z) || null } return }
    if (u.st === 'chute') { u.vy += (-(inf ? 8.5 : 9.5) - u.vy) * dt * 1.4; u.wx *= 1 - dt * .9; u.wz *= 1 - dt * .9; u.y += u.vy * dt; u.x += u.wx * dt; u.z += u.wz * dt; const g = this.ground(u.x, u.z); if (u.y <= g) { u.y = g; u.st = 'go'; u.roof = M.towers.length && M.roofOf(u.x, u.z) || null; if (u.roof && !inf) { [u.x, u.z] = u.roof.door; u.roof = null; u.y = M.h(u.x, u.z) } this.ev.push({ t: 'chuteland', u }) } return }
    if (u.st === 'down') { u.dt -= dt; u.v = 0; if (u.dt <= 0) u.dead = true; return }
    if (u.st === 'evac') { const a = u.car, d = hyp(a.x - u.x, a.z - u.z); if (a.gone || !a.on) { u.st = 'down'; u.dt = 30; return } u.roof ? this.walk(u, a.x, a.z, 7.5, dt) : this.step1(u, a.x, a.z, 7.5, dt); if (d < 3.4) { u.dead = true; u.saved = 1; a.saved++; this.teams[a.t].st.med++; this.earn(a.t, 36, 'gerettet', u.x, u.z) } return }
    // Entscheidung alle halbe Sekunde
    u.think -= dt; if (u.think <= 0) { u.think = .4 + R01() * .35; this.pick(u); u.cov = u.roof ? .5 : M.cover(u.x, u.z);
      if (u.ty === 'medic') { u.aid = null; let bd = 46; for (const o of this.units) if (o.t === u.t && o.st === 'down' && !o.roof) { const d = hyp(o.x - u.x, o.z - u.z); if (d < bd && !o.med) { bd = d; u.aid = o } } }
      if (u.roof) this.roofGoal(u); else if (!u.goal && U.sp) u.goal = this.slot(u); if (u.hold <= 0 && R01() < .22) u.adv = !u.adv }
    u.hold -= dt; for (let i = 0; i < u.cdw.length; i++) u.cdw[i] -= dt;
    // Schießen
    const e = u.tgt; let shootS = false; if (e && !e.gone && !e.dead && e.st !== 'down' && e.st !== 'evac' && !(e.A && e.hp <= 0)) { const w = HK.W[U.w[u.wi]], d = hyp(e.x - u.x, e.z - u.z, e.A ? e.y - u.y : 0); if (d < w.r * (u.roof ? HK.ROOF.reach : 1)) { const yt = yawOf(e.x - u.x, e.z - u.z); u.tyaw += clamp(wrap(yt - u.tyaw), -4 * dt, 4 * dt); shootS = true; if (u.cdw[u.wi] <= 0 && Math.abs(wrap(yt - u.tyaw)) < .5 && !(inf && u.run)) { if (this.fire(u, u.wi, e)) { u.cdw[u.wi] = w.cd * (.85 + R01() * .3); u.fireT = this.time } } } } else u.tgt = null;
    if (!shootS) u.tyaw += clamp(wrap(u.yaw - u.tyaw), -2 * dt, 2 * dt);
    if (!U.sp) return; if (u.roof) { this.roofMove(u, dt, shootS); return }
    // Bewegen
    let g = u.way || (u.aid && u.aid.st === 'down' ? u.aid : u.goal), v = U.sp; if (!g) { u.v = 0; return } const d = hyp(g.x - u.x, g.z - u.z);
    if (u.aid && g === u.aid && d < 1.8) { u.v = 0; u.aid.med = u; u.ht = (u.ht || 0) + dt; if (u.ht > 2.4) { const o = u.aid; o.st = 'go'; o.hp = o.mhp * .55; o.med = null; o.think = 0; o.goal = null; u.aid = null; u.ht = 0; this.earn(u.t, 10, 'versorgt'); this.ev.push({ t: 'heal', x: o.x, z: o.z, y: o.y, tm: u.t }) } return } u.ht = 0;
    if (u.way) { u.wt = (u.wt || 0) + dt; if (d < 1.6 || u.wt > 6) { u.way = null; u.run = 0; u.wt = 0; return } } else if (d < 1.2 && g === u.goal) { u.v = 0; if (u.hold <= -14) { u.hold = 6 + R01() * 8; if (R01() < .45) u.goal = null } return }
    // Unter Feuer: Infanterie springt abschnittsweise vor, Fahrzeuge rollen langsam weiter
    if (shootS && !u.way) { if (inf) { if (u.inZ || !u.adv || u.sup > .7) { u.v = 0; return } v *= .8 } else if (u.inZ || !e.A && d < 45 && !u.adv) { v *= .22 } else v *= .6 }
    this.step1(u, g.x, g.z, v * (inf && u.sup > .5 ? .8 : 1), dt);
  }
  // ================= Auf dem Dach: Schützen an die Brüstung, der Rest durchs Treppenhaus nach unten
  walk(u, tx, tz, v, dt) { const dx = tx - u.x, dz = tz - u.z, d = hyp(dx, dz) || .01, s = Math.min(v * dt, d), yt = yawOf(dx, dz); u.yaw += clamp(wrap(yt - u.yaw), -9 * dt, 9 * dt); u.x += dx / d * s; u.z += dz / d * s; u.v = v; u.ph += s; u.y = u.roof.top; return d }
  roofGoal(u) { const o = u.roof; if (u.down1 === undefined) { const n = this.units.filter(e => e !== u && e.t === u.t && e.roof === o && e.down1 === false).length; u.down1 = !HK.ROOF.stay[u.ty] || n >= HK.ROOF.cap } if (u.down1) { if (!u.goal) u.goal = { x: o.stair[0], z: o.stair[1] }; return }
    if (u.goal && R01() > .08) return; const e = u.tgt || this.map.zone, [ex, ez] = o.loc(e.x, e.z), l = hyp(ex, ez) || 1, hw = o.w / 2 - 1, hd = o.d / 2 - 1, k = Math.min(hw / Math.max(.01, Math.abs(ex / l)), hd / Math.max(.01, Math.abs(ez / l))), sx = hw / Math.abs(ex / l || .01) < hd / Math.abs(ez / l || .01), j = (R01() - .5) * 11, X = clamp(ex / l * k + (sx ? 0 : j), -hw, hw), Z = clamp(ez / l * k + (sx ? j : 0), -hd, hd), [x, z] = o.at(X, Z); u.goal = { x, z } }
  roofMove(u, dt, shoot) { const g = u.way || u.goal; if (!g) { u.v = 0; return } const d = hyp(g.x - u.x, g.z - u.z); if (d < (u.way ? 1 : .5)) { u.v = 0; if (u.way) { u.way = null; u.run = 0; return } if (u.down1) { u.inn = { o: u.roof, t: 1.5 + u.roof.h / 6 } } return } if (shoot && !u.way && !u.down1 && u.sup > .5) { u.v = 0; return } this.walk(u, g.x, g.z, u.U.sp * (shoot && !u.way ? .6 : 1), dt) }
  stairs(dt) { for (const u of this.units) if (u.inn) this.inside.push(u); this.units = this.units.filter(u => !u.inn); for (const u of this.inside) { u.inn.t -= dt; if (u.inn.t > 0) continue; const o = u.inn.o; u.inn = null; u.roof = null; u.down1 = undefined; u.x = o.door[0] + (R01() - .5) * .8; u.z = o.door[1] + (R01() - .5) * .8; u.y = this.map.h(u.x, u.z); u.goal = null; u.tgt = null; u.think = 0; u.way = { x: o.door[0] + o.out[0], z: o.door[1] + o.out[1] }; u.run = 1; this.units.push(u) } this.inside = this.inside.filter(u => u.inn) }
  // Um Häuserblöcke herum: erstes Hindernis auf der Linie suchen, dann die günstigste Ecke ansteuern
  cross(o, ax, az, bx, bz, m) { const [x0, z0] = o.loc(ax, az), [x1, z1] = o.loc(bx, bz), dx = x1 - x0, dz = z1 - z0, W = o.w / 2 + m, D = o.d / 2 + m; let a = 0, b = 1; for (const [p, v, l] of [[x0, dx, W], [z0, dz, D]]) { if (Math.abs(v) < 1e-7) { if (Math.abs(p) >= l) return 9; continue } let q0 = (-l - p) / v, q1 = (l - p) / v; if (q0 > q1) [q0, q1] = [q1, q0]; a = Math.max(a, q0); b = Math.min(b, q1) } return a < b - 1e-4 ? a : 9 }
  around(u, tx, tz, rad) { const dx = tx - u.x, dz = tz - u.z, L = hyp(dx, dz); if (L < 1.5) return null; const ux = dx / L, uz = dz / L, m = rad * .7; let o = null, b = 9; for (const h of this.map.towers) { const px = h.x - u.x, pz = h.z - u.z, s = px * ux + pz * uz; if (s < -h.r || s > L + h.r || Math.abs(px * uz - pz * ux) > h.r + m) continue; const q = this.cross(h, u.x, u.z, tx, tz, m + .04); if (q < b) { b = q; o = h } } if (!o) return null;
    let c = null, bs = 1e9; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const [x, z] = o.at(sx * (o.w / 2 + m + .8), sz * (o.d / 2 + m + .8)), l = hyp(x - u.x, z - u.z); if (l < .9) continue; let k = l + hyp(tx - x, tz - z); if (this.cross(o, u.x, u.z, x, z, m) < 9) k += 400; if (this.cross(o, x, z, tx, tz, m) < 9) k += 9; if (this.map.roofOf(x, z, m)) k += 60; if (k < bs) { bs = k; c = [x, z] } } return c }
  step1(u, tx, tz, v, dt) {
    if (this.map.towers.length) { const c = this.around(u, tx, tz, u.cl === 'i' ? .7 : (u.U.len || 4) * .5); if (c) { tx = c[0]; tz = c[1] } }
    const M = this.map, inf = u.cl === 'i', wood = M.inWood(u.x, u.z), wat = M.inWater(u.x, u.z); v *= wood ? (inf ? .82 : .5) : wat ? .5 : !inf && M.dRoad(u.x, u.z) < 4 ? 1.12 : 1; let dx = tx - u.x, dz = tz - u.z, d = hyp(dx, dz) || .01; dx /= d; dz /= d; const rad = inf ? .7 : (u.U.len || 4) * .5;
    for (const h of M.houses) { if (h.flat) continue; const px = h.x - u.x, pz = h.z - u.z, q = hyp(px, pz), lim = h.r * .92 + rad; if (q > lim + 9) continue; const s = px * dx + pz * dz, l = px * dz - pz * dx; if (s > 0 && s < lim + 8 && Math.abs(l) < lim + .4 && q < d + h.r) { const sd = l > 0 ? -1 : 1, k = (1 - Math.abs(l) / (lim + .4)) * 1.7 + .25, ox = dx; dx += sd * dz * k * -1; dz += sd * ox * k; const n = hyp(dx, dz); dx /= n; dz /= n } }
    const yt = yawOf(dx, dz); if (inf) u.yaw += clamp(wrap(yt - u.yaw), -9 * dt, 9 * dt); else { const w = wrap(yt - u.yaw), m = 2.6 * dt; u.yaw += clamp(w, -m, m); v *= clamp(1.25 - Math.abs(w) * .85, .12, 1); dx = -Math.sin(u.yaw); dz = -Math.cos(u.yaw) }
    u.v = u.v + (v - u.v) * Math.min(1, dt * (inf ? 8 : 1.8)); const st = Math.min(u.v * dt, d); u.x += dx * st; u.z += dz * st; u.ph += st;
    for (const h of M.houses) { const c = Math.cos(h.rot), s = Math.sin(h.rot), px = u.x - h.x, pz = u.z - h.z; if (px * px + pz * pz > (h.r + rad) ** 2) continue; const lx = c * px - s * pz, lz = s * px + c * pz, ex = h.w / 2 + rad * .7, ez = h.d / 2 + rad * .7; if (Math.abs(lx) < ex && Math.abs(lz) < ez) { let nx = lx, nz = lz; if (ex - Math.abs(lx) < ez - Math.abs(lz)) nx = Math.sign(lx) * ex; else nz = Math.sign(lz) * ez; u.x = h.x + c * nx + s * nz; u.z = h.z - s * nx + c * nz } }
    u.y = M.sea ? Math.max(M.h(u.x, u.z), M.water - .75) : M.h(u.x, u.z) }
  push(dt) { const L = this.units; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.st !== 'go' || !a.U.sp && 0) continue; const ra = a.cl === 'i' ? .75 : (a.U.len || 4) * .48; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.st !== 'go' || a.roof !== b.roof && (a.roof || b.roof)) continue; const dx = b.x - a.x, dz = b.z - a.z; if (dx > 7 || dx < -7 || dz > 7 || dz < -7) continue; const rb = b.cl === 'i' ? .75 : (b.U.len || 4) * .48, d = hyp(dx, dz) || .01, m = ra + rb + .2; if (d < m) { const k = Math.min(.5, dt * 3) * (m - d) / d, wa = a.U.sp ? (a.cl === 'i' ? 1 : .15) : 0, wb = b.U.sp ? (b.cl === 'i' ? 1 : .15) : 0, s = wa + wb || 1; a.x -= dx * k * wa / s; a.z -= dz * k * wa / s; b.x += dx * k * wb / s; b.z += dz * k * wb / s } } } }

  // ================= Schritt
  step(dt) {
    if (this.over) this.after = (this.after || 0) + dt; this.time += dt; if (!this.over) { this.score(dt); for (const T of this.teams) T.fs = Math.min(HK.FS.max, T.fs + dt / HK.FS.t) }
    if (this.later.length) { const L = this.later; this.later = []; for (const l of L) if (l.at <= this.time) l.f(); else this.later.push(l) }
    for (const s of this.ships) this.shipStep(s, dt); if (this.sea) this.navyStep(dt); if (this.subs.length) { for (const u of this.subs) this.subStep(u, dt); this.subs = this.subs.filter(u => !u.gone) }
    for (const a of this.airs) { if (a.st === 'fall') this.fall(a, dt); else if (a.boat) { this.boat(a, dt); continue } else if (a.plane && !a.hov) this.plane(a, dt); else this.heli(a, dt); if (a.gone || a.st === 'fall') continue;
      const hunt = a.st === 'hunt', W = a.A.w; for (let i = 0; i < W.length; i++) { const w = HK.W[W[i]]; if (!w) continue; a.cdw[i] -= dt; if (a.cdw[i] > 0) continue; const escort = W[i] === 'door' || a.ty === 'hip' && a.st === 'in' && hyp(a.lz.x - a.x, a.lz.z - a.z) < 95; if (!hunt && !escort || hyp(a.x, a.z) > 270) continue;
        let e = null; if (hunt && a.tgt && !a.tgt.gone && !a.tgt.dead && a.tgt.st !== 'down' && a.tgt.st !== 'fall' && w.d[a.tgt.A ? 3 : CLS[a.tgt.cl]] > 2 && hyp(a.tgt.x - a.x, a.tgt.z - a.z) < w.r) e = a.tgt; else { let b = w.r * .95; for (const u of this.navy.length ? this.units.concat(this.navy) : this.units) if (u.t !== a.t && u.st !== 'down' && u.st !== 'evac' && w.d[CLS[u.cl]] > 2) { const d = hyp(u.x - a.x, u.z - a.z); if (d < b) { b = d; e = u } } if (w.air) e = a.tgt }
        if (!e) { a.cdw[i] = .3; continue } if (hunt && !a.plane && Math.abs(wrap(yawOf(e.x - a.x, e.z - a.z) - a.yaw)) > .7) continue; if (w.air) { if (!e.A || hyp(e.x - a.x, e.z - a.z) > 130 || Math.abs(wrap(yawOf(e.x - a.x, e.z - a.z) - a.yaw)) > 1) { a.cdw[i] = .2; continue } a.ammo-- }
        if (this.fire(a, i, e)) { a.cdw[i] = w.cd * (.85 + R01() * .3); a.fireT = this.time } } }
    if (this.airs.some(a => a.gone)) this.airs = this.airs.filter(a => !a.gone);
    for (const u of this.units) if (!u.dead) this.ground1(u, dt); this.push(dt); this.projectiles(dt);
    if (this.units.some(u => u.dead)) this.units = this.units.filter(u => !u.dead);
    if (this.inside.length || this.units.some(u => u.inn)) this.stairs(dt);
    if (!this.over) for (const T of this.teams) if (T.ai) this.command(T, dt) }

  // ================= Einsatzleiter-KI
  command(T, dt) {
    T.think -= dt; if (T.think > 0) return; const D = T.ai; T.think = D.think * (.7 + R01() * .6); const t = T.id, Z = this.map.zone;
    if (!T.want || T.want.until < this.time || !this.can(t, T.want.id)) T.want = this.plan(T); const w = T.want; if (!w) return; if (T.money < this.price(t, w.id, w.li)) return;
    const A = HK.A[w.id], hot = A.role === 'F' && A.act !== 'drop' && A.act !== 'cap' || A.role === 'K' && !A.load || A.act === 'art' || A.act === 'cruise'; let p = null;
    if (this.sea && this.leader >= 0 && this.leader !== t && ['bomb', 'cruise', 'rock', 'gun', 'cluster'].includes(A.act) && !this.cv[this.leader].off && R01() < .3) { const s = this.cv[this.leader]; this.launch(t, w.id, w.li, s.x, s.z); T.want = null; return }
    if (A.act === 'boats') { const g = [...this.rigs].filter(g => g.own !== t).sort((a, b) => hyp(a.x - this.cv[t].x, a.z - this.cv[t].z) - hyp(b.x - this.cv[t].x, b.z - this.cv[t].z))[0] || this.rigs[t]; p = { x: g.x, z: g.z } } else if (A.role === 'M') p = this.cluster(u => u.t === t && u.st === 'down' && !u.roof, 30); else if (A.act === 'cap') p = { x: Z.x + this.map.bases[t].x * 20, z: Z.z + this.map.bases[t].z * 20 }; else if (hot) p = this.cluster(u => u.t !== t && u.st !== 'down', A.role === 'K' ? 30 : 16, u => (u.t === this.leader ? 2 : this.leader >= 0 && t !== this.leader ? .4 : 1) * u.U.val); else p = this.site(T, w, D);
    if (p) this.launch(t, w.id, w.li, p.x + (R01() - .5) * (p.roof ? 0 : 16) * D.sloppy, p.z + (R01() - .5) * (p.roof ? 0 : 16) * D.sloppy); T.want = null }
  cluster(f, r, val) { const L = this.units.filter(f); let b = null, bs = 0; for (const u of L) { let s = 0, x = 0, z = 0; for (const o of L) if (hyp(o.x - u.x, o.z - u.z) < r) { const v = val ? val(o) : 1; s += v; x += o.x * v; z += o.z * v } if (s > bs) { bs = s; b = { x: x / s, z: z / s, s } } } return b }
  plan(T) {
    const t = T.id, U = this.units, enemy = U.filter(u => u.t !== t && u.st !== 'down'), own = U.filter(u => u.t === t && u.st !== 'down'), arm = enemy.filter(u => u.cl === 'h').length, eAir = this.airs.filter(a => a.t !== t && a.st !== 'fall').length, down = this.cluster(u => u.t === t && u.st === 'down' && !u.roof, 30), ownAT = own.filter(u => u.ty === 'at').length, ownAA = own.filter(u => u.ty === 'aa' || u.ty === 'flak').length, eAA = enemy.filter(u => u.ty === 'aa' || u.ty === 'flak').length;
    const c = []; for (const A of HK.fleet(t, this.sea)) { if (!this.can(t, A.id)) continue; const n = A.load ? A.load.length : 1; for (let li = 0; li < n; li++) { const L = A.load && A.load[li], h = HK.heads(L), pr = this.price(t, A.id, li); if (L && T.heads + h > HK.CAP) continue; let s = 0;
        if (A.act === 'boats') { const mine = this.navy.filter(u => u.t === t).length, foe = this.navy.length - mine, r = this.rigs.filter(g => g.own === t).length; s = mine > 4 ? 0 : (r < 2 ? 2.6 : 1) + Math.max(0, foe / 2 - mine) * .5; s *= T.heads < 10 ? .35 : 1.15 }
        else if (A.act === 'sub') s = this.cv[L.foe].off ? 0 : L.foe === this.leader ? 6 : 1.1; else if (A.role === 'M') s = down && down.s >= 3 ? down.s * .9 : 0; else if (L) { s = 1.5 + h * .22 + (T.heads < 14 ? 2.5 : 0) + (L.g.at ? L.g.at * Math.min(1.1, arm * .35) - ownAT * .1 : 0) + (L.g.aa ? L.g.aa * Math.min(.7, eAir * .2) - ownAA * .6 : 0) + (L.v ? L.v.length * .9 : 0); if (T.heads > 34) s *= .55; if (A.act === 'drop') s *= .8 }
        else if (A.act === 'cap') s = eAir >= 2 ? eAir * .8 : 0; else if (A.role === 'K') s = enemy.length > 8 ? 4.2 + enemy.length * .06 + (A.w.includes('atgm') ? arm * .5 : 0) - eAA * .4 : 0; else { const q = this.cluster(u => u.t !== t && u.st !== 'down', 16, u => u.U.val); s = q && q.s > 90 ? q.s / 42 : 0 }
        s *= 420 / (pr + 260) * (.55 + R01() * .9); if (s > .2) c.push({ id: A.id, li, s, pr }) } }
    if (!c.length) return null; c.sort((a, b) => b.s - a.s); const w = c[0]; w.until = this.time + 26; return w }
  site(T, w, D) { const t = T.id, B = this.map.bases[t], Z = this.map.zone, A = HK.A[w.id], brave = T.zh < 3 || R01() < .25; let b = null, bs = -1e9; for (let i = 0; i < 26; i++) { const a = Math.atan2(B.z, B.x) + (R01() - .5) * 2.7, r = (brave ? 28 : 50) + R01() * 52, x = Z.x + Math.cos(a) * r, z = Z.z + Math.sin(a) * r, p = this.snap(x, z, w.id, w.li); if (!p) continue; const d = hyp(p.x - Z.x, p.z - Z.z), dg = this.danger(t, p.x, p.z, true) + this.danger(t, p.x, p.z, false) * .5, s = -d * .42 - dg * (brave ? .5 : 1.1) * (1 - D.sloppy * .6) - (p.mode === 'seil' ? 14 : 0) + R01() * 14; if (s > bs) { bs = s; b = p } }
    const L = A.load && A.load[w.li]; if (this.map.towers.length && L && !(L.v && L.v.length)) { const stay = Object.entries(L.g).reduce((q, [k, n]) => q + (HK.ROOF.stay[k] ? n : 0), 0); for (const o of this.map.towers) { const d = hyp(o.x - Z.x, o.z - Z.z); if (d > 96 || o.h < 9) continue; const p = this.snap(o.x, o.z, w.id, w.li); if (!p || !p.roof) continue; const own = this.units.filter(u => u.roof === o && u.t === t).length, foe = this.units.filter(u => u.roof === o && u.t !== t).length, dg = this.danger(t, o.x, o.z, true), s = -d * .42 - dg * (brave ? .5 : 1) + Math.min(stay, 6) * 4.5 - own * 4 - foe * 5 - (p.mode === 'seil' ? 5 : 0) + R01() * 14 - 6; if (s > bs) { bs = s; b = p } } }
    return b }
}
const alive = e => e && !e.gone && !e.dead && e.st !== 'down' && e.st !== 'fall' && e.st !== 'evac' && e.hp > 0;
HK.alive = alive; HK.wrap = wrap; HK.yawOf = yawOf; HK.Sim = Sim;
}
if (typeof module !== 'undefined') module.exports = HK;
