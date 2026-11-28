/**
 * Control `FrequencySlider`.
 *
 * @packageDocumentation
 */

import Slider from "sap/m/Slider";
import SliderRenderer from "sap/m/SliderRenderer";
import type { MetadataOptions } from "sap/ui/core/Element";

/**
 * `sap.m.Slider` with a meaningful `aria-valuetext` (e.g. “440 Hz” instead of the internal position 0…1000).
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class FrequencySlider extends Slider {
	/**
	 * Creates the control, either with an ID only or with settings only.
	 *
	 * @param id - ID of the control, or the settings (`$FrequencySliderSettings`); without an ID, UI5 generates one
	 */
	constructor(id?: string | $FrequencySliderSettings);
	/**
	 * Creates the control.
	 *
	 * @param id - ID of the control
	 * @param settings - initial property values (`$FrequencySliderSettings`, types in `FrequencySlider.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $FrequencySliderSettings);
	constructor(id?: string, settings?: $FrequencySliderSettings) {
		super(id, settings);
	}

	/**
	 * Control metadata: properties, associations and events. UI5 generates getters and setters
	 * from it (types in `FrequencySlider.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			valueText: { type: "string", defaultValue: "" }
		}
	};

	/** Renderer of `sap.m.Slider`, reused unchanged. */
	static renderer = SliderRenderer;

	/**
	 * Sets the text for `aria-valuetext` without re-rendering.
	 *
	 * @param text - announced value, e.g. “440 Hz”
	 * @returns this, for chaining
	 */
	setValueText(text: string): this {
		this.setProperty("valueText", text, true);
		this._applyValueText();
		return this;
	}

	/**
	 * Writes `aria-valuetext` to the handle again after rendering.
	 *
	 * @param event - rendering event
	 */
	onAfterRendering(event: jQuery.Event): void {
		super.onAfterRendering?.(event);
		this._applyValueText();
	}

	/** Sets `aria-valuetext` on the slider handle if a text is present. */
	private _applyValueText(): void {
		const handle = this.getDomRef("handle");
		if (handle && this.getValueText()) {
			handle.setAttribute("aria-valuetext", this.getValueText());
		}
	}
}
