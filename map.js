// Heiße Kufen — Gelände: Höhen, Fluss, Straßen, Dorf, Wald, Landbarkeit (ohne Grafik)
'use strict';
if (typeof require !== 'undefined' && typeof HK === 'undefined') globalThis.HK = require('./data.js');
{
const TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
HK.clamp = clamp; HK.mix = mix; HK.sstep = sstep; HK.TAU = TAU;
HK.rng = seed => { let s = (seed * 7919 + 13) % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647 };

const HALF = 260, N = 208, CS = 2 * HALF / N;          // Raster für Wald, Hindernisse
const HN = 260, HS = 2 * HALF / HN;                    // Raster für Höhen
HK.HALF = HALF; HK.GN = N; HK.GCS = CS;

HK.makeMap = (id, seed) => {
  const def = HK.MAPS[id], type = def.th || id, sea = !!def.sea, city = !!def.city, rnd = HK.rng(seed), M = { id, type, sea, city, seed, HALF, play: 212 };
  const ox = rnd() * 500, oz = rnd() * 500;
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed * .37) * 43758.5453; return s - Math.floor(s) };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v) };
  const fbm = (x, y) => vn(x, y) * .53 + vn(x * 2.1, y * 2.1) * .28 + vn(x * 4.3, y * 4.3) * .19;
  M.fbm = fbm; M.vn = vn; M.h2 = h2;
  M.zone = { x: (rnd() - .5) * 14, z: (rnd() - .5) * 14, r: 50 };
  // Drei Anflugrichtungen, der Spieler kommt immer von unten (+z)
  M.bases = [0, 1, 2].map(i => { const a = Math.PI / 2 + i * TAU / 3; return { x: Math.cos(a), z: Math.sin(a) } });

  // ---- Fluss und Straßen als gewundene Bänder
  const band = (ang, off, A, B) => { const c = Math.cos(ang), s = Math.sin(ang), p = rnd() * 6, q = rnd() * 6;
    const mid = v => off + A * Math.sin(v * .017 + p) + B * Math.sin(v * .041 + q);
    return { d: (x, z) => { const u = x * c + z * s, v = -x * s + z * c, k = A * .017 * Math.cos(v * .017 + p) + B * .041 * Math.cos(v * .041 + q); return (u - mid(v)) / Math.sqrt(1 + k * k) },
      at: v => { const u = mid(v); return [u * c - v * s, u * s + v * c] } } };
  const ra = rnd() * Math.PI, zx = M.zone.x, zz = M.zone.z;
  const roff = (rnd() > .5 ? 1 : -1) * (24 + rnd() * 26);
  M.river = band(ra, zx * Math.cos(ra) + zz * Math.sin(ra) + roff, 13, 6); M.riverW = type === 'wueste' ? 8 : 7;
  const r1 = ra + Math.PI / 2 + (rnd() - .5) * .7, r2 = r1 + Math.PI / 2 + (rnd() - .5) * .5;
  const o1 = zx * Math.cos(r1) + zz * Math.sin(r1), o2 = zx * Math.cos(r2) + zz * Math.sin(r2);
  M.roads = [{ b: band(r1, o1 + (rnd() - .5) * 10, 9, 3), w: 2.7 }, { b: band(r2, o2 + (rnd() - .5) * 16 - Math.sign(roff) * 8, 12, 4), w: 2.1 }];
  // Stadt: gerades Straßenraster um den Hauptplatz, zwei Ausfallstraßen
  const ga = (rnd() - .5) * .44, gc = Math.cos(ga), gs = Math.sin(ga), PI2 = 50, HB = 25; M.cityR = sea ? 130 : 168;
  if (city) { M.river = null; M.riverW = 7; M.roads = [{ b: band(ga, zx * gc + zz * gs + HB, 0, 0), w: 4.4 }, { b: band(ga + Math.PI / 2, -zx * gs + zz * gc - HB, 0, 0), w: 4.4 }]; M.grid = { ga, gc, gs, x: zx, z: zz, p: PI2, h: HB, w: 4.4 };
    M.uv = (x, z) => [(x - zx) * gc + (z - zz) * gs, -(x - zx) * gs + (z - zz) * gc]; M.xz = (u, v) => [zx + u * gc - v * gs, zz + u * gs + v * gc] }
  // Seekarten: Insel statt Fluss. „Flussabstand“ wird zum Abstand von der Wasserlinie, dadurch gelten alle Regeln weiter
  if (sea) { const p = [rnd() * 6, rnd() * 6, rnd() * 6]; M.riverW = 7; M.shore = a => (city ? 138 : 132) + (city ? 9 : 13) * Math.sin(2 * a + p[0]) + (city ? 5 : 8) * Math.sin(3 * a + p[1]) + 4 * Math.sin(5 * a + p[2]); M.sd = (x, z) => Math.hypot(x, z) - M.shore(Math.atan2(z, x)); M.river = null }
  const dRiver = sea ? (x, z) => Math.max(0, M.riverW * .8 - M.sd(x, z)) : city ? () => 999 : (x, z) => Math.abs(M.river.d(x, z)), dRoad = city ? (x, z) => { let d = Math.min(Math.abs(M.roads[0].b.d(x, z)), Math.abs(M.roads[1].b.d(x, z))); if (Math.hypot(x - zx, z - zz) < M.cityR + 8) { const [u, v] = M.uv(x, z), g = q => { const k = ((q - HB) % PI2 + PI2) % PI2; return Math.min(k, PI2 - k) }; d = Math.min(d, g(u), g(v)) } return d } : (x, z) => Math.min(Math.abs(M.roads[0].b.d(x, z)), Math.abs(M.roads[1].b.d(x, z)));
  M.dRiver = dRiver; M.dRoad = dRoad;
  M.water = (type === 'wueste' || city) && !sea ? null : -1.15;

  // ---- Höhe
  const amp = type === 'winter' ? 15 : type === 'wueste' ? 9 : 11;
  const raw = (x, z) => {
    const r = Math.hypot(x, z), dr = dRiver(x, z), n = fbm(x * .011 + ox, z * .011 + oz) - (sea ? .2 : .5);
    let h = n * amp * mix(.45, 1, sstep(30, 195, r)) * sstep(9, 46, dr) * mix(.55, 1, sstep(4, 26, dRoad(x, z))) + (type === 'wueste' ? .5 * vn(x * .09, z * .06) : 0);
    if (city) h = mix(.6, h, sstep(M.cityR + 4, M.cityR + 62, Math.hypot(x - zx, z - zz)));
    h -= 3 * Math.exp(-((dr / M.riverW) ** 2) * 1.15);
    if (sea) { const sd = M.sd(x, z); h -= sstep(0, 45, sd) * 8; const e = sstep(590, 760, r); if (e > 0) { const q = 1 - Math.abs(2 * fbm(x * .0052 + ox + 31, z * .0052 + oz + 17) - 1); h = Math.max(h, (q * q - .8) * 330 * e) } return h }
    const e = sstep(245, 600, r);
    if (e > 0) { const q = 1 - Math.abs(2 * fbm(x * .0046 + ox + 31, z * .0046 + oz + 17) - 1);
      h = mix(h, (type === 'winter' ? q * q * 190 + 10 : type === 'wueste' ? Math.floor(q * q * 7) * 13 + q * 8 : q * q * 95 + 4) * sstep(9, 90, dr), e) }
    return h };
  const H = new Float32Array((HN + 1) * (HN + 1));
  for (let j = 0; j <= HN; j++) for (let i = 0; i <= HN; i++) H[j * (HN + 1) + i] = raw(i * HS - HALF, j * HS - HALF);
  M.h = (x, z) => { const a = (x + HALF) / HS, b = (z + HALF) / HS; if (a < 0 || b < 0 || a >= HN || b >= HN) return raw(x, z);
    const i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * (HN + 1) + i; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + HN + 1] * (1 - u) + H[k + HN + 2] * u) * v };

  // ---- Häuser: Dorf entlang der Straßen, Gehöfte außerhalb
  const hs = M.houses = [];
  const free = (x, z, r) => dRiver(x, z) > M.riverW + r + 2 && dRoad(x, z) > r * .72 + 2 && !hs.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r + 2.2);
  const put = (x, z, w, d, h, rot, kind) => { const r = Math.hypot(w, d) / 2; if (Math.hypot(x, z) > 206 || !free(x, z, r)) return false; hs.push({ x, z, w, d, h, rot, kind, r, y: M.h(x, z), s: rnd() }); return true };
  const along = (road, v0, v1, step, off, prob) => { for (let v = v0; v < v1; v += step * (.85 + rnd() * .4)) for (const s of [-1, 1]) { if (rnd() > prob) continue; const [x, z] = road.b.at(v), [x2, z2] = road.b.at(v + 1), dx = x2 - x, dz = z2 - z, l = Math.hypot(dx, dz), o = s * (off + rnd() * 3);
    put(x - dz / l * o, z + dx / l * o, 6.5 + rnd() * 3.5, 5.5 + rnd() * 1.6, 3 + rnd() * 1.4, Math.atan2(-dz, dx) + (rnd() > .8 ? Math.PI / 2 : 0), 'haus') } };
  // ---- Hochhäuser, Geschäftshäuser, Park, Parkplatz: ein Block je Rasterfeld
  M.blocks = []; M.cars = [];
  if (city) { const flat = (u, v, w, dd, h, kind, st) => { const [x, z] = M.xz(u, v), r = Math.hypot(w, dd) / 2; hs.push({ x, z, w, d: dd, h, rot: -ga, kind, r, y: M.h(x, z), s: rnd(), st, flat: 1 }) };
    const lowRow = (bu, bv) => { const side = rnd() < .5; for (let i = -1; i <= 1; i++) { const a = i * 13.6, b = (rnd() - .5) * 3, w = 11, e = 11 + rnd() * 3, h = 6 + Math.floor(rnd() * 3) * 3; for (const q of [-1, 1]) if (rnd() < .82) side ? flat(bu + a, bv + q * 11.5 + b * .3, w, e, h + (q > 0 ? 3 : 0), 'laden', 2) : flat(bu + q * 11.5 + b * .3, bv + a, e, w, h, 'laden', 2) } };
    const tower = (bu, bv, near) => { const w = 18.5 + rnd() * 3.5, e = 18.5 + rnd() * 3.5, h = near ? 21 + Math.floor(rnd() * 4) * 3.2 : 26 + Math.floor(rnd() * 8) * 3.2, l = Math.hypot(bu, bv) || 1, k = near ? 8 : 0; flat(bu - bu / l * k, bv - bv / l * k, w, e, h, 'turm', rnd() < .55 ? 1 : 0) };
    const near4 = rnd() < .5 ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]], n = 4;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const bu = i * PI2, bv = j * PI2, [x, z] = M.xz(bu, bv), rr = Math.hypot(bu, bv); if (rr > M.cityR) continue; if (sea && [[-19, -19], [19, -19], [-19, 19], [19, 19], [0, 0]].some(([a, b]) => { const [X, Z] = M.xz(bu + a, bv + b); return M.sd(X, Z) > -6 })) continue;
      const ring = Math.max(Math.abs(i), Math.abs(j)); let k; if (!ring) k = 'platz'; else if (ring === 1) k = i && j ? (i * j > 0 ? 'zeile' : rnd() < .5 ? 'park' : 'offen') : near4.some(q => q[0] === i && q[1] === j) ? 'turm' : rnd() < .5 ? 'mittel' : 'offen'; else { const q = rnd(); k = q < .4 ? 'turm' : q < .56 ? 'mittel' : q < .76 ? 'zeile' : q < .87 ? 'park' : 'offen' }
      M.blocks.push({ u: bu, v: bv, k }); if (k === 'turm') { tower(bu, bv, ring === 1); if (ring > 1 && rnd() < .5) flat(bu + (rnd() < .5 ? -1 : 1) * 15.4, bv + 14.6, 8.4, 9.2, 5.5, 'laden', 2) } else if (k === 'mittel') { const s = rnd() < .5 ? 1 : -1; flat(bu - 9.5, bv + s * 4, 15, 20 + rnd() * 6, 10 + Math.floor(rnd() * 3) * 3.2, 'bau', rnd() < .4 ? 1 : 0); flat(bu + 10.5, bv - s * 6, 14, 16 + rnd() * 5, 9 + Math.floor(rnd() * 3) * 3.2, 'bau', 0) } else if (k === 'zeile') lowRow(bu, bv);
      else if (k === 'offen' && ring > 0) for (let q = 0; q < 6; q++) if (rnd() < .6) { const [cx, cz] = M.xz(bu - 15 + q * 3.2, bv + 15.5); M.cars.push([cx, cz, -ga, rnd()]) } }
    for (let i = 0; i < 26; i++) { const a = rnd() * TAU, q = 42 + rnd() * (M.cityR - 50), u0 = Math.cos(a) * q, v0 = Math.sin(a) * q, al = rnd() < .5, sn = q => Math.round((q - HB) / PI2) * PI2 + HB, u = al ? sn(u0) + (rnd() < .5 ? -3.3 : 3.3) : u0, v = al ? v0 : sn(v0) + (rnd() < .5 ? -3.3 : 3.3), [x, z] = M.xz(u, v); if (Math.hypot(x, z) > M.cityR || sea && M.sd(x, z) > -14 || Math.abs(((al ? v : u) - HB) % PI2) < 9) continue; M.cars.push([x, z, -ga + (al ? 0 : Math.PI / 2), rnd()]) } }
  // Dächer: begehbar, h.top ist die Dachhöhe, pad der nutzbare Radius, dazu Treppenhaus oben und Tür unten
  M.towers = hs.filter(o => o.flat); M.sky = 0; for (const o of M.towers) { o.top = o.y + o.h; o.pad = Math.min(o.w, o.d) / 2 * 1.06; o.c = Math.cos(o.rot); o.sn = Math.sin(o.rot); M.sky = Math.max(M.sky, o.top); o.at = (lx, lz) => [o.x + o.c * lx + o.sn * lz, o.z - o.sn * lx + o.c * lz]; o.loc = (x, z) => { const a = x - o.x, b = z - o.z; return [o.c * a - o.sn * b, o.sn * a + o.c * b] }; o.stair = o.at(o.w / 2 - 2.1, o.d / 2 - 2.3);
    let bd = 1e9; for (const [lx, lz] of [[o.w / 2 + 1.7, 0], [-o.w / 2 - 1.7, 0], [0, o.d / 2 + 1.7], [0, -o.d / 2 - 1.7]]) { const [x, z] = o.at(lx, lz), q = Math.hypot(x - zx, z - zz) + (hs.some(e => e !== o && Math.hypot(e.x - x, e.z - z) < e.r + .5) ? 60 : 0); if (q < bd) { bd = q; o.door = [x, z]; o.out = [lx ? Math.sign(lx) * 5 : 0, lz ? Math.sign(lz) * 5 : 0] } } o.out = [o.c * o.out[0] + o.sn * o.out[1], -o.sn * o.out[0] + o.c * o.out[1]] }
  M.roofOf = (x, z, m = 0) => { for (const o of M.towers) { const a = x - o.x, b = z - o.z; if (a * a + b * b > (o.r + m) * (o.r + m)) continue; if (Math.abs(o.c * a - o.sn * b) <= o.w / 2 + m && Math.abs(o.sn * a + o.c * b) <= o.d / 2 + m) return o } return null };
  const zv = (b, a) => -zx * Math.sin(a) + zz * Math.cos(a);
  const v1 = zv(M.roads[0], r1), v2 = zv(M.roads[1], r2);
  if (!city) {
  { const [x, z] = M.roads[0].b.at(v1 + 8), a = r1; put(x + Math.cos(a) * 11, z + Math.sin(a) * 11, 12, 7, 5.5, a + Math.PI / 2, 'kirche') || put(x - Math.cos(a) * 11, z - Math.sin(a) * 11, 12, 7, 5.5, a + Math.PI / 2, 'kirche') }
  along(M.roads[0], v1 - 56, v1 + 56, 15, 7.5, .62); along(M.roads[1], v2 - 46, v2 + 46, 17, 7.5, .5);
  // Weiler weiter draußen an den Straßen
  for (const [rd, c] of [[M.roads[0], v1], [M.roads[1], v2]]) for (const s of [-1, 1]) if (rnd() < .8) { const m = c + s * (112 + rnd() * 50); along(rd, m - 17, m + 17, 15, 7.5, .6) }
  for (let i = 0; i < 9; i++) { const a = rnd() * TAU, r = 84 + rnd() * 108, x = Math.cos(a) * r, z = Math.sin(a) * r, q = rnd() * 3; if (put(x, z, 15, 8, 4.6, q, 'scheune')) { put(x + Math.cos(q + 1.6) * 15, z - Math.sin(q + 1.6) * 15, 8, 6, 3.4, q, 'haus'); put(x + Math.cos(q) * 13, z - Math.sin(q) * 13, 3.4, 3.4, 8, 0, 'silo') } }
  }
  if (sea) for (let i = 0; i < 12; i++) { const a = rnd() * TAU, R = M.shore(a) - 9; if (put(Math.cos(a) * R, Math.sin(a) * R, 2.6, 2.6, 11, 0, 'leucht')) break }
  M.nearHouse = (x, z) => { let m = 99; for (const o of hs) { const d = Math.hypot(o.x - x, o.z - z) - o.r; if (d < m) m = d } return m };

  // ---- Wald und Hindernisse
  const thr = type === 'winter' ? .515 : type === 'wueste' ? .66 : .545, W = M.wood = new Uint8Array(N * N), D = new Float32Array(N * N);
  M.isWood = (x, z) => { const r = Math.hypot(x, z), dr = dRiver(x, z); if (city && Math.hypot(x - zx, z - zz) < M.cityR + 12) return false; if (dr < M.riverW + 2.5 || dRoad(x, z) < 5.5) return false;
    let t = thr + .05 * sstep(70, 20, Math.hypot(x - zx, z - zz)); if (type === 'wueste') t -= .13 * sstep(26, 12, dr); else t -= .05 * sstep(24, 12, dr);
    return fbm(x * .021 + ox * 1.7 + 40, z * .021 + oz * 1.3 + 9) > t && M.nearHouse(x, z) > 3.5 && r < 900 };
  M.trees = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) * CS - HALF, z = (j + .5) * CS - HALF;
    if (M.isWood(x, z)) { W[j * N + i] = 1; if (rnd() < (type === 'winter' ? .24 : type === 'wueste' ? .19 : .2)) { const a = x + (rnd() - .5) * CS, b = z + (rnd() - .5) * CS; M.trees.push([a, M.h(a, b), b, .88 + rnd() * .58, rnd()]) } } }
  // Parkbäume und Bäume am Platz
  for (const b of M.blocks) if (b.k === 'park' || b.k === 'platz') { const n = b.k === 'park' ? 15 : 8; for (let i = 0; i < n; i++) { const a = i / n * TAU + .4, q = b.k === 'park' ? 6 + rnd() * 12 : 0, [x, z] = b.k === 'park' ? M.xz(b.u + Math.cos(a) * q, b.v + Math.sin(a) * q) : M.xz(b.u + [-16.5, 16.5][i % 2], b.v + [-16.5, -8, 8, 16.5][i >> 1]), i2 = Math.floor((x + HALF) / CS), j2 = Math.floor((z + HALF) / CS); M.trees.push([x, M.h(x, z), z, .62 + rnd() * .3, rnd() * .7]); W[j2 * N + i2] = 1 } }
  if (!sea) for (let i = 0; i < 620; i++) { const a = rnd() * TAU, r = 266 + rnd() * rnd() * 360, x = Math.cos(a) * r, z = Math.sin(a) * r; if (type === 'wueste' ? rnd() < .1 : fbm(x * .012 + 7, z * .012 + 3) > .47) M.trees.push([x, M.h(x, z), z, 1.2 + rnd() * .9, rnd()]) }
  // Einzelbäume an Straßen und Bächen (reine Zierde, weit weg von Landeflächen ohne Belang)
  for (let i = 0; i < (sea ? 560 : 110); i++) { const a = rnd() * TAU, r = rnd() * 235, x = Math.cos(a) * r, z = Math.sin(a) * r, dr = dRiver(x, z), i2 = Math.floor((x + HALF) / CS), j2 = Math.floor((z + HALF) / CS); if (type !== 'winter' && dr > M.riverW + 1 && dr < M.riverW + 7 && dRoad(x, z) > 6 && M.nearHouse(x, z) > 3) { M.trees.push([x, M.h(x, z), z, .7 + rnd() * .3, rnd(), sea ? 1 : 0]); W[j2 * N + i2] = 1 } }
  // Abstand zum nächsten Hindernis (Fast-Sweep)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) * CS - HALF, z = (j + .5) * CS - HALF; D[j * N + i] = W[j * N + i] || (M.water !== null && dRiver(x, z) < M.riverW + .5) || M.nearHouse(x, z) < .5 || M.cars.some(q => Math.abs(q[0] - x) < 2.4 && Math.abs(q[1] - z) < 2.4) || city && M.roofOf(x, z, .6) ? 0 : 1e3 }
  const rel = (k, q, c) => { if (D[q] + c < D[k]) D[k] = D[q] + c }, dg = CS * Math.SQRT2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; if (i) rel(k, k - 1, CS); if (j) { rel(k, k - N, CS); if (i) rel(k, k - N - 1, dg); if (i < N - 1) rel(k, k - N + 1, dg) } }
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { const k = j * N + i; if (i < N - 1) rel(k, k + 1, CS); if (j < N - 1) { rel(k, k + N, CS); if (i < N - 1) rel(k, k + N + 1, dg); if (i) rel(k, k + N - 1, dg) } }
  M.clear = D;
  const cell = (x, z) => { const i = Math.floor((x + HALF) / CS), j = Math.floor((z + HALF) / CS); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i };
  M.inWood = (x, z) => { const k = cell(x, z); return k >= 0 && W[k] === 1 };
  M.free = (x, z) => { const k = cell(x, z); return k < 0 ? 0 : D[k] };
  // Hindernishöhe über Grund, für Tiefflug und Anflug
  const TOP = { haus: 7, scheune: 9, silo: 10, kirche: 18, leucht: 16 };
  M.top = (x, z) => { let t = M.inWood(x, z) ? 9.5 : 0; if (city) { if (M.roofOf(x, z)) return 0; for (const o of M.towers) if (Math.hypot(o.x - x, o.z - z) < o.r + 5 && o.h + 1.5 > t && Math.abs(o.c * (x - o.x) - o.sn * (z - o.z)) < o.w / 2 + 4.5 && Math.abs(o.sn * (x - o.x) + o.c * (z - o.z)) < o.d / 2 + 4.5) t = o.h + 1.5 } for (const o of hs) { if (o.flat) continue; const d = Math.hypot(o.x - x, o.z - z); if (d < o.r + 5) t = Math.max(t, TOP[o.kind] || 7) } return t };
  M.inWater = (x, z) => M.water !== null && dRiver(x, z) < M.riverW * .8;
  // 'land' | 'seil' | null
  M.lz = (x, z, R) => { if (Math.hypot(x, z) > M.play) return null; if (M.free(x, z) >= R * .72) return 'land'; return M.inWater(x, z) ? null : 'seil' };
  M.cover = (x, z) => M.inWood(x, z) || M.cars.some(q => Math.abs(q[0] - x) < 3.4 && Math.abs(q[1] - z) < 3.4) ? .5 : M.inWater(x, z) ? 1.25 : M.nearHouse(x, z) < 3.2 ? .5 : 1;
  // Brücken dort, wo eine Straße den Fluss kreuzt
  M.bridges = []; if (M.water !== null && !sea && !city) for (const r of M.roads) { let a = null, p = null; for (let v = -290; v < 290; v += 1) { const [x, z] = r.b.at(v), inn = dRiver(x, z) < M.riverW + 1.5; if (inn && !a) a = [x, z]; if (inn) p = [x, z]; if (!inn && a) { M.bridges.push({ a, b: p, w: r.w + .9 }); a = null } } }
  return M };
}
if (typeof module !== 'undefined') module.exports = HK;
