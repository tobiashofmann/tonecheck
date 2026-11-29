# ![Tone Check](docs/logo.svg)

A web app for testing headphones, speakers and transmission paths. It generates test tones (including a subwoofer test and a hearing test), records sound with the microphone and analyzes frequency and level. Built with Vue 3 and UI5 Web Components.

Live app: <https://tobiashofmann.github.io/tonecheck/>  
Project page with features and screenshots: <https://tobiashofmann.github.io/tonecheck/about/>

Requires Node.js 24 (or 22.13+).

## Run locally

```sh
npm ci
npm start
```

This starts the development server at <http://localhost:8080> and opens the app in the browser.

## Build

```sh
npm ci
npm run build
```

The self-contained app is written to `dist/`. Serve it with any static web server (locally: `npm run preview`). Microphone access requires HTTPS or `localhost`.
