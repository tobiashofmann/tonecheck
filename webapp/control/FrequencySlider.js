sap.ui.define([
	"sap/m/Slider",
	"sap/m/SliderRenderer"
], function (Slider, SliderRenderer) {
	"use strict";

	/**
	 * sap.m.Slider mit sprechendem aria-valuetext (z. B. „440 Hz“ statt der internen Position 0…1000).
	 */
	const FrequencySlider = Slider.extend("tonegen.control.FrequencySlider", {
		metadata: {
			properties: {
				valueText: { type: "string", defaultValue: "" }
			}
		},

		renderer: SliderRenderer,

		setValueText(text) {
			this.setProperty("valueText", text, true);
			this._applyValueText();
			return this;
		},

		onAfterRendering() {
			if (Slider.prototype.onAfterRendering) {
				Slider.prototype.onAfterRendering.apply(this, arguments);
			}
			this._applyValueText();
		},

		_applyValueText() {
			const handle = this.getDomRef("handle");
			if (handle && this.getValueText()) {
				handle.setAttribute("aria-valuetext", this.getValueText());
			}
		}
	});

	return FrequencySlider;
});
