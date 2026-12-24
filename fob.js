// Heiße Kufen — FOB: vorgeschobene Basis aufbauen, ausbauen, verteidigen (Regeln, ohne Grafik)
'use strict';
if (typeof require !== 'undefined' && typeof HK === 'undefined') globalThis.HK = require('./einsatz.js');
{
const { clamp, TAU } = HK, hyp = Math.hypot, R01 = Math.random;

// ================= Werte
// Module: Preis je Stufe, Bauzeit in Simulationssekunden
HK.BAU = {
  ausbau: { name: 'Ausbau', cost: [320], t: 11, txt: 'Vier Module, Stufe 2' },
  moerser: { name: 'Mörser', cost: [210, 180], t: 7, u: 'moerser', w: ['mort', 'mort2'], txt: 'Feuert von selbst auf Trupps in Reichweite.', txt2: 'Schießt weiter und schneller.' },
  flak: { name: 'Flak', cost: [220, 190], t: 7, u: 'kanone', w: ['aagun', 'aagun2'], txt: 'Schießt auf Hubschrauber und Jets.', txt2: 'Mehr Reichweite, mehr Schaden.' },
  drohne: { name: 'Drohne', cost: [230, 200], t: 6, u: 'drohne', txt: 'Kreist über dem Kampf, deine Leute treffen besser.', txt2: 'Wirft zusätzlich Granaten ab.' },
  pad: { name: 'Helipad', cost: [240, 200], t: 8, u: 'pad', txt: 'Hubschrauber starten von hier: kurzer Weg, schnelle Wartung.', txt2: 'Nimmt auch große Maschinen und Fahrzeuge an Bord.' }
};
HK.FOBK = ['moerser', 'flak', 'drohne', 'pad'];
Object.assign(HK.U, {
  fob: { name: 'FOB', cl: 'l', hp: 2600, sp: 0, w: [], k: 0, val: 70, len: 7 },
  moerser: { name: 'Mörser', cl: 'l', hp: 420, sp: 0, w: ['mort'], k: 0, val: 48, len: 3.4 },
  kanone: { name: 'Flak', cl: 'l', hp: 640, sp: 0, w: ['aagun'], k: 0, val: 55, len: 4 },
  drohne: { name: 'Drohnenstation', cl: 'l', hp: 420, sp: 0, w: [], k: 0, val: 42, len: 3.2 },
  pad: { name: 'Helipad', cl: 'l', hp: 760, sp: 0, w: [], k: 0, val: 36, len: .4 },
  kiste: { name: 'Baucontainer', cl: 'l', hp: 300, sp: 0, w: [], k: 0, val: 40, len: 5 }
});
Object.assign(HK.W, {
  mort: { r: 135, min: 28, cd: 7.5, n: 1, acc: 1, d: [58, 58, 28, 0], proj: 'arc', v: 46, sp: 6.2, spread: 7, mort: 1 },
  mort2: { r: 162, min: 28, cd: 5.4, n: 1, acc: 1, d: [62, 64, 32, 0], proj: 'arc', v: 48, sp: 6.4, spread: 6.2, mort: 1 },
  aagun: { r: 102, cd: 1.5, n: 6, acc: .34, d: [8, 7, 2, 14], snd: 'ac', pref: 'a' },
  aagun2: { r: 116, cd: 1.15, n: 6, acc: .36, d: [9, 8, 3, 17], snd: 'ac', pref: 'a' }
});
// Lieferung: ein schwerer Hubschrauber bringt Container und Bautrupp
['crane', 'helix', 'stallion'].forEach((b, t) => { const B = HK.A[b]; HK.A['fob' + t] = { ...B, id: 'fob' + t, base: b, t, name: 'FOB', role: 'B', bau: 1, only: undefined, cost: 340, turn: 14, load: [{ n: 'Bautrupp und Container', g: { rifle: 3, mg: 1 }, v: ['kiste'], sling: 1, c: 0 }], txt: 'Vorgeschobene Basis. Ein schwerer Hubschrauber bringt Container und Bautrupp.' } });
const fl0 = HK.fleet; HK.fleet = (t, sea) => fl0(t, sea).filter(a => !a.bau);

// ================= Erweiterung der Simulation
HK.fobSim = {
  fobOf(t) { return this.fobs.find(F => F.t === t && !F.dead) || null },
  // Platz suchen: eben und frei, außerhalb der Zone, daneben noch Raum für den Landeplatz
  fobSite(t, x, z) { if (this.fobOf(t)) return null; const M = this.map, Z = M.zone, lim = 192, r0 = hyp(x, z); if (r0 > lim) { x *= lim / r0; z *= lim / r0 } { const B = M.bases[t], d = hyp(x - Z.x, z - Z.z), q = Z.r + 9; if (d < q) { const [a, b] = d > 8 ? [(x - Z.x) / d, (z - Z.z) / d] : [B.x, B.z]; x = Z.x + a * q; z = Z.z + b * q } } const ok = (X, Z2) => { if (M.free(X, Z2) < 10 || M.inWater(X, Z2) || hyp(X, Z2) > lim || this.sea && M.sd(X, Z2) > -13 || hyp(X - Z.x, Z2 - Z.z) < Z.r + 6) return null; if (this.fobs.some(F => !F.dead && hyp(F.x - X, F.z - Z2) < 44) || this.airs.some(a => a.A.bau && a.st !== 'out' && a.st !== 'fall' && hyp(a.lz.x - X, a.lz.z - Z2) < 40)) return null; const back = Math.atan2(Z2 - Z.z, X - Z.x); for (let i = 0; i < 16; i++) { const a = back + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 16; for (const d of [19, 22]) { const px = X + Math.cos(a) * d, pz = Z2 + Math.sin(a) * d; if (M.free(px, pz) >= 6.8 && !M.inWater(px, pz) && (!this.sea || M.sd(px, pz) < -9)) return { x: px, z: pz } } } return null };
    for (let r = 0; r <= 84; r += r < 42 ? 3 : 5) for (let i = 0, n = Math.max(1, Math.ceil(r * 1.3)); i < n; i++) { const a = i / n * TAU + 1.6, X = x + Math.cos(a) * r, Y = z + Math.sin(a) * r, pad = ok(X, Y); if (pad) return { x: X, z: Y, mode: 'haken', fob: 1, pad } } return null },
  fobDrop(a) { const p = a.lz, Z = this.map.zone, yaw = HK.yawOf(Z.x - p.x, Z.z - p.z), F = { fob: 1, id: a.id, t: a.t, x: p.x, z: p.z, y: this.map.h(p.x, p.z), yaw, cos: Math.cos(yaw), sin: Math.sin(yaw), W: 22, L: 22, st: 1, name: 'FOB', mod: {}, spent: a.cost, busy: null, dr: null, t0: this.time, dead: 0 }; F.pad = { x: p.pad.x, z: p.pad.z, y: this.map.h(p.pad.x, p.pad.z) }; F.bt = this.rel(F, F.pad.x, F.pad.z); this.fobs.push(F); F.core = this.fobPart(F, 'fob', 0, -3.5, 9); this.ev.push({ t: 'bau', x: F.x, z: F.z }); this.say(a.t, 'Container steht, wir bauen die FOB auf.'); return F },
  fobPart(F, ty, l, f, bt) { const [x, z] = this.loc(F, l, f), u = this.spawn(F.t, ty, x, z, { yaw: F.yaw }); u.fix = 1; u.F = F; u.bt = u.b0 = bt; u.hp = u.mhp * .3; u.tyaw = F.yaw; u.lv = 1; u.sl = [l, f]; return u },
  // Was geht gerade? why ist leer, wenn gebaut werden kann
  bauInfo(t, k) { const F = this.fobOf(t), B = HK.BAU[k], T = this.teams[t], m = F && F.mod[k], lv = k === 'ausbau' ? F ? F.st - 1 : 0 : m ? m.lv : 0, max = B.cost.length, cost = B.cost[Math.min(lv, max - 1)], u = k === 'ausbau' ? F && F.core : m, busy = u && u.bt > 0 ? u.bt : 0, o = { lv, max, cost, busy, b0: u ? u.b0 : 1, full: lv >= max, why: '' };
    if (!F) o.why = 'Erst die FOB absetzen.'; else if (F.core.bt > 0 && k !== 'ausbau') o.why = F.core.up ? 'Der Ausbau läuft noch.' : 'Die FOB wird noch aufgebaut.'; else if (busy) o.why = k === 'ausbau' ? F.core.up ? 'Der Ausbau läuft schon.' : 'Die FOB wird noch aufgebaut.' : `${B.name} wird gerade gebaut.`; else if (o.full) o.why = k === 'ausbau' ? 'Die FOB ist voll ausgebaut.' : `${B.name} ist voll ausgebaut.`; else if (k !== 'ausbau' && lv && F.st < 2) o.why = 'Stufe 2 braucht erst den Ausbau der FOB.'; else if (k !== 'ausbau' && !lv && Object.keys(F.mod).length >= (F.st > 1 ? 4 : 2)) o.why = F.st > 1 ? 'Vier Module sind das Maximum.' : 'Zwei Module sind das Maximum. Für mehr erst ausbauen.'; else if (T.money < cost) o.why = '$'; o.lock = !!F && !busy && !o.full && !!o.why && o.why !== '$'; return o },
  bau(t, k) { const i = this.bauInfo(t, k), F = this.fobOf(t), T = this.teams[t]; if (i.why || this.over) return false; T.money -= i.cost; F.spent += i.cost; const B = HK.BAU[k]; if (k === 'ausbau') { F.core.bt = F.core.b0 = B.t; F.core.up = 1 } else if (!i.lv) { const [l, f] = { moerser: [-7, 2.5], flak: [7, 2.5], drohne: [0, 7.5], werfer: [-7.2, -4.2], pad: F.bt }[k]; F.mod[k] = this.fobPart(F, B.u, l, f, B.t) } else { const u = F.mod[k]; u.bt = u.b0 = B.t; u.up = 1 } this.ev.push({ t: 'bau', x: F.x, z: F.z }); this.say(t, k === 'ausbau' ? 'Pioniere verstärken die FOB.' : `Pioniere bauen: ${B.name}${i.lv ? ', Stufe 2' : ''}.`); return true },
  // Abbauen und an anderer Stelle neu setzen
  fobSell(t) { const F = this.fobOf(t); if (!F || F.core.bt > 0) return 0; const n = Math.round(F.spent * .4 * F.core.hp / F.core.mhp); this.teams[t].money += n; for (const u of [F.core, ...Object.values(F.mod)]) { u.dead = true; u.sold = 1 } this.fobEnd(F, 1); this.say(t, 'FOB abgebaut, wir ziehen um.'); return n },
  fobEnd(F, sold) { if (F.dead) return; F.dead = 1; F.dr = null; for (const u of Object.values(F.mod)) if (!u.dead) { u.dead = true; if (!sold) this.ev.push({ t: 'wreck', u }) } const T = this.teams[F.t]; T.eye = null; for (const a of this.airs) if (a.home === F) { if (a.on && !sold) this.hurt(a, 1e6, -1, true, null); a.home = null; a.rt = null; if (['home', 'dep', 'hland', 'deck', 'stow'].includes(a.st)) { a.st = 'out'; a.tm = 0; a.on = false } } if (!sold) { this.ev.push({ t: 'fobtot', F }); this.say(F.t, 'FOB zerstört! Wir haben die Basis verloren.'); if (this.me >= 0 && F.t !== this.me) this.say(this.me, `FOB von ${HK.TEAMS[F.t].name} zerstört!`) } },
  fobStep(dt) { for (const F of this.fobs) { if (F.dead) continue; const c = F.core; if (c.dead) { this.fobEnd(F); continue } const T = this.teams[F.t];
      for (const k in F.mod) if (F.mod[k].dead) { this.say(F.t, `${HK.BAU[k].name} an der FOB verloren!`); delete F.mod[k]; if (k === 'drohne') { F.dr = null; T.eye = null } }
      for (const u of [c, ...Object.values(F.mod)]) { if (u.bt > 0) { u.bt -= dt; u.hp = Math.min(u.mhp, u.hp + u.mhp * .7 * dt / u.b0); if (u.bt <= 0) { u.bt = 0; if (u.up) { u.up = 0; if (u === c) { F.st = 2; u.mhp = u.U.hp * 1.65; u.hp = Math.min(u.mhp, u.hp + u.U.hp * .5) } else { u.lv = 2; u.mhp *= 1.35; u.hp = u.mhp; const k = Object.keys(F.mod).find(k => F.mod[k] === u), B = HK.BAU[k]; if (B.w) u.U = { ...u.U, w: [B.w[1]] } } } else if (u === c) F.ok = 1; this.ev.push({ t: 'fertig', x: u.x, z: u.z }); this.say(F.t, u === c ? F.st > 1 ? 'FOB ist ausgebaut. Platz für vier Module.' : 'FOB steht. Jetzt kannst du Module bauen.' : `${u.U.name} ist einsatzbereit.`) } } else if (this.time - (u.hitT || -99) > 9 && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + u.mhp * .006 * dt) }
      this.drone(F, T, dt) } if (this.fobs.length > 6) this.fobs = this.fobs.filter(F => !F.dead) },
  // Drohne: kreist über dem Schwerpunkt, markiert Ziele, kann abgeschossen werden
  drone(F, T, dt) { const u = F.mod.drohne; if (!u || u.bt > 0 && u.lv < 2 && !u.up) return; let d = F.dr; if (!d) { if ((F.drT || 0) > this.time) return; d = F.dr = { x: u.x, z: u.z, y: u.y + 1, a: R01() * TAU, b: 6, tk: .5, vx: 0, vz: 0, t: F.t, id: ++F.dn || (F.dn = 1) } }
    const Z = this.focus(F.t), sky = this.map.city ? this.map.sky + 9 : 27; d.a += dt * .42; const tx = Z.x + Math.cos(d.a) * 24, tz = Z.z + Math.sin(d.a) * 24, dx = tx - d.x, dz = tz - d.z, l = hyp(dx, dz) || 1, v = Math.min(17, l * 1.4), k = Math.min(1, dt * 1.8); d.vx += (dx / l * v - d.vx) * k; d.vz += (dz / l * v - d.vz) * k; d.x += d.vx * dt; d.z += d.vz * dt; const gy = this.ground(d.x, d.z); d.y += clamp(this.map.h(d.x, d.z) + sky - d.y, -6 * dt, 7 * dt); if (d.y < gy + 3) d.y = gy + 3; const on = l < 46; T.eye = on && !this.jammed({ t: F.t, x: d.x, z: d.z }) ? { x: Z.x, z: Z.z, r: u.lv > 1 ? 58 : 48 } : null;
    d.tk -= dt; if (d.tk <= 0) { d.tk = .5; let p = 0, by = null; for (const e of this.units) if (e.t !== F.t && e.st === 'go' && !(e.bt > 0) && (e.ty === 'aa' || e.ty === 'flak' || e.ty === 'kanone') && hyp(e.x - d.x, e.z - d.z) < 60 * this.wx.aa) { p += e.ty === 'aa' ? .011 : .022; by = e } if (by && R01() < p * 5) this.ev.push({ t: 'burst', x: by.x, y: by.y + 1.5, z: by.z, X: d.x + (R01() - .5) * 5, Y: d.y + (R01() - .5) * 4, Z: d.z + (R01() - .5) * 5, n: 3, hit: 0, s: 'ac', tm: by.t, src: by, air: true }); if (R01() < Math.min(.06, p)) { this.ev.push({ t: 'boom', x: d.x, y: d.y, z: d.z, s: .45, air: 1, n: 1 }); F.dr = null; F.drT = this.time + 24; T.eye = null; this.say(F.t, 'Drohne abgeschossen, Ersatz ist unterwegs.'); return } }
    if (u.lv > 1 && on) { d.b -= dt; if (d.b <= 0) { d.b = 11; const q = this.cluster(e => e.t !== F.t && e.st === 'go' && !e.roof && hyp(e.x - Z.x, e.z - Z.z) < 58, 7, e => e.U.val); if (q) { const X = q.x + (R01() - .5) * 3, Y = q.z + (R01() - .5) * 3; this.shoot({ x: d.x, y: d.y, z: d.z, vx: 0, vz: 0, t: F.t, A: null, cl: 'l', ty: 'drohne', st: 'go' }, { proj: 'bomb', T: 1.5, d: [50, 42, 20, 0], sp: 4, small: 1 }, null, X, this.ground(X, Y), Y) } } } },
  // Landeplatz frei für diese Maschine?
  fobPad(t, A, L) { const F = this.fobOf(t), u = F && F.mod.pad; if (!u || u.bt > 0 && !u.up || A.bau || A.boat || A.role === 'F' || A.role === 'S' || A.id === 'osprey' || F.busy && !F.busy.gone && F.busy.home === F) return null; return A.R <= (u.lv > 1 ? 13.5 : 9.6) && !(L && L.sling) && !(u.lv < 2 && L && L.v && L.v.length) ? F : null },
  // Computergegner: Basis setzen und Schritt für Schritt ausbauen
  fobAi(T) { const t = T.id, id = 'fob' + t, F = this.fobOf(t), e = T.ai.fob ?? 1; if (!T.cards[id]) return false; if (T.fobT === undefined) T.fobT = [170, 85, 60][clamp(Math.round(T.ai.id ?? 1), 0, 2)] * (.8 + R01() * .7); if (!e || this.time < T.fobT) return false;
    if (!F) { if (!this.can(t, id) || T.money < HK.A[id].cost + 130 || T.heads < 12 || R01() > .4) return false; const Z = this.focus(t), B = this.map.bases[t]; for (let i = 0; i < 8; i++) { const a = Math.atan2(B.z, B.x) + (R01() - .5) * 1.3, r = Z.r + 16 + R01() * 34, p = this.snap(Z.x + Math.cos(a) * r, Z.z + Math.sin(a) * r, id, 0); if (!p || this.danger(t, p.x, p.z, true) > 60) continue; if (this.launch(t, id, 0, p.x, p.z)) { T.fobT = this.time + 40; return true } } T.fobT = this.time + 15; return false }
    if (R01() > .34 || T.heads < 10) return false; const air = this.airs.filter(a => a.t !== t && a.st !== 'fall').length, W = { flak: .5 + air * .4, moerser: 1.3, werfer: 1.05, drohne: 1, pad: .9, ausbau: Object.keys(F.mod).length > 1 ? 1.5 : 0 }; let b = null, bs = 0; for (const k in W) { const i = this.bauInfo(t, k); if (i.why || T.money < i.cost + 110) continue; const s = W[k] * (i.lv && k !== 'ausbau' ? .55 : 1) * (.5 + R01()); if (s > bs) { bs = s; b = k } } return b ? this.bau(t, b) : false }
};
}
if (typeof module !== 'undefined') module.exports = HK;
