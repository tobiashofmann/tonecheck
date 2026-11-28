# Tone Check

Standalone OpenUI5-App (kein Fiori Launchpad) zum Testen von Kopfhörern,
Lautsprechern und Übertragungsstrecken.

## Design

- SPEC: ./docs/SPEC.md
- Vorlage: <https://claude.ai/artifact/BKQ4xSYQjShYFZbn3cY2Zz>
- Theme: sap_horizon. Die Vorlage ist ein HTML-Mockup, in echte UI5-Controls
  übersetzen (sap.m.IconTabBar, SegmentedButton, Slider, Dialog, MessageStrip …).
- Ansichten: Desktop, Tablet, Smartphone (responsiv).

## Funktionen

- Generator: 20 Hz–20 kHz (logarithmisch), Wellenform, Lautstärke, Kanal L/Mitte/R
- HiFi-Einordnung: feine Legende + grobe Felder; Trennfrequenzen 2-/3-Wege,
  vom Anwender einstellbar, in localStorage gespeichert
- Subwoofer-Test (Einzeltöne, Gleitton 20–200 Hz), Hörtest (L/R)
- Aufnahme: Mikrofon, Dauer 2/5/10 s oder unbegrenzt, Analyse von
  Frequenz, RMS und Spitze, Wellenform und Spektrum
- Audio über die Web Audio API

## Info

Autor: Tobias Hofmann · Lizenz: ISC · Repo: github.com/tobiashofmann/tonecheck

## Entwicklung

- Sprache im Code: Englisch – Bezeichner (Variablen, Methoden, Klassen, Dateinamen), Kommentare,
  TSDoc und Kommentare in CSS, XML, YAML und i18n-Dateien. Deutsch nur in den Texten von `i18n_de.properties`.
- Commit-Nachrichten auf Englisch.
- TypeScript (kein JavaScript in `webapp/`): ES-Module und ES-Klassen, Typen aus
  `@openui5/types`. `ui5-tooling-transpile` übersetzt beim `npm start` (Middleware)
  und beim Build (Task) nach UI5-AMD; `.ts`-Dateien landen nicht in `dist/`.
- `npm install`, dann `npm start` (UI5 Tooling, http://localhost:8080/index.html)
- OpenUI5 kommt als npm-Abhängigkeit (`dependencies`: `@openui5/*` 1.154.0, exakt gepinnt; kein
  `framework`-Abschnitt in ui5.yaml). Neue UI5-Bibliothek → in `dependencies` aufnehmen.
- Build: `ui5 build self-contained --all` – eigenständige App inkl. aller UI5-Bibliotheken in `dist/`
  (läuft ohne CDN). `--exclude-task=minify`: keine `-dbg`- und `.map`-Dateien, dafür unminifizierter Code;
  `--include-task=generateVersionInfo` erzeugt `resources/sap-ui-version.json`.
- `npm run sbom` → `sbom.cdx.json` (CycloneDX, nur Produktionsabhängigkeiten = OpenUI5-Bibliotheken; nicht eingecheckt)
- `npm run typecheck` → Interface-Generator + `tsc` (muss fehlerfrei bleiben),
  `npm run build` → `dist/`, `npm run lint` → UI5 Linter (muss ohne Befund bleiben)
- Jede Klasse trägt `@namespace de.itsfullofstars.tonecheck…` im JSDoc (bestimmt den UI5-Klassennamen
  für `controllerName` und `xmlns:tg`). Module mit genau einem `export default`
  (zusätzlich nur `export type`/`interface`).
- Eigene Controls (`control/*.ts`): Getter/Setter/Events kommen aus den generierten
  `*.gen.d.ts` (`npm run gen`, eingecheckt; nach Änderungen an `metadata` neu erzeugen).
  Konstruktor-Signaturen mit `$…Settings` beibehalten.
- Zustand und Logik: `webapp/model/AppState.ts` (JSONModel "app", OneWay-Bindings;
  Controller rufen nur Methoden von AppState auf)
- Audio ohne UI5-Abhängigkeit: `model/AudioEngine.ts`, `model/Analyzer.ts`,
  Aufnahme über `model/RecorderWorklet.ts` (AudioWorklet: kein `import`/`export`,
  sonst wird es in sap.ui.define verpackt; eigene Typprüfung über `tsconfig.worklet.json`)
- Typen für Module ohne `@openui5/types`-Deklaration: `types/*.d.ts`
- Namespace der App: `de.itsfullofstars.tonecheck` (manifest `sap.app.id`, Pfade `de/itsfullofstars/tonecheck/…`)
- TSDoc: jede Klasse, Methode, Funktion, jeder Typ und jedes Modul (`@packageDocumentation`) ist dokumentiert
  (Englisch, `@param name - …`, `@returns …`). `npm run docs:check` prüft das (TypeDoc, Warnungen = Fehler);
  `npm run docs` erzeugt die HTML-Doku in `docs/api/` (nicht eingecheckt). Die UI5-Angabe `@namespace`
  wird in der Doku ausgeblendet; Links auf Default-Exporte: `{@link model/AppState!AppState | AppState}`.
- Sprachen: en (`i18n.properties`, Rückfallsprache), de, es, fr, it, pt, pt_BR – Texte nur in
  `webapp/i18n/`, alle Dateien mit denselben Schlüsseln (neue Schlüssel in jeder Sprache anlegen).
  Kein gerades Apostroph `'` in Texten (MessageFormat), stattdessen `’`. Sprache folgt dem Browser,
  Test mit `?sap-ui-language=fr`; Zahlenformat über `formatter.configure()` (Component).

## Veröffentlichung

- GitHub Pages: https://tobiashofmann.github.io/tonecheck/
- `.github/workflows/pages.yml` baut und veröffentlicht bei jedem veröffentlichten
  GitHub-Release (auch manuell über „Run workflow“). Die Version kommt aus dem
  Release-Tag (`v0.2.0` → `0.2.0`) und landet in `package.json` und `manifest.json`
  (Info-Dialog) – nur im Build, nicht im Repo.
- Einmalig: Settings › Pages › Source = „GitHub Actions“.
