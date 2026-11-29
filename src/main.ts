// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Entry point: configures the UI5 Web Components, loads the texts and mounts the app.
 *
 * @packageDocumentation
 */

import "./styles.css";
import "./ui5.js";
import "./elements/index.js";
import { setDefaultFontLoading } from "@ui5/webcomponents-base/dist/config/Fonts.js";
import { getLanguage } from "@ui5/webcomponents-base/dist/config/Language.js";
import { createApp } from "vue";
import App from "./App.vue";
import { APP_STATE } from "./app.js";
import { loadTexts, registerComponentTexts } from "./i18n/index.js";
import AppState from "./model/AppState.js";
import fmt from "./model/formatter.js";
import workletUrl from "./model/RecorderWorklet.ts?worker&url";

/** Creates the state, applies language and device type, and mounts the Vue app. */
async function start(): Promise<void> {
	// The app uses system fonts (styles.css). Keeps UI5 from loading the SAP font “72” from a CDN.
	setDefaultFontLoading(false);
	registerComponentTexts();

	// UI language (browser or ?sap-ui-language=…), also for number formats
	const language = (getLanguage() || navigator.language || "en").replace("_", "-");
	fmt.configure({ locale: language });
	document.documentElement.lang = language;

	const state = new AppState(workletUrl, __APP_VERSION__);
	state.setTexts(await loadTexts(language));

	// Phone layout by window width (SAP standard: phone < 600 px)
	const phone = window.matchMedia("(max-width: 599px)");
	phone.addEventListener("change", () => state.setPhone(phone.matches));
	state.setPhone(phone.matches);

	// Read-only access to the view model, used by the browser tests
	Object.defineProperty(window, "tonecheckView", { get: () => state.view.value });

	createApp(App).provide(APP_STATE, state).mount("#app");
}

void start();
