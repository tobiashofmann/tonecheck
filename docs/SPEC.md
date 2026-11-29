# Tone Check – Übergabe-Spezifikation

Standalone-Web-App auf Basis von **Vue 3** und **UI5 Web Components** zum Erzeugen, Aufnehmen und Analysieren von Testtönen. Damit lassen sich Kopfhörer, Lautsprecher und Übertragungsstrecken testen. Die App läuft eigenständig, **nicht** im Fiori Launchpad.

- **Design-Vorlage:** <https://claude.ai/artifact/BKQ4xSYQjShYFZbn3cY2Zz>
  (Arbeitsfläche mit Desktop, Tablet, Smartphone – Hörtest, Smartphone – Aufnahme und Info-Dialog)
- **Theme:** `sap_horizon` (Morning Horizon)
- **Sprachen der Oberfläche:** Englisch (Rückfallsprache), Deutsch, Spanisch, Französisch, Italienisch, Portugiesisch (Portugal) und Portugiesisch (Brasilien). Die Sprache folgt dem Browser (oder `?sap-ui-language=xx`); Zahlen werden im Format dieser Sprache angezeigt. Die Beispiele in dieser Spezifikation sind deutsch.
- **Autor:** Tobias Hofmann · **Lizenz:** ISC · **Repo:** `github.com/tobiashofmann/tonecheck`

> Die Vorlage ist ein HTML/React-Mockup mit Fiori-Optik. Sie wird **nicht 1:1 übernommen**, sondern mit UI5 Web Components und eigenen Web Components nachgebaut (Zuordnung siehe Abschnitt 9). Die Audio-Logik im Quelltext der Desktop-Ansicht ist dagegen lauffähig und kann als Vorlage für die Audio-Klassen dienen.

---

## 1. Aufbau der Oberfläche

### Kopfbereich (immer sichtbar)

- Links: App-Logo (`public/img/icon.svg`, auch Favicon), daneben der Titel **„Tone Check“**. Darunter auf Desktop/Tablet die Unterzeile „Töne erzeugen und testen – für Kopfhörer, Lautsprecher und Übertragungsstrecken“. Auf dem Smartphone nur der Titel.
- Rechts:
  - **Statusanzeige** (Tag/ObjectStatus):
    - `Bereit` (neutral)
    - `Wiedergabe · 440 Hz` (Positive)
    - `Gleitton läuft` (Positive)
    - `Hörtest · 8 kHz` (Positive)
    - `Aufnahme läuft` (Information)
  - **„Alles stoppen“** (Negative), nur sichtbar, solange etwas spielt oder aufnimmt.
  - **Info-Button** (Transparent, Icon `sap-icon://information`, Tooltip/ARIA „Info“), öffnet den Info-Dialog.
- Darunter die Tabs: **Generator · Subwoofer-Test · Hörtest · Aufnahme**. Auf dem Smartphone tragen die Tabs Kurzformen (`tab…Short`, z. B. „Subwoofer“), damit alle vier Tabs in jeder Sprache auf 390 px Breite passen.
- **Ein Tabwechsel stoppt jede laufende Wiedergabe und Aufnahme.**

### Layout

- Inhalt mit maximal 1280 px Breite, zentriert, Innenabstand 2rem (Smartphone 1rem).
- Desktop: zwei Spalten. Links eine breite Hauptspalte (Basis 560 px), rechts eine schmale Spalte (Basis 320 px). Bei wenig Platz brechen sie untereinander um.
- Tablet und Smartphone: eine Spalte.

---

## 2. Tab „Generator“

### Karte „Signal“ (Hauptspalte)

1. **Frequenzanzeige:** großer Wert in 72 Light, z. B. `440` mit Einheit `Hz` bzw. `1,5 kHz` ab 1000 Hz.
   Darunter: `Ton A4 · +0 Cent · Wellenlänge 78 cm`.
   - Notennamen je Sprache (`noteNames` in i18n: deutsch `H`, englisch `B`, es/fr/it/pt Do Re Mi …), Oktavzählung überall wissenschaftlich (A4 = 440 Hz).
   - Wellenlänge = 343 m/s ÷ f, unter 1 m in cm angegeben.
2. **Play-Button** rechts: `Ton abspielen` (Emphasized) bzw. `Stoppen` (Negative).
3. **Wellenform-Vorschau** (SVG): zeigt die gewählte Form. Die Zahl der Perioden steigt mit der Frequenz von 1,5 bis 8, die Amplitude folgt der Lautstärke. Linie blau bei Wiedergabe, sonst grau.
4. **Frequenzregler, logarithmisch, 20 Hz – 20 kHz:**
   - Kopfzeile: Label „Frequenz (logarithmisch):“, rechts `Trennfrequenzen: 40 Hz · 250 Hz · 3 kHz`.
   - **Feine Legende über dem Regler:** nur Text, je ein senkrechter Strich am Bereichsanfang und eine dünne Linie bis zum nächsten Bereich. **Keine Hervorhebung** je nach Frequenz.

     | Bereich | von – bis |
     | --- | --- |
     | Sub-Bass | 20 – 60 Hz |
     | Bass | 60 – 250 Hz |
     | Tiefmitten | 250 – 500 Hz |
     | Mitten | 500 Hz – 2 kHz |
     | Hochmitten | 2 – 4 kHz |
     | Präsenz | 4 – 6 kHz |
     | Brillanz | 6 – 20 kHz |

   - Regler: interner Wert 0…1000. Umrechnung `f = 20 · 1000^(pos/1000)` und zurück `pos = 1000 · log(f/20) / log(1000)`.
   - Skala darunter: 20 · 50 · 100 · 200 · 500 · 1k · 2k · 5k · 10k · 20k.
   - **Grobe Felder unter der Skala:** Breite logarithmisch passend zur Skala. Das Feld, in dem die aktuelle Frequenz liegt, ist **blau gefüllt** (Auswahlfarbe, fette Schrift), die anderen bleiben neutral grau.
     - 3-Wege: `HiFi-Subwoofer` (20 Hz – Subwoofer-Grenze) · `Bass` · `Mitteltöner` · `Hochtöner`
     - 2-Wege: `HiFi-Subwoofer` · `Bass und Mitten` · `Hochtöner`
     - Die Grenzen kommen aus der Karte „Trennfrequenzen“.
   - Erklärsatz darunter (dynamisch), z. B. „Unter 40 Hz geben meist nur HiFi-Subwoofer noch hörbar Pegel ab. Ab 250 Hz übernimmt der Mitteltöner, ab 3 kHz der Hochtöner. Die Trennfrequenzen kannst du unter „Trennfrequenzen“ anpassen.“
5. **Feinschritte:** `−1 Oktave` · `−10 Hz` · `−1 Hz` · Eingabefeld `Hz:` · `+1 Hz` · `+10 Hz` · `+1 Oktave`.
   - Eingabefeld: Komma als Dezimaltrenner. Gültig sind 20–20.000. Bei ungültigem Wert erscheint Value State Error mit „Wert zwischen 20 und 20.000 Hz eingeben.“
   - Rundung: unter 100 Hz auf 0,1 Hz, darüber auf ganze Hz. Werte werden auf 20–20.000 begrenzt.
   - Eine Frequenzänderung während der Wiedergabe gleitet sanft (`setTargetAtTime`, τ = 10 ms).

### Karte „Trennfrequenzen“ (Hauptspalte, unter „Signal“)

- **Bauart:** SegmentedButton `2-Wege` | `3-Wege`, Standard 3-Wege.
- **Felder** (Hz, ganzzahlig):

  | Feld | 3-Wege | 2-Wege | Standard |
  | --- | --- | --- | --- |
  | Subwoofer-Bereich bis: | ✓ | ✓ | 40 |
  | Tieftöner/Mitteltöner: | ✓ | – | 250 |
  | Mitteltöner/Hochtöner: bzw. Tieftöner/Hochtöner: | ✓ | ✓ | 3000 (3-Wege) / 2500 (2-Wege) |

- **Prüfung:** Die Werte müssen streng aufsteigend sein (sub < mid < high), die Untergrenze ist 20, die Obergrenze 19.999. Ein ungültiger Wert bekommt Value State Error mit „Wert zwischen X und Y Hz eingeben.“, und nur gültige Werte werden übernommen.
- Wechsel auf 3-Wege: Liegt der Mitteltöner-Wert nicht zwischen den beiden anderen, werden die Standardwerte gesetzt.
- Button `Standardwerte` (Transparent, Icon refresh) setzt die Standardwerte der aktuellen Bauart.
- Hinweis: „Typische Werte: Subwoofer-Bereich bis 40 Hz, Tief-/Mitteltöner 250–500 Hz, Mittel-/Hochtöner 2,5–3,5 kHz. Die Werte stehen meist im Datenblatt der Box.“ (2-Wege: „… Tief-/Hochtöner 1,5–3 kHz …“)
- **Speichern:** `localStorage` unter dem Key `tg-crossover` als `{ "ways": 3, "xo": { "sub": 40, "mid": 250, "high": 3000 } }`. Beim Start einlesen und prüfen. Zugriffe immer in try/catch.

### Karte „Einstellungen“ (rechte Spalte)

- **Wellenform:** SegmentedButton `Sinus` | `Rechteck` | `Sägezahn` | `Dreieck` (OscillatorNode `sine|square|sawtooth|triangle`). Ein Wechsel wirkt sofort, auch während der Wiedergabe.
- **Lautstärke:** Regler 0–100 %, Standard 30 %.
  Gain = (v/100)² · k mit k = 0,6 (Sinus/Dreieck), 0,45 (Sägezahn), 0,35 (Rechteck). Ein Wechsel gleitet über `setTargetAtTime`, τ = 20 ms.
- **Kanal:** drei gleich breite Felder **Links | Mitte | Rechts**, Standard Mitte.
  - Jedes Feld zeigt eine kleine Grafik: zwei Lautsprecher. Der aktive Lautsprecher ist gefüllt und hat Schallwellen, bei „Mitte“ beide plus ein Punkt in der Mitte.
  - Auswahl: blau hinterlegt, blauer Rand, fette Schrift. ARIA: `aria-pressed`, Labels „Ton nur links“, „Ton auf beiden Seiten, Mitte“, „Ton nur rechts“.
  - Umsetzung: StereoPannerNode −1 / 0 / +1. Ein Wechsel wirkt sofort.
- **Sanft ein- und ausblenden:** Switch, Standard an. An bedeutet 150 ms Rampe beim Start und Stopp, aus 10 ms (gegen Knackser).

### Karte „Schnellwahl“ (rechte Spalte)

- Raster mit 3 Spalten: `50 Hz` · `100 Hz` · `440 Hz` · `1 kHz` · `10 kHz` · `15 kHz`. Der aktuell gesetzte Wert ist Emphasized.
- Hinweis: „440 Hz = Kammerton a¹ · 1 kHz = Referenz für Pegelmessung“

### Warnhinweis (rechte Spalte)

MessageStrip Warning: „Mit geringer Lautstärke beginnen. Hohe Pegel können Gehör und Lautsprecher schädigen.“

---

## 3. Tab „Subwoofer-Test“

### Karte „Tieftontest“

- Kacheln im Raster mit 5 Spalten: **20 · 25 · 31,5 · 40 · 50 · 63 · 80 · 100 · 125 · 160 Hz** (Terzmitten).
- Ein Klick spielt einen Sinus in der Mitte (Pan 0). Ein zweiter Klick auf dieselbe Kachel stoppt. Die aktive Kachel ist blau hinterlegt mit blauem Rand (`aria-pressed`).
- **Gleitton 20–200 Hz:** Text „Steigt in 30 Sekunden an. Achte auf Einbrüche, Dröhnen oder Klappern.“, Button `Gleitton starten` (Emphasized) bzw. `Gleitton stoppen` (Negative).
  - `exponentialRampToValueAtTime(200, t + 30)`
  - Fortschrittsbalken mit der aktuellen Frequenz in der Mitte (Aktualisierung etwa alle 200 ms). Stoppt nach 30 s automatisch.

### Seitenspalte

- Karte „So testest du“ (nummerierte Liste):
  1. Lautstärke am Verstärker niedrig einstellen.
  2. Bei 50 Hz beginnen und langsam nach unten gehen.
  3. Die tiefste Frequenz notieren, die noch sauber klingt.
  4. Mit dem Gleitton Raumresonanzen aufspüren.
- MessageStrip Information: „Unter 30 Hz geben viele Kopfhörer und kleine Lautsprecher kaum noch Pegel ab. Das ist normal.“

---

## 4. Tab „Hörtest“

- Testfrequenzen in fester Reihenfolge: **250 · 500 · 1.000 · 2.000 · 4.000 · 8.000 · 10.000 · 12.000 · 15.000 · 16.000 · 17.000 · 19.000 Hz** (jede Grenze der Altersskala ist eine Testfrequenz).
- **Karte „Hörtest“**, Untertitel `Schritt n von 12` bzw. `Abgeschlossen`:
  - **Ohr:** `Linkes Ohr` | `Rechtes Ohr` (Pan −1 / +1). Ein Wechsel startet den Durchlauf von vorn, behält aber die bisherigen Ergebnisse.
  - Große Frequenzanzeige mit dem Hinweis „Abspielen, hinhören, dann bewerten.“ Am Ende steht „Fertig“ mit „Wechsle das Ohr oder starte den Test neu.“
  - **Fortschritt:** 12 Segmente. Grün für gehört, rot für nicht gehört, blau für den aktuellen Schritt, grau für offen.
  - **Buttons:** `Ton abspielen`/`Stoppen` · `Gehört` (Positive, Icon accept) · `Nicht gehört` (Negative, Icon decline). Eine Bewertung stoppt den Ton und geht weiter.
  - `Test neu starten` (Transparent, Icon refresh) löscht alle Ergebnisse und springt zurück auf links.
  - Ton: Sinus mit der aktuellen Lautstärke aus „Einstellungen“.
- **Karte „Ergebnis“:** Tabelle mit den Spalten Frequenz | Links | Rechts. Status je Zelle: `Gehört` (Positive), `Nicht gehört` (Negative), `Offen` (None). Die aktuelle Zeile ist blau hinterlegt.
  Untertitel: „Höchste gehörte Frequenz: links 15 kHz, rechts –“.
- **Karte „Vergleich mit Altersgruppen“** (unter „Hörtest“), sichtbar sobald ein Ohr vollständig getestet ist:
  - Skala aller Altersgruppen mit typischer oberer Hörgrenze (Richtwerte verbreiteter Hörtests, kein klinischer Normwert):

    | Alter | ab 60 | 50–59 | 40–49 | 30–39 | 25–29 | 20–24 | unter 20 |
    | --- | --- | --- | --- | --- | --- | --- | --- |
    | obere Hörgrenze | 8 kHz | 10 kHz | 12 kHz | 15 kHz | 16 kHz | 17 kHz | 19 kHz |

  - Erreichte Gruppe je Ohr = höchste Gruppe, deren Grenze als „Gehört“ bewertet wurde; hervorgehoben (Auswahlfarbe) mit Markierung „Links“, „Rechts“ oder „Beide Ohren“.
  - Darunter je Ohr: „Linkes Ohr: bis 15 kHz gehört – typisch für 30–39 Jahre.“ bzw. „unterhalb der Skala“, „kein Ton gehört“, „noch nicht vollständig getestet“.
  - Hinweis: Richtwerte, keine medizinische Aussage; abhängig von Kopfhörer, Lautstärke und Umgebung.
  - Desktop/Tablet: waagrechte Skala (aufsteigend nach Frequenz); Smartphone: senkrechte Liste, oben „unter 20“.
- MessageStrip Information: „Dieser Test ersetzt keine ärztliche Hörprüfung. Für verlässliche Werte Kopfhörer in ruhiger Umgebung verwenden.“

---

## 5. Tab „Aufnahme“

### Karte „Aufnahme“

- **Dauer:** SegmentedButton `2 s` | `5 s` | `10 s` | `Unbegrenzt`, Standard 5 s.
  Hinweis darunter: „Stoppt automatisch nach 5 s.“ bzw. „Läuft, bis du die Aufnahme stoppst.“
- **Switch „Testton während der Aufnahme abspielen“**, Standard an. Darunter `Generator: 440 Hz · Sinus · 30 %`.
  Spielt während der Aufnahme den Generator-Ton mit dessen Wellenform, Lautstärke und Kanal ab. Damit lässt sich die ganze Strecke Lautsprecher → Raum → Mikrofon prüfen.
- **Button:** `Aufnahme starten` (Emphasized) · `Aufnahme stoppen` (Negative) · danach `Neu aufnehmen`.
- **Eingangspegel:** Balken für −60 … 0 dBFS mit Skala −60 · −48 · −36 · −24 · −12 · −6 · 0.
  - Farben: über −3 dBFS rot, über −12 dBFS orange, sonst grün.
  - Live während der Aufnahme. Danach steht dort der RMS-Wert der Aufnahme.
  - Umsetzung: `tc-thin-progress` (Farbe nach `valueState` Negative/Critical/Positive).
- **Wellenform:**
  - Während der Aufnahme: Live-Oszilloskop der letzten 2048 Samples, automatisch skaliert. Kopfzeile „Live-Signal (automatisch skaliert):“ mit `1,2 s von 5 s` bzw. `1:05 min · ohne Zeitlimit`.
  - Danach: Hüllkurve der ganzen Aufnahme (600 Spalten Min/Max, auf die Spitze normalisiert), Kopfzeile „Wellenform der Aufnahme (normalisiert):“. Zeitachse 0 s · Mitte · Ende (ab 60 s im Format `m:ss min`).
  - Leerzustand: „Noch keine Aufnahme. Starte eine Aufnahme, um den Ton zu analysieren.“

### Karte „Spektrum“

- SVG-Fläche über **20 Hz – 20 kHz logarithmisch** (gleiche Skala wie der Generator), Höhe 0 … −100 dB mit Rasterlinien alle 20 dB.
- Orange gestrichelte Linie an der erkannten Frequenz. Hinweis darunter: „Gestrichelte Linie = erkannte Grundfrequenz · Raster in 20-dB-Schritten“.
- Leerzustand: „Das Spektrum erscheint nach der Aufnahme.“

### Karte „Analyse“ (rechte Spalte)

- **Erkannte Frequenz:** groß, z. B. `440,2 Hz`, darunter `Ton A4 · +1 Cent`.
- Raster mit 2 Spalten:
  - `Pegel (RMS):` −18,4 dBFS
  - `Spitzenpegel:` −15,3 dBFS
  - `Dauer:` 5 s
  - `Abweichung zu 440 Hz:` +0,2 Hz (Bezug ist die aktuelle Generator-Frequenz)
- **Bewertung** (Tag), in dieser Reihenfolge geprüft:

  | Bedingung | Text | Status |
  | --- | --- | --- |
  | keine Aufnahme | Noch nicht analysiert | None |
  | Spitze > −1 dBFS | Übersteuert | Negative |
  | kein Ton erkannt | Kein Ton erkannt | Critical |
  | RMS < −50 dBFS | Sehr leise | Critical |
  | sonst | Pegel in Ordnung | Positive |

- Button `In Generator übernehmen` setzt die erkannte Frequenz im Generator und wechselt in den Tab Generator. Ohne erkannten Ton ist er deaktiviert.

### Meldungen

- MessageStrip Error bei Fehlern:
  - „Dieser Browser unterstützt keine Mikrofonaufnahme.“
  - „Kein Zugriff auf das Mikrofon. Erlaube den Zugriff im Browser und versuche es erneut.“
  - „Die Aufnahme war zu kurz für eine Analyse.“ (weniger als 4096 Samples)
- MessageStrip Information (immer): „Die Aufnahme braucht Zugriff auf das Mikrofon. Sie wird nur im Browser ausgewertet und nicht gespeichert.“

---

## 6. Info-Dialog

Er öffnet sich über den Info-Button. `ui5-dialog` mit etwa 32rem Breite und maximal 90 % der Fensterhöhe, Inhalt scrollbar.

1. App-Symbol (blaues Quadrat mit weißer Sinuswelle), **Tone Check**, `Version 0.1.0`
2. „Töne erzeugen, aufnehmen und analysieren – zum Testen von Kopfhörern, Lautsprechern und Übertragungsstrecken.“
3. Angaben (Label: Wert):
   - Autor: Tobias Hofmann
   - Version: 0.1.0 (aus `package.json`, beim Build eingesetzt)
   - Homepage: [www.itsfullofstars.de](https://www.itsfullofstars.de)
   - Projektseite: „Funktionen und Screenshots“ (`about/index.html`)
   - Quellcode: `github.com/tobiashofmann/tonecheck`
   - Lizenz: ISC
   - Copyright: © 2026 Tobias Hofmann
4. Kurzfassung: „Nutzung, Änderung und Weitergabe sind frei erlaubt, solange Copyright- und Lizenzhinweis erhalten bleiben. Die Software wird ohne Gewährleistung bereitgestellt.“
5. Aufklappbares Panel „Lizenztext (ISC)“, anfangs zugeklappt, mit dem englischen ISC-Text (identisch mit `LICENSE` im Repo).
6. „Verwendet UI5 Web Components und SAP Theming Base Content (Apache License 2.0) sowie Vue (MIT License).“
7. Button `Schließen` (Emphasized).

Links öffnen sich in einem neuen Tab (`target="_blank"`, `rel="noopener noreferrer"`).

---

## 7. Audio-Engine (Web Audio API)

In eigene Klassen auslagern, z. B. `model/AudioEngine.ts` und `model/Analyzer.ts`, ohne Abhängigkeit zur Oberfläche.

- **Ein** `AudioContext` für die ganze App, erst beim ersten Klick anlegen bzw. mit `resume()` starten (Autoplay-Regeln).
- **Tonerzeugung:** `OscillatorNode → GainNode → StereoPannerNode → destination`. Es spielt immer nur ein Ton: Ein neuer Start stoppt den vorherigen.
- **Stopp:** Gain-Rampe auf 0 (150 ms bzw. 10 ms), danach `osc.stop()`.
- **Aufnahme:**
  - `getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })`
  - `MediaStreamSource → AnalyserNode (fftSize 2048)` für die Live-Anzeige, etwa 20 Bilder/s über `requestAnimationFrame`.
  - Samples sammeln. Die Vorlage nutzt dafür `ScriptProcessorNode(4096)`, der veraltet ist. **In der App ein `AudioWorklet` verwenden.**
  - Beim Stopp alle Tracks beenden (`track.stop()`).
- **Analyse:**
  - RMS und Spitze über die ganze Aufnahme, in dBFS (`20·log10`, Untergrenze 1e-5).
  - FFT: N = größte Zweierpotenz ≤ min(Länge, 32768), Ausschnitt aus der Mitte der Aufnahme, Hann-Fenster, Betrag normiert auf N/4, in dB.
  - Grundfrequenz: Maximum zwischen 20 Hz und 20 kHz, parabolische Interpolation über die Nachbar-Bins. „Ton erkannt“, wenn der Peak über −70 dB liegt und ein echtes Maximum innerhalb des Suchbereichs ist. Liegt das Maximum am Rand und steigt das Spektrum darüber hinaus weiter an (Inhalt unter 20 Hz oder über 20 kHz), gilt „Kein Ton erkannt“; interpoliert wird dann nicht.
  - Spektrum-Grafik: 150 logarithmische Bänder, je Band der maximale Wert.
  - Ton und Cent: `n = 12·log2(f/440) + 69`. Notennamen aus i18n (`noteNames`, Deutsch: C, C♯, D, D♯, E, F, F♯, G, G♯, A, A♯, H), Einheit `centUnit`.
- **Unbegrenzte Aufnahme:** etwa 11 MB pro Minute bei 48 kHz Mono. Empfehlung: einen Ringpuffer der letzten 60 s halten und Pegel sowie Frequenz zusätzlich laufend messen.

---

## 8. Technik und Projektstruktur

```
<repo>/
├─ index.html                 # Einstieg für Vite
├─ public/img/icon.svg
├─ public/about/             # Projektseite (eine Seite, Englisch, ohne JavaScript) mit Screenshots
│                             #   qa/: Übersicht „Code QA“; Berichte kommen beim Build dazu
├─ src/
│  ├─ main.ts, app.ts, ui5.ts # Start, Zugriff auf den Zustand, Importe der UI5 Web Components
│  ├─ App.vue                 # Kopfbereich + ui5-tabcontainer
│  ├─ views/                  # GeneratorView, SubwooferView, HearingTestView, RecordingView
│  ├─ components/             # AppCard, InfoDialog
│  ├─ elements/               # eigene Web Components: tc-wave-preview, tc-band-legend, tc-driver-bands,
│  │                          #   tc-channel-picker, tc-axis-ticks, tc-step-indicator, tc-age-scale,
│  │                          #   tc-waveform, tc-spectrum, tc-frequency-slider, tc-thin-progress
│  ├─ model/                  # AppState, AudioEngine, Analyzer, CrossoverStore, formatter, RecorderWorklet
│  ├─ i18n/                   # i18n.properties (Englisch), i18n_de, _es, _fr, _it, _pt, _pt_BR
│  └─ styles.css
├─ scripts/screenshots.mjs    # Screenshots der Projektseite (npm run screenshots)
├─ scripts/qa-site.mjs        # Berichte nach dist/about/qa/ (npm run qa)
├─ scripts/clean.mjs          # erzeugte Artefakte entfernen (npm run clean)
├─ allurerc.mjs               # Allure-Report ohne Tracking
├─ vite.config.ts, tsconfig.json
├─ package.json               # license: "ISC", scripts: start, build, preview, clean, screenshots, test, typecheck, lint, sbom, ctrf, allure, qa
├─ LICENSE                    # ISC, © 2026 Tobias Hofmann
└─ CLAUDE.md                  # Verweis auf diese Spezifikation
```

- Quellcode in **TypeScript**, Vue-Komponenten mit `<script setup lang="ts">`.
- Zustand in `AppState`; das abgeleitete View-Model liegt in einem Vue-`shallowRef` (`view`). Die Views und Grafiken binden daran.
- Formatter für Hz/kHz und dBFS im Zahlenformat der Oberflächensprache (`−` als Minuszeichen).
- Die App ist eigenständig: keine Zugriffe auf ein CDN.
- Schrift: System- und Browserschriften (`system-ui` …), keine eigene Schriftdatei.
- Die App braucht **HTTPS** (bzw. `localhost`), sonst gibt es kein Mikrofon.

---

## 9. Zuordnung Vorlage → Web Components

| Element in der Vorlage | Umsetzung |
| --- | --- |
| Kopfbereich mit Titel, Status und Buttons | eigenes Layout; Status als `ui5-tag` |
| Tabs | `ui5-tabcontainer` (nur Text) |
| Karten | `ui5-card` mit `ui5-card-header` (Titel, Untertitel, Icon) |
| Wellenform, Spektrum, Legende, Felder, Kanalwahl | eigene Web Components (`UI5Element`, SVG) |
| Frequenzregler | `tc-frequency-slider` (erweitert `ui5-slider`; min 0, max 1000, `aria-valuetext` in Hz) |
| Hz-Eingaben | `ui5-input type="Number"` mit `valueState` |
| Wellenform, Bauart, Dauer, Ohr | `ui5-segmented-button` |
| Lautstärke | `ui5-slider` 0–100 |
| Ein-/Ausblenden, Testton | `ui5-switch` |
| Schnellwahl, Feinschritte | `ui5-button` |
| Subwoofer-Kacheln | `ui5-toggle-button` (eigenes CSS) |
| Pegel, Gleitton-Fortschritt | `tc-thin-progress` (erweitert `ui5-progress-indicator`) |
| Ergebnis-Tabelle | `ui5-table` mit `ui5-tag` |
| Hinweise | `ui5-message-strip` |
| Info-Dialog, Lizenztext | `ui5-dialog`, `ui5-panel` |
| Layout zweispaltig | CSS Flexbox mit Umbruch |

---

## 10. Abnahmekriterien (Auszug)

- [ ] 440 Hz Sinus spielt hörbar sauber und ohne Knacksen beim Start und Stopp (mit eingeschaltetem Ein-/Ausblenden).
- [ ] Der Regler deckt 20 Hz – 20 kHz logarithmisch ab. Eingabefeld, Feinschritte und Schnellwahl bleiben synchron.
- [ ] Links und Rechts sind hörbar nur auf einer Seite, auch bei laufender Wiedergabe umschaltbar.
- [ ] Die Trennfrequenzen sind nach einem Neuladen noch da. Ungültige Eingaben werden markiert und nicht übernommen.
- [ ] Die groben Felder folgen den Trennfrequenzen, die feine Legende bleibt fest.
- [ ] Der Gleitton läuft in 30 s von 20 auf 200 Hz und stoppt automatisch.
- [ ] Im Hörtest bleiben die Ergebnisse je Ohr beim Ohrwechsel erhalten.
- [ ] Eine Aufnahme eines 440-Hz-Testtons über Lautsprecher und Mikrofon ergibt 440 Hz ± 1 Hz.
- [ ] Bei verweigertem Mikrofon erscheint die Fehlermeldung, und die App läuft weiter.
- [ ] Ein Tabwechsel und „Alles stoppen“ beenden jede Wiedergabe und Aufnahme.
- [ ] Desktop, Tablet und Smartphone (ab 360 px) ohne waagrechtes Scrollen.
- [ ] Alle Controls sind per Tastatur bedienbar und mit Screenreader-Labels versehen.
