// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

// ESLint: TypeScript (including TSX web components) and Vue single-file components.
import js from "@eslint/js";
import pluginVue from "eslint-plugin-vue";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
	{ ignores: ["coverage/**", "dist/**", "docs/**", "node_modules/**", "reports/**"] },
	js.configs.recommended,
	...tseslint.configs.recommended,
	...pluginVue.configs["flat/essential"],
	{
		languageOptions: {
			globals: { ...globals.browser },
			parserOptions: { parser: tseslint.parser, extraFileExtensions: [".vue"] }
		},
		rules: {
			// TypeScript checks undefined names itself.
			"no-undef": "off",
			// `slot="…"` is the native attribute of web components, not the removed Vue syntax.
			"vue/no-deprecated-slot-attribute": "off"
		}
	},
	{
		// Node scripts; parts of them run in the browser page (puppeteer).
		files: ["scripts/**/*.mjs", "allurerc.mjs"],
		languageOptions: { globals: { ...globals.node } }
	},
	{
		files: ["src/model/RecorderWorklet.ts"],
		languageOptions: { globals: { ...globals.audioWorklet } }
	}
);
