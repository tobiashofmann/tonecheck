// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Web component `tc-wave-preview`.
 *
 * @packageDocumentation
 */

import UI5Element from "@ui5/webcomponents-base/dist/UI5Element.js";
import customElement from "@ui5/webcomponents-base/dist/decorators/customElement.js";
import property from "@ui5/webcomponents-base/dist/decorators/property.js";
import jsxRenderer from "@ui5/webcomponents-base/dist/renderer/JsxRenderer.js";
import plotStyles from "./plot.css?inline";
import styles from "./WavePreview.css?inline";

/**
 * Computes the SVG path of the preview (viewBox 600 × 160, center line at 80).
 *
 * @param f - frequency in Hz (determines the number of periods)
 * @param wave - waveform: `sine`, `square`, `sawtooth` or `triangle`
 * @param volume - volume 0–100 (determines the amplitude)
 * @returns path data for the `d` attribute
 */
export function previewPath(f: number, wave: string, volume: number): string {
	const cycles = 1.5 + 6.5 * (Math.log(Math.max(20, f) / 20) / Math.log(1000));
	const amp = 8 + 0.62 * volume;
	const N = 300;
	let d = "";
	for (let i = 0; i <= N; i++) {
		const ph = (i / N) * cycles;
		const fr = ph - Math.floor(ph);
		let v;
		if (wave === "square") {
			v = fr < 0.5 ? 1 : -1;
		} else if (wave === "sawtooth") {
			v = 2 * fr - 1;
		} else if (wave === "triangle") {
			v = 1 - 4 * Math.abs(fr - 0.5);
		} else {
			v = Math.sin(2 * Math.PI * fr);
		}
		d += (i ? "L" : "M") + (i * 600 / N).toFixed(1) + " " + (80 - amp * v).toFixed(1);
	}
	return d;
}

/** Renders the shadow DOM of {@link WavePreview}. */
function template(this: WavePreview) {
	return (
		<div class="tgPlot">
			<svg class="tgPlotSvg" viewBox="0 0 600 160" preserveAspectRatio="none" style={{ height: "160px" }}
				role="img" aria-label={this.accessibleName}>
				<line class="tgPlotAxis" x1="0" y1="80" x2="600" y2="80" />
				<line class="tgPlotGrid" x1="0" y1="20" x2="600" y2="20" />
				<line class="tgPlotGrid" x1="0" y1="140" x2="600" y2="140" />
				<path class={{ tgWaveLine: true, tgWaveLineActive: this.active }} d={previewPath(this.frequency, this.wave, this.volume)} />
			</svg>
		</div>
	);
}

/**
 * Waveform preview in the generator. The number of periods grows with the frequency (1.5 to 8),
 * the amplitude follows the volume.
 */
@customElement({ tag: "tc-wave-preview", renderer: jsxRenderer, styles: [plotStyles, styles], template })
export default class WavePreview extends UI5Element {
	/** Frequency in Hz */
	@property({ type: Number })
	frequency = 440;

	/** Waveform */
	@property()
	wave = "sine";

	/** Volume 0–100 */
	@property({ type: Number })
	volume = 30;

	/** Highlights the line while the tone plays */
	@property({ type: Boolean })
	active = false;

	/** Accessible name of the graphic */
	@property()
	accessibleName?: string;
}

WavePreview.define();
