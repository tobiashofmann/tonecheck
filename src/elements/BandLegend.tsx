// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Web component `tc-band-legend`.
 *
 * @packageDocumentation
 */

import UI5Element from "@ui5/webcomponents-base/dist/UI5Element.js";
import customElement from "@ui5/webcomponents-base/dist/decorators/customElement.js";
import property from "@ui5/webcomponents-base/dist/decorators/property.js";
import jsxRenderer from "@ui5/webcomponents-base/dist/renderer/JsxRenderer.js";
import styles from "./BandLegend.css?inline";

/** A frequency range of the legend. */
export interface LegendBand {
	/** Name of the range */
	label: string;
	/** Name with limits, used as tooltip and accessible name */
	title: string;
	/** Start on the logarithmic axis, 0…1 */
	from: number;
	/** End on the logarithmic axis, 0…1 */
	to: number;
}

/** Renders the shadow DOM of {@link BandLegend}. */
function template(this: BandLegend) {
	return (
		<div class="tgBandLegend" role="list" aria-label={this.accessibleName}>
			{this.bands.map((band) => (
				<div class="tgBandLegendItem" role="listitem" title={band.title} aria-label={band.title}
					style={{ left: (band.from * 100).toFixed(2) + "%", width: ((band.to - band.from) * 100).toFixed(2) + "%" }}>
					<span aria-hidden="true">{band.label}</span>
				</div>
			))}
		</div>
	);
}

/**
 * Fine legend above the frequency slider: text only, a vertical line at the start of each range and a thin
 * line to the next range. No highlighting.
 */
@customElement({ tag: "tc-band-legend", renderer: jsxRenderer, styles, template })
export default class BandLegend extends UI5Element {
	/** Frequency ranges */
	@property({ type: Array })
	bands: LegendBand[] = [];

	/** Accessible name of the list */
	@property()
	accessibleName?: string;
}

BandLegend.define();
