// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

import { readFileSync } from "node:fs";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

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
	server: { port: 8080, strictPort: true },
	preview: { port: 8080, strictPort: true }
});
