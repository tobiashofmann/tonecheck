/**
 * Control `FrequencySlider`.
 *
 * @packageDocumentation
 */

import Slider from "sap/m/Slider";
import SliderRenderer from "sap/m/SliderRenderer";
import type { MetadataOptions } from "sap/ui/core/Element";

/**
 * `sap.m.Slider` mit sprechendem `aria-valuetext` (z. B. „440 Hz“ statt der internen Position 0…1000).
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class FrequencySlider extends Slider {
	/**
	 * Erzeugt das Control, wahlweise nur mit ID oder nur mit Settings.
	 *
	 * @param id - ID des Controls oder die Settings (`$FrequencySliderSettings`); ohne ID vergibt UI5 eine
	 */
	constructor(id?: string | $FrequencySliderSettings);
	/**
	 * Erzeugt das Control.
	 *
	 * @param id - ID des Controls
	 * @param settings - Anfangswerte der Eigenschaften (`$FrequencySliderSettings`, Typen in `FrequencySlider.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $FrequencySliderSettings);
	constructor(id?: string, settings?: $FrequencySliderSettings) {
		super(id, settings);
	}

	/**
	 * Control-Metadaten: Eigenschaften, Assoziationen und Events. Getter und Setter erzeugt UI5 daraus
	 * (Typen in `FrequencySlider.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			valueText: { type: "string", defaultValue: "" }
		}
	};

	/** Renderer von `sap.m.Slider`, unverändert übernommen. */
	static renderer = SliderRenderer;

	/**
	 * Setzt den Text für `aria-valuetext` ohne Neu-Rendern.
	 *
	 * @param text - angesagter Wert, z. B. „440 Hz“
	 * @returns this, für Verkettung
	 */
	setValueText(text: string): this {
		this.setProperty("valueText", text, true);
		this._applyValueText();
		return this;
	}

	/**
	 * Schreibt `aria-valuetext` nach dem Rendern erneut an den Griff.
	 *
	 * @param event - Event des Renderings
	 */
	onAfterRendering(event: jQuery.Event): void {
		super.onAfterRendering?.(event);
		this._applyValueText();
	}

	/** Setzt `aria-valuetext` am Griff des Reglers, sofern ein Text vorhanden ist. */
	private _applyValueText(): void {
		const handle = this.getDomRef("handle");
		if (handle && this.getValueText()) {
			handle.setAttribute("aria-valuetext", this.getValueText());
		}
	}
}
