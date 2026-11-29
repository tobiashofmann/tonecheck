// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Texts of the app and of the UI5 Web Components in the language of the browser.
 *
 * @packageDocumentation
 */

import { registerI18nLoader } from "@ui5/webcomponents-base/dist/asset-registries/i18n.js";
import parseProperties from "@ui5/webcomponents-base/dist/PropertiesFileFormat.js";
import formatMessage from "@ui5/webcomponents-base/dist/util/formatMessage.js";

/** Translation function: i18n key and placeholder values to text. */
export type Translate = (key: string, args?: unknown[]) => string;

/** Raw content of the app’s `.properties` files, loaded on demand. */
const appTexts = import.meta.glob<string>("./*.properties", { query: "?raw", import: "default" });

/** Texts of the UI5 Web Components, only for the languages the app supports. */
const componentTexts = import.meta.glob<Record<string, string>>(
	"/node_modules/@ui5/webcomponents/dist/generated/assets/i18n/messagebundle_{de,en,es,fr,it,pt,pt_PT}.json",
	{ import: "default" }
);

/**
 * Name of the app’s text file for a language tag. Unsupported languages get English.
 *
 * @param tag - BCP 47 language tag, e.g. `pt-BR` or `de`
 * @returns path of the `.properties` file
 */
export function textFile(tag: string): string {
	const [language, region] = tag.replace("_", "-").split("-");
	const lang = language.toLowerCase();
	if (lang === "pt" && region?.toUpperCase() === "BR") {
		return "./i18n_pt_BR.properties";
	}
	return ["de", "es", "fr", "it", "pt"].includes(lang) ? `./i18n_${lang}.properties` : "./i18n.properties";
}

/** Registers the translations of the UI5 Web Components with the framework. */
export function registerComponentTexts(): void {
	for (const [path, load] of Object.entries(componentTexts)) {
		const locale = /messagebundle_(\w+)\.json$/.exec(path)![1];
		registerI18nLoader("@ui5/webcomponents", locale, load);
	}
}

/**
 * Loads the app’s texts for a language.
 *
 * @param tag - BCP 47 language tag
 * @returns translation function; unknown keys are returned unchanged
 */
export async function loadTexts(tag: string): Promise<Translate> {
	const texts = parseProperties(await appTexts[textFile(tag)]()) as Record<string, string>;
	return (key, args) => {
		const text = texts[key];
		if (text === undefined) {
			return key;
		}
		return args ? formatMessage(text, args as string[]) : text;
	};
}
