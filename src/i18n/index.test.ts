// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

import { registerI18nLoader } from "@ui5/webcomponents-base/dist/asset-registries/i18n.js";
import parseProperties from "@ui5/webcomponents-base/dist/PropertiesFileFormat.js";
import { describe, expect, it, vi } from "vitest";
import { loadTexts, registerComponentTexts, textFile } from "./index";

vi.mock("@ui5/webcomponents-base/dist/asset-registries/i18n.js", () => ({ registerI18nLoader: vi.fn() }));

const files = import.meta.glob<string>("./*.properties", { query: "?raw", import: "default", eager: true });
const parsed = Object.entries(files).map(([name, raw]) => [name, parseProperties(raw) as Record<string, string>] as const);
const english = parsed.find(([name]) => name === "./i18n.properties")![1];

describe("textFile", () => {
	it.each([
		["en", "./i18n.properties"], ["en-US", "./i18n.properties"],
		["de", "./i18n_de.properties"], ["de-AT", "./i18n_de.properties"], ["DE", "./i18n_de.properties"],
		["es", "./i18n_es.properties"], ["fr-CA", "./i18n_fr.properties"], ["it", "./i18n_it.properties"],
		["pt", "./i18n_pt.properties"], ["pt-PT", "./i18n_pt.properties"],
		["pt-BR", "./i18n_pt_BR.properties"], ["pt_BR", "./i18n_pt_BR.properties"], ["pt-br", "./i18n_pt_BR.properties"],
		["nl-NL", "./i18n.properties"], ["", "./i18n.properties"]
	])("chooses the file for %j", (tag, file) => {
		expect(textFile(tag)).toBe(file);
		expect(files[file]).toBeDefined();
	});
});

describe("loadTexts", () => {
	it("returns the texts of the language", async () => {
		const t = await loadTexts("de-DE");
		expect(t("tabRecord")).toBe("Aufnahme");
	});

	it("fills placeholders", async () => {
		const t = await loadTexts("en");
		expect(t("xoRange", ["20", "19,999"])).toBe("Enter a value between 20 and 19,999 Hz.");
	});

	it.each(["es", "fr", "it", "pt", "pt-BR"])("loads the texts for %s", async (tag) => {
		const t = await loadTexts(tag);
		expect(t("appTitle")).toBe("Tone Check");
		expect(t("tabRecord")).not.toBe("tabRecord");
	});

	it("returns unknown keys unchanged", async () => {
		const t = await loadTexts("en");
		expect(t("doesNotExist")).toBe("doesNotExist");
		expect(t("doesNotExist", ["x"])).toBe("doesNotExist");
	});

	it("resolves line breaks in texts", async () => {
		const t = await loadTexts("en");
		expect(t("infoLicenseText")).toContain("\n\n");
	});
});

describe("registerComponentTexts", () => {
	it("registers the component translations of the supported languages only", async () => {
		registerComponentTexts();
		const calls = vi.mocked(registerI18nLoader).mock.calls;
		expect(calls.map(([, locale]) => locale).sort()).toEqual(["de", "en", "es", "fr", "it", "pt", "pt_PT"]);
		expect(calls.every(([name]) => name === "@ui5/webcomponents")).toBe(true);
		for (const [, locale, load] of calls) {
			expect(Object.keys(await load(locale)).length).toBeGreaterThan(0);
		}
	});
});

describe("text files", () => {
	it("exist for all seven languages", () => {
		expect(parsed).toHaveLength(7);
	});

	it.each(parsed)("%s has the same keys as the English file", (_name, texts) => {
		expect(Object.keys(texts).sort()).toEqual(Object.keys(english).sort());
	});

	it.each(parsed)("%s has no straight apostrophe in texts with placeholders", (_name, texts) => {
		// A straight apostrophe is an escape character in message patterns.
		expect(Object.entries(texts).filter(([, v]) => /\{\d\}/.test(v) && v.includes("'"))).toEqual([]);
	});

	it.each(parsed)("%s uses the same placeholders as the English file", (_name, texts) => {
		const placeholders = (v: string) => (v.match(/\{\d\}/g) ?? []).sort().join();
		const wrong = Object.keys(english).filter((k) => placeholders(texts[k] ?? "") !== placeholders(english[k]));
		expect(wrong).toEqual([]);
	});

	it.each(parsed)("%s lists twelve note names", (_name, texts) => {
		expect(texts.noteNames.split(",")).toHaveLength(12);
	});
});
