# Tone Check

Standalone-App mit Vue 3 und UI5 Web Components (kein Fiori Launchpad) zum Testen von
Kopfhörern, Lautsprechern und Übertragungsstrecken.

## Design

- SPEC: ./docs/SPEC.md
- Vorlage: <https://claude.ai/artifact/BKQ4xSYQjShYFZbn3cY2Zz>
- Theme: sap_horizon. Die Vorlage ist ein HTML-Mockup, mit UI5 Web Components
  übersetzen (ui5-tabcontainer, ui5-segmented-button, ui5-slider, ui5-dialog, ui5-message-strip …).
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
- Jede Quellcodedatei (`src/`, `public/`, `index.html`, Konfigurationen in JS/TS, SVG, Workflows) beginnt mit
  `SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann` und `SPDX-License-Identifier: ISC` als Kommentar
  (JSON-Dateien ausgenommen, sie erlauben keine Kommentare). Das gilt auch für `scripts/`.
- TypeScript (kein JavaScript in `src/`), Vue 3 (`<script setup lang="ts">`), Vite.
- `npm install`, dann `npm start` (Vite, http://localhost:8080), `npm run preview` zeigt den Build
- `npm run clean` entfernt alle erzeugten Artefakte (`dist/`, `coverage/`, `reports/`, `docs/api/`,
  `sbom.cdx.json`; nicht `node_modules/`). Neues Artefakt → in `scripts/clean.mjs` und `.gitignore` eintragen.
- `npm run typecheck` → `vue-tsc` + Worklet-Prüfung (muss fehlerfrei bleiben), `npm run lint` → ESLint
  (muss ohne Befund bleiben, Warnungen zählen als Fehler), `npm run build` → `dist/` (relative Pfade, `base: './'`)
- Unit-Tests: `npm test` (Vitest mit Coverage, Report in `coverage/`), `npm run test:watch` beim Entwickeln.
  Alle Tests müssen bestehen, Mindest-Coverage 70 % (Statements, Branches, Funktionen, Zeilen; Schwellen in
  `vite.config.ts`). Tests liegen neben dem Code (`src/**/*.test.ts`) und decken nur Logik ab:
  `model/` (ohne `RecorderWorklet.ts`) und `i18n/index.ts`; keine Tests für Views, Komponenten, Web Components
  und Einstiegsdateien. Neue Logikdatei → in `test.coverage.include` (`vite.config.ts`) eintragen.
- CI (`pages.yml`): `typecheck`, `docs:check`, `lint` und `test` müssen bestehen, sonst gibt es keinen Build;
  nach dem Build ergänzt `npm run qa` die Berichte.
- `typescript` bleibt bei `^6` (TypeDoc unterstützt TypeScript 7 noch nicht)
- Struktur: `src/main.ts` (Start), `src/App.vue`, `src/views/` (4 Tabs), `src/components/`,
  `src/elements/` (eigene Web Components), `src/model/`, `src/i18n/`, `public/`
- UI5 Web Components und Icons **einzeln** in `src/ui5.ts` importieren (nur das landet im Build).
  Fehlender Import → Element bleibt leer, ohne Fehlermeldung.
- Eigene Web Components (`src/elements/`, Präfix `tc-`): `UI5Element` mit `@customElement`, `@property`,
  JSX-Template, Styles im Shadow Root (`*.css?inline`; globale Regeln aus `styles.css` greifen dort nicht).
  In `elements/index.ts` registrieren. `tc-frequency-slider` und `tc-thin-progress` erweitern UI5-Komponenten.
  `tsconfig.json`: `experimentalDecorators`, `useDefineForClassFields: false`.
- Zustand und Logik: `src/model/AppState.ts` – hält den Rohzustand, `view` (shallowRef) ist das abgeleitete
  View-Model; Views lesen nur und rufen nur Methoden von AppState auf (Datenfluss in eine Richtung)
- Audio ohne UI-Abhängigkeit: `model/AudioEngine.ts`, `model/Analyzer.ts`, Aufnahme über
  `model/RecorderWorklet.ts` (AudioWorklet, Import als `?worker&url`; eigene Typprüfung `tsconfig.worklet.json`)
- Standalone: keine CDN-Zugriffe.
- Schrift: nur System- und Browserschriften (`--sap*FontFamily` in `styles.css`), nie die SAP-Schrift „72“.
  `setDefaultFontLoading(false)` in `main.ts` muss bleiben, sonst lädt UI5 „72“ vom CDN. Das Theme steuert
  Schriftstärken über Familiennamen; neue UI5-Komponenten mit fetter Schrift brauchen dort ein `font-weight`.
- Wo UI5 nur interne CSS-Variablen (`--_ui5_…`) anbietet, sind sie in `styles.css` kommentiert; bei
  UI5-Updates Optik prüfen.
- `npm run sbom` → `sbom.cdx.json` (CycloneDX, nur Produktionsabhängigkeiten; nicht eingecheckt)
- TSDoc: jede Klasse, Methode, Funktion, jeder Typ und jedes Modul (`@packageDocumentation`) ist dokumentiert
  (Englisch, `@param name - …`, `@returns …`). `npm run docs:check` prüft die `.ts`/`.tsx`-Dateien
  (TypeDoc, Warnungen = Fehler); `.vue`-Dateien prüft es nicht, dort trotzdem dokumentieren.
  `npm run docs` erzeugt die HTML-Doku in `docs/api/` (nicht eingecheckt).
- Sprachen: en (`i18n.properties`, Rückfallsprache), de, es, fr, it, pt, pt_BR – Texte nur in
  `src/i18n/`, alle Dateien mit denselben Schlüsseln (neue Schlüssel in jeder Sprache anlegen).
  Kein gerades Apostroph `'` in Texten (MessageFormat), stattdessen `’`. Sprache folgt dem Browser,
  Test mit `?sap-ui-language=fr`; Zahlenformat über `formatter.configure()` (`main.ts`).

## Projektseite

- `public/about/` (`index.html`, `site.css`, `img/`): eine Seite auf Englisch, reines HTML und CSS, keine externen
  Ressourcen. Vite kopiert sie unverändert; URL `…/tonecheck/about/`, die App bleibt die Startseite.
  Verlinkt im Info-Dialog (`ABOUT_URL`).
- Angaben zu Funktionen müssen zur App passen.
- Screenshots: nach jeder sichtbaren Änderung der Oberfläche `npm run screenshots` ausführen, die Bilder ansehen
  und mit der Änderung einchecken. Das Skript (`scripts/screenshots.mjs`) baut die App, startet die Vorschau und
  schreibt sechs WebP-Bilder (englische Oberfläche: Desktop 1280 px, Tablet 768 px, Smartphone 390 px) nach
  `public/about/img/`. Es braucht ein installiertes Chrome (sonst `CHROME_PATH` setzen) und ersetzt für die
  Aufnahme das Mikrofon durch ein 440-Hz-Signal. Neue Bildgrößen auch in `index.html` (`width`/`height`) anpassen;
  ändern sich IDs oder Bedienschritte der App, das Skript mitpflegen.
  Die Dateien können sich auch ohne sichtbare Änderung um wenige Pixel unterscheiden – solche nicht einchecken.

## Code QA (Berichte)

- `public/about/qa/index.html` ist die Übersicht „Code QA“ der Projektseite. Die Berichte selbst werden nicht
  eingecheckt: `npm test`, `npm run build`, dann `npm run qa` schreibt sie nach `dist/about/qa/`
  (`allure/`, `coverage/`, `api/`, `sbom/`, `junit.xml`, `ctrf-report.json`); ansehen mit `npm run preview`.
  `npm start` kennt nur die Übersichtsseite, nicht die Berichte. `npm run build` leert `dist/`, danach also
  erneut `npm run qa`.
- `npm test` schreibt `reports/junit/junit.xml` (fester `hostname`, damit kein Rechnername veröffentlicht wird);
  `npm run ctrf` → `reports/ctrf-report.json`, `npm run allure` → `reports/allure/`.
- Allure: nur das Plugin `allure2` mit `ALLURE_NO_ANALYTICS` (`allurerc.mjs`). `awesome`, `classic` und
  `dashboard` binden immer Google Analytics ein. `scripts/qa-site.mjs` bricht bei Tracking-Code ab.
- Allure braucht Node 22.18 oder neuer.

## Veröffentlichung

- GitHub Pages: https://tobiashofmann.github.io/tonecheck/
- `.github/workflows/pages.yml` baut und veröffentlicht bei jedem veröffentlichten
  GitHub-Release (auch manuell über „Run workflow“). Die Version kommt aus dem
  Release-Tag (`v0.2.0` → `0.2.0`), landet in `package.json` und über Vite
  (`__APP_VERSION__`) im Info-Dialog – nur im Build, nicht im Repo.
- Einmalig: Settings › Pages › Source = „GitHub Actions“.
