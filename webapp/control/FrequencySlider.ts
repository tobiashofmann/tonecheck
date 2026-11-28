import Slider from "sap/m/Slider";
import SliderRenderer from "sap/m/SliderRenderer";
import type { MetadataOptions } from "sap/ui/core/Element";

/**
 * sap.m.Slider mit sprechendem aria-valuetext (z. B. „440 Hz“ statt der internen Position 0…1000).
 *
 * @namespace tonegen.control
 */
export default class FrequencySlider extends Slider {
	// Konstruktor-Signaturen für TypeScript (Settings-Typ aus FrequencySlider.gen.d.ts)
	constructor(id?: string | $FrequencySliderSettings);
	constructor(id?: string, settings?: $FrequencySliderSettings);
	constructor(id?: string, settings?: $FrequencySliderSettings) {
		super(id, settings);
	}

	static readonly metadata: MetadataOptions = {
		properties: {
			valueText: { type: "string", defaultValue: "" }
		}
	};

	static renderer = SliderRenderer;

	setValueText(text: string): this {
		this.setProperty("valueText", text, true);
		this._applyValueText();
		return this;
	}

	onAfterRendering(event: jQuery.Event): void {
		super.onAfterRendering?.(event);
		this._applyValueText();
	}

	private _applyValueText(): void {
		const handle = this.getDomRef("handle");
		if (handle && this.getValueText()) {
			handle.setAttribute("aria-valuetext", this.getValueText());
		}
	}
}
