// Heiße Kufen — Funkverkehr: aus der deutschen Meldung im Bild wird ein englischer Funkspruch für die Stimme
'use strict';
if (typeof require !== 'undefined' && typeof HK === 'undefined') globalThis.HK = require('./data.js');
{
const NAME = { 'Sanitäts-Hip': 'Medic Hip', 'Zerstörer': 'Destroyer', 'Kreuzer': 'Cruiser', 'Fregatte': 'Frigate', 'U-Boot': 'Submarine', 'S-Boote': 'Patrol boats', 'FOB': 'Heavy lift', 'Polarstern': 'Home carrier', 'Admiral Orlow': 'Home carrier', 'Falkenhorst': 'Home carrier', 'BO 105': 'B O one oh five', 'NH90': 'N H ninety', 'LCAC': 'Hovercraft', 'NSM': 'Strike missile', 'Kalibr': 'Cruise missile', 'Tomahawk': 'Tomahawk' };
const TEAM = { Nordstern: 'North Star', Karsk: 'Karsk', Falkenried: 'Falkenried' }, CALL = { Polar: 'Polar', Wolga: 'Volga', Falke: 'Kestrel' }, MOD = { 'Mörser': 'mortar', 'Flak': 'triple A', 'Drohne': 'drone', 'Drohnenstation': 'drone station', 'Helipad': 'helipad' };
MOD.Werfer = 'rocket battery'; Object.assign(NAME, { ECR: 'E C R', 'K-MAX': 'K max', Geist: 'Ghost', Kauz: 'Owl', Kolibri: 'Hummingbird', Brander: 'Sea drones' }); const n = s => NAME[s] || s, pick = L => L[Math.floor(Math.random() * L.length)];
// Muster, dann mögliche Sprüche. $1 ist der übersetzte Name, $2 der Rest
const X = [
  [/^(Polar|Wolga|Falke) (\d+), (.+): im Anflug\.$/, m => pick([`${CALL[m[1]]} ${m[2]}, ${n(m[3])}, inbound.`, `${CALL[m[1]]} ${m[2]}, inbound to target.`, `Command, ${CALL[m[1]]} ${m[2]}, on our way.`])],
  [/^(Polar|Wolga|Falke) (\d+), (.+): lässt an\.$/, m => pick([`${CALL[m[1]]} ${m[2]}, spinning up.`, `${CALL[m[1]]} ${m[2]}, ${n(m[3])}, engines running.`])],
  [/^(Polar|Wolga|Falke) (\d+), (.+): rollt zum Start\.$/, m => pick([`${CALL[m[1]]} ${m[2]}, taxiing for launch.`, `${CALL[m[1]]} ${m[2]}, ready for the cat.`])],
  [/^(.+): gelandet, Verwundete zu uns!$/, m => pick([`${n(m[1])}, on the ground. Get the wounded to us!`, `Medevac is down. Bring them in!`])],
  [/^(.+): steht auf dem Dach, alle raus!$/, m => pick([`${n(m[1])}, on the rooftop. Go, go, go!`, `On the roof. Everybody out!`])],
  [/^(.+): (Kufen|Räder) am Boden, alle raus!$/, m => pick([`${m[2] === 'Kufen' ? 'Skids' : 'Wheels'} down. Go, go, go!`, `${n(m[1])}, touchdown. Everybody out!`, `We're on the deck. Move, move!`])],
  [/^(.+): Seile raus!$/, m => pick([`Ropes out. Go, go, go!`, `${n(m[1])}, in the hover. Fast rope, now!`])],
  [/^(.+): J-Hook, festhalten!$/, m => pick([`J hook, hold on!`, `Hooking in hot. Hang on!`])],
  [/^(.+): Truppe ist raus, wir heben ab\.$/, m => pick([`Troops away. ${n(m[1])}, lifting.`, `${n(m[1])}, we're empty. Pulling out.`])],
  [/^(.+): Alle rein, wir nehmen (\d+) mit!$/, m => `Get in! We can take ${m[2]}!`],
  [/^(.+): (\d+) (Leute|Verwundete) an Bord\.$/, m => pick([`${n(m[1])}, ${m[2]} on board. Lifting.`, `${m[2]} souls on board. We're out of here.`])],
  [/^(.+): Niemand mehr hier, wir fliegen\.$/, m => `${n(m[1])}, nobody left. We're leaving.`],
  [/^(.+): Last ist unten, Haken frei\.$/, m => `Load is down. Hook is clear.`],
  [/^(.+): Grünes Licht, raus mit euch!$/, m => `Green light! Go, go, go!`],
  [/^(.+): schwer getroffen, drehen ab!$/, m => pick([`${n(m[1])}, we're hit bad. Breaking off!`, `Taking heavy damage. R T B.`])],
  [/^(.+): Munition leer, Rückflug\.$/, m => pick([`${n(m[1])}, Winchester. Returning to base.`, `Out of ammo. R T B.`])],
  [/^(.+): Mayday, wir gehen runter!$/, m => pick([`Mayday, mayday! ${n(m[1])} is going down!`, `Mayday, mayday! We're going down!`])],
  [/^(.+) abgeschossen!$/, m => pick([`Splash one!`, `Good kill. ${n(m[1])} is down.`])],
  [/^(.+) ist in der Luft\.$/, m => pick([`${n(m[1])} is airborne.`, `${n(m[1])}, wheels up.`])],
  [/^(.+): Fangseil gegriffen, willkommen zurück\.$/, m => pick([`Good trap. Welcome home, ${n(m[1])}.`, `Three wire. Nice landing.`])],
  [/^(.+): zurück an der FOB\.$/, m => pick([`${n(m[1])}, back at the F O B.`, `${n(m[1])}, on the pad. Rearming.`])],
  [/^(.+): zurück auf der (.+)\.$/, m => pick([`${n(m[1])}, back on deck.`, `${n(m[1])}, home again. Shutting down.`])],
  [/^(.+): am Strand, Rampe runter!$/, m => `On the beach. Ramp down!`],
  [/^(.+): Fahrzeuge sind an Land\.$/, m => `Vehicles are ashore.`],
  [/^(.+) ist gesunken!$/, m => `We lost the hovercraft!`],
  [/^(.+): (\d+ Boote|ein Boot) zu Wasser\.$/, m => `Patrol boats in the water.`],
  [/^(.+): Feuerauftrag angenommen, zehn Granaten\.$/, m => pick([`Fire mission received. Ten rounds, on the way.`, `Shot, over. Ten rounds inbound.`])],
  [/^(.+): gehen auf Sehrohrtiefe\.$/, m => `Coming to periscope depth.`],
  [/^(.+) ist gestartet\.$/, m => pick([`Missile away.`, `Bird away. Good launch.`])],
  [/Flugdeck getroffen! (\d+) Sekunden/, m => `Flight deck is hit! No flight ops for ${m[1]} seconds.`],
  [/^Volltreffer! Flugdeck von (.+) fällt aus\.$/, m => `Direct hit! Their flight deck is out of action.`],
  [/Flugdeck wieder klar\.$/, m => `Flight deck is clear. Resume flight ops.`],
  [/^(.+) von (.+) außer Gefecht!$/, m => `Enemy escort is out of action!`],
  [/^(.+) außer Gefecht!$/, m => `Our escort is out of action!`],
  [/^(.+) ist repariert\.$/, m => `Escort is back in the fight.`],
  [/^Der Träger von (.+) sinkt!$/, m => `Enemy carrier is going down! I say again, enemy carrier is sinking!`],
  [/^(.+) sinkt!$/, m => `All hands, abandon ship! We are going down!`],
  [/^Achtung, Angriffswelle!$/, m => pick([`Heads up, enemy wave incoming!`, `Contact! Large force, coming in hot!`])],
  [/^Konvoi sitzt fest!/, m => `Convoy is stuck! Clear the road!`],
  [/^Weg ist frei/, m => `Road is clear. Convoy is rolling.`],
  [/^Lkw ist durch, (\d) von 5\.$/, m => `Truck is through. That's ${m[1]} of five.`],
  [/^Hier eingeschlossener Trupp/, m => `Any station, this is a trapped squad. Get us out of here!`],
  [/^Nächster Trupp meldet sich/, m => `Another squad on the net. We need extraction, now!`],
  [/^Zu spät, der Trupp/, m => `Too late. The squad is moving out on foot.`],
  [/^Keine Reserve mehr: (.+) fällt/, m => `No spare airframes. ${n(m[1])} is out for this mission.`],
  [/^Container steht/, m => pick([`Container is down. Setting up the F O B.`, `Engineers on site. Building the F O B.`])],
  [/^FOB steht\./, m => `F O B is up and running.`],
  [/^FOB ist ausgebaut/, m => `F O B upgrade complete.`],
  [/^Pioniere verstärken/, m => `Engineers are reinforcing the F O B.`],
  [/^Pioniere bauen: (.+?)(, Stufe 2)?\.$/, m => `Engineers ${m[2] ? 'upgrading' : 'building'} the ${MOD[m[1]] || 'module'}.`],
  [/^(.+): Störsender an/, m => pick([`Music on. Their radar is blind.`, `${n(m[1])}, jamming now. You are clear to go in.`])],
  [/^(.+): drei Sprengboote zu Wasser/, m => pick([`Sea drones in the water. Going in fast.`, `Three sea drones away.`])],
  [/^Werfer: Salve/, m => pick([`Rockets away!`, `Rocket battery firing. Danger close.`])],
  [/^(Mörser|Werfer|Flak|Drohnenstation|Helipad) ist einsatzbereit\.$/, m => ({ 'Mörser': 'Mortar is up. Ready for fire missions.', Werfer: 'Rocket battery is up. Ready to fire.', Flak: 'Triple A is online. Skies are covered.', Drohnenstation: 'Drone is up. Eyes on target.', Helipad: 'Helipad is open.' })[m[1]]],
  [/^(.+) an der FOB verloren!$/, m => `We lost the ${MOD[m[1]] || 'module'}!`],
  [/^FOB zerstört! Wir/, m => `F O B is overrun! We lost the base!`],
  [/^FOB von (.+) zerstört!$/, m => `Enemy F O B destroyed. Good effect on target.`],
  [/^FOB abgebaut/, m => `Packing up the F O B. We are moving.`],
  [/^Drohne abgeschossen/, m => `We lost the drone. Launching a new one.`],
  [/^Funkprobe/, m => `Radio check. Lima Charlie, how me?`]
];
HK.funkEn = t => { for (const [r, f] of X) { const m = r.exec(t); if (m) return f(m) } return null };
// Welche Rolle spricht: gleiche Maschine, gleiche Stimme
HK.funkWho = t => { const s = t.split(/[:,]/)[0]; let h = 0; for (const c of s) h = h * 31 + c.charCodeAt(0) | 0; return Math.abs(h) };
}
if (typeof module !== 'undefined') module.exports = HK;
