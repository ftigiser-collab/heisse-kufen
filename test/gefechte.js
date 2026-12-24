// Automatische Gefechte ohne Grafik: node test/gefechte.js [Anzahl] [Karte]
// Zeigt Siege je Fraktion, mittlere Dauer und ob irgendwo ungültige Werte entstehen.
const HK = require('../sim.js'), N = +process.argv[2] || 12, K = process.argv[3] ? [process.argv[3]] : Object.keys(HK.MAPS), D = HK.DIFF[1], W = [0, 0, 0]; let T = 0;
for (let i = 0; i < N; i++) { const s = new HK.Sim({ map: HK.makeMap(K[i % K.length], i + 1), goal: 100, me: -1, ai: [0, 1, 2].map(() => ({ ...D, inc: 1 })) });
  while (!s.over && s.time < 1500) { s.step(1 / 20); s.ev.length = 0; for (const u of [...s.units, ...s.airs]) if (!isFinite(u.x + u.y + u.z)) throw new Error('Ungültige Position: ' + u.ty) }
  if (s.over) W[s.over.win]++; T += s.time }
console.log(HK.TEAMS.map((t, i) => `${t.name} ${W[i]}`).join(', '), '· mittlere Dauer', Math.round(T / N / HK.TEMPO / 60 * 10) / 10, 'Minuten');
