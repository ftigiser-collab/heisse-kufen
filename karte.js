// Heiße Kufen — Lagekarte: Symbole über der Draufsicht, sobald man ganz herauszoomt
'use strict';
HK.Karte = (cv, V) => {
const x = cv.getContext('2d'), hyp = Math.hypot, TAU = Math.PI * 2, { clamp } = HK, P = s => new Path2D(s);
const INK = '#15212b', TC = ['#1f7fe0', '#dd3a22', '#d89a00'], DK = ['#0f4f92', '#96200f', '#8a6100'];
// Bilder in einem Feld von 24 × 24, Truppen in Seitenansicht, Fluggerät von oben mit der Nase nach oben
const S = {
  inf: P('M4 14.500a8 8 0 0 1 16 0h2.200v2.600H1.800v-2.600z M10.300 4.200h3.400v3h-3.400z'),
  veh: P('M2.500 13.500h19l-2.300 5.500H4.800z M7.500 8h7.300l1.200 4.500H6.300z M15.400 9.100h7.100v1.900h-6.600z'),
  aa: P('M12 1.800c1.900 1.900 2.600 4.700 2.600 7.700v5.200l3.200 4.300h-3.700l-.9 2.400h-2.400L9.900 19H6.200l3.200-4.300V9.500c0-3 .7-5.800 2.600-7.700z'),
  med: P('M9.200 3.500h5.600v5.700h5.700v5.600h-5.700v5.700H9.200v-5.700H3.500V9.200h5.700z'),
  rig: P('M10.900 2.500h2.200l4 14.500H22v3.200H2V17h4.900z M11.400 7.500 9.700 13.600h4.600L12.600 7.500z'),
  fob: P('M3 21V9h3.200v2.600h3.400V9h4.800v2.600h3.400V9H21v12h-6.600v-4.200a2.400 2.400 0 0 0-4.800 0V21z M12 8V2.500l5.500 1.900L12.900 6.200V8z'),
  heli: P('M0-9.500c1.900 0 2.700 2.200 2.700 4.800v3.200C2.700.6 1.600 1.700 1.200 3L.9 9.300h2.600v1.900h-7V9.300h2.600L-1.200 3C-1.600 1.700-2.700.6-2.700-1.500v-3.200c0-2.600.8-4.800 2.700-4.800z'),
  kampf: P('M0-10c1.500 0 2 2.200 2 4.600v1.900h4.300v2.400H2C2 .6 1.400 1.900 1.100 3L.9 9.500h2.700v1.900h-7.200V9.500h2.700L-1.100 3C-1.400 1.900-2 .6-2-1.100h-4.300v-2.400H-2v-1.900C-2-7.800-1.500-10 0-10z'),
  tandem: P('M0-11.500c1.900 0 2.500 1.600 2.500 3.600V8.200c0 2-.9 3.300-2.500 3.300s-2.500-1.300-2.500-3.300V-7.900c0-2 .6-3.600 2.500-3.600z'),
  kipp: P('M0-10c1.700 0 2.300 2 2.300 4.300v2H9.500v2.900H2.300V3L1.200 8.500h3.600v2.200h-9.600V8.500h3.600L-2.300 3V-.8h-7.200v-2.900h7.200v-2C-2.300-8-1.700-10 0-10z'),
  jet: P('M0-13 1.700-7.500 2.300-3.200 10 4.600v2.500L2.300 5.400l-.5 3.400 3.600 2.700v1.800L0 11.900l-5.400 1.400v-1.800l3.600-2.700-.5-3.400L-10 7.100V4.600l7.700-7.800.6-4.300z'),
  gross: P('M0-13c1.700 0 2.300 2 2.300 4.300v3.200h11v3.700L2.300-.6 1.700 8.200l5 2.200v2.400H-6.700v-2.400l5-2.200L-2.300-.6l-11-1.200v-3.700h11v-3.200C-2.300-11-1.700-13 0-13z'),
  boot: P('M0-11c2.600 3 3.700 6.200 3.700 10v10c0 1.200-.7 1.800-1.800 1.800h-3.800c-1.100 0-1.800-.6-1.800-1.800V-1c0-3.800 1.100-7 3.700-10z')
};
const TAND = { chinook: 1 }, SLOW = { warthog: 1, frog: 1, hercules: 1, candid: 1, transall: 1, spectre: 1 };
const shape = a => a.boat ? 'boot' : a.plane ? SLOW[a.ty] ? 'gross' : 'jet' : TAND[a.ty] ? 'tandem' : a.ty === 'osprey' ? 'kipp' : a.A.role === 'K' ? 'kampf' : 'heli';
let W = 0, H = 0, D = 1, cl = [], think = 0, pings = [], sm = null, hits = [], id = 0;
const cls = u => u.st === 'down' ? 'med' : u.ty === 'aa' || u.ty === 'flak' ? 'aa' : u.cl === 'i' ? 'inf' : 'veh';
const px = (X, Z, y = 0) => V.screen(X, y, Z);

// Truppen zu Symbolen zusammenfassen; bestehende Gruppen bleiben, damit nichts springt
function group(s, R) {
  for (const c of cl) { c.sx = c.sz = c.k = 0 }
  for (const u of s.units) { if (u.dead || u.fix || u.st === 'seil' && u.y > 40) continue; const c0 = cls(u); if (c0 === 'med' && u.t !== s.me) continue; let b = null, bd = R; for (const c of cl) if (c.t === u.t && c.c === c0) { const d = hyp(c.x - u.x, c.z - u.z); if (d < bd) { bd = d; b = c } } if (!b) cl.push(b = { id: id++, t: u.t, c: c0, x: u.x, z: u.z, sx: 0, sz: 0, k: 0, a: 0 }); b.sx += u.x; b.sz += u.z; b.k++ }
  cl = cl.filter(c => c.k > 0); for (const c of cl) { c.x = c.sx / c.k; c.z = c.sz / c.k; c.n = c.k }
  for (let i = 0; i < cl.length; i++) for (let j = cl.length - 1; j > i; j--) { const a = cl[i], b = cl[j]; if (a.t === b.t && a.c === b.c && hyp(a.x - b.x, a.z - b.z) < R * .62) { const n = a.n + b.n; a.x = (a.x * a.n + b.x * b.n) / n; a.z = (a.z * a.n + b.z * b.n) / n; a.n = n; cl.splice(j, 1) } } }

const txt = (s, X, Y, c, f = 12, al = 'center', halo = 'rgba(255,255,255,.92)') => { x.font = `700 ${f}px "Saira Condensed","Arial Narrow",sans-serif`; x.textAlign = al; x.textBaseline = 'middle'; if (halo) { x.lineWidth = 3.5; x.lineJoin = 'round'; x.strokeStyle = halo; x.strokeText(s, X, Y) } x.fillStyle = c; x.fillText(s, X, Y) };
const pill = (X, Y, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h) };
const life = (X, Y, w, q, c) => { x.fillStyle = 'rgba(15,22,28,.8)'; x.fillRect(X - w / 2 - 1, Y - 1, w + 2, 5); x.fillStyle = q < .35 ? '#e0341c' : c; x.fillRect(X - w / 2, Y, w * clamp(q, 0, 1), 3) };

function plate(X, Y, c, t, n, med) { x.font = '700 13px "Saira Condensed","Arial Narrow",sans-serif'; const s = n > 1 ? String(n) : '', w = 23 + (s ? x.measureText(s).width + 3 : 0); pill(X - w / 2, Y - 10, w, 20, 5); x.fillStyle = med ? '#fff' : TC[t]; x.fill(); x.lineWidth = 1.6; x.strokeStyle = med ? '#c8261a' : '#fff'; x.stroke(); x.save(); x.translate(X - w / 2 + 3.500, Y - 8); x.scale(.67, .67); x.fillStyle = med ? '#d4281b' : '#fff'; x.fill(S[c], 'evenodd'); x.restore(); if (s) { x.fillStyle = med ? '#a81d12' : '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(s, X - w / 2 + 21, Y + .8) } return w }

function draw(s, dt, o) { // o: t Deckkraft, sel, paused, top, bot
  const t = o.t; if (t <= .01 || !s) { if (cv.style.display !== 'none') { cv.style.display = 'none'; pings = [] } sm = null; return }
  cv.style.display = 'block'; const w = innerWidth, h = innerHeight, dp = Math.min(2, devicePixelRatio || 1); if (w !== W || h !== H || dp !== D) { W = w; H = h; D = dp; cv.width = Math.round(w * dp); cv.height = Math.round(h * dp) }
  if (sm !== s) { sm = s; cl = []; think = 0; pings = [] } x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H); x.globalAlpha = t; hits = [];
  const M = s.map, me = s.me, Z = M.zone, zc = px(Z.x, Z.z), z1 = px(Z.x + 50, Z.z), k = hyp(z1.x - zc.x, z1.y - zc.y) / 50, now = performance.now() / 1000;
  think -= dt || .016; if (think <= 0) { think = .35; group(s, 27 / k) }
  x.fillStyle = o.sel ? 'rgba(238,235,222,.12)' : 'rgba(238,235,222,.36)'; x.fillRect(0, 0, W, H);
  const lo = o.top + 14, hi = H - o.bot - 14, in_ = (X, Y, m = 14) => [clamp(X, m, W - m), clamp(Y, lo, hi)];

  // Zone in der Farbe des Halters, Hot Zone orange
  x.beginPath(); x.arc(zc.x, zc.y, Z.r * k, 0, TAU); x.fillStyle = s.hold >= 0 ? TC[s.hold] + '2e' : 'rgba(255,255,255,.2)'; x.fill(); x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke(); x.lineWidth = 2.6; x.strokeStyle = s.hold >= 0 ? TC[s.hold] : INK; x.stroke();
  if (s.ms && s.ms.id === 'konvoi') { const m = s.ms, L = []; for (let q = m.lead; q <= m.end_; q += 9) L.push(px(...m.at(q))); const e = px(...m.at(m.end_)); x.lineJoin = x.lineCap = 'round'; for (const [w, c] of [[6, 'rgba(255,255,255,.75)'], [3, INK]]) { x.beginPath(); L.forEach((c, i) => i ? x.lineTo(c.x, c.y) : x.moveTo(c.x, c.y)); x.lineTo(e.x, e.y); x.lineWidth = w; x.strokeStyle = c; x.stroke() } x.beginPath(); x.arc(e.x, e.y, 8, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 3; x.stroke(); txt('Ziel', e.x, e.y - 17, INK, 14) }
  if (s.hz.r > 0) { const c = px(s.hz.x, s.hz.z); x.beginPath(); x.arc(c.x, c.y, s.hz.r * k, 0, TAU); x.fillStyle = 'rgba(255,122,18,.34)'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#e25f00'; x.stroke() }
  // Flugabwehr der Gegner
  for (const c of cl) if (c.c === 'aa' && c.t !== me && !o.sel && !s.jammed(c, me)) { const q = px(c.x, c.z); x.beginPath(); x.arc(q.x, q.y, 58 * k * s.wx.aa, 0, TAU); x.setLineDash([3, 5]); x.lineWidth = 1.5; x.strokeStyle = '#c3240f'; x.stroke(); x.setLineDash([]) }

  // FOB: Festung in Fraktionsfarbe, Punkte für die Module, Reichweite der Flak
  for (const F of s.fobs) if (!F.dead) { const c = px(F.x, F.z), fl = F.mod.flak; if (fl && !(fl.bt > 0 && !fl.up) && (F.t !== me || !o.sel)) { x.beginPath(); x.arc(c.x, c.y, HK.W[fl.U.w[0]].r * k * s.wx.aa, 0, TAU); x.setLineDash([3, 5]); x.lineWidth = 1.5; x.strokeStyle = F.t === me ? TC[me] : '#c3240f'; x.stroke(); x.setLineDash([]) }
    const [X, Y] = in_(c.x, c.y, 18); pill(X - 13, Y - 12, 26, 24, 6); x.fillStyle = TC[F.t]; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.save(); x.translate(X - 9.6, Y - 10); x.scale(.8, .8); x.fillStyle = '#fff'; x.fill(S.fob, 'evenodd'); x.restore(); const K = Object.keys(F.mod); if (K.length) { x.fillStyle = 'rgba(15,22,28,.82)'; pill(X - 3.5 * K.length - 1.5, Y + 9, 7 * K.length + 3, 8, 4); x.fill(); K.forEach((m, i) => { x.beginPath(); x.arc(X + (i - (K.length - 1) / 2) * 7, Y + 13, 2.4, 0, TAU); x.fillStyle = F.mod[m].bt > 0 ? '#8b979d' : '#fff'; x.fill() }) } const C = F.core; if (C.bt > 0) life(X, Y - 19, 26, 1 - C.bt / C.b0, '#ffb02a'); else if (C.hp < C.mhp * .97) life(X, Y - 19, 26, C.hp / C.mhp, TC[F.t]) }

  // Schiffe maßstäblich als Rumpf
  for (const e of s.ships) { const c = px(e.x, e.z), a = px(e.x - Math.sin(e.yaw) * 10, e.z - Math.cos(e.yaw) * 10), r = Math.atan2(a.x - c.x, -(a.y - c.y)), L = e.L * k, w2 = Math.max(e.W * k, 9) / 2; x.save(); x.translate(c.x, c.y); x.rotate(r); x.beginPath(); x.moveTo(0, -L / 2); x.quadraticCurveTo(w2, -L * .36, w2, -L * .2); x.lineTo(w2, L / 2); x.lineTo(-w2, L / 2); x.lineTo(-w2, -L * .2); x.quadraticCurveTo(-w2, -L * .36, 0, -L / 2); x.closePath(); x.fillStyle = TC[e.t] + (e.off > 0 ? '30' : '66'); x.fill(); x.lineWidth = 3.5; x.strokeStyle = 'rgba(255,255,255,.9)'; x.stroke(); x.lineWidth = 1.8; x.strokeStyle = e.off > 0 ? '#c3240f' : TC[e.t]; x.stroke(); x.restore();
    if (e.kind === 'cv') { const [X, Y] = in_(c.x, c.y, 46), q = e.off > 0 && !e.sunk; txt(e.name, X, Y, DK[e.t], 14); if (q) txt(`Deck zu, ${Math.ceil(e.off / HK.TEMPO)} s`, X, Y + 15, '#b01f0c', 13); else if (e.hp < e.mhp * .97) life(X, Y + 10, 46, e.hp / e.mhp, TC[e.t]) } else if (e.hp < e.mhp * .97 || e.off > 0) life(c.x, c.y + 8, 30, e.off > 0 ? 0 : e.hp / e.mhp, TC[e.t]) }
  for (const g of s.rigs) { const c = px(g.x, g.z), [X, Y] = in_(c.x, c.y), n = g.own; x.beginPath(); x.arc(X, Y, 11.5, 0, TAU); x.fillStyle = n >= 0 ? TC[n] : '#7d8990'; x.fill(); x.lineWidth = 1.8; x.strokeStyle = '#fff'; x.stroke(); if (g.by >= 0 && (g.p < 1 || n < 0) && g.p > 0) { x.beginPath(); x.arc(X, Y, 14.5, -Math.PI / 2, -Math.PI / 2 + TAU * g.p); x.lineWidth = 3; x.strokeStyle = TC[g.by]; x.stroke() } x.save(); x.translate(X - 7.4, Y - 7.800); x.scale(.62, .62); x.fillStyle = '#fff'; x.fill(S.rig, 'evenodd'); x.restore() }

  // Eigene Flugwege
  for (const a of s.airs) if (a.t === me && a.lz && a.st !== 'fall' && ['in', 'land', 'hang', 'dep', 'deck', 'taxi', 'cat', 'climb', 'hunt'].includes(a.st)) { const c = px(a.x, a.z), e = px(a.lz.x, a.lz.z); x.lineJoin = 'round'; x.beginPath(); x.moveTo(c.x, c.y); if (a.rt) for (let k = a.rt.i; k < a.rt.Q.length; k++) { const q = px(a.rt.Q[k].x, a.rt.Q[k].z); x.lineTo(q.x, q.y) } else if (a.st === 'climb') { const q = px(a.ipx, a.ipz); x.lineTo(q.x, q.y) } x.lineTo(e.x, e.y); x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.7)'; x.stroke(); x.setLineDash([7, 5]); x.lineDashOffset = -now * 16 % 12; x.lineWidth = 2; x.strokeStyle = TC[me]; x.stroke(); x.setLineDash([]); x.beginPath(); x.arc(e.x, e.y, 7, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 2.6; x.stroke(); x.beginPath(); x.arc(e.x, e.y, 2.4, 0, TAU); x.fillStyle = TC[me]; x.fill() }

  // Truppensymbole schieben sich gegenseitig frei
  for (const c of cl) { const q = px(c.x, c.z), v = 1 - Math.exp(-(dt || .016) * 7); if (c.X === undefined) { c.X = q.x; c.Y = q.y } c.X += (q.x - c.X) * v; c.Y += (q.y - c.Y) * v; c.qx = q.x; c.qy = q.y; c.a = Math.min(1, c.a + (dt || .016) * 5); c.w = c.w || 24 }
  for (const F of s.fobs) if (!F.dead) { const q = px(F.x, F.z); for (const c of cl) { const dx = c.X - q.x || .5, dy = c.Y - q.y || .5, ox = c.w / 2 + 15 - Math.abs(dx), oy = 27 - Math.abs(dy); if (ox > 0 && oy > 0) ox < oy ? c.X += Math.sign(dx) * ox * .4 : c.Y += Math.sign(dy) * oy * .4 } }
  // langsames Fluggerät belegt seinen Platz, damit die Zahlen darunter lesbar bleiben
  for (const a of s.airs) if (!a.gone && a.st !== 'fall' && !a.on && hyp(a.vx, a.vz) < 15) { const q = px(a.x, a.z); for (const c of cl) { const dx = c.X - q.x || .5, dy = c.Y - q.y || .5, ox = c.w / 2 + 11 - Math.abs(dx), oy = 21 - Math.abs(dy); if (ox > 0 && oy > 0) ox < oy ? c.X += Math.sign(dx) * ox * .2 : c.Y += Math.sign(dy) * oy * .2 } }
  for (let r = 0; r < 3; r++) for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) { const a = cl[i], b = cl[j], dx = b.X - a.X || .01, dy = b.Y - a.Y || .01, ox = (a.w + b.w) / 2 + 2 - Math.abs(dx), oy = 22 - Math.abs(dy); if (ox > 0 && oy > 0) { if (ox < oy) { const m = Math.sign(dx) * ox * .25; a.X -= m; b.X += m } else { const m = Math.sign(dy) * oy * .25; a.Y -= m; b.Y += m } } }
  for (const c of cl) if (hyp(c.X - c.qx, c.Y - c.qy) > 13) { x.beginPath(); x.moveTo(c.X, c.Y); x.lineTo(c.qx, c.qy); x.lineWidth = 1.6; x.strokeStyle = DK[c.t]; x.stroke(); x.beginPath(); x.arc(c.qx, c.qy, 2.2, 0, TAU); x.fillStyle = DK[c.t]; x.fill() }
  for (const c of [...cl].sort((a, b) => (a.t === me) - (b.t === me) || (a.c === 'med') - (b.c === 'med'))) { x.globalAlpha = t * c.a; c.w = plate(c.X, c.Y, c.c, c.t, c.n, c.c === 'med') } x.globalAlpha = t;

  // Boote und Fluggerät, eigene mit Namen
  const craft = (X, Z2, yaw, sh, tm, sz) => { const c = px(X, Z2), a = px(X - Math.sin(yaw) * 10, Z2 - Math.cos(yaw) * 10), r = Math.atan2(a.x - c.x, -(a.y - c.y)); if (c.x < -20 || c.x > W + 20 || c.y < o.top - 30 || c.y > H - o.bot + 20) return null; x.save(); x.translate(c.x, c.y); x.rotate(r); x.scale(sz, sz); x.lineJoin = 'round'; x.lineWidth = 4 / sz; x.strokeStyle = '#fff'; x.stroke(S[sh]); x.fillStyle = TC[tm]; x.fill(S[sh]); x.lineWidth = 1 / sz; x.strokeStyle = DK[tm]; x.stroke(S[sh]);
    const rot = sh === 'heli' || sh === 'kampf' ? [[0, -3, 11]] : sh === 'tandem' ? [[0, -8.5, 9], [0, 8.5, 9]] : sh === 'kipp' ? [[-9.500, -3.5, 5.5], [9.500, -3.5, 5.5]] : []; for (const [rx, ry, rr] of rot) { x.beginPath(); x.arc(rx, ry, rr, 0, TAU); x.fillStyle = TC[tm] + '2c'; x.fill(); x.lineWidth = 1.3 / sz; x.strokeStyle = TC[tm]; x.stroke(); const q = now * 7, u = Math.cos(q) * rr, v = Math.sin(q) * rr; x.beginPath(); x.moveTo(rx - u, ry - v); x.lineTo(rx + u, ry + v); x.lineWidth = 1.2 / sz; x.strokeStyle = DK[tm] + 'aa'; x.stroke() } x.restore(); return c };
  for (const j of s.jams) { const c = px(j.x, j.z); for (let i = 0; i < 3; i++) { const q = (now * .5 + i / 3) % 1; x.beginPath(); x.arc(c.x, c.y, j.r * k * q, 0, TAU); x.lineWidth = 2; x.globalAlpha = t * (1 - q) * .8; x.strokeStyle = TC[j.t]; x.stroke() } x.globalAlpha = t; x.beginPath(); x.arc(c.x, c.y, j.r * k, 0, TAU); x.lineWidth = 1.6; x.strokeStyle = TC[j.t]; x.stroke() }
  for (const u of s.navy) { const c = craft(u.x, u.z, u.yaw, 'boot', u.t, u.kam ? .5 : .82); if (c && u.hp < u.mhp * .6) life(c.x, c.y + 11, 16, u.hp / u.mhp, TC[u.t]) }
  for (const u of s.subs) if (u.t === me || u.y > -4) craft(u.x, u.z, u.yaw || 0, 'boot', u.t, .7);
  // Maschinen außerhalb des Ausschnitts zeigt ein Pfeil am Rand
  const edge = a => { const q = px(a.x, a.z), X = clamp(q.x, 13, W - 13), Y = clamp(q.y, o.top + 40, H - o.bot - 70), r = Math.atan2(q.x - X, -(q.y - Y)); if (hyp(q.x - X, q.y - Y) > 260) return; x.save(); x.translate(X, Y); x.rotate(r); x.beginPath(); x.moveTo(0, -8); x.lineTo(6.500, 5); x.lineTo(-6.500, 5); x.closePath(); x.lineWidth = 3; x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = TC[a.t]; x.fill(); x.restore() };
  const L = [...s.airs].sort((a, b) => (a.t === me) - (b.t === me)); for (const a of L) { if (a.gone || a.st === 'fall' || a.home && ['deck', 'stow'].includes(a.st) && a.t !== me) continue; const sz = clamp(.86 + ((a.A.R || 9) - 7) * .035, .86, 1.12) * (a.boat ? 1.05 : 1), c = craft(a.x, a.z, a.yaw, shape(a), a.t, sz); if (!c) { edge(a); continue } hits.push([c.x, c.y, a]); if (a.hp < a.mhp * .8) life(c.x, c.y - 19, 22, a.hp / a.mhp, TC[a.t]); if (a.t === me && hyp(a.x - Z.x, a.z - Z.z) > Z.r * 1.3) txt(a.A.name, clamp(c.x, 26, W - 26), c.y + 21, DK[me], 13) }
  for (const p of s.proj) if (p.k === 'cruise') { const c = px(p.x, p.z); x.beginPath(); x.arc(c.x, c.y, 3.4, 0, TAU); x.fillStyle = '#c3240f'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = '#fff'; x.stroke() }

  // Einschläge und Verluste
  pings = pings.filter(p => (p.a += o.still ? 0 : dt) < p.T); for (const p of pings) { const c = px(p.x, p.z), q = p.a / p.T; x.globalAlpha = t * (1 - q) * (p.k ? 1 : .9); if (p.k) { x.lineWidth = 7; x.strokeStyle = '#fff'; for (const w3 of [0, 1]) { if (w3) { x.lineWidth = 3.6; x.strokeStyle = DK[p.t] } x.beginPath(); x.moveTo(c.x - 7, c.y - 7); x.lineTo(c.x + 7, c.y + 7); x.moveTo(c.x + 7, c.y - 7); x.lineTo(c.x - 7, c.y + 7); x.stroke() } } else { x.beginPath(); x.arc(c.x, c.y, 3 + q * p.s * 8, 0, TAU); x.lineWidth = 2.4; x.strokeStyle = '#ff6a10'; x.stroke() } } x.globalAlpha = t;
  const lab = s.ms ? { konvoi: () => `Konvoi · ${Math.round(100 * Math.min(1, s.ms.lead / s.ms.end_))} %`, evak: () => s.ms.wait ? `${s.ms.wait} warten` : '', halten: () => 'Stellung', traeger: () => '' }[s.ms.id]() : `Hot Zone ×2 · ${Math.ceil(s.hz.t / HK.TEMPO)} s`;
  if (!o.sel && lab) { const X = zc.x, Y = clamp(zc.y - Z.r * k - 15, lo, hi); pill(X - 45, Y - 9.5, 90, 19, 5); x.fillStyle = '#ff7a12'; x.fill(); txt(lab, X, Y + .8, '#271300', 13, 'center', null) } }
return { draw, ev(e) { if (cv.style.display === 'none' || pings.length > 40) return; if (e.t === 'boom' && e.s > .9) pings.push({ x: e.x, z: e.z, s: e.s, a: 0, T: .7 }); else if (e.t === 'shot') pings.push({ x: e.a.x, z: e.a.z, k: 1, t: e.a.t, a: 0, T: 3.5 }); else if (e.t === 'sink') pings.push({ x: e.u.x, z: e.u.z, k: 1, t: e.u.t, a: 0, T: 3.5 }) },
  hit(X, Y) { let b = null, bd = 25; for (const [a, c, q] of hits) { const d = hyp(a - X, c - Y); if (d < bd) { bd = d; b = q } } return b } } };
