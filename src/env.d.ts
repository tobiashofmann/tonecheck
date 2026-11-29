// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/** Application version from package.json, injected by Vite. */
declare const __APP_VERSION__: string;

/** Types for `.vue` imports for tools that do not read single-file components (TypeDoc). */
declare module "*.vue" {
	import type { DefineComponent } from "vue";
	const component: DefineComponent;
	export default component;
}
