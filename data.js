// Heiße Kufen — Regeldaten: Fraktionen, Maschinen, Ladungen, Einheiten, Waffen
'use strict';
const HK = {};

// Drei erfundene Söldnerfraktionen. c = Teamfarbe, uni = Uniform, veh = Fahrzeuglack
HK.TEAMS = [
  { id: 'nord', name: 'Nordstern', c: '#4aa3ff', uni: '#7f93a3', veh: '#9aa39a', call: 'Polar', text: 'Schnelle, moderne Flotte: Kipprotor, fliegender Kran, Panzerjäger.' },
  { id: 'karsk', name: 'Karsk', c: '#ff5a43', uni: '#8f6f55', veh: '#6f7f55', call: 'Wolga', text: 'Groß, gepanzert, viel Feuer: Hind, Hokum und der riesige Halo.' },
  { id: 'falk', name: 'Falkenried', c: '#ffc53d', uni: '#76804a', veh: '#5d7048', call: 'Falke', text: 'Günstig und flink: Huey, BO 105, Tiger und Wiesel aus dem Laderaum.' }
];

// Waffen: r Reichweite, cd Pause, n Schüsse je Feuerstoß, acc Trefferchance,
// d = Schaden je Treffer gegen [Infanterie, leichte Fahrzeuge, Panzerung, Luft]
HK.W = {
  rifle:  { r: 42, cd: 1.5, n: 3, acc: .5, d: [11, 3, 0, 1.4], snd: 'rifle' },
  carb:   { r: 34, cd: 1.9, n: 3, acc: .45, d: [10, 2, 0, 1], snd: 'rifle' },
  mg:     { r: 47, cd: 1.5, n: 6, acc: .4, d: [10, 5, .5, 2.6], snd: 'mg' },
  sniper: { r: 74, cd: 3.4, n: 1, acc: .78, d: [95, 14, 1, 10], snd: 'sniper' },
  rpg:    { r: 54, cd: 7, n: 1, acc: .8, d: [34, 240, 215, 95], proj: 'rocket', v: 58, sp: 3.2, low: 1, min: 6 },
  manpad: { r: 86, cd: 11, n: 1, acc: .9, d: [0, 0, 0, 135], proj: 'sam', v: 88, air: 1 },
  hmg:    { r: 54, cd: 1.25, n: 5, acc: .46, d: [14, 13, 3, 6], snd: 'hmg' },
  ac20:   { r: 60, cd: 1.3, n: 4, acc: .52, d: [19, 26, 11, 9], snd: 'ac' },
  ac30:   { r: 63, cd: 1.3, n: 4, acc: .52, d: [23, 36, 21, 11], snd: 'ac', sp: 1.6 },
  cannon: { r: 78, cd: 5, n: 1, acc: .86, d: [70, 310, 270, 0], proj: 'shell', v: 150, sp: 5 },
  flak:   { r: 92, cd: 1.3, n: 6, acc: .4, d: [14, 12, 4, 14], snd: 'ac', pref: 'a' },
  how:    { r: 170, min: 34, cd: 7.5, n: 1, acc: 1, d: [85, 130, 70, 0], proj: 'arc', v: 52, sp: 9, spread: 9 },
  // Bordwaffen
  door:   { r: 46, cd: 1.1, n: 6, acc: .36, d: [10, 5, .5, 4], snd: 'mg' },
  mini:   { r: 56, cd: .95, n: 9, acc: .38, d: [10, 6, .6, 6], snd: 'mini' },
  chain:  { r: 68, cd: 1.35, n: 5, acc: .5, d: [25, 32, 16, 18], snd: 'ac', sp: 2 },
  hrock:  { r: 74, cd: 6, n: 6, acc: 1, d: [42, 75, 42, 0], proj: 'rocket', v: 80, sp: 4.2, spread: 5.5, salvo: .13 },
  atgm:   { r: 98, cd: 5.5, n: 1, acc: .92, d: [50, 360, 420, 140], proj: 'atgm', v: 62, sp: 3, pref: 'h' },
  aam:    { r: 175, cd: 2.6, n: 1, acc: .95, d: [0, 0, 0, 300], proj: 'sam', v: 125, air: 1 },
  bofors: { r: 200, cd: 1.1, n: 1, acc: 1, d: [48, 70, 40, 0], proj: 'shell', v: 170, sp: 4.5, spread: 4 },
  // Schiffe
  ssam:   { r: 125, cd: 8, n: 1, acc: .95, d: [0, 0, 0, 165], proj: 'sam', v: 112, air: 1 },
  ciws:   { r: 78, cd: 1.15, n: 8, acc: .3, d: [0, 7, 0, 9], snd: 'mini' },
  dgun:   { r: 900, cd: 9, n: 1, acc: 1, d: [30, 52, 26, 0], proj: 'arc', sp: 4.6 },
  bac:    { r: 78, cd: 1.15, n: 5, acc: .42, d: [11, 15, 5, 5], snd: 'ac' },
  bmis:   { r: 135, min: 34, cd: 12, n: 1, acc: 1, d: [30, 175, 130, 0], proj: 'atgm', v: 66, sp: 3.5 },
  sart:   { r: 900, cd: 9, n: 1, acc: 1, d: [74, 115, 64, 0], proj: 'arc', sp: 7.5 },
  cruise: { r: 900, cd: 9, n: 1, acc: 1, d: [210, 460, 430, 0], proj: 'cruise', v: 84, sp: 13 },
  torp:   { r: 900, cd: 9, n: 1, acc: 1, d: [0, 0, 950, 0], proj: 'torp', v: 34, sp: 4 },
  how105: { r: 200, cd: 5.5, n: 1, acc: 1, d: [110, 260, 200, 0], proj: 'shell', v: 150, sp: 10, spread: 3 }
};

// Bodeneinheiten: cl i=Infanterie l=leicht h=gepanzert, k=Köpfe in der Zone
HK.U = {
  rifle:  { name: 'Schützen', cl: 'i', hp: 100, sp: 6.2, w: ['rifle'], k: 1, val: 14 },
  mg:     { name: 'MG', cl: 'i', hp: 105, sp: 5.4, w: ['mg'], k: 1, val: 18 },
  at:     { name: 'Panzerabwehr', cl: 'i', hp: 95, sp: 5.6, w: ['rpg', 'carb'], k: 1, val: 20 },
  aa:     { name: 'Flugabwehr', cl: 'i', hp: 95, sp: 5.6, w: ['manpad', 'carb'], k: 1, val: 20 },
  sniper: { name: 'Scharfschützen', cl: 'i', hp: 80, sp: 5.6, w: ['sniper'], k: 1, val: 24 },
  medic:  { name: 'Sanitäter', cl: 'i', hp: 100, sp: 6.6, w: ['carb'], k: 1, val: 20 },
  buggy:  { name: 'Buggy', cl: 'l', hp: 260, sp: 17, w: ['hmg'], k: 2, val: 60, len: 3.6 },
  jeep:   { name: 'Geländewagen', cl: 'l', hp: 430, sp: 14, w: ['hmg'], k: 2, val: 80, len: 4.8 },
  wiesel: { name: 'Wiesel', cl: 'h', hp: 430, sp: 12.5, w: ['ac20'], k: 2, val: 90, len: 3.6 },
  apc:    { name: 'Radpanzer', cl: 'h', hp: 900, sp: 11.5, w: ['ac30'], k: 3, val: 150, len: 7 },
  tank:   { name: 'Luftlandepanzer', cl: 'h', hp: 1250, sp: 9.5, w: ['cannon', 'mg'], k: 3, val: 190, len: 6.6 },
  flak:   { name: 'Flakpanzer', cl: 'l', hp: 520, sp: 12, w: ['flak', 'manpad'], k: 2, val: 120, len: 4.6 },
  truck:  { name: 'Lkw', cl: 'l', hp: 2900, sp: 0, w: [], k: 0, val: 34, len: 7 },
  how:    { name: 'Haubitze', cl: 'l', hp: 260, sp: 0, w: ['how'], k: 0, val: 110, len: 6 }
};

// Ladungsbausteine
const L = {
  s3: { n: 'Scharfschützen', g: { sniper: 3 }, c: 0 },
  j3: { n: 'Panzerjäger', g: { at: 3 }, c: 15 },
  s4: { n: 'Stoßtrupp', g: { rifle: 3, mg: 1 }, c: 0 },
  j4: { n: 'Panzerjäger', g: { at: 3, rifle: 1 }, c: 20 },
  p4: { n: 'Scharfschützen', g: { sniper: 3, medic: 1 }, c: 25 },
  s6: { n: 'Stoßtrupp', g: { rifle: 4, mg: 1, medic: 1 }, c: 0 },
  j6: { n: 'Panzerjäger', g: { at: 3, rifle: 3 }, c: 20 },
  f6: { n: 'Fliegerfäuste', g: { aa: 3, rifle: 3 }, c: 25 },
  s8: { n: 'Stoßtrupp', g: { rifle: 5, mg: 2, medic: 1 }, c: 0 },
  j8: { n: 'Panzerjäger', g: { at: 4, rifle: 3, medic: 1 }, c: 30 },
  f8: { n: 'Fliegerfäuste', g: { aa: 4, rifle: 4 }, c: 35 },
  b8: { n: 'Buggy am Haken', g: {}, v: ['buggy'], sling: 1, c: 40 },
  s12: { n: 'Sturmzug', g: { rifle: 7, mg: 3, medic: 2 }, c: 0 },
  j12: { n: 'Panzerjäger', g: { at: 5, rifle: 6, medic: 1 }, c: 40 },
  s14: { n: 'Sturmzug', g: { rifle: 8, mg: 3, at: 2, medic: 1 }, c: 0 }
};

const FOE = t => [0, 1, 2].filter(i => i !== t).map(i => ({ n: 'Träger ' + HK.TEAMS[i].name, g: {}, c: 0, foe: i, i: 'Zwei Torpedos' }));

// Maschinen. role T Transport, K Kampf, M Rettung, F Flugzeug, S Schiff
// only: nur auf See- oder Landkarten, deck: startet und landet auf dem Flugzeugträger
// R = Platzbedarf bei der Landung, turn = Wartezeit bis zum nächsten Flug, fl = Täuschkörper
HK.A = {
  // ---- Nordstern
  bird:    { t: 0, name: 'Little Bird', role: 'T', hp: 190, sp: 52, cost: 130, turn: 11, fl: 1, R: 5, w: [], load: [L.s4, L.j4, L.p4], txt: 'Klein und schnell. Der Trupp sitzt außen auf den Bänken und ist sofort unten.' },
  hawk:    { t: 0, name: 'Black Hawk', role: 'T', hp: 380, sp: 45, cost: 250, turn: 15, fl: 1, R: 9, w: ['door'], load: [L.s8, L.j8, L.f8, L.b8], txt: 'Arbeitstier mit Bordschützen an beiden Türen.' },
  osprey:  { t: 0, name: 'Osprey', role: 'T', hp: 430, sp: 66, cost: 370, turn: 22, fl: 1, R: 12, w: [], load: [L.s12, L.j12, { n: 'Buggy + Trupp', g: { rifle: 3, medic: 1 }, v: ['buggy'], c: 30 }], txt: 'Kipprotor: fliegt wie ein Flugzeug an und landet wie ein Hubschrauber.' },
  chinook: { t: 0, name: 'Chinook', role: 'T', hp: 600, sp: 42, cost: 480, turn: 26, fl: 2, R: 13, w: ['door'], load: [L.s14, { n: 'Geländewagen + Trupp', g: { rifle: 4, at: 2 }, v: ['jeep'], c: 30 }, { n: 'Haubitze am Haken', g: { rifle: 4 }, v: ['how'], sling: 1, c: 40 }], txt: 'Zwei Rotoren, große Heckrampe, viel Platz.' },
  crane:   { t: 0, name: 'Skycrane', role: 'T', hp: 520, sp: 36, cost: 560, turn: 30, fl: 1, R: 12, w: [], load: [{ n: 'Radpanzer am Haken', g: {}, v: ['apc'], sling: 1, c: 0 }, { n: 'Panzer am Haken', g: {}, v: ['tank'], sling: 1, c: 110 }, { n: 'Flak am Haken', g: {}, v: ['flak'], sling: 1, c: -40 }], txt: 'Fliegender Kran. Setzt schweres Gerät direkt auf dem Feld ab.' },
  kiowa:   { t: 0, name: 'Kiowa', role: 'K', hp: 230, sp: 46, cost: 260, turn: 18, fl: 1, R: 7, w: ['hmg', 'atgm'], stay: 30, txt: 'Leichter Aufklärer mit Mastvisier. Billig und lästig.' },
  viper:   { t: 0, name: 'Viper', role: 'K', hp: 400, sp: 48, cost: 430, turn: 26, fl: 2, R: 9, w: ['chain', 'hrock'], stay: 34, txt: 'Schmal, wendig, viele Raketen gegen Infanterie.' },
  apache:  { t: 0, name: 'Apache', role: 'K', hp: 540, sp: 42, cost: 580, turn: 32, fl: 2, R: 10, w: ['chain', 'atgm'], stay: 40, txt: 'Panzerjäger mit Bordkanone und Lenkraketen.' },
  dustoff: { t: 0, name: 'Dustoff', role: 'M', hp: 420, sp: 48, cost: 110, turn: 24, fl: 2, R: 9, w: [], txt: 'Holt Verwundete ab und versorgt alle im Umkreis. Jede Rettung bringt Geld.' },
  warthog: { t: 0, name: 'Warthog', role: 'F', hp: 620, sp: 78, cost: 390, turn: 30, fl: 2, w: ['strafe'], act: 'gun', txt: 'Zieht mit der Bordkanone eine Schneise durch das Ziel.' },
  hornet:  { t: 0, name: 'Hornet', role: 'F', only: 'sea', deck: 1, hp: 430, sp: 92, cost: 390, turn: 20, fl: 2, w: ['bombs'], act: 'bomb', nb: 4, txt: 'Trägerjet für alles. Startet vom Katapult und legt vier Bomben ins Ziel.' },
  tomcat:  { t: 0, name: 'Tomcat', role: 'F', only: 'sea', deck: 1, hp: 380, sp: 108, cost: 330, turn: 18, fl: 2, w: ['aam'], act: 'cap', stay: 24, ammo: 5, txt: 'Schwenkflügler vom Trägerdeck. Räumt den Luftraum über dem Ziel.' },
  falcon:  { t: 0, name: 'Falcon', role: 'F', only: 'land', hp: 330, sp: 105, cost: 320, turn: 28, fl: 2, w: ['aam'], act: 'cap', stay: 24, ammo: 4, txt: 'Jagdflugzeug. Räumt den Luftraum über dem Ziel.' },
  hercules:{ t: 0, name: 'Hercules', role: 'F', hp: 700, sp: 62, cost: 620, turn: 38, fl: 2, w: [], act: 'drop', load: [{ n: 'Fallschirmjäger', g: { rifle: 9, mg: 3, at: 3, medic: 1 }, c: 0 }, { n: 'Zwei Geländewagen', g: { rifle: 4 }, v: ['jeep', 'jeep'], c: 30 }], txt: 'Setzt Truppen und Fahrzeuge am Fallschirm ab. Braucht keinen Landeplatz.' },
  spectre: { t: 0, name: 'Spectre', role: 'F', hp: 680, sp: 58, cost: 720, turn: 48, fl: 2, w: ['bofors', 'how105'], act: 'orbit', stay: 20, txt: 'Kreist über dem Ziel und feuert zur Seite. Hilflos gegen Jäger.' },
  // ---- Karsk
  hoplite: { t: 1, name: 'Hoplite', role: 'T', hp: 250, sp: 44, cost: 170, turn: 12, fl: 1, R: 7, w: [], load: [L.s6, L.j6, L.f6], txt: 'Alter, zäher Kleintransporter.' },
  helix:   { t: 1, name: 'Helix', role: 'T', hp: 440, sp: 44, cost: 270, turn: 16, fl: 1, R: 8, w: ['door'], load: [L.s8, L.j8, { n: 'Geländewagen am Haken', g: {}, v: ['jeep'], sling: 1, c: 60 }], txt: 'Zwei Rotoren übereinander, kein Heckrotor. Passt in kleine Lücken.' },
  hip:     { t: 1, name: 'Hip', role: 'T', hp: 520, sp: 42, cost: 390, turn: 20, fl: 1, R: 11, w: ['hrock'], load: [L.s14, L.j12, { n: 'Geländewagen + Trupp', g: { rifle: 5, medic: 1 }, v: ['jeep'], c: 40 }], txt: 'Transporter mit Raketenbehältern. Schießt sich den Landeplatz selbst frei.' },
  halo:    { t: 1, name: 'Halo', role: 'T', hp: 980, sp: 36, cost: 740, turn: 36, fl: 2, R: 16, w: [], load: [{ n: 'Radpanzer + Trupp', g: { rifle: 6, medic: 1 }, v: ['apc'], c: 0 }, { n: 'Panzer', g: { rifle: 3 }, v: ['tank'], c: 60 }, { n: 'Zwei Flakpanzer', g: {}, v: ['flak', 'flak'], c: 30 }], txt: 'Der größte Hubschrauber im Spiel. Schluckt einen ganzen Panzer.' },
  hind:    { t: 1, name: 'Hind', role: 'K', hp: 640, sp: 48, cost: 570, turn: 30, fl: 2, R: 10, w: ['mini', 'hrock'], stay: 30, load: [L.s6, L.j6], txt: 'Setzt erst einen Trupp ab und bleibt dann als Kampfhubschrauber.' },
  havoc:   { t: 1, name: 'Havoc', role: 'K', hp: 580, sp: 42, cost: 520, turn: 30, fl: 2, R: 10, w: ['chain', 'atgm'], stay: 36, txt: 'Schwer gepanzerter Panzerjäger.' },
  hokum:   { t: 1, name: 'Hokum', role: 'K', hp: 480, sp: 50, cost: 540, turn: 28, fl: 3, R: 9, w: ['chain', 'hrock', 'atgm'], stay: 34, txt: 'Koaxialrotor, extrem wendig, alle drei Waffenarten.' },
  hipmed:  { t: 1, name: 'Sanitäts-Hip', role: 'M', hp: 520, sp: 42, cost: 120, turn: 26, fl: 1, R: 11, w: [], txt: 'Fliegendes Lazarett. Holt Verwundete ab und versorgt alle im Umkreis.' },
  frog:    { t: 1, name: 'Frogfoot', role: 'F', deck: 1, hp: 600, sp: 82, cost: 380, turn: 30, fl: 2, w: ['rockets'], act: 'rock', txt: 'Erdkampfflugzeug mit ganzen Raketensalven.' },
  fulcrum: { t: 1, name: 'Fulcrum', role: 'F', deck: 1, hp: 350, sp: 105, cost: 320, turn: 28, fl: 2, w: ['aam'], act: 'cap', stay: 24, ammo: 4, txt: 'Jagdflugzeug. Räumt den Luftraum über dem Ziel.' },
  candid:  { t: 1, name: 'Candid', role: 'F', hp: 760, sp: 70, cost: 700, turn: 42, fl: 2, w: [], act: 'drop', load: [{ n: 'Luftlandepanzer + Trupp', g: { rifle: 5, at: 2 }, v: ['apc'], c: 0 }, { n: 'Fallschirmjäger', g: { rifle: 11, mg: 3, at: 3, medic: 1 }, c: -30 }], txt: 'Vierstrahliger Transporter. Wirft gepanzerte Fahrzeuge am Fallschirm ab.' },
  fencer:  { t: 1, name: 'Fencer', role: 'F', hp: 420, sp: 98, cost: 480, turn: 36, fl: 2, w: ['bombs'], act: 'bomb', nb: 4, txt: 'Bomber. Vier schwere Bomben in einer Reihe.' },
  // ---- Falkenried
  gazelle: { t: 2, name: 'Gazelle', role: 'T', hp: 180, sp: 54, cost: 110, turn: 9, fl: 1, R: 6, w: [], load: [L.s3, L.j3, { n: 'Spähtrupp', g: { rifle: 2, medic: 1 }, c: -10 }], txt: 'Winzig und billig, dreht im Handumdrehen um.' },
  huey:    { t: 2, name: 'Huey', role: 'T', hp: 330, sp: 42, cost: 185, turn: 11, fl: 1, R: 8, w: ['door'], load: [L.s8, L.j8, L.f8], txt: 'Der Teppichklopfer. Günstig, schnell wieder da, Bordschützen an den Türen.' },
  nh90:    { t: 2, name: 'NH90', role: 'T', hp: 480, sp: 48, cost: 345, turn: 19, fl: 2, R: 10, w: [], load: [L.s12, L.j12, { n: 'Buggy + Trupp', g: { rifle: 5, medic: 1 }, v: ['buggy'], c: 25 }], txt: 'Moderner Transporter mit Heckrampe und guten Täuschkörpern.' },
  stallion:{ t: 2, name: 'Stallion', role: 'T', hp: 700, sp: 42, cost: 490, turn: 25, fl: 2, R: 12, w: ['door'], load: [{ n: 'Zwei Wiesel', g: {}, v: ['wiesel', 'wiesel'], c: 0 }, { n: 'Wiesel + Flak', g: {}, v: ['wiesel', 'flak'], c: 40 }, L.s14, { n: 'Haubitze am Haken', g: { rifle: 4 }, v: ['how'], sling: 1, c: 0 }], txt: 'CH-53: bringt zwei Wiesel im Laderaum.' },
  bo105:   { t: 2, name: 'BO 105', role: 'K', hp: 220, sp: 48, cost: 270, turn: 17, fl: 1, R: 7, w: ['atgm'], stay: 30, far: 1, txt: 'Lauert auf Abstand und trifft Panzer mit Lenkraketen.' },
  lynx:    { t: 2, name: 'Lynx', role: 'K', hp: 340, sp: 58, cost: 380, turn: 22, fl: 1, R: 8, w: ['hmg', 'hrock'], stay: 28, load: [L.s4, L.j4], txt: 'Schnellster Kampfhubschrauber. Setzt einen kleinen Trupp ab und bleibt.' },
  tiger:   { t: 2, name: 'Tiger', role: 'K', hp: 500, sp: 46, cost: 500, turn: 28, fl: 3, R: 9, w: ['chain', 'hrock', 'atgm'], stay: 36, txt: 'Schlanker Allrounder mit drei Waffenarten.' },
  christoph:{ t: 2, name: 'Christoph', role: 'M', hp: 340, sp: 54, cost: 90, turn: 20, fl: 1, R: 7, w: [], txt: 'Rettungshubschrauber. Holt Verwundete ab und versorgt alle im Umkreis.' },
  harrier: { t: 2, name: 'Harrier', role: 'F', only: 'sea', deck: 1, vtol: 1, R: 8, hp: 380, sp: 84, cost: 300, turn: 14, fl: 2, w: ['rockets'], act: 'rock', txt: 'Senkrechtstarter. Rollt über die Schanze los und landet senkrecht auf dem Deck.' },
  rafale:  { t: 2, name: 'Rafale', role: 'F', only: 'sea', deck: 1, hp: 350, sp: 110, cost: 330, turn: 18, fl: 2, w: ['aam'], act: 'cap', stay: 24, ammo: 4, txt: 'Trägerjäger. Räumt den Luftraum über dem Ziel.' },
  alpha:   { t: 2, name: 'Alpha Jet', role: 'F', only: 'land', hp: 330, sp: 90, cost: 270, turn: 22, fl: 1, w: ['rockets'], act: 'rock', small: 1, txt: 'Leichter Jet mit einer schnellen Raketensalve.' },
  tornado: { t: 2, name: 'Tornado', role: 'F', hp: 440, sp: 108, cost: 460, turn: 34, fl: 2, w: ['cluster'], act: 'cluster', txt: 'Tiefflieger. Legt einen Teppich aus kleinen Sprengkörpern.' },
  typhoon: { t: 2, name: 'Eurofighter', role: 'F', only: 'land', hp: 340, sp: 112, cost: 330, turn: 28, fl: 2, w: ['aam'], act: 'cap', stay: 24, ammo: 4, txt: 'Jagdflugzeug. Räumt den Luftraum über dem Ziel.' },
  transall:{ t: 2, name: 'Transall', role: 'F', hp: 600, sp: 58, cost: 530, turn: 34, fl: 1, w: [], act: 'drop', load: [{ n: 'Fallschirmjäger', g: { rifle: 9, mg: 3, at: 2, medic: 1 }, c: 0 }, { n: 'Drei Wiesel', g: {}, v: ['wiesel', 'wiesel', 'wiesel'], c: 90 }], txt: 'Propellertransporter. Setzt Fallschirmjäger oder Wiesel ab.' },
  // ---- Marine, nur auf Seekarten
  art0:    { t: 0, name: 'Zerstörer', role: 'S', only: 'sea', cost: 320, turn: 32, act: 'art', w: ['sart'], txt: 'Schiffsartillerie: zehn Granaten auf das Zielgebiet.' },
  cru0:    { t: 0, name: 'Tomahawk', role: 'S', only: 'sea', cost: 380, turn: 36, act: 'cruise', w: ['cruise'], txt: 'Marschflugkörper vom Zerstörer. Ein einziger, sehr schwerer Treffer, auch gegen Schiffe.' },
  sub0:    { t: 0, name: 'U-Boot', role: 'S', only: 'sea', cost: 360, turn: 44, act: 'sub', w: ['torp'], load: FOE(0), txt: 'Taucht vor einem gegnerischen Träger auf und schießt zwei Torpedos.' },
  pat0:    { t: 0, name: 'S-Boote', role: 'S', only: 'sea', cost: 240, turn: 30, act: 'boats', w: ['bac', 'bmis'], txt: 'Drei Boote mit Bordkanone und Seezielraketen. Sie nehmen Bohrinseln ein und jagen gegnerische Boote.' },
  lcac0:   { t: 0, name: 'LCAC', role: 'S', only: 'sea', boat: 1, hp: 620, sp: 27, R: 9, cost: 560, turn: 34, fl: 0, act: 'boot', w: [], load: [{ n: 'Panzer + Geländewagen', g: {}, v: ['tank', 'jeep'], c: 0 }, { n: 'Zwei Radpanzer', g: {}, v: ['apc', 'apc'], c: 40 }], txt: 'Luftkissenboot. Fährt direkt auf den Strand und bringt schweres Gerät.' },
  art1:    { t: 1, name: 'Kreuzer', role: 'S', only: 'sea', cost: 340, turn: 32, act: 'art', w: ['sart'], txt: 'Raketenkreuzer mit schwerer Artillerie: zehn Granaten auf das Zielgebiet.' },
  cru1:    { t: 1, name: 'Kalibr', role: 'S', only: 'sea', cost: 380, turn: 36, act: 'cruise', w: ['cruise'], txt: 'Marschflugkörper vom Kreuzer. Ein einziger, sehr schwerer Treffer, auch gegen Schiffe.' },
  sub1:    { t: 1, name: 'U-Boot', role: 'S', only: 'sea', cost: 360, turn: 44, act: 'sub', w: ['torp'], load: FOE(1), txt: 'Riesiges Boot. Taucht vor einem gegnerischen Träger auf und schießt zwei Torpedos.' },
  pat1:    { t: 1, name: 'Tarantul', role: 'S', only: 'sea', cost: 270, turn: 30, act: 'boats', w: ['bac', 'bmis'], txt: 'Drei Korvetten mit schweren Raketen an den Flanken. Halten Bohrinseln und beschießen die Küste.' },
  lcac1:   { t: 1, name: 'Zubr', role: 'S', only: 'sea', boat: 1, hp: 820, sp: 25, R: 11, cost: 640, turn: 38, fl: 0, act: 'boot', w: [], load: [{ n: 'Zwei Radpanzer', g: {}, v: ['apc', 'apc'], c: 0 }, { n: 'Panzer + Flakpanzer', g: {}, v: ['tank', 'flak'], c: 20 }], txt: 'Das größte Luftkissenboot. Fährt direkt auf den Strand und bringt schweres Gerät.' },
  art2:    { t: 2, name: 'Fregatte', role: 'S', only: 'sea', cost: 310, turn: 30, act: 'art', w: ['sart'], txt: 'Schiffsartillerie: zehn Granaten auf das Zielgebiet.' },
  cru2:    { t: 2, name: 'NSM', role: 'S', only: 'sea', cost: 370, turn: 36, act: 'cruise', w: ['cruise'], txt: 'Lenkflugkörper von der Fregatte. Ein einziger, sehr schwerer Treffer, auch gegen Schiffe.' },
  sub2:    { t: 2, name: 'U-Boot', role: 'S', only: 'sea', cost: 340, turn: 42, act: 'sub', w: ['torp'], load: FOE(2), txt: 'Klein und leise. Taucht vor einem gegnerischen Träger auf und schießt zwei Torpedos.' },
  pat2:    { t: 2, name: 'Gepard', role: 'S', only: 'sea', cost: 210, turn: 30, act: 'boats', w: ['bac', 'bmis'], txt: 'Drei flache, schnelle Boote. Die günstigste Art, eine Bohrinsel zu holen.' },
  lcac2:   { t: 2, name: 'Hovercraft', role: 'S', only: 'sea', boat: 1, hp: 560, sp: 29, R: 9, cost: 520, turn: 32, fl: 0, act: 'boot', w: [], load: [{ n: 'Drei Wiesel', g: {}, v: ['wiesel', 'wiesel', 'wiesel'], c: 0 }, { n: 'Radpanzer + Flakpanzer', g: {}, v: ['apc', 'flak'], c: 20 }], txt: 'Luftkissenboot. Fährt direkt auf den Strand und bringt schweres Gerät.' }
};
for (const k in HK.A) HK.A[k].id = k;
HK.fleet = (t, sea) => Object.values(HK.A).filter(a => a.t === t && (sea === undefined || !a.only || a.only === (sea ? 'sea' : 'land')));
for (const a of Object.values(HK.A)) if ('TKM'.includes(a.role)) a.deck = 1;
// Spezialwaffen: jeder schwere Schlag kostet Freigaben (sw). Der Vorrat ist klein, wächst langsam und gilt für alle Fraktionen gleich
HK.FS = { max: 2, start: 1, t: 74, pay: .5 };   // t in Simulationssekunden, pay: Anteil am Abschussgeld
for (const a of Object.values(HK.A)) a.sw = a.act === 'orbit' ? 2 : ['art', 'cruise', 'sub', 'bomb', 'cluster', 'gun'].includes(a.act) ? 1 : 0;
HK.heads = l => l ? Object.entries(l.g).reduce((s, [k, n]) => s + n * HK.U[k].k, 0) + (l.v || []).reduce((s, v) => s + HK.U[v].k, 0) : 0;

// Schwierigkeitsgrade: Einkommen und Bedenkzeit der beiden Gegner
HK.DIFF = [
  { id: 0, name: 'Leicht', inc: .6, think: 7, sloppy: .65, calm: 1 },
  { id: 1, name: 'Mittel', inc: .95, think: 3.6, sloppy: .22 },
  { id: 2, name: 'Schwer', inc: 1.18, think: 2.4, sloppy: .06 }
];
HK.MAPS = {
  tal: { name: 'Flusstal', txt: 'Felder, Wälder, ein Dorf am Fluss' },
  wueste: { name: 'Wadi', txt: 'Offene Wüste, Lehmhäuser, wenig Deckung' },
  winter: { name: 'Winterpass', txt: 'Schnee, dichter Nadelwald, enge Lichtungen' },
  stadt: { name: 'Großstadt', th: 'tal', city: 1, txt: 'Hochhäuser, Straßenschluchten, Landeplätze auf den Dächern' },
  insel: { name: 'Insel', th: 'tal', sea: 1 },
  golf: { name: 'Golf', th: 'wueste', sea: 1 },
  eis: { name: 'Eismeer', th: 'winter', sea: 1 },
  skyline: { name: 'Skyline', th: 'tal', sea: 1, city: 1 }
};
// Flugzeugträger: Maße in Metern, Deckkoordinaten x nach rechts, f nach vorn
HK.CV = { L: 230, R0: 288, tw: 1.05, y: 10.85, hp: 4200, name: ['Polarstern', 'Admiral Orlow', 'Falkenhorst'], ramp: [0, 5.5, 4.5], r0: 84,
  deck: { l: [[-115, -17], [-103, -25], [-6, -32], [30, -31], [46, -24], [115, -21]], r: [[-115, 23], [-14, 25], [-4, 31], [46, 31], [60, 22], [115, 19]] },
  tower: { x: 24, f: 24 }, park: [[13, 12], [13, 36], [12, -14]],
  // Stellplätze: x, f je Hubschrauber
  spot: { chinook: [13, -96], crane: [14, -67], osprey: [13, -40], hawk: [-20, 40], dustoff: [-19, 62], apache: [13, 64], viper: [11, 86], bird: [-19, 82], kiowa: [-18, 101],
    halo: [11, -92], hip: [14, -62], hipmed: [14, -39], helix: [-21, 38], hind: [13, 60], havoc: [13, 78], hokum: [-19, 58], hoplite: [-19, 77],
    stallion: [13, -92], nh90: [14, -64], huey: [14, -42], tiger: [13, 62], lynx: [12, 79], bo105: [-19, 76], gazelle: [-20, 58], christoph: [-21, 40], harrier: [13, -16] } };
HK.deckY = (t, f) => { const k = Math.max(0, (f - HK.CV.r0) / (115 - HK.CV.r0)); return HK.CV.y + HK.CV.ramp[t] * k * k };
HK.deckEdge = (P, f) => { for (let i = 1; i < P.length; i++) if (f <= P[i][0]) { const a = P[i - 1], b = P[i]; return a[1] + (b[1] - a[1]) * (f - a[0]) / (b[0] - a[0]) } return P[P.length - 1][1] };
// Schnellboote und Bohrinseln
HK.BOAT = { hp: 250, sp: 17, w: ['bac', 'bmis'], val: 80, free: 2, max: 6, name: ['Patrouille', 'Tarantul', 'Gepard'] };
HK.RIG = { R: 232, r: 58, pay: 4 };
// Feinabgleich der Fraktionen über das Einkommen, getrennt für Land, See, Großstadt und Skyline
HK.EVEN = [[.92, 1.06, 1.02], [.97, 1.055, 1], [.95, 1.05, 1.015], [.965, 1.035, 1.025]];
// Auf Dächern: wer oben bleibt, wie viele je Fraktion, Reichweite von oben
HK.ROOF = { stay: { sniper: 1, mg: 1, at: 1, aa: 1 }, cap: 8, reach: 1.25 };
HK.CAP = 50;       // Köpfe je Fraktion
// Spieltempo: 1 wäre Echtzeit der Simulation. Alle Sekundenangaben in der Anzeige rechnen das heraus
HK.TEMPO = .74;
// Anflugwege in Metern: Start außerhalb, Zielstrecke der Hubschrauber (Land, See), Endanflug, Wendepunkt der Jets
HK.WEG = { heli: 430, jet: 480, land: 570, see: 390, v: 44, ip: 285 };
HK.TICK = 1.7;       // Sekunden je Zonenwertung
// Einträge für den Hangar, keine Karten
HK.CVA = ['Atomträger mit Dampfkatapult. Hier starten und landen deine Maschinen.', 'Schwerer Flugdeckkreuzer mit Sprungschanze und großer Insel.', 'Träger mit zwei Inseln und Sprungschanze, Heimat der Harrier.'].map((txt, t) => ({ id: 'cv' + t, t, name: HK.CV.name[t], role: 'C', hp: HK.CV.hp, txt }));
if (typeof module !== 'undefined') module.exports = HK;
