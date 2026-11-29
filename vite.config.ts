// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

import { readFileSync } from "node:fs";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
	// Relative URLs: the app runs from any path, e.g. GitHub Pages (/tonecheck/).
	base: "./",
	plugins: [
		vue({
			template: {
				compilerOptions: {
					// UI5 Web Components and the app's own elements are native custom elements.
					isCustomElement: (tag) => tag.startsWith("ui5-") || tag.startsWith("tc-")
				}
			}
		})
	],
	define: { __APP_VERSION__: JSON.stringify(version) },
	build: {
		// One chunk on purpose: the app needs all its UI5 components at start. Splitting it (tried with
		// rolldown code splitting) only made the download larger, about 220 kB to 280 kB gzip.
		// The limit sits just above the current size, so noticeable growth still raises the warning.
		chunkSizeWarningLimit: 1000
	},
	test: {
		// DOM globals for localStorage and the properties parser of UI5.
		environment: "happy-dom",
		include: ["src/**/*.test.ts"],
		// Console output, and JUnit XML as input for the CTRF and Allure reports. The fixed host name keeps
		// the name of the machine out of the published report.
		reporters: ["default", ["junit", { outputFile: "reports/junit/junit.xml", hostname: "tonecheck" }]],
		coverage: {
			provider: "v8",
			reporter: ["text", "html"],
			// `npm test` fails below these values, and with it the CI build.
			thresholds: { statements: 70, branches: 70, functions: 70, lines: 70 },
			// Unit tests cover the logic only, not UI files (views, components, web components, entry points).
			// Listed explicitly, so a logic file without tests shows up with 0 % instead of being left out.
			// RecorderWorklet.ts runs only in the AudioWorklet scope and is not unit-tested.
			include: [
				"src/model/{Analyzer,AppState,AudioEngine,CrossoverStore,formatter}.ts",
				"src/i18n/index.ts"
			]
		}
	},
	server: { port: 8080, strictPort: true },
	preview: { port: 8080, strictPort: true }
});
