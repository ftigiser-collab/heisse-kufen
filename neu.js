// Heiße Kufen — Neue Einheiten auf Probe: je Kategorie eine. Lastdrohne, Tarnhubschrauber, Störjet, Brander, Werfer
'use strict';
if (typeof require !== 'undefined' && typeof HK === 'undefined') globalThis.HK = require('./fob.js');
{
const { clamp, TAU } = HK, hyp = Math.hypot, R01 = Math.random;

// ================= Werte
Object.assign(HK.W, {
  turret: { r: 60, cd: 1.15, n: 5, acc: .48, d: [13, 12, 2.5, 5], snd: 'hmg' },
  tow:    { r: 88, cd: 8, n: 1, acc: .9, d: [30, 280, 250, 0], proj: 'atgm', v: 60, sp: 3, pref: 'h' },
  brand:  { r: 900, cd: 9, n: 1, acc: 1, d: [70, 210, 270, 0], sp: 7 }
});
Object.assign(HK.U, {
  turm:  { name: 'Geschützturm', cl: 'l', hp: 460, sp: 0, w: ['turret'], k: 0, val: 48, len: 2.8 },
  rturm: { name: 'Raketenturm', cl: 'l', hp: 420, sp: 0, w: ['tow'], k: 0, val: 62, len: 2.8 },
  depot: { name: 'Nachschub', cl: 'l', hp: 320, sp: 0, w: [], k: 0, val: 26, len: 2.8 }
});
HK.USV = { name: 'Brander', hp: 80, sp: 30, w: [], val: 24 };
HK.JAM = { r: 92 };
const last = [{ n: 'Geschützturm', g: {}, v: ['turm'], sling: 1, c: 0, i: 'Feuert allein' }, { n: 'Raketenturm', g: {}, v: ['rturm'], sling: 1, c: 45, i: 'Gegen Fahrzeuge' }, { n: 'Nachschub', g: {}, v: ['depot'], sling: 1, c: -40, i: 'Heilt und repariert' }];
const N = {
  // Transport: unbemannte Lastdrohne mit zwei ineinandergreifenden Rotoren
  kmax:    { t: 0, name: 'K-MAX', role: 'T', hp: 250, sp: 42, cost: 170, turn: 14, fl: 0, R: 7, w: [], load: last, txt: 'Lastdrohne ohne Pilot, zwei Rotoren greifen ineinander. Stellt automatische Geschütztürme oder Nachschub ab.' },
  termit:  { t: 1, name: 'Termit', role: 'T', hp: 300, sp: 38, cost: 175, turn: 15, fl: 0, R: 7, w: [], load: last, txt: 'Lastdrohne ohne Pilot. Robust, langsam, bringt Geschütztürme oder Nachschub an die Front.' },
  kolibri: { t: 2, name: 'Kolibri', role: 'T', hp: 220, sp: 44, cost: 155, turn: 12, fl: 0, R: 7, w: [], load: last, txt: 'Lastdrohne nach altem Flettner-Prinzip. Günstig, bringt Geschütztürme oder Nachschub.' },
  // Kampf: Tarnhubschrauber, die Flugabwehr erfasst ihn erst aus der Nähe
  comanche:{ t: 0, name: 'Comanche', role: 'K', hp: 370, sp: 54, cost: 540, turn: 30, fl: 2, R: 9, w: ['chain', 'atgm'], stay: 36, stl: .5, txt: 'Tarnhubschrauber. Die Flugabwehr erfasst ihn erst auf halbe Entfernung, Waffen liegen im Rumpf.' },
  geist:   { t: 1, name: 'Geist', role: 'K', hp: 420, sp: 50, cost: 560, turn: 31, fl: 2, R: 9, w: ['chain', 'hrock'], stay: 34, stl: .52, txt: 'Schwarzer Tarnhubschrauber mit Koaxialrotor. Die Flugabwehr erfasst ihn erst auf halbe Entfernung.' },
  kauz:    { t: 2, name: 'Kauz', role: 'K', hp: 340, sp: 52, cost: 500, turn: 27, fl: 2, R: 9, w: ['chain', 'atgm'], stay: 34, stl: .48, txt: 'Leise wie sein Namensvetter. Die Flugabwehr erfasst ihn erst auf halbe Entfernung.' },
  // Jets: Störflugzeug, macht die Flugabwehr in seinem Kreis blind
  growler: { t: 0, name: 'Growler', role: 'F', deck: 1, hp: 420, sp: 92, cost: 270, turn: 32, fl: 2, w: [], act: 'jam', stay: 19, txt: 'Störjet. Solange er kreist, ist die gegnerische Flugabwehr unter ihm blind.' },
  fencerf: { t: 1, name: 'Fencer-F', role: 'F', hp: 440, sp: 94, cost: 280, turn: 34, fl: 2, w: [], act: 'jam', stay: 20, txt: 'Störjet auf Basis der Fencer. Solange er kreist, ist die gegnerische Flugabwehr unter ihm blind.' },
  ecr:     { t: 2, name: 'ECR', role: 'F', hp: 430, sp: 98, cost: 260, turn: 31, fl: 2, w: [], act: 'jam', stay: 18, txt: 'Tornado mit Störsendern. Solange er kreist, ist die gegnerische Flugabwehr unter ihm blind.' },
  // Marine: Brander, drei Sprengboote ohne Besatzung
  usv0:    { t: 0, name: 'Brander', role: 'S', only: 'sea', cost: 230, turn: 36, act: 'usv', w: ['brand'], txt: 'Drei unbemannte Sprengboote rasen auf ein Schiff deiner Wahl zu. Bordkanonen und Schnellboote können sie stoppen.' },
  usv1:    { t: 1, name: 'Brander', role: 'S', only: 'sea', cost: 240, turn: 36, act: 'usv', w: ['brand'], txt: 'Drei unbemannte Sprengboote rasen auf ein Schiff deiner Wahl zu. Bordkanonen und Schnellboote können sie stoppen.' },
  usv2:    { t: 2, name: 'Brander', role: 'S', only: 'sea', cost: 220, turn: 34, act: 'usv', w: ['brand'], txt: 'Drei unbemannte Sprengboote rasen auf ein Schiff deiner Wahl zu. Bordkanonen und Schnellboote können sie stoppen.' }
};
for (const k in N) HK.A[k] = { ...N[k], id: k, neu: 1, sw: 0, deck: N[k].deck || ('TK'.includes(N[k].role) ? 1 : undefined) };
Object.assign(HK.CV.spot, { kmax: [-20, 21], comanche: [10, 103], termit: [-20, 19], geist: [13, -14], kolibri: [-20, 21], kauz: [-18, 94] });
// Basis: Raketenwerfer als fünftes Modul
HK.BAU.werfer = { name: 'Werfer', cost: [310, 230], t: 8, u: 'werfer', neu: 1, txt: 'Jagt eine Raketensalve auf den größten Pulk im Umkreis.', txt2: 'Mehr Raketen, kürzere Pause, weiter.' };
HK.U.werfer = { name: 'Werfer', cl: 'l', hp: 440, sp: 0, w: [], k: 0, val: 58, len: 4 };
HK.FOBK = ['moerser', 'werfer', 'flak', 'drohne', 'pad'];

// ================= Erweiterung der Simulation
Object.assign(HK.fobSim, {
  neuStep(dt) {
    // Störkreise, sobald der Jet über dem Ziel kreist
    this.jams = this.airs.filter(a => a.A.act === 'jam' && a.st === 'hunt' && !a.gone).map(a => { if (!a.jm) { a.jm = 1; this.say(a.t, `${a.A.name}: Störsender an, ihr Radar ist blind.`) } return { t: a.t, x: a.lz.x, z: a.lz.z, r: HK.JAM.r, a } });
    this.depT = (this.depT || 0) - dt; if (this.depT <= 0) { this.depT = .5; for (const d of this.units) if (d.ty === 'depot' && d.st === 'go' && !d.dead) for (const u of this.units) if (u !== d && u.t === d.t && u.st === 'go' && !(u.bt > 0) && u.hp < u.mhp && hyp(u.x - d.x, u.z - d.z) < 24) u.hp = Math.min(u.mhp, u.hp + u.mhp * (u.fix ? .004 : .014)) }
    for (const F of this.fobs) if (!F.dead) this.werf(F, dt) },
  // Ist diese Stellung gerade gestört? t: nur Störer dieser Fraktion zählen
  jammed(u, t) { for (const j of this.jams || []) if (j.t !== u.t && (t === undefined || j.t === t) && hyp(u.x - j.x, u.z - j.z) < j.r) return true; return false },
  werf(F, dt) { const u = F.mod.werfer; if (!u || u.bt > 0 && !u.up) return; u.rk = (u.rk ?? 5) - dt; if (u.rk > 0) return; const big = u.lv > 1, r = big ? 185 : 160, q = this.cluster(e => e.t !== F.t && e.st === 'go' && !e.roof && !(e.bt > 0) && hyp(e.x - u.x, e.z - u.z) < r && hyp(e.x - u.x, e.z - u.z) > 34, 13, e => e.kon ? 8 : e.U.val); if (!q || q.s < 58) { u.rk = 1.5; return }
    const n = big ? 14 : 9; u.rk = big ? 20 : 27; u.tyaw = HK.yawOf(q.x - u.x, q.z - u.z); for (let i = 0; i < n; i++) this.later.push({ at: this.time + .5 + i * .17, f: () => { if (u.dead) return; const w = R01() * TAU, k = Math.sqrt(R01()) * 11, X = q.x + Math.cos(w) * k, Z = q.z + Math.sin(w) * k; this.shoot({ x: u.x, y: u.y + .4, z: u.z, vx: 0, vz: 0, t: F.t, A: null, cl: 'l', ty: 'werfer', st: 'go', fix: 1 }, { proj: 'arc', T: clamp(hyp(X - u.x, Z - u.z) / 46, 1.3, 3.6), d: [34, 46, 20, 0], sp: 5, rk: 1 }, null, X, this.ground(X, Z), Z) } });
    if (!u.sag || R01() < .3) { u.sag = 1; this.say(F.t, 'Werfer: Salve ist raus.') } },
  // Brander: auf dem Ring um die Insel zum Ziel, die letzten Meter geradeaus
  usvShip(t, x, z) { let b = null, bd = 1e9; for (const s of this.ships) if (s.t !== t && !s.off && !s.sunk) { const d = this.hullDist(s, x, z); if (d < bd) { bd = d; b = s } } return b },
  launchUsv(t, k, s, W) { const c = this.cv[t], b = this.launchBoat(t, k); Object.assign(b, { U: HK.USV, ty: 'usv' + t, hp: HK.USV.hp, mhp: HK.USV.hp, kam: s, W, rig: -1, cdw: [], tm: 0, off: (k - 1) * 9 }); return b },
  usvStep(u, dt) { u.tm += dt; let s = u.kam; if (!s || s.off > 0 || s.sunk) { s = u.kam = this.usvShip(u.t, u.x, u.z); if (!s) { u.dead = true; return } } const M = this.map, th = Math.atan2(u.z, u.x), dl = HK.wrap(Math.atan2(s.z, s.x) - th), ds = this.hullDist(s, u.x, u.z);
    if (ds < 3.4 || u.tm > 75) { u.dead = true; this.boom(u.x, M.water + 1, u.z, u.W, u.t, u, 2.4); return }
    let tx, tz; if (Math.abs(dl) > .38 && ds > 60) { const q = th + clamp(dl, -.2, .2), R = 206 + u.off; tx = Math.cos(q) * R; tz = Math.sin(q) * R } else { const [X, Z] = this.loc(s, 0, clamp(this.rel(s, u.x, u.z)[1], -s.L * .36, s.L * .36)); tx = X; tz = Z }
    let dx = tx - u.x, dz = tz - u.z, n = hyp(dx, dz) || 1; dx /= n; dz /= n; const push = (x, z, k) => { const l = hyp(x, z) || 1; dx += x / l * k; dz += z / l * k };
    for (const o of this.ships) if (o !== s) { const d = this.hullDist(o, u.x, u.z); if (d < 26) { const [l, f] = this.rel(o, u.x, u.z), a = Math.abs(l) - o.W / 2, b = Math.abs(f) - o.L / 2, [X, Z] = this.loc(o, a > b ? Math.sign(l) * 9e3 : 0, a > b ? 0 : Math.sign(f) * 9e3); push(X - o.x, Z - o.z, 2.4 * (1 - d / 26)) } } for (const g of this.rigs) { const d = hyp(g.x - u.x, g.z - u.z); if (d < 28) push(u.x - g.x, u.z - g.z, 3 * (1 - d / 28)) } const sh = M.sd(u.x, u.z); if (sh < 17) push(u.x, u.z, 3 * (1 - sh / 18));
    const w = HK.wrap(HK.yawOf(dx, dz) + Math.sin(this.time * 2.1 + u.id) * (ds > 40 ? .16 : 0) - u.yaw), yr = clamp(w * 2.2, -1.5, 1.5); u.yr += (yr - u.yr) * Math.min(1, dt * 4); u.yaw += u.yr * dt; u.v += (HK.USV.sp * clamp(1.15 - Math.abs(w) * .3, .5, 1) - u.v) * Math.min(1, dt * 1.2); u.vx = -Math.sin(u.yaw) * u.v; u.vz = -Math.cos(u.yaw) * u.v; u.x += u.vx * dt; u.z += u.vz * dt; u.rol += (u.yr * .3 - u.rol) * Math.min(1, dt * 4) }
});
}
if (typeof module !== 'undefined') module.exports = HK;
