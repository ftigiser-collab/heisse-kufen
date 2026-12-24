// Heiße Kufen — Einsatzarten, Wetter und Geschwader (Regeln, ohne Grafik)
'use strict';
if (typeof require !== 'undefined' && typeof HK === 'undefined') globalThis.HK = require('./map.js');
{
const { clamp, mix, TAU } = HK, hyp = Math.hypot, R01 = Math.random;

// ================= Einsatzarten
// Du hast nur acht Maschinen dabei, die Gegner ihre ganze Flotte: das gleicht der Wert bei „Zone“ aus
// foe: Einkommen des einen Gegners gegenüber einem Gefecht mit drei Fraktionen, je Schwierigkeitsgrad
HK.MODES = {
  zone: { name: 'Zone halten', sh: 'Zone', foe: [.84, .84, .9], txt: 'Drei Fraktionen, eine Zone. Wer die meisten Leute drin hat, sammelt Punkte.' },
  evak: { name: 'Evakuierung', sh: 'Evakuierung', foe: [1.5, 1.88, 2.02], txt: 'Eingeschlossene Trupps warten auf dich. Lande in ihrer Nähe, dann steigen sie ein.' },
  konvoi: { name: 'Konvoi schützen', sh: 'Konvoi', eq: [.97, 1.12, .84], foe: [.5, .6, .76], txt: 'Fünf Lkw müssen quer über die Karte. Drei müssen ankommen.' },
  halten: { name: 'Stellung halten', sh: 'Stellung', foe: [1.35, 1.54, 1.72], txt: 'Deine Leute sind schon da. Halte die Stellung, bis die Zeit um ist.' },
  traeger: { name: 'Träger versenken', sh: 'Träger', foe: [.56, .8, .9], sea: 1, txt: 'Versenke den gegnerischen Flugzeugträger, bevor deiner sinkt. Nur auf See.' }
};

HK.lvl = (L, l) => { const i = clamp(Math.floor(l), 0, L.length - 2); return mix(L[i], L[i + 1], clamp(l - i, 0, 1)) };

// ================= Licht und Wetter
// see: Sichtweite am Boden, aa: Reichweite der Flugabwehr, acc: Trefferchance, fly: Tempo der Hubschrauber, drift: Streuung der Jets in Metern
HK.WET = {
  tag: { name: 'Tag', see: 1, aa: 1, acc: 1, fly: 1, drift: 0, txt: '' },
  abend: { name: 'Abend', see: 1, aa: 1, acc: 1, fly: 1, drift: 0, txt: '' },
  nacht: { name: 'Nacht', see: .8, aa: .74, acc: .9, fly: 1, drift: 3, txt: 'Nacht: Truppen sehen kürzer, die Flugabwehr reicht nicht so weit.' },
  regen: { name: 'Regen', see: .9, aa: .9, acc: .88, fly: .97, drift: 4, txt: 'Regen: alle treffen schlechter, Bomben streuen.' },
  sturm: { name: 'Sturm', see: .74, aa: .62, acc: .84, fly: .9, drift: 9, txt: 'Sturm: kaum Sicht, langsamer Anflug, aber auch blinde Flugabwehr.' }
};

// ================= Geschwader: Vorschläge mit acht Maschinen
HK.SQ = 8;
const SQL = [['bird', 'hawk', 'osprey', 'chinook', 'dustoff', 'apache', 'falcon', 'warthog'], ['hoplite', 'hip', 'halo', 'hipmed', 'hind', 'havoc', 'fulcrum', 'fencer'], ['gazelle', 'huey', 'nh90', 'christoph', 'lynx', 'tiger', 'typhoon', 'tornado']];
const SQS = [['bird', 'hawk', 'chinook', 'dustoff', 'apache', 'tomcat', 'pat0', 'cru0'], ['hip', 'halo', 'hipmed', 'hind', 'havoc', 'fulcrum', 'pat1', 'art1'], ['huey', 'nh90', 'christoph', 'lynx', 'tiger', 'rafale', 'pat2', 'cru2']];
const SQT = [['hawk', 'chinook', 'dustoff', 'apache', 'tomcat', 'hornet', 'sub0', 'cru0'], ['hip', 'halo', 'hipmed', 'hind', 'fulcrum', 'fencer', 'sub1', 'cru1'], ['huey', 'nh90', 'christoph', 'tiger', 'rafale', 'tornado', 'sub2', 'cru2']];
HK.squad = (t, sea, mode) => (mode === 'traeger' ? SQT : sea ? SQS : SQL)[t].slice();
// Reihenfolge in der Leiste: Transport, Rettung, Kampf, Jets, Marine
const ORD = 'TMKFS'; HK.sortSq = L => L.slice().sort((a, b) => { const A = HK.A[a], B = HK.A[b]; return ORD.indexOf(A.role) - ORD.indexOf(B.role) || A.cost - B.cost });
// Land- und Seefassung derselben Aufgabe
HK.TWIN = { falcon: 'tomcat', tomcat: 'falcon', typhoon: 'rafale', rafale: 'typhoon', alpha: 'harrier', harrier: 'alpha' };
HK.fit = (L, sea) => L.map(id => { const A = HK.A[id]; return !A.only || A.only === (sea ? 'sea' : 'land') ? id : HK.TWIN[id] }).filter((id, i, a) => id && a.indexOf(id) === i);
HK.seats = A => A.load ? Math.max(4, ...A.load.map(L => HK.heads({ g: L.g }))) : A.role === 'M' ? 6 : 0;

// Karte auf zwei Gegner vorbereiten: der Feind kommt von gegenüber, die dritte Fraktion fehlt
HK.prep = (m, me, mode, foe) => { const B = m.bases; m.bases = [0, 1, 2].map(i => B[(i - me + 3) % 3]); if (mode && mode !== 'zone') { const a = 150 / 180 * Math.PI; m.bases = [0, 1, 2].map(i => i === me ? { x: 0, z: 1 } : i === foe ? { x: 0, z: -1 } : { x: Math.cos(a), z: Math.sin(a) }) } return m };

// ================= Ablauf eines Einsatzes mit eigenem Ziel
HK.Mission = class {
  constructor(s, id, len, foe) { this.s = s; this.id = id; this.L = len <= 60 ? 0 : len <= 100 ? 1 : 2; this.foe = foe; this.me = s.me; this.t = 0; this.tk = 1; this.n = 0; const Z = s.map.zone; this.c0 = { x: Z.x, z: Z.z }; this[id + '0']() }
  say(t) { this.s.say(this.me, t) }
  end(win, stars) { if (this.s.over) return; this.s.over = { win: win ? this.me : this.foe, ms: 1, stars: win ? clamp(stars, 1, 3) : 0 }; this.s.ev.push({ t: 'over' }) }
  zone(x, z, r) { const Z = this.s.map.zone; Z.x = x; Z.z = z; if (r) Z.r = r }
  // Truppen, deren Ziel nicht mehr zur wandernden Zone passt, suchen sich ein neues
  regroup(k) { for (const u of this.s.units) if (u.goal && !u.kon && !u.roof) { const F = this.s.focus(u.t); if (hyp(u.goal.x - F.x, u.goal.z - F.z) > F.r && R01() < k) u.goal = null } }
  step(dt) { this.t += dt; this[this.id + '1'](dt); this.tk -= dt; if (this.tk <= 0) { this.tk = 1; this.n++; const T = this.s.teams, a = T[this.me].zh, b = T[this.foe].zh, h = a > b ? this.me : b > a ? this.foe : -1; if (h !== this.s.hold) this.s.hold = h; this.regroup(.4); if (this[this.id + '2']) this[this.id + '2'](a, b) } }
  focus(t) { return t === this.foe && this.fz || this.s.map.zone }

  // ---- Stellung halten
  halten0() { const s = this.s, Z = s.map.zone; Z.r = 42; this.dur = [210, 300, 410][this.L]; this.q = 100; this.wave = 62; for (const [k, n] of [['rifle', 7], ['mg', 2], ['at', 2], ['aa', 1], ['medic', 1]]) for (let i = 0; i < n; i++) { let x, z, j = 0; do { const a = R01() * TAU, r = Math.sqrt(R01()) * 30; x = Z.x + Math.cos(a) * r; z = Z.z + Math.sin(a) * r } while (s.map.nearHouse(x, z) < 1 && j++ < 20); s.spawn(this.me, k, x, z) } }
  halten1(dt) { const T = this.s.teams, F = T[this.foe]; F.inc = F.inc0 * (.72 + .62 * this.t / this.dur); this.wave -= dt; if (this.wave <= 0) { this.wave = 66; F.money += 420 * F.inc0 / 1.5 + 120 * this.L; this.say('Achtung, Angriffswelle!') } const a = T[this.me].zh, b = F.zh; if (b > a) this.q -= dt * (a ? .7 + 1.1 * Math.min(1, (b - a) / 14) : 2.6); else if (a > b) this.q = Math.min(100, this.q + dt * .45);
    if (this.q <= 0) this.end(false); else if (this.t >= this.dur) this.end(true, this.q > 75 ? 3 : this.q > 40 ? 2 : 1) }
  // ---- Konvoi
  konvoi0() { const s = this.s, M = s.map, Z = M.zone, b = M.roads[0].b, P = []; let v0 = 0, bd = 1e9; for (let v = -60; v <= 60; v += 2) { const [x, z] = b.at(v), d = hyp(x - Z.x, z - Z.z); if (d < bd) { bd = d; v0 = v } } const ok = v => { const [x, z] = b.at(v); return s.sea ? M.sd(x, z) < -9 : hyp(x, z) < [140, 196, 196][this.L] }; let a = v0, c = v0; while (ok(a - 3)) a -= 3; while (ok(c + 3)) c += 3; for (let v = a; v <= c; v += 2) P.push(b.at(v)); if (P[0][1] < P[P.length - 1][1]) P.reverse();
    // Weg entlang der Straße, nach Metern abrufbar
    const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.P = P; this.S = S; this.end_ = S[S.length - 1]; this.sp = this.end_ / [150, 225, 300][this.L]; this.q = 34; this.v = 0; this.in = 0; this.tr = []; Z.r = 44;
    for (let i = 0; i < 5; i++) { const [x, z, y] = this.at(this.q - i * 11), u = s.spawn(this.me, 'truck', x, z, { yaw: y }); u.kon = 1; u.off = i * 11; this.tr.push(u) } for (const [k, n] of [['rifle', 5], ['mg', 1], ['at', 1]]) for (let i = 0; i < n; i++) { const [x, z] = this.at(this.q - 5 - R01() * 40); s.spawn(this.me, k, x + (R01() < .5 ? -5 : 5), z + (R01() - .5) * 6) } this.fz = { x: 0, z: 0, r: 34 }; this.konvoi1(0) }
  at(q) { const S = this.S, P = this.P; q = clamp(q, 0, this.end_); let a = 0, b = S.length - 1; while (b - a > 1) { const m = a + b >> 1; S[m] <= q ? a = m : b = m } const k = (q - S[a]) / (S[b] - S[a] || 1), dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1]; return [mix(P[a][0], P[b][0], k), mix(P[a][1], P[b][1], k), HK.yawOf(dx, dz)] }
  konvoi1(dt) { const s = this.s; this.v += clamp((this.jam ? .3 : 1) * this.sp - this.v, -3 * dt, .9 * dt); this.q += this.v * dt; let n = 0, lead = 0; for (const u of this.tr) { if (u.dead || u.gone_) continue; const q = this.q - u.off; if (q >= this.end_) { u.gone_ = 1; u.dead = true; this.in++; s.earn(this.me, 110, 'Lkw durch', u.x, u.z); this.say(`Lkw ist durch, ${this.in} von 5.`); continue } const [x, z, y] = this.at(q); u.x = x; u.z = z; u.y = s.ground(x, z); if (s.map.bridges && s.map.inWater(x, z)) u.y = Math.max(u.y, .4); u.yaw += clamp(HK.wrap(y - u.yaw), -1.4 * dt, 1.4 * dt) || 0; if (!dt) u.yaw = y; u.v = this.v; n++; lead = Math.max(lead, q) }
    this.left = n; const c = this.at(Math.max(0, lead - 14)), f = this.at(lead + 52); this.zone(c[0], c[1]); this.lead = lead; this.fz.x = f[0]; this.fz.z = f[1]; if (this.in + n < 3) this.end(false); else if (!n) this.end(true, this.in - 2) }
  konvoi2() { const s = this.s, [x, z] = this.at(this.lead); let a = 0, b = 0; for (const u of s.units) { if (u.st !== 'go' || u.kon) continue; const d = hyp(u.x - x, u.z - z); if (d < 30) u.t === this.me ? a += u.U.k : b += u.U.k } const j = b >= 3 && b > a; if (j && !this.jam) this.say('Konvoi sitzt fest! Der Weg muss frei werden.'); else if (!j && this.jam) this.say('Weg ist frei, Konvoi rollt.'); this.jam = j }
  // ---- Evakuierung
  evak0() { const s = this.s, M = s.map, n = [2, 3, 4][this.L], R = s.sea ? 92 : 150; this.K = []; this.sv = 0; this.lost = 0; this.per = 8; this.all = n * 8; for (let i = 0; i < 900 && this.K.length < n; i++) { const a = R01() * TAU, r = (s.sea ? 24 : 44) + R01() * (R - 44), x = Math.cos(a) * r, z = Math.sin(a) * r + (s.sea ? 0 : 14), g = i > 500 ? 40 : s.sea ? 62 : 82; if (z < -110 || M.inWater(x, z) || M.nearHouse(x, z) > 26 && i < 400 || M.nearHouse(x, z) < 3 || M.towers.length && M.roofOf(x, z, 4) || this.K.some(k => hyp(k.x - x, k.z - z) < g)) continue; let f = 0; for (let q = 0; q < 14 && !f; q++) for (const d of [10, 18, 26]) if (M.lz(x + Math.cos(q / 14 * TAU) * d, z + Math.sin(q / 14 * TAU) * d, 9) === 'land') f = 1; if (f) this.K.push({ x, z }) } while (this.K.length < n) this.K.push({ x: (R01() - .5) * 80, z: (R01() - .5) * 80 }); this.i = -1; this.gap = 0; this.P = []; this.evakN() }
  evakN() { this.i++; if (this.i >= this.K.length) { this.fin(); return } const k = this.K[this.i], s = this.s; this.zone(k.x, k.z, 32); this.end_ = 170; this.P = []; const G = ['rifle', 'rifle', 'rifle', 'mg', 'rifle', 'at', 'rifle', 'rifle']; for (const g of G) { const a = R01() * TAU, r = 2 + R01() * 9, u = s.spawn(this.me, g, k.x + Math.cos(a) * r, k.z + Math.sin(a) * r); u.pax = 1; u.hold = 4; this.P.push(u) } for (const u of s.units) if (!u.pax) u.goal = null; this.say(this.i ? 'Nächster Trupp meldet sich. Holt uns hier raus!' : 'Hier eingeschlossener Trupp, holt uns raus!') }
  evak1(dt) { if (this.gap > 0) { this.gap -= dt; if (this.gap <= 0) this.evakN(); return } let n = 0; for (const u of this.P) { if (u.cnt) continue; if (u.saved) { u.cnt = 1; this.sv++ } else if (u.dead) { u.cnt = 1; this.lost++ } else n++ } this.wait = n; this.end_ -= dt; if (this.end_ <= 0 && n && !this.s.airs.some(a => a.t === this.me && (a.st === 'aid' || a.st === 'land' || a.st === 'unload') && hyp(a.x - this.s.map.zone.x, a.z - this.s.map.zone.z) < 60)) { for (const u of this.P) if (!u.cnt) { u.cnt = 1; this.lost++; u.pax = 0 } this.say('Zu spät, der Trupp schlägt sich zu Fuß durch.'); n = 0 }
    if (this.all - this.lost < this.need) { this.fin(); return } if (!n) { this.gap = 5; if (this.i + 1 >= this.K.length) this.fin() } }
  get need() { return Math.ceil(this.all * .55) }
  fin() { const q = this.sv / this.all; this.end(this.sv >= this.need, q > .85 ? 3 : q > .7 ? 2 : 1) }
  // ---- Träger versenken
  traeger0() { const s = this.s; for (const i of [this.me, this.foe]) { const c = s.cv[i]; c.hp = c.mhp = HK.CV.hp * [1.15, 1.7, 2.5][this.L]; c.big = 1 } }
  traeger1() { }
  sunk(s) { this.end(s.t === this.foe, 1 + (this.s.cv[this.me].hp > this.s.cv[this.me].mhp * .35 ? 1 : 0) + (this.s.cv[this.me].hp > this.s.cv[this.me].mhp * .7 ? 1 : 0)) }

  // Anzeige: Überschrift, große Zahl, Zusatz, Balken 0 bis 1, Restzeit in Simulationssekunden
  hud() { const s = this.s; if (this.id === 'halten') return { a: 'Stellung', b: Math.ceil(this.q) + ' %', p: this.q / 100, warn: this.q < 40, c: 'Noch', t: Math.max(0, this.dur - this.t), q: this.t / this.dur };
    if (this.id === 'konvoi') return { a: 'Lkw', b: `${this.in + this.left} von 5`, p: this.lead / this.end_, warn: this.jam || this.in + this.left < 4, c: this.jam ? 'Sitzt fest' : 'Unterwegs', d: Math.round(Math.min(1, this.lead / this.end_) * 100) + ' %', q: this.lead / this.end_ };
    if (this.id === 'evak') return { a: 'Gerettet', b: `${this.sv} von ${this.need}`, p: this.sv / this.need, c: `Trupp ${Math.min(this.i + 1, this.K.length)} von ${this.K.length}`, d: this.gap > 0 ? '…' : `${this.wait ?? 8} warten`, t2: Math.max(0, this.end_), warn: this.end_ < 40 && this.wait > 0 };
    const a = s.cv[this.me], b = s.cv[this.foe]; return { a: 'Unser Träger', b: Math.ceil(a.hp / a.mhp * 100) + ' %', p: a.hp / a.mhp, warn: a.hp < a.mhp * .35, c: 'Ihr Träger', d: Math.ceil(b.hp / b.mhp * 100) + ' %', q: b.hp / b.mhp } }
};
const STRIKE = { bomb: 1, cruise: 1, rock: 1, gun: 1, cluster: 1, art: 1 }; HK.STRIKE = STRIKE;
}
if (typeof module !== 'undefined') module.exports = HK;
