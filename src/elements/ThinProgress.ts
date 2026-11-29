// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Web component `tc-thin-progress`.
 *
 * @packageDocumentation
 */

import customElement from "@ui5/webcomponents-base/dist/decorators/customElement.js";
import ProgressIndicator from "@ui5/webcomponents/dist/ProgressIndicator.js";

/** `ui5-progress-indicator` as a thin bar: colored by the value state, but without the status icon. */
@customElement("tc-thin-progress")
export default class ThinProgress extends ProgressIndicator {
	/**
	 * Read by the template of `ui5-progress-indicator`.
	 *
	 * @returns always `false`
	 */
	override get showIcon(): boolean {
		return false;
	}
}

ThinProgress.define();
