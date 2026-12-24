// Heiße Kufen — Feldzug: acht Etappen, Crews, Reserven, Belohnungen (Regeln, ohne Grafik)
'use strict';
if (typeof require !== 'undefined' && typeof HK === 'undefined') globalThis.HK = require('./sim.js');
{
const { clamp, mix } = HK;
const pick = (L, r) => L[Math.floor(r() * L.length)];
const NAMES = ['Falke', 'Habicht', 'Milan', 'Kranich', 'Storch', 'Möwe', 'Rabe', 'Dohle', 'Elster', 'Kauz', 'Uhu', 'Bussard', 'Sperber', 'Reiher', 'Schwalbe', 'Lerche', 'Specht', 'Häher', 'Ibis', 'Albatros', 'Kormoran', 'Pirol', 'Wiedehopf', 'Zeisig'];
const TITLE = { zone: ['Handstreich', 'Dreikampf', 'Morgenrot', 'Offenes Feld'], evak: ['Rückholung', 'Letzter Flug', 'Funkstille', 'Niemand bleibt'], konvoi: ['Eiserne Straße', 'Nachschub', 'Langer Weg', 'Fünf Lkw'], halten: ['Brückenkopf', 'Standhaft', 'Bis zum Morgen', 'Keinen Schritt'], traeger: ['Kaltes Wasser', 'Großer Fang', 'Letzter Hafen'] };
const START = [['bird', 'hawk', 'osprey', 'dustoff', 'apache', 'falcon'], ['hoplite', 'hip', 'helix', 'hipmed', 'hind', 'fulcrum'], ['gazelle', 'huey', 'nh90', 'christoph', 'tiger', 'typhoon']];
// Vorlieben des Gegners: verschieben, was er schickt
const DOC = { panzer: { name: 'Gegner setzt auf Fahrzeuge', T: 1, v: 1.9, K: .7, F: .8, S: 1 }, luft: { name: 'Gegner setzt auf Kampfhubschrauber und Jets', T: .85, K: 1.9, F: 1.6, S: 1 }, masse: { name: 'Gegner setzt auf viele Soldaten', T: 1.6, v: .6, K: .7, F: .6, S: .8 } };
const STARS = [4, 10, 18];

const FZ = HK.FZ = {
  N: 8, DOC,
  // Schwierigkeit als gleitender Wert zwischen Leicht (0) und Schwer (2)
  diff(l) { const D = HK.DIFF, a = D[Math.floor(clamp(l, 0, 1.999))], b = D[a.id + 1], k = l - a.id; return { id: l, name: '', inc: mix(a.inc, b.inc, k), think: mix(a.think, b.think, k), sloppy: mix(a.sloppy, b.sloppy, k), calm: l < .8 ? 1 : 0 } },
  star: xp => STARS.filter(q => xp >= q).length, need: xp => STARS.find(q => xp < q) || 0,
  neu(team, dif) { const f = { v: 1, team, dif, seed: Math.floor(Math.random() * 1e6), stage: 0, res: [14, 12, 10][dif], sq: START[team].slice(), off: [], crew: {}, money: 0, fs: 1, pick: 0, won: 0, lost: 0, tot: { fly: 0, kills: 0, med: 0 } }; for (const id of f.sq) FZ.hire(f, id); FZ.offer(f); return f },
  hire(f, id) { const used = Object.values(f.crew).map(c => c.n), r = HK.rng(f.seed + Object.keys(f.crew).length * 31 + 5), L = NAMES.filter(n => !used.includes(n)); f.crew[id] = { n: pick(L, r), xp: 0, fl: 0, k: 0, x: 0 } },
  // Zwei Einsätze zur Wahl. Die letzte Etappe ist immer der Träger
  offer(f) { const r = HK.rng(f.seed + f.stage * 977 + f.lost * 131 + 17), last = f.stage >= FZ.N - 1, foes = [0, 1, 2].filter(i => i !== f.team), land = ['tal', 'wueste', 'winter', 'stadt'], sea = ['insel', 'golf', 'eis', 'skyline'], modes = f.stage ? ['zone', 'evak', 'konvoi', 'halten', 'evak', 'konvoi', 'halten'] : ['konvoi', 'halten', 'evak']; for (let i = 0; i < 5; i++) r();
    const mk = (mode, ban, hard) => { const s = mode === 'traeger' || f.stage > 1 && r() < .34; let map; do map = pick(s ? sea : land, r); while (map === ban); const q = r(), wet = f.stage < 1 ? pick(['tag', 'abend'], r) : q < .26 ? 'tag' : q < .42 ? 'abend' : q < .68 ? 'nacht' : q < .85 ? 'regen' : 'sturm'; return { mode, map, wet, foe: pick(foes, r), hard, doc: f.stage > 1 && r() < .6 ? pick(Object.keys(DOC), r) : null, len: f.stage < 2 ? 60 : hard && f.stage > 4 ? 150 : 100, name: pick(TITLE[mode], r) } };
    if (last) { const a = mk('traeger', null, 0); a.wet = 'nacht'; a.name = 'Letzter Hafen'; a.len = 150; f.opt = [a] } else { const a = pick(modes, r); let b; do b = pick(modes, r); while (b === a); const A = mk(a, null, 0), B = mk(b, A.map, f.stage > 0 ? 1 : 0); f.opt = [A, B] } f.pick = 0 },
  // Marine kommt auf See als Unterstützung dazu
  squad(f, o) { const sea = !!HK.MAPS[o.map].sea, t = f.team, own = f.sq.filter(id => !f.off.includes(id)).slice(0, HK.SQ); return HK.sortSq([...HK.fit(own, sea), ...(sea ? o.mode === 'traeger' ? ['sub' + t, 'cru' + t] : ['pat' + t, 'art' + t] : [])]) },
  crew(f, id) { return f.crew[id] || f.crew[HK.TWIN[id]] || null },
  plan(f) { const o = f.opt[f.pick] || f.opt[0], l = clamp([0, .5, 1][f.dif] + f.stage / (FZ.N - 1) * .95 + (o.hard ? .22 : 0), 0, 1.99), D = FZ.diff(l), up = {}; if (o.doc) D.doc = DOC[o.doc]; for (const id of FZ.squad(f, o)) { const c = FZ.crew(f, id); if (c) up[id] = FZ.star(c.xp) * .7 } return { fz: 1, o, me: f.team, map: o.map, wet: o.wet, mode: o.mode, len: o.len, foe: o.foe, D, dif: f.dif, sq: FZ.squad(f, o), res: f.res, resP: [.45, .7, .9][f.dif], money: f.money, fs: f.fs, up } },
  // Abrechnung nach dem Einsatz
  settle(f, s) { const o = f.opt[f.pick] || f.opt[0], win = s.over.win === f.team, T = s.teams[f.team], L = [], r0 = f.res; f.res = Math.max(0, s.res); const gone = r0 - f.res;
    for (const id in T.cards) { const c = FZ.crew(f, id), q = T.cards[id]; if (!c || !q.n) continue; const a = FZ.star(c.xp), g = 1 + (q.k > 5 ? 1 : 0) + (win ? 1 : 0) - q.x * 2; c.xp = Math.max(0, c.xp + g); c.fl += q.n; c.k += q.k; c.x += q.x; const b = FZ.star(c.xp); L.push({ id, n: c.n, fl: q.n, k: q.k, x: q.x, up: b - a, star: b }) }
    f.tot.fly += T.st.fly; f.tot.kills += T.st.kills; f.tot.med += T.st.med; const out = { win, crew: L, gone, plus: 0, end: 0, stars: s.over.stars || (win ? 1 : 0) };
    if (win) { f.won++; out.plus = 2 + (o.hard ? 2 : 0) + (out.stars > 2 ? 1 : 0); f.res += out.plus; f.stage++; if (f.stage >= FZ.N) { f.done = 1; out.end = 1 } else { f.gifts = FZ.gifts(f); FZ.offer(f) } } else { f.lost++; out.plus = -2; if (f.res < 2) { f.done = -1; out.end = -1; f.res = 0 } else { f.res -= 2; FZ.offer(f) } } return out },
  gifts(f) { const r = HK.rng(f.seed + f.stage * 313 + 71), G = [], pool = HK.fleet(f.team, false).filter(a => a.role !== 'S' && !f.sq.includes(a.id)); for (let i = 0; i < 4; i++) r(); if (pool.length) { const a = pick(pool, r); G.push({ k: 'neu', id: a.id }) } const R = ['res', 'stern', 'geld', 'sold', 'stern', 'res']; if (f.fs < 2) R.push('frei'); if (pool.length > 1 && r() < .5) { let a; do a = pick(pool, r); while (a.id === G[0].id); G.push({ k: 'neu', id: a.id }) } while (G.length < 3) { const k = pick(R, r); if (G.some(g => g.k === k) || k === 'geld' && f.money >= 600) continue; const g = { k }; if (k === 'stern') { const c = f.sq.filter(id => FZ.star(f.crew[id].xp) < 3); if (!c.length) continue; g.id = pick(c, r) } G.push(g) } return G },
  giftText(f, g) { const A = g.id && HK.A[g.id]; return { neu: () => [A.name, `Neue Maschine: ${{ T: 'Transport', K: 'Kampfhubschrauber', M: 'Rettung', F: 'Flugzeug' }[A.role]}`], res: () => ['4 Reserven', 'Ersatzmaschinen für den ganzen Feldzug'], stern: () => [`Training ${f.crew[g.id].n}`, `Ein Stern mehr für die Crew, ${A.name}`], geld: () => ['Mehr Startgeld', '150 $ mehr zu Beginn jedes Einsatzes'], sold: () => ['250 Sold', 'Für den Ausbau im Hangar'], frei: () => ['Zweite Freigabe', 'Jeder Einsatz beginnt mit zwei Freigaben'] }[g.k]() },
  take(f, i) { const g = f.gifts && f.gifts[i]; if (!g) return 0; f.gifts = null; if (g.k === 'neu') { f.sq.push(g.id); FZ.hire(f, g.id); if (f.sq.filter(id => !f.off.includes(id)).length > HK.SQ) f.off.push(g.id) } else if (g.k === 'res') f.res += 4; else if (g.k === 'stern') { const c = f.crew[g.id]; c.xp = STARS[FZ.star(c.xp)] } else if (g.k === 'geld') f.money += 150; else if (g.k === 'frei') f.fs = 2; else if (g.k === 'sold') return 250; return 0 }
};
}
if (typeof module !== 'undefined') module.exports = HK;
