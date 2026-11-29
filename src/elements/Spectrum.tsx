// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Web component `tc-spectrum`.
 *
 * @packageDocumentation
 */

import UI5Element from "@ui5/webcomponents-base/dist/UI5Element.js";
import customElement from "@ui5/webcomponents-base/dist/decorators/customElement.js";
import property from "@ui5/webcomponents-base/dist/decorators/property.js";
import jsxRenderer from "@ui5/webcomponents-base/dist/renderer/JsxRenderer.js";
import plotStyles from "./plot.css?inline";
import styles from "./Spectrum.css?inline";

/** Renders the shadow DOM of {@link Spectrum}. */
function template(this: Spectrum) {
	const x = this.peakX;
	return (
		<div class="tgPlot">
			<svg class="tgPlotSvg" viewBox="0 0 600 180" preserveAspectRatio="none" style={{ height: "180px" }}
				role="img" aria-label={this.accessibleName}>
				{[36, 72, 108, 144].map((y) => <line class="tgPlotGrid" x1="0" y1={y} x2="600" y2={y} />)}
				<path class="tgSpecArea" d={this.path || "M0 180L600 180Z"} />
				{x >= 0 && <line class="tgSpecPeak" x1={x.toFixed(1)} y1="0" x2={x.toFixed(1)} y2="180" />}
			</svg>
		</div>
	);
}

/**
 * Spectrum 20 Hz – 20 kHz (logarithmic), height 0 … −100 dB with grid lines every 20 dB.
 * Dashed line at the detected fundamental frequency.
 */
@customElement({ tag: "tc-spectrum", renderer: jsxRenderer, styles: [plotStyles, styles], template })
export default class Spectrum extends UI5Element {
	/** SVG path of the spectrum (viewBox 600 × 180) */
	@property()
	path = "";

	/** x position of the fundamental frequency (0…600), negative = none */
	@property({ type: Number })
	peakX = -1;

	/** Accessible name of the graphic */
	@property()
	accessibleName?: string;
}

Spectrum.define();
