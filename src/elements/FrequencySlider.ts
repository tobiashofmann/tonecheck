// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Web component `tc-frequency-slider`.
 *
 * @packageDocumentation
 */

import customElement from "@ui5/webcomponents-base/dist/decorators/customElement.js";
import property from "@ui5/webcomponents-base/dist/decorators/property.js";
import Slider from "@ui5/webcomponents/dist/Slider.js";

/**
 * `ui5-slider` with a meaningful `aria-valuetext` (e.g. “440 Hz” instead of the internal position 0…1000).
 */
@customElement("tc-frequency-slider")
export default class FrequencySlider extends Slider {
	/** Announced value, e.g. “440 Hz” */
	@property()
	valueText = "";

	/**
	 * Text for `aria-valuetext`; read by the template of `ui5-slider`.
	 *
	 * @returns {@link FrequencySlider.valueText}, or the slider’s own text if empty
	 */
	override get _ariaValueText(): string | undefined {
		return this.valueText || super._ariaValueText;
	}
}

FrequencySlider.define();
