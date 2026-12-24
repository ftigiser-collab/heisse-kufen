# Heiße Kufen

3D-Autobattler fürs Handy, Ableger des Hubschrauberspiels Kufenkuss. Du wählst Maschine, Ladung und Landezone, den Rest macht die Truppe. Drei Fraktionen kämpfen gleichzeitig um eine Control Zone mit wandernder Hot Zone.

**Spielen:** https://ftigiser-collab.github.io/heisse-kufen/ (sobald GitHub Pages aktiv ist). Installierbar und offline spielbar.

## Einsatzarten
- **Zone halten:** drei Fraktionen, eine Control Zone mit wandernder Hot Zone.
- **Evakuierung:** eingeschlossene Trupps herausfliegen, dafür in ihrer Nähe landen.
- **Konvoi schützen:** fünf Lkw müssen quer über die Karte, drei müssen ankommen.
- **Stellung halten:** Angriffswellen abwehren, bis die Zeit um ist.
- **Träger versenken** (Seekarten): den gegnerischen Flugzeugträger versenken, bevor der eigene sinkt.

**Feldzug:** acht Etappen mit je zwei Einsätzen zur Wahl. Crews sammeln Erfahrung, Abschüsse kosten Reserven, nach jedem Sieg gibt es eine Belohnung. Der Stand liegt nur auf dem Gerät.

**Geschwader:** Standard ist die ganze Flotte. Wer mag, wählt vor dem Start Maschinen ab; im Zonengefecht bekommen die Gegner dann weniger Geld.

**Neue Einheiten auf Probe** (Marke „neu“, alle Werte in `neu.js`):
| Bereich | Einheit | Besonderheit |
|---|---|---|
| Transport | Lastdrohne (K-MAX, Termit, Kolibri) | bringt Geschützturm, Raketenturm oder Nachschub |
| Kampf | Tarnhubschrauber (Comanche, Geist, Kauz) | Flugabwehr erfasst ihn erst auf halbe Entfernung |
| Jets | Störjet (Growler, Fencer-F, ECR) | gegnerische Flugabwehr in seinem Kreis ist blind |
| Marine | Brander | drei unbemannte Sprengboote gegen Schiffe |
| Basis | Werfer | Raketensalve auf den größten Pulk |

**Licht und Wetter:** Tag, Abend, Nacht, Regen, Sturm. Nacht und Wetter verkürzen Sicht und Reichweite der Flugabwehr, Bomben streuen stärker.

## Spielprinzip
- **Punkte:** Wer die meisten Leute in der Zone hat, bekommt Punkte. In der orangen Hot Zone zählt jeder doppelt. Ziel 60, 100 oder 150 Punkte.
- **Anlanden:** Soldaten kommen nur aus der Luft: landen, abseilen, Fallschirm. Fahrzeuge per Außenlast, Frachtraum oder Luftkissenboot.
- **Anflugwege:** Die Maschinen kommen von weit draußen, fliegen einen Bogen über die Flanke und wählen den Weg mit der wenigsten Flugabwehr. Die Lagekarte zeigt die geplante Route.
- **Hochhäuser** (Großstadt, Skyline): Dächer mit Ring sind Landeplätze. Scharfschützen, MG, Panzer- und Flugabwehr bleiben oben, der Rest geht durchs Treppenhaus nach unten.
- **Marine** (Insel, Golf, Eismeer, Skyline): Flugzeugträger mit sichtbaren Schäden, Zerstörer, Schnellboote, U-Boote, Marschflugkörper. Bohrinseln bringen Geld.
- **Spezialwaffen:** Bomber, Warthog, Schiffsartillerie, Marschflugkörper und U-Boote kosten eine Freigabe, Spectre zwei. Alle 100 Sekunden kommt eine neue, höchstens zwei auf Vorrat, für alle Fraktionen gleich. Abschüsse damit bringen das halbe Geld.
- **FOB:** Im Reiter „Basis“ setzt du eine vorgeschobene Basis. Ein schwerer Hubschrauber bringt Container und Bautrupp. Module: Mörser, Werfer, Flak, Drohne, Helipad. Zwei passen in Stufe 1, vier nach dem Ausbau, jedes hat eine zweite Stufe. Vom Helipad starten eigene Hubschrauber mit kurzem Weg und schneller Wartung. Die Gegner bauen ebenfalls. Verlegen bringt 40 % der Kosten zurück.
- **Lagekarte:** ganz herauszoomen. Truppen, Fluggerät, Schiffe und Flugabwehr erscheinen als Symbole.
- **Pause:** Das Gefecht hält an, umsehen und neue Aufträge erteilen geht weiter.

**Einstellungen** (Taste oben rechts im Menü): Ton, englische Funkstimmen (Stimme des Geräts, Untertitel deutsch), Grafikstufe, 30 Bilder pro Sekunde zum Akkuschonen, dazu die aktuelle Bildrate.

## Bedienung
| | Handy | PC |
|---|---|---|
| Karte schieben, zoomen, drehen | ein Finger, zwei Finger | ziehen, Mausrad |
| Einsatz | Maschine antippen, dann Ziel antippen, oder Karte direkt aufs Ziel ziehen | ebenso |
| Lagekarte | ganz herauszoomen, Antippen führt zurück | ebenso oder M |
| Pause | Taste neben dem Tempo | Leertaste |
| Menü | Taste oben rechts | Esc |

## Aufbau
Reines HTML und JavaScript ohne Build-Schritt.

| Datei | Inhalt |
|---|---|
| `data.js` | Fraktionen, Waffen, Einheiten, Maschinen, Karten, Spieltempo (`HK.TEMPO`), Freigaben für Spezialwaffen (`HK.FS`), Länge der Anflugwege (`HK.WEG`) |
| `map.js` | Kartengenerator: Gelände, Flüsse, Inseln, Stadt |
| `einsatz.js` | Einsatzarten (`HK.MODES`), Wetterregeln (`HK.WET`), Geschwader-Vorschläge |
| `fob.js` | FOB: Module (`HK.BAU`), Bau, Drohne, Helipad, Computergegner |
| `neu.js` | neue Einheiten auf Probe |
| `funk.js` | englische Funksprüche zu den deutschen Meldungen |
| `sim.js` | Regeln, Flugverhalten, Gefecht, Computergegner; läuft auch ohne Grafik |
| `feldzug.js` | Feldzug: Etappen, Crews, Reserven, Belohnungen |
| `models.js` | alle 3D-Modelle, vollständig im Code erzeugt |
| `view.js` | Darstellung, Effekte, Kamera, Ton |
| `karte.js` | Lagekarte mit Symbolen |
| `ui.js` | Menü, Bedienung, Hangar |
| `sw.js` | Offline-Cache; **`VERSION` bei jedem Update ändern**, sonst bleiben Geräte auf dem alten Stand |

Automatische Testgefechte: `node test/gefechte.js 12` oder für eine Karte `node test/gefechte.js 12 stadt`. Die anderen Einsatzarten prüft `node test/einsaetze.js 6`, optional mit Art und Wetter: `node test/einsaetze.js 6 konvoi nacht`.

Verwendet: [three.js](https://threejs.org) r159 (MIT), Schriften B612 und Saira Condensed (SIL Open Font License).
