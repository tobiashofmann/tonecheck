// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Access to the central app state from the Vue components.
 *
 * @packageDocumentation
 */

import { inject, type InjectionKey } from "vue";
import type AppState from "./model/AppState";

/** App logo from `public/`, relative to index.html. Bind it (`:src`), so Vite does not treat it as a module import. */
export const LOGO_URL = "img/icon.svg";

/** Project page (`public/about/`), relative to index.html. With the file name, so the dev server finds it too. */
export const ABOUT_URL = "about/index.html";

/** Injection key of the central app state. */
export const APP_STATE: InjectionKey<AppState> = Symbol("tonecheck-state");

/**
 * Central state, view model and translation function for a Vue component.
 *
 * @returns the state, its view model and `t`
 */
export function useApp() {
	const state = inject(APP_STATE)!;
	return {
		state,
		vm: state.view,
		/** Text of the current language, see {@link model/AppState!AppState.t | AppState.t}. */
		t: (key: string, args?: unknown[]) => state.t(key, args)
	};
}

/**
 * Value of the element that fired an event, e.g. of `ui5-input` or `ui5-slider`.
 *
 * @param event - DOM event
 * @returns the element’s `value` as text
 */
export function valueOf(event: Event): string {
	return String((event.target as unknown as { value: unknown }).value ?? "");
}

/**
 * Key (`data-key`) of the item selected in a `ui5-segmented-button`.
 *
 * @param event - `selection-change` event
 * @returns the key of the selected item, or an empty string
 */
export function selectedKey(event: Event): string {
	const items = (event as CustomEvent<{ selectedItems: HTMLElement[] }>).detail.selectedItems;
	return items[0]?.dataset.key ?? "";
}
