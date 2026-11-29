// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Web component `tc-driver-bands`.
 *
 * @packageDocumentation
 */

import UI5Element from "@ui5/webcomponents-base/dist/UI5Element.js";
import customElement from "@ui5/webcomponents-base/dist/decorators/customElement.js";
import property from "@ui5/webcomponents-base/dist/decorators/property.js";
import jsxRenderer from "@ui5/webcomponents-base/dist/renderer/JsxRenderer.js";
import styles from "./DriverBands.css?inline";

/** A field: the driver responsible for a frequency range. */
export interface DriverBand {
	/** Name of the driver */
	label: string;
	/** Tooltip with description and limits */
	title: string;
	/** Relative width (logarithmic) */
	weight: number;
	/** Contains the current frequency */
	active?: boolean;
}

/** Renders the shadow DOM of {@link DriverBands}. */
function template(this: DriverBands) {
	return (
		<div class="tgDrivers" role="list" aria-label={this.accessibleName}>
			{this.bands.map((band) => (
				<div class={{ tgDriver: true, tgDriverActive: !!band.active }} role="listitem" title={band.title}
					aria-current={band.active ? "true" : undefined} style={{ flexGrow: String(band.weight) }}>
					{band.label}
					{band.active && this.activeText && <span class="tgInvisible">, {this.activeText}</span>}
				</div>
			))}
		</div>
	);
}

/**
 * Coarse fields below the frequency scale (hi-fi subwoofer, bass, midrange, tweeter).
 * Width is logarithmic; the field of the current frequency is highlighted.
 */
@customElement({ tag: "tc-driver-bands", renderer: jsxRenderer, styles, template })
export default class DriverBands extends UI5Element {
	/** Fields */
	@property({ type: Array })
	bands: DriverBand[] = [];

	/** Accessible name of the list */
	@property()
	accessibleName?: string;

	/** Screen reader text appended to the active field */
	@property()
	activeText = "";
}

DriverBands.define();
