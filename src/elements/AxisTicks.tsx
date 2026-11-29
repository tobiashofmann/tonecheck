// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Web component `tc-axis-ticks`.
 *
 * @packageDocumentation
 */

import UI5Element from "@ui5/webcomponents-base/dist/UI5Element.js";
import customElement from "@ui5/webcomponents-base/dist/decorators/customElement.js";
import property from "@ui5/webcomponents-base/dist/decorators/property.js";
import jsxRenderer from "@ui5/webcomponents-base/dist/renderer/JsxRenderer.js";
import styles from "./AxisTicks.css?inline";

/** A tick on the axis. */
export interface Tick {
	/** Text of the tick */
	label: string;
	/** Position on the axis, 0…1 */
	pos: number;
}

/** Renders the shadow DOM of {@link AxisTicks}. */
function template(this: AxisTicks) {
	const last = this.ticks.length - 1;
	return (
		<div class="tgAxis" aria-hidden="true">
			{this.ticks.map((t, i) => (
				<span class={{ tgAxisFirst: i === 0, tgAxisLast: i === last && i !== 0 }}
					style={{ left: (t.pos * 100).toFixed(2) + "%" }}>{t.label}</span>
			))}
		</div>
	);
}

/**
 * Axis labels. The first tick is left-aligned, the last right-aligned, the others centered.
 */
@customElement({ tag: "tc-axis-ticks", renderer: jsxRenderer, styles, template })
export default class AxisTicks extends UI5Element {
	/** Ticks to show */
	@property({ type: Array })
	ticks: Tick[] = [];
}

AxisTicks.define();
