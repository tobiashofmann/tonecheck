/**
 * Control `Spectrum`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";
import encodeXML from "sap/base/security/encodeXML";

/**
 * Spectrum 20 Hz – 20 kHz (logarithmic), height 0 … −100 dB with grid lines every 20 dB.
 * Dashed line at the detected fundamental frequency (`peakX` in viewBox units 0…600, negative = none).
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class Spectrum extends Control {
	/**
	 * Creates the control, either with an ID only or with settings only.
	 *
	 * @param id - ID of the control, or the settings (`$SpectrumSettings`); without an ID, UI5 generates one
	 */
	constructor(id?: string | $SpectrumSettings);
	/**
	 * Creates the control.
	 *
	 * @param id - ID of the control
	 * @param settings - initial property values (`$SpectrumSettings`, types in `Spectrum.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $SpectrumSettings);
	constructor(id?: string, settings?: $SpectrumSettings) {
		super(id, settings);
	}

	/**
	 * Control metadata: properties, associations and events. UI5 generates getters and setters
	 * from it (types in `Spectrum.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			path: { type: "string", defaultValue: "" },
			peakX: { type: "float", defaultValue: -1 },
			ariaLabel: { type: "string", defaultValue: "" }
		}
	};

	/** Renderer (apiVersion 2, DOM patching). */
	static renderer = {
		apiVersion: 2,
		/**
		 * Writes the HTML of the control.
		 *
		 * @param rm - RenderManager
		 * @param ctrl - the control to render
		 */
		render(rm: RenderManager, ctrl: Spectrum): void {
			const x = ctrl.getPeakX();
			let svg = "<svg class=\"tgPlotSvg\" viewBox=\"0 0 600 180\" preserveAspectRatio=\"none\" style=\"height:180px\""
				+ " role=\"img\" aria-label=\"" + encodeXML(ctrl.getAriaLabel()) + "\">";
			[36, 72, 108, 144].forEach((y) => {
				svg += "<line class=\"tgPlotGrid\" x1=\"0\" y1=\"" + y + "\" x2=\"600\" y2=\"" + y + "\"/>";
			});
			svg += "<path class=\"tgSpecArea\" d=\"" + (ctrl.getPath() || "M0 180L600 180Z") + "\"/>";
			if (x >= 0) {
				svg += "<line class=\"tgSpecPeak\" x1=\"" + x.toFixed(1) + "\" y1=\"0\" x2=\"" + x.toFixed(1) + "\" y2=\"180\"/>";
			}
			svg += "</svg>";
			rm.openStart("div", ctrl);
			rm.class("tgPlot");
			rm.openEnd();
			rm.unsafeHtml(svg);
			rm.close("div");
		}
	};
}
