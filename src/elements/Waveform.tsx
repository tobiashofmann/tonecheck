// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Web component `tc-waveform`.
 *
 * @packageDocumentation
 */

import UI5Element from "@ui5/webcomponents-base/dist/UI5Element.js";
import customElement from "@ui5/webcomponents-base/dist/decorators/customElement.js";
import property from "@ui5/webcomponents-base/dist/decorators/property.js";
import jsxRenderer from "@ui5/webcomponents-base/dist/renderer/JsxRenderer.js";
import plotStyles from "./plot.css?inline";
import styles from "./Waveform.css?inline";

/** Renders the shadow DOM of {@link Waveform}. */
function template(this: Waveform) {
	const envelope = this.variant === "envelope";
	return (
		<div class="tgPlot">
			<svg class="tgPlotSvg" viewBox="0 0 600 160" preserveAspectRatio="none" style={{ height: "160px" }}
				role="img" aria-label={this.accessibleName}>
				<line class="tgPlotAxis" x1="0" y1="80" x2="600" y2="80" />
				<path class={{ tgRecLine: true, tgRecEnvelope: envelope, tgRecLive: !envelope }} d={this.path || "M0 80"} />
			</svg>
		</div>
	);
}

/**
 * Waveform of the recording. Variant `envelope`: envelope (filled), variant `line`: live oscilloscope.
 * The path (viewBox 600 × 160) comes from the analyzer.
 */
@customElement({ tag: "tc-waveform", renderer: jsxRenderer, styles: [plotStyles, styles], template })
export default class Waveform extends UI5Element {
	/** SVG path data */
	@property()
	path = "";

	/** `envelope` or `line` */
	@property()
	variant: "envelope" | "line" = "envelope";

	/** Accessible name of the graphic */
	@property()
	accessibleName?: string;
}

Waveform.define();
